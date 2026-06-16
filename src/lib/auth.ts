// Boot-time auth bootstrap. Establishes a persistent (anonymous-by-default)
// Supabase Auth session and makes sure a matching `profiles` row exists.
// Called once from src/app/_layout.tsx before the rest of the app renders.
import { supabase } from './supabase';
import { setMyProfileId } from './profile';

export async function ensureSession(): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  let userId = session?.user?.id ?? null;

  if (!userId) {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    userId = data.user?.id ?? null;
  }

  if (!userId) {
    throw new Error('Anonim oturum açılamadı.');
  }

  // Insert-if-missing: never overwrites an existing profile's fields.
  // (The auth.users insert trigger on the server is the backstop if this races.)
  const { error: upsertError } = await supabase
    .from('profiles')
    .upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });
  if (upsertError) {
    console.warn('[auth] profile upsert failed', upsertError);
  }

  setMyProfileId(userId);
  return userId;
}
