-- Authoritative game state. Tiles are encoded as hi*10+lo with hi >= lo (6-4 = 64, 0-0 = 0).

create table public.games (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  players smallint not null check (players in (2, 4)),
  rules jsonb not null,
  version int not null default 0,
  hand_no int not null default 0,
  status text not null default 'playing' check (status in ('playing', 'hand_over', 'finished')),
  board jsonb not null default '[]'::jsonb,       -- [{t,s,a,b,o}] in chain order, a/b = pips shown left->right
  play_count int not null default 0,
  left_end smallint,
  right_end smallint,
  current_seat smallint,
  starter_seat smallint not null default 0,
  forced_tile smallint,
  hand_counts smallint[] not null default '{}',
  scores int[] not null default '{0,0}',
  winner_team smallint,
  last_hand jsonb,
  created_at timestamptz not null default now()
);
create index games_room_idx on public.games (room_id);
alter table public.rooms add constraint rooms_current_game_fk
  foreign key (current_game_id) references public.games (id) on delete set null;

create table public.game_hands (
  game_id uuid not null references public.games (id) on delete cascade,
  seat smallint not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  tiles smallint[] not null,
  primary key (game_id, seat),
  unique (game_id, user_id)
);
create index game_hands_user_idx on public.game_hands (user_id);

-- Idempotency + future match history
create table public.game_actions (
  action_id uuid primary key,
  game_id uuid not null references public.games (id) on delete cascade,
  version int not null,
  seat smallint not null,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index game_actions_game_idx on public.game_actions (game_id, version);

alter table public.games enable row level security;
alter table public.game_hands enable row level security;
alter table public.game_actions enable row level security;

create or replace function public.is_game_member(p_game uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.game_hands where game_id = p_game and user_id = (select auth.uid()));
$$;

create policy "members read game" on public.games for select to authenticated using (public.is_game_member(id));
create policy "own hand only" on public.game_hands for select to authenticated using (user_id = (select auth.uid()));

-- Pure helpers ---------------------------------------------------------------

create or replace function public.tile_fits(p_tile smallint, p_end smallint)
returns boolean language sql immutable set search_path = '' as $$
  select p_end is null or p_tile / 10 = p_end or p_tile % 10 = p_end;
$$;

create or replace function public.has_move(p_tiles smallint[], p_left smallint, p_right smallint)
returns boolean language sql immutable set search_path = '' as $$
  select exists (select 1 from unnest(p_tiles) t
                 where public.tile_fits(t, p_left) or public.tile_fits(t, p_right));
$$;

create or replace function public.pip_sum(p_tiles smallint[])
returns int language sql immutable set search_path = '' as $$
  select coalesce(sum(t / 10 + t % 10), 0)::int from unnest(p_tiles) t;
$$;

-- Internal state transitions (caller holds the games row lock) ---------------

create or replace function public._deal(p_game uuid, p_first boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
  deck smallint[];
  s int;
  starter smallint;
  forced smallint;
begin
  select * into g from public.games where id = p_game;
  select array_agg(t order by random()) into deck
    from (select (h * 10 + l)::smallint t from generate_series(0, 6) h, generate_series(0, 6) l where l <= h) x;

  delete from public.game_hands where game_id = p_game;
  for s in 0 .. g.players - 1 loop
    insert into public.game_hands (game_id, seat, user_id, tiles)
      select p_game, s, rs.user_id, deck[s * 7 + 1 : s * 7 + 7]
      from public.room_seats rs where rs.room_id = g.room_id and rs.seat = s;
  end loop;

  if p_first then
    if g.players = 4 then
      forced := 66;
      select seat into starter from public.game_hands where game_id = p_game and 66 = any (tiles);
    else
      -- highest double; with no doubles dealt, the heaviest tile
      select t, h.seat into forced, starter
        from public.game_hands h, unnest(h.tiles) t
        where h.game_id = p_game
        order by (t / 10 = t % 10) desc, (t / 10 + t % 10) desc, t / 10 desc
        limit 1;
    end if;
  else
    starter := g.starter_seat;
    forced := null;
  end if;

  update public.games set
    board = '[]', play_count = 0, left_end = null, right_end = null,
    current_seat = starter, starter_seat = starter, forced_tile = forced,
    hand_counts = array_fill(7::smallint, array[g.players]),
    status = 'playing', hand_no = hand_no + 1, last_hand = null
  where id = p_game;
end $$;

create or replace function public._end_hand(p_game uuid, p_reason text, p_seat smallint, p_capicua boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
  sums int[];
  hands jsonb;
  total int;
  win_team smallint;
  win_seat smallint;
  bonus int := 0;
  pts int := 0;
  team_sum int[] := '{0,0}';
  min_sum int;
  min_teams int := 0;
  s int;
  result jsonb;
  target int;
begin
  select * into g from public.games where id = p_game;
  target := (g.rules ->> 'target')::int;
  select array_agg(public.pip_sum(tiles) order by seat), jsonb_agg(tiles order by seat)
    into sums, hands from public.game_hands where game_id = p_game;
  select sum(x) into total from unnest(sums) x;

  if p_reason in ('domino', 'target') then
    win_seat := p_seat;
    win_team := p_seat % 2;
    if p_reason = 'domino' and p_capicua then bonus := (g.rules ->> 'capicua')::int; end if;
    if p_reason = 'domino' then pts := total + bonus; end if;
  elsif g.rules ->> 'tranca' = 'team' then
    for s in 0 .. g.players - 1 loop team_sum[s % 2 + 1] := team_sum[s % 2 + 1] + sums[s + 1]; end loop;
    if team_sum[1] <> team_sum[2] then
      win_team := case when team_sum[1] < team_sum[2] then 0 else 1 end;
      select seat into win_seat from generate_series(0, g.players - 1) seat
        where seat % 2 = win_team order by sums[seat + 1], seat limit 1;
      pts := total;
    end if;
  else
    select min(x) into min_sum from unnest(sums) x;
    select count(distinct seat % 2) into min_teams from generate_series(0, g.players - 1) seat where sums[seat + 1] = min_sum;
    if min_teams = 1 then
      select seat into win_seat from generate_series(0, g.players - 1) seat where sums[seat + 1] = min_sum order by seat limit 1;
      win_team := win_seat % 2;
      pts := total;
    end if;
  end if;

  if win_team is not null then g.scores[win_team + 1] := g.scores[win_team + 1] + pts; end if;

  result := jsonb_build_object(
    'k', 'hand_end', 'reason', p_reason, 'winnerTeam', win_team, 'winnerSeat', win_seat,
    'points', pts, 'capicua', bonus > 0, 'bonus', bonus, 'hands', hands, 'sums', to_jsonb(sums),
    'matchOver', greatest(g.scores[1], g.scores[2]) >= target);

  if greatest(g.scores[1], g.scores[2]) >= target then
    update public.games set scores = g.scores, status = 'finished', current_seat = null, last_hand = result,
      winner_team = case when g.scores[1] >= g.scores[2] then 0 else 1 end
    where id = p_game;
    update public.rooms set status = 'finished' where id = g.room_id;
    update public.room_seats set ready = false where room_id = g.room_id;
    perform public.notify_room(g.room_id, jsonb_build_object('type', 'seats'));
  else
    update public.games set scores = g.scores, status = 'hand_over', current_seat = null, last_hand = result,
      starter_seat = coalesce(win_seat, ((g.starter_seat + 1) % g.players)::smallint)
    where id = p_game;
  end if;
  return result;
end $$;

create or replace function public._broadcast(p_game uuid, p_events jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
  delta jsonb;
begin
  select * into g from public.games where id = p_game;
  delta := jsonb_build_object(
    'v', g.version, 'ev', p_events, 'turn', g.current_seat, 'counts', to_jsonb(g.hand_counts),
    'scores', to_jsonb(g.scores), 'status', g.status, 'ends', jsonb_build_array(g.left_end, g.right_end));
  perform realtime.send(delta, 'game', 'game:' || p_game::text, true);
  return delta;
end $$;

-- Public RPCs ----------------------------------------------------------------

create or replace function public.start_match(p_room uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
  n int;
  game_id uuid;
begin
  select * into r from public.rooms where id = p_room for update;
  if not found then raise exception 'room_not_found'; end if;
  if r.host_id <> auth.uid() then raise exception 'only_host'; end if;
  if r.status = 'playing' then raise exception 'match_in_progress'; end if;
  n := case when r.mode = '1v1' then 2 else 4 end;
  if (select count(*) from public.room_seats where room_id = p_room) <> n then raise exception 'room_not_full'; end if;
  if exists (select 1 from public.room_seats where room_id = p_room and not ready and user_id <> r.host_id) then
    raise exception 'players_not_ready';
  end if;

  insert into public.games (room_id, players, rules) values (p_room, n, r.rules) returning id into game_id;
  perform public._deal(game_id, true);
  update public.games set version = 1 where id = game_id;
  update public.rooms set status = 'playing', current_game_id = game_id where id = p_room;
  update public.room_seats set ready = false where room_id = p_room;
  perform public.notify_room(p_room, jsonb_build_object('type', 'started', 'gameId', game_id));
  return game_id;
end $$;

create or replace function public.play_tile(
  p_game uuid, p_tile smallint, p_end text, p_expected_version int, p_action uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
  my_seat smallint;
  my_tiles smallint[];
  hi smallint := p_tile / 10;
  lo smallint := p_tile % 10;
  a smallint;
  b smallint;
  capicua boolean := false;
  events jsonb;
  s int;
  passes int := 0;
  next_seat smallint;
  bonus int;
  team int;
begin
  select * into g from public.games where id = p_game for update;
  if not found then raise exception 'game_not_found'; end if;
  if exists (select 1 from public.game_actions where action_id = p_action) then
    return jsonb_build_object('v', g.version, 'duplicate', true);
  end if;
  if g.status <> 'playing' then raise exception 'hand_not_active'; end if;
  if g.version <> p_expected_version then raise exception 'stale_version'; end if;

  select seat, tiles into my_seat, my_tiles from public.game_hands where game_id = p_game and user_id = auth.uid();
  if my_seat is null then raise exception 'not_a_player'; end if;
  if my_seat <> g.current_seat then raise exception 'not_your_turn'; end if;
  if not (p_tile = any (my_tiles)) then raise exception 'tile_not_in_hand'; end if;
  if g.forced_tile is not null and p_tile <> g.forced_tile then raise exception 'must_play_forced_tile'; end if;

  if g.left_end is null then
    a := hi; b := lo; p_end := 'right';
    g.left_end := hi; g.right_end := lo;
    g.board := jsonb_build_array(jsonb_build_object('t', p_tile, 's', my_seat, 'a', a, 'b', b, 'o', 0));
  else
    capicua := public.tile_fits(p_tile, g.left_end) and public.tile_fits(p_tile, g.right_end);
    if p_end = 'left' then
      if hi = g.left_end then a := lo; b := hi; g.left_end := lo;
      elsif lo = g.left_end then a := hi; b := lo; g.left_end := hi;
      else raise exception 'illegal_move'; end if;
      g.board := jsonb_build_array(jsonb_build_object('t', p_tile, 's', my_seat, 'a', a, 'b', b, 'o', g.play_count)) || g.board;
    elsif p_end = 'right' then
      if hi = g.right_end then a := hi; b := lo; g.right_end := lo;
      elsif lo = g.right_end then a := lo; b := hi; g.right_end := hi;
      else raise exception 'illegal_move'; end if;
      g.board := g.board || jsonb_build_array(jsonb_build_object('t', p_tile, 's', my_seat, 'a', a, 'b', b, 'o', g.play_count));
    else
      raise exception 'invalid_end';
    end if;
  end if;

  my_tiles := array_remove(my_tiles, p_tile);
  update public.game_hands set tiles = my_tiles where game_id = p_game and seat = my_seat;
  g.hand_counts[my_seat + 1] := g.hand_counts[my_seat + 1] - 1;
  update public.games set board = g.board, left_end = g.left_end, right_end = g.right_end,
    play_count = g.play_count + 1, hand_counts = g.hand_counts, forced_tile = null
  where id = p_game;

  events := jsonb_build_array(jsonb_build_object('k', 'play', 'seat', my_seat, 't', p_tile, 'end', p_end, 'a', a, 'b', b, 'o', g.play_count));

  if coalesce(array_length(my_tiles, 1), 0) = 0 then
    events := events || jsonb_build_array(public._end_hand(p_game, 'domino', my_seat, capicua));
  else
    s := my_seat;
    for i in 1 .. g.players loop
      s := (s + 1) % g.players;
      if public.has_move((select tiles from public.game_hands where game_id = p_game and seat = s), g.left_end, g.right_end) then
        next_seat := s;
        exit;
      end if;
      passes := passes + 1;
      if s <> my_seat then events := events || jsonb_build_array(jsonb_build_object('k', 'pass', 'seat', s)); end if;
    end loop;

    if next_seat is null then
      events := events || jsonb_build_array(public._end_hand(p_game, 'tranca', null, false));
    else
      update public.games set current_seat = next_seat where id = p_game;
      bonus := (g.rules ->> 'paseCorrido')::int;
      if next_seat = my_seat and passes = g.players - 1 and bonus > 0 then
        team := my_seat % 2;
        g.scores[team + 1] := g.scores[team + 1] + bonus;
        update public.games set scores = g.scores where id = p_game;
        events := events || jsonb_build_array(jsonb_build_object('k', 'pase_corrido', 'seat', my_seat, 'bonus', bonus));
        if g.scores[team + 1] >= (g.rules ->> 'target')::int then
          events := events || jsonb_build_array(public._end_hand(p_game, 'target', my_seat, false));
        end if;
      end if;
    end if;
  end if;

  g.version := g.version + 1;
  update public.games set version = g.version where id = p_game;
  insert into public.game_actions (action_id, game_id, version, seat, kind, payload)
    values (p_action, p_game, g.version, my_seat, 'play', jsonb_build_object('t', p_tile, 'end', p_end));
  return public._broadcast(p_game, events);
end $$;

create or replace function public.next_hand(p_game uuid, p_expected_version int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if not found or not public.is_game_member(p_game) then raise exception 'not_a_player'; end if;
  -- someone else already dealt: not an error, the client resyncs
  if g.version <> p_expected_version or g.status <> 'hand_over' then
    return jsonb_build_object('v', g.version, 'duplicate', true);
  end if;
  perform public._deal(p_game, false);
  update public.games set version = version + 1 where id = p_game;
  return public._broadcast(p_game, jsonb_build_array(jsonb_build_object('k', 'deal')));
end $$;

create or replace function public.get_game_snapshot(p_game uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  g public.games;
  r public.rooms;
  me public.game_hands;
begin
  select * into me from public.game_hands where game_id = p_game and user_id = auth.uid();
  if not found then raise exception 'not_a_player'; end if;
  select * into g from public.games where id = p_game;
  select * into r from public.rooms where id = g.room_id;
  return jsonb_build_object(
    'id', g.id, 'v', g.version, 'status', g.status, 'handNo', g.hand_no, 'players', g.players,
    'rules', g.rules, 'board', g.board, 'ends', jsonb_build_array(g.left_end, g.right_end),
    'turn', g.current_seat, 'forcedTile', g.forced_tile, 'counts', to_jsonb(g.hand_counts),
    'scores', to_jsonb(g.scores), 'winnerTeam', g.winner_team, 'lastHand', g.last_hand,
    'mySeat', me.seat, 'myTiles', to_jsonb(me.tiles),
    'room', jsonb_build_object('id', r.id, 'code', r.code, 'mode', r.mode, 'themeId', r.theme_id, 'hostId', r.host_id),
    'seats', (select jsonb_agg(jsonb_build_object('seat', h.seat, 'userId', h.user_id, 'username', p.username, 'equipped', p.equipped) order by h.seat)
              from public.game_hands h join public.profiles p on p.id = h.user_id where h.game_id = p_game));
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.start_match(uuid), public.play_tile(uuid, smallint, text, int, uuid),
  public.next_hand(uuid, int), public.get_game_snapshot(uuid), public.is_game_member(uuid)
  to authenticated;
