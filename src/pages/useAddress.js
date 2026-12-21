import { useEffect, useState } from 'react'

// Reads the end of the address: "#city/race" becomes ['city', 'race'].
// Because it is part of the address, the back button, refreshing and sharing
// a link all work, without a routing library.
export function useAddress() {
  const [hash, setHash] = useState(window.location.hash)

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', updateHash)
    return () => window.removeEventListener('hashchange', updateHash)
  }, [])

  return hash.slice(1).split('/')
}
