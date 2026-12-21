import { ROUNDS } from '../../city/congestion.js'
import { createTrips, formatHour } from '../../city/day.js'
import { formatNumber } from '../../city/format.js'

// On top of the map, while the selected hour is still being calculated. It shows
// which step the worker is at. See planHour in congestion.js for these steps.
//
// aria-hidden: the notes next to the map already tell screen readers about it.
export function WaitingBubble({ day }) {
  const { city, hour, hours, rounds, closedStreets } = day
  if (hours[hour]) return null

  // How many steps are done? undefined = no worker has started on this hour.
  const doneCount = rounds[hour]
  const steps = [...Array(ROUNDS + 1).keys()]
  const tripCount = createTrips(city, hour).length

  return (
    <div className="waiting-bubble" aria-hidden="true">
      <strong>Calculating {formatHour(hour)}</strong>
      <span className="waiting-steps">
        {steps.map((step) => (
          <span key={step} className={getStepName(step, doneCount)} />
        ))}
      </span>
      <span>
        {describeStep(doneCount, tripCount, closedStreets.length > 0)}
      </span>
    </div>
  )
}

function getStepName(step, doneCount) {
  if (doneCount === undefined || step > doneCount) return ''
  return step === doneCount ? 'busy' : 'done'
}

function describeStep(doneCount, tripCount, hasClosedStreets) {
  if (doneCount === undefined) return 'Next in line, almost there.'
  if (doneCount === ROUNDS) return 'Measuring how long every trip takes.'
  if (hasClosedStreets) return 'People look for a way around the closed street.'
  if (doneCount === 0) {
    return `${formatNumber(tripCount)} drivers pick their fastest route.`
  }
  return 'Now there are jams, so everyone chooses again.'
}
