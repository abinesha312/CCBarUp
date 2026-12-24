import { expect, mock, test } from 'claude-code/testing'
import { colorAt, readingOf, runsOf, TRACK } from '../hooks/bar'

const NOW = Date.parse('2026-12-24T00:00:00Z')
const line = (columns: number) =>
  ({
    plugin: 'ccbarup',
    component: 'StatusLine',
    surface: 'terminal',
    props: { text: null, isManaged: false, isWorking: false, maxRows: 5, columns },
  }) as const
const limits = [
  { kind: 'five_hour', percentUsed: 42, resetsAt: '2026-12-24T02:10:00Z' },
  { kind: 'seven_day', percentUsed: 96, resetsAt: '2026-12-27T04:00:00Z' },
]

test('light blue at first, red at the end, white where unused', () => {
  expect(colorAt(0.3)).toBe('#7cc7ff')
  expect(colorAt(1)).toBe('#ff3b30')
  expect(runsOf(0, 20)).toEqual([{ color: TRACK, count: 20 }])
  expect(runsOf(50, 20)).toEqual([{ color: '#7cc7ff', count: 10 }, { color: TRACK, count: 10 }])
  expect(runsOf(100, 20).at(-1)?.color).toBe('#ff3b30')
  expect(runsOf(130, 20).reduce((n, r) => n + r.count, 0)).toBe(20)
})

test('a window past its reset is empty', () => {
  const r = readingOf({ kind: 'five_hour', percentUsed: 90, resetsAt: '2026-12-23T23:00:00Z' }, NOW)
  expect(r.used).toBe('0%')
  expect(r.reset).toBe('reset')
})

test('draws both limits on one row, follows changes and counts down', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  mock.store(on, { limits })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: NOW, context: {} as never, rateLimits: [] } }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const BAR = '━'.repeat(10)
  const text = async (ui: { find: (q: { type: 'Text'; text: RegExp }) => Promise<{ text: string } | undefined> }) =>
    (await ui.find({ type: 'Text', text: /5h.*Week/ }))?.text ?? ''

  const ui = await $.ui.mount(line(100))
  expect(await text(ui)).toBe(`5h ${BAR} 42% · 2h 10m   Week ${BAR} 96% · 3d 4h`)
  await clock.advance(10 * 60_000)
  expect(await text(ui)).toMatch(/42% · 2h 0m/)
  await $.session.measure({ context: {} as never, rateLimits: [{ ...limits[0]!, percentUsed: 43 }, limits[1]!], changed: ['rateLimits'] })
  expect(await text(ui)).toMatch(/43%/)
  await ui.unmount()

  const narrow = await $.ui.mount(line(40))
  const short = await text(narrow)
  expect(short).toMatch(/43%.*96%/)
  expect(short.length <= 40).toBe(true)
  await narrow.unmount()
})
