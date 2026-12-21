import assert from 'node:assert/strict'
import { it } from 'node:test'
import { countPeople } from './countPeople.js'

// Two junctions, about 1 km apart, in the middle of a box of about 11 km.
const box = { south: 0, west: 0, north: 0.1, east: 0.1 }
const junctions = { x: [5000, 6000], y: [5566, 5566] }
const roads = { from: [0], to: [1], size: [0] }

const createBuilding = (lon, tags) => ({
  tags,
  // About 33 x 33 meters
  bounds: { minlat: 0.05, maxlat: 0.0503, minlon: lon, maxlon: lon + 0.0003 },
})

it('people live and work at the junction that is closest to the building', () => {
  const buildings = {
    elements: [
      createBuilding(0.0449, { building: 'apartments', 'building:levels': '10' }),
      createBuilding(0.0539, { building: 'office', 'building:levels': '10' }),
      createBuilding(0.0539, { building: 'garage' }),
    ],
  }
  const workplaces = {
    elements: [{ lat: 0.05, lon: 0.0539, tags: { amenity: 'school' } }],
  }
  const { homes, jobs } = countPeople({
    buildings,
    workplaces,
    junctions,
    roads,
    box,
  })
  assert.ok(homes[0] > 50 && homes[1] === 0, `homes: ${homes}`)
  assert.ok(jobs[0] === 0 && jobs[1] > 300, `jobs: ${jobs}`)
})
