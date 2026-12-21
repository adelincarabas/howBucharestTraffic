// The three algorithms you can choose from, with the text shown on screen.

import { formatTravelTime } from './format.js'
import { aStar, dijkstra, estimateTime } from './searchRoads.js'
import { searchShortcuts } from './searchShortcuts.js'

// Dijkstra and A* share this loop. Only one line is different: which junction
// to take next. The names are the same as in searchRoads.js.
function writePseudocode(takeLine) {
  return [
    { text: 'toExplore = [A]' },
    { text: 'while toExplore is not empty:' },
    { text: `  current = ${takeLine}`, isKeyLine: true, colors: ['from-a'] },
    { text: '  if current is B: stop' },
    { text: '  for each road leaving current:' },
    { text: '    newTime = time to current + road' },
    { text: '    if newTime is faster than before:' },
    { text: '      remember newTime and this road' },
    { text: '      add neighbor to toExplore' },
    { text: 'route = remembered roads, B back to A', colors: ['route'] },
  ]
}

// The names are the same as in searchShortcuts.js.
const SHORTCUTS_PSEUDOCODE = [
  { text: '# once, before anyone asks', isComment: true },
  { text: 'sort the junctions by importance' },
  { text: 'add shortcuts that skip unimportant ones' },
  { text: '# for every trip', isComment: true },
  { text: 'toExplore = one list from A, one from B' },
  { text: 'repeat:' },
  { text: '  current = lowest time, on either side', colors: ['from-a', 'from-b'] },
  { text: '  if current is slower than bestTime: stop' },
  { text: '  if the other side was here too:' },
  { text: '    maybe this is the new bestTime' },
  { text: '  for each road or shortcut at current:' },
  { text: '    if it leads to a more important one:', isKeyLine: true },
  { text: '      if that is faster than before:' },
  { text: '        remember it, add it to toExplore' },
  { text: 'route = replace shortcuts by real roads', colors: ['route'] },
]

// `explainStep` tells why it took this junction. It gets the junction from
// searchStep.js.
export const RACERS = [
  {
    id: 'dijkstra',
    name: 'Dijkstra',
    idea: 'Checks everything nearby first, in every direction. It is always right, but it looks at a lot of streets that have nothing to do with your trip.',
    pseudocode: writePseudocode('fastest to reach from A'),
    keyPoint: 'It always takes the junction that is closest to A in time. That is why it grows in all directions.',
    search: dijkstra,
    explainStep: ({ time }) =>
      `${formatTravelTime(time)} from A. Nothing else on the list is closer.`,
  },
  {
    id: 'aStar',
    name: 'A*',
    idea: 'Like Dijkstra, but it prefers junctions that are closer to B. That helps, but it still has to check large parts of the city.',
    pseudocode: writePseudocode('lowest time + estimate to B'),
    keyPoint: 'Only this line is different from Dijkstra. The estimate is a straight line to B, driven at top speed.',
    search: aStar,
    explainStep: ({ time, junction }, city, trip) => {
      const estimate = estimateTime(city, junction, trip.finish)
      return `${formatTravelTime(time)} from A + at least ${formatTravelTime(estimate)} to B. The lowest total on the list.`
    },
  },
  {
    id: 'shortcuts',
    name: 'Contraction hierarchies',
    idea: 'Uses shortcuts that were prepared in advance. It starts at A (green) and at B (orange) at the same time, and quickly climbs from small streets to the main roads.',
    pseudocode: SHORTCUTS_PSEUDOCODE,
    keyPoint: 'This line skips almost the whole city. Small streets are only checked close to A and B.',
    search: searchShortcuts,
    explainStep: ({ time, isFromFinish }) =>
      isFromFinish
        ? `${formatTravelTime(time)} to B. The lowest time on both lists.`
        : `${formatTravelTime(time)} from A. The lowest time on both lists.`,
  },
]

// JavaScript gets faster after running the same code for a while. Without a
// warm-up, whoever is measured first would look much slower than it is.
export function measureMilliseconds(task) {
  repeatFor(15, task) // warm-up, we ignore this result
  return repeatFor(15, task)
}

// One fast search is too short for the browser's clock, so repeat it for some
// milliseconds and return the average.
function repeatFor(milliseconds, task) {
  const startTime = performance.now()
  let elapsed = 0
  let repeats = 0
  while (elapsed < milliseconds) {
    task()
    repeats++
    elapsed = performance.now() - startTime
  }
  return elapsed / repeats
}
