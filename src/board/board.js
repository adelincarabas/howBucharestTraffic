// The board is plain data, with no React in this file:
//
//   {
//     grid:   rows of cells, where a cell is { row, column, type }
//     start:  { row, column }
//     finish: { row, column }
//   }
//
// Every function returns a NEW board instead of changing the old one.
// React compares old and new to decide what to redraw, so this matters.

export const BOARD_SIZES = {
  small: { rows: 9, columns: 19 },
  large: { rows: 21, columns: 45 },
}

export function isSamePlace(a, b) {
  return a.row === b.row && a.column === b.column
}

export function createBoard(sizeName) {
  const { rows, columns } = BOARD_SIZES[sizeName]
  const middleRow = Math.floor(rows / 2)

  const grid = []
  for (let row = 0; row < rows; row++) {
    const cells = []
    for (let column = 0; column < columns; column++) {
      cells.push({ row, column, type: 'empty' })
    }
    grid.push(cells)
  }

  return {
    grid,
    start: { row: middleRow, column: 2 },
    finish: { row: middleRow, column: columns - 3 },
  }
}

// Returns a new board where `getType(cell)` decides the type of every cell.
// The start and finish always stay empty.
export function mapCells(board, getType) {
  const grid = board.grid.map((cells) =>
    cells.map((cell) => {
      const isMarker =
        isSamePlace(cell, board.start) || isSamePlace(cell, board.finish)
      const type = isMarker ? 'empty' : getType(cell)
      // Reuse the old cell when nothing changed.
      return type === cell.type ? cell : { ...cell, type }
    }),
  )
  return { ...board, grid }
}

export function paintCell(board, place, type) {
  return mapCells(board, (cell) =>
    isSamePlace(cell, place) ? type : cell.type,
  )
}

export function clearBoard(board) {
  return mapCells(board, () => 'empty')
}

// Moves the start or the finish. `marker` is 'start' or 'finish'.
export function moveMarker(board, marker, place) {
  const otherMarker = marker === 'start' ? 'finish' : 'start'
  if (isSamePlace(place, board[otherMarker])) return board

  const movedBoard = { ...board, [marker]: place }
  // Clear any wall or mud that was under the new position.
  return mapCells(movedBoard, (cell) => cell.type)
}
