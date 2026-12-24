import type { Limit } from '../types'

export const TRACK = '#e8e8e8'
const BLUE = [124, 199, 255] as const
const RED = [255, 59, 48] as const
/** The part of the bar where light blue starts turning red. */
const TURN = 0.6

const NAMES: Record<string, string> = {
  five_hour: '5h',
  seven_day: 'Week',
  spend_limit: 'Spend',
}

export const nameOf = (kind: string) => NAMES[kind] ?? kind.replace(/_/g, ' ')

export const colorAt = (part: number) => {
  const mix = Math.min(1, Math.max(0, (part - TURN) / (1 - TURN)))
  return (
    '#' +
    BLUE.map((c, i) =>
      Math.round(c + ((RED[i] ?? c) - c) * mix)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  )
}

/** The bar as runs of one color each. */
export const runsOf = (percent: number, width: number) => {
  const used = Math.min(100, Math.max(0, percent))
  const filled = used === 0 ? 0 : Math.max(1, Math.round((used / 100) * width))
  const runs: { color: string; count: number }[] = []
  for (let i = 0; i < width; i++) {
    const color = i < filled ? colorAt((i + 1) / width) : TRACK
    const last = runs[runs.length - 1]
    if (last?.color === color) last.count += 1
    else runs.push({ color, count: 1 })
  }
  return runs
}

const until = (ms: number) => {
  const minutes = Math.max(1, Math.ceil(ms / 60_000))
  const d = Math.floor(minutes / 1440)
  const h = Math.floor((minutes % 1440) / 60)
  const m = minutes % 60
  if (d > 0) return `${d}d ${h}h`
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

/** What a limit says at `now`: a window past its reset has nothing used. */
export const readingOf = (limit: Limit, now: number) => {
  const resetsAt = limit.resetsAt ? Date.parse(limit.resetsAt) : NaN
  const isOver = resetsAt <= now
  const percent = isOver ? 0 : limit.percentUsed
  const used = Math.round(percent)
  return {
    percent,
    used: `${used}%`,
    reset: isOver
      ? 'reset'
      : Number.isNaN(resetsAt)
        ? ''
        : until(resetsAt - now),
  }
}
