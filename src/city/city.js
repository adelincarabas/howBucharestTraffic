// Turns the city file into something the searches can use.
//
// Words used in this folder:
//   junction  a place where roads meet, or a dead end. It is just a number.
//   edge      one way to go from a junction directly to another one.
//             A two-way road becomes two edges.
//   shortcut  an extra edge that replaces two others: A -> B -> C becomes A -> C.
//             Only the shortcut search uses these.
//   importance  every junction has a rank. Shortcuts need it, see
//             addShortcuts.js.
//
// All times are in tenths of a second, so they stay whole numbers.

// `prepared` holds what changes when there are traffic jams or closed streets:
// the time of every road edge, and the shortcuts that fit to those times.
// Without it you get the city with empty streets.
export function createCity(file, prepared = file) {
  const { times = getEmptyTimes(file.roads), importance, shortcuts } = prepared
  const junctionCount = file.junctions.x.length
  const edges = createRoadEdges(file.roads, times)
  const roadEdgeCount = edges.from.length
  addShortcuts(edges, shortcuts)

  const { from, to } = edges
  const roadEdges = []
  const upEdges = [] // edges that lead to a more important junction
  const downEdges = [] // edges that lead to a less important one
  for (let edge = 0; edge < from.length; edge++) {
    if (edge < roadEdgeCount) roadEdges.push(edge)
    if (importance[to[edge]] > importance[from[edge]]) upEdges.push(edge)
    else downEdges.push(edge)
  }

  return {
    ...file,
    times,
    importance,
    shortcuts,
    junctionCount,
    roadEdgeCount,
    edges,
    // Three address books: "which edges belong to this junction?"
    roadsLeaving: groupByJunction(roadEdges, from, junctionCount),
    upLeaving: groupByJunction(upEdges, from, junctionCount),
    downArriving: groupByJunction(downEdges, to, junctionCount),
  }
}

// Adds the full line of every road, to draw it: [x, y, x, y, ...]
export function addLines(file) {
  const { x, y } = file.junctions
  const { from, to, bends } = file.roads
  const lines = bends.map((points, road) => [
    x[from[road]],
    y[from[road]],
    ...points,
    x[to[road]],
    y[to[road]],
  ])
  return { ...file, lines }
}

// The time of every road edge on empty streets.
export function getEmptyTimes({ time, isOneWay }) {
  return [...time, ...time.filter((_, road) => !isOneWay[road])]
}

// First every road in its normal direction, then every two-way road backwards.
export function createRoadEdges(roads, times) {
  const edges = {
    from: [],
    to: [],
    time: Array.from(times),
    road: [],
    first: [],
    second: [],
  }
  const roadCount = roads.from.length

  for (let road = 0; road < roadCount; road++) {
    edges.from.push(roads.from[road])
    edges.to.push(roads.to[road])
    edges.road.push(road)
  }
  for (let road = 0; road < roadCount; road++) {
    if (roads.isOneWay[road]) continue
    edges.from.push(roads.to[road])
    edges.to.push(roads.from[road])
    edges.road.push(road)
  }
  return edges
}

// A shortcut is saved as the two edges it replaces. Everything else about it
// (where it starts and ends, how long it takes) follows from those two.
function addShortcuts(edges, shortcuts) {
  const roadEdgeCount = edges.from.length
  shortcuts.first.forEach((first, index) => {
    const second = shortcuts.second[index]
    const edge = roadEdgeCount + index
    edges.from.push(edges.from[first])
    edges.to.push(edges.to[second])
    edges.time.push(edges.time[first] + edges.time[second])
    edges.first[edge] = first
    edges.second[edge] = second
  })
}

// Returns an array where groups[junction] is the list of its edges.
function groupByJunction(edgeList, junctionOfEdge, junctionCount) {
  const groups = Array.from({ length: junctionCount }, () => [])
  for (const edge of edgeList) groups[junctionOfEdge[edge]].push(edge)
  return groups
}

// Replaces a shortcut by the real roads behind it. A shortcut can be made of
// other shortcuts, so this keeps opening them until only roads are left.
export function openShortcut(city, edge) {
  if (edge < city.roadEdgeCount) return [edge]
  return [
    ...openShortcut(city, city.edges.first[edge]),
    ...openShortcut(city, city.edges.second[edge]),
  ]
}

export function findNearestJunction({ junctions }, x, y) {
  let nearest = 0
  let shortestDistance = Infinity
  for (let junction = 0; junction < junctions.x.length; junction++) {
    const distance = Math.hypot(
      junctions.x[junction] - x,
      junctions.y[junction] - y,
    )
    if (distance < shortestDistance) {
      shortestDistance = distance
      nearest = junction
    }
  }
  return nearest
}
