import { formatNumber } from '../city/format.js'

// The buttons and the timeline of a replay, see useReplay.js.
// `extraButton` goes next to the buttons, and `children` is for the speed.
export function PlayerControls({ replay, totalSteps, extraButton, children }) {
  const { step, isPlaying, isFinished } = replay
  const handleChange = (event) =>
    replay.goTo(Math.round(Number(event.target.value)))

  return (
    <div className="player">
      <div className="player-buttons">
        <button
          className="play-button"
          onClick={isPlaying ? replay.pause : replay.play}
        >
          {isPlaying ? 'Pause' : isFinished ? 'Play again' : 'Play'}
        </button>
        <button onClick={() => replay.goTo(step - 1)} disabled={step === 0}>
          Back
        </button>
        <button onClick={() => replay.goTo(step + 1)} disabled={isFinished}>
          Step
        </button>
        <button onClick={replay.goToEnd} disabled={isFinished}>
          Skip to end
        </button>
        {extraButton}
      </div>

      {/* Drag the slider to get close, or type the exact step. */}
      <div className="timeline">
        <label className="timeline-text">
          Step
          <input
            type="number"
            min="0"
            max={totalSteps}
            value={step}
            onFocus={replay.pause} // so the number stands still while you type
            onChange={handleChange}
          />
          of {formatNumber(totalSteps)}
        </label>
        <input
          type="range"
          aria-label="Step"
          min="0"
          max={totalSteps}
          value={step}
          onChange={handleChange}
        />
      </div>

      {children}
    </div>
  )
}
