import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Limit, Usage } from '../types'
import { colorAt, nameOf, readingOf, runsOf } from './bar'

const usage = atom({ plugin: 'ccbarup', key: 'usage' } as const, null)
// The limits belong to the account, so sessions share the latest reading.
const KEY = 'limits'

const show = async ($: EngineInterface) => {
  const limits = ((await $.store.get(KEY)) ?? []) as Limit[]
  const next: Usage = { limits, now: await $.clock.now() }
  await update($, usage, () => next)
}

const save = async ($: EngineInterface, limits: readonly Limit[]) => {
  if (limits.length > 0) await $.store.set(KEY, limits)
  await show($)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await save($, (await $.session.usage()).rateLimits)
    $.clock.every(30_000, () => show($))

    return started
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) await save($, e.rateLimits)

    return next(e)
  })

  // One row under the prompt, both limits side by side.
  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const now = await read($, usage)
    if (now === null || now.limits.length === 0 || e.props.maxRows < 1) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const hasResets = e.props.columns >= 64
    const width = e.props.columns >= 44 ? 10 : 6

    const row = (
      <Text wrap="truncate-end">
        {now.limits.map((limit, i) => {
          const r = readingOf(limit, now.now)
          return (
            <Text>
              <Text dimColor>{`${i > 0 ? '   ' : ''}${nameOf(limit.kind)} `}</Text>
              {runsOf(r.percent, width).map(run => (
                <Text color={run.color}>{'━'.repeat(run.count)}</Text>
              ))}
              <Text color={colorAt(r.percent / 100)}>{` ${r.used}`}</Text>
              {hasResets && r.reset && <Text dimColor>{` · ${r.reset}`}</Text>}
            </Text>
          )
        })}
      </Text>
    )

    // Whatever else draws a status line stays, under this row.
    return (
      <Box flexDirection="column">
        {row}
        {await next(e)}
      </Box>
    )
  })
}
