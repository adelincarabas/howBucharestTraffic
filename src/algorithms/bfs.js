import { buildPath, createStep, getNeighbors } from './helpers.js'

// BREADTH-FIRST SEARCH
// Always continue from the cell that has waited the LONGEST.
// The search spreads evenly in all directions, like a ripple in water.
export function bfs(grid, start, finish) {
  const toExplore = [start] // cells we know about but have not explored yet
  const cameFrom = new Map([[start, null]]) // cell -> the cell we reached it from
  const steps = [] // photos for the visualization

  while (toExplore.length > 0) {
    // THE KEY LINE: take from the FRONT of the list. That makes it a "queue".
    const current = toExplore.shift()

    if (current === finish) {
      steps.push(createStep(current, toExplore))
      break
    }

    for (const neighbor of getNeighbors(grid, current)) {
      if (cameFrom.has(neighbor)) continue // already seen, skip it

      cameFrom.set(neighbor, current)
      toExplore.push(neighbor)
    }

    steps.push(createStep(current, toExplore))
  }

  return { steps, path: buildPath(cameFrom, finish) }
}
