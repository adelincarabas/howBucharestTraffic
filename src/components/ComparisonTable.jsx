import { ALGORITHMS } from '../algorithms/index.js'
import { getPathCost } from '../replay/moment.js'

// Runs every algorithm on the same board, so you can compare them.
export function ComparisonTable({ results, selectedId, cellCount }) {
  const costs = ALGORITHMS.map(({ id }) => getPathCost(results[id].path))
  const lowestCost = Math.min(...costs)

  return (
    <section className="comparison">
      <h2>All five on this board</h2>
      <p>
        Fewer cells explored means less work. A lower cost means a better path.
        The best algorithms do well on both.
      </p>

      <table>
        <thead>
          <tr>
            <th scope="col">Algorithm</th>
            <th scope="col">Cells explored</th>
            <th scope="col">Path steps</th>
            <th scope="col">Path cost</th>
          </tr>
        </thead>
        <tbody>
          {ALGORITHMS.map(({ id, shortName }, index) => {
            const { steps, path } = results[id]
            const hasPath = path.length > 0
            const barWidth = `${(steps.length / cellCount) * 100}%`

            return (
              <tr key={id} className={id === selectedId ? 'selected' : ''}>
                <th scope="row">{shortName}</th>
                <td className="explored-count">
                  {steps.length}
                  <span className="bar">
                    <span style={{ width: barWidth }} />
                  </span>
                </td>
                <td>{hasPath ? path.length - 1 : 'No path'}</td>
                <td>
                  {hasPath ? costs[index] : 'No path'}
                  {hasPath && costs[index] === lowestCost && (
                    <span className="best">cheapest</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
