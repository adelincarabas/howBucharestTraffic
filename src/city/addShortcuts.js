// The slow work behind contraction hierarchies: about one second for a city.
// It runs once when the map file is made, and again when streets get slower or
// are closed.
//
// The idea, for one junction B with roads A -> B -> C:
//   1. Remove B from the map.
//   2. Was going through B the fastest way from A to C?
//      Yes: add a shortcut A -> C, so no trip gets longer.
//      No:  nothing to do, there is another way that is just as good.
// Repeat until no junctions are left. A junction that is removed late is an
// important one, because many trips still need it.

import { createRoadEdges } from './city.js'
import { PriorityQueue } from './PriorityQueue.js'

// How long to look for another way before giving up. Giving up early is safe:
// it can only add a shortcut that was not needed.
const MAX_EXPLORED = 80

//
// Finding a good order takes most of the time. If you already know one, pass it
// as `knownImportance`. The shortcuts are still correct when the times changed,
// and it is several times faster.
export function addShortcuts(roads, times, junctionCount, knownImportance) {
  const edges = createRoadEdges(roads, times)
  const roadEdgeCount = edges.from.length

  // The map that is left. Edges disappear from here as junctions are removed.
  const leaving = Array.from({ length: junctionCount }, () => new Set())
  const arriving = Array.from({ length: junctionCount }, () => new Set())
  for (let edge = 0; edge < roadEdgeCount; edge++) {
    leaving[edges.from[edge]].add(edge)
    arriving[edges.to[edge]].add(edge)
  }

  const removedNeighbors = new Int32Array(junctionCount)
  const importance = new Array(junctionCount) // removed later = more important
  let removedCount = 0

  function removeJunction(junction) {
    for (const { first, second } of findNeededShortcuts(junction)) {
      const shortcut = edges.from.length
      edges.from.push(edges.from[first])
      edges.to.push(edges.to[second])
      edges.time.push(edges.time[first] + edges.time[second])
      edges.first[shortcut] = first
      edges.second[shortcut] = second
      leaving[edges.from[first]].add(shortcut)
      arriving[edges.to[second]].add(shortcut)
    }

    const neighbors = new Set()
    for (const edge of arriving[junction]) {
      leaving[edges.from[edge]].delete(edge)
      neighbors.add(edges.from[edge])
    }
    for (const edge of leaving[junction]) {
      arriving[edges.to[edge]].delete(edge)
      neighbors.add(edges.to[edge])
    }
    for (const neighbor of neighbors) removedNeighbors[neighbor]++
    importance[junction] = removedCount
    removedCount++
  }

  // Which pairs A -> junction -> C have no other way that is as fast?
  function findNeededShortcuts(junction) {
    const waysIn = keepFastest(arriving[junction], edges.from, edges.time)
    const waysOut = keepFastest(leaving[junction], edges.to, edges.time)
    const slowestWayOut = Math.max(
      0,
      ...[...waysOut.values()].map((edge) => edges.time[edge]),
    )

    const needed = []
    for (const [start, first] of waysIn) {
      const timeLimit = edges.time[first] + slowestWayOut
      const otherWays = findTimesWithout(junction, start, timeLimit)
      for (const [finish, second] of waysOut) {
        if (finish === start) continue
        const timeThrough = edges.time[first] + edges.time[second]
        const otherTime = otherWays.get(finish) ?? Infinity
        if (otherTime > timeThrough) needed.push({ first, second })
      }
    }
    return needed
  }

  // A small Dijkstra from `start` that is not allowed to use `junction`.
  function findTimesWithout(junction, start, timeLimit) {
    const times = new Map([[start, 0]])
    const toExplore = new PriorityQueue()
    toExplore.add(start, 0)

    let exploredCount = 0
    while (toExplore.size > 0 && exploredCount < MAX_EXPLORED) {
      const time = toExplore.lowestPriority
      if (time > timeLimit) break
      const current = toExplore.takeLowest()
      if (time > times.get(current)) continue // an old, slower entry
      exploredCount++

      for (const edge of leaving[current]) {
        const neighbor = edges.to[edge]
        if (neighbor === junction) continue
        const newTime = time + edges.time[edge]
        if (newTime < (times.get(neighbor) ?? Infinity)) {
          times.set(neighbor, newTime)
          toExplore.add(neighbor, newTime)
        }
      }
    }
    return times
  }

  // Low = remove early. Good candidates need few new shortcuts and make many
  // edges disappear. Counting removed neighbors spreads the work over the map.
  function getRemovalCost(junction) {
    const shortcutsAdded = findNeededShortcuts(junction).length
    const edgesGone = arriving[junction].size + leaving[junction].size
    return shortcutsAdded - edgesGone + removedNeighbors[junction]
  }

  if (knownImportance) {
    const order = new Array(junctionCount)
    knownImportance.forEach((rank, junction) => {
      order[rank] = junction
    })
    order.forEach(removeJunction)
    return getResult()
  }

  const queue = new PriorityQueue()
  for (let junction = 0; junction < junctionCount; junction++) {
    queue.add(junction, getRemovalCost(junction))
  }

  while (queue.size > 0) {
    const junction = queue.takeLowest()
    // Removing other junctions may have changed the cost of this one.
    // If it is no longer the lowest, put it back and try the next one.
    const cost = getRemovalCost(junction)
    if (cost > queue.lowestPriority) {
      queue.add(junction, cost)
      continue
    }
    removeJunction(junction)
  }

  return getResult()

  function getResult() {
    return {
      importance,
      shortcuts: {
        first: edges.first.slice(roadEdgeCount),
        second: edges.second.slice(roadEdgeCount),
      },
    }
  }
}

// Two edges can go to the same junction. Only the fastest one matters.
function keepFastest(edgeSet, otherEnd, time) {
  const fastest = new Map() // junction at the other end -> edge
  for (const edge of edgeSet) {
    const other = otherEnd[edge]
    const best = fastest.get(other)
    if (best === undefined || time[edge] < time[best]) fastest.set(other, edge)
  }
  return fastest
}
