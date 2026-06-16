// Lightweight presence: a heartbeat RPC call rather than a Realtime Presence
// channel (see plan rationale — this needs to be visible across screens/app
// restarts, not just within one ephemeral room). `profiles.status` +
// `last_seen_at` are the source of truth; staleness is checked at read time.
import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { supabase } from './supabase';
import { getMyProfileId, type ProfileStatus } from './profile';

const HEARTBEAT_INTERVAL_MS = 30_000;

export async function sendHeartbeat(status: ProfileStatus = 'online') {
  if (!getMyProfileId()) return;
  try {
    await supabase.rpc('heartbeat', { p_status: status });
  } catch (e) {
    console.warn('[presence] heartbeat failed', e);
  }
}

// Mount once at the app root (after auth boot completes). Sends an initial
// heartbeat, repeats every ~30s while foregrounded, and flips to 'offline'
// on background (best-effort — not guaranteed to complete).
export function useHeartbeat(enabled: boolean) {
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    if (!enabled) return;

    sendHeartbeat('online');
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') sendHeartbeat('online');
    }, HEARTBEAT_INTERVAL_MS);

    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        sendHeartbeat('online');
      } else if (next.match(/inactive|background/)) {
        sendHeartbeat('offline');
      }
      appState.current = next;
    });

    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [enabled]);
}
