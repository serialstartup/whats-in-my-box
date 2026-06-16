import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getMyProfileId } from '../lib/profile';

export type AchievementProgress = {
  id: string;
  title: string;
  description: string;
  icon: string;
  target: number;
  reward_diamonds: number;
  sort_order: number;
  progress: number;
  completed_at: string | null;
};

// Joins the achievements catalog with the signed-in profile's progress —
// achievements the user hasn't started yet still show with progress=0.
export function useAchievements() {
  const [achievements, setAchievements] = useState<AchievementProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const me = getMyProfileId();
    if (!me) {
      setLoading(false);
      return;
    }

    let active = true;
    async function load() {
      const [{ data: catalog }, { data: progress }] = await Promise.all([
        supabase.from('achievements').select('*').order('sort_order'),
        supabase.from('user_achievements').select('*').eq('profile_id', me),
      ]);
      if (!active) return;

      const progressById = new Map((progress ?? []).map((p) => [p.achievement_id, p]));
      const merged = (catalog ?? []).map((a) => ({
        ...a,
        progress: progressById.get(a.id)?.progress ?? 0,
        completed_at: progressById.get(a.id)?.completed_at ?? null,
      }));
      setAchievements(merged);
      setLoading(false);
    }
    load();

    return () => {
      active = false;
    };
  }, []);

  return { achievements, loading };
}
