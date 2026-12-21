// The stops of the speed bar, in junctions per second.
//
// Dijkstra checks almost 14,000 junctions for a trip that needs 200 with
// shortcuts. So the bar has to go from "one at a time" to "all in one second".
export const SEARCH_SPEEDS = [
  1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, 20_000,
]

const MAX_SECONDS = 8

// The slowest speed that is not boring.
export function pickSpeed(junctionCount) {
  return (
    SEARCH_SPEEDS.find((speed) => junctionCount / speed <= MAX_SECONDS) ??
    SEARCH_SPEEDS.at(-1)
  )
}
