// What the widgets show and do: the queue, speaker groups, other rooms, the library and the listening figures.
import assert from 'node:assert/strict'
import test from 'node:test'
import { art, media, now, player, queueOf, song, start } from './server.ts'
import type { Home } from './server.ts'

const living = 'player/living', kitchen = 'player/kitchen'
const time = (seconds: number) => new Date(Date.parse(now) + seconds * 1000).toISOString()

test('Up next has the current song first, then the next ones', async () => {
  await using music = await start()
  await music.module.catalog()
  assert.deepEqual(await music.report(living, 'queue'), {
    // 180 seconds of the current song and 300 of the others.
    note: '', playing: true, liked: false, until: time(480), left: null, following: 2, next: { title: 'Hedgerow', artist: 'Nora Vale', picture: art('b', 160) },
    items: [
      { id: 's1', title: 'Low Season', artist: 'Violet Hour', picture: art('a', 160), length: '3:20', now: true, fixed: true },
      { id: 's2', title: 'Hedgerow', artist: 'Nora Vale', picture: art('b', 160), length: '3:20', now: false, fixed: false },
      { id: 's3', title: 'Petals', artist: 'Ida Bloom', picture: null, length: '1:40', now: false, fixed: false },
    ],
  })
})

test('a paused queue says how much is left, not when it ends', async () => {
  await using music = await start(home => { home.players[0].playback_state = 'paused'; home.queues[0].state = 'paused' })
  await music.module.catalog()
  const { playing, until, left } = await music.report(living, 'queue')
  assert.deepEqual([playing, until, left], [false, null, 480])
})

test('a long queue starts at the current song, holds forty, and doesn’t guess its length', async () => {
  const many = Array.from({ length: 100 }, (_, index) => song(`n${index}`, `Song ${index}`, 'Someone', 'a'))
  await using music = await start(home => { home.songs.living = many; home.queues[0] = queueOf('living', many, { current_index: 7, last_locked_index: 8, current_item: many[7] }) })
  await music.module.catalog()
  const { items, until, left, following } = await music.report(living, 'queue')
  assert.deepEqual([items.length, items[0].id, items.at(-1).id, until, left, following], [40, 'n7', 'n46', null, null, 92])
  assert.deepEqual(items.map((item: any) => item.fixed).slice(0, 3), [true, true, false])
})

test('a song’s length reads as on a player', async () => {
  for (const [duration, length] of [[7, '0:07'], [3599.6, '1:00:00'], [3725, '1:02:05'], [null, ''], [0, '']] as const) {
    await using music = await start(home => { home.songs.living = home.songs.living!.map(song => ({ ...song, duration })) })
    await music.module.catalog()
    assert.equal((await music.report(living, 'queue')).items[1].length, length)
  }
})

test('a queue that repeats, or has a song without a length, has no end', async () => {
  for (const change of [(home: Home) => { home.queues[0].repeat_mode = 'all' }, (home: Home) => { home.songs.living = [home.songs.living![0], song('r', 'Radio', '', null, { duration: null })]; home.queues[0].items = 2 }]) {
    await using music = await start(change)
    await music.module.catalog()
    const { until, left } = await music.report(living, 'queue')
    assert.deepEqual([until, left], [null, null])
  }
})

test('an empty queue and another source say so', async () => {
  await using music = await start(home => { Object.assign(home.players[0], { active_source: 'airplay', source_list: [{ id: 'airplay', name: 'AirPlay' }] }) })
  await music.module.catalog()
  const other = await music.report(living, 'queue'), empty = await music.report(kitchen, 'queue')
  assert.deepEqual([other.note, other.items, empty.note, empty.items, empty.next], ['Playing from AirPlay', [], 'Nothing up next', [], null])
})

test('a song can be played, removed and liked', async () => {
  await using music = await start()
  await music.module.catalog()
  music.commands.length = 0
  for (const [action, args] of [['play', { id: 's3' }], ['remove', { id: 's2' }], ['like', { on: true }], ['like', { on: false }]] as const) assert.equal(await music.tap(living, 'queue', action, args), 'accepted', action)
  assert.deepEqual(music.commands, [
    { command: 'player_queues/play_index', args: { queue_id: 'living', index: 's3' } }, { command: 'player_queues/delete_item', args: { queue_id: 'living', item_id_or_index: 's2' } },
    { command: 'music/favorites/set_item', args: { item: 'library://track/s1', favorite: true } }, { command: 'music/favorites/set_item', args: { item: 'library://track/s1', favorite: null } },
  ])
  assert.equal(await music.tap(living, 'queue', 'remove', { id: 's1' }), 'declined', 'it already plays')
  assert.equal(await music.tap(living, 'queue', 'remove', { id: 'gone' }), 'declined')
})

test('a speaker in a group shows and changes the queue of the one it follows', async () => {
  await using music = await start(home => Object.assign(home.players[1], { playback_state: 'playing', synced_to: 'living', active_source: 'living' }))
  await music.module.catalog()
  assert.equal((await music.report(kitchen, 'queue')).items.length, 3)
  await music.tap(kitchen, 'queue', 'remove', { id: 's2' })
  assert.deepEqual(music.asked('player_queues/delete_item'), [{ queue_id: 'living', item_id_or_index: 's2' }])
})

test('a changed queue is read again, once for a burst', async () => {
  await using music = await start()
  await music.ready()
  const asked = music.asked('player_queues/items').length
  const left = music.home.songs.living!.filter(({ queue_item_id }) => queue_item_id !== 's2')
  music.home.songs.living = left
  const queue = { ...music.home.queues[0], items: 2 }
  for (let burst = 0; burst < 3; burst++) music.event('queue_updated', 'living', queue)
  music.event('queue_items_updated', 'living', queue)
  const reports = await music.until(reports => reports.some(({ value }) => value?.items?.length === 2))
  assert.ok(music.asked('player_queues/items').length - asked <= 2)
  assert.equal(reports.findLast(({ value }) => value?.items?.length === 2).value.next.title, 'Petals')
})

test('a like made elsewhere shows here, and another person’s doesn’t', async () => {
  await using music = await start()
  await music.ready()
  music.event('favorite_updated', 'library://track/s1', { uri: 'library://track/s1', favorite: true, user_id: 'someone' })
  music.event('favorite_updated', 'library://track/s1', { uri: 'library://track/s1', favorite: true, user_id: 'haku' })
  const reports = await music.until(reports => reports.some(({ value }) => value?.liked === true))
  assert.equal(reports.filter(({ capability, value }) => capability.endsWith('queue.v1') && value?.liked).length, 1)
})

test('a heart stays when the queue changes, since a queue never knows of new likes', async () => {
  await using music = await start(home => { home.answers['music/get_library_item'] = { uri: 'library://track/s1', favorite: true } })
  await music.ready()
  const looks = music.asked('music/get_library_item').length
  assert.equal((await music.report(living, 'queue')).liked, true, 'liked before it was put in the queue')
  music.event('favorite_updated', 'library://track/s1', { uri: 'library://track/s1', favorite: null, user_id: 'haku' })
  await music.until(reports => reports.some(({ value }) => value?.liked === false))
  music.event('favorite_updated', 'library://track/s1', { uri: 'library://track/s1', favorite: true, user_id: 'haku' })
  await music.until(reports => reports.some(({ value }) => value?.liked === true))
  music.event('queue_updated', 'living', { ...music.home.queues[0], shuffle_enabled: true })
  await music.until(reports => reports.some(({ value }) => value?.shuffle === true))
  assert.equal((await music.report(living, 'queue')).liked, true)
  assert.equal((await music.report(living, 'page')).liked, true)
  assert.equal(music.asked('music/get_library_item').length, looks, 'one look for each song')
})

test('a song from a music service gets its heart when a like puts it in the library', async () => {
  const online = song('s1', 'Low Season', 'Violet Hour', 'a')
  Object.assign(online.media_item, { uri: 'ytmusic--b://track/xyz', provider: 'ytmusic--b', item_id: 'xyz' })
  await using music = await start(home => { home.songs.living = [online, ...home.songs.living!.slice(1)]; home.queues[0].current_item = online })
  await music.ready()
  assert.equal((await music.report(living, 'queue')).liked, false)
  assert.deepEqual(music.asked('music/get_library_item')[0], { media_type: 'track', item_id: 'xyz', provider_instance_id_or_domain: 'ytmusic--b' })
  assert.equal(await music.tap(living, 'page', 'like', { on: true }), 'accepted')
  assert.deepEqual(music.asked('music/favorites/set_item'), [{ item: 'ytmusic--b://track/xyz', favorite: true }])
  music.home.answers['music/get_library_item'] = { uri: 'library://track/90', favorite: true }
  music.event('favorite_updated', 'library://track/90', { uri: 'library://track/90', favorite: true, user_id: 'haku' })
  await music.until(reports => reports.some(({ value }) => value?.liked === true))
  music.event('favorite_updated', 'library://track/90', { uri: 'library://track/90', favorite: null, user_id: 'haku' })
  await music.until(reports => reports.some(({ value }) => value?.liked === false))
})

const grouped = (home: Home) => {
  Object.assign(home.players[0], { group_members: ['living', 'kitchen'], group_volume: 33 })
  Object.assign(home.players[1], { playback_state: 'playing', synced_to: 'living', active_source: 'living', volume_level: 31 })
}
test('Speakers has this one and those that can join it, with what each does', async () => {
  await using music = await start(home => { grouped(home); Object.assign(home.players[2], { powered: true, playback_state: 'playing', current_media: { title: 'Fern Light', artist: 'Juniper Coast' } }) })
  await music.module.catalog()
  const report = await music.report(living, 'group')
  assert.deepEqual(report, { note: '', volume: 33, together: 2, speakers: [
    { id: 'living', name: 'Living room', detail: 'Low Season', member: true, fixed: true, volume: 35 },
    { id: 'bedroom', name: 'Bedroom', detail: 'Playing Fern Light', member: false, fixed: false, volume: 30 },
    { id: 'kitchen', name: 'Kitchen', detail: 'Grouped', member: true, fixed: false, volume: 31 },
  ], rows: [{ row: '0', id1: 'living', name1: 'Living room', member1: true, fixed1: true, id2: 'bedroom', name2: 'Bedroom', member2: false, fixed2: false, id3: 'kitchen', name3: 'Kitchen', member3: true, fixed3: false, id4: null, name4: null, member4: null, fixed4: null }] })
  assert.deepEqual(await music.report(kitchen, 'group'), report, 'the same from the other one')
})

test('a speaker that is off, idle or alone', async () => {
  await using music = await start()
  await music.module.catalog()
  const { speakers, together, volume } = await music.report(living, 'group')
  assert.deepEqual([together, volume, speakers.map(({ detail }: any) => detail)], [1, 35, ['Low Season', 'Off', '']])
  assert.equal((await music.report('player/patio', 'group')).note, 'Patio can’t play together with others')
})

test('speakers join and leave the lead one, from any of them', async () => {
  await using music = await start(grouped)
  await music.module.catalog()
  music.commands.length = 0
  for (const [action, args] of [['add', { id: 'bedroom' }], ['remove', { id: 'kitchen' }], ['setVolume', { volume: 40 }]] as const) assert.equal(await music.tap(kitchen, 'group', action, args), 'accepted', action)
  assert.deepEqual(music.commands, [
    { command: 'players/cmd/set_members', args: { target_player: 'living', player_ids_to_add: ['bedroom'] } }, { command: 'players/cmd/set_members', args: { target_player: 'living', player_ids_to_remove: ['kitchen'] } },
    { command: 'players/cmd/group_volume', args: { player_id: 'living', volume_level: 40 } },
  ])
  assert.equal(await music.tap(kitchen, 'group', 'remove', { id: 'living' }), 'declined')
  assert.equal(await music.tap(kitchen, 'group', 'add', { id: 'patio' }), 'declined')
})

test('a speaker alone has its own volume on the group’s slider', async () => {
  await using music = await start()
  await music.module.catalog()
  await music.tap(living, 'group', 'setVolume', { volume: 12 })
  assert.deepEqual(music.asked('players/cmd/volume_set'), [{ player_id: 'living', volume_level: 12 }])
})

test('− and + add up when tapped quickly, and stop at the ends', async () => {
  await using music = await start()
  await music.module.catalog()
  for (const by of [5, 5, -20, -20]) await music.tap(living, 'group', 'nudge', { id: 'living', by })
  assert.deepEqual(music.asked('players/cmd/volume_set').map(({ volume_level }) => volume_level), [40, 45, 25, 5])
  await music.tap(living, 'group', 'nudge', { id: 'living', by: -10 })
  assert.equal(music.asked('players/cmd/volume_set').at(-1).volume_level, 0)
  assert.equal(await music.tap(living, 'group', 'nudge', { id: 'patio', by: 5 }), 'declined')
})

test('Play here has what other rooms play, and moves it here', async () => {
  await using music = await start(home => { grouped(home); home.queues[2] = queueOf('bedroom', [song('b1', 'Fern Light', 'Juniper Coast', 'c')], { state: 'paused' }); Object.assign(home.players[2], { playback_state: 'paused' }) })
  await music.module.catalog()
  const { note, cover, items } = await music.report('player/patio', 'elsewhere')
  assert.deepEqual([note, cover], ['', art('a', 512)])
  assert.deepEqual(items, [
    { id: 'living', room: 'Living room + 1', title: 'Low Season', artist: 'Violet Hour', picture: art('a', 512), playing: true },
    { id: 'bedroom', room: 'Bedroom', title: 'Fern Light', artist: 'Juniper Coast', picture: art('c', 512), playing: false },
  ])
  assert.deepEqual((await music.report(kitchen, 'elsewhere')).items.map(({ id }: any) => id), ['bedroom'], 'not its own group')
  assert.equal(await music.tap('player/patio', 'elsewhere', 'bring', { id: 'living' }), 'accepted')
  assert.deepEqual(music.asked('player_queues/transfer'), [{ source_queue_id: 'living', target_queue_id: 'patio', auto_play: true }])
  assert.equal(await music.tap('player/patio', 'elsewhere', 'bring', { id: 'nowhere' }), 'declined')
})

test('Play here says when nothing plays elsewhere', async () => {
  await using music = await start()
  await music.module.catalog()
  assert.deepEqual(await music.report(living, 'elsewhere'), { note: 'Nothing plays elsewhere', cover: null, items: [] })
})

const shelves = (home: Home) => {
  home.answers['music/recently_played_items'] = [media('playlist', '1', 'Sunday morning', null), media('album', '2', 'Marigold', 'd', 'Saffron Lane')]
  home.answers['music/playlists/library_items'] = Array.from({ length: 60 }, (_, index) => media('playlist', String(index), `List ${index}`, 'e'))
  home.answers['music/radios/library_items'] = []
}
const shelf = (music: Awaited<ReturnType<typeof start>>, name: string) => music.module.report(living, 'satorusaka.music-assistant.library.v1', { shelf: name }) as Promise<any>

test('the Library has a shelf of covers, as a list and as rows of four', async () => {
  await using music = await start(shelves)
  await music.module.catalog()
  const recents = await shelf(music, 'recents')
  assert.deepEqual([recents.title, recents.note, recents.items.map(({ title, line, picture }: any) => [title, line, picture])], ['Recents', '', [['Sunday morning', 'Playlist', null], ['Marigold', 'Saffron Lane', art('d')]]])
  assert.deepEqual([recents.rows.length, recents.rows[0].title1, recents.rows[0].title2, recents.rows[0].id3], [1, 'Sunday morning', 'Marigold', null])
  assert.equal(recents.cover, null, 'the first one has no picture')
  const lists = await shelf(music, 'playlists')
  assert.equal(lists.cover, art('e'))
  assert.deepEqual([lists.title, lists.items.length, lists.rows.length], ['Playlists', 28, 7])
  assert.equal((await shelf(music, 'radio')).note, 'No radio stations yet')
})

test('a cover plays on this speaker, now, next or at the end', async () => {
  await using music = await start(shelves)
  await music.module.catalog()
  const { items } = await shelf(music, 'recents')
  for (const how of ['now', 'next', 'add']) assert.equal(await music.tap(living, 'library', 'play', { id: items[1].id, how }), 'accepted')
  assert.deepEqual(music.asked('player_queues/play_media'), ['replace', 'next', 'add'].map(option => ({ queue_id: 'living', media: 'library://album/2', option })))
  assert.equal(await music.tap(living, 'library', 'play', { id: 'unknown', how: 'now' }), 'declined')
})

test('a cover knows what the widget does with a tap', async () => {
  await using music = await start(shelves)
  await music.module.catalog()
  const { items, rows } = await music.module.report(living, 'satorusaka.music-assistant.library.v1', { shelf: 'recents', tap: 'add' }) as any
  assert.deepEqual([items[0].how, rows[0].how, (await shelf(music, 'recents')).items[0].how], ['add', 'add', 'now'])
})

test('a shelf is read once for all speakers, and recents again after something plays', async () => {
  await using music = await start(shelves)
  await music.ready()
  await shelf(music, 'recents'); await shelf(music, 'recents')
  await music.module.report(kitchen, 'satorusaka.music-assistant.library.v1', { shelf: 'recents' })
  assert.equal(music.asked('music/recently_played_items').length, 1)
  music.event('playlog_updated', 'library://album/2')
  music.event('player_updated', 'patio', { ...music.home.players[3], volume_level: 1 })
  await music.until(reports => reports.some(({ key }) => key === 'player/patio'))
  await shelf(music, 'recents')
  assert.equal(music.asked('music/recently_played_items').length, 2)
})

test('For you has what the music services suggest, and Music Assistant’s own picks without any', async () => {
  const rows = [{ provider: 'recommendations', item_id: 'random_albums', name: 'Random albums' }, { provider: 'apple_music--1', item_id: 'made', name: 'Made for you' }, { provider: 'ytmusic--1', item_id: 'mix', name: 'Mixes' }]
  await using music = await start(home => {
    home.answers['music/recommendations'] = rows
    home.answers['music/recommendations/items'] = ({ item_id }: any) => [media('album', `${item_id}1`, `${item_id} one`, 'a', 'A'), media('album', `${item_id}2`, `${item_id} two`, 'a', 'A'), { ...media('folder', 'x', 'Browse', null), is_playable: false }]
  })
  await music.module.catalog()
  assert.deepEqual((await shelf(music, 'foryou')).items.map(({ title }: any) => title), ['made one', 'mix one', 'made two', 'mix two'])
  music.home.answers['music/recommendations'] = rows.slice(0, 1)
  music.module.advance(3_600_000)
  assert.deepEqual((await shelf(music, 'foryou')).items.map(({ title }: any) => title), ['random_albums one', 'random_albums two'])
})

const heard = (home: Home) => {
  home.answers['statistics/plays_over_time'] = [9, 2, 0, 4, 0, 8, 3, 6].map((value, index) => ({ timestamp: `2026-12-${17 + index}`, value }))
  home.answers['statistics/listening_time'] = [{ name: 'Violet Hour', minutes: 190.4, item: { ...media('artist', '1', 'Violet Hour', null), image: { proxy_id: 'f'.repeat(64) } } }, { name: 'Nora Vale', minutes: 47.6, item: null }]
  home.answers['statistics/top_items'] = [{ item: { uri: 'library://track/1' }, play_count: 20 }, { item: { uri: 'library://track/2' }, play_count: 3 }]
  home.answers['music/tracks/library_items'] = [{ ...media('track', '1', 'One', null), duration: 200 }, { ...media('track', '2', 'Two', null), duration: 200 }]
}
test('Listening has the last seven days, from the household’s midnight', async () => {
  await using music = await start(heard)
  await music.module.catalog()
  const report = await music.report('listening', 'listening')
  // 23 plays of 200 seconds.
  assert.deepEqual([report.note, report.hours, report.minutes, report.songs], ['', 1, 16, 23])
  assert.deepEqual(report.days.map(({ songs, share, today }: any) => [songs, share, today]), [[2, 25, false], [0, 0, false], [4, 50, false], [0, 0, false], [8, 100, false], [3, 37.5, false], [6, 75, true]])
  assert.equal(report.days[6].at, '2026-12-23T16:00:00.000Z')
  assert.deepEqual(report.artists, [{ id: '0', name: 'Violet Hour', picture: art('f', 160), time: '3 h 10 min', share: 100 }, { id: '1', name: 'Nora Vale', picture: null, time: '48 min', share: 25 }])
  assert.ok(['statistics/plays_over_time', 'statistics/listening_time', 'statistics/top_items'].every(command => music.asked(command).every(({ timezone, period }) => timezone === 'Etc/GMT-8' && period === 'week')))
})

test('a song outside the library counts with the average length', async () => {
  await using music = await start(home => { heard(home); home.answers['music/tracks/library_items'].pop() })
  await music.module.catalog()
  const { hours, minutes } = await music.report('listening', 'listening')
  assert.deepEqual([hours, minutes], [1, 16])
})

test('Listening without a play yet says so', async () => {
  await using music = await start(home => { heard(home); for (const command of ['statistics/plays_over_time', 'statistics/listening_time', 'statistics/top_items']) home.answers[command] = [] })
  await music.module.catalog()
  const { note, songs, days, artists } = await music.report('listening', 'listening')
  assert.deepEqual([note, songs, days.length, artists], ['Nothing played this week', 0, 0, []])
})

test('trouble with the figures leaves the speakers alone', async () => {
  await using music = await start(home => { home.answers['statistics/plays_over_time'] = () => new Response('{}', { status: 500 }) })
  await music.module.catalog()
  const reports = await music.module.refresh()
  assert.equal(reports.find(({ key }) => key === 'listening')!.value, null)
  assert.ok(reports.some(({ key, value }) => key === living && value))
})

test('the longest names fit in a report', async () => {
  const long = '音楽'.repeat(200)
  await using music = await start(home => {
    home.players = Array.from({ length: 30 }, (_, index) => player(`p${index}`, long, { playback_state: 'playing', can_group_with: Array.from({ length: 30 }, (_, other) => `p${other}`).filter(other => other !== `p${index}`) }))
    home.queues = home.players.map(({ player_id }) => queueOf(player_id, [song('s', long, long, 'a')])); home.songs = Object.fromEntries(home.queues.map(({ queue_id }) => [queue_id, Array.from({ length: 40 }, (_, index) => song(`${index}`.padStart(32, '0'), long, long, 'a'))]))
    home.answers['music/recently_played_items'] = Array.from({ length: 40 }, (_, index) => media('album', String(index), long, 'a', long))
  })
  await music.module.catalog()
  await music.module.refresh(['player/p1'])
  await music.module.report('player/p1', 'satorusaka.music-assistant.library.v1', { shelf: 'recents' })
})

test('the Music page has the song, the queue and the speakers in one', async () => {
  await using music = await start(home => { grouped(home); home.players[0].playback_state = 'paused' })
  await music.module.catalog()
  const page = await music.report(living, 'page'), media = (await music.module.refresh([living])).find(({ capability }) => capability === 'media.playback.v1')!.value as any
  for (const field of ['state', 'title', 'artist', 'album', 'artwork', 'duration', 'position', 'positionAt', 'shuffle']) assert.deepEqual(page[field], media[field] ?? null, field)
  assert.deepEqual([page.liked, page.volume, page.left, page.items.map(({ id }: any) => id)], [false, 33, 480, ['s2', 's3']], 'the current song is the large one, so the list has what follows')
  assert.deepEqual(page.speakers, (await music.report(living, 'group')).rows)
})

test('everything on the Music page works', async () => {
  await using music = await start(grouped)
  await music.module.catalog()
  music.commands.length = 0
  for (const [action, args] of [['pause', {}], ['next', {}], ['previous', {}], ['seek', { position: 12 }], ['setShuffle', { shuffle: true }], ['setVolume', { volume: 20 }], ['jump', { id: 's3' }], ['remove', { id: 's2' }], ['like', { on: true }], ['add', { id: 'bedroom' }], ['leave', { id: 'kitchen' }]] as const) assert.equal(await music.tap(living, 'page', action, args), 'accepted', action)
  assert.deepEqual(music.commands.map(({ command }) => command), ['players/cmd/pause', 'players/cmd/next', 'players/cmd/previous', 'players/cmd/seek', 'player_queues/shuffle', 'players/cmd/group_volume', 'player_queues/play_index', 'player_queues/delete_item', 'music/favorites/set_item', 'players/cmd/set_members', 'players/cmd/set_members'])
})

test('the Music page says what a speaker that isn’t playing the queue does', async () => {
  await using music = await start()
  await music.module.catalog()
  const { note, items, state } = await music.report(kitchen, 'page')
  assert.deepEqual([note, items, state], ['Nothing up next', [], 'idle'])
})
