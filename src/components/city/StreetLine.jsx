import { getVisibleArea } from '../../city/view.js'
import { useMap } from './mapContext.js'

// Highlights some roads on the map, for example a closed street.
// This is SVG, where 1 unit = 1 meter. Good for a few lines, too slow for all.
export function StreetLine({ roads, className }) {
  const { city, view } = useMap()
  const { x, y, width, height } = getVisibleArea(city, view)

  const path = roads
    .map((road) => {
      const points = []
      const line = city.lines[road]
      for (let index = 0; index < line.length; index += 2) {
        points.push(`${line[index]} ${line[index + 1]}`)
      }
      return `M${points.join('L')}`
    })
    .join('')

  return (
    <svg
      className={`street-line ${className}`}
      viewBox={`${x} ${y} ${width} ${height}`}
    >
      <path d={path} />
    </svg>
  )
}
