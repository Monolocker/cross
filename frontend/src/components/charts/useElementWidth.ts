import { useEffect, useRef, useState } from 'react'

// The rendered width of an element, kept current with a ResizeObserver.
// Charts draw in real pixels at that width, so their text and 2px lines
// stay crisp instead of being scaled by an SVG viewBox.
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (element === null) return
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry.contentRect.width))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, width }
}
