// Finding streets on the map, and closing them.
//
// A "road" goes from one junction to the next, so a long street is made of many
// roads. People think in streets, so that is what you point at and close.

import { createRoadEdges } from './city.js'

// A closed road is not removed. It becomes so slow (11 days) that nobody uses
// it, unless there is no other way. All other numbers stay the same, which
// keeps the rest of the code simple.
export const CLOSED_TIME = 10_000_000

// Returns new times, where every edge of a closed road is extremely slow.
export function closeRoads(roads, times, closedRoads) {
  const closed = new Set(closedRoads)
  const { road } = createRoadEdges(roads, times)
  return times.map((time, edge) => (closed.has(road[edge]) ? CLOSED_TIME : time))
}

// Position and distances are in meters. Returns null when nothing is close.
export function findNearestRoad(city, x, y, maxDistance) {
  let nearest = null
  let shortestDistance = maxDistance
  city.lines.forEach((line, road) => {
    // Main roads are easier to hit, because they are more interesting to close.
    const bonus = city.roads.size[road] * (maxDistance / 6)
    for (let index = 0; index + 3 < line.length; index += 2) {
      const distance =
        distanceToSegment(
          x,
          y,
          line[index],
          line[index + 1],
          line[index + 2],
          line[index + 3],
        ) - bonus
      if (distance < shortestDistance) {
        shortestDistance = distance
        nearest = road
      }
    }
  })
  return nearest
}

function distanceToSegment(x, y, x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  const lengthSquared = dx * dx + dy * dy
  // How far along the segment is the closest point? 0 = start, 1 = end.
  const position =
    lengthSquared === 0 ? 0 : ((x - x1) * dx + (y - y1) * dy) / lengthSquared
  const limited = Math.max(0, Math.min(1, position))
  return Math.hypot(x - (x1 + limited * dx), y - (y1 + limited * dy))
}

// Returns { name, roads } with all roads of the same street.
//
// Two streets far apart can share a name, and a wide boulevard is often stored
// as two separate lines. So we start at one road and keep adding roads with the
// same name that are less than 200 meters away from what we already have.
export function findStreet(city, road) {
  const nameNumber = city.roads.name[road]
  if (nameNumber === -1) return { name: 'Unnamed road', roads: [road] }

  const { from, to, name } = city.roads
  const { x, y } = city.junctions
  const candidates = new Set()
  name.forEach((number, other) => {
    if (number === nameNumber && other !== road) candidates.add(other)
  })

  const isClose = (roadA, roadB) =>
    [from[roadA], to[roadA]].some((a) =>
      [from[roadB], to[roadB]].some(
        (b) => Math.hypot(x[a] - x[b], y[a] - y[b]) < 200,
      ),
    )

  const roads = [road]
  for (const current of roads) {
    // `roads` grows while we loop over it, until nothing new is close.
    for (const candidate of candidates) {
      if (!isClose(current, candidate)) continue
      candidates.delete(candidate)
      roads.push(candidate)
    }
  }
  return { name: city.streetNames[nameNumber], roads }
}

// The length of a route and its 3 longest streets, in the order you drive them.
export function describeRoute(city, route) {
  const lengths = new Map() // street name -> meters
  let meters = 0
  for (const edge of route) {
    const road = city.edges.road[edge]
    const length = getLineLength(city.lines[road])
    meters += length
    const name = city.streetNames[city.roads.name[road]]
    if (name) lengths.set(name, (lengths.get(name) ?? 0) + length)
  }
  const longest = [...lengths.keys()]
    .sort((a, b) => lengths.get(b) - lengths.get(a))
    .slice(0, 3)
  // A Map remembers the order in which names were added: the driving order.
  const mainStreets = [...lengths.keys()].filter((name) =>
    longest.includes(name),
  )
  return { kilometers: meters / 1000, mainStreets }
}

export function getLineLength(line) {
  let length = 0
  for (let index = 0; index + 3 < line.length; index += 2) {
    length += Math.hypot(
      line[index + 2] - line[index],
      line[index + 3] - line[index + 1],
    )
  }
  return length
}
