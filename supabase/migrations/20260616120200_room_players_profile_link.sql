-- Additive-only link from the ephemeral room_players row to the persistent
-- profiles row, so finish_game() can resolve "which profile played this seat".
-- Nullable: existing rows and any future guest-without-profile flow stay valid.
alter table public.room_players add column if not exists profile_id uuid references public.profiles(id) on delete set null;
