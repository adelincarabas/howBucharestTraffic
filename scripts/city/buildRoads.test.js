// Run these with: npm test

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildRoads, getSpeed } from './buildRoads.js'

const BOX = { south: 0, west: 0, north: 0.1, east: 0.1 }

// Creates data in the same shape as OpenStreetMap. One step is 0.01 degrees.
function createData(places, ways) {
  const nodes = Object.entries(places).map(([id, [column, row]]) => ({
    type: 'node',
    id,
    lat: row * 0.01,
    lon: column * 0.01,
  }))
  const elements = ways.map(({ nodes, ...tags }) => ({
    type: 'way',
    nodes: nodes.split(''),
    tags: { highway: 'residential', ...tags },
  }))
  return { elements: [...nodes, ...elements] }
}

const describeRoads = (roads) =>
  roads.map(({ from, to }) => [from, to].sort().join('')).sort()

describe('Building roads', () => {
  // A - B - C
  //     |
  //     D
  const places = { A: [1, 5], B: [2, 5], C: [3, 5], D: [2, 4] }

  it('cuts a road where another road touches it', () => {
    const data = createData(places, [{ nodes: 'ABC' }, { nodes: 'BD' }])
    assert.deepEqual(describeRoads(buildRoads(data, BOX)), ['AB', 'BC', 'BD'])
  })

  it('joins two pieces of the same road', () => {
    const data = createData(places, [{ nodes: 'AB' }, { nodes: 'CB' }])
    assert.deepEqual(describeRoads(buildRoads(data, BOX)), ['AC'])
  })

  it('removes a street that you can enter but not leave', () => {
    const data = createData(places, [
      { nodes: 'ABC' },
      { nodes: 'BD', oneway: 'yes' },
    ])
    assert.deepEqual(describeRoads(buildRoads(data, BOX)), ['AC'])
  })

  it('removes the part of a road that is outside the box', () => {
    const data = createData({ ...places, E: [20, 5] }, [{ nodes: 'ABCE' }])
    assert.deepEqual(describeRoads(buildRoads(data, BOX)), ['AC'])
  })

  it('understands speed limits', () => {
    assert.equal(getSpeed({ maxspeed: '50' }, 'residential'), 50)
    assert.equal(getSpeed({ maxspeed: '20 mph' }, 'residential'), 20 * 1.609)
    assert.equal(getSpeed({ maxspeed: 'walk' }, 'residential'), 30)
    assert.equal(getSpeed({}, 'motorway'), 90)
  })
})
