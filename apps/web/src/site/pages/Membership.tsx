import { Link } from 'react-router-dom'
import { Eyebrow, GoldBar, Section } from '../ui'
import { MEMBERSHIPS } from '../data'

export function Membership() {
  return (
    <>
      <section className="mg-hero-grid px-20 py-64 md:px-40 md:py-[110px]">
        <div className="mx-auto w-full max-w-[1180px]">
          <Eyebrow>Join us</Eyebrow>
          <h1 className="mg-head mt-14 text-40 md:text-72">
            Membership <span className="mg-gold">packages</span>
          </h1>
          <p className="mt-16 max-w-[640px] text-15 leading-relaxed text-[var(--mg-muted)] md:text-17">
            Pick a package, pick your branch. A single R100 once-off joining fee applies to all membership packages.
          </p>
        </div>
      </section>

      <Section>
        <div className="grid gap-24 lg:grid-cols-2">
          {MEMBERSHIPS.map((m) => (
            <div key={m.name} className={`overflow-hidden rounded-2xl border bg-[#1b1b1b] ${m.featured ? 'border-[#c9a24a]' : 'border-[var(--mg-line)]'}`}>
              <GoldBar>{m.name}</GoldBar>
              <div className="p-28">
                <div className="mg-eyebrow text-11 text-[var(--mg-muted)]">Benefits</div>
                <ul className="mt-14 space-y-10">
                  {m.benefits.map((b) => (
                    <li key={b} className="flex gap-10 text-14 text-[var(--mg-muted)]">
                      <span className="mg-gold">✓</span> {b}
                    </li>
                  ))}
                </ul>

                <div className="mt-24 rounded-xl bg-[#141414] p-20 text-center">
                  <div className="mg-eyebrow text-11 text-[var(--mg-muted)]">{m.locations ? 'From' : 'Membership fee'}</div>
                  <div className="mg-head mg-gold text-48">
                    {m.fee}
                    <span className="text-18"> pm</span>
                  </div>
                  {m.feeNote && <div className="mt-6 text-12 text-[var(--mg-muted)]">{m.feeNote}</div>}
                </div>

                {m.locations && (
                  <div className="mt-20">
                    <div className="mg-eyebrow mb-12 text-11 text-[var(--mg-muted)]">Fee at your location</div>
                    <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
                      {m.locations.map((l) => (
                        <div key={l.name} className="rounded-lg bg-[#242424] px-12 py-10 text-center">
                          <div className="text-12 text-[var(--mg-muted)]">{l.name}</div>
                          <div className="mg-head mg-gold text-18">{l.price}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Link to="/site/contact" className="mg-btn mt-24 w-full">
                  Sign up
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}
