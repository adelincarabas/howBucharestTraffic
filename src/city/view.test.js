import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  getPosition,
  getVisibleArea,
  moveView,
  WHOLE_CITY,
  zoomView,
} from './view.js'

const city = { width: 20_000, height: 10_000 }
// A map of 1000 x 500 pixels that starts 100 pixels from the left.
const mapElement = {
  getBoundingClientRect: () => ({ left: 100, top: 0, width: 1000, height: 500 }),
}

describe('The visible part of the map', () => {
  it('knows where in the city the mouse is', () => {
    const mouse = { clientX: 600, clientY: 250 } // the middle of the map
    const zoomedIn = { x: 5000, y: 0, zoom: 4 }
    assert.deepEqual(getPosition(mapElement, city, WHOLE_CITY, mouse), {
      x: 10_000,
      y: 5000,
    })
    assert.deepEqual(getPosition(mapElement, city, zoomedIn, mouse), {
      x: 7500,
      y: 1250,
    })
  })

  it('zooming keeps the place under the mouse where it is', () => {
    const mouse = { clientX: 430, clientY: 210 }
    const point = getPosition(mapElement, city, WHOLE_CITY, mouse)
    let view = WHOLE_CITY
    for (const factor of [1.5, 3, 0.8]) {
      view = zoomView(city, view, point, factor)
      const after = getPosition(mapElement, city, view, mouse)
      assert.ok(Math.abs(after.x - point.x) < 0.001)
      assert.ok(Math.abs(after.y - point.y) < 0.001)
    }
  })

  it('never shows anything outside the city', () => {
    const point = { x: 0, y: 0 }
    const zoomedIn = zoomView(city, WHOLE_CITY, point, 4)
    for (const [dx, dy] of [[-9e9, -9e9], [9e9, 9e9]]) {
      const view = moveView(city, zoomedIn, dx, dy)
      const area = getVisibleArea(city, view)
      assert.ok(area.x >= 0 && area.x + area.width <= city.width)
      assert.ok(area.y >= 0 && area.y + area.height <= city.height)
    }
    assert.deepEqual(zoomView(city, zoomedIn, point, 0.01), WHOLE_CITY)
  })
})
