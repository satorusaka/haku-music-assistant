// What the widgets share: their colours and the small pieces they are made of.
import { button, clip, fitList, frame, icon, image, joined, layoutPriority, level, mapClamp, modify, padding, paint, rect, scene, sceneSize, stack, text, value, when, widget } from 'haku-sdk/widgets'
import type { WidgetNode, WidgetPredicate, WidgetRef } from 'haku-sdk/widgets'

export type Item = Readonly<Record<string, WidgetRef>>
type Words = string | WidgetRef | ReturnType<typeof joined>
export type Glyph = Parameters<typeof icon>[0]
type Action = Parameters<typeof button>[1]

const palette = { rail: { light: '#dbdbd8', dark: '#313236' }, white: { light: '#ffffff', dark: '#ffffff' } }
export const make = (key: string, title: string, inputs: Parameters<typeof widget>[3], layouts: Parameters<typeof widget>[4], settings: Parameters<typeof widget>[5] = {}) =>
  widget(`satorusaka.music-assistant.${key}`, '1.0.0', title, inputs, layouts, settings, palette)

export const is = (field: WidgetRef, equals: string | boolean | number): WidgetPredicate => ({ field, equals })
export const isnt = (field: WidgetRef, equals: string | boolean | number): WidgetPredicate => ({ field, equals, not: true })
export const has = (field: WidgetRef): WidgetPredicate => ({ field, present: true })

export const line = (gap: number, ...nodes: WidgetNode[]) => stack({ axis: 'horizontal', align: 'center', justify: 'start', gap }, ...nodes)
export const apart = (gap: number, ...nodes: WidgetNode[]) => stack({ axis: 'horizontal', align: 'center', justify: 'between', gap }, ...nodes)
export const lines = (gap: number, ...nodes: WidgetNode[]) => stack({ axis: 'vertical', align: 'stretch', gap }, ...nodes)
export const column = (gap: number, ...nodes: WidgetNode[]) => stack({ axis: 'vertical', align: 'stretch', justify: 'start', gap, fill: true }, ...nodes)
export const spread = (gap: number, ...nodes: WidgetNode[]) => stack({ axis: 'vertical', align: 'stretch', justify: 'between', gap, fill: true }, ...nodes)
export const wide = (node: WidgetNode) => modify(node, frame({ width: 'fill' }))
/** Keeps its width while the words beside it shorten. */
export const firm = (node: WidgetNode) => modify(node, layoutPriority(1))

export const name = (words: Words, points = 13, most = 1) => text(words as WidgetRef, 'body', { size: points, weight: 'medium', lines: most, leading: 'normal' })
export const quiet = (words: Words, points = 11, ink: 'secondary' | 'tertiary' = 'secondary') => level(text(words as WidgetRef, 'body', { size: points, lines: 1, leading: 'normal' }), ink)
export const length = (of: WidgetRef, points = 11) => quiet(of, points, 'tertiary')

/** As high as the arrows of a list, also while there are none. */
const top = (gap: number, ...nodes: WidgetNode[]) => nodes.length > 1 ? modify(apart(gap, ...nodes), frame({ width: 'fill', height: 30 })) : apart(gap, ...nodes)
/** Says whose music it is, and what the tile shows. */
export const titled = (glyph: Glyph, title: Words, ...end: WidgetNode[]) => top(8,
  line(6, level(icon(glyph, undefined, 16), 'secondary'), level(name(typeof title === 'string' ? `Music Assistant · ${title}` : joined(' · ', 'Music Assistant', title as WidgetRef)), 'secondary')), ...end)
/** The same in a small tile, or on top of a picture. */
export const caption = (glyph: Glyph, title: Words, ...end: WidgetNode[]) => top(6, line(5, level(icon(glyph, undefined, 15), 'secondary'), level(name(title, 12), 'secondary')), ...end)

/** The tile, or a line in its middle when there is nothing to show. */
export const unless = (glyph: Glyph, note: WidgetRef) => (node: WidgetNode) => column(0,
  when(stack({ axis: 'vertical', align: 'center', justify: 'center', gap: 6, fill: true }, level(icon(glyph, undefined, 28), 'tertiary'), level(text(note, 'body', { size: 13, lines: 2 }), 'secondary')), isnt(note, '')),
  when(node, is(note, '')))

export const cover = (source: WidgetRef, side: number, corner = 6, glyph: Glyph = 'music_note') => modify(image(source, level(icon(glyph, undefined, Math.round(side * 0.42)), 'tertiary')), frame({ width: side, height: side }), clip(corner))
/** Something of our own that can be tapped. */
export const tap = (action: Action, label: string, args: Record<string, WidgetRef | string | number | boolean>, node: WidgetNode) => button(undefined, action, { label, args, plain: true, style: () => stack({ axis: 'horizontal', align: 'center', fill: true }, wide(node)) })

/** A list whose arrows turn its pages, for rows with buttons. */
export const pages = (source: WidgetRef, limit: number, height: number, id: string, row: (item: Item) => WidgetNode) => fitList(source, {
  limit, key: item => item[id]!, overflow: 'page', row: item => modify(row(item), frame({ width: 'fill', height })),
})
/** A list that slowly scrolls by itself when it is longer than its tile. */
export const scrolling = (source: WidgetRef, limit: number, air: number, row: (item: Item) => WidgetNode) => fitList(source, {
  limit, overflow: 'scroll', row: item => modify(row(item), padding({ horizontal: 0, vertical: air })),
})
export const accent = (node: WidgetNode) => paint(node, 'accent')
export const bar = (percent: WidgetRef, height = 4) => modify(scene('fill', [
  rect(0, 0, sceneSize.width, height, 'rail', height / 2), rect(0, 0, mapClamp(percent, 0, 100, 0, sceneSize.width), height, 'accent', height / 2),
], { equivalent: percent, fallback: 'Nothing' }), frame({ width: 'fill', height }))

/** The parts of each place in a row of four, as if it were an item of its own. */
export const places = (row: Item, ...parts: string[]): Item[] => [1, 2, 3, 4].map(place => Object.fromEntries(parts.map(part => [part, row[part + place]!])))

/** One cover as a whole small tile, in the picture's colour. */
export const single = (source: WidgetRef, words: WidgetNode[], beside: WidgetNode, ...end: WidgetNode[]) => spread(4, stack({ axis: 'horizontal', align: 'start', justify: 'between', gap: 8 }, cover(source, end.length ? 44 : 64, 9), beside), lines(0, ...words), ...end)
