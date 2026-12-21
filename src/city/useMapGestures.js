import { useEffect, useRef } from 'react'
import { getPosition, getVisibleArea, moveView, zoomView } from './view.js'

const DRAG_DISTANCE = 5 // pixels. Less than this is a click, not a drag.

// Mouse wheel, dragging and pinching with two fingers.
// Returns the event handlers for the map element.
export function useMapGestures({ mapRef, city, view, onViewChange, onPick }) {
  const pointers = useRef(new Map()) // every finger or mouse on the map
  const hasMoved = useRef(false)

  // React cannot stop the page from scrolling in its own onWheel, so we have
  // to add this listener ourselves.
  useEffect(() => {
    const map = mapRef.current
    function handleWheel(event) {
      const isZoomingOut = event.deltaY > 0
      // Nothing left to zoom out? Then let the page scroll normally.
      if (isZoomingOut && view.zoom === 1) return
      event.preventDefault()
      const factor = Math.exp(-event.deltaY * 0.002)
      // `old` is the newest view. Several wheel events can arrive before React
      // renders again, and then `view` is already out of date.
      onViewChange((old) => {
        const point = getPosition(map, city, old, event)
        return zoomView(city, old, point, factor)
      })
    }
    map.addEventListener('wheel', handleWheel, { passive: false })
    return () => map.removeEventListener('wheel', handleWheel)
  }, [mapRef, city, view.zoom, onViewChange])

  function handlePointerDown(event) {
    if (event.button !== 0) return
    hasMoved.current = pointers.current.size > 0 // a second finger is no click
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
    })
  }

  function handlePointerMove(event) {
    const pointer = pointers.current.get(event.pointerId)
    if (!pointer) return

    const distance = Math.hypot(
      event.clientX - pointer.startX,
      event.clientY - pointer.startY,
    )
    if (!hasMoved.current && distance < DRAG_DISTANCE) return
    if (!hasMoved.current) {
      hasMoved.current = true
      // Keep receiving events when the mouse leaves the map while dragging.
      mapRef.current.setPointerCapture(event.pointerId)
    }

    const before = { ...pointer }
    pointer.x = event.clientX
    pointer.y = event.clientY

    const others = [...pointers.current.values()].filter(
      (other) => other !== pointer,
    )
    if (others.length === 0) dragMap(before, pointer)
    else pinchMap(before, pointer, others[0])
  }

  function dragMap(before, after) {
    const box = mapRef.current.getBoundingClientRect()
    onViewChange((old) => {
      const metersPerPixel = getVisibleArea(city, old).width / box.width
      return moveView(
        city,
        old,
        (before.x - after.x) * metersPerPixel,
        (before.y - after.y) * metersPerPixel,
      )
    })
  }

  // When the distance between two fingers doubles, zoom in two times.
  function pinchMap(before, after, other) {
    const oldDistance = Math.hypot(before.x - other.x, before.y - other.y)
    const newDistance = Math.hypot(after.x - other.x, after.y - other.y)
    if (oldDistance === 0 || newDistance === 0) return
    const middle = {
      clientX: (after.x + other.x) / 2,
      clientY: (after.y + other.y) / 2,
    }
    onViewChange((old) => {
      const point = getPosition(mapRef.current, city, old, middle)
      return zoomView(city, old, point, newDistance / oldDistance)
    })
  }

  function handlePointerUp(event) {
    const isClick = pointers.current.has(event.pointerId) && !hasMoved.current
    pointers.current.delete(event.pointerId)
    if (isClick) onPick?.(getPosition(mapRef.current, city, view, event))
  }

  function handlePointerCancel(event) {
    pointers.current.delete(event.pointerId)
  }

  return {
    isDragging: () => pointers.current.size > 0 && hasMoved.current,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
    },
  }
}
