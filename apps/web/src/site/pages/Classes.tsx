import { Eyebrow, Section } from '../ui'
import { CLASSES } from '../data'

const GROUPS = ['Strength & Conditioning', 'Cardio & Endurance', 'Rhythm & Movement']

export function Classes() {
  return (
    <>
      <section className="mg-hero-grid px-20 py-64 md:px-40 md:py-[110px]">
        <div className="mx-auto w-full max-w-[1180px]">
          <Eyebrow>What we offer</Eyebrow>
          <h1 className="mg-head mt-14 text-40 md:text-72">
            Our <span className="mg-gold">classes</span>
          </h1>
          <p className="mt-16 max-w-[640px] text-15 leading-relaxed text-[var(--mg-muted)] md:text-17">
            Strength isn't just built — it's unleashed. Our group fitness classes push boundaries, ignite your energy
            and help you become the best version of yourself.
          </p>
        </div>
      </section>

      {GROUPS.map((group, i) => (
        <Section key={group} tone={i % 2 === 0 ? 'panel' : 'bg'}>
          <Eyebrow>{group}</Eyebrow>
          <div className="mt-24 grid gap-16 md:grid-cols-2">
            {CLASSES.filter((c) => c.group === group).map((c) => (
              <div key={c.name} className="rounded-2xl border border-[var(--mg-line)] bg-[#1d1d1d] p-24">
                <div className="mg-head mg-gold text-22">{c.name}</div>
                <p className="mt-10 text-14 leading-relaxed text-[var(--mg-muted)]">{c.blurb}</p>
              </div>
            ))}
          </div>
        </Section>
      ))}
    </>
  )
}
