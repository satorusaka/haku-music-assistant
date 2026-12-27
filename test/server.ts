// A made-up Music Assistant. Its answers have the shapes of a real 2.11.2, with only the fields that Haku could read.
import type { AddressInfo } from 'node:net'
import { WebSocketServer } from 'ws'
import type { WebSocket } from 'ws'
import { startModule } from 'haku-sdk/testing'
import type { ModuleRequest } from 'haku-sdk/testing'

export const now = '2026-12-24T04:00:00.000Z'
const epoch = Date.parse(now) / 1000
export const hex = (letter: string) => letter.repeat(64)
export const art = (letter: string, size = 256) => `http://192.168.1.2:8095/imageproxy/${hex(letter)}?size=${size}&fmt=jpg`
const thumb = (letter: string | null) => letter && { type: 'thumb', path: `x/${letter}.jpg`, provider: 'filesystem_local--a', remotely_accessible: false, proxy_id: hex(letter) }

export const player = (id: string, name: string, change: object = {}): any => ({
  player_id: id, type: 'player', name, available: true, playback_state: 'idle', elapsed_time: null, elapsed_time_last_updated: null, powered: true, volume_level: 30, volume_muted: false,
  supported_features: ['pause', 'seek', 'volume_set', 'power', 'set_members'], group_members: [], static_group_members: [], can_group_with: [], synced_to: null, active_source: id, active_group: null,
  source_list: [], current_media: null, enabled: true, hide_in_ui: false, private: false, group_volume: 30, power_control: 'native', volume_control: 'native', needs_setup: false, ...change,
})
export const song = (id: string, title: string, artist: string, letter: string | null, change: object = {}): any => ({
  queue_id: 'x', queue_item_id: id, name: `${artist} - ${title}`, duration: 200, index: 0, available: true, image: thumb(letter),
  media_item: { item_id: id, provider: 'library', uri: `library://track/${id}`, media_type: 'track', name: title, artists: [{ name: artist }], album: { name: `${title} LP` }, favorite: null }, ...change,
})
export const queueOf = (id: string, songs: any[], change: object = {}): any => ({
  queue_id: id, active: songs.length > 0, display_name: id, available: true, items: songs.length, shuffle_enabled: false, repeat_mode: 'off', current_index: songs.length ? 0 : null, last_locked_index: songs.length ? 0 : null,
  elapsed_time: 20, elapsed_time_last_updated: epoch, state: songs.length ? 'playing' : 'idle', current_item: songs[0] ?? null, is_dynamic: false, ...change,
})
export const media = (kind: string, id: string, name: string, letter: string | null, artist?: string): any => ({
  item_id: id, provider: 'library', uri: `library://${kind}/${id}`, media_type: kind, name, is_playable: true, available: true, metadata: { images: letter ? [thumb(letter)] : [] }, ...artist ? { artists: [{ name: artist }] } : {},
})

export const songs = [song('s1', 'Low Season', 'Violet Hour', 'a'), song('s2', 'Hedgerow', 'Nora Vale', 'b'), song('s3', 'Petals', 'Ida Bloom', null, { duration: 100 })]
const others = ['kitchen', 'bedroom']
export const home = () => ({
  version: '2.11.2',
  status: 200,
  players: [
    player('living', 'Living room', { playback_state: 'playing', can_group_with: others, elapsed_time: 20, elapsed_time_last_updated: epoch, volume_level: 35,
      current_media: { title: 'Low Season', artist: 'Violet Hour', album: 'Low Season LP', duration: 200, image_url: `http://10.0.0.9:8095/imageproxy/${hex('a')}?size=512&fmt=jpg`, source_id: 'living', queue_item_id: 's1' } }),
    player('kitchen', 'Kitchen', { can_group_with: ['living', 'bedroom'] }),
    player('bedroom', 'Bedroom', { can_group_with: ['living', 'kitchen'], powered: false }),
    player('patio', 'Patio', { supported_features: [], power_control: 'none', powered: null }),
  ] as any[],
  songs: { living: songs, kitchen: [], bedroom: [], patio: [] } as Record<string, any[]>,
  queues: [queueOf('living', songs), queueOf('kitchen', []), queueOf('bedroom', []), queueOf('patio', [])] as any[],
  answers: {} as Record<string, any>,
})
export type Home = ReturnType<typeof home>

export async function start(change: (home: Home) => void = () => {}, { address = '192.168.1.2:8095', token = 'right' } = {}) {
  const state = home()
  change(state)
  const sockets = new Set<WebSocket>(), sent: any[] = [], server = new WebSocketServer({ port: 0, host: '127.0.0.1' })
  const greet = (socket: WebSocket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
    socket.on('message', data => {
      const message = JSON.parse(String(data))
      sent.push(message)
      if (message.command === 'auth') socket.send(JSON.stringify(message.args.token === 'right' ? { message_id: message.message_id, result: { authenticated: true, user: { user_id: 'haku' } } } : { message_id: message.message_id, error_code: 21, details: 'Invalid or expired token' }))
    })
    socket.send(JSON.stringify({ server_id: 'one', server_version: state.version, schema_version: 133 }))
  }
  server.on('connection', greet)
  await new Promise(resolve => server.once('listening', resolve))
  const commands: { command: string; args: any }[] = []
  const answer = (request: ModuleRequest) => {
    if (request.url.pathname === '/info') return Response.json({ server_id: 'one', server_version: state.version, name: 'Music Assistant' })
    if (request.url.pathname !== '/api') return new Response('', { status: 404 })
    if (state.status !== 200) return Response.json({ error_code: 1, details: 'No.' }, { status: state.status })
    if (request.headers.authorization !== 'Bearer right') return Response.json({ error_code: 20, details: 'Authentication is required.' }, { status: 401 })
    const { command, args } = JSON.parse(String(request.body))
    commands.push({ command, args })
    if (command in state.answers) {
      const made = typeof state.answers[command] === 'function' ? state.answers[command](args) : state.answers[command]
      return made instanceof Response ? made : Response.json(made)
    }
    if (command === 'players/all') return Response.json(state.players)
    if (command === 'player_queues/all') return Response.json(state.queues)
    if (command === 'player_queues/items') return Response.json(state.songs[args.queue_id]!.slice(args.offset, args.offset + args.limit))
    return Response.json(null)
  }
  const module = await startModule({
    settings: { address, token }, now, timeZone: 'Asia/Singapore', respond: answer,
    route: () => ({ address: '127.0.0.1', port: (server.address() as AddressInfo).port }),
  })
  /** Hands over what arrives until something is so. */
  const until = async (ready: (reports: any[]) => boolean) => {
    const reports: any[] = []
    for (let tries = 0; tries < 200; tries++) {
      reports.push(...await module.deliver())
      if (ready(reports)) return reports
      await new Promise(resolve => setTimeout(resolve, 10))
    }
    throw new Error(`It did not happen. Reported: ${JSON.stringify(reports)}`)
  }
  return {
    home: state, module, commands, sent, sockets, until,
    asked: (command: string) => commands.filter(asked => asked.command === command).map(({ args }) => args),
    /** Lists everything and signs in, as Haku does. */
    async ready() { const listed = await module.catalog(); await until(() => sent.length > 0 && commands.filter(({ command }) => command === 'players/all').length > 1); return listed },
    event: (event: string, object_id?: string, data?: unknown) => { for (const socket of sockets) socket.send(JSON.stringify({ event, object_id, data })) },
    async report(key: string, capability: string) {
      const found = (await module.refresh([key])).find(report => report.key === key && report.capability.includes(capability))
      if (!found) throw new Error(`No ${capability} for ${key}.`)
      return found.value as any
    },
    tap: (key: string, capability: string, action: string, args = {}) => module.invoke({ key, capability: capability === 'media' ? 'media.playback.v1' : `satorusaka.music-assistant.${capability}.v1`, action, args }),
    async [Symbol.asyncDispose]() { module.stop(); for (const socket of sockets) socket.terminate(); await new Promise(resolve => server.close(resolve)) },
  }
}
