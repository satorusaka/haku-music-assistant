import { concat, defineComplication, fmt, input } from 'haku-sdk/widgets'
import { listening as capability } from './capabilities.ts'
import * as sample from './sample.ts'

const week = input('listening', capability.name)
const hours = week.field('hours'), minutes = concat(week.field('minutes'), ' min')
const text = fmt.when([{ field: week.field('songs'), equals: 0 }], 'Nothing played', fmt.when([{ field: hours, above: 0 }], concat(hours, ' h ', ...minutes), minutes))

const listening = defineComplication({
  key: 'satorusaka.music-assistant.listening-reading', release: '1.0.0', title: 'Listening this week', shape: 'inline', inputs: [week],
  content: { icon: 'headphones', text, label: 'This week', spoken: concat('Music this week: ', text), short: 'Listening' },
  preview: { at: sample.at, zone: sample.zone, reports: { listening: sample.listening } },
})

export const complications = [listening]
