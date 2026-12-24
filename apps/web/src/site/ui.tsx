import type { ReactNode } from 'react'

/** Small eyebrow label in gold. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="mg-eyebrow mg-gold text-12 md:text-13">{children}</div>
}

/** Two-tone heading: white text with the last `gold` word in gold. */
export function Heading({ text, gold, className = '' }: { text: string; gold?: string; className?: string }) {
  return (
    <h2 className={`mg-head text-32 md:text-48 ${className}`}>
      {text} {gold && <span className="mg-gold">{gold}</span>}
    </h2>
  )
}

/** A full-width content section. */
export function Section({ id, children, className = '', tone = 'bg' }: { id?: string; children: ReactNode; className?: string; tone?: 'bg' | 'panel' }) {
  return (
    <section id={id} className={`px-20 py-56 md:px-40 md:py-80 ${tone === 'panel' ? 'bg-[#171717]' : ''} ${className}`}>
      <div className="mx-auto w-full max-w-[1180px]">{children}</div>
    </section>
  )
}

/** Gold banner strip, like the MetroGym section bars. */
export function GoldBar({ children }: { children: ReactNode }) {
  return <div className="mg-head bg-[#c9a24a] px-20 py-14 text-center text-16 text-[#121212] md:text-20">{children}</div>
}
