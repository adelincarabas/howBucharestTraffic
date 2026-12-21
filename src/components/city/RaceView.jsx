import { useMemo } from 'react'
import { SMALL_MAP } from '../../city/drawing.js'
import { formatNumber } from '../../city/format.js'
import { RACERS } from '../../city/race.js'
import { useSearchReplay } from '../../city/useSearchReplay.js'
import { CityMap } from './CityMap.jsx'
import { CurrentJunction } from './CurrentJunction.jsx'
import { SearchDrawing } from './SearchDrawing.jsx'
import { SearchPlayer } from './SearchPlayer.jsx'
import { StreetLine } from './StreetLine.jsx'
import { TripHourPicker } from './TripHourPicker.jsx'
import { TripMarkers } from './TripMarkers.jsx'

// All three algorithms plan the same trip, next to each other.
//
// Every algorithm checks junctions at the same speed. That makes it fair: an
// algorithm can only win by needing fewer of them.
export function RaceView({
  day,
  mapView,
  onMapViewChange,
  trip,
  onTripChange,
  onRandomTrip,
}) {
  const { city, closedRoads } = day
  const results = useMemo(
    () => RACERS.map(({ search }) => search(city, trip.start, trip.finish)),
    [city, trip],
  )
  const counts = results.map(({ explored }) => explored.length)
  const highestCount = Math.max(...counts)
  const replay = useSearchReplay(highestCount)
  const [dijkstraCount, , shortcutsCount] = counts
  const timesFewer = Math.round(dijkstraCount / shortcutsCount)

  const finished = RACERS.filter((_, index) => counts[index] <= replay.step)

  return (
    <>
      <div className="race">
        {RACERS.map(({ id, name, explainStep }, index) => {
          const checkedCount = Math.min(replay.step, counts[index])
          const isSearching = checkedCount < counts[index]
          return (
            <section key={id}>
              <h2>{name}</h2>
              <CityMap
                city={city}
                width={SMALL_MAP}
                label={`Map of ${city.name} with the junctions checked by ${name}`}
                view={mapView} // zooming in on one map zooms in on all three
                onViewChange={onMapViewChange}
              >
                <SearchDrawing
                  result={results[index]}
                  checkedCount={checkedCount}
                />
                <StreetLine roads={closedRoads} className="closed" />
                {replay.isReadable && isSearching && (
                  <CurrentJunction
                    trip={trip}
                    result={results[index]}
                    step={checkedCount}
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
              <p className="big-number">
                <strong>{formatNumber(checkedCount)}</strong> junctions checked
              </p>
              <span className="bar">
                <span
                  style={{ width: `${(checkedCount / highestCount) * 100}%` }}
                />
              </span>
            </section>
          )
        })}
      </div>
      <SearchPlayer
        replay={replay}
        totalSteps={highestCount}
        onRandomTrip={() => {
          onRandomTrip()
          replay.playFromStart()
        }}
      />
      <p className="race-result" aria-live="polite">
        {getRaceText({ replay, finished, timesFewer })}
      </p>
      <TripHourPicker day={day} trip={trip} />
    </>
  )
}

function getRaceText({ replay, finished, timesFewer }) {
  if (replay.isFinished && timesFewer > 1) {
    return `Same travel time, but contraction hierarchies checked ${formatNumber(timesFewer)} times fewer junctions than Dijkstra.`
  }
  if (finished.length > 0) {
    const names = finished.map(({ name }) => name).join(' and ')
    return `${names} already found the fastest route.`
  }
  return 'At every step, each algorithm checks one junction. The first one to finish wins.'
}
