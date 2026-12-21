import {
  buildPath,
  createStep,
  estimateDistance,
  getEntryCost,
  getNeighbors,
  takeLowest,
} from './helpers.js'

// A* SEARCH (say "A star")
// Dijkstra + Greedy: add the cost so far AND the estimated distance to go.
// It finds the cheapest path like Dijkstra, but usually explores fewer cells.
export function aStar(grid, start, finish) {
  const toExplore = [start]
  const cameFrom = new Map([[start, null]])
  const costSoFar = new Map([[start, 0]])
  const steps = []

  const getScore = (cell) =>
    costSoFar.get(cell) + estimateDistance(cell, finish)

  while (toExplore.length > 0) {
    // THE KEY LINE: take the cell with the lowest (cost so far + estimate).
    const current = takeLowest(toExplore, getScore)

    if (current === finish) {
      steps.push(createStep(current, toExplore, getScore))
      break
    }

    for (const neighbor of getNeighbors(grid, current)) {
      const newCost = costSoFar.get(current) + getEntryCost(neighbor)
      const isNew = !costSoFar.has(neighbor)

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
