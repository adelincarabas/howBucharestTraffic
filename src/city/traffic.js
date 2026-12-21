// Plans many trips and counts how many of them use each road.

import { searchShortcuts } from './searchShortcuts.js'
import { CLOSED_TIME } from './streets.js'

export function planTrips(city, trips) {
  const tripsPerEdge = new Float64Array(city.roadEdgeCount)
  const travelTimes = new Float64Array(trips.length)

  trips.forEach(({ start, finish }, index) => {
    const { route, time } = searchShortcuts(city, start, finish)
    travelTimes[index] = time
    // A trip that only works by crossing a closed street does not happen.
    if (time >= CLOSED_TIME) return
    for (const edge of route) tripsPerEdge[edge]++
  })

  return { tripsPerEdge, travelTimes }
}

// Compares two lists of travel times for the same trips. Differences of less
// than a minute do not count, nobody would notice them.
export function compareTravelTimes(before, after) {
  let slowerCount = 0
  let cutOffCount = 0
  let totalDelay = 0
  after.forEach((time, index) => {
    const delay = time - before[index]
    if (time >= CLOSED_TIME) cutOffCount++
    else if (delay >= 600) {
      slowerCount++
      totalDelay += delay
    }
  })
  const averageDelay = slowerCount === 0 ? 0 : totalDelay / slowerCount
  return { slowerCount, cutOffCount, averageDelay }
}

// How long does the average trip take, and how much longer is that than on
// empty streets? 1 = not longer, 2 = twice as long.
export function summarizeTravelTimes({ travelTimes, emptyStreets }) {
  let total = 0
  let totalEmpty = 0
  let count = 0
  travelTimes.forEach((time, index) => {
    if (time >= CLOSED_TIME) return
    total += time
    totalEmpty += emptyStreets[index]
    count++
  })
  return { average: total / count, slowdown: total / totalEmpty }
}

// How many times slower is each road than on empty streets? 1 = not slower.
// The two directions can be different. Then we take the slowest one.
export function getSlowdownPerRoad(city, emptyTimes) {
  const slowdowns = new Float64Array(city.roads.from.length)
  emptyTimes.forEach((emptyTime, edge) => {
    const road = city.edges.road[edge]
    const slowdown = city.edges.time[edge] / emptyTime
    slowdowns[road] = Math.max(slowdowns[road], slowdown)
  })
  return slowdowns
}

// How many hours do all trips together lose on each road because of jams?
export function getHoursLostPerRoad(city, emptyTimes, tripsPerEdge) {
  const hoursLost = tripsPerEdge.map((trips, edge) => {
    const delay = city.edges.time[edge] - emptyTimes[edge]
    return (trips * delay) / 36_000 // from tenths of a second to hours
  })
  return sumPerRoad(city, hoursLost)
}

// Edges are one direction, roads are both. Adds the numbers of both directions.
export function sumPerRoad(city, valuePerEdge) {
  const sums = new Float64Array(city.roads.from.length)
  valuePerEdge.forEach((value, edge) => {
    sums[city.edges.road[edge]] += value
  })
  return sums
}

// The streets with the highest numbers, one row per street name:
// [{ name, road, value }, ...]. `values` has one number per road. `combine`
// says what to do with all the roads of one street, for example Math.max.
export function getTopStreets(city, values, limit, combine = Math.max) {
  const streets = new Map() // name number -> { name, road, value }
  city.roads.name.forEach((nameNumber, road) => {
    const value = values[road]
    if (nameNumber === -1 || value <= 0) return
    const street = streets.get(nameNumber)
    if (!street) {
      const name = city.streetNames[nameNumber]
      streets.set(nameNumber, { name, road, value })
      return
    }
    if (value > values[street.road]) street.road = road
    street.value = combine(street.value, value)
  })
  return [...streets.values()]
    .sort((a, b) => b.value - a.value)
    .slice(0, limit)
}
