import { useEffect, useState } from 'react'
import { prefersLessMotion } from './prefersLessMotion.js'

// `step` is limited to the number of steps, so this always means "the last
// one", also when something changes and there are suddenly more or fewer steps.
const LAST_STEP = Infinity

// Works like a video player, but for algorithm steps.
//
// The algorithm has already finished before the replay starts. All this hook
// does is count from 0 up to `totalSteps`. Pausing, stepping back and
// jumping around are easy, because they only change that one number.
export function useReplay(
  totalSteps,
  stepsPerSecond,
  { startsByItself = false } = {},
) {
  const [requestedStep, setRequestedStep] = useState(
    startsByItself && prefersLessMotion() ? LAST_STEP : 0,
  )
  const [wantsToPlay, setWantsToPlay] = useState(startsByItself)

  const step = Math.min(requestedStep, totalSteps)
  const isFinished = step === totalSteps
  const isPlaying = wantsToPlay && !isFinished

  // A screen shows about 60 pictures per second. So when the replay is slow
  // most pictures add no step, and when it is fast they add many at once.
  useEffect(() => {
    if (!isPlaying) return
    let lastTime = null
    let stepsToDo = 0 // can be 0.3, then the step happens a bit later

    let frame = requestAnimationFrame(function update(now) {
      // The browser stops calling this while you look at another tab. Without
      // the limit, the replay would jump ahead when you come back.
      const seconds = Math.min(0.1, (now - (lastTime ?? now)) / 1000)
      lastTime = now
      stepsToDo += seconds * stepsPerSecond

      const newSteps = Math.floor(stepsToDo)
      stepsToDo -= newSteps
      if (newSteps > 0) {
        setRequestedStep((oldStep) =>
          oldStep + newSteps < totalSteps ? oldStep + newSteps : LAST_STEP,
        )
      }
      frame = requestAnimationFrame(update)
    })
    return () => cancelAnimationFrame(frame)
  }, [isPlaying, totalSteps, stepsPerSecond])

  function play() {
    if (isFinished) setRequestedStep(0) // start again from the beginning
    setWantsToPlay(true)
  }

  // For when nobody pressed Play, but there is something new to see.
  function playFromStart() {
    setRequestedStep(prefersLessMotion() ? LAST_STEP : 0)
    setWantsToPlay(true)
  }

  function pause() {
    setWantsToPlay(false)
  }

  function goTo(newStep) {
    setWantsToPlay(false)
    setRequestedStep(newStep < totalSteps ? Math.max(0, newStep) : LAST_STEP)
  }

  function goToEnd() {
    goTo(LAST_STEP)
  }

  return {
    step,
    isPlaying,
    isFinished,
    play,
    playFromStart,
    pause,
    goTo,
    goToEnd,
  }
}
