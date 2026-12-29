// Speakers: which play together. Play here: what other rooms play.
import { artwork, button, capsule, fitList, frame, icon, input, level, modify, pager, preview, range, stack, text, value, when } from 'haku-sdk/widgets'
import type { WidgetNode } from 'haku-sdk/widgets'
import { elsewhere as elsewhereCapability, group as groupCapability, most } from './capabilities.ts'
import { accent, caption, column, cover, firm, has, is, isnt, line, lines, make, name, pages, places, quiet, single, tap, titled, unless, wide } from './parts.ts'
import type { Item } from './parts.ts'
import * as sample from './sample.ts'

const group = input('group', groupCapability.name), g = group.field
const joined = (item: Item) => is(item.member!, true), apartFrom = (item: Item) => is(item.member!, false)
const glyph = (item: Item, size: number) => line(0, when(accent(icon('speaker', undefined, size, true)), joined(item)), when(level(icon('speaker', undefined, size), 'secondary'), apartFrom(item)))
const nudge = (item: Item, by: number) => button(undefined, group.action('nudge'), { label: by > 0 ? 'Louder' : 'Quieter', icon: by > 0 ? 'add' : 'remove', args: { id: item.id!, by }, shape: 'round', size: 'small', look: 'quiet' })
const volume = (item: Item) => when(firm(line(0, nudge(item, -5), modify(stack({ axis: 'horizontal', align: 'center', justify: 'center' }, value(item.volume!, { digits: 0, typography: { size: 12, weight: 'medium' } })), frame({ width: 22 })), nudge(item, 5))), joined(item), has(item.volume!))
const pill = (item: Item) => firm(line(0,
  when(button(undefined, group.action('remove'), { label: 'Playing', icon: 'check', args: { id: item.id! }, shape: 'pill', size: 'small', look: 'accent' }), joined(item), is(item.fixed!, false)),
  when(button(undefined, group.action('add'), { label: 'Add', icon: 'add', args: { id: item.id! }, shape: 'pill', size: 'small' }), apartFrom(item))))
const speaker = (item: Item) => line(10, glyph(item, 22), wide(lines(1, name(item.name!), when(quiet(item.detail!), isnt(item.detail!, '')))), volume(item), pill(item))
/** A tap adds or removes the speaker. */
const switched = (item: Item, node: WidgetNode) => [
  when(tap(group.action('remove'), 'Remove', { id: item.id! }, node), joined(item), is(item.fixed!, false)), when(tap(group.action('add'), 'Add', { id: item.id! }, node), apartFrom(item)), when(node, is(item.fixed!, true), joined(item)),
]
const short = (item: Item) => lines(0, ...switched(item, line(8, when(accent(icon('check_circle', undefined, 22, true)), joined(item)), when(level(icon('add_circle', undefined, 22), 'secondary'), apartFrom(item)), wide(lines(0, name(item.name!), when(quiet(item.detail!), isnt(item.detail!, '')))))))
const icons = (item: Item) => lines(0, ...switched(item, stack({ axis: 'vertical', align: 'center', gap: 4 }, glyph(item, 28), text(item.name!, 'body', { size: 11, lines: 1 }))))
const slider = when(range(g('volume'), group.action('setVolume'), { label: 'Volume', arg: 'volume', min: 0, max: 100, step: 1, track: 'groove', ends: { low: 'volume_down', high: 'volume_up' } }), has(g('volume')))
const some = unless('speaker_group', g('note')), arrows = pager({ count: false })

export const speakersWidget = preview(make('speakers', 'Speakers', [group], {
  '2x2': some(column(2, caption('speaker_group', '', arrows), pages(g('speakers'), most.speakers, 38, 'id', short))),
  '2x3..2x8': some(column(8, caption('speaker_group', 'Speakers'), pages(g('speakers'), most.speakers, 46, 'id', short), arrows)),
  '4x2': some(column(6, titled('speaker_group', 'Speakers', arrows), pages(g('rows'), most.speakers / 4, 52, 'row', row => stack({ axis: 'horizontal', align: 'start', justify: 'between', gap: 4 },
    ...places(row, 'id', 'name', 'member', 'fixed').map(item => modify(lines(0, when(icons(item), has(item.id!))), frame({ width: 64 }))))), slider)),
  '4x3..4x8': some(column(8, titled('speaker_group', 'Speakers', arrows), pages(g('speakers'), most.speakers, 43, 'id', speaker), slider)),
}), { at: sample.at, zone: sample.zone, reports: { group: sample.group } })

const elsewhere = input('elsewhere', elsewhereCapability.name), e = elsewhere.field
const here = (item: Item, shape: 'pill' | 'wide') => button(undefined, elsewhere.action('bring'), { label: 'Play here', args: { id: item.id! }, shape, size: 'small', ...shape === 'wide' ? { look: 'accent' as const } : {} })
const room = (item: Item) => line(10, cover(item.picture!, 36), wide(lines(1, name(item.title!), quiet(item.room!))), firm(here(item, 'pill')))
const one = (height: number, row: (item: Item) => WidgetNode) => modify(lines(0, fitList(e('items'), { limit: 1, key: item => item.id!, remainder: false, row: item => modify(row(item), frame({ width: 'fill', height })) })), frame({ width: 'fill', height: height + 4 }))
const rooms = unless('speaker', e('note'))

export const hereWidget = preview(make('play-here', 'Play here', [elsewhere], {
  '2x1..4x1': capsule(column(0, when(one(38, item => wide(tap(elsewhere.action('bring'), 'Play here', { id: item.id! }, line(10, cover(item.picture!, 36, 18), wide(lines(0, name('Play here'), quiet(item.room!))))))), is(e('note'), '')),
    when(line(10, level(icon('speaker', undefined, 24), 'secondary'), wide(level(text(e('note'), 'body', { size: 12, lines: 2 }), 'secondary'))), isnt(e('note'), '')))),
  '2x2': artwork(rooms(one(108, item => single(item.picture!, [name(item.title!, 13)], wide(lines(0, name(item.room!, 13, 2))), line(0, here(item, 'wide'))))), { image: e('cover'), when: [has(e('cover'))] }),
  '4x2..4x6': rooms(column(2, caption('speaker', 'Playing elsewhere', arrows), pages(e('items'), most.rooms, 42, 'id', room))),
}, {}, '1.1.0'), { at: sample.at, zone: sample.zone, reports: { elsewhere: sample.elsewhere } })
