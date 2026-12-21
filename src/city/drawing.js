// Everything that draws on a <canvas>.
//
// The board on the "Learn" page uses one element per cell. That would be far
// too slow here, with more than 30,000 roads.

import { getCarPosition } from './cars.js'
import { openShortcut } from './city.js'
import { getVisibleArea } from './view.js'

// A canvas always has one of these widths, in pixels. The browser then scales
// it to the available space, so we never redraw when the window changes.
export const LARGE_MAP = 2000
export const SMALL_MAP = 1200

const STREET_STYLES = [
  { color: 'street-small', width: 1.2 },
  { color: 'street-medium', width: 2 },
  { color: 'street-main', width: 3.6 },
]

// All colors come from the CSS, so both themes are in one place. This reads for
// example --jam from city-page.css.
function readColor(context, name) {
  return getComputedStyle(context.canvas).getPropertyValue(`--${name}`).trim()
}

export function getMapSize(city, width) {
  return { width, height: Math.round((width * city.height) / city.width) }
}

export function clearMap(context) {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height)
}

export function drawStreets(context, city, view) {
  STREET_STYLES.forEach((style, size) => {
    const roads = []
    city.roads.size.forEach((roadSize, road) => {
      if (roadSize === size) roads.push(road)
    })
    drawRoads(context, city, view, roads, style)
  })
}

// Works for roads and for shortcuts. A shortcut is drawn as the real streets
// behind it. `color` is the name of a color in the CSS, or a color itself.
export function drawEdges(context, city, view, edges, style) {
  const roads = edges
    .filter((edge) => edge !== -1) // the start has no edge that leads to it
    .flatMap((edge) => openShortcut(city, edge))
    .map((edge) => city.edges.road[edge])
  drawRoads(context, city, view, roads, style)
}

function drawRoads(context, city, view, roads, { color, width }) {
  const area = getVisibleArea(city, view)
  const scale = context.canvas.width / area.width // from meters to pixels

  context.beginPath()
  for (const road of roads) {
    const line = city.lines[road]
    if (!isVisible(line, area)) continue
    context.moveTo((line[0] - area.x) * scale, (line[1] - area.y) * scale)
    for (let index = 2; index < line.length; index += 2) {
      context.lineTo(
        (line[index] - area.x) * scale,
        (line[index + 1] - area.y) * scale,
      )
    }
  }
  context.strokeStyle = readColor(context, color) || color
  context.lineWidth = width * getThickness(view)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.stroke()
}

// Lines get thicker when you zoom in, but not as fast as the streets get
// longer. Otherwise they would cover everything.
function getThickness(view) {
  return view.zoom ** 0.35
}

// Skipping roads outside the screen makes a zoomed-in map much faster. Checking
// both ends is enough, with some extra space around the screen for long roads.
function isVisible(line, { x, y, width, height }) {
  const margin = 400 // meters
  const isInside = (px, py) =>
    px > x - margin &&
    px < x + width + margin &&
    py > y - margin &&
    py < y + height + margin
  return isInside(line[0], line[1]) || isInside(line.at(-2), line.at(-1))
}

// ---------- Street names ----------

const NAME_ZOOM = 3 // below this zoom there is no space for names

export function drawStreetNames(context, city, view) {
  if (view.zoom < NAME_ZOOM) return
  const area = getVisibleArea(city, view)
  const scale = context.canvas.width / area.width
  // 13 pixels on the screen, no matter how much the browser scales the canvas.
  const fontSize = (13 * context.canvas.width) / context.canvas.clientWidth

  context.font = `600 ${fontSize}px "Atkinson Hyperlegible Next Variable", sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineJoin = 'round'
  context.lineWidth = fontSize / 3
  context.strokeStyle = readColor(context, 'paper')
  context.fillStyle = readColor(context, 'ink')

  const taken = [] // where there is already a name
  for (const { road, name } of findNamesToDraw(city, area)) {
    const line = city.lines[road]
    const [x1, y1, x2, y2] = [line[0], line[1], line.at(-2), line.at(-1)]
    const x = ((x1 + x2) / 2 - area.x) * scale
    const y = ((y1 + y2) / 2 - area.y) * scale

    // Turn the text in the direction of the street, but never upside down.
    let angle = Math.atan2(y2 - y1, x2 - x1)
    if (angle > Math.PI / 2) angle -= Math.PI
    if (angle < -Math.PI / 2) angle += Math.PI

    // The size of a box around the turned text, to keep names apart.
    const length = context.measureText(name).width
    const cos = Math.abs(Math.cos(angle))
    const sin = Math.abs(Math.sin(angle))
    const width = length * cos + fontSize * sin
    const height = length * sin + fontSize * cos
    const isFree = taken.every(
      (other) =>
        Math.abs(other.x - x) > (other.width + width) / 2 ||
        Math.abs(other.y - y) > (other.height + height) / 2,
    )
    if (!isFree) continue
    taken.push({ x, y, width, height })

    context.save()
    context.translate(x, y)
    context.rotate(angle)
    context.strokeText(name, 0, 0) // a border keeps the text readable
    context.fillText(name, 0, 0)
    context.restore()
  }
}

// One road per street name: the longest one on screen. Main roads come first.
function findNamesToDraw(city, area) {
  const best = new Map() // name number -> { road, length }
  city.lines.forEach((line, road) => {
    const nameNumber = city.roads.name[road]
    if (nameNumber === -1) return
    const x = (line[0] + line.at(-2)) / 2
    const y = (line[1] + line.at(-1)) / 2
    const isOnScreen =
      x > area.x &&
      x < area.x + area.width &&
      y > area.y &&
      y < area.y + area.height
    if (!isOnScreen) return
    const length = Math.hypot(line.at(-2) - line[0], line.at(-1) - line[1])
    if (length > (best.get(nameNumber)?.length ?? 0)) {
      best.set(nameNumber, { road, length, name: city.streetNames[nameNumber] })
    }
  })
  const sizes = city.roads.size
  return [...best.values()].sort(
    (a, b) => sizes[b.road] - sizes[a.road] || b.length - a.length,
  )
}

// ---------- One search ----------

// Junctions that were checked later stand out more, so you can see the search
// grow. On white that means darker, and on black brighter.
// `progress` goes from 0 (first) to 1 (last). The shortcut search has a second
// side that starts at B, and that side gets its own color.
export function getExploredColor(context, progress, isFromFinish) {
  const first = Number(readColor(context, 'search-first'))
  const last = Number(readColor(context, 'search-last'))
  const lightness = first + progress * (last - first)
  return isFromFinish
    ? `hsl(28 90% ${lightness}%)`
    : `hsl(176 72% ${lightness}%)`
}

// ---------- All traffic ----------

// How much slower than on empty streets? Drawn in this order, jams on top.
const JAM_STYLES = [
  { from: 1, color: 'flows' },
  { from: 1.4, color: 'slow' },
  { from: 4, color: 'jam' },
]
const LEVELS = 5 // different line widths

// The width shows how many cars there are, the color shows how slow they are.
export function drawTraffic(context, city, view, { trips, slowdowns, most }) {
  JAM_STYLES.forEach(({ from, color }, index) => {
    const until = JAM_STYLES[index + 1]?.from ?? Infinity
    const values = trips.map((count, road) =>
      slowdowns[road] >= from && slowdowns[road] < until ? count : 0,
    )
    drawByLevel(context, city, view, values, most, color)
  })
}

// Shows only what changed: pink where more cars drive now, blue where fewer do.
export function drawTrafficChange(context, city, view, { change, most }) {
  const quieter = change.map((difference) => -difference)
  drawByLevel(context, city, view, quieter, most, 'quieter')
  drawByLevel(context, city, view, change, most, 'busier')
}

// Sorts the roads into levels, and gives every level its own line width.
// Drawing a few large groups is much faster than drawing every road separately.
function drawByLevel(context, city, view, values, most, color) {
  const levels = Array.from({ length: LEVELS }, () => [])
  values.forEach((value, road) => {
    if (value < most * 0.02) return // almost nothing happens here
    // The square root makes differences between quiet streets easier to see.
    const level = Math.floor(Math.sqrt(value / most) * LEVELS)
    levels[Math.min(level, LEVELS - 1)].push(road)
  })
  levels.forEach((roads, level) => {
    const width = 2.4 + level * 2
    drawRoads(context, city, view, roads, { color, width })
  })
}

export function drawCars(context, city, view, cars) {
  const area = getVisibleArea(city, view)
  const scale = context.canvas.width / area.width
  const radius = 3 * getThickness(view)

  clearMap(context)
  context.beginPath()
  for (const car of cars) {
    const position = getCarPosition(city, car)
    const x = (position[0] - area.x) * scale
    const y = (position[1] - area.y) * scale
    context.moveTo(x + radius, y)
    context.arc(x, y, radius, 0, 2 * Math.PI)
  }
  // The border keeps cars visible on top of a jam.
  context.strokeStyle = readColor(context, 'paper')
  context.lineWidth = radius * 0.7
  context.stroke()
  context.fillStyle = readColor(context, 'ink')
  context.fill()
}
