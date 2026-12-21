import { useMemo, useState } from 'react'
import { getEmptyTimes } from '../../city/city.js'
import { DAY } from '../../city/day.js'
import { LARGE_MAP } from '../../city/drawing.js'
import { formatNumber } from '../../city/format.js'
import { findNearestRoad, findStreet } from '../../city/streets.js'
import {
  getSlowdownPerRoad,
  summarizeTravelTimes,
  sumPerRoad,
} from '../../city/traffic.js'
import { getVisibleArea } from '../../city/view.js'
import { prefersLessMotion } from '../../replay/prefersLessMotion.js'
import { CityMap } from './CityMap.jsx'
import { HourPicker } from './HourPicker.jsx'
import { StreetLine } from './StreetLine.jsx'
import { Cars, TrafficLines } from './TrafficDrawing.jsx'
import { TrafficNotes } from './TrafficNotes.jsx'
import { WaitingBubble } from './WaitingBubble.jsx'

const NO_ROADS = []

// The whole city at once. Click a street to close it.
export function TrafficView({ day, mapView, onMapViewChange }) {
  const { city, hour, normal, detour, isUpdating, closedRoads } = day
  const [pointedRoad, setPointedRoad] = useState(null)
  const [isMoving, setIsMoving] = useState(!prefersLessMotion())

  const pointedStreet = useMemo(
    () => (pointedRoad === null ? null : findStreet(city, pointedRoad)),
    [city, pointedRoad],
  )
  const roads = useMemo(
    () => getTrafficPerRoad(city, normal, detour),
    [city, normal, detour],
  )

  // We need a normal day first. Otherwise there is nothing to compare with.
  const canClose = Boolean(normal) && !isUpdating

  function findRoadAt({ x, y }) {
    const maxDistance = getVisibleArea(city, mapView).width / 90
    return findNearestRoad(city, x, y, maxDistance)
  }

  function closeStreet(road) {
    if (!canClose || road === null || closedRoads.includes(road)) return
    day.closeStreet(findStreet(city, road))
    setPointedRoad(null)
  }

  return (
    <div className="lab">
      <div>
        <CityMap
          city={city}
          width={LARGE_MAP}
          label={`Map of ${city.name} with the traffic at ${hour}:00`}
          view={mapView}
          onViewChange={onMapViewChange}
          onPoint={(point) => setPointedRoad(point && findRoadAt(point))}
          onPick={(point) => closeStreet(findRoadAt(point))}
        >
          <TrafficLines
            trips={roads?.trips}
            slowdowns={roads?.slowdowns}
            change={roads?.change}
          />
          <Cars
            hour={hour}
            closedRoads={detour ? closedRoads : NO_ROADS}
            isMoving={isMoving}
          />
          <StreetLine roads={closedRoads} className="closed" />
          {pointedStreet && (
            <StreetLine roads={pointedStreet.roads} className="pointed-street" />
          )}
          <WaitingBubble day={day} />
        </CityMap>

        <div className="map-caption">
          <p>
            <PointedStreet
              street={pointedStreet}
              isClosed={closedRoads.includes(pointedRoad)}
              trips={roads?.trips[pointedRoad]}
              slowdown={roads?.slowdowns[pointedRoad]}
            />
          </p>
          <Legend hasClosedStreets={Boolean(detour)} />
          <button onClick={() => setIsMoving(!isMoving)}>
            {isMoving ? 'Pause cars' : 'Move cars'}
          </button>
        </div>

        <DayBars day={day} />
      </div>

      <TrafficNotes
        day={day}
        change={roads?.change}
        canClose={canClose}
        onPointAtRoad={setPointedRoad}
        onCloseRoad={closeStreet}
      />
    </div>
  )
}

// Everything the map shows, with one number for every road.
function getTrafficPerRoad(city, normal, detour) {
  if (!normal) return null
  const trips = sumPerRoad(city, (detour ?? normal).tripsPerEdge)
  const slowdowns = getSlowdownPerRoad(city, getEmptyTimes(city.roads))
  if (!detour) return { trips, slowdowns, change: null }

  // How many more (or fewer) trips than on a day without closed streets?
  const before = sumPerRoad(city, normal.tripsPerEdge)
  const change = trips.map((count, road) => count - before[road])
  return { trips, slowdowns, change }
}

function PointedStreet({ street, isClosed, trips, slowdown }) {
  if (!street) return 'Click a street to close it. Scroll or pinch to zoom.'
  if (isClosed) return `${street.name} is closed.`
  return (
    <>
      <strong>{street.name}</strong>: {formatNumber(trips ?? 0)} trips
      {slowdown >= 1.1 && `, ${slowdown.toFixed(1)} times slower than empty`}
    </>
  )
}

function Legend({ hasClosedStreets }) {
  const items = hasClosedStreets
    ? [
        ['busier', 'Busier'],
        ['quieter', 'Quieter'],
        ['closed', 'Closed'],
      ]
    : [
        ['flows', 'Flows'],
        ['slow', 'Slow'],
        ['jam', 'Jam'],
      ]
  return (
    <ul className="legend">
      {items.map(([className, name]) => (
        <li key={name}>
          <span className={`line-swatch ${className}`} /> {name}
        </li>
      ))}
    </ul>
  )
}

// The height shows how many people drive, the color how slow the streets are.
function DayBars({ day }) {
  const bars = useMemo(
    () =>
      day.hours.map((result, hour) => ({
        value: DAY[hour].trips,
        className: result ? getJamName(result) : 'not-ready',
      })),
    [day.hours],
  )
  const readyCount = day.hours.filter(Boolean).length

  return (
    <HourPicker day={day} bars={bars} label="Hour of the day" isMain>
      {readyCount < 24
        ? `Simulating the whole day: ${readyCount} of 24 hours ready.`
        : 'Drag over the bars. Higher means more cars, the color shows the jams.'}
    </HourPicker>
  )
}

function getJamName(result) {
  const { slowdown } = summarizeTravelTimes(result)
  if (slowdown >= 1.6) return 'jam'
  return slowdown >= 1.2 ? 'slow' : 'flows'
}
