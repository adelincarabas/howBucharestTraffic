import { useState } from 'react'
import { createTripPicker } from '../city/day.js'
import { useCityFile } from '../city/useCityFile.js'
import { useDay } from '../city/useDay.js'
import { WHOLE_CITY } from '../city/view.js'
import { RaceView } from '../components/city/RaceView.jsx'
import { SearchView } from '../components/city/SearchView.jsx'
import { ShortcutsExplained } from '../components/city/ShortcutsExplained.jsx'
import { TrafficView } from '../components/city/TrafficView.jsx'
import {
  OneAlgorithmPicture,
  RacePicture,
  RushHourPicture,
  ViewLinks,
} from '../components/city/ViewLinks.jsx'
import { useAddress } from './useAddress.js'
import './city-page.css'

// The id is also the address, for example "#city/race".
const VIEWS = [
  {
    id: 'rush-hour',
    name: 'Rush hour',
    text: 'See where Bucharest gets stuck',
    Picture: RushHourPicture,
    View: TrafficView,
  },
  {
    id: 'one-algorithm',
    name: 'One algorithm',
    text: 'Watch how it finds your route',
    Picture: OneAlgorithmPicture,
    View: SearchView,
  },
  {
    id: 'race',
    name: 'Race',
    text: 'Three algorithms, same trip',
    Picture: RacePicture,
    View: RaceView,
  },
]

export function CityPage() {
  const { file, error } = useCityFile('bucharest')

  return (
    <main className="city-page">
      {error && (
        <p className="city-status">
          The map did not load ({error.message}). Check your connection and
          refresh the page.
        </p>
      )}
      {!file && !error && <p className="city-status">Loading the streets…</p>}
      {file && <CityLab file={file} />}
      <ShortcutsExplained />
    </main>
  )
}

// Everything the three views share: the hour, the closed streets, the trip and
// the part of the map you see. A street that you close in "Rush hour" stays
// closed in the other views.
function CityLab({ file }) {
  const [, viewId] = useAddress()
  const currentView = VIEWS.find(({ id }) => id === viewId) ?? VIEWS[0]
  const [trip, setTrip] = useState(file.exampleTrip)
  const [mapView, setMapView] = useState(WHOLE_CITY)
  const day = useDay(file)

  return (
    <>
      <header>
        <h1>How does Google Maps answer so fast?</h1>
        <ViewLinks views={VIEWS} currentView={currentView} />
      </header>
      <currentView.View
        day={day}
        mapView={mapView}
        onMapViewChange={setMapView}
        trip={trip}
        onTripChange={setTrip}
        onRandomTrip={() => setTrip(createRandomTrip(file, day.hour))}
      />
    </>
  )
}

// A trip that somebody could make at this hour, for example from home to work.
function createRandomTrip(file, hour) {
  const pickTrip = createTripPicker(file, hour)
  let trip = pickTrip()
  while (trip.start === trip.finish) trip = pickTrip()
  return trip
}
