import { useEffect, useLayoutEffect, useState } from 'react'
import { CalendarDays, ChevronRight, LogIn, Menu, UserRound, X } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider'

const links = [
  { name: 'Accueil', to: '/' },
  { name: 'Services', to: '/services' },
  { name: 'Galerie', to: '/galerie' },
  { name: 'Tarifs', to: '/tarifs' },
  { name: 'Avis', to: '/avis' },
  { name: 'Contact', to: '/contact' },
]

export function Header() {
  const { session, profile, loading } = useAuth()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [progress, setProgress] = useState(0)
  const location = useLocation()

  const accountPath = profile?.role === 'admin' ? '/admin' : '/client'
  const firstName = profile?.fullName.trim().split(/\s+/)[0] || 'vous'

  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const y = window.scrollY
        const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
        setScrolled(y > 16)
        setProgress(Math.min(1, y / scrollable))
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
    }
  }, [])

  useLayoutEffect(() => {
    setIsMobileMenuOpen(false)
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [location.pathname])

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : ''
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileMenuOpen(false)
    }
    document.addEventListener('keydown', close)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', close)
    }
  }, [isMobileMenuOpen])

  return (
    <>
    <header className={`site-header ${scrolled || isMobileMenuOpen ? 'site-header--solid' : ''}`}>
      <div className="site-header__inner">
        <Link to="/" className="site-brand" aria-label="Nonails — accueil">
          <img src="/logo-nonails.png" alt="Nonails — Nail Beauty" width={1200} height={472} />
        </Link>

        <nav className="site-nav" aria-label="Navigation principale">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={({ isActive }) => isActive ? 'is-active' : ''}>
              {link.name}
            </NavLink>
          ))}
        </nav>

        <div className="site-header__actions">
          {loading ? <span className="account-link account-link--loading" aria-hidden="true" /> : session && profile ? (
            <Link to={accountPath} className="account-link">
              <span><UserRound size={16} /></span>
              <span><small>Bonjour</small><strong>{firstName}</strong></span>
              <ChevronRight size={15} />
            </Link>
          ) : (
            <Link to="/login" className="login-link"><LogIn size={15} />Se connecter</Link>
          )}
          <Link to="/reservation" className="premium-button booking-link">
            <CalendarDays size={16} />Réserver
          </Link>
        </div>

        <button
          className="mobile-menu-toggle"
          type="button"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
          aria-label={isMobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-site-menu"
        >
          {isMobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>

      <div className="site-scroll-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>
    </header>

    {/*
      Kept outside <header> on purpose. The header carries backdrop-filter when
      solid, and a filtered element becomes the containing block for its
      position:fixed children -- which collapsed this panel to the header's own
      5rem box and left the page showing through behind it.
    */}
    <div id="mobile-site-menu" className={`mobile-site-menu ${isMobileMenuOpen ? 'is-open' : ''}`} aria-hidden={!isMobileMenuOpen}>
        <div className="mobile-site-menu__intro">
          <span>Nonails</span>
          <p>Des créations précises,<br />un moment à vous.</p>
        </div>
        <nav aria-label="Navigation mobile">
          {links.map((link, index) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={({ isActive }) => isActive ? 'is-active' : ''}>
              <span>{String(index + 1).padStart(2, '0')}</span>{link.name}<ChevronRight size={18} />
            </NavLink>
          ))}
        </nav>
        <div className="mobile-site-menu__actions">
          <Link to="/reservation" className="premium-button"><CalendarDays size={17} />Réserver un rendez-vous</Link>
          {!loading && (session && profile ? (
            <Link to={accountPath}><UserRound size={16} />Bonjour {firstName} · Ouvrir mon espace</Link>
          ) : (
            <Link to="/login"><LogIn size={16} />Se connecter ou créer un compte</Link>
          ))}
        </div>
    </div>
    </>
  )
}
