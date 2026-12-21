// Compares the algorithms on many random trips. Run it with: npm run benchmark

import { readFileSync } from 'node:fs'
import { createCity } from '../src/city/city.js'
import { RACERS } from '../src/city/race.js'

const TRIPS = 500

const file = readFileSync('public/cities/bucharest.json', 'utf8')
const city = createCity(JSON.parse(file))
const randomJunction = () => Math.floor(Math.random() * city.junctionCount)
const trips = Array.from({ length: TRIPS }, () => [
  randomJunction(),
  randomJunction(),
])

console.log(
  `${city.name}: ${city.junctionCount} junctions, ${city.roads.from.length} roads, ${TRIPS} random trips\n`,
)

let correctTimes = null
const rows = {}
for (const { name, search } of RACERS) {
  // Warm up first: JavaScript gets faster after running the same code a while.
  for (const [start, finish] of trips.slice(0, 50)) search(city, start, finish)

  const startTime = performance.now()
  const results = trips.map(([start, finish]) => search(city, start, finish))
  const milliseconds = (performance.now() - startTime) / TRIPS

  // The first one is Dijkstra. The others must find routes that are as fast.
  const times = results.map((result) => result.time)
  correctTimes ??= times
  const mistakes = times.filter((time, index) => time !== correctTimes[index])

  const checked = results.reduce((sum, { explored }) => sum + explored.length, 0)
  rows[name] = {
    'junctions checked (average)': Math.round(checked / TRIPS),
    'milliseconds (average)': Number(milliseconds.toFixed(3)),
    'wrong answers': mistakes.length,
  }
}
console.table(rows)
