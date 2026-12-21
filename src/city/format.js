// 12345.6 -> "12,346"
export function formatNumber(number) {
  return Math.round(number).toLocaleString('en-US')
}

// 12.34 -> "12.3 ms", 0.123 -> "0.12 ms"
export function formatMilliseconds(milliseconds) {
  return `${milliseconds.toFixed(milliseconds < 1 ? 2 : 1)} ms`
}

// 0.642 -> "0.6 seconds", 14.2 -> "14 seconds"
export function formatSeconds(seconds) {
  return `${seconds.toFixed(seconds < 10 ? 1 : 0)} seconds`
}

// Travel times are in tenths of a second. 700 -> "1 min 10 s", 250 -> "25 s"
export function formatTravelTime(time) {
  const seconds = Math.round(time / 10)
  const minutes = Math.floor(seconds / 60)
  return minutes === 0 ? `${seconds} s` : `${minutes} min ${seconds % 60} s`
}
