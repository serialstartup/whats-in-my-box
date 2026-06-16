import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getMyProfileId } from '../lib/profile';

export type GameHistoryRow = {
  id: string;
  room_code: string;
  opponent_id: string | null;
  opponent_name_snapshot: string;
  result: 'win' | 'loss' | 'tie';
  my_score: number;
  opponent_score: number;
  rounds_played: number;
  played_at: string;
};

export function useRecentGames(limit = 5) {
  const [games, setGames] = useState<GameHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const me = getMyProfileId();
    if (!me) {
      setLoading(false);
      return;
    }

    let active = true;

    async function load() {
      const { data, error } = await supabase
        .from('game_history')
        .select('*')
        .eq('profile_id', me)
        .order('played_at', { ascending: false })
        .limit(limit);

      if (!active) return;
      if (error) console.warn('[recentGames] load failed', error);
      setGames(data ?? []);
      setLoading(false);
    }
    load();

    return () => {
      active = false;
    };
  }, [limit]);

  return { games, loading };
}
