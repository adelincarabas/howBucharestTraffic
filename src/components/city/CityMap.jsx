import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  clearMap,
  drawStreetNames,
  drawStreets,
  getMapSize,
} from '../../city/drawing.js'
import { useMapGestures } from '../../city/useMapGestures.js'
import {
  getPosition,
  getVisibleArea,
  WHOLE_CITY,
  zoomView,
} from '../../city/view.js'
import { useTheme } from '../../theme.js'
import { MapContext, useMap } from './mapContext.js'

// The map with its streets. Everything else is stacked on top as `children`:
// first the drawings, then lines, then the A and B markers.
//
// onPoint and onPick receive a position in the city, in meters.
export function CityMap({
  city,
  width,
  label,
  view,
  onViewChange,
  onPoint,
  onPick,
  children,
}) {
  const mapRef = useRef(null)
  const gestures = useMapGestures({ mapRef, city, view, onViewChange, onPick })
  const theme = useTheme()
  const map = useMemo(
    () => ({ city, view, width, theme }),
    [city, view, width, theme],
  )

  function handlePointerMove(event) {
    gestures.handlers.onPointerMove(event)
    const isPointing = !gestures.isDragging()
    onPoint?.(
      isPointing ? getPosition(mapRef.current, city, view, event) : null,
    )
  }

  return (
    <div
      className="city-map"
      style={{ aspectRatio: city.width / city.height }}
    >
      <div
        ref={mapRef}
        className={`map-layers ${view.zoom > 1 ? 'zoomed' : ''}`}
        role="img"
        aria-label={label}
        {...gestures.handlers}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => onPoint?.(null)}
      >
        <MapContext value={map}>
          <MapCanvas className="streets" draw={drawStreets} />
          {children}
          <MapCanvas className="street-names" draw={drawStreetNames} />
        </MapContext>
      </div>
      <ZoomButtons city={city} view={view} onViewChange={onViewChange} />
    </div>
  )
}

// A layer that only depends on the streets and the view, not on the traffic.
function MapCanvas({ className, draw }) {
  const { city, view, width, theme } = useMap()
  const canvasRef = useRef(null)

  // The streets themselves never change, only their traffic does. `lines` stays
  // the same array, so this does not run again when the traffic changes.
  const { lines } = city
  const cityRef = useRef(city)
  useLayoutEffect(() => {
    const context = canvasRef.current.getContext('2d')
    clearMap(context)
    draw(context, cityRef.current, view)
  }, [lines, view, theme, draw])

  return (
    <canvas ref={canvasRef} className={className} {...getMapSize(city, width)} />
  )
}

function ZoomButtons({ city, view, onViewChange }) {
  // The buttons zoom to the middle of the map.
  function zoom(factor) {
    const area = getVisibleArea(city, view)
    const middle = { x: area.x + area.width / 2, y: area.y + area.height / 2 }
    onViewChange(zoomView(city, view, middle, factor))
  }

  return (
    <div className="zoom-buttons">
      <button aria-label="Zoom in" onClick={() => zoom(2)}>
        +
      </button>
      <button
        aria-label="Zoom out"
        disabled={view.zoom === 1}
        onClick={() => zoom(1 / 2)}
      >
        −
      </button>
      {view.zoom > 1 && (
        <button onClick={() => onViewChange(WHOLE_CITY)}>Show all</button>
      )}
    </div>
  )
}
