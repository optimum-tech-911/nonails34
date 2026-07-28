import { Component, Suspense, lazy, useEffect, useLayoutEffect, type ErrorInfo, type ReactNode } from 'react'
import { ArrowRight, CalendarDays, Images, MessageCircleHeart, Sparkles } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Header } from './Header'
import { Footer } from './Footer'
import { SmoothScroll } from './SmoothScroll'
import { CustomCursor } from './CustomCursor'
import { About } from './About'
import { Services } from './Services'
import { Gallery } from './Gallery'
import { Pricing } from './Pricing'
import { Reviews } from './Reviews'
import { Contact } from './Contact'
import { ReservationPage } from './ReservationPage'

const ScrollNailHero = lazy(() =>
  import('./ScrollNailHero').then((module) => ({ default: module.ScrollNailHero })),
)

function PageMeta({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    document.title = title
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    meta?.setAttribute('content', description)
  }, [description, title])
  return null
}

class PublicRouteBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Public route render failed', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <section className="public-route-error" role="alert">
        <span className="editorial-kicker">Navigation interrompue</span>
        <h1>Cette page n’a pas pu s’afficher.</h1>
        <p>Rechargez-la ou revenez à l’accueil. Votre navigation reste disponible.</p>
        <div>
          <button type="button" onClick={() => window.location.reload()}>Recharger la page</button>
          <Link to="/">Retour à l’accueil</Link>
        </div>
      </section>
    )
  }
}

export function PublicSiteLayout() {
  const location = useLocation()

  useLayoutEffect(() => {
    // Reset transient page state before the browser paints the next route.
    document.body.style.overflow = ''
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })

    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
      ScrollTrigger.refresh(true)
    })

    return () => cancelAnimationFrame(frame)
  }, [location.pathname])

  return (
    <SmoothScroll routeKey={location.pathname}>
      <CustomCursor />
      <div className="public-site min-h-screen bg-brand-cream">
        <Header />
        <main className="public-route-frame" key={location.pathname}>
          <PublicRouteBoundary>
            <Outlet />
          </PublicRouteBoundary>
        </main>
        <Footer />
      </div>
    </SmoothScroll>
  )
}

function HomePathways() {
  const cards = [
    { to: '/services', icon: Sparkles, eyebrow: 'La carte', title: 'Trouver la prestation juste', copy: 'Découvrez les techniques, durées et gestes adaptés à vos ongles.' },
    { to: '/galerie', icon: Images, eyebrow: 'Les créations', title: 'Composer votre inspiration', copy: 'Explorez les formes, matières et détails réalisés à l’atelier.' },
    { to: '/avis', icon: MessageCircleHeart, eyebrow: 'L’expérience', title: 'Lire les mots des clientes', copy: 'Le résultat compte. La manière de vous accueillir aussi.' },
  ]
  return (
    <section className="home-pathways">
      <div className="home-pathways__heading">
        <div><span className="editorial-kicker">À votre rythme</span><h2>Tout commence par <em>une envie.</em></h2></div>
        <p>Parcourez l’univers de l’atelier, puis choisissez un créneau disponible en quelques étapes.</p>
      </div>
      <div className="home-pathways__grid">
        {cards.map(({ to, icon: Icon, eyebrow, title, copy }, index) => (
          <Link to={to} key={to}>
            <span className="home-pathways__index">{String(index + 1).padStart(2, '0')}</span>
            <span className="home-pathways__icon"><Icon size={19} /></span>
            <small>{eyebrow}</small><h3>{title}</h3><p>{copy}</p>
            <span className="home-pathways__arrow">Découvrir <ArrowRight size={15} /></span>
          </Link>
        ))}
      </div>
      <div className="home-booking-callout">
        <span><CalendarDays size={22} /></span>
        <div><small>Planning en temps réel</small><h3>Votre prochain rendez-vous peut commencer ici.</h3></div>
        <Link to="/reservation" className="premium-button">Voir les disponibilités <ArrowRight size={16} /></Link>
      </div>
    </section>
  )
}

export function HomePage() {
  return <><PageMeta title="Nonails — Nail beauty & créations sur mesure" description="Manucures précises, créations personnelles et réservation en ligne avec Nonails." /><Suspense fallback={<div className="hero-loading">Préparation de l’expérience Nonails…</div>}><ScrollNailHero /></Suspense><About /><HomePathways /></>
}

export function ServicesPage() {
  return <div className="public-route-page"><PageMeta title="Services — Nonails" description="Découvrez les prestations Nonails, leurs durées et leurs tarifs actualisés." /><Services /></div>
}

export function GalleryPage() {
  return <div className="public-route-page"><PageMeta title="Galerie — Nonails" description="Explorez les créations, matières et inspirations nail art de Nonails." /><Gallery /></div>
}

export function PricingPage() {
  return <div className="public-route-page"><PageMeta title="Tarifs — Nonails" description="Consultez la carte de tarifs Nonails synchronisée avec les prestations disponibles." /><Pricing /></div>
}

export function ReviewsPage() {
  return <div className="public-route-page"><PageMeta title="Avis — Nonails" description="Découvrez l’expérience Nonails à travers les mots de ses clientes." /><Reviews /></div>
}

export function ContactPage() {
  return <div className="public-route-page"><PageMeta title="Contact — Nonails" description="Écrivez à Nonails grâce au formulaire sécurisé relié directement à l’atelier." /><Contact /></div>
}

export function BookingPage() {
  return <div className="public-route-page"><PageMeta title="Réserver — Nonails" description="Choisissez une prestation et un créneau Nonails disponible en temps réel." /><ReservationPage /></div>
}
