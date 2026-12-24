export type Limit = { kind: string; percentUsed: number; resetsAt?: string }
/** `now` is when it was drawn from, so the countdown moves. */
export type Usage = { limits: Limit[]; now: number }

declare module 'claude-code' {
  interface PluginState {
    'ccbarup': { usage: Usage | null }
  }
}
