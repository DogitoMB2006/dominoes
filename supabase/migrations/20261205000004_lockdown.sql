-- Supabase grants execute to authenticated directly, so revoking from public/anon was not enough:
-- internal helpers (_deal, _end_hand, _broadcast, notify_room, handle_new_user) were callable via /rpc.
revoke execute on all functions in schema public from authenticated;
grant execute on function public.create_room(text, text, jsonb), public.join_room(text),
  public.take_seat(uuid, smallint), public.set_ready(uuid, boolean), public.leave_room(uuid),
  public.is_room_member(uuid), public.start_match(uuid), public.play_tile(uuid, smallint, text, int, uuid),
  public.next_hand(uuid, int), public.get_game_snapshot(uuid), public.is_game_member(uuid)
  to authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

create index rooms_host_idx on public.rooms (host_id);
create index rooms_current_game_idx on public.rooms (current_game_id);
