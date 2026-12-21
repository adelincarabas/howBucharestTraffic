// Estimates how many people live and work near each junction, based on the
// buildings in OpenStreetMap. These are rough guesses, but good enough to know
// that Titan is full of homes and that Pipera is full of offices.

import { toMeters } from './buildRoads.js'

const HOUSES = ['house', 'detached', 'semidetached_house', 'terrace', 'yes']
const APARTMENTS = ['apartments', 'residential', 'dormitory']

// Square meters of floor per job.
const AREA_PER_JOB = {
  office: 20,
  commercial: 40,
  retail: 60,
  industrial: 100,
  warehouse: 200,
}

// How many people go to a place during the day. Pupils and students count too.
const PEOPLE_PER_PLACE = {
  shop: 5,
  office: 15,
  restaurant: 8,
  bank: 10,
  kindergarten: 40,
  school: 150,
  college: 150,
  university: 600,
  clinic: 40,
  hospital: 500,
  marketplace: 100,
}
const PEOPLE_PER_OTHER_PLACE = 30

// Many people drive in from outside the city every day.
const SHARE_FROM_OUTSIDE = 0.15

// Returns { homes, jobs }: one number per junction.
export function countPeople({ buildings, workplaces, junctions, roads, box }) {
  const homes = junctions.x.map(() => 0)
  const jobs = junctions.x.map(() => 0)
  const findNearest = createNearestFinder(junctions)

  for (const { tags, bounds } of buildings.elements) {
    const center = toMeters(
      {
        lat: (bounds.minlat + bounds.maxlat) / 2,
        lon: (bounds.minlon + bounds.maxlon) / 2,
      },
      box,
    )
    const junction = findNearest(center)
    if (junction === null) continue
    const { residents, workers } = estimateBuilding(tags, getArea(bounds, box))
    homes[junction] += residents
    jobs[junction] += workers
  }

  for (const { tags, center, lat, lon } of workplaces.elements) {
    const junction = findNearest(toMeters(center ?? { lat, lon }, box))
    if (junction === null) continue
    const type = tags.office ? 'office' : tags.shop ? 'shop' : tags.amenity
    jobs[junction] += PEOPLE_PER_PLACE[type] ?? PEOPLE_PER_OTHER_PLACE
  }

  addPeopleFromOutside(homes, junctions, roads, box)
  return { homes: homes.map(Math.round), jobs: jobs.map(Math.round) }
}

function estimateBuilding(tags, area) {
  const type = tags.building
  const levels = Number.parseInt(tags['building:levels'], 10)

  if (APARTMENTS.includes(type)) {
    // 65 square meters per person, including stairs, walls and shops downstairs.
    return { residents: (area * (levels || 6)) / 65, workers: 0 }
  }
  if (HOUSES.includes(type)) {
    // Smaller is a garage or a shed. Larger could be anything, so skip it.
    const isHouse = area >= 60 && area <= 400
    return { residents: isHouse ? 3 : 0, workers: 0 }
  }
  if (type in AREA_PER_JOB) {
    const floors = levels || (type === 'office' ? 5 : 1)
    return { residents: 0, workers: (area * floors) / AREA_PER_JOB[type] }
  }
  return { residents: 0, workers: 0 }
}

// We only know the box around each building. Buildings are often turned, so
// on average they fill about 60% of that box.
function getArea({ minlat, minlon, maxlat, maxlon }, box) {
  const a = toMeters({ lat: maxlat, lon: minlon }, box)
  const b = toMeters({ lat: minlat, lon: maxlon }, box)
  return (b.x - a.x) * (b.y - a.y) * 0.6
}

// People from outside arrive on the main roads at the edge of the map.
function addPeopleFromOutside(homes, { x, y }, roads, box) {
  const corner = toMeters({ lat: box.south, lon: box.east }, box)
  const isAtEdge = (junction) =>
    Math.min(
      x[junction],
      y[junction],
      corner.x - x[junction],
      corner.y - y[junction],
    ) < 400

  const entrances = new Set()
  roads.size.forEach((size, road) => {
    if (size !== 2) return
    for (const junction of [roads.from[road], roads.to[road]]) {
      if (isAtEdge(junction)) entrances.add(junction)
    }
  })

  const residents = homes.reduce((sum, count) => sum + count, 0)
  const outside = (residents * SHARE_FROM_OUTSIDE) / (1 - SHARE_FROM_OUTSIDE)
  for (const junction of entrances) homes[junction] += outside / entrances.size
}

// Comparing every building with every junction would take minutes. So put the
// junctions in squares of 250 meters first, and only look at nearby squares.
function createNearestFinder({ x, y }) {
  const SQUARE = 250
  const squares = new Map()
  const keyOf = (column, row) => `${column},${row}`
  x.forEach((_, junction) => {
    const key = keyOf(
      Math.floor(x[junction] / SQUARE),
      Math.floor(y[junction] / SQUARE),
    )
    if (!squares.has(key)) squares.set(key, [])
    squares.get(key).push(junction)
  })

  return (place) => {
    let nearest = null
    let shortestDistance = Infinity
    const column = Math.floor(place.x / SQUARE)
    const row = Math.floor(place.y / SQUARE)
    for (let c = column - 1; c <= column + 1; c++) {
      for (let r = row - 1; r <= row + 1; r++) {
        for (const junction of squares.get(keyOf(c, r)) ?? []) {
          const distance = Math.hypot(x[junction] - place.x, y[junction] - place.y)
          if (distance < shortestDistance) {
            shortestDistance = distance
            nearest = junction
          }
        }
      }
    }
    return nearest
  }
}
