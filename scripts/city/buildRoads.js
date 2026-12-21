// Turns raw OpenStreetMap data into a clean network of junctions and roads.
//
// While building, a road looks like this:
//   { from, to, points, time, isOneWay, size, name }
// where `points` is the full line to draw, including both ends.

// Used when a road has no speed limit in the data. In km/h.
const DEFAULT_SPEEDS = {
  motorway: 90,
  trunk: 70,
  primary: 50,
  secondary: 50,
  tertiary: 50,
  unclassified: 30,
  residential: 30,
  living_street: 20,
}

// Only used for drawing: 2 = main road, 1 = medium, 0 = small street.
const SIZES = {
  motorway: 2,
  trunk: 2,
  primary: 2,
  secondary: 1,
  tertiary: 1,
  unclassified: 0,
  residential: 0,
  living_street: 0,
}

export function buildRoads(data, box) {
  const points = readPoints(data, box)
  const ways = data.elements.filter((element) => element.type === 'way')

  let roads = splitAtJunctions(ways, points)
  roads = keepConnected(roads)
  roads = joinPieces(roads)
  return roads.map((road) => ({ ...road, points: simplifyLine(road.points) }))
}

// The size of the box in whole meters.
export function measureBox({ south, west, north, east }) {
  const metersPerDegree = 111_320
  // Lines of longitude get closer together away from the equator.
  const middle = ((south + north) / 2) * (Math.PI / 180)
  return {
    width: Math.round((east - west) * metersPerDegree * Math.cos(middle)),
    height: Math.round((north - south) * metersPerDegree),
  }
}

// Latitude and longitude -> meters from the top left corner, like on a screen.
export function toMeters({ lat, lon }, box) {
  const { width, height } = measureBox(box)
  return {
    x: Math.round(((lon - box.west) / (box.east - box.west)) * width),
    y: Math.round(((box.north - lat) / (box.north - box.south)) * height),
  }
}

function readPoints(data, box) {
  const points = new Map()
  for (const { type, id, lat, lon } of data.elements) {
    const isInside =
      lat >= box.south && lat <= box.north && lon >= box.west && lon <= box.east
    if (type === 'node' && isInside) points.set(id, toMeters({ lat, lon }, box))
  }
  return points
}

// In OpenStreetMap one "way" can pass many junctions. Cut it at each of them.
function splitAtJunctions(ways, points) {
  const lines = ways.flatMap(({ nodes, tags }) =>
    cutAtBorder(nodes, points).map((line) => ({ line, tags })),
  )

  // A point is a junction when several lines use it, or when a line ends there.
  const useCount = new Map()
  const countUse = (id) => useCount.set(id, (useCount.get(id) ?? 0) + 1)
  for (const { line } of lines) {
    line.forEach(countUse)
    countUse(line[0])
    countUse(line.at(-1))
  }

  const roads = []
  for (const { line, tags } of lines) {
    let piece = [line[0]]
    for (const id of line.slice(1)) {
      piece.push(id)
      if (useCount.get(id) < 2) continue
      roads.push(createRoad(piece, tags, points))
      piece = [id]
    }
  }
  return roads.filter((road) => road.from !== road.to) // no loops
}

// Removes points outside the box. A road that leaves and comes back becomes
// two lines.
function cutAtBorder(nodes, points) {
  const lines = [[]]
  for (const id of nodes) {
    if (points.has(id)) lines.at(-1).push(id)
    else lines.push([])
  }
  return lines.filter((line) => line.length >= 2)
}

function createRoad(ids, tags, points) {
  const isReversed = tags.oneway === '-1'
  const orderedIds = isReversed ? ids.toReversed() : ids
  const line = orderedIds.map((id) => points.get(id))
  const type = tags.highway.replace('_link', '')

  const metersPerSecond = getSpeed(tags, type) / 3.6
  const tenthsOfASecond = (getLength(line) / metersPerSecond) * 10

  return {
    from: orderedIds[0],
    to: orderedIds.at(-1),
    points: line,
    // Always round up. A* needs this: a trip may never be faster than a
    // straight line at top speed.
    time: Math.max(1, Math.ceil(tenthsOfASecond)),
    isOneWay:
      isReversed ||
      ['yes', 'true', '1'].includes(tags.oneway) ||
      ['roundabout', 'circular'].includes(tags.junction) ||
      (tags.highway === 'motorway' && tags.oneway !== 'no'),
    size: SIZES[type],
    name: tags.name,
  }
}

export function getSpeed(tags, type) {
  const limit = Number.parseInt(tags.maxspeed, 10) // "50" -> 50, "walk" -> NaN
  if (!(limit > 0)) return DEFAULT_SPEEDS[type]
  return tags.maxspeed.includes('mph') ? limit * 1.609 : limit
}

function getLength(line) {
  let length = 0
  for (let index = 1; index < line.length; index++) {
    const a = line[index - 1]
    const b = line[index]
    length += Math.hypot(a.x - b.x, a.y - b.y)
  }
  return length
}

// Some streets can be entered but never left, for example because the road out
// was cut off at the border. Keep only junctions that can reach the middle of
// the network AND can be reached from it, so that every trip has a route.
function keepConnected(roads) {
  const forward = new Map()
  const backward = new Map()
  const connect = (map, from, to) => {
    if (!map.has(from)) map.set(from, [])
    map.get(from).push(to)
  }
  for (const { from, to, isOneWay } of roads) {
    connect(forward, from, to)
    connect(backward, to, from)
    if (isOneWay) continue
    connect(forward, to, from)
    connect(backward, from, to)
  }

  // Try a few starting points, in case one is itself on an isolated street.
  let best = new Set()
  for (let attempt = 0; attempt < 10; attempt++) {
    const start = roads[Math.floor((roads.length * attempt) / 10)].from
    const reachable = findReachable(forward, start)
    const canReach = findReachable(backward, start)
    const both = reachable.intersection(canReach)
    if (both.size > best.size) best = both
  }
  return roads.filter(({ from, to }) => best.has(from) && best.has(to))
}

function findReachable(connections, start) {
  const found = new Set([start])
  const toExplore = [start]
  while (toExplore.length > 0) {
    for (const neighbor of connections.get(toExplore.pop()) ?? []) {
      if (found.has(neighbor)) continue
      found.add(neighbor)
      toExplore.push(neighbor)
    }
  }
  return found
}

// OpenStreetMap often cuts a road in the middle, for example where a bridge
// begins. If only two roads touch there it is not a real junction: join them.
// Otherwise we would count far more "junctions" than the city really has.
function joinPieces(roads) {
  const roadsAt = new Map()
  const attach = (road) => {
    for (const junction of [road.from, road.to]) {
      if (!roadsAt.has(junction)) roadsAt.set(junction, new Set())
      roadsAt.get(junction).add(road)
    }
  }
  const detach = (road) => {
    roadsAt.get(road.from).delete(road)
    roadsAt.get(road.to).delete(road)
  }
  roads.forEach(attach)

  for (const [junction, touching] of roadsAt) {
    if (touching.size !== 2) continue
    const [roadA, roadB] = touching
    const joined =
      joinRoads(roadA, roadB, junction) ?? joinRoads(roadB, roadA, junction)
    if (!joined) continue
    detach(roadA)
    detach(roadB)
    attach(joined)
  }

  return [...new Set([...roadsAt.values()].flatMap((set) => [...set]))]
}

// Joins two roads into one that goes through `junction`, if that is possible.
function joinRoads(roadA, roadB, junction) {
  if (roadA.isOneWay !== roadB.isOneWay || roadA.name !== roadB.name) return null
  // Two-way roads may be turned around, so that A ends where B begins.
  const before = roadA.to === junction ? roadA : turnAround(roadA)
  const after = roadB.from === junction ? roadB : turnAround(roadB)
  if (!before || !after || before.from === after.to) return null
  return {
    ...before,
    to: after.to,
    points: [...before.points, ...after.points.slice(1)],
    time: before.time + after.time,
  }
}

function turnAround(road) {
  if (road.isOneWay) return null
  return {
    ...road,
    from: road.to,
    to: road.from,
    points: road.points.toReversed(),
  }
}

// Removes points that are less than 3 meters away from a straight line. Nobody
// can see them, and the file gets much smaller. (Douglas-Peucker algorithm)
function simplifyLine(points) {
  const first = points[0]
  const last = points.at(-1)
  let farthest = 0
  let farthestDistance = 3
  for (let index = 1; index < points.length - 1; index++) {
    const distance = distanceToLine(points[index], first, last)
    if (distance > farthestDistance) {
      farthest = index
      farthestDistance = distance
    }
  }
  if (farthest === 0) return [first, last]
  return [
    ...simplifyLine(points.slice(0, farthest + 1)).slice(0, -1),
    ...simplifyLine(points.slice(farthest)),
  ]
}

function distanceToLine(point, a, b) {
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  if (length === 0) return Math.hypot(point.x - a.x, point.y - a.y)
  const area = (b.x - a.x) * (a.y - point.y) - (a.x - point.x) * (b.y - a.y)
  return Math.abs(area) / length
}
