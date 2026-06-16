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

export type IncomingRequest = {
  requesterId: string;
  display_name: string;
};

// Incoming requests awaiting accept/decline — surfaced at the top of the
// Friends tab (no separate "requests" screen in the wireframe).
export function useIncomingRequests() {
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const me = getMyProfileId();
    if (!me) {
      setLoading(false);
      return;
    }

    const { data: pending } = await supabase
      .from('friend_requests')
      .select('requester_id')
      .eq('recipient_id', me)
      .eq('status', 'pending');

    const requesterIds = (pending ?? []).map((r) => r.requester_id);
    if (requesterIds.length === 0) {
      setRequests([]);
      setLoading(false);
      return;
    }

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', requesterIds);

    setRequests(
      (profiles ?? []).map((p) => ({ requesterId: p.id, display_name: p.display_name }))
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { requests, loading, reload };
}

export type SearchResult = {
  id: string;
  display_name: string;
  friend_code: string;
  requestStatus: 'none' | 'pending_outgoing' | 'pending_incoming' | 'accepted' | 'self';
};

// Search by display name (ilike) or exact friend_code match — supports both
// "isimle arama" and "kod ile ekleme" per the plan's open question #5.
export async function searchProfiles(query: string): Promise<SearchResult[]> {
  const me = getMyProfileId();
  const trimmed = query.trim();
  if (!me || trimmed.length < 2) return [];

  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, display_name, friend_code')
    .or(`display_name.ilike.%${trimmed}%,friend_code.eq.${trimmed.toUpperCase()}`)
    .neq('id', me)
    .limit(20);

  if (error || !profiles || profiles.length === 0) {
    if (error) console.warn('[friends] search failed', error);
    return [];
  }

  // Pull all of my friend_requests (either direction) and match client-side
  // against the search results — a single .or() can't express "either side
  // of the relation, for any of these ids" in one query.
  const { data: myRequests } = await supabase
    .from('friend_requests')
    .select('requester_id, recipient_id, status')
    .or(`requester_id.eq.${me},recipient_id.eq.${me}`);

  return profiles.map((p) => {
    const rel = (myRequests ?? []).find(
      (r) => r.requester_id === p.id || r.recipient_id === p.id
    );
    let requestStatus: SearchResult['requestStatus'] = 'none';
    if (rel) {
      if (rel.status === 'accepted') requestStatus = 'accepted';
      else if (rel.status === 'pending') {
        requestStatus = rel.requester_id === me ? 'pending_outgoing' : 'pending_incoming';
      }
    }
    return { ...p, requestStatus };
  });
}

export async function sendFriendRequest(recipientId: string) {
  const me = getMyProfileId();
  if (!me) return { error: 'Oturum bulunamadı' };
  const { error } = await supabase
    .from('friend_requests')
    .insert({ requester_id: me, recipient_id: recipientId });
  return { error: error?.message };
}

export async function acceptFriendRequest(recipientId: string, requesterId: string) {
  const { error } = await supabase
    .from('friend_requests')
    .update({ status: 'accepted', responded_at: new Date().toISOString() })
    .eq('requester_id', requesterId)
    .eq('recipient_id', recipientId);
  return { error: error?.message };
}

export async function declineFriendRequest(recipientId: string, requesterId: string) {
  const { error } = await supabase
    .from('friend_requests')
    .update({ status: 'declined', responded_at: new Date().toISOString() })
    .eq('requester_id', requesterId)
    .eq('recipient_id', recipientId);
  return { error: error?.message };
}
