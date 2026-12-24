import { Dumbbell, HeartPulse, ShoppingBag, Store, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Eyebrow, GoldBar, Heading, Section } from '../ui'
import { MEMBERSHIPS } from '../data'

const OFFERS = [
  { icon: Dumbbell, title: 'Strength & Conditioning', text: 'Body conditioning, functional training and HIIT grid to build real-world strength.' },
  { icon: HeartPulse, title: 'Cardio & Endurance', text: 'Spinning, Taebo and Hi-Lo aerobics to torch calories and lift your fitness.' },
  { icon: Users, title: 'Rhythm & Movement', text: 'Step aerobics and Pilates — coordination, core and mobility for every level.' },
]

export function Home() {
  return (
    <>
      {/* Hero */}
      <section className="mg-hero-grid relative px-20 py-80 md:px-40 md:py-[140px]">
        <div className="mx-auto w-full max-w-[1180px]">
          <Eyebrow>Lifestyle · Health · Fitness</Eyebrow>
          <h1 className="mg-head mt-16 text-48 md:text-[86px]">
            Unleash your power <span className="mg-gold">at MetroGym</span>
          </h1>
          <p className="mt-20 max-w-[640px] text-16 leading-relaxed text-[var(--mg-muted)] md:text-18">
            Nine branches across the Eastern Cape and Durban. Group classes, premium equipment and a shop stocked
            with everything you need to train — now online for the first time.
          </p>
          <div className="mt-32 flex flex-wrap gap-14">
            <Link to="/site/membership" className="mg-btn">
              Join MetroGym
            </Link>
            <Link to="/site/shop" className="mg-btn-outline">
              <ShoppingBag size={18} /> Shop the store
            </Link>
          </div>
        </div>
      </section>

      {/* What we offer */}
      <Section tone="panel">
        <Eyebrow>What we offer</Eyebrow>
        <Heading text="Train your way at" gold="MetroGym" className="mt-10" />
        <div className="mt-40 grid gap-16 md:grid-cols-3">
          {OFFERS.map((o) => (
            <div key={o.title} className="rounded-2xl border border-[var(--mg-line)] bg-[#1f1f1f] p-28">
              <o.icon size={30} className="mg-gold" />
              <div className="mg-head mt-18 text-20">{o.title}</div>
              <p className="mt-10 text-14 leading-relaxed text-[var(--mg-muted)]">{o.text}</p>
            </div>
          ))}
        </div>
        <Link to="/site/classes" className="mg-btn-outline mt-36">
          See all classes
        </Link>
      </Section>

      {/* Membership teaser */}
      <Section>
        <div className="grid items-center gap-32 md:grid-cols-2">
          <div>
            <Eyebrow>Membership</Eyebrow>
            <Heading text="One pass, every" gold="branch" className="mt-10" />
            <p className="mt-16 text-15 leading-relaxed text-[var(--mg-muted)]">
              Access to all branches, no time restrictions, free monthly body assessments and a free meal & training
              plan. A single R100 once-off joining fee applies to every package.
            </p>
            <Link to="/site/membership" className="mg-btn mt-28">
              View packages
            </Link>
          </div>
          <div className="rounded-2xl border border-[var(--mg-line)] bg-[#1b1b1b] p-8">
            <GoldBar>{MEMBERSHIPS[0].name}</GoldBar>
            <ul className="space-y-10 p-24">
              {MEMBERSHIPS[0].benefits.slice(0, 5).map((b) => (
                <li key={b} className="flex gap-10 text-14 text-[var(--mg-muted)]">
                  <span className="mg-gold">✓</span> {b}
                </li>
              ))}
            </ul>
            <div className="px-24 pb-20 text-center">
              <div className="mg-eyebrow text-11 text-[var(--mg-muted)]">From</div>
              <div className="mg-head mg-gold text-44">{MEMBERSHIPS[0].fee}<span className="text-18"> pm</span></div>
            </div>
          </div>
        </div>
      </Section>

      {/* Shop teaser */}
      <Section tone="panel">
        <div className="flex flex-col items-start gap-20 rounded-2xl border border-[var(--mg-line)] bg-gradient-to-r from-[#1f1b12] to-[#1a1a1a] p-32 md:flex-row md:items-center md:p-44">
          <Store size={44} className="mg-gold shrink-0" />
          <div className="flex-1">
            <div className="mg-head text-26 md:text-32">The MetroGym shop is now online</div>
            <p className="mt-8 text-14 leading-relaxed text-[var(--mg-muted)] md:text-15">
              Browse water, shakes, gloves and gear with live prices and availability at your branch. Buy at reception
              or reserve on WhatsApp.
            </p>
          </div>
          <Link to="/site/shop" className="mg-btn shrink-0">
            <ShoppingBag size={18} /> Browse the shop
          </Link>
        </div>
      </Section>
    </>
  )
}
