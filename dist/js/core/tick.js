import { balance } from './formulas.js'

// Integer elapsed milliseconds are retained even between saves. For deterministic
// activities, consume a whole batch of fixed ticks without running a loop per tick.
export function consumeTicks(state,ms) {
  const elapsed=state.remainder+Math.max(0,Math.floor(ms))
  const ticks=Math.floor(elapsed/balance.tick)
  state.remainder=elapsed%balance.tick
  return ticks
}
