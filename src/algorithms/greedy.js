import {
  buildPath,
  createStep,
  estimateDistance,
  getNeighbors,
  takeLowest,
} from './helpers.js'

// GREEDY BEST-FIRST SEARCH
// Always continue from the cell that LOOKS closest to the finish.
// Fast, but it never asks how much the route has cost, so it can be fooled.
export function greedy(grid, start, finish) {
  const toExplore = [start]
  const cameFrom = new Map([[start, null]])
  const steps = []

  const getScore = (cell) => estimateDistance(cell, finish)

  while (toExplore.length > 0) {
    // THE KEY LINE: take the cell with the lowest estimated distance to go.
    const current = takeLowest(toExplore, getScore)

    if (current === finish) {
      steps.push(createStep(current, toExplore, getScore))
      break
    }

    for (const neighbor of getNeighbors(grid, current)) {
      if (cameFrom.has(neighbor)) continue

      cameFrom.set(neighbor, current)
      toExplore.push(neighbor)
    }

    steps.push(createStep(current, toExplore, getScore))
  }

  return { steps, path: buildPath(cameFrom, finish) }
}
