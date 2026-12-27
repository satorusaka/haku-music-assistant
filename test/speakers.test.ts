// The connection, and each speaker as a media player. Runs the module in Haku's own sandbox.
import assert from 'node:assert/strict'
import test from 'node:test'
import { ModuleError } from 'haku-sdk/testing'
import { art, now, player, queueOf, song, start } from './server.ts'

const refused = (work: Promise<unknown>, reason: RegExp) => assert.rejects(work, error => error instanceof ModuleError && error.keyRejected !== undefined && reason.test(error.keyRejected))
const fails = (work: Promise<unknown>, reason: RegExp) => assert.rejects(work, error => error instanceof ModuleError && error.keyRejected === undefined && reason.test(error.message))

test('Test names Music Assistant and its version, and turns down an old one or something else', async () => {
  await using music = await start()
  assert.equal(await music.module.identify('address'), 'Music Assistant 2.11.2')
  for (const version of ['2.12.0b3', '3.0.0', '0.0.0']) { music.home.version = version; assert.equal(await music.module.identify('address'), `Music Assistant ${version}`) }
  music.home.version = '2.10.4'
  await fails(music.module.identify('address'), /Music Assistant 2\.10\.4 is too old\. Haku needs 2\.11 or newer\./)
  await using other = await start(home => { home.version = undefined as never })
  await fails(other.module.identify('address'), /no Music Assistant/)
})

test('every speaker is a media player, without hidden, private and disabled ones', async () => {
  await using music = await start(home => home.players.push(player('a', 'A', { hide_in_ui: true }), player('b', 'B', { private: true }), player('c', 'C', { enabled: false }), player('d', 'D', { needs_setup: true })))
  const listed = await music.module.catalog()
  assert.deepEqual(listed.map(({ key, label }) => [key, label]), [['listening', 'Listening'], ['player/bedroom', 'Bedroom'], ['player/kitchen', 'Kitchen'], ['player/living', 'Living room'], ['player/patio', 'Patio']])
  assert.ok(listed.slice(1).every(({ capabilities }) => capabilities.includes('media.playback.v1')))
})

test('the token goes to Music Assistant and nowhere else', async () => {
  await using music = await start(undefined, { address: 'http://music.lan:8095/' })
  await music.ready()
  assert.ok(music.module.requests.filter(({ url }) => url.pathname === '/api').every(({ url, headers }) => url.origin === 'http://music.lan:8095' && headers.authorization === 'Bearer right'))
  assert.ok(music.module.requests.filter(({ url }) => url.pathname !== '/api').every(({ headers }) => !headers.authorization))
  assert.deepEqual(music.sent.map(({ command, args }) => [command, args]), [['auth', { token: 'right' }]])
})

test('a refused token asks for a new one', async () => {
  await using music = await start(undefined, { token: 'old' })
  await refused(music.module.catalog(), /new one/)
})

test('a token that expires later asks for a new one, too', async () => {
  await using music = await start()
  await music.ready()
  music.home.status = 401
  for (const socket of music.sockets) socket.close()
  await music.until(() => music.sockets.size === 0)
  await refused(music.module.refresh(['player/living']), /new one/)
})

test('trouble other than the token doesn’t ask for a new one', async () => {
  await using old = await start(home => { home.version = '2.9.0' })
  await fails(old.module.catalog(), /too old/)
  await using fresh = await start(home => { home.status = 503 })
  await fails(fresh.module.catalog(), /Finish setting up Music Assistant/)
  await using broken = await start(home => { home.status = 500 })
  await fails(broken.module.catalog(), /answered 500/)
})

test('a playing speaker reports its song from the queue', async () => {
  await using music = await start()
  await music.module.catalog()
  const { supports, ...value } = await music.report('player/living', 'media')
  assert.deepEqual(value, {
    state: 'playing', isOn: true, title: 'Low Season', artist: 'Violet Hour', album: 'Low Season LP', source: null, sources: [], app: null, shuffle: false, repeat: 'off', repeatModes: ['off', 'all', 'one'],
    artwork: art('a', 512), duration: 200, position: 20, positionAt: now, volume: 35,
  })
  assert.deepEqual(supports, { play: true, pause: true, next: true, previous: true, setVolume: true, setPower: true, seek: true, shuffle: true, repeat: true, source: false })
})

test('an idle, a switched-off and a missing speaker', async () => {
  await using music = await start(home => { home.players[3].available = false; home.players[1].volume_control = 'none' })
  await music.module.catalog()
  const kitchen = await music.report('player/kitchen', 'media')
  assert.deepEqual([kitchen.state, kitchen.title, kitchen.artwork, kitchen.position, kitchen.volume, kitchen.supports.setVolume], ['idle', null, null, null, null, false])
  assert.equal((await music.report('player/bedroom', 'media')).isOn, false)
  assert.equal(await music.report('player/patio', 'media'), null)
})

test('a speaker in a group shows the song of the one it follows', async () => {
  await using music = await start(home => Object.assign(home.players[1], { playback_state: 'playing', synced_to: 'living', active_source: 'living' }))
  await music.module.catalog()
  const { title, state, volume, shuffle } = await music.report('player/kitchen', 'media')
  assert.deepEqual([title, state, volume, shuffle], ['Low Season', 'playing', 30, false])
})

test('something other than the queue, such as AirPlay, is what the speaker says', async () => {
  await using music = await start(home => {
    Object.assign(home.players[0], { active_source: 'airplay', source_list: [{ id: 'airplay', name: 'AirPlay', can_play_pause: true, can_next_previous: false, can_seek: false }],
      current_media: { title: 'Podcast', artist: 'Someone', album: null, duration: 0, image_url: 'https://elsewhere.example/a.jpg' } })
    home.queues[0].active = false
  })
  await music.module.catalog()
  const { title, artwork, source, shuffle, duration, supports } = await music.report('player/living', 'media')
  assert.deepEqual([title, artwork, source, shuffle, duration], ['Podcast', null, 'AirPlay', null, null])
  assert.deepEqual([supports.pause, supports.next, supports.seek, supports.shuffle], [true, false, false, false])
})

test('Media’s controls become Music Assistant’s', async () => {
  await using music = await start()
  await music.module.catalog()
  music.commands.length = 0
  const taps: [string, object, string, object][] = [
    ['play', {}, 'players/cmd/play', { player_id: 'living' }], ['pause', {}, 'players/cmd/pause', { player_id: 'living' }],
    ['next', {}, 'players/cmd/next', { player_id: 'living' }], ['previous', {}, 'players/cmd/previous', { player_id: 'living' }],
    ['seek', { position: 61.4 }, 'players/cmd/seek', { player_id: 'living', position: 61 }], ['setVolume', { volume: 42 }, 'players/cmd/volume_set', { player_id: 'living', volume_level: 42 }],
    ['setPower', { isOn: false }, 'players/cmd/power', { player_id: 'living', powered: false }],
    ['setShuffle', { shuffle: true }, 'player_queues/shuffle', { queue_id: 'living', shuffle_enabled: true }], ['setRepeat', { repeat: 'all' }, 'player_queues/repeat', { queue_id: 'living', repeat_mode: 'all' }],
  ]
  for (const [action, args] of taps) assert.equal(await music.tap('player/living', 'media', action, args), 'accepted', action)
  assert.deepEqual(music.commands, taps.map(([, , command, args]) => ({ command, args })))
})

test('a refused command shows as failed, and the log says why', async () => {
  await using music = await start(home => { home.answers['players/cmd/next'] = () => Response.json({ error_code: 5, details: 'Queue is empty' }, { status: 500 }) })
  await music.module.catalog()
  assert.equal(await music.tap('player/living', 'media', 'next'), 'declined')
  assert.match(music.module.logs.at(-1)!.message, /Queue is empty/)
})

test('changes arrive over the socket, without asking', async () => {
  await using music = await start()
  await music.ready()
  const asked = music.commands.length
  music.event('player_updated', 'kitchen', { ...music.home.players[1], volume_level: 61 })
  const reports = await music.until(reports => reports.some(({ key, value }) => key === 'player/kitchen' && value?.volume === 61))
  assert.equal(music.commands.length, asked)
  assert.ok(!reports.some(({ key, capability }) => key === 'player/patio' && capability === 'media.playback.v1'), 'only what changed is reported')
})

test('signs in and reads everything again after the socket drops', async () => {
  await using music = await start()
  await music.ready()
  music.home.players[1] = { ...music.home.players[1], volume_level: 72 }
  for (const socket of music.sockets) socket.close()
  await music.until(reports => reports.some(({ key, value }) => key === 'player/kitchen' && value?.volume === 72))
  assert.equal(music.sent.length, 2)
})

test('a new, renamed or removed speaker has Haku list them again', async () => {
  await using music = await start()
  await music.ready()
  const before = music.module.reloads
  music.event('player_updated', 'kitchen', { ...music.home.players[1], volume_level: 50 })
  await music.until(reports => reports.length > 0)
  assert.equal(music.module.reloads, before)
  music.event('player_updated', 'kitchen', { ...music.home.players[1], name: 'Pantry' })
  await music.until(() => music.module.reloads === before + 1)
  music.event('player_removed', 'patio')
  await music.until(() => music.module.reloads === before + 2)
  music.event('player_added', 'attic', player('attic', 'Attic'))
  await music.until(() => music.module.reloads === before + 3)
  assert.equal(music.sockets.size, 1)
})

test('a song that starts raises an event, once, and its end closes it', async () => {
  await using music = await start()
  await music.ready()
  assert.equal(music.module.events.size, 0, 'not for what already played')
  const playing = { ...music.home.players[1], playback_state: 'playing' }
  music.event('player_updated', 'kitchen', playing)
  music.event('player_updated', 'kitchen', { ...playing, volume_level: 20 })
  await music.until(reports => reports.some(({ value }) => value?.volume === 20))
  assert.deepEqual([...music.module.events.values()].map(({ kind }) => kind), ['media.playing'])
  music.event('player_updated', 'kitchen', { ...playing, playback_state: 'idle' })
  await music.until(() => music.module.events.size === 0)
})

test('a position that only moved on with the clock is not news', async () => {
  await using music = await start()
  await music.ready()
  music.module.advance(5000)
  const later = Date.parse(now) / 1000 + 5
  music.event('queue_updated', 'living', { ...music.home.queues[0], elapsed_time: 25.3, elapsed_time_last_updated: later })
  music.event('player_updated', 'patio', { ...music.home.players[3], volume_level: 9 })
  const reports = await music.until(reports => reports.some(({ key }) => key === 'player/patio'))
  assert.ok(!reports.some(({ key, capability }) => key === 'player/living' && capability === 'media.playback.v1'))
  music.event('queue_time_updated', 'living', 90)
  await music.until(reports => reports.some(({ key, value }) => key === 'player/living' && value?.position === 90))
})

test('takes a token as long as Music Assistant’s, which grows with the names in it', async () => {
  // A real one has 428 characters for a four-letter user name.
  await using music = await start(() => {}, { token: 'x'.repeat(900) })
  await refused(music.module.catalog(), /new one/)
})
