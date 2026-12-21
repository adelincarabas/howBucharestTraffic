import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { createCity } from './city.js'
import { DAY } from './day.js'

// Simulates 24 hours of traffic, and does it again when you close a street.
// `file` is the map file.
export function useDay(file) {
  const [hour, setHour] = useState(8)
  const [closedStreets, setClosedStreets] = useState([]) // [{ name, roads }]
  const closedRoads = useMemo(
    () => closedStreets.flatMap(({ roads }) => roads),
    [closedStreets],
  )
  const hasClosedStreets = closedRoads.length > 0

  const normalDay = useSimulation({
    cityId: file.id,
    closedRoads: NO_ROADS,
    selectedHour: hour,
    isEnabled: true,
  })
  const detourDay = useSimulation({
    cityId: file.id,
    closedRoads,
    selectedHour: hour,
    normalHours: normalDay.hours,
    isEnabled: hasClosedStreets,
  })

  const normal = normalDay.hours[hour]
  const detour = hasClosedStreets ? detourDay.hours[hour] : undefined
  // Until this hour is ready, show the next best thing: the day without closed
  // streets, or else a city without jams.
  const result = detour ?? normal
  const city = useMemo(() => createCity(file, result), [file, result])

  return {
    city,
    hour,
    setHour,
    // The results of this hour: a normal day, and a day with closed streets.
    // undefined = not ready, or no street is closed.
    normal,
    detour,
    // The whole day: `hours` has 24 results, and `rounds` shows which hours are
    // being calculated right now. See useSimulation.
    ...(hasClosedStreets ? detourDay : normalDay),
    isUpdating: hasClosedStreets && !detour,
    closedStreets,
    closedRoads,
    closeStreet: (street) => setClosedStreets([...closedStreets, street]),
    openStreet: (street) =>
      setClosedStreets(closedStreets.filter((other) => other !== street)),
  }
}

const NO_ROADS = []
const NOTHING = DAY.map(() => undefined)
const EMPTY_DAY = { hours: NOTHING, rounds: NOTHING }

// Returns two arrays with 24 items, which change while the workers are busy:
//   hours   the results, or undefined when an hour is not ready
//   rounds  how many rounds are done for the hours that are being calculated,
//           and undefined for all others
function useSimulation({
  cityId,
  closedRoads,
  selectedHour,
  normalHours,
  isEnabled,
}) {
  const [state, setState] = useState({ closedRoads: null, day: EMPTY_DAY })

  // The hour you are looking at comes first, then the hours around it.
  // useEffectEvent: always read the latest selected hour, but do not start all
  // over again when it changes.
  const chooseNextHour = useEffectEvent((waiting) =>
    waiting.reduce((best, hour) =>
      Math.abs(hour - selectedHour) < Math.abs(best - selectedHour)
        ? hour
        : best,
    ),
  )
  const getNormal = useEffectEvent((hour) => normalHours?.[hour])

  useEffect(() => {
    if (!isEnabled) return
    const waiting = new Set(DAY.keys())

    function giveNextHour(worker) {
      if (waiting.size === 0) return worker.terminate()
      const hour = chooseNextHour([...waiting])
      waiting.delete(hour)
      const normal = getNormal(hour)
      worker.postMessage({ cityId, closedRoads, hour, normal })
      changeHour(hour, { round: 0 })
    }

    function changeHour(hour, { round, result }) {
      setState((old) => {
        const day = old.closedRoads === closedRoads ? old.day : EMPTY_DAY
        const hours = result ? day.hours.with(hour, result) : day.hours
        const rounds = day.rounds.with(hour, round)
        return { closedRoads, day: { hours, rounds } }
      })
    }

    const workers = createWorkers((worker, message) => {
      changeHour(message.hour, message)
      if (message.result) giveNextHour(worker)
    })
    workers.forEach(giveNextHour)
    return () => workers.forEach((worker) => worker.terminate())
  }, [cityId, closedRoads, isEnabled])

  // Results that belong to other closed streets are not useful anymore.
  return state.closedRoads === closedRoads ? state.day : EMPTY_DAY
}

// Several workers calculate different hours at the same time. We use at most
// half of the processor, so the rest of the computer stays fast.
function createWorkers(onMessage) {
  const halfOfProcessor = Math.floor(navigator.hardwareConcurrency / 2)
  const count = Math.min(6, Math.max(1, halfOfProcessor))

  return Array.from({ length: count }, () => {
    // Keep `new URL` inside `new Worker`. Vite looks for exactly this, and
    // otherwise the worker is missing in the real build.
    const worker = new Worker(new URL('./dayWorker.js', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = ({ data }) => onMessage(worker, data)
    return worker
  })
}
