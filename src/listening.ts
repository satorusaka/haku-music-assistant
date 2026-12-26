import { clip, frame, icon, image, input, level, mapClamp, modify, preview, rect, repeatList, scene, sceneSize, stack, sub, text, value, when } from 'haku-sdk/widgets'
import type { WidgetNode, WidgetRef } from 'haku-sdk/widgets'
import { listening as capability, most } from './capabilities.ts'
import { bar, caption, column, cover, firm, is, line, lines, make, name, quiet, scrolling, spread, titled, unless, wide } from './parts.ts'
import type { Item } from './parts.ts'
import * as sample from './sample.ts'

const listening = input('listening', capability.name), l = listening.field
const some = unless('bar_chart', l('note'))
const figure = (of: WidgetRef, unit: string, points: number) => stack({ axis: 'horizontal', align: 'baseline', justify: 'start', gap: 3 }, value(of, { digits: 0, typography: { size: points, weight: 'light' } }), quiet(unit, Math.round(points * 0.42)))
const total = (points: number) => stack({ axis: 'horizontal', align: 'baseline', justify: 'start', gap: 6 }, figure(l('hours'), 'h', points), figure(l('minutes'), 'min', points))
const songs = line(3, value(l('songs'), { digits: 0, level: 'secondary', typography: { size: 12 } }), quiet('songs', 12))

/** Songs a day, today in the key colour. */
const days = (height: number, letters: boolean) => repeatList(l('days'), { limit: most.days, axis: 'horizontal', fill: true, gap: 6, item: (day: Item): WidgetNode => lines(4, ...[true, false].map(today => {
  const tall = mapClamp(day.share!, 0, 100, 3, height)
  return when(modify(scene('fill', [rect(0, sub(height, tall), sceneSize.width, tall, today ? 'accent' : 'rail', 4)], { equivalent: day.songs! }), frame({ width: 'fill', height })), is(day.today!, today))
}), ...letters ? [stack({ axis: 'horizontal', justify: 'center' }, value(day.at!, { format: 'weekday', level: 'tertiary', typography: { size: 11 } }))] : []) })
const artist = (item: Item) => line(10, cover(item.picture!, 32, 16, 'person'), wide(lines(5, name(item.name!, 13), bar(item.share!))), firm(quiet(item.time!, 12)))

export default preview(make('listening', 'Listening', [listening], {
  '2x2': some(spread(4, caption('bar_chart', 'This week'), lines(6, total(28), days(34, false)))),
  '4x2': some(spread(6, titled('bar_chart', 'This week', songs), stack({ axis: 'horizontal', align: 'end', justify: 'between', gap: 18 }, firm(total(36)), wide(days(62, true))))),
  '4x4..4x6': some(column(12, titled('bar_chart', 'This week', songs), total(40), days(64, true), scrolling(l('artists'), most.artists, 6, artist))),
}), { at: sample.at, zone: sample.zone, reports: { listening: sample.listening } })
