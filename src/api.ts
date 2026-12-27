// Talking to Music Assistant: commands over HTTP, and what its answers look like.
import type { RuntimeContext } from 'haku-sdk/runtime'
import { longest } from './capabilities.ts'

export type Context = RuntimeContext<{ address: string }>
export type Picture = { type?: string; proxy_id?: string | null } | null | undefined
export type Item = { uri: string; item_id?: string; provider?: string; name: string; media_type: string; is_playable?: boolean; image?: Picture; metadata?: { images?: Picture[] | null } | null; artists?: { name: string }[]; owner?: string | null; album?: (Item & { image?: Picture }) | null; favorite?: boolean | null; duration?: number | null }
export type Song = { queue_item_id: string; name: string; duration: number | null; image?: Picture; media_item?: Item | null }
export type Queue = {
  queue_id: string; active: boolean; display_name: string; available: boolean; items: number; shuffle_enabled: boolean; repeat_mode: 'off' | 'one' | 'all' | 'unknown'; current_index: number | null; last_locked_index?: number | null
  elapsed_time: number; elapsed_time_last_updated: number; state: string; current_item: Song | null; is_dynamic?: boolean
}
export type Player = {
  player_id: string; type: string; name: string; available: boolean; enabled: boolean; hide_in_ui: boolean; private?: boolean; needs_setup?: boolean; playback_state: string; elapsed_time: number | null; elapsed_time_last_updated: number | null
  powered: boolean | null; volume_level: number | null; group_volume: number | null; power_control: string; volume_control: string; supported_features: string[]
  group_members: string[]; static_group_members?: string[]; can_group_with: string[]; synced_to: string | null; active_group: string | null; active_source: string | null
  source_list?: { id: string; name: string; can_play_pause: boolean; can_next_previous: boolean; can_seek: boolean }[]
  current_media: { title: string | null; artist: string | null; album: string | null; duration: number | null; image_url: string | null; elapsed_time?: number | null; elapsed_time_last_updated?: number | null } | null
}

export const base = (ctx: Context) => (ctx.settings.address.includes('://') ? ctx.settings.address : `http://${ctx.settings.address}`).replace(/\/+$/, '')

const oldest = [2, 11]
/** Throws for a version without the commands Haku needs. A development build says 0.0.0. */
export function supported(version: string) {
  const [major = 0, minor = 0] = version.split('.').map(part => Number.parseInt(part, 10) || 0)
  if (major + minor && (major < oldest[0]! || (major === oldest[0] && minor < oldest[1]!))) throw new Error(`Music Assistant ${version} is too old. Haku needs ${oldest.join('.')} or newer.`)
  return version
}
/** The version, which Music Assistant tells anyone, or null for anything else at this address. */
export async function version(ctx: Context) {
  const response = await ctx.fetch(`${base(ctx)}/info`)
  const info = response.ok ? await response.json<{ server_version?: unknown; schema_version?: unknown }>().catch(() => null) : null
  return typeof info?.server_version === 'string' ? supported(info.server_version) : null
}

/** Sends one command. Throws with Music Assistant's own words when it refuses. */
export async function call<T>(ctx: Context, command: string, args: Record<string, unknown> = {}): Promise<T> {
  const response = await ctx.fetch(`${base(ctx)}/api`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ctx.secret('token')}` }, body: JSON.stringify({ message_id: command, command, args }) })
  if (response.ok) return response.json<T>()
  if (response.status === 401) throw ctx.keyRejected('Music Assistant refused the token, which may have expired. Make a new one in Music Assistant.')
  if (response.status === 503) throw new Error('Finish setting up Music Assistant first.')
  if (response.status === 404) throw new Error('There’s no Music Assistant at this address.')
  const { details } = await response.json<{ details?: unknown }>().catch(() => ({ details: undefined }))
  throw new Error(`Music Assistant answered ${response.status} to ${command}${typeof details === 'string' && details ? `: ${details.slice(0, 160)}` : '.'}`)
}

export const short = (words: string | null | undefined, most = longest.name) => { const said = (words ?? '').trim(); return said.length > most ? `${said.slice(0, most - 1).trimEnd()}…` : said }
/** Music Assistant's own copy of a picture, by its number, on the address the Owner typed. No token is needed for it. */
export function picture(ctx: Context, image: Picture, size: 160 | 256 | 512 = 256) {
  const url = image?.proxy_id && /^[\da-f]{64}$/.test(image.proxy_id) ? `${base(ctx)}/imageproxy/${image.proxy_id}?size=${size}&fmt=jpg` : null
  return url && url.length <= longest.picture ? url : null
}
/** The same from a URL that Music Assistant made with its own idea of its address. */
export const pictured = (ctx: Context, url: string | null | undefined) => picture(ctx, { proxy_id: /\/imageproxy\/([\da-f]{64})(?:[?/]|$)/.exec(url ?? '')?.[1] }, 512)
export const cover = (item: Item | null | undefined): Picture => item && (item.image ?? item.metadata?.images?.find(image => image?.type === 'thumb') ?? (item.album ? cover(item.album) : null))
export const artists = (item: Item | null | undefined) => (item?.artists ?? []).map(({ name }) => name).filter(Boolean).join(', ')

/** Things in rows of four, each part with the number of its place: `id1` to `id4`. A short row has nulls. */
export const inFours = <T extends Record<string, unknown>>(items: T[], ...parts: (keyof T & string)[]) => Array.from({ length: Math.ceil(items.length / 4) }, (_, row): Record<string, unknown> => ({
  row: String(row), ...Object.fromEntries([0, 1, 2, 3].flatMap(place => parts.map(part => [part + (place + 1), items[row * 4 + place]?.[part] ?? null]))),
}))
