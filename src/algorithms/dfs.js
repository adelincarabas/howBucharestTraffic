import { buildPath, createStep, getNeighbors } from './helpers.js'

// DEPTH-FIRST SEARCH
// Always continue from the cell that was added LAST.
// The search runs down one route until it is stuck, then backs up.
export function dfs(grid, start, finish) {
  const toExplore = [start]
  const cameFrom = new Map([[start, null]])
  const explored = new Set()
  const steps = []

  while (toExplore.length > 0) {
    // THE KEY LINE: take from the END of the list. That makes it a "stack".
    const current = toExplore.pop()
    explored.add(current)

    if (current === finish) {
      steps.push(createStep(current, toExplore))
      break
    }

    for (const neighbor of getNeighbors(grid, current)) {
      if (explored.has(neighbor)) continue

      // The neighbor may already be waiting lower down in the stack.
      // Take it out, so that pushing it moves it to the top.
      const oldIndex = toExplore.indexOf(neighbor)
      if (oldIndex !== -1) toExplore.splice(oldIndex, 1)

      cameFrom.set(neighbor, current)
      toExplore.push(neighbor)
    }

    steps.push(createStep(current, toExplore))
  }

  return { steps, path: buildPath(cameFrom, finish) }
}
