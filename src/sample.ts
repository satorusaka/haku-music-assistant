// Made-up music for the previews.
export const at = '2026-12-26T19:48:00', zone = 'Asia/Singapore'
const songs = [['Low Season', 'Violet Hour', 218], ['Hedgerow', 'Nora Vale', 187], ['Paper Lanterns', 'The Slow Coast', 241], ['Marigold', 'Saffron Lane', 203], ['Undertow', 'Violet Hour', 256], ['Field Notes', 'Ida Bloom', 172], ['Evening Tide', 'Juniper Coast', 229], ['Fern Light', 'Juniper Coast', 194], ['Great Wave', 'Kanagawa', 312], ['Petals', 'Ida Bloom', 165]] as const
const picture = (index: number) => `demo.picture.${index % 6 + 1}`
const items = songs.map(([title, artist, length], index) => ({ id: `s${index}`, title, artist, picture: picture(index), length: `${Math.floor(length / 60)}:${String(length % 60).padStart(2, '0')}`, now: index === 0, fixed: index === 0 }))
const inFours = (items: Record<string, unknown>[], ...parts: string[]) => Array.from({ length: Math.ceil(items.length / 4) }, (_, row) => ({ row: String(row), ...Object.fromEntries([0, 1, 2, 3].flatMap(place => parts.map(part => [part + (place + 1), items[row * 4 + place]?.[part] ?? null]))) }))
export const queue = { note: '', playing: true, liked: true, until: '2026-12-26T12:25:00Z', left: null, following: 9, next: { title: 'Hedgerow', artist: 'Nora Vale', picture: picture(1) }, items }

const speaker = (name: string, detail: string, volume: number, member = false, fixed = false) => ({ id: name, name, detail, member, fixed, volume })
const speakers = [speaker('Living room', 'Low Season', 35, true, true), speaker('Bathroom', '', 25), speaker('Bedroom', 'Playing Fern Light', 30), speaker('Kitchen', 'Grouped', 31, true), speaker('Study', 'Off', 40)]
export const group = { note: '', volume: 33, together: 2, speakers, rows: inFours(speakers, 'id', 'name', 'member', 'fixed') }
export const elsewhere = { note: '', cover: picture(1), items: [
  { id: 'kitchen', room: 'Kitchen', title: 'Hedgerow', artist: 'Nora Vale', picture: picture(1), playing: true }, { id: 'bedroom', room: 'Bedroom + 1', title: 'Fern Light', artist: 'Juniper Coast', picture: picture(4), playing: true },
  { id: 'study', room: 'Study', title: 'Field Notes', artist: 'Ida Bloom', picture: picture(2), playing: false },
] }

const covers = [['Sunday morning', 'Playlist'], ['Marigold', 'Saffron Lane'], ['Undertow', 'Violet Hour'], ['Great Wave', 'Kanagawa'], ['Deep focus', 'Playlist'], ['Field Notes', 'Ida Bloom'], ['Evening Tide', 'Juniper Coast'], ['Daisies', 'Nora Vale'], ['Dinner with friends', 'Playlist'], ['Paper Lanterns', 'The Slow Coast'], ['Harbour FM', 'Radio'], ['Hedgerow', 'Nora Vale']]
  .map(([title, line], index) => ({ id: `c${index}`, title: title!, line: line!, picture: picture(index), how: 'now' }))
export const library = { title: 'Recents', note: '', cover: covers[0]!.picture, items: covers, rows: inFours(covers, 'id', 'title', 'line', 'picture').map(row => ({ ...row, how: 'now' })) }

const plays = [22, 31, 18, 27, 40, 34, 15]
export const listening = {
  note: '', hours: 11, minutes: 24, songs: 187,
  days: plays.map((songs, index) => ({ at: new Date(Date.parse('2026-12-19T16:00:00Z') + index * 86_400_000).toISOString(), songs, share: songs / 40 * 100, today: index === 6 })),
  artists: ([['Violet Hour', '3 h 10 min', 100], ['Nora Vale', '2 h 5 min', 66], ['Juniper Coast', '1 h 40 min', 53], ['Ida Bloom', '58 min', 31], ['Saffron Lane', '44 min', 23]] as const).map(([name, time, share], index) => ({ id: String(index), name, time, share, picture: picture(index) })),
}
export const page = {
  note: '', state: 'playing', title: 'Low Season', artist: 'Violet Hour', album: 'Undertow', artwork: picture(0), duration: 218, position: 84, positionAt: '2026-12-26T11:48:00Z', shuffle: false, seek: true, volume: 33, liked: true,
  until: queue.until, left: null, items: items.slice(1).map(({ now, ...song }) => song), speakers: group.rows,
}
