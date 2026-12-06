# Capicúa — dominó dominicano multijugador

Vite + React + TypeScript (strict) + Zustand, con Supabase como backend autoritativo.

## Puesta en marcha

1. Crea un proyecto en Supabase y copia `.env.example` a `.env` con la URL y la anon key.
2. Aplica las migraciones de `supabase/migrations/` en orden (con el MCP de Supabase o `supabase db push`).
3. En Supabase → Realtime → Settings, desactiva "Allow public access": los canales `room:<id>` y `game:<id>` son privados y los autoriza la política de `realtime.messages`.
4. Auth → Email: decide si exiges confirmación por correo (la app avisa si hace falta).
5. `npm install` y `npm run dev`.

## Documentación

El mapa completo está en [docs/INDEX.md](docs/INDEX.md) (también se abre como vault de Obsidian desde la raíz del repo).

## Dónde está cada cosa

- `supabase/migrations/`: tablas, RLS y RPCs. Las reglas del juego viven en `play_tile` (servidor autoritativo).
- `src/features/game/engine/`: espejo de las reglas en el cliente, solo para resaltar jugadas.
- `src/features/game/services/`: `GameTransport` (la única puerta a la red) y `gameSession` (snapshot, deltas en orden, resync).
- `src/features/game/board/layoutChain.ts`: el layout en serpiente para las 28 fichas ([docs](docs/board-layout.md); pruebas con `npm test`).
- `src/features/cosmetics/`: tipos y registro de skins, temas, animaciones y sonidos (por id, con carga diferida).
- `src/shared/styles/tokens.css`: design tokens; los temas y skins los sobrescriben con variables CSS.
