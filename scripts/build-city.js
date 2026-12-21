// Creates the map file for the city page. Run it with: npm run build-city
//
// To use another city, change CITY below. Any place in the world works. You
// can find coordinates by right-clicking on openstreetmap.org.

import { mkdirSync, writeFileSync } from 'node:fs'
import { findNearestJunction } from '../src/city/city.js'
import { buildRoads, measureBox, toMeters } from './city/buildRoads.js'
import { countPeople } from './city/countPeople.js'
import { createCityFile } from './city/createCityFile.js'
import {
  downloadBuildings,
  downloadRoads,
  downloadWorkplaces,
} from './city/download.js'

const CITY = {
  id: 'bucharest',
  name: 'Bucharest',
  box: { south: 44.3625, west: 25.9615, north: 44.5015, east: 26.2445 },
  exampleTrip: {
    start: { lat: 44.4672, lon: 26.0781 }, // Arcul de Triumf
    finish: { lat: 44.4213, lon: 26.1553 }, // Parcul IOR, Titan
  },
}

console.log(`Downloading ${CITY.name}...`)
const data = await downloadRoads(CITY.id, CITY.box)
const buildings = await downloadBuildings(CITY.id, CITY.box)
const workplaces = await downloadWorkplaces(CITY.id, CITY.box)

console.log('Building the road network...')
const roads = buildRoads(data, CITY.box)

console.log(`Adding shortcuts to ${roads.length} roads. This is the slow part...`)
const startTime = Date.now()
const cityFile = createCityFile(roads)
const seconds = ((Date.now() - startTime) / 1000).toFixed(1)
console.log(
  `  ${cityFile.junctions.x.length} junctions, ${cityFile.shortcuts.first.length} shortcuts, ${seconds} seconds`,
)

console.log('Counting where people live and work...')
const people = countPeople({
  ...cityFile,
  buildings,
  workplaces,
  box: CITY.box,
})
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0)
console.log(`  ${sum(people.homes)} residents, ${sum(people.jobs)} jobs`)

const findJunction = (place) => {
  const { x, y } = toMeters(place, CITY.box)
  return findNearestJunction(cityFile, x, y)
}

const text = JSON.stringify({
  name: CITY.name,
  ...measureBox(CITY.box),
  exampleTrip: {
    start: findJunction(CITY.exampleTrip.start),
    finish: findJunction(CITY.exampleTrip.finish),
  },
  ...cityFile,
  ...people,
})
mkdirSync('public/cities', { recursive: true })
writeFileSync(`public/cities/${CITY.id}.json`, text)
const megabytes = (text.length / 1_000_000).toFixed(1)
console.log(`Saved public/cities/${CITY.id}.json (${megabytes} MB)`)
