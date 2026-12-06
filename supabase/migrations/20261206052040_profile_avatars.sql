insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg']);

create policy "Read own avatar metadata" on storage.objects
  for select to authenticated using (
    bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg'
  );

create policy "Upload own avatar" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg'
  );

create policy "Replace own avatar" on storage.objects
  for update to authenticated using (
    bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg'
  ) with check (
    bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg'
  );

-- Read only the version of the fixed public avatar. Storage owns its lifecycle.
create function public.avatar_version(public.profiles)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(o.version, extract(epoch from o.updated_at)::text)
  from storage.objects o
  where o.bucket_id = 'avatars' and o.name = ($1).id::text || '/avatar.jpg';
$$;

revoke execute on function public.avatar_version(public.profiles) from public, anon;
grant execute on function public.avatar_version(public.profiles) to authenticated;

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
    'seats', (select jsonb_agg(jsonb_build_object(
      'seat', h.seat, 'userId', h.user_id, 'username', p.username, 'equipped', p.equipped,
      'avatarVersion', public.avatar_version(p)) order by h.seat)
      from public.game_hands h join public.profiles p on p.id = h.user_id where h.game_id = p_game));
end $$;

notify pgrst, 'reload schema';
