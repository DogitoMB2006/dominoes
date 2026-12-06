create function public.forfeit_match(p_game uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  g public.games;
  my_seat smallint;
  winning_team smallint;
  result jsonb;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into g from public.games where id = p_game for update;
  if not found then return true; end if;
  select seat into my_seat from public.game_hands where game_id = p_game and user_id = uid;
  if not found then raise exception 'not_a_player'; end if;
  if g.status = 'finished' then
    return coalesce(g.last_hand ->> 'reason' = 'forfeit'
      and (g.last_hand ->> 'forfeitedSeat')::smallint = my_seat, false);
  end if;

  perform 1 from public.rooms where id = g.room_id and current_game_id = p_game and status = 'playing' for update;
  if not found then raise exception 'game_not_found'; end if;

  winning_team := 1 - (my_seat % 2);
  result := jsonb_build_object(
    'k', 'hand_end', 'reason', 'forfeit', 'winnerTeam', winning_team,
    'winnerSeat', case when g.players = 2 then winning_team end, 'forfeitedSeat', my_seat,
    'points', 0, 'capicua', false, 'bonus', 0, 'hands', '[]'::jsonb, 'sums', '[]'::jsonb, 'matchOver', true);

  update public.games set status = 'finished', winner_team = winning_team, last_hand = result,
    current_seat = null, forced_tile = null, version = version + 1 where id = p_game;
  -- Keep the room reserved for the result, but free the departing player's seat.
  delete from public.room_seats where room_id = g.room_id and user_id = uid;
  perform public._broadcast(p_game, jsonb_build_array(result));
  return true;
end $$;

create function public.leave_forfeited_match(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  g public.games;
  my_seat smallint;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into g from public.games where id = p_game for update;
  if not found then return; end if;
  select seat into my_seat from public.game_hands where game_id = p_game and user_id = uid;
  if not found then raise exception 'not_a_player'; end if;
  if g.status <> 'finished' or g.last_hand ->> 'reason' is distinct from 'forfeit' then
    raise exception 'match_in_progress';
  end if;

  if my_seat % 2 = g.winner_team then
    delete from public.rooms where id = g.room_id and current_game_id = p_game and status = 'playing';
  else
    delete from public.room_seats where room_id = g.room_id and user_id = uid;
  end if;
end $$;

revoke execute on function public.forfeit_match(uuid), public.leave_forfeited_match(uuid) from public, anon;
grant execute on function public.forfeit_match(uuid), public.leave_forfeited_match(uuid) to authenticated;
