// VZbot's mark: a printer frame seen from the front with the V of the gantry belts and the nozzle under it. The light
// parts follow the theme's ink, so it reads on dark and light pages.
const INK = 'var(--logo-ink, var(--ink))'

export function LogoMark({ height = 40 }: { height?: number }) {
  return (
    <svg viewBox="0 0 64 64" height={height} width={height} aria-hidden>
      <rect x="6" y="6" width="52" height="52" rx="9" fill="none" stroke={INK} strokeWidth="5" />
      <path d="M17 18 L32 38 L47 18" fill="none" stroke="#F2B05A" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 42 h10 l-5 7 Z" fill="#C84A5A" />
    </svg>
  )
}
