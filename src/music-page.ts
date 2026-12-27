// The Music page: the song, its controls, what follows and which rooms play.
import { background, button, clip, fitList, frame, icon, image, imageColors, input, joined, level, marquee, modify, padding, pager, paint, preview, progress, range, shader, stack, text, toggle, value, when } from 'haku-sdk/widgets'
import type { WidgetNode, WidgetPredicate } from 'haku-sdk/widgets'
import { most, page as capability } from './capabilities.ts'
import { column, cover, firm, has, is, isnt, length, line, lines, make, name, places, quiet, tap, wide, apart } from './parts.ts'
import type { Glyph, Item } from './parts.ts'
import * as sample from './sample.ts'

const page = input('page', capability.name), p = page.field
const playing = { field: p('state'), equals: 'playing' }, titledSong = has(p('title')), queued = is(p('note'), '')

const glyph = (name: Glyph, size: number, action: Parameters<typeof page.action>[0], label: string, args: Record<string, boolean> = {}, look?: 'accent' | 'subdued') =>
  button(undefined, page.action(action), { label, plain: true, args, ...look ? { emphasis: look } : {}, style: () => icon(name, undefined, size, true) })
const either = (...nodes: WidgetNode[]) => stack({ axis: 'horizontal', align: 'center' }, ...nodes)
/** Changes with the tap, and back again when Music Assistant refuses. */
const heart = (size: number) => toggle(p('liked'), page.action('like'), {
  label: 'Favorite', arg: 'on', plain: true, emphasis: 'subdued', policy: { send: 'release', feedback: 'optimistic' },
  style: ({ value: liked }) => either(when(paint(icon('favorite', undefined, size, true), 'accent'), is(liked, true)), when(icon('favorite', undefined, size), isnt(liked, true))),
})
const controls = (size: number) => stack({ axis: 'horizontal', align: 'center', justify: 'between' },
  either(when(glyph('shuffle', size * 0.7, 'setShuffle', 'Shuffle', { shuffle: true }, 'subdued'), isnt(p('shuffle'), true)), when(glyph('shuffle', size * 0.7, 'setShuffle', 'Shuffle', { shuffle: false }, 'accent'), is(p('shuffle'), true))),
  glyph('skip_previous', size, 'previous', 'Previous'),
  either(when(glyph('pause', size * 1.2, 'pause', 'Pause'), playing), when(glyph('play_arrow', size * 1.2, 'play', 'Play'), { ...playing, not: true })),
  glyph('skip_next', size, 'next', 'Next'),
  heart(size * 0.7))

const position = (times: boolean) => when(progress(p('position'), p('duration'), { at: p('positionAt'), running: playing, ...times ? { times: true, seek: { action: page.action('seek'), arg: 'position', when: [is(p('seek'), true)] } } : {} }), has(p('duration')))
const volume = when(range(p('volume'), page.action('setVolume'), { label: 'Volume', arg: 'volume', min: 0, max: 100, step: 1, track: 'groove', ends: { low: 'volume_down', high: 'volume_up' } }), has(p('volume')))
const art = (corner: number) => modify(image(p('artwork'), icon('music_note', undefined, 96, true), 'Artwork', 1), clip(corner))
const square = (corner: number) => stack({ axis: 'vertical', align: 'stretch', justify: 'center', fill: true }, art(corner))
const heading = (words: Parameters<typeof text>[0], size: number, most: number) => text(words, 'title', { size, weight: 'bold', lines: most, leading: 'tight' })
const words = (size: number, most = 2) => lines(6, when(heading(p('title'), size, most), titledSong), when(heading('Nothing playing', size, most), { ...titledSong, present: false }),
  level(marquee(text(joined(' · ', p('artist'), p('album')), 'title', { size: Math.round(size * 0.55), weight: 'regular', lines: 1 })), 'secondary'))

const duration = (of: Parameters<typeof value>[0], until: boolean) => value(of, { format: 'duration', ...until ? { direction: 'until' as const } : {}, style: 'words', level: 'secondary', typography: { size: 14 } })
const left = line(4, when(line(4, duration(p('until'), true), quiet('left', 14)), has(p('until'))), when(line(4, duration(p('left'), false), quiet('left', 14)), has(p('left'))))
const song = (item: Item) => line(8, wide(tap(page.action('jump'), 'Play', { id: item.id! }, line(12, cover(item.picture!, 44, 8), wide(lines(2, name(item.title!, 16), quiet(item.artist!, 13))), firm(when(length(item.length!, 13), has(item.length!)))))),
  when(button(undefined, page.action('remove'), { label: 'Remove', icon: 'close', args: { id: item.id! }, shape: 'round', size: 'small', look: 'quiet' }), is(item.fixed!, false)))
const next = column(12, apart(12, name('Up next', 18), firm(line(14, left, pager({ count: false })))),
  when(level(text(p('note'), 'body', { size: 15, lines: 2 }), 'secondary'), isnt(p('note'), '')),
  when(fitList(p('items'), { limit: most.pageSongs, key: item => item.id!, overflow: 'page', row: item => modify(song(item), frame({ width: 'fill', height: 56 })) }), queued))

const room = (item: Item, glyph: Glyph) => line(6, icon(glyph, undefined, 18), name(item.name!, 14))
const switches = (items: Item[]) => stack({ axis: 'horizontal', align: 'center', gap: 10 }, ...items.flatMap(item => [
  when(button(undefined, page.action('leave'), { label: 'Remove', args: { id: item.id! }, shape: 'wide', look: 'accent', style: () => room(item, 'check') }), is(item.member!, true), is(item.fixed!, false)),
  when(modify(stack({ axis: 'horizontal', align: 'center', justify: 'center', gap: 6, fill: true }, icon('speaker', undefined, 18), name(item.name!, 14)), padding({ horizontal: 14, vertical: 0 }), frame({ width: 'fill', height: 30 }), background('accentWash'), clip(15)), is(item.member!, true), is(item.fixed!, true)),
  when(button(undefined, page.action('add'), { label: 'Add', args: { id: item.id! }, shape: 'wide', style: () => room(item, 'add') }), is(item.member!, false)),
]))
/** The first four speakers, two on a line where it is narrow. */
const rooms = (narrow = false) => modify(lines(0, fitList(p('speakers'), { limit: 1, key: row => row.row!, remainder: false, row: row => {
  const items = places(row, 'id', 'name', 'member', 'fixed')
  return modify(narrow ? lines(10, switches(items.slice(0, 2)), switches(items.slice(2))) : lines(0, switches(items)), frame({ width: 'fill' }))
} })), frame({ width: 'fill', height: narrow ? 98 : 44 }))

const wallpaper = shader('meshGradient', { colors: imageColors(p('artwork')), speed: 0.15 })
const beside = (gap: number, ...nodes: WidgetNode[]) => stack({ axis: 'horizontal', align: 'stretch', gap, fill: true }, ...nodes)
/** In the middle of the height it gets. */
const middle = (gap: number, ...nodes: WidgetNode[]) => stack({ axis: 'vertical', align: 'stretch', justify: 'center', gap, fill: true }, ...nodes)
const inset = { vertical: 28, start: 32, end: 32 }
const resting = (across: boolean) => stack({ axis: across ? 'horizontal' : 'vertical', align: across ? 'center' : 'stretch', gap: 36, fill: true }, square(16), across ? wide(lines(20, words(48, 3), position(false))) : lines(20, words(44), position(false)))
const player = (title: number) => lines(32, lines(18, words(title), position(true), controls(40)), volume)

export default preview(make('page', 'Music', [page], {
  'page/landscape': { padding: inset, background: wallpaper, root: column(20, beside(28, square(14), wide(middle(0, player(30)))), rooms()), ambient: resting(true) },
  'page/regular/landscape': { padding: inset, background: wallpaper, root: column(24, beside(40, wide(middle(18, art(16), player(30))), wide(next)), rooms()), ambient: resting(true) },
  'page/portrait': { padding: inset, background: wallpaper, root: column(20, art(16), player(30), rooms(true)), ambient: resting(false) },
  'page/regular/portrait': { padding: inset, background: wallpaper, root: column(24, stack({ axis: 'horizontal', align: 'center', gap: 28 }, modify(art(16), frame({ width: 260, height: 260 })), wide(middle(0, player(30)))), next, rooms()), ambient: resting(false) },
}), { at: sample.at, zone: sample.zone, reports: { page: sample.page } })
