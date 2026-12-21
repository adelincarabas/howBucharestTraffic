import { useMemo } from 'react'
import { getEmptyTimes } from '../../city/city.js'
import { DAY, formatHour } from '../../city/day.js'
import {
  formatNumber,
  formatSeconds,
  formatTravelTime,
} from '../../city/format.js'
import {
  compareTravelTimes,
  getHoursLostPerRoad,
  getTopStreets,
  summarizeTravelTimes,
  sumPerRoad,
} from '../../city/traffic.js'
import { NextView } from './ViewLinks.jsx'

// The right side of the traffic view.
export function TrafficNotes(props) {
  const { hour, normal, closedStreets, isUpdating, openStreet } = props.day

  return (
    <aside className="notes">
      <h2 className="clock">
        <span>{formatHour(hour)}</span> {describeHour(DAY[hour])}
      </h2>
      {closedStreets.length > 0 && (
        <section className="closed-streets">
          <h3>Closed</h3>
          <ul>
            {closedStreets.map((street) => (
              <li key={street.roads[0]}>
                {street.name}
                <button onClick={() => openStreet(street)}>Open again</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div aria-live="polite">
        {isUpdating || !normal ? (
          <p>
            {closedStreets.length > 0
              ? 'Everyone is looking for another way…'
              : 'Everyone is choosing a route…'}
          </p>
        ) : closedStreets.length > 0 ? (
          <DetourNotes {...props} />
        ) : (
          <NormalNotes {...props} />
        )}
      </div>
      <NextView
        question="Every car planned its own route. How?"
        view="one-algorithm"
      >
        Watch one search
      </NextView>
    </aside>
  )
}

function describeHour({ trips, toWork, toHome }) {
  if (trips <= 0.1) return 'Almost nobody is driving'
  if (toWork >= 0.5) return 'Most people drive to work'
  if (toHome >= 0.5) return 'Most people drive home'
  return 'People drive in all directions'
}

function NormalNotes({ day, canClose, onPointAtRoad, onCloseRoad }) {
  const { city, normal } = day
  const { average, slowdown } = summarizeTravelTimes(normal)
  const tripCount = normal.travelTimes.length
  const hasJams = slowdown >= 1.05

  const streets = useMemo(() => {
    if (!hasJams) return getTopStreets(city, sumPerRoad(city, normal.tripsPerEdge), 7)
    const hoursLost = getHoursLostPerRoad(
      city,
      getEmptyTimes(city.roads),
      normal.tripsPerEdge,
    )
    return getTopStreets(city, hoursLost, 7, (a, b) => a + b)
  }, [city, normal, hasJams])

  return (
    <>
      <p className="big-number">
        <strong>{Math.round(average / 600)} min</strong> for an average trip
      </p>
      <p>
        {hasJams
          ? `On empty streets it would take ${Math.round(average / slowdown / 600)} min. `
          : 'As fast as on empty streets. '}
        {formatNumber(tripCount)} trips start at this hour.
      </p>
      <h3>{hasJams ? 'Where people lose the most time' : 'Busiest streets'}</h3>
      <p>What happens if you close one? You can also click on the map.</p>
      <StreetBars
        streets={streets}
        formatValue={(value) =>
          hasJams ? `${formatNumber(value)} hours` : `${formatNumber(value)} trips`
        }
        isDisabled={!canClose}
        onPointAtRoad={onPointAtRoad}
        onCloseRoad={onCloseRoad}
      />
      <p className="hint">
        Everyone changed their route a few times to avoid the jams. That is{' '}
        {formatNumber(normal.routeCount)} routes in{' '}
        {formatSeconds(normal.seconds)}, and Dijkstra would need about{' '}
        {formatSeconds(normal.dijkstraSeconds)}.
        {normal.dijkstraSeconds < normal.seconds &&
          ' With so few trips, making the shortcuts takes longer than it saves.'}
      </p>
    </>
  )
}

function DetourNotes({ day, change, canClose, onPointAtRoad, onCloseRoad }) {
  const { city, normal, detour } = day
  const { slowerCount, averageDelay, cutOffCount } = compareTravelTimes(
    normal.travelTimes,
    detour.travelTimes,
  )
  const streets = useMemo(() => getTopStreets(city, change, 7), [city, change])

  return (
    <>
      <p className="big-number">
        <strong>{formatNumber(slowerCount)}</strong> of{' '}
        {formatNumber(detour.travelTimes.length)} trips take longer
      </p>
      <p>
        {slowerCount > 0 && (
          <>Those take {formatTravelTime(averageDelay)} longer on average. </>
        )}
        {cutOffCount > 0 && (
          <>
            {formatNumber(cutOffCount)} trips are not possible anymore, because
            they start or end where every way out is closed.
          </>
        )}
      </p>
      <h3>Where the cars go now</h3>
      <StreetBars
        streets={streets}
        formatValue={(value) => `+${formatNumber(value)} trips`}
        isDisabled={!canClose}
        onPointAtRoad={onPointAtRoad}
        onCloseRoad={onCloseRoad}
      />
      <p className="hint">
        This is the first day: everyone knows the normal jams, but not the new
        ones. Making new shortcuts and planning{' '}
        {formatNumber(detour.routeCount)} routes took{' '}
        {formatSeconds(detour.seconds)}.
      </p>
    </>
  )
}

// A bar chart where every row is a button that closes the street.
function StreetBars({
  streets,
  formatValue,
  isDisabled,
  onPointAtRoad,
  onCloseRoad,
}) {
  const highest = streets[0]?.value ?? 1

  return (
    <ol className="street-bars">
      {streets.map(({ name, road, value }) => (
        <li key={name}>
          <button
            disabled={isDisabled}
            onPointerEnter={() => onPointAtRoad(road)}
            onPointerLeave={() => onPointAtRoad(null)}
            onFocus={() => onPointAtRoad(road)}
            onBlur={() => onPointAtRoad(null)}
            onClick={() => onCloseRoad(road)}
          >
            <span className="street-name">{name}</span>
            <span>{formatValue(value)}</span>
            <span className="close-label">Close</span>
            <span
              className="street-bar"
              style={{ width: `${(value / highest) * 100}%` }}
            />
          </button>
        </li>
      ))}
    </ol>
  )
}
