import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { money } from '../theme'

interface Props {
  value: number
  currency?: string
  className?: string
  duration?: number
}

export default function AnimatedMoney({ value, currency, className, duration = 500 }: Props) {
  const animation = useStore((s) => s.config.animation)
  const curRef = useRef(value)
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    if (!animation) {
      curRef.current = value
      setDisplay(value)
      return
    }
    const from = curRef.current
    const to = value
    if (from === to) return
    const start = performance.now()
    let raf = 0
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      const cur = from + (to - from) * eased
      curRef.current = cur
      setDisplay(cur)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, animation, duration])

  return <span className={className}>{money(display, currency)}</span>
}
