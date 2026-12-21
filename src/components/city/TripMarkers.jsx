import { useState } from 'react'
import { findNearestJunction } from '../../city/city.js'
import { getPosition, getVisibleArea } from '../../city/view.js'
import { useMap } from './mapContext.js'

// A and B. Drag them to change the trip.
export function TripMarkers({ trip, onChange }) {
  // Only until you change the trip for the first time.
  const { city } = useMap()
  const needsHint = trip === city.exampleTrip

  return (
    <>
      <Marker
        name="A"
        junction={trip.start}
        onMove={(start) => onChange({ ...trip, start })}
      />
      <Marker
        name="B"
        hint={needsHint && 'Drag me'}
        junction={trip.finish}
        onMove={(finish) => onChange({ ...trip, finish })}
      />
    </>
  )
}

function Marker({ name, hint, junction, onMove }) {
  const { city, view } = useMap()
  const area = getVisibleArea(city, view)
  const [isDragging, setIsDragging] = useState(false)

  function handlePointerDown(event) {
    event.stopPropagation() // otherwise the map moves too
    // From now on this marker gets all events of this finger or mouse,
    // even when it moves faster than the marker.
    event.currentTarget.setPointerCapture(event.pointerId)
    setIsDragging(true)
  }

  function handlePointerMove(event) {
    if (!isDragging) return
    const map = event.currentTarget.parentElement
    const { x, y } = getPosition(map, city, view, event)
    const nearest = findNearestJunction(city, x, y)
    if (nearest !== junction) onMove(nearest)
  }

  return (
    <span
      className="map-marker"
      style={{
        left: `${((city.junctions.x[junction] - area.x) / area.width) * 100}%`,
        top: `${((city.junctions.y[junction] - area.y) / area.height) * 100}%`,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => setIsDragging(false)}
      onPointerCancel={() => setIsDragging(false)}
    >
      {name}
      {hint && <span className="marker-hint">{hint}</span>}
    </span>
  )
}
