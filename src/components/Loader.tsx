import { useEffect, useState } from 'react'
import { brand } from '../config'

/** Black cover with a thin line that fills while the scene loads. */
export function Loader({ ready, progress }: { ready: boolean; progress: number }) {
  const [gone, setGone] = useState(false)

  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => setGone(true), 1000)
    return () => clearTimeout(timer)
  }, [ready])

  if (gone) return null
  // Always show some movement, even when there is no file to download
  const filled = ready ? 1 : Math.max(0.25, progress * 0.9)

  return (
    <div
      role="status"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-bg transition-opacity delay-200 duration-700 ${ready ? 'pointer-events-none opacity-0' : ''}`}
    >
      <span className="text-3xl font-semibold tracking-[-0.05em]" aria-hidden="true">
        {brand.name}
      </span>
      <span className="h-px w-40 overflow-hidden bg-white/15" aria-hidden="true">
        <span
          className="block h-full origin-left bg-fg transition-transform duration-500 ease-out"
          style={{ transform: `scaleX(${filled})` }}
        />
      </span>
      <span className="sr-only">Loading</span>
    </div>
  )
}
