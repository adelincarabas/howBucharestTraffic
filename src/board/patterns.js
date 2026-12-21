// Ready-made boards: the example you see first, random walls, mud and a maze.

import { clearBoard, isSamePlace, mapCells } from './board.js'

// Two obstacles on the way from A to B:
//   - a muddy river. The only dry crossing is the bottom row, a small detour.
//   - a wall shaped like a cup, which traps anyone who runs straight at B.
// Every algorithm behaves differently here, so it is a good first board.
export function addExample(board) {
  const rows = board.grid.length
  const columns = board.grid[0].length
  const middleRow = Math.floor(rows / 2)

  const riverLeft = Math.floor(columns * 0.25)
  const riverRight = riverLeft + Math.floor(columns / 8)

  // The cup reaches one row further down than up, so going over it is shorter.
  const cupTop = middleRow - Math.floor(rows / 3) + 1
  const cupBottom = middleRow + Math.floor(rows / 3)
  const cupRight = Math.floor(columns * 0.7)
  const cupLeft = cupRight - Math.floor(columns / 8)

  return mapCells(board, ({ row, column }) => {
    const isRiver =
      column >= riverLeft && column < riverRight && row < rows - 1
    if (isRiver) return 'mud'

    const isCupWall =
      column === cupRight && row >= cupTop && row <= cupBottom
    const isCupRim =
      (row === cupTop || row === cupBottom) &&
      column >= cupLeft &&
      column <= cupRight
    return isCupWall || isCupRim ? 'wall' : 'empty'
  })
}

export function addRandomWalls(board) {
  return mapCells(clearBoard(board), () =>
    Math.random() < 0.28 ? 'wall' : 'empty',
  )
}

// Keeps the walls that are already there and adds mud between them.
export function addRandomMud(board) {
  return mapCells(board, (cell) => {
    if (cell.type === 'wall') return 'wall'
    return Math.random() < 0.25 ? 'mud' : 'empty'
  })
}

// MAZE, made with "recursive division":
//   1. Split the area in two with a wall.
//   2. Leave one gap in that wall.
//   3. Do the same to both halves, until the halves are too thin to split.
//
// Walls only go on odd rows and columns and gaps only on even ones,
// so a new wall can never block an older gap.
export function addMaze(board) {
  const walls = new Set()
  const keyOf = (row, column) => `${row},${column}`

  function divide(top, left, bottom, right) {
    const height = bottom - top + 1
    const width = right - left + 1
    if (height < 3 || width < 3) return

    if (height >= width) {
      const wallRow = randomOdd(top, bottom)
      const gapColumn = randomEven(left, right)
      for (let column = left; column <= right; column++) {
        if (column !== gapColumn) walls.add(keyOf(wallRow, column))
      }
      divide(top, left, wallRow - 1, right)
      divide(wallRow + 1, left, bottom, right)
    } else {
      const wallColumn = randomOdd(left, right)
      const gapRow = randomEven(top, bottom)
      for (let row = top; row <= bottom; row++) {
        if (row !== gapRow) walls.add(keyOf(row, wallColumn))
      }
      divide(top, left, bottom, wallColumn - 1)
      divide(top, wallColumn + 1, bottom, right)
    }
  }

  divide(0, 0, board.grid.length - 1, board.grid[0].length - 1)

  return mapCells(board, (cell) => {
    if (!walls.has(keyOf(cell.row, cell.column))) return 'empty'
    if (isNextToMarker(board, cell)) return 'empty'
    // This maze has exactly one route from A to B. Removing a few walls
    // creates extra routes, so the algorithms can disagree about the best one.
    return Math.random() < 0.06 ? 'empty' : 'wall'
  })
}

// If you drag A or B to a spot between walls, it could end up locked in.
// Keeping the cell on its left open always connects it to the maze.
function isNextToMarker({ start, finish }, cell) {
  return [start, finish].some((marker) =>
    isSamePlace(cell, { row: marker.row, column: marker.column - 1 }),
  )
}

// `min` and `max` are always even here, because every area starts and ends
// on an even row and column.
function randomEven(min, max) {
  const choices = (max - min) / 2 + 1
  return min + 2 * Math.floor(Math.random() * choices)
}

function randomOdd(min, max) {
  return randomEven(min, max - 2) + 1
}
