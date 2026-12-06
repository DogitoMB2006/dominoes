-- Private broadcast channels: room:<uuid> for seated players, game:<uuid> for dealt players.
-- Clients only listen; every message is sent by RPCs via realtime.send.
create policy "members receive room and game broadcasts" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and case
      when realtime.topic() ~ '^room:[0-9a-f-]{36}$' then public.is_room_member(substr(realtime.topic(), 6)::uuid)
      when realtime.topic() ~ '^game:[0-9a-f-]{36}$' then public.is_game_member(substr(realtime.topic(), 6)::uuid)
      else false
    end
  );
