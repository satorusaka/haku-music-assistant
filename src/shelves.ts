// The library, a shelf at a time.
import { artists, call, cover, picture, short } from './api.ts'
import type { Context, Item, Player } from './api.ts'
import { longest, most } from './capabilities.ts'
import { lead, playing } from './house.ts'

const minute = 60_000
const kinds: Record<string, string> = { album: 'Album', artist: 'Artist', audiobook: 'Audiobook', playlist: 'Playlist', podcast: 'Podcast', podcast_episode: 'Episode', radio: 'Radio', track: 'Song' }
const recent = { limit: most.covers, order_by: 'last_played_desc' }

type Shelf = { title: string; empty: string; fresh: number; read: (ctx: Context) => Promise<Item[]> }
const shelves = {
  recents: { title: 'Recents', empty: 'Nothing played yet', fresh: 5 * minute, read: ctx => call(ctx, 'music/recently_played_items', { limit: most.covers, media_types: ['album', 'artist', 'audiobook', 'playlist', 'podcast', 'radio', 'track'], fully_played_only: false, user_initiated_only: true }) },
  playlists: { title: 'Playlists', empty: 'No playlists yet', fresh: 15 * minute, read: ctx => call(ctx, 'music/playlists/library_items', recent) },
  albums: { title: 'Albums', empty: 'No albums yet', fresh: 15 * minute, read: ctx => call(ctx, 'music/albums/library_items', recent) },
  radio: { title: 'Radio', empty: 'No radio stations yet', fresh: 15 * minute, read: ctx => call(ctx, 'music/radios/library_items', recent) },
  added: { title: 'Recently added', empty: 'Nothing added yet', fresh: 15 * minute, read: ctx => call(ctx, 'music/albums/library_items', { limit: most.covers, order_by: 'timestamp_added_desc' }) },
  foryou: { title: 'For you', empty: 'No suggestions yet', fresh: 30 * minute, read: suggested },
} satisfies Record<string, Shelf>
export type Name = keyof typeof shelves

type Row = { provider: string; item_id: string }
const own = 'recommendations'
/** What the music services suggest, taking turns. Without any, albums from the library that Music Assistant picked. */
async function suggested(ctx: Context) {
  const rows = await call<Row[]>(ctx, 'music/recommendations'), services = rows.filter(({ provider }) => provider !== own).slice(0, 4)
  const chosen = services.length ? services : rows.filter(({ item_id }) => item_id === 'forgotten_albums' || item_id === 'random_albums')
  const found = await Promise.all(chosen.map(({ provider, item_id }) => call<Item[]>(ctx, 'music/recommendations/items', { provider, item_id }).catch(() => [])))
  const all = Array.from({ length: Math.max(0, ...found.map(({ length }) => length)) }, (_, turn) => found.flatMap(items => items[turn] ?? [])).flat()
  return all.filter((item, index) => all.findIndex(({ uri }) => uri === item.uri) === index)
}

/** A short name for a cover, since some services have very long ones. */
function id(uri: string) {
  let one = 0x811c9dc5, two = 0x1000193
  for (let index = 0; index < uri.length; index++) { one = Math.imul(one ^ uri.charCodeAt(index), 0x01000193); two = Math.imul(two ^ uri.charCodeAt(index), 0x5bd1e995) }
  return (one >>> 0).toString(36) + (two >>> 0).toString(36)
}
const covers = new Map<string, Item>()
const kept = new Map<Name, { at: number; items: Promise<Item[]> }>()
/** Something was played, so the recent ones changed. */
export const played = () => { kept.delete('recents') }
export const forget = () => { kept.clear() }

function read(ctx: Context, name: Name) {
  const known = kept.get(name), shelf: Shelf = shelves[name]
  if (known && ctx.now() - known.at < shelf.fresh) return known.items
  const items = shelf.read(ctx)
  kept.set(name, { at: ctx.now(), items })
  items.catch(() => { if (kept.get(name)?.items === items) kept.delete(name) })
  return items
}

export async function report(ctx: Context, shelf: unknown) {
  const name = typeof shelf === 'string' && shelf in shelves ? shelf as Name : 'recents', { title, empty } = shelves[name]
  const items = (await read(ctx, name)).filter(({ uri, is_playable }) => uri && is_playable !== false).slice(0, most.covers).map(item => {
    const key = id(item.uri)
    covers.set(key, item)
    return { id: key, title: short(item.name, longest.line), line: short(artists(item) || (kinds[item.media_type] ?? ''), longest.line), picture: picture(ctx, cover(item)) }
  })
  const rows = Array.from({ length: Math.ceil(items.length / 4) }, (_, row) => Object.fromEntries([['row', String(row)], ...[0, 1, 2, 3].flatMap(place => {
    const item = items[row * 4 + place]
    return (['id', 'title', 'line', 'picture'] as const).map(part => [part + (place + 1), item?.[part] ?? null])
  })]))
  return { title, note: items.length ? '' : empty, cover: items[0]?.picture ?? null, items, rows }
}

export async function play(ctx: Context, player: Player, args: Record<string, unknown>) {
  const item = covers.get(String(args.id))
  if (!item) throw new Error('That is no longer in the library.')
  // One song goes in front of the queue. An album or a playlist takes its place.
  const option = args.how === 'now' ? item.media_type === 'track' ? 'play' : 'replace' : args.how
  return call(ctx, 'player_queues/play_media', { queue_id: playing(player)?.queue_id ?? lead(player).player_id, media: item.uri, option })
}
