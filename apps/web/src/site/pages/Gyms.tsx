import { Mail, MapPin, Phone } from 'lucide-react'
import { Eyebrow, GoldBar, Section } from '../ui'
import { REGIONS } from '../data'

export function Gyms() {
  return (
    <>
      <section className="mg-hero-grid px-20 py-64 md:px-40 md:py-[110px]">
        <div className="mx-auto w-full max-w-[1180px]">
          <Eyebrow>Find us</Eyebrow>
          <h1 className="mg-head mt-14 text-40 md:text-72">
            Our <span className="mg-gold">gyms</span>
          </h1>
          <p className="mt-16 max-w-[640px] text-15 leading-relaxed text-[var(--mg-muted)] md:text-17">
            Nine branches across East London, Nelson Mandela Bay and Durban — one membership gets you into all of them.
          </p>
        </div>
      </section>

      {REGIONS.map((r) => (
        <Section key={r.region}>
          <GoldBar>{r.region}</GoldBar>
          <div className="mt-28 grid gap-16 md:grid-cols-3">
            {r.gyms.map((g) => (
              <div key={g.name} className="rounded-2xl border border-[var(--mg-line)] bg-[#1d1d1d] p-24">
                <div className="mg-head mg-gold flex items-center gap-8 text-20">
                  <MapPin size={18} /> {g.name}
                </div>
                <div className="mt-16 space-y-10 text-14 text-[var(--mg-muted)]">
                  <div className="flex items-center gap-10">
                    <Phone size={15} className="mg-gold" /> {g.phone}
                  </div>
                  <div className="flex items-center gap-10">
                    <Mail size={15} className="mg-gold" /> {g.email}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Section>
      ))}
    </>
  )
}
