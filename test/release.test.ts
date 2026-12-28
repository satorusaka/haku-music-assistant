import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

// `haku verify` checks that the release matches the source and that Haku accepts it. These are the promises to the Owner.
const read = async (path: string) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), 'utf8'))
const { widgets, complications, connection, runtime } = await read('haku-extension.json')

test('the release has six widgets, and asks for an address and a token', () => {
  assert.equal(widgets.length, 6)
  assert.deepEqual(connection.settings.map(({ key, secret = false }: { key: string; secret?: boolean }) => [key, secret]), [['address', false], ['token', true]])
})

test('only Music Assistant gets the token, and nothing else is reached', () => {
  assert.deepEqual(runtime.network ?? [], [])
  assert.deepEqual(runtime.local.map(({ setting }: { setting: string }) => setting), ['address'])
  assert.deepEqual(runtime.sendTo, { token: ['local:address'] })
})

test('the heart and shuffle follow the tap, before Music Assistant answers', async () => {
  const text = await readFile(new URL('../release/satorusaka.music-assistant.page.widget.json', import.meta.url), 'utf8')
  const found: { type: string; action: { name: string }; policy?: unknown }[] = []
  JSON.parse(text, (_, value) => { if (['like', 'setShuffle'].includes(value?.action?.name)) found.push(value); return value })
  assert.deepEqual([...new Set(found.map(({ action }) => action.name))].sort(), ['like', 'setShuffle'])
  for (const { type, policy } of found) assert.deepEqual([type, policy], ['toggle', { send: 'release', feedback: 'optimistic' }])
})

test('only a small screen leaves out what is next', async () => {
  const { layouts } = await read('release/satorusaka.music-assistant.page.widget.json')
  const without = layouts.filter((layout: object) => !JSON.stringify(layout).includes('page.items')).map(({ size }: { size?: string }) => size)
  assert.deepEqual(without, ['compact', 'compact'])
})

test('the release has one reading for full pages', () => {
  assert.deepEqual(complications.map(({ path }: { path: string }) => path).sort(), ['listening'].map(name => `release/satorusaka.music-assistant.${name}-reading.complication.json`))
})
