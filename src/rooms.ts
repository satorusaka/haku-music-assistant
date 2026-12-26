// Which speakers play together, and what plays elsewhere.
import { artists, call, cover, inFours, picture, pictured, short } from './api.ts'
import type { Context, Player } from './api.ts'
import { longest, most } from './capabilities.ts'
import { lead, players, playing, queues, shown } from './house.ts'

const active = ({ playback_state }: Player) => playback_state === 'playing' || playback_state === 'paused'
const title = (player: Player) => playing(player)?.current_item?.media_item?.name ?? player.current_media?.title ?? ''
const together = (first: Player) => new Set([first.player_id, ...first.group_members])
const byName = (one: Player, other: Player) => one.name.localeCompare(other.name)

/** The lead speaker, then all that play with it or could. */
function candidates(player: Player) {
  const first = lead(player), members = together(first)
  const others = [...new Set([...first.group_members, ...first.can_group_with])].filter(id => id !== first.player_id).flatMap(id => players.get(id) ?? []).filter(other => other.available && (shown(other) || members.has(other.player_id)))
  return { first, members, speakers: [first, ...others.sort(byName)].slice(0, most.speakers) }
}
const fixed = (first: Player, { player_id }: Player) => player_id === first.player_id || !!first.static_group_members?.includes(player_id)
const level = (player: Player) => player.volume_control === 'none' || player.volume_level === null ? null : Math.round(Math.min(100, Math.max(0, player.volume_level)))
const grouped = (first: Player) => first.type === 'group' || first.group_members.length > 1

export function group(_: Context, player: Player) {
  if (!player.available) return null
  const { first, members, speakers } = candidates(player)
  const volume = grouped(first) ? first.group_volume : level(first)
  const items = speakers.map(speaker => ({
    id: speaker.player_id, name: short(speaker.name, 80), member: members.has(speaker.player_id), fixed: fixed(first, speaker), volume: speaker.type === 'group' ? null : level(speaker),
    detail: speaker === first ? (active(first) ? short(title(first)) : first.powered === false ? 'Off' : '')
      : members.has(speaker.player_id) ? 'Grouped' : speaker.powered === false ? 'Off' : speaker.playback_state === 'playing' ? short(`Playing ${title(speaker)}`) : '',
  }))
  return {
    note: items.length > 1 ? '' : short(`${player.name} can’t play together with others`, 80), volume: volume === null ? null : Math.round(volume),
    together: items.filter(({ member }) => member).length, speakers: items, rows: inFours(items, 'id', 'name', 'member', 'fixed'),
  }
}

export async function regroup(ctx: Context, player: Player, action: string, args: Record<string, unknown>) {
  const { first, members, speakers } = candidates(player), target_player = first.player_id
  if (action === 'setVolume') return call(ctx, grouped(first) ? 'players/cmd/group_volume' : 'players/cmd/volume_set', { player_id: target_player, volume_level: args.volume })
  const speaker = speakers.find(({ player_id }) => player_id === args.id)
  if (!speaker) throw new Error('That speaker can’t play together with this one.')
  const player_id = speaker.player_id
  if (action === 'nudge') {
    const before = level(speaker)
    if (before === null) throw new Error(`Music Assistant can’t set the volume of ${speaker.name}.`)
    const volume_level = Math.min(100, Math.max(0, before + Number(args.by)))
    // The next tap may come before Music Assistant has said the new volume.
    players.set(player_id, { ...speaker, volume_level })
    return call(ctx, 'players/cmd/volume_set', { player_id, volume_level })
  }
  if (action === 'add') return members.has(player_id) ? undefined : call(ctx, 'players/cmd/set_members', { target_player, player_ids_to_add: [player_id] })
  if (fixed(first, speaker)) throw new Error(`${speaker.name} can’t leave this group.`)
  return call(ctx, 'players/cmd/set_members', { target_player, player_ids_to_remove: [player_id] })
}

/** The other speakers that play or paused something from their queue, each group once. */
const elsewhereOf = (player: Player) => [...players.values()].filter(other => shown(other) && other.available && lead(other) === other && other !== lead(player) && active(other) && playing(other)?.items)
export function elsewhere(ctx: Context, player: Player) {
  if (!player.available) return null
  const others = elsewhereOf(player).sort((one, other) => Number(other.playback_state === 'playing') - Number(one.playback_state === 'playing') || byName(one, other)).slice(0, most.rooms)
  const items = others.map(other => {
    const song = playing(other)!.current_item, item = song?.media_item, extra = together(other).size - 1
    return {
      id: other.player_id, room: short(other.name, 70) + (other.type !== 'group' && extra ? ` + ${extra}` : ''), playing: other.playback_state === 'playing',
      title: short(item?.name || other.current_media?.title || song?.name), artist: short(artists(item) || other.current_media?.artist, longest.line),
      picture: picture(ctx, song?.image, 512) ?? picture(ctx, cover(item), 512) ?? pictured(ctx, other.current_media?.image_url),
    }
  })
  return { note: items.length ? '' : 'Nothing plays in other rooms', cover: items[0]?.picture ?? null, items }
}
export async function bring(ctx: Context, player: Player, args: Record<string, unknown>) {
  const other = elsewhereOf(player).find(({ player_id }) => player_id === args.id)
  if (!other) throw new Error('Nothing plays there now.')
  const here = lead(player).player_id
  return call(ctx, 'player_queues/transfer', { source_queue_id: playing(other)!.queue_id, target_queue_id: queues.has(here) ? here : player.player_id, auto_play: true })
}
