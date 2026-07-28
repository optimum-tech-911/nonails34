import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart3, Bell, CalendarDays, ChevronDown, ContactRound, CreditCard,
  Grid2X2, LogOut, Menu, MessageSquareText, PackageOpen, Search, Settings, Sparkles,
  UserCog, UsersRound, Warehouse, X
} from 'lucide-react'
import { AppDataProvider, useAppData } from './AppDataContext'
import { UIProvider, useUI } from './UIContext'
import { AppointmentModal } from './AppointmentModal'
import { AppointmentDrawer } from './AppointmentDrawer'
import { ClientModal } from './ClientModal'
import { ServiceModal } from './ServiceModal'
import { CommandPalette } from './CommandPalette'
import { NotificationPanel } from './NotificationPanel'
import { useAuth } from '../../components/AuthProvider'
import { signOut } from '../../lib/supabaseAuth'

const navigation = [
  {
    label: 'Gestion',
    items: [
      { to: '/admin', label: 'Vue d’ensemble', icon: Grid2X2 },
      { to: '/admin/reservations', label: 'Réservations', icon: CalendarDays },
      { to: '/admin/messages', label: 'Messages', icon: MessageSquareText, badge: 'messages' as const },
      { to: '/admin/clients', label: 'Clientes', icon: ContactRound },
      { to: '/admin/equipe', label: 'Équipe & accès', icon: UsersRound },
    ],
  },
  {
    label: 'Activité',
    items: [
      { to: '/admin/encaissement', label: 'Encaissement', icon: CreditCard },
      { to: '/admin/services', label: 'Prestations', icon: PackageOpen },
      { to: '/admin/stock', label: 'Stock & produits', icon: Warehouse, badge: 'stock' as const },
      { to: '/admin/rapports', label: 'Rapports', icon: BarChart3 },
    ],
  },
]

const pageNames: Record<string, string> = {
  '/admin': 'Vue d’ensemble',
  '/admin/reservations': 'Réservations',
  '/admin/messages': 'Messages',
  '/admin/clients': 'Clientes',
  '/admin/equipe': 'Équipe & accès',
  '/admin/encaissement': 'Encaissement',
  '/admin/services': 'Prestations',
  '/admin/stock': 'Stock & produits',
  '/admin/rapports': 'Rapports',
  '/admin/utilisateurs': 'Utilisateurs',
  '/admin/parametres': 'Paramètres',
}

function ShellContent() {
  const { openAppointment, setCommandOpen, notificationsOpen, setNotificationsOpen, notify } = useUI()
  const { messages, inventory } = useAppData()
  const { profile } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const location = useLocation()

  const unreadCount = messages.filter((message) => message.unread).length
  const stockAlertCount = inventory.filter((item) => item.status !== 'ok').length
  const profileInitials = (profile?.fullName || 'Compte équipe').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const logout = async () => {
    try {
      await signOut()
      window.location.assign('/login')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Déconnexion impossible', 'error')
    }
  }

  useEffect(() => {
    setMobileOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen(true)
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        openAppointment()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openAppointment, setCommandOpen])

  const mobilePrimary = useMemo(() => navigation[0].items.slice(0, 4), [])

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Aller au contenu principal</a>
      <aside className={`sidebar ${mobileOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__texture" aria-hidden="true" />
        <div className="sidebar__top">
          <Link to="/admin" className="brand" aria-label="L’Atelier — accueil">
            <span className="brand__mark"><Sparkles size={18} /></span>
            <span><strong>L’Atelier</strong><small>Espace équipe</small></span>
          </Link>
          <button className="sidebar__close icon-button icon-button--on-dark" onClick={() => setMobileOpen(false)} aria-label="Fermer le menu"><X size={20} /></button>
        </div>

        <div className="sidebar__welcome">
          <span className="eyebrow eyebrow--light">Bonjour, {profile?.fullName.split(' ')[0] || 'l’équipe'}</span>
          <p>Votre atelier,<br /><em>en douceur.</em></p>
          <small>Les priorités du jour sont déjà regroupées.</small>
        </div>

        <nav className="sidebar__nav" aria-label="Navigation principale">
          {navigation.map((group, groupIndex) => (
            <div className="nav-group" key={group.label}>
              <span className={`nav-label ${groupIndex ? 'nav-label--spaced' : ''}`}>{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon
                const badge = item.badge === 'messages' ? unreadCount : item.badge === 'stock' ? stockAlertCount : 0
                return (
                  <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}>
                    <Icon size={18} strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {badge ? <span className="nav-badge">{badge}</span> : null}
                  </NavLink>
                )
              })}
            </div>
          ))}
          <div className="nav-group">
            <span className="nav-label nav-label--spaced">Configuration</span>
            <NavLink to="/admin/utilisateurs" className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}>
              <UserCog size={18} strokeWidth={1.8} /><span>Utilisateurs</span>
            </NavLink>
            <NavLink to="/admin/parametres" className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}>
              <Settings size={18} strokeWidth={1.8} /><span>Paramètres</span>
            </NavLink>
          </div>
        </nav>

        <div className="sidebar__footer">
          <div className="profile-menu-wrap">
            <button className={`profile-card ${profileOpen ? 'is-open' : ''}`} onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen} aria-haspopup="menu">
              <span className="avatar avatar--light">{profileInitials}</span>
              <span><strong>{profile?.fullName || 'Compte équipe'}</strong><small>{profile?.role === 'admin' ? 'Administratrice' : 'Équipe'}</small></span>
              <ChevronDown size={16} />
            </button>
            {profileOpen ? <div className="profile-menu" role="menu">
              <Link to="/admin/parametres" role="menuitem"><Settings size={16} /> Paramètres du compte</Link>
            </div> : null}
          </div>
          <button className="logout-link" onClick={() => void logout()}><LogOut size={17} /> Se déconnecter</button>
        </div>
      </aside>

      {mobileOpen ? <button className="sidebar-scrim" onClick={() => setMobileOpen(false)} aria-label="Fermer le menu" /> : null}

      <main className="main-area" id="main-content">
        <header className="mobile-header">
          <button className="icon-button" onClick={() => setMobileOpen(true)} aria-label="Ouvrir le menu"><Menu size={21} /></button>
          <span className="mobile-header__title">{pageNames[location.pathname] ?? 'L’Atelier'}</span>
          <button className="icon-button icon-button--notification" onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label={`${unreadCount + stockAlertCount} notifications`}><Bell size={19} /><i /></button>
        </header>

        <div className="desktop-utility">
          <div className="desktop-utility__context"><span>L’Atelier</span><i>/</i><strong>{pageNames[location.pathname] ?? 'Espace équipe'}</strong></div>
          <div className="desktop-utility__actions">
            <button className="utility-search" onClick={() => setCommandOpen(true)}><Search size={17} /><span>Rechercher</span><kbd>⌘ K</kbd></button>
            <button className={`icon-button icon-button--notification ${notificationsOpen ? 'is-active' : ''}`} onClick={() => setNotificationsOpen(!notificationsOpen)} title="Notifications" aria-label={`${unreadCount + stockAlertCount} notifications`}><Bell size={18} /><i /></button>
            <button className="button button--primary button--compact desktop-new-appointment" onClick={() => openAppointment()}>+ Nouveau rendez-vous</button>
          </div>
        </div>

        <div className="page-wrap"><Outlet /></div>

        <nav className="mobile-bottom-nav" aria-label="Navigation mobile">
          {mobilePrimary.map((item) => {
            const Icon = item.icon
            return <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => isActive ? 'active' : ''}><Icon size={20} /><span>{item.label === 'Vue d’ensemble' ? 'Accueil' : item.label}</span></NavLink>
          })}
          <button onClick={() => openAppointment()} aria-label="Nouveau rendez-vous"><span className="mobile-add"><Sparkles size={21} /></span><small>Nouveau</small></button>
        </nav>
      </main>

      <AppointmentModal />
      <AppointmentDrawer />
      <ClientModal />
      <ServiceModal />
      <CommandPalette />
      <NotificationPanel />
    </div>
  )
}

export function AppShell() {
  return <AppDataProvider><UIProvider><ShellContent /></UIProvider></AppDataProvider>
}
