import { artwork, choiceSetting, input, modify, frame, pager, preview, stack, when, button, fitList } from 'haku-sdk/widgets'
import { library as capability, most } from './capabilities.ts'
import { caption, column, cover, has, line, lines, make, name, pages, quiet, spread, tap, titled, unless, wide } from './parts.ts'
import type { Item } from './parts.ts'
import * as sample from './sample.ts'

const settings = {
  shelf: choiceSetting('Shelf', 'recents', [{ value: 'recents', label: 'Recents' }, { value: 'playlists', label: 'Playlists' }, { value: 'albums', label: 'Albums' }, { value: 'radio', label: 'Radio' }, { value: 'added', label: 'Recently added' }, { value: 'foryou', label: 'For you' }]),
  tap: choiceSetting('On tap', 'now', [{ value: 'now', label: 'Play now' }, { value: 'next', label: 'Play next' }, { value: 'add', label: 'Add to queue' }]),
}
const library = input('library', capability.name, { settings: ['shelf', 'tap'] }), l = library.field
const some = unless('library_music', l('note'))
const play = library.action('play')
const places = ['1', '2', '3', '4'] as const, side = 64

/** Rows of four covers. The last one can be short. */
const four = (words: boolean) => (row: Item) => stack({ axis: 'horizontal', align: 'start', justify: 'between', gap: 6 }, ...places.map(place => modify(lines(0,
  when(tap(play, 'Play', { id: row[`id${place}`]!, how: row.how! }, lines(3, cover(row[`picture${place}`]!, side, 8), ...words ? [lines(0, name(row[`title${place}`]!, 11), quiet(row[`line${place}`]!, 10))] : [])), has(row[`id${place}`]!))), frame({ width: side }))))
const arrows = pager({ count: false }), heading = titled('library_music', l('title'), arrows)
const entry = (item: Item) => wide(tap(play, 'Play', { id: item.id!, how: item.how! }, line(10, cover(item.picture!, 42), wide(lines(1, name(item.title!), quiet(item.line!))))))

export default preview(make('library', 'Library', [library], {
  '2x2': artwork(some(spread(4, caption('library_music', l('title')), fitList(l('items'), { limit: 1, key: item => item.id!, overflow: 'page', row: item => modify(line(8, wide(lines(0, name(item.title!, 14), quiet(item.line!))),
    button(undefined, play, { label: 'Play', icon: 'play_arrow', args: { id: item.id!, how: item.how! }, shape: 'round', look: 'accent' })), frame({ width: 'fill', height: 48 })) }))), { image: l('cover'), fill: 'image', when: [has(l('cover'))] }),
  '2x3..2x8': some(column(8, caption('library_music', l('title')), pages(l('items'), most.covers, 48, 'id', entry), arrows)),
  '4x2..4x3': some(column(8, heading, pages(l('rows'), most.covers / 4, side + 6, 'row', four(false)))),
  '4x4..4x8': some(column(8, heading, pages(l('rows'), most.covers / 4, side + 38, 'row', four(true)))),
}, settings), { at: sample.at, zone: sample.zone, reports: { library: sample.library } })
