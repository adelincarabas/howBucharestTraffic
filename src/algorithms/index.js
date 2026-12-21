// The list of algorithms the app knows about, with the text shown on screen.
// To add your own algorithm: write it in a new file, then add it to this list.

import { aStar } from './aStar.js'
import { bfs } from './bfs.js'
import { dfs } from './dfs.js'
import { dijkstra } from './dijkstra.js'
import { greedy } from './greedy.js'
import { estimateDistance } from './helpers.js'

// All five algorithms share this loop. Only two lines are different:
// which cell to take next, and when a neighbor is worth adding.
function writePseudocode(takeLine, checkLine) {
  return [
    { text: 'toExplore = [A]' },
    { text: 'while toExplore is not empty:' },
    { text: `  current = ${takeLine}`, isKeyLine: true },
    { text: '  if current is B: stop' },
    { text: '  for each neighbor of current:' },
    { text: `    if ${checkLine}:` },
    { text: '      neighbor.cameFrom = current' },
    { text: '      add neighbor to toExplore' },
  ]
}

export const ALGORITHMS = [
  {
    id: 'bfs',
    name: 'Breadth-first search',
    shortName: 'BFS',
    run: bfs,
    idea: 'Explore in rings around A. Everything 1 step away, then everything 2 steps away, and so on.',
    pseudocode: writePseudocode('the oldest cell', 'neighbor is new'),
    takes: 'oldest',
    listType: 'a queue: first in, first out',
    explainChoice: () => 'it has waited the longest',
    numberMeaning: 'the order in which cells were explored',
    shortestPath: 'Yes, in number of steps',
    noticesMud: 'No',
  },
  {
    id: 'dfs',
    name: 'Depth-first search',
    shortName: 'DFS',
    run: dfs,
    idea: 'Follow one route as far as it goes. When stuck, go back to the last place with another option.',
    pseudocode: writePseudocode('the newest cell', 'neighbor is unexplored'),
    takes: 'newest',
    listType: 'a stack: last in, first out',
    explainChoice: () => 'it was added last',
    numberMeaning: 'the order in which cells were explored',
    shortestPath: 'No, it takes the first path it finds',
    noticesMud: 'No',
  },
  {
    id: 'dijkstra',
    name: "Dijkstra's algorithm",
    shortName: 'Dijkstra',
    run: dijkstra,
    idea: 'Like BFS, but it counts cost instead of steps. Mud costs 5, so it expands more slowly there.',
    pseudocode: writePseudocode(
      'lowest cost so far',
      'neighbor is new or cheaper',
    ),
    takes: 'lowest',
    listType: 'a priority queue: lowest cost first',
    explainChoice: ({ score }) => `it is the cheapest to reach (cost ${score})`,
    numberMeaning: 'the cost to get there from A',
    shortestPath: 'Yes, always the cheapest',
    noticesMud: 'Yes',
  },
  {
    id: 'greedy',
    name: 'Greedy best-first search',
    shortName: 'Greedy',
    run: greedy,
    idea: 'Run toward B. It only looks at how far away B seems, so walls and mud can trick it.',
    pseudocode: writePseudocode('lowest estimate to B', 'neighbor is new'),
    takes: 'lowest',
    listType: 'a priority queue: closest to B first',
    explainChoice: ({ score }) => `it looks closest to B (about ${score} away)`,
    numberMeaning: 'the estimated distance to B',
    shortestPath: 'No, it can be tricked',
    noticesMud: 'No',
  },
  {
    id: 'aStar',
    name: 'A* search',
    shortName: 'A*',
    run: aStar,
    idea: 'Dijkstra with a sense of direction. It adds the cost so far to the estimated distance left.',
    pseudocode: writePseudocode(
      'lowest cost + estimate',
      'neighbor is new or cheaper',
    ),
    takes: 'lowest',
    listType: 'a priority queue: lowest total first',
    explainChoice: ({ score, cell, finish }) => {
      const estimate = estimateDistance(cell, finish)
      return `it has the lowest total (${score - estimate} so far + ${estimate} to go = ${score})`
    },
    numberMeaning: 'cost so far + estimated distance to B',
    shortestPath: 'Yes, always the cheapest',
    noticesMud: 'Yes',
  },
]
