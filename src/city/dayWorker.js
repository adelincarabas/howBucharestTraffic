// Runs in a "web worker": a second program next to the page. Simulating one
// hour takes a few seconds. Here, that work cannot freeze the page.
//
// The page sends { cityId, closedRoads, hour, normal }. `normal` is the result
// of the same hour without closed streets, if the page already has it.
// The answer is a few messages { hour, round } to show how far we are, and then
// one message { hour, result }. After that the page can send the next hour.

import { createCity } from './city.js'
import { planDetour, planHour, ROUNDS } from './congestion.js'
import { createTrips } from './day.js'
import { loadCityFile } from './loadCityFile.js'
import { dijkstra } from './searchRoads.js'

let filePromise = null // a worker loads the map only once

self.onmessage = async ({ data }) => {
  const { cityId, closedRoads, hour } = data
  filePromise ??= loadCityFile(cityId)
  const file = await filePromise
  const trips = createTrips(file, hour)

  const startTime = performance.now()
  const onRound = (round) => self.postMessage({ hour, round })
  const result =
    closedRoads.length === 0
      ? planHour(file, trips, onRound)
      : planDetour(
          file,
          closedRoads,
          trips,
          data.normal ?? planHour(file, trips),
          onRound,
        )
  const seconds = (performance.now() - startTime) / 1000

  // Everyone chooses a route in every round, and once more at the end.
  const routeCount = trips.length * (ROUNDS + 1)
  const dijkstraSeconds = measureDijkstra(createCity(file), trips) * routeCount
  self.postMessage({
    hour,
    result: { ...result, seconds, routeCount, dijkstraSeconds },
  })
}

// Doing everything with Dijkstra would take too long to wait for. So plan a few
// trips, and return how many seconds one of them takes.
function measureDijkstra(city, trips) {
  const sample = trips.slice(0, 40)
  const startTime = performance.now()
  for (const { start, finish } of sample) dijkstra(city, start, finish)
  return (performance.now() - startTime) / 1000 / sample.length
}
