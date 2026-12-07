// run: npm test. Fails when a skin file would be rejected by the catalog.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTileSkinFiles, upsertSql } from '../../../../scripts/tile-skins.ts'

test('every tile skin file is valid and publishes as one upsert row', async () => {
  const skins = await loadTileSkinFiles()
  assert.ok(skins.some((s) => s.id === 'classic'), 'the fallback skin exists')
  const sql = upsertSql(skins)
  assert.equal(sql.match(/'tile_skin'/g)?.length, skins.length)
})

test('quotes in names cannot break the generated SQL', () => {
  const sql = upsertSql([{ id: 'x1', name: "D'Artagnan", description: '', rarity: 'common', face: 'a', faceShade: 'a', edge: 'a', pip: 'a', divider: 'a', back: 'a', backMark: 'a', pipShape: 'dot' }])
  assert.ok(sql.includes("'D''Artagnan'"))
})
