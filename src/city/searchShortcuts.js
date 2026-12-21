import { openShortcut } from './city.js'
import { PriorityQueue } from './PriorityQueue.js'

// CONTRACTION HIERARCHIES: the search that answers almost instantly.
//
// addShortcuts.js did the slow work once, in advance. It sorted
// all junctions by importance and added shortcuts that jump over the
// unimportant ones.
//
// Thanks to that work, two small searches are enough:
//   - one forward from the start, only toward MORE important junctions
//   - one backward from the finish, also only toward MORE important ones
// They meet at the most important junction of the trip. It is how you would
// plan it yourself: small street -> main road -> small street.
export function searchShortcuts(city, start, finish) {
  const { from, to } = city.edges
  const fromStart = createSide(start, city.upLeaving, to)
  // Backward: use the edges that ARRIVE here, and go to where they come from.
  const fromFinish = createSide(finish, city.downArriving, from)

  // For the replay, about each explored junction:
  const explored = [] // the edge that led to it
  const exploredTimes = [] // the time from A, or to B
  const isFromFinish = [] // which side found it?
  let bestTime = Infinity
  let meetingPoint = null

  while (true) {
    // Continue on the side with the lowest time.
    const isStartSide =
      fromStart.toExplore.lowestPriority <= fromFinish.toExplore.lowestPriority
    const side = isStartSide ? fromStart : fromFinish
    const otherSide = isStartSide ? fromFinish : fromStart

    // Everything left is slower than the route we already have. Done!
    if (side.toExplore.lowestPriority >= bestTime) break

    const current = side.toExplore.takeLowest()
    if (side.isExplored.has(current)) continue
    side.isExplored.add(current)
    explored.push(side.cameBy.get(current))
    exploredTimes.push(side.timeSoFar.get(current))
    isFromFinish.push(!isStartSide)

    // Did the other side reach this junction too? Then we have a route.
    if (otherSide.timeSoFar.has(current)) {
      const total =
        side.timeSoFar.get(current) + otherSide.timeSoFar.get(current)
      if (total < bestTime) {
        bestTime = total
        meetingPoint = current
      }
    }

    for (const edge of side.edgesOf[current]) {
      const neighbor = side.otherEnd[edge]
      const newTime = side.timeSoFar.get(current) + city.edges.time[edge]
      const oldTime = side.timeSoFar.get(neighbor) ?? Infinity
      if (newTime < oldTime) {
        side.timeSoFar.set(neighbor, newTime)
        side.cameBy.set(neighbor, edge)
        side.toExplore.add(neighbor, newTime)
      }
    }
  }

  const route =
    meetingPoint === null
      ? []
      : [
          ...followBack(fromStart, from, meetingPoint).reverse(),
          ...followBack(fromFinish, to, meetingPoint),
        ].flatMap((edge) => openShortcut(city, edge))

  return { explored, exploredTimes, isFromFinish, time: bestTime, route }
}

function createSide(junction, edgesOf, otherEnd) {
  const toExplore = new PriorityQueue()
  toExplore.add(junction, 0)
  return {
    toExplore,
    edgesOf,
    otherEnd,
    timeSoFar: new Map([[junction, 0]]),
    cameBy: new Map([[junction, -1]]),
    isExplored: new Set(),
  }
}

// Walks from the meeting point back to where this side began.
function followBack(side, previousEnd, meetingPoint) {
  const edges = []
  let edge = side.cameBy.get(meetingPoint)
  while (edge !== -1) {
    edges.push(edge)
    edge = side.cameBy.get(previousEnd[edge])
  }
  return edges
}
