-- Bug fix: profiles_display_name_lower_idx (unique on lower(display_name))
-- breaks anonymous sign-up entirely, since every new profile defaults to the
-- same display_name ('Oyuncu') — the second anonymous user ever fails to
-- insert, which aborts the whole auth.users insert transaction
-- ("Database error creating anonymous user"). display_name was never meant
-- to be a unique identifier — friend_code already serves that purpose.
drop index if exists public.profiles_display_name_lower_idx;
