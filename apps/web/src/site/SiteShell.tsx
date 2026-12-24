import { useEffect, useState } from 'react'
import { Activity, Menu, MessageCircle, X } from 'lucide-react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './site.css'
import { HOURS, WHATSAPP_BRANCHES } from './data'
import { Home } from './pages/Home'
import { Classes } from './pages/Classes'
import { Gyms } from './pages/Gyms'
import { Membership } from './pages/Membership'
import { Promos } from './pages/Promos'
import { Contact } from './pages/Contact'
import { Shop } from './pages/Shop'

const NAV = [
  { to: '/site', label: 'Home', end: true },
  { to: '/site/classes', label: 'Classes' },
  { to: '/site/gyms', label: 'Our gyms' },
  { to: '/site/membership', label: 'Membership' },
  { to: '/site/promos', label: 'Promos' },
  { to: '/site/shop', label: 'Shop' },
  { to: '/site/contact', label: 'Get in touch' },
]

function Wordmark() {
  return (
    <Link to="/site" className="flex items-center gap-10" aria-label="MetroGym home">
      <span className="flex size-40 items-center justify-center rounded-full border-2 border-white">
        <Activity size={20} className="text-white" />
      </span>
      <span className="leading-none">
        <span className="mg-head block text-24 lowercase tracking-tight text-white">metrogym</span>
        <span className="mg-eyebrow block text-[8px] text-[var(--mg-muted)]">Lifestyle · Health · Fitness</span>
      </span>
    </Link>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const linkClass = (isActive: boolean) =>
    `text-13 font-bold uppercase tracking-wide transition-colors ${isActive ? 'mg-gold' : 'text-white hover:mg-gold'}`
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--mg-line)] bg-[#121212]/95 backdrop-blur">
      <div className="mx-auto flex h-72 w-full max-w-[1180px] items-center justify-between px-20 md:px-40">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center gap-26 lg:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => linkClass(isActive)}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <button type="button" aria-label="Menu" onClick={() => setOpen((o) => !o)} className="text-white lg:hidden">
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>
      {open && (
        <nav aria-label="Main" className="border-t border-[var(--mg-line)] bg-[#161616] px-20 py-10 lg:hidden">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `block py-11 text-14 font-bold uppercase tracking-wide ${isActive ? 'mg-gold' : 'text-white'}`}
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t border-[var(--mg-line)] bg-[#141414] px-20 py-48 md:px-40">
      <div className="mx-auto w-full max-w-[1180px]">
        <div className="flex flex-wrap justify-center gap-x-10 gap-y-18 md:justify-between">
          {WHATSAPP_BRANCHES.map((b) => (
            <div key={b} className="flex w-[30%] flex-col items-center gap-8 md:w-auto">
              <span className="flex size-44 items-center justify-center rounded-full bg-[#c9a24a]">
                <MessageCircle size={22} className="text-[#121212]" />
              </span>
              <span className="text-13 font-semibold text-white">{b}</span>
            </div>
          ))}
        </div>

        <div className="my-32 h-px w-full bg-[#c9a24a]/50" />

        <div className="text-center">
          <div className="mg-head mg-gold text-18">Operating hours</div>
          <div className="mt-12 flex flex-wrap justify-center gap-x-24 gap-y-6 text-13 text-[var(--mg-muted)]">
            {HOURS.map((h) => (
              <span key={h.days}>
                <span className="text-white">{h.days}:</span> {h.time}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-28 text-center text-12 text-[var(--mg-muted)]">
          © 2026 MetroGym · Preview — a redesign proposal built on Gymli
        </div>
      </div>
    </footer>
  )
}

/** Scrolls to the top whenever the sub-route changes. */
function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export function SiteShell() {
  return (
    <div className="mg">
      <ScrollTop />
      <Header />
      <main>
        <Routes>
          <Route path="" element={<Home />} />
          <Route path="classes" element={<Classes />} />
          <Route path="gyms" element={<Gyms />} />
          <Route path="membership" element={<Membership />} />
          <Route path="promos" element={<Promos />} />
          <Route path="shop" element={<Shop />} />
          <Route path="contact" element={<Contact />} />
          <Route path="*" element={<Navigate to="/site" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
