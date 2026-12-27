// What Haku knows of the speakers and their queues. Read once over HTTP, then kept up to date by the socket.
import type { RuntimeConnectionEvent } from 'haku-sdk/runtime'
import { base, call, supported } from './api.ts'
import type { Context, Item, Player, Queue, Song } from './api.ts'
import { most } from './capabilities.ts'

export const players = new Map<string, Player>()
export const queues = new Map<string, Queue>()
/** The songs from the current one on, for each queue. `stale` ones are read again before the next report. */
const songs = new Map<string, { from: number; items: Song[]; stale: boolean }>()

/** Whether each current song is liked, and its address in the library if it is there. A queue only knows this from when a song was added. */
const hearts = new Map<string, { liked: boolean; library: string | null }>()
export const liked = (item: Item) => hearts.get(item.uri)?.liked ?? item.favorite === true

const socket = 'events'
let opened = false
/** False while something may have changed that the socket didn't say. */
let current = false
let user: string | undefined

export const shown = (player: Player) => player.enabled && !player.hide_in_ui && !player.private && !player.needs_setup
/** The one that plays for this speaker: itself, or the group or speaker it follows. */
export const lead = (player: Player): Player => players.get(player.active_group ?? player.synced_to ?? '') ?? player
/** The queue a speaker plays, or null while it plays something else, such as AirPlay. */
export function playing(player: Player): Queue | null {
  const first = lead(player), source = first.active_source
  if (source && source !== first.player_id && !queues.has(source)) return null
  return queues.get(source ?? '') ?? queues.get(first.player_id) ?? null
}
export const upcoming = (queue: Queue) => songs.get(queue.queue_id)?.items ?? []

/** Reads every speaker and queue. */
export async function read(ctx: Context) {
  const [everyone, all] = await Promise.all([call<Player[]>(ctx, 'players/all'), call<Queue[]>(ctx, 'player_queues/all')])
  players.clear(); queues.clear(); songs.clear(); hearts.clear()
  for (const player of everyone) players.set(player.player_id, player)
  for (const queue of all) queues.set(queue.queue_id, queue)
  current = true
  await catchUp(ctx)
}
export const upToDate = (ctx: Context) => current ? catchUp(ctx) : read(ctx)

/** Reads the songs of queues that changed. A queue nobody plays keeps its songs until someone does. */
async function catchUp(ctx: Context) {
  for (const { queue_id, items } of queues.values()) if (!items) songs.delete(queue_id)
  const wanted = [...queues.values()].filter(({ queue_id, items, current_index }) => {
    const known = songs.get(queue_id)
    return items > 0 && (!known || known.stale || known.from !== (current_index ?? 0))
  })
  // Haku lets a module ask four things at once.
  while (wanted.length) await Promise.all(wanted.splice(0, 4).map(async ({ queue_id, current_index }) => {
    const from = current_index ?? 0
    songs.set(queue_id, { from, items: await call<Song[]>(ctx, 'player_queues/items', { queue_id, limit: most.songs, offset: from }), stale: false })
  }))
  await look(ctx)
}

/** Asks for the hearts of the songs that are on now. A song of a music service has one once it is in the library. */
async function look(ctx: Context) {
  const on = new Map([...queues.values()].flatMap(({ items, current_item }) => { const item = items ? current_item?.media_item : null; return item?.media_type === 'track' ? [[item.uri, item] as const] : [] }))
  for (const uri of hearts.keys()) if (!on.has(uri)) hearts.delete(uri)
  const wanted = [...on.values()].filter(({ uri, item_id, provider }) => !hearts.has(uri) && item_id && provider)
  while (wanted.length) await Promise.all(wanted.splice(0, 4).map(async ({ uri, item_id, provider }) => {
    // Without an answer the queue's own word stands.
    const found = await call<Item | null>(ctx, 'music/get_library_item', { media_type: 'track', item_id, provider_instance_id_or_domain: provider }).catch(() => undefined)
    if (found !== undefined) hearts.set(uri, { liked: found?.favorite === true, library: found?.uri ?? (provider === 'library' ? uri : null) })
  }))
}

export async function connect(ctx: Context) {
  if (opened) return
  // Music Assistant may say more at once than Haku hands over, such as a long queue. What was left out is read again.
  await ctx.connections.open(socket, `${base(ctx).replace(/^http/, 'ws')}/ws`, { skipLarge: true })
  opened = true
}

type Change = { listed: boolean; changed: boolean; played: boolean }
/** Takes in what the socket said, and tells whether the list of speakers changed and whether anything did. */
export async function hear(ctx: Context, events: readonly RuntimeConnectionEvent[]): Promise<Change> {
  const change: Change = { listed: false, changed: false, played: false }
  let reread = false
  for (const event of events) {
    if (event.type === 'closed') current = false
    if (event.type === 'dropped' || event.type === 'skipped') { current = false; reread = true }
    if (event.type !== 'message') continue
    const said = JSON.parse(String(event.data)) as { event?: string; object_id?: string; data?: any; server_version?: string; message_id?: string; error_code?: number; result?: { user?: { user_id: string } } }
    // It introduces itself on every connection, also when Haku connects again.
    if (said.server_version) {
      supported(said.server_version)
      await ctx.connections.send(socket, JSON.stringify({ message_id: 'auth', command: 'auth', args: { token: ctx.secret('token') } }))
    } else if (said.message_id === 'auth') {
      if (!said.result) throw ctx.keyRejected('Music Assistant refused the token, which may have expired. Make a new one in Music Assistant.')
      user = said.result.user?.user_id
      // From here on it says what changes. What changed before that is read now.
      reread = true
    } else if (said.event) take(said.event, said.object_id ?? '', said.data, change, ctx.now())
  }
  if (reread) {
    const before = list()
    await read(ctx)
    change.changed = true
    change.listed ||= list() !== before
  } else if (change.changed && current) await catchUp(ctx)
  return change
}
const list = () => JSON.stringify([...players.values()].filter(shown).map(({ player_id, name, type }) => [player_id, name, type]).sort())

function take(event: string, id: string, data: any, change: Change, now: number) {
  switch (event) {
    case 'player_added': case 'player_updated': {
      if (!data) return
      const before = players.get(id)
      players.set(id, data)
      change.changed = true
      change.listed ||= before ? shown(before) !== shown(data) || (shown(data) && (before.name !== data.name || before.type !== data.type)) : shown(data)
      return
    }
    case 'player_removed': {
      const gone = players.get(id)
      change.listed ||= !!gone && shown(gone)
      players.delete(id); queues.delete(id); songs.delete(id)
      change.changed = true
      return
    }
    case 'queue_added': case 'queue_updated':
      if (data) { queues.set(id, data); change.changed = true }
      return
    case 'queue_items_updated': {
      const known = songs.get(id)
      if (data?.queue_id) queues.set(id, data)
      if (known) known.stale = true
      change.changed = true
      return
    }
    case 'queue_time_updated': {
      const queue = queues.get(id)
      if (queue && typeof data === 'number') { queues.set(id, { ...queue, elapsed_time: data, elapsed_time_last_updated: now / 1000 }); change.changed = true }
      return
    }
    case 'favorite_updated': {
      if (!data || (data.user_id && user && data.user_id !== user)) return
      for (const [uri, heart] of hearts) {
        if (heart.library === data.uri) heart.liked = data.favorite === true
        // A like puts a song in the library, so this may be one that wasn't there yet.
        else if (!heart.library) hearts.delete(uri)
      }
      change.changed = true
      return
    }
    case 'media_item_played': case 'playlog_updated':
      change.played = true
  }
}
