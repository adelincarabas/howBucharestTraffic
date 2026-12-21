// Small tools shared by all five algorithms.
// Read this file first: every function here is short and does one job.

// How much it costs to step INTO a cell.
const ENTRY_COST = { empty: 1, mud: 5 }

export function getEntryCost(cell) {
  return ENTRY_COST[cell.type]
}

// The cells directly above, right, below and left of `cell`.
// Walls and positions outside the board are left out.
export function getNeighbors(grid, cell) {
  const { row, column } = cell
  const candidates = [
    grid[row - 1]?.[column], // `?.` gives undefined when the row does not exist
    grid[row]?.[column + 1],
    grid[row + 1]?.[column],
    grid[row]?.[column - 1],
  ]
  return candidates.filter((neighbor) => neighbor && neighbor.type !== 'wall')
}

// A guess of how many steps separate two cells: rows apart + columns apart.
// This is called the "Manhattan distance", like walking city blocks.
// It ignores walls and mud, so it can be too low but never too high.
export function estimateDistance(cellA, cellB) {
  return (
    Math.abs(cellA.row - cellB.row) + Math.abs(cellA.column - cellB.column)
  )
}

// Removes the cell with the lowest score from `list` and returns it.
//
// Real-world code uses a "priority queue" (a heap) because it finds the lowest
// score faster. A plain loop gives the same answer and is easier to read.
export function takeLowest(list, getScore) {
  let bestIndex = 0
  for (let index = 1; index < list.length; index++) {
    // `<=` instead of `<` means: on a tie, prefer the cell added most recently.
    if (getScore(list[index]) <= getScore(list[bestIndex])) {
      bestIndex = index
    }
  }
  const [bestCell] = list.splice(bestIndex, 1)
  return bestCell
}

// `cameFrom` remembers, for each cell, which cell we reached it from.
// Starting at the finish and following those notes backwards gives the path.
export function buildPath(cameFrom, finish) {
  if (!cameFrom.has(finish)) return [] // we never got there

  const path = []
  let cell = finish
  while (cell !== null) {
    path.unshift(cell) // add to the front, so the path runs start -> finish
    cell = cameFrom.get(cell)
  }
  return path
}

// A photo of one moment in the search, so the screen can replay it later.
// The algorithms do not need this. It exists only for the visualization.
export function createStep(current, toExplore, getScore = () => null) {
  return {
    current,
    score: getScore(current),
    toExplore: toExplore.map((cell) => ({ cell, score: getScore(cell) })),
  }
}
