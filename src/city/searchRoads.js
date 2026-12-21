import { PriorityQueue } from './PriorityQueue.js'

// DIJKSTRA and A* for a real city.
//
// It is the same loop as on the "Learn" page. The differences:
//   - cells became junctions, and mud became travel time
//   - toExplore is a real priority queue
//
// Both algorithms fit in one function, because Dijkstra is simply A* with an
// estimate that is always 0.

export function dijkstra(city, start, finish) {
  return searchRoads(city, start, finish, () => 0)
}

export function aStar(city, start, finish) {
  return searchRoads(city, start, finish, (junction) =>
    estimateTime(city, junction, finish),
  )
}

// Pretend there is a straight road to the finish at the highest speed in the
// city. The real trip can never be faster, so the estimate is never too high.
export function estimateTime(city, junction, finish) {
  const { x, y } = city.junctions
  return (
    Math.hypot(x[junction] - x[finish], y[junction] - y[finish]) / city.topSpeed
  )
}

function searchRoads(city, start, finish, estimate) {
  const { to, time } = city.edges

  const timeSoFar = new Float64Array(city.junctionCount).fill(Infinity)
  const cameBy = new Int32Array(city.junctionCount).fill(-1) // junction -> edge
  const isExplored = new Uint8Array(city.junctionCount)
  // For the replay: the edge that led to each junction, and the time from A.
  const explored = []
  const exploredTimes = []

  const toExplore = new PriorityQueue()
  toExplore.add(start, estimate(start))
  timeSoFar[start] = 0

  while (toExplore.size > 0) {
    const current = toExplore.takeLowest()

    // Finding a faster way adds a junction again instead of updating it,
    // so the same junction can come out twice. Skip it the second time.
    if (isExplored[current]) continue
    isExplored[current] = 1
    explored.push(cameBy[current])
    exploredTimes.push(timeSoFar[current])

    if (current === finish) break

    for (const edge of city.roadsLeaving[current]) {
      const neighbor = to[edge]
      const newTime = timeSoFar[current] + time[edge]
      if (newTime < timeSoFar[neighbor]) {
        timeSoFar[neighbor] = newTime
        cameBy[neighbor] = edge
        toExplore.add(neighbor, newTime + estimate(neighbor))
      }
    }
  }

  return {
    explored,
    exploredTimes,
    time: timeSoFar[finish],
    route: followBack(city, cameBy, finish),
  }
}

// Same idea as buildPath() on the "Learn" page, but it returns edges.
function followBack({ edges }, cameBy, finish) {
  const route = []
  let edge = cameBy[finish]
  while (edge !== -1) {
    route.push(edge)
    edge = cameBy[edges.from[edge]]
  }
  return route.reverse()
}
