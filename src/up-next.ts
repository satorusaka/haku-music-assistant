import { alternatives, capsule, icon, input, level, modify, frame, pager, preview, setting, toggleSetting, value, when, button } from 'haku-sdk/widgets'
import type { WidgetNode } from 'haku-sdk/widgets'
import { most, queue as capability } from './capabilities.ts'
import { accent, caption, column, cover, firm, has, is, isnt, length, line, lines, make, name, pages, quiet, spread, tap, titled, unless, wide } from './parts.ts'
import type { Item } from './parts.ts'
import * as sample from './sample.ts'

const queue = input('queue', capability.name), q = queue.field
const settings = { remove: toggleSetting('Remove button', true) }
const some = unless('queue_music', q('note'))

const title = (item: Item, points = 13) => line(0, when(accent(name(item.title!, points)), is(item.now!, true)), when(name(item.title!, points), is(item.now!, false)))
/** A tap plays the song. */
const song = (item: Item, side: number, ...end: WidgetNode[]) => wide(tap(queue.action('play'), 'Play', { id: item.id! }, line(10, cover(item.picture!, side), wide(lines(1, title(item), quiet(item.artist!))), ...end)))
const remove = (item: Item) => when(button(undefined, queue.action('remove'), { label: 'Remove', icon: 'close', args: { id: item.id! }, shape: 'round', size: 'small', look: 'quiet' }), is(setting(settings, 'remove'), true), is(item.fixed!, false))
const full = (side: number) => (item: Item) => line(8, song(item, side, firm(line(0, when(accent(icon('graphic_eq', undefined, 18)), is(item.now!, true)), when(length(item.length!), is(item.now!, false), isnt(item.length!, ''))))), remove(item))
const small = (side: number) => (item: Item) => song(item, side)

const time = (of: Parameters<typeof value>[0], until: boolean) => value(of, { format: 'duration', ...until ? { direction: 'until' as const } : {}, style: 'words', level: 'secondary', typography: { size: 12 } })
const left = firm(line(12, when(line(4, time(q('until'), true), quiet('left', 12)), has(q('until'))), when(line(4, time(q('left'), false), quiet('left', 12)), has(q('left'))), pager({ count: false })))
const arrows = pager({ count: false })

export default preview(make('up-next', 'Up next', [queue], {
  '2x1..4x1': capsule(line(10, cover(q('next.picture'), 44, 22), wide(lines(0, quiet('Up next', 11), when(name(q('next.title')), has(q('next.title'))), when(name('Nothing'), { ...has(q('next.title')), present: false }))))),
  '2x2': some(column(2, caption('queue_music', '', arrows), pages(q('items'), most.songs, 38, 'id', small(34)))),
  '2x3..3x8': some(column(8, caption('queue_music', 'Up next'), pages(q('items'), most.songs, 46, 'id', small(38)), arrows)),
  '4x2': some(column(2, titled('queue_music', 'Up next', arrows), pages(q('items'), most.songs, 38, 'id', full(34)))),
  '4x3..4x8': some(column(6, titled('queue_music', 'Up next', arrows), pages(q('items'), most.songs, 43, 'id', full(38)))),
  '6x3..8x8': some(column(6, titled('queue_music', 'Up next', left), pages(q('items'), most.songs, 43, 'id', full(38)))),
}, settings), { at: sample.at, zone: sample.zone, reports: { queue: sample.queue } })
