// The songs of a speaker, the current one first.
import { artists, call, cover, picture, short } from './api.ts'
import type { Context, Player, Queue, Song } from './api.ts'
import { longest, most } from './capabilities.ts'
import { lead, liked as hearted, playing, upcoming } from './house.ts'

const words = (ctx: Context, { name, image, media_item: item }: Song) => ({ title: short(item?.name || name), artist: short(artists(item), longest.line), picture: picture(ctx, image, 160) ?? picture(ctx, cover(item), 160) })
/** Songs up to here have started to load, so Music Assistant keeps them where they are. */
const locked = (queue: Queue) => queue.current_index === null ? -1 : Math.max(queue.current_index, queue.last_locked_index ?? -1)
const places = (queue: Queue) => upcoming(queue).map((song, index) => ({ song, now: index === 0 && queue.current_index !== null, fixed: (queue.current_index ?? 0) + index <= locked(queue) }))

/** "3:20", or "1:02:05" for a long one. */
function clock(duration: number | null) {
  if (!duration) return ''
  const seconds = Math.round(duration), two = (part: number) => String(part).padStart(2, '0'), hours = Math.floor(seconds / 3600), minutes = Math.floor(seconds / 60) % 60
  return `${hours ? `${hours}:${two(minutes)}` : minutes}:${two(seconds % 60)}`
}

/** How many seconds the queue still has, or null when that can't be known. */
function rest(queue: Queue, songs: Song[]) {
  if (!songs.length || queue.repeat_mode !== 'off' || (queue.current_index ?? 0) + songs.length < queue.items || songs.some(({ duration }) => !duration)) return null
  return Math.max(0, Math.round(songs.reduce((total, { duration }) => total + duration!, 0) - queue.elapsed_time))
}
/** The end each queue was last reported to have. Every answer is a little off, which would be news each time. */
const ends = new Map<string, number>()
function end(queue: Queue, left: number) {
  const now = Math.round((queue.elapsed_time_last_updated + left) * 1000), before = ends.get(queue.queue_id)
  if (before === undefined || Math.abs(before - now) > 3000) ends.set(queue.queue_id, now)
  return new Date(ends.get(queue.queue_id)!).toISOString()
}

const nothing = { playing: false, liked: null, until: null, left: null, following: 0, next: null, items: [] }
export function report(ctx: Context, player: Player) {
  if (!player.available) return null
  const queue = playing(player), first = lead(player)
  if (!queue) return { ...nothing, note: `Playing from ${short(first.source_list?.find(({ id }) => id === first.active_source)?.name ?? 'something else', 60)}` }
  const songs = upcoming(queue)
  if (!songs.length) return { ...nothing, note: 'Nothing up next' }
  const left = rest(queue, songs), plays = first.playback_state === 'playing', item = queue.current_item?.media_item
  return {
    note: '', playing: plays, liked: item && item.media_type === 'track' ? hearted(item) : null,
    until: plays && left !== null ? end(queue, left) : null, left: plays ? null : left, following: Math.max(0, queue.items - 1 - (queue.current_index ?? -1)),
    next: songs[1] ? words(ctx, songs[1]) : null,
    items: places(queue).slice(0, most.songs).map(({ song, now, fixed }) => ({ id: song.queue_item_id, ...words(ctx, song), length: clock(song.duration), now, fixed })),
  }
}

export async function control(ctx: Context, player: Player, action: string, args: Record<string, unknown>) {
  const queue = playing(player)
  if (!queue) throw new Error(`${player.name} plays something else than the queue.`)
  const queue_id = queue.queue_id
  if (action === 'like') {
    const item = queue.current_item?.media_item
    if (item?.media_type !== 'track') throw new Error('This can’t be a favourite.')
    // Null clears the heart. False would be a thumbs down.
    return call(ctx, 'music/favorites/set_item', { item: item.uri, favorite: args.on ? true : null })
  }
  const found = places(queue).find(({ song }) => song.queue_item_id === args.id)
  if (!found) throw new Error('That song is no longer in the queue.')
  if (action === 'play') return found.now && lead(player).playback_state === 'playing' ? undefined : call(ctx, 'player_queues/play_index', { queue_id, index: args.id })
  if (found.fixed) throw new Error('That song is already loading.')
  return call(ctx, 'player_queues/delete_item', { queue_id, item_id_or_index: args.id })
}
