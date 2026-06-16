-- Bug fix: the anti-cheat guard trigger checked current_setting('request.jwt.claims')
-- to decide "is this a direct client write", but that GUC is set by PostgREST
-- for EVERY authenticated request reaching Postgres — including calls that
-- go through an RPC. SECURITY DEFINER changes the executing role for
-- permission checks, but does not clear this GUC. Net effect: finish_game()'s
-- own internal `update profiles ...` was being rejected by the very trigger
-- meant to let RPCs (and only RPCs) write these columns.
--
-- Fix: RPCs that legitimately need to write protected columns set a
-- transaction-local bypass flag before doing so; the trigger checks that
-- flag first. Direct client UPDATEs never set this flag, so they're still
-- rejected exactly as before.

create or replace function public.guard_profile_protected_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(current_setting('app.bypass_profile_guard', true), 'false') = 'true' then
    return new;
  end if;

  if (current_setting('request.jwt.claims', true) is not null) then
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

create or replace function public.finish_game(
  p_room_code text,
  p_me_profile_id uuid,
  p_opponent_profile_id uuid,
  p_opponent_name text,
  p_my_score integer,
  p_opponent_score integer,
  p_rounds_played integer,
  p_bluffs_succeeded integer,
  p_truths_guessed integer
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
    return;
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

  perform set_config('app.bypass_profile_guard', 'true', true);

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

  perform public.bump_achievement(p_me_profile_id, 'mind_hunter_50', p_truths_guessed);
  perform public.bump_achievement(p_me_profile_id, 'manipulator_10', p_bluffs_succeeded);
end;
$$;

create or replace function public.grant_diamonds(p_profile_id uuid, p_amount integer, p_reason text, p_metadata jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_amount = 0 then return; end if;
  perform set_config('app.bypass_profile_guard', 'true', true);
  update profiles set diamonds = diamonds + p_amount, updated_at = now() where id = p_profile_id;
  insert into diamond_transactions (profile_id, amount, reason, metadata)
  values (p_profile_id, p_amount, p_reason, p_metadata);
end;
$$;
