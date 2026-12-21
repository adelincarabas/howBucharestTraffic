// The little cars on the map. Each one plans its own route with
// searchShortcuts and drives it. After that it disappears, and a new car starts
// somewhere else.

import { searchShortcuts } from './searchShortcuts.js'
import { CLOSED_TIME, getLineLength } from './streets.js'

const SPEED_UP = 40 // one second on screen is 40 seconds in the city

// A car is { route, index, timeOnEdge, finish }: it is on edge route[index] and
// has been there for `timeOnEdge` tenths of a second.
//
// `pickTrip` returns where a new car starts and finishes, see day.js.
export function updateCarCount(city, cars, count, pickTrip) {
  if (cars.length > count) cars.length = count // removes the last ones
  while (cars.length < count) {
    const car = {}
    startTrip(city, car, pickTrip)
    // Start somewhere along the route, so they do not all start together.
    car.index = Math.floor(Math.random() * car.route.length)
    cars.push(car)
  }
}

export function moveCars(city, cars, milliseconds, pickTrip) {
  const time = (milliseconds / 100) * SPEED_UP
  for (const car of cars) {
    car.timeOnEdge += time
    let edgeTime = city.edges.time[car.route[car.index]]
    while (car.timeOnEdge >= edgeTime) {
      car.timeOnEdge -= edgeTime
      car.index++
      if (car.index === car.route.length) startTrip(city, car, pickTrip)
      edgeTime = city.edges.time[car.route[car.index]]
    }
  }
}

// When the traffic changes or a street closes, every car plans the rest of its
// trip again. This is where fast searches pay off: all cars do it at once.
export function rerouteCars(city, cars, pickTrip) {
  for (const car of cars) {
    const edge = car.route[car.index]
    const nextJunction = city.edges.to[edge]
    const { route, time } = searchShortcuts(city, nextJunction, car.finish)
    const isStuck =
      time >= CLOSED_TIME || city.edges.time[edge] >= CLOSED_TIME
    if (isStuck) startTrip(city, car, pickTrip)
    else {
      car.route = [edge, ...route]
      car.index = 0
    }
  }
}

function startTrip(city, car, pickTrip) {
  // Try again when the destination is the same place or cannot be reached.
  while (true) {
    const { start, finish } = pickTrip()
    const { route, time } = searchShortcuts(city, start, finish)
    if (route.length === 0 || time >= CLOSED_TIME) continue
    Object.assign(car, { route, index: 0, timeOnEdge: 0, finish })
    return
  }
}

// Where is the car on the map? Returns [x, y] in meters.
export function getCarPosition(city, car) {
  const edge = car.route[car.index]
  const road = city.edges.road[edge]
  const line = city.lines[road]
  const progress = Math.min(1, car.timeOnEdge / city.edges.time[edge])

  // The second half of the road edges goes against the direction of the line.
  const isBackward = edge >= city.roads.from.length
  let distance =
    (isBackward ? 1 - progress : progress) * getLineLength(line)

  for (let index = 0; index + 3 < line.length; index += 2) {
    const [x1, y1, x2, y2] = line.slice(index, index + 4)
    const length = Math.hypot(x2 - x1, y2 - y1)
    if (distance <= length && length > 0) {
      const part = distance / length
      return [x1 + part * (x2 - x1), y1 + part * (y2 - y1)]
    }
    distance -= length
  }
  return line.slice(-2)
}
