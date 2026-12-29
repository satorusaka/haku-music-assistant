import { defineExtension } from 'haku-sdk/extension'
import { elsewhere, group, library, listening, page, queue } from './src/capabilities.ts'
import { complications } from './src/complications.ts'
import libraryWidget from './src/library.ts'
import listeningWidget from './src/listening.ts'
import music from './src/music-page.ts'
import { hereWidget, speakersWidget } from './src/speaker-widgets.ts'
import upNext from './src/up-next.ts'

export default defineExtension({
  id: 'satorusaka.music-assistant',
  title: 'Music Assistant',
  description: 'The queue, library and speaker groups of your own Music Assistant.',
  icon: 'library_music',
  iconFile: 'icon.png',
  repository: 'satorusaka/haku-music-assistant',
  version: '1.2.0',
  haku: '0.3.0',
  widgets: [upNext, libraryWidget, speakersWidget, hereWidget, listeningWidget, music],
  complications,
  capabilities: [queue, group, elsewhere, library, listening, page],
  settings: [
    { key: 'address', label: 'Music Assistant address', type: 'address', placeholder: 'http://192.168.1.20:8095' },
    { key: 'token', label: 'Long-lived access token', secret: true, maxLength: 1024 },
  ],
  apiKey: { setting: 'token', create: { setting: 'address', path: '/#/settings/profile' } },
  runtime: {
    module: 'src/module.ts',
    refreshSeconds: 60,
    actions: true,
    live: true,
    local: [{ setting: 'address', protocols: ['http', 'https', 'ws', 'wss'], purpose: 'Reads your speakers, queue and library, and plays, pauses, groups or changes them when you tap a control' }],
    sendTo: { token: ['local:address'] },
    events: [{ kind: 'media.playing', suggests: 'cover' }],
  },
})
