// Persistent, cross-session user identity — sibling to session.ts (which tracks
// the ephemeral per-room player id). Set once at boot by auth.ts/ensureSession(),
// read anywhere a screen needs "who is the signed-in person" (not "who am I in
// this room").
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export type ProfileStatus = 'online' | 'in_game' | 'offline';

export type Profile = {
  id: string;
  display_name: string;
  avatar_color: string;
  status: ProfileStatus;
  last_seen_at: string;
  season_points: number;
  season_number: number;
  league: string;
  total_games: number;
  total_wins: number;
  total_losses: number;
  longest_win_streak: number;
  current_win_streak: number;
  total_bluffs_succeeded: number;
  total_truths_guessed: number;
  diamonds: number;
  friend_code: string;
  created_at: string;
  updated_at: string;
};

let _myProfileId: string | null = null;

export function setMyProfileId(id: string) {
  _myProfileId = id;
}

export function getMyProfileId(): string | null {
  return _myProfileId;
}

// Reactive read of the signed-in user's own profiles row. Refetches once on
// mount, then stays in sync via a realtime subscription (e.g. after a
// finish_game RPC updates season_points/stats elsewhere in the app).
export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = getMyProfileId();
    if (!id) {
      setLoading(false);
      return;
    }

    let active = true;

    async function load() {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
      if (!active) return;
      if (error) console.warn('[profile] load failed', error);
      if (data) setProfile(data as Profile);
      setLoading(false);
    }
    load();

    const channel = supabase
      .channel(`profile-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${id}` },
        (payload) => {
          if (active) setProfile(payload.new as Profile);
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { profile, loading };
}
