import { useEffect, useRef, useState } from 'react'

/**
 * Whether the viewer has asked for reduced motion or the browser lacks
 * `IntersectionObserver`. In both cases content must be visible immediately.
 */
function shouldRevealImmediately(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    typeof IntersectionObserver === 'undefined'
  )
}

/**
 * Scroll-reveal: adds `is-visible` once the element enters the viewport.
 * Respects `prefers-reduced-motion` by revealing immediately.
 */
export function useReveal<T extends HTMLElement = HTMLElement>(threshold = 0.15) {
  const ref = useRef<T | null>(null)
  const [visible, setVisible] = useState(shouldRevealImmediately)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    // Already visible on first render — no observer needed.
    if (shouldRevealImmediately()) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold, rootMargin: '0px 0px -8% 0px' },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [threshold])

  return { ref, visible }
}
