import { useLayoutEffect, useRef } from 'react'
import {
  clearMap,
  drawEdges,
  getExploredColor,
  getMapSize,
} from '../../city/drawing.js'
import { useMap } from './mapContext.js'

const COLOR_STEPS = 40

// Draws which junctions a search has checked, and at the end the route.
// During the animation `checkedCount` grows, and only new roads are drawn.
export function SearchDrawing({ result, checkedCount }) {
  const { city, view, width, theme } = useMap()
  const canvasRef = useRef(null)
  const drawn = useRef({ result: null, view: null, theme: null, count: 0 })

  // useLayoutEffect runs before the browser shows the page. With useEffect you
  // would see an empty map for a moment each time the trip changes.
  useLayoutEffect(() => {
    const context = canvasRef.current.getContext('2d')
    const mustStartOver =
      drawn.current.result !== result ||
      drawn.current.view !== view ||
      drawn.current.theme !== theme ||
      checkedCount < drawn.current.count
    if (mustStartOver) {
      clearMap(context)
      drawn.current = { result, view, theme, count: 0 }
    }

    // Draw in small groups, because every group has its own color.
    const total = result.explored.length
    const groupSize = Math.ceil(total / COLOR_STEPS)
    while (drawn.current.count < checkedCount) {
      const start = drawn.current.count
      const end = Math.min(start + groupSize, checkedCount)
      for (const isFromFinish of [false, true]) {
        const edges = result.explored.filter(
          (edge, index) =>
            index >= start &&
            index < end &&
            Boolean(result.isFromFinish?.[index]) === isFromFinish,
        )
        const color = getExploredColor(context, end / total, isFromFinish)
        drawEdges(context, city, view, edges, { color, width: width / 600 })
      }
      drawn.current.count = end
      if (end === total) {
        const style = { color: 'path', width: width / 170 }
        drawEdges(context, city, view, result.route, style)
      }
    }
  }, [city, view, width, theme, result, checkedCount])

  return <canvas ref={canvasRef} {...getMapSize(city, width)} />
}
