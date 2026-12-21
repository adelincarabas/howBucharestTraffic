// Run these with: npm test

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createBoard,
  isSamePlace,
  mapCells,
  moveMarker,
} from '../board/board.js'
import {
  addExample,
  addMaze,
  addRandomMud,
  addRandomWalls,
} from '../board/patterns.js'
import { getEntryCost, getNeighbors } from './helpers.js'
import { ALGORITHMS } from './index.js'

function run(id, board) {
  const { grid, start, finish } = board
  const algorithm = ALGORITHMS.find((candidate) => candidate.id === id)
  return algorithm.run(
    grid,
    grid[start.row][start.column],
    grid[finish.row][finish.column],
  )
}

// The start is free. Every cell after it has to be paid for.
function getCost(path) {
  return path.slice(1).reduce((sum, cell) => sum + getEntryCost(cell), 0)
}

// A slow but very simple way to find the cheapest cost, used to check the
// others: keep improving every cell until nothing changes anymore.
function findCheapestCostSlowly({ grid, start, finish }, getCellCost) {
  const cells = grid.flat().filter((cell) => cell.type !== 'wall')
  const cost = new Map(cells.map((cell) => [cell, Infinity]))
  cost.set(grid[start.row][start.column], 0)

  let changed = true
  while (changed) {
    changed = false
    for (const cell of cells) {
      for (const neighbor of getNeighbors(grid, cell)) {
        const newCost = cost.get(cell) + getCellCost(neighbor)
        if (newCost < cost.get(neighbor)) {
          cost.set(neighbor, newCost)
          changed = true
        }
      }
    }
  }
  return cost.get(grid[finish.row][finish.column])
}

function createRandomBoard() {
  return addRandomMud(addRandomWalls(createBoard('small')))
}

const randomBoards = Array.from({ length: 60 }, createRandomBoard)

for (const { id, name } of ALGORITHMS) {
  describe(name, () => {
    it('finds a connected path whenever one exists', () => {
      for (const board of randomBoards) {
        const { path } = run(id, board)
        const isPossible = findCheapestCostSlowly(board, () => 1) < Infinity
        assert.equal(path.length > 0, isPossible)
        if (!isPossible) continue

        assert.ok(isSamePlace(path[0], board.start))
        assert.ok(isSamePlace(path.at(-1), board.finish))
        for (let index = 1; index < path.length; index++) {
          const neighbors = getNeighbors(board.grid, path[index - 1])
          assert.ok(neighbors.includes(path[index]))
        }
      }
    })

    it('explores each cell at most once', () => {
      for (const board of randomBoards) {
        const explored = run(id, board).steps.map((step) => step.current)
        assert.equal(new Set(explored).size, explored.length)
      }
    })

    it('returns an empty path when a wall blocks the way', () => {
      const board = mapCells(createBoard('small'), (cell) =>
        cell.column === 9 ? 'wall' : 'empty',
      )
      assert.deepEqual(run(id, board).path, [])
    })
  })
}

describe('Comparing the algorithms', () => {
  it('BFS finds the path with the fewest steps', () => {
    for (const board of randomBoards) {
      const fewestSteps = findCheapestCostSlowly(board, () => 1)
      if (fewestSteps === Infinity) continue
      assert.equal(run('bfs', board).path.length - 1, fewestSteps)
    }
  })

  it('Dijkstra and A* find the cheapest path', () => {
    for (const board of randomBoards) {
      const cheapest = findCheapestCostSlowly(board, getEntryCost)
      if (cheapest === Infinity) continue
      assert.equal(getCost(run('dijkstra', board).path), cheapest)
      assert.equal(getCost(run('aStar', board).path), cheapest)
    }
  })

  for (const size of ['small', 'large']) {
    it(`the ${size} example board shows how they differ`, () => {
      const board = addExample(createBoard(size))
      const costOf = (id) => getCost(run(id, board).path)
      const exploredBy = (id) => run(id, board).steps.length

      assert.ok(costOf('dijkstra') < costOf('bfs')) // BFS walks through mud
      assert.ok(costOf('dijkstra') < costOf('greedy')) // Greedy is tricked
      assert.equal(costOf('dijkstra'), costOf('aStar'))
      assert.ok(exploredBy('aStar') < exploredBy('dijkstra'))
    })
  }
})

describe('Maze', () => {
  it('can always be solved, wherever the start and finish are', () => {
    const randomPlace = () => ({
      row: Math.floor(Math.random() * 9),
      column: Math.floor(Math.random() * 19),
    })
    for (let count = 0; count < 300; count++) {
      let board = createBoard('small')
      board = moveMarker(board, 'start', randomPlace())
      board = moveMarker(board, 'finish', randomPlace())
      assert.ok(run('bfs', addMaze(board)).path.length > 0)
    }
  })
})
