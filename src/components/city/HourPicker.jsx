import { useEffect, useEffectEvent, useState } from 'react'
import { formatHour } from '../../city/day.js'

const SECONDS_PER_HOUR = 2.5 // while the day is playing

// 24 bars, one for each hour. Click one, or drag over them.
//
// `bars` has 24 items { value, className }: how high the bar is, and its color.
// `isMain` gives the play button more attention.
export function HourPicker({ day, bars, label, isMain = false, children }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const highest = Math.max(1, ...bars.map(({ value }) => value))

  // "Play the day" goes to the next hour every few seconds. When that hour is
  // still being calculated, it waits: this runs again as soon as it is ready.
  const nextHour = (day.hour + 1) % 24
  const isNextReady = Boolean(day.hours[nextHour])
  const goToNextHour = useEffectEvent(() => day.setHour(nextHour))
  useEffect(() => {
    if (!isPlaying || !isNextReady) return
    const timer = setTimeout(goToNextHour, SECONDS_PER_HOUR * 1000)
    return () => clearTimeout(timer)
  }, [isPlaying, isNextReady, nextHour])

  return (
    <div className="hour-picker">
      <div className="hour-picker-text">
        <p>{children}</p>
        <button
          className={isMain ? 'play-button' : ''}
          onClick={() => setIsPlaying(!isPlaying)}
        >
          {isPlaying ? 'Stop the day' : 'Play the day'}
        </button>
      </div>
      <div className="hours">
        {bars.map(({ value, className }, hour) => {
          const height = `${(value / highest) * 100}%`
          const isBusy = day.rounds[hour] !== undefined
          return (
            <div key={hour} className={hour === day.hour ? 'selected' : ''}>
              <span className="hour-bar">
                <span className={`fill ${className}`} style={{ height }} />
                {isBusy && <HourBubble bottom={height} />}
              </span>
              <span className="hour-name">{hour}</span>
            </div>
          )
        })}
        {/* An invisible slider on top of the bars. That way clicking, dragging,
            touching and the arrow keys all work without any extra code. */}
        <input
          type="range"
          min="0"
          max="23"
          value={day.hour}
          aria-label={label}
          aria-valuetext={formatHour(day.hour)}
          onChange={(event) => {
            setIsPlaying(false)
            day.setHour(Number(event.target.value))
          }}
        />
      </div>
    </div>
  )
}

// Three waiting dots above a bar: this hour is being calculated right now.
function HourBubble({ bottom }) {
  return (
    <span
      className="hour-bubble"
      style={{ bottom: `calc(${bottom} + 6px)` }}
      aria-hidden="true"
    >
      <i />
      <i />
      <i />
    </span>
  )
}
