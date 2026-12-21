import { useEffect, useMemo, useState } from 'react'
import { LARGE_MAP } from '../../city/drawing.js'
import { formatMilliseconds, formatNumber } from '../../city/format.js'
import { measureMilliseconds, RACERS } from '../../city/race.js'
import { CLOSED_TIME, describeRoute } from '../../city/streets.js'
import { formatHour } from '../../city/day.js'
import { useSearchReplay } from '../../city/useSearchReplay.js'
import { ChoiceGroup } from '../ChoiceGroup.jsx'
import { Pseudocode } from '../Pseudocode.jsx'
import { CityMap } from './CityMap.jsx'
import { CurrentJunction } from './CurrentJunction.jsx'
import { SearchDrawing } from './SearchDrawing.jsx'
import { SearchPlayer } from './SearchPlayer.jsx'
import { StreetLine } from './StreetLine.jsx'
import { TripHourPicker } from './TripHourPicker.jsx'
import { TripMarkers } from './TripMarkers.jsx'
import { NextView } from './ViewLinks.jsx'

// One algorithm on the big map. While you drag A or B, the whole search is
// done again for every small movement.
export function SearchView({
  day,
  mapView,
  onMapViewChange,
  trip,
  onTripChange,
  onRandomTrip,
}) {
  const { city, closedRoads } = day
  const [racerId, setRacerId] = useState('dijkstra')
  const { name, idea, pseudocode, keyPoint, search, explainStep } = RACERS.find(
    ({ id }) => id === racerId,
  )

  const result = useMemo(
    () => search(city, trip.start, trip.finish),
    [search, city, trip],
  )
  const total = result.explored.length // one step is one junction
  const replay = useSearchReplay(total)
  const { step } = replay

  function changeAlgorithm(id) {
    setRacerId(id)
    // When you stopped somewhere, stay there. Then you can compare what the
    // algorithms know after the same number of steps.
    if (!replay.isStopped) replay.playFromStart()
  }

  return (
    <div className="lab">
      <div>
        <CityMap
          city={city}
          width={LARGE_MAP}
          label={`Map of ${city.name} with the junctions checked by ${name}`}
          view={mapView}
          onViewChange={onMapViewChange}
        >
          <SearchDrawing result={result} checkedCount={step} />
          <StreetLine roads={closedRoads} className="closed" />
          {replay.isReadable && (
            <CurrentJunction
              trip={trip}
              result={result}
              step={step}
              explainStep={explainStep}
            />
          )}
          <TripMarkers
            trip={trip}
            onChange={(newTrip) => {
              replay.goToEnd()
              onTripChange(newTrip)
            }}
          />
        </CityMap>
        <SearchPlayer
          replay={replay}
          totalSteps={total}
          onRandomTrip={() => {
            onRandomTrip()
            replay.playFromStart()
          }}
        />
        <TripHourPicker day={day} trip={trip} />
      </div>

      <aside className="notes">
        <ChoiceGroup
          label="Algorithm"
          options={RACERS}
          value={racerId}
          onChange={changeAlgorithm}
        />
        <h2>{name}</h2>
        <p>{idea}</p>
        <Pseudocode lines={pseudocode} />
        <p className="hint">
          <strong>The yellow line:</strong> {keyPoint} The dots have the same
          colors as on the map.
        </p>
        {racerId !== 'shortcuts' && (
          <p className="hint">
            Want to see everything on the list at each step? That fits on the{' '}
            <a href={`#learn/${racerId}`}>small board</a>.
          </p>
        )}
        <p className="big-number">
          <strong>{formatNumber(step)}</strong> of{' '}
          {formatNumber(city.junctionCount)} junctions checked
        </p>
        <span className="bar">
          <span style={{ width: `${(step / city.junctionCount) * 100}%` }} />
        </span>
        {replay.isFinished && (
          <SearchFacts
            city={city}
            hour={day.hour}
            trip={trip}
            search={search}
            result={result}
            replaySeconds={total / replay.speed}
          />
        )}
        <NextView question="Which algorithm checks the least?" view="race">
          Race all three
        </NextView>
      </aside>
    </div>
  )
}

function SearchFacts({ city, hour, trip, search, result, replaySeconds }) {
  const [milliseconds, setMilliseconds] = useState(null)

  // Measuring takes a moment. So wait until the trip did not change for a
  // while, otherwise dragging A or B would not be smooth.
  useEffect(() => {
    const timer = setTimeout(() => {
      const task = () => search(city, trip.start, trip.finish)
      setMilliseconds(measureMilliseconds(task))
    }, 300)
    return () => clearTimeout(timer)
  }, [city, trip, search])

  if (result.time >= CLOSED_TIME) {
    return <p>There is no way around the closed streets.</p>
  }

  const { kilometers, mainStreets } = describeRoute(city, result.route)
  const minutes = Math.max(1, Math.round(result.time / 600))
  const slowdown = (replaySeconds * 1000) / milliseconds

  return (
    <dl className="facts">
      <dt>Fastest route at {formatHour(hour)}</dt>
      <dd>
        {minutes} min, {kilometers.toFixed(1)} km
        {mainStreets.length > 0 && <> via {mainStreets.join(', ')}</>}
      </dd>
      {milliseconds !== null && (
        <>
          <dt>Time to find it</dt>
          <dd>{formatMilliseconds(milliseconds)}</dd>
          <dt>The animation is slowed down</dt>
          <dd>about {formatNumber(Number(slowdown.toPrecision(2)))} times</dd>
        </>
      )}
    </dl>
  )
}
