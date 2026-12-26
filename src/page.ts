// The Music page: a speaker, its queue and its group together.
import { short } from './api.ts'
import type { Context, Player } from './api.ts'
import { longest, most } from './capabilities.ts'
import * as songs from './queue.ts'
import * as rooms from './rooms.ts'
import * as speakers from './speakers.ts'

const cut = (words: string | null, length: number) => words && short(words, length)

export function report(ctx: Context, player: Player) {
  const media = speakers.report(ctx, player), queue = songs.report(ctx, player), group = rooms.group(ctx, player)
  if (!media || !queue || !group) return null
  const { state, duration, position, positionAt, shuffle, artwork, supports } = media, { note, liked, until, left } = queue
  return {
    note, state, title: cut(media.title, longest.name), artist: cut(media.artist, longest.line), album: cut(media.album, longest.name), artwork, duration, position, positionAt, shuffle, seek: supports.seek,
    volume: group.volume, liked, until, left,
    items: queue.items.filter(({ now }) => !now).slice(0, most.pageSongs).map(({ now, ...song }) => song),
    speakers: group.speakers.slice(0, most.pageSpeakers).map(({ id, name, member, fixed }) => ({ id, name, member, fixed })),
  }
}

export function control(ctx: Context, player: Player, action: string, args: Record<string, unknown>) {
  switch (action) {
    case 'jump': return songs.control(ctx, player, 'play', args)
    case 'remove': case 'like': return songs.control(ctx, player, action, args)
    case 'leave': return rooms.regroup(ctx, player, 'remove', args)
    case 'add': case 'setVolume': return rooms.regroup(ctx, player, action, args)
    default: return speakers.control(ctx, player, action, args)
  }
}
