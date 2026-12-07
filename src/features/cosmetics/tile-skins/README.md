# Tile skins

One file per skin, named after its id (`jade.ts` exports a `TileSkin` with `id: 'jade'`). These files are the source of truth; the game reads skins from the `public.cosmetics` table, so a file reaches players only after you publish it:

```
npm run skins:migration
```

That writes a migration in `supabase/migrations/` that upserts every skin here into the catalog. Apply it like any other migration. The app bundles only `classic.ts` (the fallback skin); importing the others into app code would ship them all to every player.
