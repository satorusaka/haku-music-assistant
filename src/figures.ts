// What was played in the last seven days, by the user whose token Haku has.
import { call, cover, picture, short } from './api.ts'
import type { Context, Item } from './api.ts'
import { longest, most } from './capabilities.ts'

const hour = 3_600_000
/** Zones for the odd offsets, since Haku tells a module its dates and not its zone. */
const odd: Record<string, string> = { '-9.5': 'Pacific/Marquesas', '-3.5': 'America/St_Johns', '-2.5': 'America/St_Johns', '3.5': 'Asia/Tehran', '4.5': 'Asia/Kabul', '5.5': 'Asia/Kolkata', '5.75': 'Asia/Kathmandu', '6.5': 'Asia/Yangon', '8.75': 'Australia/Eucla', '9.5': 'Australia/Darwin', '10.5': 'Australia/Adelaide', '12.75': 'Pacific/Chatham', '13.75': 'Pacific/Chatham' }
function zone(ctx: Context) {
  const today = ctx.time.date(ctx.now()), ahead = (Date.parse(`${today}T00:00:00Z`) - Date.parse(ctx.time.midnight(today))) / hour
  // These names count the other way around: Singapore, 8 hours ahead, is Etc/GMT-8.
  return odd[ahead] ?? (ahead === 0 ? 'UTC' : `Etc/GMT${ahead > 0 ? '-' : '+'}${Math.abs(Math.round(ahead))}`)
}

type Played = { item: Item; play_count: number }
/** The average length of what was played, in seconds. A song outside the library has no length to read. */
function average(played: Played[], tracks: Item[]) {
  const lengths = new Map(tracks.map(({ uri, duration }) => [uri, duration ?? 0]))
  const known = played.filter(({ item }) => lengths.get(item.uri))
  const plays = known.reduce((total, { play_count }) => total + play_count, 0)
  return plays ? known.reduce((total, { item, play_count }) => total + play_count * lengths.get(item.uri)!, 0) / plays : 0
}
const span = (minutes: number) => [minutes >= 60 ? `${Math.floor(minutes / 60)} h` : '', minutes % 60 || minutes < 60 ? `${minutes % 60} min` : ''].filter(Boolean).join(' ')
const share = (part: number, whole: number) => whole ? Math.round(part / whole * 1000) / 10 : 0

async function read(ctx: Context) {
  const week = { period: 'week', timezone: zone(ctx) }
  const [counted, artists, played] = await Promise.all([
    call<{ timestamp: string; value: number }[]>(ctx, 'statistics/plays_over_time', { ...week, granularity: 'day' }),
    call<{ name: string; minutes: number; item: Item | null }[]>(ctx, 'statistics/listening_time', { ...week, group_by: 'artist', limit: most.artists }),
    call<Played[]>(ctx, 'statistics/top_items', { ...week, media_type: 'track', limit: 500 }),
  ])
  // Seven times 24 hours touch eight dates, and the first is only a part.
  const days = counted.slice(-most.days), songs = days.reduce((total, { value }) => total + value, 0), busiest = Math.max(0, ...days.map(({ value }) => value))
  const tracks = songs ? await call<Item[]>(ctx, 'music/tracks/library_items', { limit: Math.min(500, played.length + 50), order_by: 'last_played_desc' }) : []
  const minutes = Math.floor(songs * average(played, tracks) / 60), today = ctx.time.date(ctx.now()), top = artists[0]?.minutes ?? 0
  return {
    note: songs ? '' : 'Nothing played this week', hours: Math.floor(minutes / 60), minutes: minutes % 60, songs,
    days: songs ? days.map(({ timestamp, value }) => ({ at: ctx.time.midnight(timestamp.slice(0, 10)), songs: value, share: share(value, busiest), today: timestamp.slice(0, 10) === today })) : [],
    artists: songs ? artists.map(({ name, minutes, item }, index) => ({ id: String(index), name: short(name, longest.line), picture: picture(ctx, cover(item), 160), time: span(Math.round(minutes)), share: share(minutes, top) })) : [],
  }
}

let kept: { at: number; report: ReturnType<typeof read> } | undefined
/** Read again when it is ten minutes old, as counting is work for Music Assistant. */
export function report(ctx: Context) {
  if (kept && ctx.now() - kept.at < 10 * 60_000) return kept.report
  const now = { at: ctx.now(), report: read(ctx) }
  kept = now
  now.report.catch(() => { if (kept === now) kept = undefined })
  return now.report
}
