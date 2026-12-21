// Run these with: npm test
//
// The searches are tested on small random cities. The fast algorithms must
// always give exactly the same travel time as Dijkstra.

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createCityFile } from '../../scripts/city/createCityFile.js'
import { addShortcuts } from './addShortcuts.js'
import {
  getCarPosition,
  moveCars,
  rerouteCars,
  updateCarCount,
} from './cars.js'
import { addLines, createCity } from './city.js'
import { PriorityQueue } from './PriorityQueue.js'
import { aStar, dijkstra } from './searchRoads.js'
import { searchShortcuts } from './searchShortcuts.js'
import { pickSpeed, SEARCH_SPEEDS } from './searchSpeeds.js'
import { getSearchStep } from './searchStep.js'
import { CLOSED_TIME, closeRoads, findNearestRoad, findStreet } from './streets.js'
import { compareTravelTimes, planTrips, sumPerRoad } from './traffic.js'

const randomBetween = (min, max) =>
  min + Math.floor(Math.random() * (max - min + 1))

// A grid of streets where some are missing, some are one-way, and every road
// has a random speed. All roads in one row share a name.
function createRandomCity(size, missingChance = 0.15) {
  const roads = []
  const addRoad = (rowA, columnA, rowB, columnB) => {
    if (Math.random() < missingChance) return
    const a = { x: columnA * 100, y: rowA * 100 }
    const b = { x: columnB * 100, y: rowB * 100 }
    const isTurned = Math.random() < 0.5
    const [first, last] = isTurned ? [b, a] : [a, b]
    roads.push({
      from: `${first.x},${first.y}`,
      to: `${last.x},${last.y}`,
      points: [first, last],
      time: randomBetween(40, 200),
      isOneWay: Math.random() < 0.3,
      size: 0,
      name: rowA === rowB ? `Row ${rowA}` : undefined,
    })
  }
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      if (column + 1 < size) addRoad(row, column, row, column + 1)
      if (row + 1 < size) addRoad(row, column, row + 1, column)
    }
  }
  return createCity(addLines(createCityFile(roads)))
}

const createTestTrips = (count, junctionCount) =>
  Array.from({ length: count }, () => ({
    start: randomBetween(0, junctionCount - 1),
    finish: randomBetween(0, junctionCount - 1),
  }))

function assertRouteIsValid(city, { route, time }, start, finish) {
  const { edges, roadEdgeCount } = city
  let junction = start
  let total = 0
  for (const edge of route) {
    assert.ok(edge < roadEdgeCount, 'a route only contains real roads')
    assert.equal(edges.from[edge], junction, 'every road starts at the last end')
    junction = edges.to[edge]
    total += edges.time[edge]
  }
  assert.equal(junction, finish)
  assert.equal(total, time)
}

describe('City searches', () => {
  it('A* and shortcuts are exactly as good as Dijkstra', () => {
    let routesFound = 0
    for (let count = 0; count < 25; count++) {
      const city = createRandomCity(12)
      for (let trip = 0; trip < 40; trip++) {
        const start = randomBetween(0, city.junctionCount - 1)
        const finish = randomBetween(0, city.junctionCount - 1)
        const expected = dijkstra(city, start, finish)

        for (const search of [dijkstra, aStar, searchShortcuts]) {
          const result = search(city, start, finish)
          assert.equal(result.time, expected.time)
          if (expected.time < Infinity) {
            assertRouteIsValid(city, result, start, finish)
            routesFound++
          } else {
            assert.deepEqual(result.route, [])
          }
        }
      }
    }
    assert.ok(routesFound > 1000) // make sure we did not only test "no route"
  })

  it('shortcuts explore far fewer junctions in a larger city', () => {
    const city = createRandomCity(50)
    let dijkstraTotal = 0
    let shortcutsTotal = 0
    for (let trip = 0; trip < 50; trip++) {
      const start = randomBetween(0, city.junctionCount - 1)
      const finish = randomBetween(0, city.junctionCount - 1)
      dijkstraTotal += dijkstra(city, start, finish).explored.length
      shortcutsTotal += searchShortcuts(city, start, finish).explored.length
    }
    assert.ok(shortcutsTotal * 4 < dijkstraTotal)
  })
})

describe('Going through a search step by step', () => {
  const city = createRandomCity(12, 0.05)
  const trips = createTestTrips(30, city.junctionCount)

  it('every step has a way back to A or B that takes as long as it says', () => {
    let finishSideSteps = 0
    for (const trip of trips) {
      for (const search of [dijkstra, aStar, searchShortcuts]) {
        const result = search(city, trip.start, trip.finish)
        for (let step = 1; step <= result.explored.length; step++) {
          const { junction, time, isFromFinish, roads } = getSearchStep(
            city,
            trip,
            result,
            step,
          )
          if (isFromFinish) finishSideSteps++
          const expected = isFromFinish
            ? dijkstra(city, junction, trip.finish).time
            : dijkstra(city, trip.start, junction).time
          // The shortcut search only goes up, so for some junctions it knows
          // a way, but not the fastest one.
          if (search === searchShortcuts) assert.ok(time >= expected)
          else assert.equal(time, expected)

          const roadTimes = roads.map((road) => city.edges.time[road])
          assert.equal(
            roadTimes.reduce((sum, roadTime) => sum + roadTime, 0),
            time,
          )
        }
      }
    }
    assert.ok(finishSideSteps > 100)
  })

  it('starts at A, and Dijkstra and A* end at B', () => {
    const { start, finish } = trips.find((trip) => {
      const { time } = dijkstra(city, trip.start, trip.finish)
      return time > 0 && time < Infinity
    })
    for (const search of [dijkstra, aStar]) {
      const result = search(city, start, finish)
      const getStep = (step) =>
        getSearchStep(city, { start, finish }, result, step)
      assert.equal(getStep(1).junction, start)
      assert.deepEqual(getStep(1).roads, [])

      const last = getStep(result.explored.length)
      assert.equal(last.junction, finish)
      assert.equal(last.time, result.time)
    }
  })

  it('picks a speed that is not boring', () => {
    assert.equal(pickSpeed(3), 1)
    assert.equal(pickSpeed(200), 50)
    assert.equal(pickSpeed(13_681), 2000)
    assert.equal(pickSpeed(10_000_000), SEARCH_SPEEDS.at(-1))
  })
})

// Makes the same city again, with other times for the roads.
function changeTimes(city, times) {
  const { roads, junctionCount, importance } = city
  return createCity(city, {
    times,
    ...addShortcuts(roads, times, junctionCount, importance),
  })
}

const getTimes = (city) => city.edges.time.slice(0, city.roadEdgeCount)

describe('Traffic jams', () => {
  it('shortcuts are still correct when every road gets another time', () => {
    for (let count = 0; count < 10; count++) {
      const city = createRandomCity(14)
      const slower = getTimes(city).map((time) => time * randomBetween(1, 8))
      const jammedCity = changeTimes(city, slower)
      for (const trip of createTestTrips(60, city.junctionCount)) {
        const { start, finish } = trip
        const expected = dijkstra(jammedCity, start, finish).time
        assert.equal(searchShortcuts(jammedCity, start, finish).time, expected)
        assert.equal(aStar(jammedCity, start, finish).time, expected)
      }
    }
  })
})

describe('Closing streets', () => {
  const city = createRandomCity(16, 0)
  const row = city.streetNames.indexOf('Row 8')
  const street = findStreet(city, city.roads.name.indexOf(row))
  const closedCity = changeTimes(
    city,
    closeRoads(city.roads, getTimes(city), street.roads),
  )
  const trips = createTestTrips(1500, city.junctionCount)

  it('finds the nearest road and its whole street', () => {
    const road = findNearestRoad(city, 450, 803, 30)
    assert.equal(findStreet(city, road).name, 'Row 8')
    assert.equal(street.roads.length, 15) // 16 junctions have 15 roads between
    assert.equal(findNearestRoad(city, 5000, 5000, 30), null)
  })

  it('new shortcuts still give the same times as Dijkstra', () => {
    for (const { start, finish } of trips.slice(0, 400)) {
      assert.equal(
        searchShortcuts(closedCity, start, finish).time,
        dijkstra(closedCity, start, finish).time,
      )
    }
  })

  it('nobody drives through the closed street, and no trip gets faster', () => {
    const before = planTrips(city, trips)
    const after = planTrips(closedCity, trips)
    const tripsBefore = sumPerRoad(city, before.tripsPerEdge)
    const tripsAfter = sumPerRoad(city, after.tripsPerEdge)
    assert.ok(street.roads.some((road) => tripsBefore[road] > 0))
    assert.ok(street.roads.every((road) => tripsAfter[road] === 0))
    after.travelTimes.forEach((time, index) =>
      assert.ok(time >= before.travelTimes[index]),
    )
  })

  it('cars stay on the map and leave the closed street', () => {
    const pickTrip = () => createTestTrips(1, city.junctionCount)[0]
    const cars = []
    updateCarCount(city, cars, 100, pickTrip)
    const drive = (currentCity) => {
      for (let frame = 0; frame < 300; frame++) {
        moveCars(currentCity, cars, 16, pickTrip)
      }
      for (const car of cars) {
        const [x, y] = getCarPosition(currentCity, car)
        assert.ok(x >= 0 && x <= 1500 && y >= 0 && y <= 1500)
        const time = currentCity.edges.time[car.route[car.index]]
        assert.ok(time < CLOSED_TIME)
      }
    }
    drive(city)
    rerouteCars(closedCity, cars, pickTrip)
    drive(closedCity)
    updateCarCount(city, cars, 30, pickTrip)
    assert.equal(cars.length, 30)
  })

  it('counts slower trips, but only when they lose at least a minute', () => {
    const before = [1000, 1000, 1000, 1000]
    const after = [1000, 1599, 1800, CLOSED_TIME + 1000]
    assert.deepEqual(compareTravelTimes(before, after), {
      slowerCount: 1,
      averageDelay: 800,
      cutOffCount: 1,
    })
  })
})

describe('PriorityQueue', () => {
  it('returns items from the lowest to the highest priority', () => {
    const numbers = Array.from({ length: 500 }, () => randomBetween(0, 100))
    const queue = new PriorityQueue()
    numbers.forEach((number) => queue.add(number, number))

    const result = numbers.map(() => queue.takeLowest())
    assert.deepEqual(result, numbers.toSorted((a, b) => a - b))
    assert.equal(queue.size, 0)
  })
})
