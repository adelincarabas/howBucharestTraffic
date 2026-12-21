import { openShortcut } from './city.js'

// What did a search do at one step? Step 1 is the first junction it checked.
//
// Returns:
//   junction      the junction it checked
//   time          how long it takes to drive between A (or B) and here
//   isFromFinish  true when the side that started at B found it
//   roads         the fastest way between A (or B) and here
//   streetName    where this is, or undefined for a street without a name
export function getSearchStep(city, trip, result, step) {
  const { explored, exploredTimes, isFromFinish = [] } = result
  const last = step - 1
  const isFinishSide = Boolean(isFromFinish[last])

  // The side of A follows roads forward. The side of B follows them backward,
  // so there every road ends closer to B.
  const { from, to } = city.edges
  const begin = isFinishSide ? trip.finish : trip.start
  const closeEnd = isFinishSide ? to : from
  const farEnd = isFinishSide ? from : to

  const junction = explored[last] === -1 ? begin : farEnd[explored[last]]

  // Walk back to where this side began. The junction before this one was always
  // checked earlier, so going through the list once is enough.
  const edges = []
  let current = junction
  for (let index = last; index >= 0; index--) {
    const edge = explored[index]
    const isSameSide = Boolean(isFromFinish[index]) === isFinishSide
    if (!isSameSide || farEnd[edge] !== current) continue
    edges.push(edge)
    current = closeEnd[edge]
  }

  // A shortcut stands for many roads. The one at this junction is the last one
  // for the side of A, and the first one for the side of B.
  const lastRoads = edges.length > 0 ? openShortcut(city, edges[0]) : []
  const roadHere = city.edges.road[lastRoads.at(isFinishSide ? 0 : -1)]

  return {
    junction,
    time: exploredTimes[last],
    isFromFinish: isFinishSide,
    roads: edges
      .flatMap((edge) => openShortcut(city, edge))
      .map((edge) => city.edges.road[edge]),
    streetName: city.streetNames[city.roads.name[roadHere]],
  }
}
