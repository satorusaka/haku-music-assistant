import { defineRuntimeModule } from 'haku-sdk/runtime'
import type { RuntimeReport, RuntimeResource } from 'haku-sdk/runtime'
import { version } from './api.ts'
import type { Context, Player } from './api.ts'
import { elsewhere, group, library, listening, page, queue } from './capabilities.ts'
import * as figures from './figures.ts'
import { connect, hear, lead, players, read, shown, upToDate } from './house.ts'
import * as everything from './page.ts'
import * as songs from './queue.ts'
import * as rooms from './rooms.ts'
import * as shelves from './shelves.ts'
import * as speakers from './speakers.ts'

const media = 'media.playback.v1'
const prefix = 'player/', whole = 'listening'
const speaker = (key: string) => key.startsWith(prefix) ? players.get(key.slice(prefix.length)) : undefined

/** What each speaker reports as it changes, by capability. */
const parts: Record<string, (ctx: Context, player: Player) => unknown> = { [media]: speakers.report, [queue.name]: songs.report, [group.name]: rooms.group, [elsewhere.name]: rooms.elsewhere, [page.name]: everything.report }
const reportsOf = (ctx: Context, player: Player): RuntimeReport[] => Object.entries(parts).map(([capability, report]) => ({ key: prefix + player.player_id, capability, value: report(ctx, player) }))

/** Trouble with one part leaves the others. */
const part = (ctx: Context, work: Promise<unknown>) => work.catch((error: Error) => { ctx.log('warn', error.message); return null })

/** What Haku was last told, so that only news is sent. */
const told = new Map<string, string>()
const news = (reports: RuntimeReport[]) => reports.filter(({ key, capability, value }) => {
  const name = `${key} ${capability}`, words = JSON.stringify(value)
  return told.get(name) !== words && !!told.set(name, words)
})

/** The speakers that play, and the event each one raised. Null until the first look, since what plays already is no news. */
let started: Map<string, string | null> | null = null
async function announce(ctx: Context) {
  const now = new Set([...players.values()].filter(player => shown(player) && player.playback_state === 'playing' && lead(player) === player).map(({ player_id }) => player_id))
  if (!started) { started = new Map([...now].map(id => [id, null])); return }
  for (const [id, event] of started) if (!now.has(id)) {
    started.delete(id)
    if (event) await ctx.events.resolve(event).catch(() => {})
  }
  // Haku takes a few events at a time. One too many only means no cover.
  for (const id of now) if (!started.has(id)) started.set(id, await ctx.events.raise('media.playing', { key: prefix + id }).catch(() => null))
}

export const { identify, catalog, refresh, report, message, invoke } = defineRuntimeModule<{ address: string }>({
  async identify(ctx) {
    const found = await version(ctx)
    return found && `Music Assistant ${found}`
  },

  async catalog(ctx) {
    if (await version(ctx) === null) throw new Error('There’s no Music Assistant at this address.')
    await read(ctx)
    shelves.forget()
    await connect(ctx)
    await announce(ctx)
    const listed = [...players.values()].filter(shown).sort((one, other) => one.name.localeCompare(other.name))
    return [
      { key: whole, label: 'Listening', icon: 'bar_chart', order: 0, timed: true, capabilities: [listening.name] },
      ...listed.map(({ player_id, name, type }, order): RuntimeResource => ({ key: prefix + player_id, label: name.slice(0, 80) || 'Speaker', icon: type === 'group' ? 'speaker_group' : 'speaker', order: order + 1, capabilities: [...Object.keys(parts), library.name] })),
    ]
  },

  async refresh(ctx, keys) {
    await upToDate(ctx)
    const reports = keys.flatMap(key => { const player = speaker(key); return player ? reportsOf(ctx, player) : [] })
    news(reports)
    const slow = await Promise.all(keys.map(async (key): Promise<RuntimeReport> => key === whole
      ? { key, capability: listening.name, value: await part(ctx, figures.report(ctx)) }
      : { key, capability: library.name, value: speaker(key)?.available ? await part(ctx, shelves.report(ctx)) : null }))
    return [...reports, ...slow]
  },

  /** The Library widget says which shelf it shows, and what a tap does. */
  report: (ctx, { capability, settings }) => capability === library.name ? shelves.report(ctx, settings.shelf, settings.tap) : null,

  async message(ctx, events) {
    const { listed, changed, played } = await hear(ctx, events)
    if (played) shelves.played()
    if (listed) await ctx.resources.reload()
    if (!changed) return []
    await announce(ctx)
    return news([...players.values()].filter(shown).flatMap(player => reportsOf(ctx, player)))
  },

  async invoke(ctx, { key, capability, action, args }) {
    const player = speaker(key)
    if (!player) return 'declined'
    try {
      if (capability === media) await speakers.control(ctx, player, action, args)
      else if (capability === queue.name) await songs.control(ctx, player, action, args)
      else if (capability === group.name) await rooms.regroup(ctx, player, action, args)
      else if (capability === elsewhere.name) await rooms.bring(ctx, player, args)
      else if (capability === page.name) await everything.control(ctx, player, action, args)
      else if (capability === library.name) await shelves.play(ctx, player, args)
      else return 'declined'
      return 'accepted'
    } catch (error) {
      ctx.log('warn', (error as Error).message)
      return 'declined'
    }
  },
})
