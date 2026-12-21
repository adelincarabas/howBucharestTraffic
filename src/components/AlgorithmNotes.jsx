import { Pseudocode } from './Pseudocode.jsx'
import { ToExploreList } from './ToExploreList.jsx'

// The right side of the page: how the selected algorithm works.
export function AlgorithmNotes({
  algorithm,
  moment,
  showNumbers,
  onPointAtCell,
}) {
  return (
    <aside className="notes">
      <h2>{algorithm.name}</h2>
      <p>{algorithm.idea}</p>

      <Pseudocode lines={algorithm.pseudocode} />
      <p className="hint">
        The highlighted line is what makes this algorithm special. Switch
        algorithms and watch it change.
      </p>

      <ToExploreList
        algorithm={algorithm}
        toExplore={moment.toExplore}
        onPointAtCell={onPointAtCell}
      />

      <dl className="facts">
        <dt>Finds the shortest path?</dt>
        <dd>{algorithm.shortestPath}</dd>
        <dt>Notices mud?</dt>
        <dd>{algorithm.noticesMud}</dd>
        {showNumbers && (
          <>
            <dt>Numbers on the board</dt>
            <dd>They show {algorithm.numberMeaning}</dd>
          </>
        )}
      </dl>
    </aside>
  )
}
