import { useDeferredValue, useMemo } from 'react'
import { formatHour } from '../../city/day.js'
import { CLOSED_TIME } from '../../city/streets.js'
import { findBetterHour, getMinutesPerHour } from '../../city/tripByHour.js'
import { HourPicker } from './HourPicker.jsx'

// The bars show how long the trip from A to B takes at every hour.
export function TripHourPicker({ day, trip }) {
  const { city, hour, hours } = day
  // This plans the trip 24 times. useDeferredValue lets React do that when it
  // has time, so dragging A or B stays smooth.
  const deferredTrip = useDeferredValue(trip)
  const minutesPerHour = useMemo(
    () => getMinutesPerHour(city, hours, deferredTrip),
    [city, hours, deferredTrip],
  )

  const bars = minutesPerHour.map((minutes) => ({
    value: minutes ?? 0,
    className: 'trip-time',
  }))

  return (
    <HourPicker day={day} bars={bars} label="Hour you leave">
      <Advice minutesPerHour={minutesPerHour} hour={hour} />
    </HourPicker>
  )
}

function Advice({ minutesPerHour, hour }) {
  const minutes = minutesPerHour[hour]
  if (minutes === null) return `Calculating the traffic at ${formatHour(hour)}…`
  if (minutes >= CLOSED_TIME / 600) return 'This trip is not possible.'

  const betterHour = findBetterHour(minutesPerHour, hour)
  const saved = Math.round(minutes - minutesPerHour[betterHour])
  return (
    <>
      Leave at {formatHour(hour)}: <strong>{Math.round(minutes)} min</strong>.{' '}
      {saved >= 2
        ? `Leave at ${formatHour(betterHour)} and you save ${saved} min.`
        : 'A good time to leave.'}
    </>
  )
}
