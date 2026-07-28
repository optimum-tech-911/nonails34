import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CalendarPlus, ChevronRight, Download, Gift, Grid2X2, List, Mail, MessageSquareText,
  MoreHorizontal, Phone, Search, SlidersHorizontal, Star, UserPlus, X
} from 'lucide-react'
import type { Client } from '../data/mock'
import { formatCurrency } from '../lib/format'
import { useUI } from '../components/UIContext'
import { useAppData } from '../components/AppDataContext'

type ViewMode = 'grid' | 'list'
type SortMode = 'recent' | 'spent' | 'visits' | 'name'

export function ClientsPage() {
  const { openAppointment, openClientModal, notify } = useUI()
  const { clients, appointments } = useAppData()
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Client | null>(null)
  const [view, setView] = useState<ViewMode>('grid')
  const [sort, setSort] = useState<SortMode>('recent')
  const [tagFilter, setTagFilter] = useState('Toutes')
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    const id = searchParams.get('client')
    if (id) setSelected(clients.find((client) => client.id === id) ?? null)
  }, [clients, searchParams])

  const tags = useMemo(() => ['Toutes', ...Array.from(new Set(clients.flatMap((client) => client.tags)))], [clients])
  const filtered = useMemo(() => {
    const result = clients.filter((client) => {
      const matchQuery = `${client.name} ${client.email} ${client.phone} ${client.tags.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())
      const matchTag = tagFilter === 'Toutes' || client.tags.includes(tagFilter)
      return matchQuery && matchTag
    })
    return [...result].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'spent') return b.totalSpent - a.totalSpent
      if (sort === 'visits') return b.visits - a.visits
      return b.id.localeCompare(a.id)
    })
  }, [clients, query, sort, tagFilter])

  const exportClients = () => {
    const rows = [['Nom', 'Téléphone', 'E-mail', 'Visites', 'Dépensé', 'Tags'], ...filtered.map((client) => [client.name, client.phone, client.email, String(client.visits), String(client.totalSpent), client.tags.join(' | ')])]
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'clientes-latelier.csv'
    link.click()
    URL.revokeObjectURL(url)
    notify(`${filtered.length} clientes exportées`)
  }

  const totalRevenue = clients.reduce((sum, client) => sum + client.totalSpent, 0)
  const loyalCount = clients.filter((client) => client.visits >= 8).length

  return (
    <div className="page clients-page">
      <section className="page-heading">
        <div><span className="eyebrow">Relation client</span><h1>Clientes</h1><p>Retrouvez les habitudes, préférences et historique de chaque personne.</p></div>
        <button className="button button--primary" onClick={openClientModal}><UserPlus size={17} /> Ajouter une cliente</button>
      </section>

      <section className="client-insights">
        <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--mauve"><UserPlus size={17} /></span><span><small>Clientes actives</small><strong>{clients.length}</strong></span></article>
        <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sage"><Star size={17} /></span><span><small>Clientes fidèles</small><strong>{loyalCount}</strong></span></article>
        <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sand"><Gift size={17} /></span><span><small>Anniversaires ce mois</small><strong>3</strong></span></article>
        <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--rose"><CalendarPlus size={17} /></span><span><small>Valeur cumulée</small><strong>{formatCurrency(totalRevenue)}</strong></span></article>
      </section>

      <section className="list-toolbar panel panel--flat">
        <label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom, téléphone, e-mail ou étiquette…" /></label>
        <div className="list-toolbar__actions">
          <div className="filter-popover-wrap">
            <button className={`button button--ghost button--compact ${filtersOpen ? 'is-active' : ''}`} onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={16} /> Filtrer {tagFilter !== 'Toutes' ? <i className="filter-dot" /> : null}</button>
            {filtersOpen ? <div className="filter-popover filter-popover--clients panel"><span className="eyebrow">Étiquette</span><div className="filter-tag-list">{tags.map((tag) => <button key={tag} className={tagFilter === tag ? 'active' : ''} onClick={() => { setTagFilter(tag); setFiltersOpen(false) }}>{tag}</button>)}</div><hr /><label className="field"><span>Trier par</span><select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}><option value="recent">Ajout récent</option><option value="spent">Montant dépensé</option><option value="visits">Nombre de visites</option><option value="name">Nom</option></select></label></div> : null}
          </div>
          <button className="button button--ghost button--compact" onClick={exportClients}><Download size={16} /> Exporter</button>
          <div className="segmented"><button className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')} aria-label="Vue cartes"><Grid2X2 size={15} /></button><button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')} aria-label="Vue liste"><List size={15} /></button></div>
        </div>
      </section>

      {view === 'grid' ? (
        <section className="client-grid">
          {filtered.map((client, index) => (
            <button key={client.id} className="client-card panel" onClick={() => setSelected(client)}>
              <div className="client-card__top"><span className={`avatar avatar--lg avatar-tone-${(index % 3) + 1}`}>{client.initials}</span><span className="client-card__identity"><strong>{client.name}</strong><small>{client.email}</small></span><MoreHorizontal size={18} /></div>
              <div className="tag-row">{client.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
              <div className="client-card__metrics"><span><small>Visites</small><strong>{client.visits}</strong></span><span><small>Dépensé</small><strong>{formatCurrency(client.totalSpent)}</strong></span><span><small>Absences</small><strong>{client.noShows}</strong></span></div>
              <div className="client-card__footer"><span><small>Prochain rendez-vous</small><strong>{client.nextAppointment ?? 'Aucun prévu'}</strong></span><ChevronRight size={18} /></div>
            </button>
          ))}
        </section>
      ) : (
        <section className="client-table panel">
          <div className="client-table__head"><span>Cliente</span><span>Coordonnées</span><span>Visites</span><span>Valeur</span><span>Prochain rendez-vous</span><span /></div>
          {filtered.map((client, index) => <button className="client-table__row" key={client.id} onClick={() => setSelected(client)}><span className="client-table__identity"><i className={`avatar avatar-tone-${(index % 3) + 1}`}>{client.initials}</i><span><strong>{client.name}</strong><small>{client.tags.join(' · ')}</small></span></span><span><strong>{client.phone}</strong><small>{client.email}</small></span><span>{client.visits}</span><span>{formatCurrency(client.totalSpent)}</span><span>{client.nextAppointment ?? 'Aucun prévu'}</span><ChevronRight size={17} /></button>)}
        </section>
      )}

      {!filtered.length ? <div className="panel empty-state"><Search size={28} /><h3>Aucune cliente trouvée</h3><p>Modifiez votre recherche ou vos filtres.</p><button className="button button--ghost button--compact" onClick={() => { setQuery(''); setTagFilter('Toutes') }}>Réinitialiser</button></div> : null}

      {selected ? <ClientDrawer client={selected} appointments={appointments.filter((item) => item.clientId === selected.id)} onClose={() => setSelected(null)} onBook={() => { setSelected(null); openAppointment({ client: selected.name, clientId: selected.id, phone: selected.phone, email: selected.email }) }} notify={notify} /> : null}
    </div>
  )
}

function ClientDrawer({ client, appointments, onClose, onBook, notify }: { client: Client; appointments: ReturnType<typeof useAppData>['appointments']; onClose: () => void; onBook: () => void; notify: ReturnType<typeof useUI>['notify'] }) {
  return <><button className="drawer-scrim" onClick={onClose} aria-label="Fermer" /><aside className="drawer client-drawer" role="dialog" aria-modal="true" aria-label={`Fiche de ${client.name}`}>
    <header className="drawer__header"><div><span className="eyebrow">Fiche cliente</span><h2>{client.name}</h2></div><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={19} /></button></header>
    <div className="drawer-profile lace-corner"><span className="avatar avatar--xl avatar-tone-1">{client.initials}</span><h3>{client.name}</h3><p>{client.email}<br />{client.phone}</p><div className="tag-row tag-row--center">{client.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div></div>
    <div className="drawer-actions drawer-actions--3"><button className="button button--primary" onClick={onBook}><CalendarPlus size={16} /> Réserver</button><button className="button button--ghost" onClick={() => notify(`Message à ${client.name}`, 'neutral')}><MessageSquareText size={16} /> Écrire</button><button className="button button--ghost" onClick={() => notify(`Appel de ${client.name}`, 'neutral')}><Phone size={16} /> Appeler</button></div>
    <section className="drawer-section"><span className="eyebrow">En un regard</span><div className="drawer-metrics drawer-metrics--3"><span><strong>{client.visits}</strong><small>visites</small></span><span><strong>{formatCurrency(client.totalSpent)}</strong><small>dépensés</small></span><span><strong>{client.noShows}</strong><small>absence</small></span></div></section>
    <section className="drawer-section detail-list"><span className="eyebrow">Préférences</span><dl><div><dt>Prestation favorite</dt><dd>{client.favoriteService}</dd></div><div><dt>Prochain rendez-vous</dt><dd>{client.nextAppointment ?? 'Aucun prévu'}</dd></div><div><dt>Anniversaire</dt><dd>{client.birthday ?? 'Non renseigné'}</dd></div><div><dt>Marketing</dt><dd>{client.consentMarketing ? 'Consentement donné' : 'Non autorisé'}</dd></div><div><dt>Cliente depuis</dt><dd>{client.joinedAt}</dd></div></dl></section>
    <section className="drawer-section"><span className="eyebrow">Note interne</span><p className={client.notes ? 'note-card' : 'note-card note-card--empty'}>{client.notes || 'Aucune note enregistrée.'}</p></section>
    <section className="drawer-section"><div className="drawer-section__heading"><span className="eyebrow">Historique récent</span><button className="text-link" onClick={() => notify('Historique complet ouvert', 'neutral')}>Tout voir</button></div><div className="client-history">{appointments.length ? appointments.slice(0, 4).map((appointment) => <div key={appointment.id}><span className={`history-dot history-dot--${appointment.status}`} /><span><strong>{appointment.service}</strong><small>{appointment.time} · {appointment.staff}</small></span><strong>{formatCurrency(appointment.price)}</strong></div>) : <p>Aucun rendez-vous enregistré.</p>}</div></section>
    <footer className="client-drawer__footer"><Mail size={15} /><span>Dernière mise à jour automatique : à l’instant.</span></footer>
  </aside></>
}
