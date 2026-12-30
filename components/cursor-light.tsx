'use client'

import { useEffect, useRef } from 'react'

/** A soft light behind the text that follows the mouse. Not shown on touch screens. */
export default function CursorLight() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const light = ref.current
    if (!light) return

    let frame = 0
    let x = 0
    let y = 0

    const draw = () => {
      frame = 0
      light.style.transform = `translate3d(${x}px, ${y}px, 0)`
      light.style.opacity = '1'
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      x = event.clientX
      y = event.clientY
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const leave = () => {
      cancelAnimationFrame(frame)
      frame = 0
      light.style.opacity = '0'
    }

    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return <div ref={ref} className="cursor-light" aria-hidden />
}
