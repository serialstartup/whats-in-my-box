import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getMyProfileId } from '../lib/profile';

export type LeaderboardMode = 'global' | 'friends' | 'week';

export type LeaderboardEntry = {
  id: string;
  display_name: string;
  score: number;
};

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function useLeaderboard(mode: LeaderboardMode) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      const me = getMyProfileId();
      let result: LeaderboardEntry[] = [];

      if (mode === 'global') {
        const { data } = await supabase
          .from('profiles')
          .select('id, display_name, season_points')
          .order('season_points', { ascending: false })
          .limit(50);
        result = (data ?? []).map((p) => ({ id: p.id, display_name: p.display_name, score: p.season_points }));
      } else if (mode === 'friends') {
        if (me) {
          const { data: requests } = await supabase
            .from('friend_requests')
            .select('requester_id, recipient_id')
            .eq('status', 'accepted')
            .or(`requester_id.eq.${me},recipient_id.eq.${me}`);

          const otherIds = (requests ?? []).map((r) =>
            r.requester_id === me ? r.recipient_id : r.requester_id
          );
          const ids = [...otherIds, me];

          const { data } = await supabase
            .from('profiles')
            .select('id, display_name, season_points')
            .in('id', ids)
            .order('season_points', { ascending: false });
          result = (data ?? []).map((p) => ({ id: p.id, display_name: p.display_name, score: p.season_points }));
        }
      } else {
        // "Bu Hafta": no weekly_points column (see plan) — derive a simple win
        // count from the last 7 days of game_history instead.
        const since = new Date(Date.now() - SEVEN_DAYS_MS).toISOString();
        const { data: wins } = await supabase
          .from('game_history')
          .select('profile_id')
          .eq('result', 'win')
          .gte('played_at', since);

        const counts = new Map<string, number>();
        (wins ?? []).forEach((w) => counts.set(w.profile_id, (counts.get(w.profile_id) ?? 0) + 1));

        const ids = [...counts.keys()];
        if (ids.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, display_name')
            .in('id', ids);
          result = (profiles ?? [])
            .map((p) => ({ id: p.id, display_name: p.display_name, score: counts.get(p.id) ?? 0 }))
            .sort((a, b) => b.score - a.score);
        }
      }

      if (active) {
        setEntries(result);
        setLoading(false);
      }
    }
    load();

    return () => {
      active = false;
    };
  }, [mode]);

  return { entries, loading };
}
