import { CalendarDays, Tag } from 'lucide-react'
import { Eyebrow, Section } from '../ui'
import { PROMOS } from '../data'

export function Promos() {
  return (
    <>
      <section className="mg-hero-grid px-20 py-64 md:px-40 md:py-[110px]">
        <div className="mx-auto w-full max-w-[1180px]">
          <Eyebrow>What's on</Eyebrow>
          <h1 className="mg-head mt-14 text-40 md:text-72">
            Promos & <span className="mg-gold">events</span>
          </h1>
          <p className="mt-16 max-w-[640px] text-15 leading-relaxed text-[var(--mg-muted)] md:text-17">
            Specials, challenges and member perks running across all MetroGym branches.
          </p>
        </div>
      </section>

      <Section>
        <div className="grid gap-16 md:grid-cols-2">
          {PROMOS.map((p) => (
            <div key={p.title} className="rounded-2xl border border-[var(--mg-line)] bg-[#1d1d1d] p-28">
              <div className="mg-eyebrow mg-gold flex items-center gap-8 text-11">
                {p.tag === 'Event' ? <CalendarDays size={15} /> : <Tag size={15} />} {p.tag}
              </div>
              <div className="mg-head mt-14 text-24">{p.title}</div>
              <p className="mt-10 text-14 leading-relaxed text-[var(--mg-muted)]">{p.blurb}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}
