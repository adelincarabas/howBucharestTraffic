import { formatNumber } from '../../city/format.js'
import { SEARCH_SPEEDS } from '../../city/searchSpeeds.js'
import { PlayerControls } from '../PlayerControls.jsx'

// The player under a search. `replay` comes from useSearchReplay.js.
export function SearchPlayer({ replay, totalSteps, onRandomTrip }) {
  return (
    <PlayerControls
      replay={replay}
      totalSteps={totalSteps}
      extraButton={<button onClick={onRandomTrip}>Random trip</button>}
    >
      <SpeedBar speed={replay.speed} onChange={replay.changeSpeed} />
    </PlayerControls>
  )
}

// The slider goes from the first to the last speed in the list.
function SpeedBar({ speed, onChange }) {
  const text = `${formatNumber(speed)} ${speed === 1 ? 'step' : 'steps'} per second`

  return (
    <label className="speed-bar">
      <span className="group-label">Speed</span>
      <input
        type="range"
        min="0"
        max={SEARCH_SPEEDS.length - 1}
        value={SEARCH_SPEEDS.indexOf(speed)}
        aria-valuetext={text}
        onChange={(event) => onChange(SEARCH_SPEEDS[event.target.value])}
      />
      <span className="speed-text">{text}</span>
    </label>
  )
}
