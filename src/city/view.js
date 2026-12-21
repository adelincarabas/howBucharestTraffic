// Which part of the city is on screen?
//
// A view is { x, y, zoom }: the top left corner in meters, and how far you are
// zoomed in. With zoom 4 you see a quarter of the width of the city.

export const WHOLE_CITY = { x: 0, y: 0, zoom: 1 }
const MAX_ZOOM = 30

export function getVisibleArea(city, { x, y, zoom }) {
  return { x, y, width: city.width / zoom, height: city.height / zoom }
}

// Zooms in (factor > 1) or out (factor < 1). `point` is a place in the city
// that stays exactly where it is, for example the place under the mouse.
export function zoomView(city, view, point, factor) {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom * factor))
  const change = view.zoom / zoom
  return keepInside(city, {
    x: point.x - (point.x - view.x) * change,
    y: point.y - (point.y - view.y) * change,
    zoom,
  })
}

export function moveView(city, view, dx, dy) {
  return keepInside(city, { ...view, x: view.x + dx, y: view.y + dy })
}

function keepInside(city, { x, y, zoom }) {
  const limit = (value, max) => Math.min(max, Math.max(0, value))
  return {
    x: limit(x, city.width - city.width / zoom),
    y: limit(y, city.height - city.height / zoom),
    zoom,
  }
}

// From a position on the screen to a position in the city, in meters.
export function getPosition(mapElement, city, view, { clientX, clientY }) {
  const box = mapElement.getBoundingClientRect()
  const area = getVisibleArea(city, view)
  return {
    x: area.x + ((clientX - box.left) / box.width) * area.width,
    y: area.y + ((clientY - box.top) / box.height) * area.height,
  }
}
