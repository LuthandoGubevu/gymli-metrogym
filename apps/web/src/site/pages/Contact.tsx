import { useState } from 'react'
import { Eyebrow, Section } from '../ui'
import { HOURS, REGIONS } from '../data'

const ALL_GYMS = REGIONS.flatMap((r) => r.gyms.map((g) => g.name))

export function Contact() {
  const [sent, setSent] = useState(false)

  return (
    <>
      <section className="mg-hero-grid px-20 py-64 md:px-40 md:py-[110px]">
        <div className="mx-auto w-full max-w-[1180px]">
          <Eyebrow>Get in touch</Eyebrow>
          <h1 className="mg-head mt-14 text-40 md:text-72">
            Customer care <span className="mg-gold">enquiry</span>
          </h1>
          <p className="mt-16 max-w-[640px] text-15 leading-relaxed text-[var(--mg-muted)] md:text-17">
            Sign up, book a body assessment or ask us anything — we'll get back to you.
          </p>
        </div>
      </section>

      <Section>
        {sent ? (
          <div className="rounded-2xl border border-[#c9a24a] bg-[#1b1b1b] p-40 text-center">
            <div className="mg-head mg-gold text-28">Thanks — we'll be in touch</div>
            <p className="mt-10 text-14 text-[var(--mg-muted)]">This is a preview form for the demo; nothing was sent.</p>
            <button type="button" onClick={() => setSent(false)} className="mg-btn-outline mt-24">
              Send another
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setSent(true)
            }}
            className="rounded-2xl border border-[var(--mg-line)] bg-[#1b1b1b] p-28 md:p-40"
          >
            <div className="grid gap-16 md:grid-cols-3">
              <Field label="Name" />
              <Field label="Contact number" type="tel" />
              <Field label="Email address" type="email" />
            </div>

            <div className="mt-24">
              <div className="mg-eyebrow mb-12 text-11 text-[var(--mg-muted)]">Nature of enquiry</div>
              <div className="flex flex-wrap gap-x-28 gap-y-10">
                {['Body assessment', 'I want to sign up', 'Complaints'].map((o) => (
                  <label key={o} className="flex items-center gap-10 text-14">
                    <input type="checkbox" className="size-18 accent-[#c9a24a]" /> {o}
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-24 grid gap-16 md:grid-cols-2">
              <label className="block">
                <span className="mg-eyebrow text-11 text-[var(--mg-muted)]">Branch of choice</span>
                <select className="mt-8 h-48 w-full rounded-lg border border-[var(--mg-line)] bg-[#141414] px-14 text-15 text-[var(--mg-text)]">
                  <option value="">—</option>
                  {ALL_GYMS.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="mt-16 block">
              <span className="mg-eyebrow text-11 text-[var(--mg-muted)]">Message</span>
              <textarea rows={5} className="mt-8 w-full rounded-lg border border-[var(--mg-line)] bg-[#141414] px-14 py-12 text-15 text-[var(--mg-text)]" />
            </label>

            <button type="submit" className="mg-btn mt-24">
              Submit message
            </button>
          </form>
        )}

        {/* Hours */}
        <div className="mt-40 rounded-2xl border border-[var(--mg-line)] bg-[#171717] p-28 text-center">
          <div className="mg-head mg-gold text-20">Operating hours</div>
          <div className="mt-14 flex flex-wrap justify-center gap-x-28 gap-y-8 text-14 text-[var(--mg-muted)]">
            {HOURS.map((h) => (
              <span key={h.days}>
                <span className="text-[var(--mg-text)]">{h.days}:</span> {h.time}
              </span>
            ))}
          </div>
          <div className="mt-12 text-12 text-[var(--mg-muted)]">Operating hours vary depending on gym branch.</div>
        </div>
      </Section>
    </>
  )
}

function Field({ label, type = 'text' }: { label: string; type?: string }) {
  return (
    <label className="block">
      <span className="mg-eyebrow text-11 text-[var(--mg-muted)]">{label}</span>
      <input type={type} className="mt-8 h-48 w-full rounded-lg border border-[var(--mg-line)] bg-[#141414] px-14 text-15 text-[var(--mg-text)]" />
    </label>
  )
}
