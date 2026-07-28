import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarPlus, ContactRound, CreditCard, Grid2X2, PackageOpen, Search, Settings, Sparkles, UsersRound, Warehouse, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppData } from './AppDataContext'
import { useUI } from './UIContext'

type CommandItem = {
  id: string
  label: string
  hint: string
  keywords: string
  icon: React.ReactNode
  run: () => void
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, openAppointment, openClientModal } = useUI()
  const { clients, appointments } = useAppData()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const items = useMemo<CommandItem[]>(() => {
    const go = (path: string) => () => {
      navigate(path)
      setCommandOpen(false)
    }
    return [
      { id: 'overview', label: 'Vue d’ensemble', hint: 'Navigation', keywords: 'dashboard accueil résumé', icon: <Grid2X2 size={17} />, run: go('/') },
      { id: 'reservations', label: 'Réservations', hint: 'Navigation', keywords: 'planning calendrier rendez-vous', icon: <CalendarPlus size={17} />, run: go('/reservations') },
      { id: 'clients', label: 'Clientes', hint: 'Navigation', keywords: 'crm profils clientes', icon: <ContactRound size={17} />, run: go('/clients') },
      { id: 'team', label: 'Équipe & accès', hint: 'Navigation', keywords: 'équipe employés droits', icon: <UsersRound size={17} />, run: go('/equipe') },
      { id: 'services', label: 'Prestations', hint: 'Navigation', keywords: 'catalogue prix durée', icon: <Sparkles size={17} />, run: go('/services') },
      { id: 'stock', label: 'Stock & produits', hint: 'Navigation', keywords: 'inventaire produits commande', icon: <Warehouse size={17} />, run: go('/stock') },
      { id: 'checkout', label: 'Encaissement', hint: 'Navigation', keywords: 'paiement caisse transaction', icon: <CreditCard size={17} />, run: go('/encaissement') },
      { id: 'settings', label: 'Paramètres', hint: 'Navigation', keywords: 'configuration atelier', icon: <Settings size={17} />, run: go('/parametres') },
      { id: 'new-appointment', label: 'Créer un rendez-vous', hint: 'Action', keywords: 'nouveau réservation ajouter', icon: <CalendarPlus size={17} />, run: () => { setCommandOpen(false); openAppointment() } },
      { id: 'new-client', label: 'Ajouter une cliente', hint: 'Action', keywords: 'nouvelle cliente profil', icon: <ContactRound size={17} />, run: () => { setCommandOpen(false); openClientModal() } },
      ...clients.slice(0, 6).map((client) => ({
        id: `client-${client.id}`,
        label: client.name,
        hint: 'Cliente',
        keywords: `${client.email} ${client.phone} ${client.tags.join(' ')}`,
        icon: <span className="command-avatar">{client.initials}</span>,
        run: () => { navigate(`/clients?client=${client.id}`); setCommandOpen(false) },
      })),
      ...appointments.slice(0, 5).map((appointment) => ({
        id: `appointment-${appointment.id}`,
        label: `${appointment.client} · ${appointment.time}`,
        hint: appointment.service,
        keywords: `${appointment.service} ${appointment.staff} ${appointment.phone}`,
        icon: <PackageOpen size={17} />,
        run: () => { navigate(`/reservations?appointment=${appointment.id}`); setCommandOpen(false) },
      })),
    ]
  }, [appointments, clients, navigate, openAppointment, openClientModal, setCommandOpen])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return items.slice(0, 12)
    return items.filter((item) => `${item.label} ${item.hint} ${item.keywords}`.toLowerCase().includes(normalized)).slice(0, 14)
  }, [items, query])

  useEffect(() => {
    if (!commandOpen) return
    setQuery('')
    setActiveIndex(0)
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => inputRef.current?.focus(), 10)
    return () => { document.body.style.overflow = '' }
  }, [commandOpen])

  useEffect(() => setActiveIndex(0), [query])

  if (!commandOpen) return null

  return (
    <div className="command-backdrop" onMouseDown={() => setCommandOpen(false)}>
      <section className="command-card" role="dialog" aria-modal="true" aria-label="Recherche rapide" onMouseDown={(event) => event.stopPropagation()}>
        <header className="command-search">
          <Search size={20} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher une cliente, un rendez-vous ou une page…"
            onKeyDown={(event) => {
              if (event.key === 'Escape') setCommandOpen(false)
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex((index) => Math.min(index + 1, filtered.length - 1))
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex((index) => Math.max(index - 1, 0))
              }
              if (event.key === 'Enter' && filtered[activeIndex]) {
                event.preventDefault()
                filtered[activeIndex].run()
              }
            }}
          />
          <button className="icon-button icon-button--plain" onClick={() => setCommandOpen(false)} aria-label="Fermer"><X size={18} /></button>
        </header>
        <div className="command-results" role="listbox">
          {filtered.length ? filtered.map((item, index) => (
            <button
              key={item.id}
              className={`command-result ${index === activeIndex ? 'command-result--active' : ''}`}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={item.run}
              role="option"
              aria-selected={index === activeIndex}
            >
              <span className="command-result__icon">{item.icon}</span>
              <span><strong>{item.label}</strong><small>{item.hint}</small></span>
              <kbd>↵</kbd>
            </button>
          )) : (
            <div className="command-empty"><Search size={24} /><strong>Aucun résultat</strong><small>Essayez un nom, une prestation ou une page.</small></div>
          )}
        </div>
        <footer className="command-footer"><span><kbd>↑</kbd><kbd>↓</kbd> Naviguer</span><span><kbd>↵</kbd> Ouvrir</span><span><kbd>esc</kbd> Fermer</span></footer>
      </section>
    </div>
  )
}
