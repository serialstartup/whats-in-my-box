import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getMyProfileId } from '../lib/profile';
import type { ProfileStatus } from '../lib/profile';

export type FriendSummary = {
  id: string;
  display_name: string;
  status: ProfileStatus;
  last_seen_at: string;
};

// Accepted friends for the signed-in profile, online/in-game first.
// `limit` is used by the Home screen's preview row; the Friends tab calls
// this with no limit for the full list.
export function useFriendsList(limit?: number) {
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const me = getMyProfileId();
    if (!me) {
      setLoading(false);
      return;
    }

    const { data: requests, error } = await supabase
      .from('friend_requests')
      .select('requester_id, recipient_id')
      .eq('status', 'accepted')
      .or(`requester_id.eq.${me},recipient_id.eq.${me}`);

    if (error) {
      console.warn('[friends] load failed', error);
      setLoading(false);
      return;
    }

    const otherIds = (requests ?? []).map((r) =>
      r.requester_id === me ? r.recipient_id : r.requester_id
    );

    if (otherIds.length === 0) {
      setFriends([]);
      setLoading(false);
      return;
    }

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name, status, last_seen_at')
      .in('id', otherIds);

    const rank = (status: ProfileStatus) => (status === 'offline' ? 1 : 0);
    const sorted = (profiles ?? []).sort(
      (a, b) =>
        rank(a.status as ProfileStatus) - rank(b.status as ProfileStatus) ||
        new Date(b.last_seen_at).getTime() - new Date(a.last_seen_at).getTime()
    ) as FriendSummary[];

    setFriends(limit ? sorted.slice(0, limit) : sorted);
    setLoading(false);
  }, [limit]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { friends, loading, reload };
}

// Count of incoming friend requests awaiting my response — drives the Home
// screen's notification bell badge (the only "notification" this app has for now).
export function usePendingRequestCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const me = getMyProfileId();
    if (!me) return;

    let active = true;
    async function load() {
      const { count: c } = await supabase
        .from('friend_requests')
        .select('id', { count: 'exact', head: true })
        .eq('recipient_id', me)
        .eq('status', 'pending');
      if (active) setCount(c ?? 0);
    }
    load();

    return () => {
      active = false;
    };
  }, []);

  return count;
}
