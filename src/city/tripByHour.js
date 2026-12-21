import { aStar } from './searchRoads.js'

// How many minutes does the same trip take at every hour of the day?
// `hours` are the 24 results of useDay. An hour that is not ready gives null.
export function getMinutesPerHour(city, hours, { start, finish }) {
  return hours.map((result) => {
    if (!result) return null
    // The same streets, but with the jams of that hour.
    const edges = { ...city.edges, time: result.times }
    return aStar({ ...city, edges }, start, finish).time / 600
  })
}

// Looks for a better moment to leave, at most 3 hours earlier or later.
export function findBetterHour(minutesPerHour, hour) {
  let best = hour
  minutesPerHour.forEach((minutes, other) => {
    const isClose = Math.abs(other - hour) <= 3
    if (minutes !== null && isClose && minutes < minutesPerHour[best]) {
      best = other
    }
  })
  return best
}
