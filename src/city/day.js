// Who drives where, at which hour?

// A typical working day, one line per hour.
//   trips   how many trips start, compared to the busiest hour (1 = busiest)
//   toWork  the part of them that goes from a home to a workplace
//   toHome  the part that goes from a workplace to a home
// All other trips go between two random places.
//
// These numbers are an assumption about a normal day, not measurements.
export const DAY = [
  { trips: 0.05, toWork: 0.1, toHome: 0.6 }, // 00:00
  { trips: 0.03, toWork: 0.1, toHome: 0.6 },
  { trips: 0.02, toWork: 0.1, toHome: 0.5 },
  { trips: 0.02, toWork: 0.3, toHome: 0.3 },
  { trips: 0.05, toWork: 0.6, toHome: 0.1 },
  { trips: 0.15, toWork: 0.7, toHome: 0.05 },
  { trips: 0.42, toWork: 0.75, toHome: 0.05 },
  { trips: 0.82, toWork: 0.8, toHome: 0.05 },
  { trips: 0.93, toWork: 0.75, toHome: 0.05 }, // 08:00
  { trips: 0.72, toWork: 0.55, toHome: 0.1 },
  { trips: 0.52, toWork: 0.3, toHome: 0.2 },
  { trips: 0.5, toWork: 0.2, toHome: 0.25 },
  { trips: 0.54, toWork: 0.2, toHome: 0.3 }, // 12:00
  { trips: 0.55, toWork: 0.2, toHome: 0.35 },
  { trips: 0.6, toWork: 0.15, toHome: 0.45 },
  { trips: 0.72, toWork: 0.1, toHome: 0.55 },
  { trips: 0.88, toWork: 0.05, toHome: 0.7 },
  { trips: 1, toWork: 0.05, toHome: 0.75 }, // 17:00
  { trips: 0.95, toWork: 0.05, toHome: 0.7 },
  { trips: 0.7, toWork: 0.05, toHome: 0.55 },
  { trips: 0.45, toWork: 0.05, toHome: 0.5 },
  { trips: 0.3, toWork: 0.05, toHome: 0.55 },
  { trips: 0.18, toWork: 0.05, toHome: 0.6 },
  { trips: 0.1, toWork: 0.1, toHome: 0.6 },
]

export const TRIPS_IN_BUSIEST_HOUR = 6000

// Returns a function that creates one trip { start, finish } for this hour.
export function createTripPicker(file, hour, random = Math.random) {
  const { toWork, toHome } = DAY[hour]
  const pickHome = createWeightedPicker(file.homes, random)
  const pickJob = createWeightedPicker(file.jobs, random)
  const pickAny = () => (random() < 0.5 ? pickHome() : pickJob())

  return () => {
    const type = random()
    if (type < toWork) return { start: pickHome(), finish: pickJob() }
    if (type < toWork + toHome) return { start: pickJob(), finish: pickHome() }
    return { start: pickAny(), finish: pickAny() }
  }
}

// All trips of one hour. The same hour always gives the same trips. Without
// that, we could not compare a normal day with a day where a street is closed.
export function createTrips(file, hour) {
  const count = Math.round(DAY[hour].trips * TRIPS_IN_BUSIEST_HOUR)
  const pickTrip = createTripPicker(file, hour, createRandom(hour + 1))
  return Array.from({ length: count }, pickTrip)
}

// Picks a junction. One with 200 people is picked twice as often as one with
// 100 people. Think of a long line of all people, ordered by junction: choose
// one position in that line, and look up which junction it belongs to.
function createWeightedPicker(people, random) {
  const lineEnds = [] // for each junction: where do its people end in the line?
  let total = 0
  for (const count of people) {
    total += count
    lineEnds.push(total)
  }

  return () => {
    const position = random() * total
    // Binary search: look in the middle, and throw away the wrong half.
    let low = 0
    let high = lineEnds.length - 1
    while (low < high) {
      const middle = (low + high) >> 1
      if (lineEnds[middle] > position) high = middle
      else low = middle + 1
    }
    return low
  }
}

// Math.random() cannot repeat its numbers. This one gives the same sequence
// for the same seed. (A well-known small algorithm called "mulberry32".)
function createRandom(seed) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

// 8 -> "08:00"
export function formatHour(hour) {
  return `${String(hour).padStart(2, '0')}:00`
}
