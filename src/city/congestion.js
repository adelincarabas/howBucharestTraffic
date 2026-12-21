// Traffic jams: the more cars use a street, the slower it gets.

import { addShortcuts } from './addShortcuts.js'
import { createCity, createRoadEdges, getEmptyTimes } from './city.js'
import { closeRoads } from './streets.js'
import { planTrips } from './traffic.js'

// How many trips per hour fit in one direction, for small streets, medium roads
// and main roads. One trip in this simulation stands for many real cars.
//
// These numbers were chosen so that rush hour matches what TomTom measured in
// Bucharest in 2025: trips take 98% longer in the morning and 118% longer in
// the evening. https://www.tomtom.com/traffic-index/city/bucharest/
const CAPACITY = [11, 27, 54]

const MAX_SLOWDOWN = 10
export const ROUNDS = 3

// The formula that traffic engineers have used since the 1960s ("BPR").
// Half full: almost no delay. Completely full: 15% slower. Twice as many cars
// as fit: more than 3 times slower.
export function getSlowdown(trips, size) {
  const fullness = trips / CAPACITY[size]
  return Math.min(MAX_SLOWDOWN, 1 + 0.15 * fullness ** 4)
}

// Plans all trips of one hour.
//
// This is a puzzle: the best route depends on the jams, but the jams depend on
// the routes. So we go in rounds. Everybody picks a route, we calculate the
// jams, and everybody may choose again. Taking the average of all rounds stops
// people from all jumping to the same side street and back again.
//
// It calls `onRound` after every round, to show how far it is.
export function planHour(file, trips, onRound = () => {}) {
  const timesPerRound = [] // planDetour needs these
  let times = getEmptyTimes(file.roads)
  let tripsPerEdge = new Float64Array(times.length)
  let emptyStreets = null // how long the trips take without any other cars

  for (let round = 1; round <= ROUNDS; round++) {
    const plan = planTrips(prepareCity(file, times), trips)
    emptyStreets ??= plan.travelTimes
    timesPerRound.push(times)
    tripsPerEdge = updateAverage(tripsPerEdge, plan.tripsPerEdge, round)
    times = addJams(file, tripsPerEdge)
    onRound(round)
  }

  const city = prepareCity(file, times)
  const { travelTimes } = planTrips(city, trips)
  return createResult(city, {
    tripsPerEdge,
    travelTimes,
    emptyStreets,
    timesPerRound,
  })
}

// Plans the same hour on the first day that some streets are closed.
//
// `normal` is the result of planHour. Everybody knows the normal jams and makes
// the same choices as always, but nobody can use the closed streets. So only
// the people who normally drive there take another route. After that, we
// calculate where the new jams are.
export function planDetour(
  file,
  closedRoads,
  trips,
  normal,
  onRound = () => {},
) {
  const { timesPerRound, emptyStreets } = normal
  let tripsPerEdge = new Float64Array(timesPerRound[0].length)

  timesPerRound.forEach((times, index) => {
    const closedTimes = closeRoads(file.roads, times, closedRoads)
    const plan = planTrips(prepareCity(file, closedTimes), trips)
    tripsPerEdge = updateAverage(tripsPerEdge, plan.tripsPerEdge, index + 1)
    onRound(index + 1)
  })

  const times = addJams(file, tripsPerEdge)
  const city = prepareCity(file, closeRoads(file.roads, times, closedRoads))
  const { travelTimes } = planTrips(city, trips)
  return createResult(city, { tripsPerEdge, travelTimes, emptyStreets })
}

// Other times need other shortcuts. The importance of the junctions stays the
// same, and that makes this about 3 times faster than starting from zero.
function prepareCity(file, times) {
  const junctionCount = file.junctions.x.length
  return createCity(file, {
    times,
    ...addShortcuts(file.roads, times, junctionCount, file.importance),
  })
}

// The time of every road edge, when this many trips use it.
function addJams({ roads }, tripsPerEdge) {
  const emptyTimes = getEmptyTimes(roads)
  const { road } = createRoadEdges(roads, emptyTimes)
  return emptyTimes.map((time, edge) => {
    const slowdown = getSlowdown(tripsPerEdge[edge], roads.size[road[edge]])
    return Math.round(time * slowdown)
  })
}

// The average after one more round, without storing all rounds.
function updateAverage(average, newValues, round) {
  return average.map((value, edge) => value + (newValues[edge] - value) / round)
}

// Only what the page needs to make the same city again, see createCity.
function createResult({ times, importance, shortcuts }, rest) {
  return { times, importance, shortcuts, ...rest }
}
