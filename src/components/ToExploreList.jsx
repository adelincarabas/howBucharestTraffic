const MAX_VISIBLE = 8

// Shows the cells still to explore, in the order they will be taken.
// Hovering over one points at it on the board.
export function ToExploreList({ algorithm, toExplore, onPointAtCell }) {
  const inOrder = sortByTurn(toExplore, algorithm.takes)
  const visible = inOrder.slice(0, MAX_VISIBLE)
  const hiddenCount = inOrder.length - visible.length

  return (
    <section className="to-explore-list">
      <h3>
        <span className="swatch to-explore" /> To explore
      </h3>
      <p>
        {toExplore.length} in {algorithm.listType}.
      </p>

      <ol>
        {visible.map(({ cell, score }, index) => (
          <li
            key={`${cell.row}-${cell.column}`}
            className={index === 0 ? 'next' : ''}
            onPointerEnter={() => onPointAtCell(cell)}
            onPointerLeave={() => onPointAtCell(null)}
          >
            {index === 0 && 'Next: '}
            row {cell.row + 1}, col {cell.column + 1}
            {score !== null && <b>{score}</b>}
          </li>
        ))}
        {hiddenCount > 0 && <li className="more">and {hiddenCount} more</li>}
      </ol>
    </section>
  )
}

// The list is stored in the order cells were added.
// This puts the cell that will be taken next at the front.
function sortByTurn(toExplore, takes) {
  if (takes === 'oldest') return toExplore

  const newestFirst = [...toExplore].reverse()
  if (takes === 'newest') return newestFirst

  // `sort` keeps ties in their current order, so on a tie the newest goes first.
  // That is the same rule as takeLowest() in helpers.js.
  return newestFirst.sort((a, b) => a.score - b.score)
}
