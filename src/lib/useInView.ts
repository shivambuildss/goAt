import { useEffect, useState, type RefObject } from 'react'

/** True while the element is on screen, or within `margin` of it (CSS margin syntax). */
export function useInView(ref: RefObject<Element | null>, margin = '0px') {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: margin })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [ref, margin])
  return inView
}
