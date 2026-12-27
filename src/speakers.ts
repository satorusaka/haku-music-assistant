// Each speaker as a normal media player.
import { artists, call, cover, picture, pictured, short } from './api.ts'
import type { Context, Player, Queue } from './api.ts'
import { lead, playing } from './house.ts'

const iso = (seconds: number) => new Date(Math.round(seconds * 1000)).toISOString()
const state = (player: Player) => player.playback_state === 'playing' || player.playback_state === 'paused' ? player.playback_state : 'idle'

/** The position each queue or speaker was last reported at. */
const kept = new Map<string, { song: string; position: number; at: number }>()
/** Haku moves a position on by itself, so one that only moved with the clock stays as it was reported. */
function position(id: string, song: string, moves: boolean, position: number, at: number) {
  const before = kept.get(id)
  if (before && before.song === song && Math.abs(before.position + (moves ? at - before.at : 0) - position) < 2) return before
  const now = { song, position, at }
  kept.set(id, now)
  return now
}

const none = { title: null, artist: null, album: null, artwork: null, duration: null, position: null, positionAt: null }
function track(ctx: Context, player: Player, queue: Queue | null) {
  const first = lead(player), now = state(player)
  if (now === 'idle') return none
  const song = queue?.current_item, media = first.current_media ?? player.current_media
  if (!song && !media) return none
  const item = song?.media_item, length = song ? song.duration : media!.duration
  const at = song ? { position: queue!.elapsed_time, at: queue!.elapsed_time_last_updated } : { position: media!.elapsed_time ?? first.elapsed_time, at: media!.elapsed_time_last_updated ?? first.elapsed_time_last_updated }
  const place = at.position === null || !at.at ? null : position(song ? queue!.queue_id : first.player_id, `${song?.queue_item_id ?? media!.title} ${now}`, now === 'playing', Math.max(0, at.position), at.at)
  return {
    // A radio station names the song it plays in the player, not in the queue.
    title: short((item?.media_type === 'radio' ? media?.title : item?.name) || media?.title || item?.name || song?.name, 256) || null,
    artist: short(artists(item) || media?.artist, 256) || null, album: short(item?.album?.name || media?.album, 256) || null,
    artwork: (song && (picture(ctx, song.image, 512) ?? picture(ctx, cover(item), 512))) ?? pictured(ctx, media?.image_url),
    duration: length && length > 0 ? length : null, position: place && place.position, positionAt: place && iso(place.at),
  }
}

export function report(ctx: Context, player: Player) {
  if (!player.available) return null
  const queue = playing(player), first = lead(player)
  const source = queue ? null : first.source_list?.find(({ id }) => id === first.active_source) ?? null
  const now = track(ctx, player, queue), own = !!queue && !queue.is_dynamic
  const can = (what: 'can_play_pause' | 'can_next_previous' | 'can_seek') => queue ? queue.items > 0 : !!source?.[what]
  const level = player.type === 'group' ? player.group_volume : player.volume_level
  const volume = player.volume_control === 'none' || level === null ? null : Math.round(Math.min(100, Math.max(0, level)))
  return {
    state: state(player), isOn: player.powered !== false, ...now, source: source && short(source.name, 120), sources: [], app: null,
    shuffle: own ? queue.shuffle_enabled : null, repeat: own && queue.repeat_mode !== 'unknown' ? queue.repeat_mode : null, repeatModes: own ? ['off', 'all', 'one'] : [], volume,
    supports: { play: can('can_play_pause'), pause: can('can_play_pause'), next: can('can_next_previous'), previous: can('can_next_previous'), seek: can('can_seek') && now.duration !== null,
      setVolume: volume !== null, setPower: player.power_control !== 'none', shuffle: own, repeat: own, source: false },
  }
}

export async function control(ctx: Context, player: Player, action: string, args: Record<string, unknown>) {
  const player_id = player.player_id, queue_id = playing(player)?.queue_id
  switch (action) {
    case 'play': case 'pause': case 'next': case 'previous': return call(ctx, `players/cmd/${action}`, { player_id })
    case 'seek': return call(ctx, 'players/cmd/seek', { player_id, position: Math.round(Number(args.position)) })
    case 'setVolume': return call(ctx, player.type === 'group' ? 'players/cmd/group_volume' : 'players/cmd/volume_set', { player_id, volume_level: args.volume })
    case 'setPower': return call(ctx, 'players/cmd/power', { player_id, powered: args.isOn })
    case 'setShuffle': if (queue_id) return call(ctx, 'player_queues/shuffle', { queue_id, shuffle_enabled: args.shuffle }); break
    case 'setRepeat': if (queue_id) return call(ctx, 'player_queues/repeat', { queue_id, repeat_mode: args.repeat })
  }
  throw new Error(`${player.name} can’t do that now.`)
}
