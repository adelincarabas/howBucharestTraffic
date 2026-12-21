import {
  buildPath,
  createStep,
  getEntryCost,
  getNeighbors,
  takeLowest,
} from './helpers.js'

// DIJKSTRA'S ALGORITHM
// Always continue from the cell that is CHEAPEST to reach from the start.
// It is BFS that understands costs, so it will walk around mud when that pays off.
export function dijkstra(grid, start, finish) {
  const toExplore = [start]
  const cameFrom = new Map([[start, null]])
  const costSoFar = new Map([[start, 0]]) // cell -> cheapest known cost from start
  const steps = []

  const getScore = (cell) => costSoFar.get(cell)

  while (toExplore.length > 0) {
    // THE KEY LINE: take the cell with the lowest cost so far.
    const current = takeLowest(toExplore, getScore)

    if (current === finish) {
      steps.push(createStep(current, toExplore, getScore))
      break
    }

    for (const neighbor of getNeighbors(grid, current)) {
      const newCost = costSoFar.get(current) + getEntryCost(neighbor)
      const isNew = !costSoFar.has(neighbor)

      // Even if we have seen this neighbor before, we may have just found
      // a cheaper way to reach it. In that case, update our notes.
      if (isNew || newCost < costSoFar.get(neighbor)) {
        costSoFar.set(neighbor, newCost)
        cameFrom.set(neighbor, current)
        if (isNew) toExplore.push(neighbor)
      }
    }

    steps.push(createStep(current, toExplore, getScore))
  }

  return { steps, path: buildPath(cameFrom, finish) }
}
