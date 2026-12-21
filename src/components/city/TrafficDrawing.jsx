import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react'
import { moveCars, rerouteCars, updateCarCount } from '../../city/cars.js'
import { createTripPicker, DAY } from '../../city/day.js'
import {
  clearMap,
  drawCars,
  drawTraffic,
  drawTrafficChange,
  getMapSize,
} from '../../city/drawing.js'
import { useMap } from './mapContext.js'

const CARS_IN_BUSIEST_HOUR = 1500

// How many trips a road needs for the thickest line. It is the same for every
// hour, so you can see the difference between 03:00 and 08:00.
const BUSY = 140
const BIG_CHANGE = 60

// The pink lines. With `change` it shows the difference instead.
export function TrafficLines({ trips, slowdowns, change }) {
  const { city, view, width, theme } = useMap()
  const canvasRef = useRef(null)

  useLayoutEffect(() => {
    const context = canvasRef.current.getContext('2d')
    clearMap(context)
    if (change) {
      drawTrafficChange(context, city, view, { change, most: BIG_CHANGE })
    } else if (trips) {
      drawTraffic(context, city, view, { trips, slowdowns, most: BUSY })
    }
  }, [city, view, theme, trips, slowdowns, change])

  return <canvas ref={canvasRef} {...getMapSize(city, width)} />
}

// More cars in rush hour. They also drive slower when there is a jam, because
// they use the travel times of the selected hour.
export function Cars({ hour, closedRoads, isMoving }) {
  const { city, view, width, theme } = useMap()
  const canvasRef = useRef(null)
  const cars = useRef([])
  const pickTrip = useRef(null)

  const draw = useEffectEvent(() => {
    drawCars(canvasRef.current.getContext('2d'), city, view, cars.current)
  })

  // When a street closes or opens, every car needs a new route.
  const reroute = useEffectEvent(() =>
    rerouteCars(city, cars.current, pickTrip.current),
  )
  useEffect(() => reroute(), [closedRoads])

  // When another hour starts, new cars get trips that fit to that hour.
  useEffect(() => {
    pickTrip.current = createTripPicker(city, hour)
    const count = Math.round(DAY[hour].trips * CARS_IN_BUSIEST_HOUR)
    updateCarCount(city, cars.current, count, pickTrip.current)
  }, [city, hour])

  // Also draw when the cars are paused.
  useEffect(() => draw(), [city, view, theme, hour, closedRoads])

  useEffect(() => {
    if (!isMoving) return
    let previousTime = null
    let frame = requestAnimationFrame(function update(now) {
      // After switching browser tabs a lot of time has passed at once.
      // The limit of 100 ms prevents that all cars jump.
      const elapsed = Math.min(100, now - (previousTime ?? now))
      previousTime = now
      moveCars(city, cars.current, elapsed, pickTrip.current)
      draw()
      frame = requestAnimationFrame(update)
    })
    return () => cancelAnimationFrame(frame)
  }, [city, isMoving])

  return <canvas ref={canvasRef} {...getMapSize(city, width)} />
}
