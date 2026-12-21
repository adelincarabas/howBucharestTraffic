import { useMemo } from 'react'
import { getSearchStep } from '../../city/searchStep.js'
import { getVisibleArea } from '../../city/view.js'
import { useMap } from './mapContext.js'
import { StreetLine } from './StreetLine.jsx'

// The junction that is checked at this step, the fastest way to it, and why the
// algorithm took it.
export function CurrentJunction({ trip, result, step, explainStep }) {
  const { city, view } = useMap()
  const searchStep = useMemo(
    () => getSearchStep(city, trip, result, step),
    [city, trip, result, step],
  )
  const { junction, isFromFinish, roads, streetName } = searchStep

  // From 0 (left, top) to 1 (right, bottom).
  const area = getVisibleArea(city, view)
  const x = (city.junctions.x[junction] - area.x) / area.width
  const y = (city.junctions.y[junction] - area.y) / area.height

  const isBeginning = roads.length === 0
  const name = isBeginning
    ? `Start at ${isFromFinish ? 'B' : 'A'}`
    : (streetName ?? 'Street without a name')

  return (
    <>
      <StreetLine roads={roads} className="way-so-far" />
      <span
        className="current-junction"
        style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
      />
      {/* At the bottom of the map, unless the junction is there. */}
      <p className={`step-text ${y > 0.7 ? 'at-top' : ''}`}>
        <strong>{name}</strong>
        {!isBeginning && explainStep(searchStep, city, trip)}
      </p>
    </>
  )
}
