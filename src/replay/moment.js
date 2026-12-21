// Turns "result + step number" into what should be on screen at that moment.

import { getEntryCost } from '../algorithms/helpers.js'

// First we replay every explored cell, then we draw the path cell by cell.
export function countSteps({ steps, path }) {
  return steps.length + path.length
}

export function getMoment({ steps, path }, step) {
  const pathSoFar = path.slice(0, Math.max(0, step - steps.length))

  // Before the first step, the start is the only cell to explore.
  if (step === 0) {
    const { current, score } = steps[0]
    return {
      explored: new Map(),
      toExplore: [{ cell: current, score }],
      current: null,
      pathSoFar,
    }
  }

  const stepsSoFar = steps.slice(0, step)
  const lastStep = stepsSoFar.at(-1)

  // explored: cell -> the number to show in it.
  // BFS and DFS have no score, so we show the order of exploring instead.
  const explored = new Map()
  stepsSoFar.forEach(({ current, score }, index) => {
    explored.set(current, score ?? index + 1)
  })

  return {
    explored,
    toExplore: lastStep.toExplore,
    current: lastStep.current,
    pathSoFar,
  }
}

// The start is free. Every cell after it has to be paid for.
export function getPathCost(path) {
  return path.slice(1).reduce((sum, cell) => sum + getEntryCost(cell), 0)
}

// One or two sentences about what just happened.
export function explainMoment({ algorithm, result, step, finish }) {
  const { steps, path } = result

  if (step === 0) {
    return 'Press Play to watch, or Step to go one cell at a time. You can draw on the board at any moment.'
  }

  if (step > steps.length) {
    if (step < countSteps(result)) {
      return 'Follow the “came from” notes to draw the path between A and B.'
    }
    return `Path found: ${count(path.length - 1, 'step')}, cost ${getPathCost(path)}. Now drag A or B, or draw more walls, and watch the path change.`
  }

  const { current, score, toExplore } = steps[step - 1]
  const place = `row ${current.row + 1}, column ${current.column + 1}`

  if (step === steps.length) {
    if (path.length > 0) return `Reached B at ${place}. The search stops here.`
    return 'There are no cells left to explore and B was never reached, so there is no path. Erase a wall to open one.'
  }

  if (step === 1) {
    return `Start at A and add its ${count(toExplore.length, 'open neighbor')} to the list.`
  }

  const reason = algorithm.explainChoice({ score, cell: current, finish })
  const added = countNewCells(steps[step - 2].toExplore, toExplore)
  const whatChanged =
    added === 0
      ? 'It has no new neighbors to add.'
      : `Add ${count(added, 'new neighbor')} to the list.`
  return `Take ${place}, because ${reason}. ${whatChanged}`
}

function countNewCells(before, after) {
  const oldCells = new Set(before.map(({ cell }) => cell))
  return after.filter(({ cell }) => !oldCells.has(cell)).length
}

function count(amount, word) {
  return `${amount} ${word}${amount === 1 ? '' : 's'}`
}
