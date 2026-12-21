import { useState } from 'react'
import { useReplay } from '../replay/useReplay.js'
import { pickSpeed } from './searchSpeeds.js'

const READABLE_SPEED = 5 // junctions per second

// The same replay as on the "Learn" page, where one step is one junction. It
// starts by itself, and you can choose any speed.
export function useSearchReplay(totalSteps) {
  // Until you touch the speed bar, every search gets a speed that fits.
  const [chosenSpeed, setChosenSpeed] = useState(null)
  const speed = chosenSpeed ?? pickSpeed(totalSteps)
  const replay = useReplay(totalSteps, speed, { startsByItself: true })
  const { step, isPlaying, isFinished } = replay

  return {
    ...replay,
    speed,
    changeSpeed: setChosenSpeed,
    isStopped: !isPlaying && !isFinished,
    // Is it slow enough to say something about every single junction?
    isReadable:
      step > 0 && !isFinished && (!isPlaying || speed <= READABLE_SPEED),
  }
}
