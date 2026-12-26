import { defineCapability } from 'haku-sdk/extension'

/** The longest name, second line and picture address. A report has to fit in 64 KB at its longest. */
export const longest = { name: 96, line: 64, picture: 160 }

const count = { type: 'integer', minimum: 0 } as const
const flag = { type: 'boolean' } as const
const seconds = { type: 'number', nullable: true } as const
const words = (maxLength: number) => ({ type: 'string', maxLength }) as const
const maybe = (maxLength: number) => ({ type: 'string', maxLength, nullable: true }) as const
const picture = { type: 'string', maxLength: longest.picture, format: 'picture', nullable: true } as const
const object = <P extends Record<string, unknown>>(properties: P) => ({ type: 'object' as const, required: Object.keys(properties), properties })
const list = <I>(maxItems: number, items: I) => ({ type: 'array' as const, maxItems, items })
const how = { type: 'string' as const, maxLength: 8, enum: ['now', 'next', 'add'] as string[] } satisfies { type: 'string'; maxLength: number; enum: string[] }
/** One of the four places in a row. A button only knows its own row, so what lies side by side comes in rows. */
const four = <P>(place: (at: number) => P) => ({ row: words(8), ...place(1), ...place(2), ...place(3), ...place(4) })
const byId = { args: object({ id: words(40) }) }

const switchable = (place: number) => ({ [`id${place}`]: maybe(128), [`name${place}`]: maybe(80), [`member${place}`]: { type: 'boolean', nullable: true } as const, [`fixed${place}`]: { type: 'boolean', nullable: true } as const })

/** The most of each that a report lists. A page of covers has rows of four. */
export const most = { songs: 40, speakers: 24, rooms: 12, covers: 28, artists: 10, days: 7, pageSongs: 30, pageSpeakers: 12 }

/**
 * The songs of one speaker, the current one first. `fixed` ones are already loading and can't be removed. The rest of the
 * queue lasts until `until` while it plays, or `left` more seconds while it doesn't. Both are null for a queue longer than the list.
 */
export const queue = defineCapability({
  name: 'satorusaka.music-assistant.queue.v1',
  report: object({
    note: words(80), playing: flag, liked: { type: 'boolean', nullable: true }, until: maybe(32), left: seconds, following: count,
    next: { ...object({ title: words(longest.name), artist: words(longest.line), picture }), nullable: true },
    items: list(most.songs, object({ id: words(40), title: words(longest.name), artist: words(longest.line), picture, length: words(12), now: flag, fixed: flag })),
  }),
  actions: { play: byId, remove: byId, like: { args: object({ on: flag }) } },
})

/** The speakers that can play together with this one. `lead` is the one the others follow, and can't leave. */
export const group = defineCapability({
  name: 'satorusaka.music-assistant.group.v1',
  report: object({
    note: words(80), volume: { type: 'integer', minimum: 0, maximum: 100, nullable: true }, together: count,
    speakers: list(most.speakers, object({ id: words(128), name: words(80), detail: words(200), member: flag, fixed: flag, volume: { type: 'integer', minimum: 0, maximum: 100, nullable: true } })),
    rows: list(most.speakers / 4, object(four(switchable))),
  }),
  actions: {
    add: { args: object({ id: words(128) }) }, remove: { args: object({ id: words(128) }) },
    nudge: { args: object({ id: words(128), by: { type: 'integer', minimum: -20, maximum: 20 } }) },
    setVolume: { args: object({ volume: { type: 'integer', minimum: 0, maximum: 100 } }) },
  },
})

/** What other rooms play, which `bring` moves to this speaker. `cover` is the first one's picture. */
export const elsewhere = defineCapability({
  name: 'satorusaka.music-assistant.elsewhere.v1',
  report: object({ note: words(80), cover: picture, items: list(most.rooms, object({ id: words(128), room: words(80), title: words(longest.name), artist: words(longest.line), picture, playing: flag })) }),
  actions: { bring: { args: object({ id: words(128) }) } },
})

const cover = (place: number) => ({ [`id${place}`]: maybe(16), [`title${place}`]: maybe(longest.line), [`line${place}`]: maybe(longest.line), [`picture${place}`]: picture })

/** One shelf of the library, as `items` and as `rows` of four. `cover` is the first one's picture. */
export const library = defineCapability({
  name: 'satorusaka.music-assistant.library.v1',
  report: object({
    title: words(32), note: words(80), cover: picture,
    items: list(most.covers, object({ id: words(16), title: words(longest.line), line: words(longest.line), picture, how })),
    rows: list(most.covers / 4, object({ ...four(cover), how })),
  }),
  actions: { play: { args: object({ id: words(16), how }) } },
})

/** The last seven days of the user whose token Haku has. `share` is out of 100, the busiest day or the top artist. */
export const listening = defineCapability({
  name: 'satorusaka.music-assistant.listening.v1',
  report: object({
    note: words(80), hours: count, minutes: count, songs: count,
    days: list(most.days, object({ at: words(32), songs: count, share: { type: 'number' }, today: flag })),
    artists: list(most.artists, object({ id: words(16), name: words(longest.line), picture, time: words(24), share: { type: 'number' } })),
  }),
  actions: {},
})

/** All of the Music page in one, so that the household picks its speaker once. `items` start after the current song. */
export const page = defineCapability({
  name: 'satorusaka.music-assistant.page.v1',
  report: object({
    note: words(80), state: { type: 'string', maxLength: 16, enum: ['playing', 'paused', 'idle'] }, title: maybe(longest.name), artist: maybe(longest.line), album: maybe(longest.name), artwork: picture,
    duration: seconds, position: seconds, positionAt: maybe(32), shuffle: { type: 'boolean', nullable: true }, seek: flag, volume: { type: 'integer', minimum: 0, maximum: 100, nullable: true },
    liked: { type: 'boolean', nullable: true }, until: maybe(32), left: seconds,
    items: list(most.pageSongs, object({ id: words(40), title: words(longest.name), artist: words(longest.line), picture, length: words(12), fixed: flag })),
    speakers: list(most.pageSpeakers / 4, object(four(switchable))),
  }),
  actions: {
    play: { args: object({}) }, pause: { args: object({}) }, next: { args: object({}) }, previous: { args: object({}) }, seek: { args: object({ position: { type: 'number', minimum: 0, maximum: 604_800 } }) }, setShuffle: { args: object({ shuffle: flag }) },
    setVolume: { args: object({ volume: { type: 'integer', minimum: 0, maximum: 100 } }) },
    like: { args: object({ on: flag }) }, jump: byId, remove: byId, add: { args: object({ id: words(128) }) }, leave: { args: object({ id: words(128) }) },
  },
})
