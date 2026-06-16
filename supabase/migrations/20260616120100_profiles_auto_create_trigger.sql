-- Defense in depth: auto-create a profiles row whenever a new auth.users row
-- is inserted (covers anonymous sign-ins). The client also upserts its own
-- profile on boot (src/lib/auth.ts); this trigger is the server-side backstop
-- in case that client upsert ever fails or races.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, 'Oyuncu')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
