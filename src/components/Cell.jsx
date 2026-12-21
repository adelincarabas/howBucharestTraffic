import { memo } from 'react'

// One square of the board.
//
// `memo` tells React: skip this component if its props did not change.
// The large board has 945 cells and usually only a few change per step,
// so this keeps the animation smooth.
export const Cell = memo(function Cell({
  row,
  column,
  type, // 'empty' | 'wall' | 'mud'
  status, // 'explored' | 'to-explore' | 'current' | ''
  marker, // 'A' | 'B' | undefined
  number,
  isPointed,
}) {
  const classNames = ['cell', type, status, isPointed && 'pointed']

  return (
    <div
      className={classNames.filter(Boolean).join(' ')}
      data-row={row}
      data-column={column}
    >
      {marker ? (
        <span className="marker">{marker}</span>
      ) : (
        <span className="number">{number}</span>
      )}
    </div>
  )
})
