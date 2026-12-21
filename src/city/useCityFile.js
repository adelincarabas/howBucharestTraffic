import { useEffect, useState } from 'react'
import { addLines } from './city.js'
import { loadCityFile } from './loadCityFile.js'

// Returns { file, error }. Both are null while loading.
export function useCityFile(id) {
  const [state, setState] = useState({ file: null, error: null })

  useEffect(() => {
    let isCancelled = false // true when you leave the page while it is loading

    async function load() {
      try {
        const file = addLines(await loadCityFile(id))
        if (!isCancelled) setState({ file, error: null })
      } catch (error) {
        if (!isCancelled) setState({ file: null, error })
      }
    }

    load()
    return () => {
      isCancelled = true
    }
  }, [id])

  return state
}
