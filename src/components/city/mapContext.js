import { createContext, useContext } from 'react'

// Every layer of a map needs to know the same things. CityMap provides them.
export const MapContext = createContext(null)

// Returns { city, view, width, theme }. See view.js for what a view is.
// Every drawing has to start over when the theme changes, because the colors on
// a canvas do not change by themselves.
export function useMap() {
  return useContext(MapContext)
}
