-- Profiles, rooms and seats. All writes go through security definer RPCs.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 20 and username ~ '^[A-Za-z0-9_]+$'),
  -- cosmetic ids only (e.g. {"tileSkin":"classic"}); ownership validated server-side once inventory exists
  equipped jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('1v1', '2v2')),
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  rules jsonb not null,
  theme_id text not null default 'club',
  current_game_id uuid,
  created_at timestamptz not null default now()
);
create index rooms_lobby_idx on public.rooms (created_at desc, id) where status = 'waiting' and visibility = 'public';

create table public.room_seats (
  room_id uuid not null references public.rooms (id) on delete cascade,
  seat smallint not null check (seat between 0 and 3),
  user_id uuid not null references public.profiles (id) on delete cascade,
  ready boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (room_id, seat),
  unique (room_id, user_id)
);
create index room_seats_user_idx on public.room_seats (user_id);

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_seats enable row level security;

create policy "profiles readable" on public.profiles for select to authenticated using (true);
create policy "own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.profiles from authenticated;
grant update (username) on public.profiles to authenticated;

create or replace function public.is_room_member(p_room uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_seats where room_id = p_room and user_id = (select auth.uid()));
$$;

create policy "rooms visible" on public.rooms for select to authenticated
  using (visibility = 'public' or public.is_room_member(id));
create policy "seats visible" on public.room_seats for select to authenticated
  using (exists (select 1 from public.rooms r where r.id = room_id and (r.visibility = 'public' or public.is_room_member(r.id))));

-- New auth user -> profile. Username comes from sign-up metadata; collisions get a suffix.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  base text := coalesce(nullif(regexp_replace(new.raw_user_meta_data ->> 'username', '[^A-Za-z0-9_]', '', 'g'), ''), 'jugador');
  candidate text := left(base, 20);
begin
  if char_length(candidate) < 3 then candidate := candidate || 'xyz'; end if;
  while exists (select 1 from public.profiles where lower(username) = lower(candidate)) loop
    candidate := left(base, 15) || '_' || floor(random() * 9000 + 1000)::int;
  end loop;
  insert into public.profiles (id, username) values (new.id, candidate);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.normalize_rules(p jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  target int := coalesce((p ->> 'target')::int, 200);
  tranca text := coalesce(p ->> 'tranca', 'individual');
  capicua int := coalesce((p ->> 'capicua')::int, 25);
  pase int := coalesce((p ->> 'paseCorrido')::int, 25);
begin
  if target not between 50 and 500 then raise exception 'invalid_target'; end if;
  if tranca not in ('individual', 'team') then raise exception 'invalid_tranca'; end if;
  if capicua not between 0 and 100 or pase not between 0 and 100 then raise exception 'invalid_bonus'; end if;
  return jsonb_build_object('target', target, 'tranca', tranca, 'capicua', capicua, 'paseCorrido', pase);
end $$;

create or replace function public.notify_room(p_room uuid, p_payload jsonb)
returns void language sql security definer set search_path = '' as $$
  select realtime.send(p_payload, 'room', 'room:' || p_room::text, true);
$$;

create or replace function public.create_room(p_mode text, p_visibility text, p_rules jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  new_id uuid;
  new_code text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.room_seats s join public.rooms r on r.id = s.room_id
             where s.user_id = uid and r.status <> 'finished') then
    raise exception 'already_in_room';
  end if;
  loop
    -- no 0/O/1/I to keep codes readable aloud
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', floor(random() * 32)::int + 1, 1), '')
      into new_code from generate_series(1, 5);
    exit when not exists (select 1 from public.rooms where code = new_code);
  end loop;
  insert into public.rooms (code, host_id, mode, visibility, rules)
    values (new_code, uid, p_mode, coalesce(p_visibility, 'public'), public.normalize_rules(coalesce(p_rules, '{}')))
    returning id into new_id;
  insert into public.room_seats (room_id, seat, user_id) values (new_id, 0, uid);
  return new_id;
end $$;

create or replace function public.join_room(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms;
  free_seat smallint;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into r from public.rooms where code = upper(trim(p_code)) for update;
  if not found then raise exception 'room_not_found'; end if;
  if exists (select 1 from public.room_seats where room_id = r.id and user_id = uid) then return r.id; end if;
  if r.status <> 'waiting' then raise exception 'room_not_waiting'; end if;
  if exists (select 1 from public.room_seats s join public.rooms o on o.id = s.room_id
             where s.user_id = uid and o.status <> 'finished') then
    raise exception 'already_in_room';
  end if;
  select g::smallint into free_seat
    from generate_series(0, case when r.mode = '1v1' then 1 else 3 end) g
    where g not in (select seat from public.room_seats where room_id = r.id)
    order by g limit 1;
  if free_seat is null then raise exception 'room_full'; end if;
  insert into public.room_seats (room_id, seat, user_id) values (r.id, free_seat, uid);
  perform public.notify_room(r.id, jsonb_build_object('type', 'seats'));
  return r.id;
end $$;

create or replace function public.take_seat(p_room uuid, p_seat smallint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
begin
  select * into r from public.rooms where id = p_room for update;
  if not found or not public.is_room_member(p_room) then raise exception 'not_in_room'; end if;
  if r.status <> 'waiting' then raise exception 'room_not_waiting'; end if;
  if p_seat < 0 or p_seat > (case when r.mode = '1v1' then 1 else 3 end) then raise exception 'invalid_seat'; end if;
  if exists (select 1 from public.room_seats where room_id = p_room and seat = p_seat) then raise exception 'seat_taken'; end if;
  update public.room_seats set seat = p_seat, ready = false where room_id = p_room and user_id = auth.uid();
  perform public.notify_room(p_room, jsonb_build_object('type', 'seats'));
end $$;

create or replace function public.set_ready(p_room uuid, p_ready boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.room_seats s set ready = p_ready
    from public.rooms r
    where s.room_id = p_room and s.user_id = auth.uid() and r.id = s.room_id and r.status <> 'playing';
  if not found then raise exception 'not_in_room'; end if;
  perform public.notify_room(p_room, jsonb_build_object('type', 'seats'));
end $$;

create or replace function public.leave_room(p_room uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms;
  next_host uuid;
begin
  select * into r from public.rooms where id = p_room for update;
  if not found then return; end if;
  -- shortcut: no abandonment handling mid-match yet; upgrade with forfeit/AI substitution
  if r.status = 'playing' then raise exception 'match_in_progress'; end if;
  delete from public.room_seats where room_id = p_room and user_id = uid;
  select user_id into next_host from public.room_seats where room_id = p_room order by joined_at limit 1;
  if next_host is null then
    delete from public.rooms where id = p_room;
    return;
  end if;
  if r.host_id = uid then update public.rooms set host_id = next_host where id = p_room; end if;
  -- a finished room that loses a player goes back to waiting so the seat can be refilled
  update public.rooms set status = 'waiting' where id = p_room and status = 'finished';
  perform public.notify_room(p_room, jsonb_build_object('type', 'seats'));
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.create_room(text, text, jsonb), public.join_room(text),
  public.take_seat(uuid, smallint), public.set_ready(uuid, boolean), public.leave_room(uuid),
  public.is_room_member(uuid)
  to authenticated;
