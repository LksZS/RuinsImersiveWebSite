/** The SOVRAN sigil: a broken thorned halo, the seam, three spires. */
export function Sigil({ className = '', size = 28 }: { className?: string; size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M52.5 44.5A23 23 0 1 0 40 53.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M32 4v56" stroke="currentColor" strokeWidth="1.4" />
      <path d="M24 30l3-14 3 12M40 30l-3-14-3 12" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M9.6 26l-4-1.6M12 44l-3.6 2.4M54.4 26l4-1.6M22 53l-1.6 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

const GLYPHS = ['M0 -4V4M-3 -1L0 -4L3 -1', 'M-3 -4H3L0 4Z', 'M-3 4V-4L3 4V-4', 'M0 -4V4M-3 0H3', 'M-3 -4L3 4M3 -4L-3 4', 'M-3 3L0 -4L3 3M-2 0H2', 'M-3 -4H3M0 -4V4M-3 4H3', 'M0 -4A4 4 0 1 0 0.01 -4']

/**
 * The decree seal: two rings, a band of invented runes, tick marks and the
 * sigil. Paths carry the `seal-draw` class so DrawSVG can scrub them.
 */
export function SealArt({ className = '' }: { className?: string }) {
  const runes = Array.from({ length: 24 }, (_, i) => i)
  const ticks = Array.from({ length: 72 }, (_, i) => i)
  return (
    <svg className={className} viewBox="-120 -120 240 240" fill="none" aria-hidden="true">
      <circle className="seal-draw" r="100" stroke="currentColor" strokeWidth="0.9" />
      <circle className="seal-draw" r="94" stroke="currentColor" strokeWidth="0.35" />
      <circle className="seal-draw" r="74" stroke="currentColor" strokeWidth="0.5" />
      <circle className="seal-draw" r="46" stroke="currentColor" strokeWidth="0.35" strokeDasharray="1 3" />
      <g className="seal-runes">
        {runes.map((i) => (
          <path
            key={i}
            className="seal-draw"
            d={GLYPHS[i % GLYPHS.length]}
            transform={`rotate(${i * 15}) translate(0 -84)`}
            stroke="currentColor"
            strokeWidth="0.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </g>
      <g className="seal-ticks" opacity="0.7">
        {ticks.map((i) => (
          <path
            key={i}
            className="seal-draw"
            d={i % 6 === 0 ? 'M0 -74V-66' : 'M0 -74V-71'}
            transform={`rotate(${i * 5})`}
            stroke="currentColor"
            strokeWidth="0.4"
          />
        ))}
      </g>
      <g className="seal-core">
        <path className="seal-draw" d="M26 22A34 34 0 1 0 9 33" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" />
        <path className="seal-draw" d="M0 -58V58" stroke="currentColor" strokeWidth="0.9" />
        <path className="seal-draw" d="M-12 -4L-8 -26L-3 -8M12 -4L8 -26L3 -8" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
