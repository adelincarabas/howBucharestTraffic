// Takes a list of roads, adds shortcuts, and returns the data that the website
// needs. Every road is { from, to, points, time, isOneWay, size, name }.

import { addShortcuts } from '../../src/city/addShortcuts.js'
import { getEmptyTimes } from '../../src/city/city.js'

export function createCityFile(roads) {
  const positions = new Map() // OpenStreetMap id -> { x, y }
  for (const { from, to, points } of roads) {
    positions.set(from, points[0])
    positions.set(to, points.at(-1))
  }
  const ids = [...positions.keys()]
  const numberOf = new Map(ids.map((id, index) => [id, index]))

  // Many roads have the same street name, so save each name only once.
  // Roads without a name get number -1.
  const streetNames = [...new Set(roads.map(({ name }) => name))].filter(Boolean)
  const nameNumberOf = new Map(streetNames.map((name, index) => [name, index]))

  // One list per property instead of one object per road. This makes the file
  // several times smaller, because the property names are not repeated.
  const roadColumns = {
    from: roads.map((road) => numberOf.get(road.from)),
    to: roads.map((road) => numberOf.get(road.to)),
    time: roads.map((road) => road.time),
    isOneWay: roads.map((road) => (road.isOneWay ? 1 : 0)),
    size: roads.map((road) => road.size),
    name: roads.map((road) => nameNumberOf.get(road.name) ?? -1),
    // The points between both ends: [x, y, x, y, ...]
    bends: roads.map((road) =>
      road.points.slice(1, -1).flatMap(({ x, y }) => [x, y]),
    ),
  }

  return {
    topSpeed: findTopSpeed(roads), // in meters per tenth of a second
    junctions: {
      x: ids.map((id) => positions.get(id).x),
      y: ids.map((id) => positions.get(id).y),
    },
    roads: roadColumns,
    streetNames,
    ...addShortcuts(roadColumns, getEmptyTimes(roadColumns), ids.length),
  }
}

// The highest speed at which any road brings you closer to somewhere, measured
// in a straight line. A* uses it for its estimate.
function findTopSpeed(roads) {
  let topSpeed = 0
  for (const { points, time } of roads) {
    const a = points[0]
    const b = points.at(-1)
    topSpeed = Math.max(topSpeed, Math.hypot(a.x - b.x, a.y - b.y) / time)
  }
  return topSpeed
}
