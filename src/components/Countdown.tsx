import { useEffect, useState } from 'react'
import { BRAND } from '@/config'

const NUMS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

/** One digit = a column 0–9 that rolls vertically to its value. */
function Digit({ value }: { value: number }) {
  return (
    <span className="digit" aria-hidden="true">
      <span className="digit__col" style={{ transform: `translateY(${-value * 10}%)` }}>
        {NUMS.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </span>
    </span>
  )
}

function Unit({ value, digits, label }: { value: number; digits: number; label: string }) {
  const str = String(Math.min(value, 10 ** digits - 1)).padStart(digits, '0')
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="face-block block text-[clamp(28px,3.8vw,58px)] text-bone">
        {[...str].map((ch, i) => (
          <Digit key={i} value={Number(ch)} />
        ))}
      </span>
      <span className="meta">{label}</span>
    </div>
  )
}

function remaining(target: number) {
  const ms = Math.max(0, target - Date.now())
  const s = Math.floor(ms / 1000)
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60, over: ms <= 0 }
}

/** Real-time countdown to BRAND.releaseISO with kinetic (rolling) digits. */
export function Countdown() {
  const target = new Date(BRAND.releaseISO).getTime()
  const [t, setT] = useState(() => remaining(target))

  useEffect(() => {
    const id = window.setInterval(() => setT(remaining(target)), 1000)
    return () => window.clearInterval(id)
  }, [target])

  if (t.over) {
    return (
      <p className="phrase text-rim" role="status">
        He reigns. Now.
      </p>
    )
  }

  return (
    <div
      className="flex items-start gap-[clamp(14px,2.4vw,40px)]"
      role="timer"
      aria-label={`${t.d} days, ${t.h} hours and ${t.m} minutes until ${BRAND.releaseLabel}`}
    >
      <Unit value={t.d} digits={3} label="Days" />
      <Unit value={t.h} digits={2} label="Hours" />
      <Unit value={t.m} digits={2} label="Min" />
      <Unit value={t.s} digits={2} label="Sec" />
    </div>
  )
}
