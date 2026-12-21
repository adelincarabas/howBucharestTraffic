// Uses the real map of Bucharest, because rush hour is about real homes, real
// workplaces and real streets.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { addLines, createCity } from './city.js'
import { getSlowdown, planDetour, planHour } from './congestion.js'
import { createTrips, DAY } from './day.js'
import { dijkstra } from './searchRoads.js'
import { findStreet } from './streets.js'
import { summarizeTravelTimes, sumPerRoad } from './traffic.js'
import { findBetterHour, getMinutesPerHour } from './tripByHour.js'

const file = JSON.parse(
  readFileSync(new URL('../../public/cities/bucharest.json', import.meta.url)),
)

describe('Trips during the day', () => {
  it('the same hour always gives the same trips', () => {
    assert.deepEqual(createTrips(file, 8), createTrips(file, 8))
    assert.notDeepEqual(createTrips(file, 8), createTrips(file, 9))
  })

  it('people go to work in the morning and home in the evening', () => {
    const { homes, jobs } = file
    // How often does a trip end in a place with more jobs than homes?
    const getWorkShare = (hour) => {
      const trips = createTrips(file, hour)
      const toWork = trips.filter(({ finish }) => jobs[finish] > homes[finish])
      return toWork.length / trips.length
    }
    assert.ok(getWorkShare(8) > getWorkShare(17) + 0.3)
  })

  it('every hour has a valid description', () => {
    assert.equal(DAY.length, 24)
    for (const { trips, toWork, toHome } of DAY) {
      assert.ok(trips > 0 && trips <= 1)
      assert.ok(toWork + toHome <= 1)
    }
  })
})

describe('Traffic jams', () => {
  it('more cars on a street always means slower, up to a limit', () => {
    for (const size of [0, 1, 2]) {
      assert.equal(getSlowdown(0, size), 1)
      assert.ok(getSlowdown(10, size) < getSlowdown(20, size))
      assert.equal(getSlowdown(1e9, size), 10)
    }
    assert.ok(getSlowdown(20, 2) < getSlowdown(20, 0)) // main roads fit more
  })

  // TomTom measured +98% at 08:00 in 2025. See congestion.js.
  it('the morning is about as slow as in the real city', () => {
    const night = planHour(file, createTrips(file, 3))
    const morning = planHour(file, createTrips(file, 8))
    assert.ok(summarizeTravelTimes(night).slowdown < 1.02)
    const { slowdown } = summarizeTravelTimes(morning)
    assert.ok(slowdown > 1.85 && slowdown < 2.15, `slowdown is ${slowdown}`)

    // The shortcuts of that hour must give the same answer as Dijkstra.
    const city = createCity(file, morning)
    createTrips(file, 8).slice(0, 50).forEach(({ start, finish }, index) => {
      const { time } = dijkstra(city, start, finish)
      assert.equal(morning.travelTimes[index], time)
    })

    // And one trip compared over the day, with only two hours ready.
    const hours = DAY.map((_, hour) => ({ 3: night, 8: morning })[hour])
    const minutes = getMinutesPerHour(city, hours, file.exampleTrip)
    assert.equal(minutes[12], null)
    assert.ok(minutes[8] > minutes[3])
  })

  it('when a bridge closes, people take the other bridges', () => {
    const trips = createTrips(file, 12)
    const rounds = [] // planHour also tells how far it is
    const normal = planHour(file, trips, (round) => rounds.push(round))
    assert.deepEqual(rounds, [1, 2, 3])
    const city = createCity(addLines(file), normal)
    const getStreet = (name) =>
      findStreet(city, city.roads.name.indexOf(city.streetNames.indexOf(name)))

    const { roads } = getStreet('Pasajul Basarab')
    const detour = planDetour(file, roads, trips, normal)
    const before = sumPerRoad(city, normal.tripsPerEdge)
    const after = sumPerRoad(city, detour.tripsPerEdge)
    const getMost = (name, trips) =>
      Math.max(...getStreet(name).roads.map((road) => trips[road]))

    assert.ok(getMost('Pasajul Basarab', before) > 20)
    assert.equal(getMost('Pasajul Basarab', after), 0)
    assert.ok(getMost('Podul Grant', after) > getMost('Podul Grant', before))
  })

  it('finds a better hour to leave, but not one in the middle of the night', () => {
    const minutes = DAY.map(() => 30)
    minutes[8] = 40
    minutes[10] = 25
    minutes[3] = 10
    minutes[11] = null // not ready yet
    assert.equal(findBetterHour(minutes, 8), 10)
    assert.equal(findBetterHour(minutes, 3), 3)
  })
})
