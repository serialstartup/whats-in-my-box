-- ============================================================================
-- Kutumda Ne Var? — Sosyal / Profil şeması: profiles, friend_requests,
-- game_history, achievements, elmas (diamond) sistemi
-- ============================================================================

-- ── profiles ────────────────────────────────────────────────────────────
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  display_name    text not null default 'Oyuncu',
  avatar_color    text not null default 'coral',
  status          text not null default 'offline'
                    check (status in ('online', 'in_game', 'offline')),
  last_seen_at    timestamptz not null default now(),

  season_points   integer not null default 0,
  season_number   integer not null default 1,
  league          text not null default 'Bronze IV',

  -- Yaşam boyu istatistikler — sadece RPC/trigger yazar, client asla direkt yazamaz
  total_games     integer not null default 0,
  total_wins      integer not null default 0,
  total_losses    integer not null default 0,
  longest_win_streak     integer not null default 0,
  current_win_streak     integer not null default 0,
  total_bluffs_succeeded integer not null default 0,   -- "Toplam Kandırma"
  total_truths_guessed   integer not null default 0,   -- "Doğru Anlatım"

  diamonds        integer not null default 0,

  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create unique index profiles_display_name_lower_idx on public.profiles (lower(display_name));

alter table public.profiles
  add column friend_code text not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
create unique index profiles_friend_code_idx on public.profiles (friend_code);

comment on table public.profiles is 'One row per auth.users id (anonymous or upgraded). Source of truth for display identity, stats, currency.';

-- ── friend_requests (tek tablo, status ile arkadaşlık da temsil edilir) ──
create table public.friend_requests (
  id            uuid primary key default gen_random_uuid(),
  requester_id  uuid not null references public.profiles(id) on delete cascade,
  recipient_id  uuid not null references public.profiles(id) on delete cascade,
  status        text not null default 'pending'
                  check (status in ('pending', 'accepted', 'declined', 'blocked')),
  created_at    timestamptz not null default now(),
  responded_at  timestamptz,
  constraint friend_requests_no_self check (requester_id <> recipient_id),
  constraint friend_requests_unique_pair unique (requester_id, recipient_id)
);
create index friend_requests_recipient_idx on public.friend_requests (recipient_id, status);
create index friend_requests_requester_idx on public.friend_requests (requester_id, status);

comment on table public.friend_requests is
  'Single row per directional request. Accepted = friends. Query "my friends" with an OR on requester/recipient where status=accepted.';

-- ── game_history (bitmiş oyun başına, katılımcı başına 1 satır) ──────────
create table public.game_history (
  id              uuid primary key default gen_random_uuid(),
  room_code       text not null,
  profile_id      uuid not null references public.profiles(id) on delete cascade,
  opponent_id     uuid references public.profiles(id) on delete set null,
  opponent_name_snapshot text not null,
  result          text not null check (result in ('win', 'loss', 'tie')),
  my_score        integer not null default 0,
  opponent_score  integer not null default 0,
  rounds_played   integer not null default 0,
  played_at       timestamptz not null default now()
);
create index game_history_profile_idx on public.game_history (profile_id, played_at desc);

comment on table public.game_history is
  'Append-only, written exclusively by finish_game() RPC. 2 rows per finished game (1 per participant).';

-- ── achievements (katalog) + user_achievements (ilerleme) ────────────────
create table public.achievements (
  id            text primary key,
  title         text not null,
  description   text not null,
  icon          text not null default '🏆',
  target        integer not null,
  reward_diamonds integer not null default 0,
  sort_order    integer not null default 0
);

create table public.user_achievements (
  profile_id      uuid not null references public.profiles(id) on delete cascade,
  achievement_id  text not null references public.achievements(id) on delete cascade,
  progress        integer not null default 0,
  completed_at    timestamptz,
  reward_claimed  boolean not null default false,
  updated_at      timestamptz not null default now(),
  primary key (profile_id, achievement_id)
);
create index user_achievements_profile_idx on public.user_achievements (profile_id);

insert into public.achievements (id, title, description, icon, target, reward_diamonds, sort_order) values
  ('manipulator_10', 'Manipülatör', '10 rakibi kandır', '🎭', 10, 20, 1),
  ('mind_hunter_50', 'Beyin Avcısı', '50 doğru tahmin yap', '🧠', 50, 30, 2),
  ('win_streak_5', 'Seri Galip', '5 kez arka arkaya kazan', '🔥', 5, 25, 3)
on conflict (id) do nothing;

-- ── diamond_transactions (append-only audit, sadece RPC yazar) ───────────
create table public.diamond_transactions (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  amount        integer not null,
  reason        text not null,
  metadata      jsonb not null default '{}',
  created_at    timestamptz not null default now()
);
create index diamond_transactions_profile_idx on public.diamond_transactions (profile_id, created_at desc);

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.friend_requests enable row level security;
alter table public.game_history enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.diamond_transactions enable row level security;

-- profiles: anyone authenticated can read any profile (needed for leaderboard,
-- friend search, opponent display names). Self-only direct UPDATE limited to
-- non-sensitive cosmetic fields; stats/diamonds/season_points are protected
-- by a BEFORE UPDATE trigger below (RLS alone can't restrict to a column subset).
create policy profiles_select_all on public.profiles
  for select using (true);

create policy profiles_insert_self on public.profiles
  for insert with check (auth.uid() = id);

create policy profiles_update_self_cosmetic on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

-- Guard trigger: block direct client writes to protected stat/currency columns
create or replace function public.guard_profile_protected_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (current_setting('request.jwt.claims', true) is not null) then
    -- A normal client request (has a JWT) attempting to change protected columns -> reject
    if new.season_points   is distinct from old.season_points
       or new.diamonds         is distinct from old.diamonds
       or new.total_games      is distinct from old.total_games
       or new.total_wins       is distinct from old.total_wins
       or new.total_losses     is distinct from old.total_losses
       or new.longest_win_streak     is distinct from old.longest_win_streak
       or new.current_win_streak     is distinct from old.current_win_streak
       or new.total_bluffs_succeeded is distinct from old.total_bluffs_succeeded
       or new.total_truths_guessed   is distinct from old.total_truths_guessed
       or new.league is distinct from old.league
    then
      raise exception 'Direct writes to protected profile columns are not allowed; use an RPC';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_profiles_protected_columns
  before update on public.profiles
  for each row execute function public.guard_profile_protected_columns();

-- friend_requests: see/act only on rows you're a party to
create policy friend_requests_select_own on public.friend_requests
  for select using (auth.uid() = requester_id or auth.uid() = recipient_id);

create policy friend_requests_insert_own on public.friend_requests
  for insert with check (auth.uid() = requester_id);

create policy friend_requests_update_recipient on public.friend_requests
  for update using (auth.uid() = recipient_id or auth.uid() = requester_id);

-- game_history: read only your own rows; NO client insert/update policy at all
-- (writes happen only via the finish_game() SECURITY DEFINER RPC)
create policy game_history_select_own on public.game_history
  for select using (auth.uid() = profile_id);

-- achievements catalog: public read
create policy achievements_select_all on public.achievements
  for select using (true);

-- user_achievements: read your own; no insert/update policy (RPC-only)
create policy user_achievements_select_own on public.user_achievements
  for select using (auth.uid() = profile_id);

-- diamond_transactions: read your own; no insert/update policy (RPC-only)
create policy diamond_transactions_select_own on public.diamond_transactions
  for select using (auth.uid() = profile_id);

-- ============================================================================
-- RPCs (SECURITY DEFINER — the only path to mutate stats/diamonds/history)
-- ============================================================================

-- Called once when a game reaches 'finished' phase. Idempotent via room_code + profile_id check.
create or replace function public.finish_game(
  p_room_code text,
  p_me_profile_id uuid,
  p_opponent_profile_id uuid,
  p_opponent_name text,
  p_my_score integer,
  p_opponent_score integer,
  p_rounds_played integer,
  p_bluffs_succeeded integer,     -- this game's contribution to "Toplam Kandırma"
  p_truths_guessed integer        -- this game's contribution to "Doğru Anlatım"
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result text;
  v_already_exists boolean;
begin
  if auth.uid() is distinct from p_me_profile_id then
    raise exception 'Cannot record a game for another profile';
  end if;

  select exists(
    select 1 from game_history
    where room_code = p_room_code and profile_id = p_me_profile_id
  ) into v_already_exists;
  if v_already_exists then
    return; -- idempotent no-op on retry/duplicate call
  end if;

  v_result := case
    when p_my_score > p_opponent_score then 'win'
    when p_my_score < p_opponent_score then 'loss'
    else 'tie'
  end;

  insert into game_history (room_code, profile_id, opponent_id, opponent_name_snapshot,
                             result, my_score, opponent_score, rounds_played)
  values (p_room_code, p_me_profile_id, p_opponent_profile_id, p_opponent_name,
          v_result, p_my_score, p_opponent_score, p_rounds_played);

  update profiles set
    total_games = total_games + 1,
    total_wins = total_wins + (case when v_result = 'win' then 1 else 0 end),
    total_losses = total_losses + (case when v_result = 'loss' then 1 else 0 end),
    current_win_streak = case when v_result = 'win' then current_win_streak + 1 else 0 end,
    longest_win_streak = greatest(longest_win_streak,
                            case when v_result = 'win' then current_win_streak + 1 else current_win_streak end),
    total_bluffs_succeeded = total_bluffs_succeeded + p_bluffs_succeeded,
    total_truths_guessed = total_truths_guessed + p_truths_guessed,
    season_points = season_points + (case when v_result = 'win' then 30 when v_result = 'tie' then 10 else 5 end),
    updated_at = now()
  where id = p_me_profile_id;

  -- Achievement progress bump (example wiring; extend per-achievement as needed)
  perform public.bump_achievement(p_me_profile_id, 'mind_hunter_50', p_truths_guessed);
  perform public.bump_achievement(p_me_profile_id, 'manipulator_10', p_bluffs_succeeded);
end;
$$;

create or replace function public.bump_achievement(p_profile_id uuid, p_achievement_id text, p_delta integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target integer;
  v_new_progress integer;
  v_reward integer;
begin
  if p_delta <= 0 then return; end if;

  select target, reward_diamonds into v_target, v_reward
  from achievements where id = p_achievement_id;
  if v_target is null then return; end if;

  insert into user_achievements (profile_id, achievement_id, progress)
  values (p_profile_id, p_achievement_id, 0)
  on conflict (profile_id, achievement_id) do nothing;

  update user_achievements
  set progress = least(v_target, progress + p_delta),
      updated_at = now(),
      completed_at = case when progress + p_delta >= v_target and completed_at is null
                          then now() else completed_at end
  where profile_id = p_profile_id and achievement_id = p_achievement_id
  returning progress into v_new_progress;

  if v_new_progress >= v_target then
    perform public.grant_diamonds(p_profile_id, v_reward, 'achievement_reward',
      jsonb_build_object('achievement_id', p_achievement_id));
  end if;
end;
$$;

-- Generic diamond grant, used by achievements + referral. Never callable to grant
-- arbitrary amounts from the client directly (no execute grant to anon/authenticated
-- for this one — only via other SECURITY DEFINER functions). See grants below.
create or replace function public.grant_diamonds(p_profile_id uuid, p_amount integer, p_reason text, p_metadata jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_amount = 0 then return; end if;
  update profiles set diamonds = diamonds + p_amount, updated_at = now() where id = p_profile_id;
  insert into diamond_transactions (profile_id, amount, reason, metadata)
  values (p_profile_id, p_amount, p_reason, p_metadata);
end;
$$;

-- Referral redemption: called by the *invitee* on first launch with a referral code
-- (the inviter's friend_code). Grants both sides 50 diamonds, once.
create table public.referral_redemptions (
  id              uuid primary key default gen_random_uuid(),
  inviter_id      uuid not null references public.profiles(id) on delete cascade,
  invitee_id      uuid not null references public.profiles(id) on delete cascade,
  created_at      timestamptz not null default now(),
  unique (invitee_id)  -- an account can only redeem one referral, ever
);
alter table public.referral_redemptions enable row level security;
create policy referral_redemptions_select_own on public.referral_redemptions
  for select using (auth.uid() = inviter_id or auth.uid() = invitee_id);

create or replace function public.redeem_referral(p_friend_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inviter_id uuid;
  v_invitee_id uuid := auth.uid();
begin
  select id into v_inviter_id from profiles where friend_code = upper(p_friend_code);
  if v_inviter_id is null then
    raise exception 'Geçersiz davet kodu';
  end if;
  if v_inviter_id = v_invitee_id then
    raise exception 'Kendi davet kodunu kullanamazsın';
  end if;

  insert into referral_redemptions (inviter_id, invitee_id) values (v_inviter_id, v_invitee_id);

  perform public.grant_diamonds(v_inviter_id, 50, 'referral_bonus', jsonb_build_object('invitee_id', v_invitee_id));
  perform public.grant_diamonds(v_invitee_id, 50, 'referral_bonus', jsonb_build_object('inviter_id', v_inviter_id));
end;
$$;

-- Heartbeat: cheap presence update, callable by anyone for their own row only.
create or replace function public.heartbeat(p_status text default 'online')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status not in ('online', 'in_game', 'offline') then
    raise exception 'invalid status';
  end if;
  update profiles set status = p_status, last_seen_at = now() where id = auth.uid();
end;
$$;

-- Lock down execute grants: revoke broad defaults, grant explicitly only what's needed.
revoke all on function public.finish_game(text, uuid, uuid, text, integer, integer, integer, integer, integer) from public;
revoke all on function public.grant_diamonds(uuid, integer, text, jsonb) from public;
revoke all on function public.bump_achievement(uuid, text, integer) from public;
grant execute on function public.finish_game(text, uuid, uuid, text, integer, integer, integer, integer, integer) to authenticated;
grant execute on function public.redeem_referral(text) to authenticated;
grant execute on function public.heartbeat(text) to authenticated;
-- grant_diamonds / bump_achievement intentionally NOT granted to authenticated —
-- only reachable transitively via SECURITY DEFINER from finish_game/redeem_referral.
