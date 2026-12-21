import { useState } from 'react'
import { isSamePlace } from '../board/board.js'
import { Cell } from './Cell.jsx'

export function Board({
  board,
  moment,
  showNumbers,
  pointedCell,
  onPaint,
  onMoveMarker,
}) {
  const { grid, start, finish } = board
  const rows = grid.length
  const columns = grid[0].length

  // What the mouse or finger is doing: null, 'paint', 'start' or 'finish'.
  const [dragMode, setDragMode] = useState(null)

  // Mouse events travel up from the cell to the board, so the board can listen
  // once instead of adding listeners to every single cell.
  function handlePointerDown(event) {
    const place = getPlace(event)
    if (!place) return

    // On touch screens the first cell "captures" the finger.
    // Let go of it, so the other cells receive events too.
    if (event.target.hasPointerCapture(event.pointerId)) {
      event.target.releasePointerCapture(event.pointerId)
    }

    if (isSamePlace(place, start)) setDragMode('start')
    else if (isSamePlace(place, finish)) setDragMode('finish')
    else {
      setDragMode('paint')
      onPaint(place)
    }
  }

  function handlePointerOver(event) {
    const place = getPlace(event)
    const isButtonDown = event.buttons > 0
    if (!place || !dragMode || !isButtonDown) return

    if (dragMode === 'paint') onPaint(place)
    else onMoveMarker(dragMode, place)
  }

  // A Map lets us look up a cell's score without searching the list each time.
  const toExploreScores = new Map(
    moment.toExplore.map(({ cell, score }) => [cell, score]),
  )

  function getStatus(cell) {
    const isSearching = moment.pathSoFar.length === 0
    if (isSearching && cell === moment.current) return 'current'
    if (moment.explored.has(cell)) return 'explored'
    if (toExploreScores.has(cell)) return 'to-explore'
    return ''
  }

  function getMarker(cell) {
    if (isSamePlace(cell, start)) return 'A'
    if (isSamePlace(cell, finish)) return 'B'
  }

  return (
    <div
      className="board"
      style={{ '--columns': columns, '--rows': rows }}
      role="img"
      aria-label={`Board with ${rows} rows and ${columns} columns. A is at ${describe(start)}. B is at ${describe(finish)}.`}
      onPointerDown={handlePointerDown}
      onPointerOver={handlePointerOver}
      onPointerUp={() => setDragMode(null)}
    >
      {grid.flat().map((cell) => (
        <Cell
          key={`${cell.row}-${cell.column}`}
          row={cell.row}
          column={cell.column}
          type={cell.type}
          status={getStatus(cell)}
          marker={getMarker(cell)}
          number={
            showNumbers
              ? (moment.explored.get(cell) ?? toExploreScores.get(cell))
              : undefined
          }
          isPointed={cell === pointedCell}
        />
      ))}

      <PathLine path={moment.pathSoFar} rows={rows} columns={columns} />
    </div>
  )
}

// The path is one line drawn on top of the board.
// In this drawing 1 unit = 1 cell, and + 0.5 moves us to the cell's center.
function PathLine({ path, rows, columns }) {
  const points = path.map(({ row, column }) => `${column + 0.5},${row + 0.5}`)
  return (
    <svg className="path-line" viewBox={`0 0 ${columns} ${rows}`}>
      <polyline points={points.join(' ')} />
    </svg>
  )
}

// Finds which cell an event happened on, using the data-row and data-column
// attributes from Cell.jsx. They are text, so we turn them into numbers.
function getPlace(event) {
  const element = event.target.closest('.cell')
  if (!element) return null
  return {
    row: Number(element.dataset.row),
    column: Number(element.dataset.column),
  }
}

function describe({ row, column }) {
  return `row ${row + 1}, column ${column + 1}`
}
