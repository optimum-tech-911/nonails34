import { useMemo, useState } from 'react'
import { Clock3, Euro, Eye, EyeOff, MoreHorizontal, Plus, Search, SlidersHorizontal, Sparkles, TrendingUp } from 'lucide-react'
import { formatCurrency } from '../lib/format'
import { useAppData } from '../components/AppDataContext'
import { useUI } from '../components/UIContext'

export function ServicesPage() {
  const { services, toggleService } = useAppData()
  const { openServiceModal, notify } = useUI()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Toutes')
  const [showInactive, setShowInactive] = useState(true)
  const categories = useMemo(() => ['Toutes', ...Array.from(new Set(services.map((service) => service.category)))], [services])
  const filtered = useMemo(() => services.filter((service) => {
    const matchQuery = `${service.name} ${service.category} ${service.description}`.toLowerCase().includes(query.trim().toLowerCase())
    const matchCategory = category === 'Toutes' || service.category === category
    const matchActive = showInactive || service.active
    return matchQuery && matchCategory && matchActive
  }), [services, query, category, showInactive])

  const activeCount = services.filter((service) => service.active).length
  const averagePrice = services.length ? services.reduce((sum, service) => sum + service.price, 0) / services.length : 0
  const averageDuration = services.length ? Math.round(services.reduce((sum, service) => sum + service.duration, 0) / services.length) : 0
  const totalBookings = services.reduce((sum, service) => sum + service.bookings, 0)

  return <div className="page services-page">
    <section className="page-heading"><div><span className="eyebrow">Catalogue</span><h1>Prestations</h1><p>Des descriptions, durées et tarifs simples à comprendre pour l’équipe et les clientes.</p></div><button className="button button--primary" onClick={() => openServiceModal()}><Plus size={17} /> Nouvelle prestation</button></section>

    <section className="service-insights">
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--mauve"><Sparkles size={17} /></span><span><small>Prestations en ligne</small><strong>{activeCount}</strong></span></article>
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sage"><TrendingUp size={17} /></span><span><small>Réservations cumulées</small><strong>{totalBookings}</strong></span></article>
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sand"><Euro size={17} /></span><span><small>Prix moyen</small><strong>{formatCurrency(averagePrice)}</strong></span></article>
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--rose"><Clock3 size={17} /></span><span><small>Durée moyenne</small><strong>{averageDuration} min</strong></span></article>
    </section>

    <section className="list-toolbar panel panel--flat">
      <label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une prestation…" /></label>
      <div className="list-toolbar__actions">
        <label className="compact-select"><SlidersHorizontal size={15} /><span className="sr-only">Filtrer par catégorie</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <button className={`button button--ghost button--compact ${showInactive ? 'is-active' : ''}`} onClick={() => setShowInactive(!showInactive)}>{showInactive ? <Eye size={16} /> : <EyeOff size={16} />}{showInactive ? 'Toutes' : 'En ligne'}</button>
      </div>
    </section>

    <section className="service-list panel">
      <div className="service-list__head"><span>Prestation</span><span>Durée</span><span>Prix</span><span>Acompte</span><span>Réservations</span><span>Statut</span><span /></div>
      {filtered.map((service) => <article className={`service-row ${!service.active ? 'service-row--inactive' : ''}`} key={service.id}>
        <div className="service-identity"><span className={`service-icon service-icon--${service.color}`}><Sparkles size={18} /></span><span><strong>{service.name}</strong><small>{service.description}</small><em>{service.category}</em></span></div>
        <span className="service-cell"><Clock3 size={15} /> {service.duration} min</span>
        <span className="service-cell"><Euro size={15} /> {formatCurrency(service.price)}</span>
        <span className="service-cell">{service.deposit ? formatCurrency(service.deposit) : 'Aucun'}</span>
        <strong>{service.bookings}</strong>
        <button className={`status status-button ${service.active ? 'status--confirmed' : 'status--cancelled'}`} onClick={() => { void toggleService(service.id).then(() => notify(service.active ? 'Prestation masquée' : 'Prestation remise en ligne')).catch((error) => notify(error instanceof Error ? error.message : 'Mise à jour impossible', 'error')) }}><i />{service.active ? 'En ligne' : 'Masquée'}</button>
        <div className="row-menu-wrap"><button className="icon-button" onClick={() => openServiceModal(service)} aria-label={`Modifier ${service.name}`}><MoreHorizontal size={18} /></button></div>
      </article>)}
      {!filtered.length ? <div className="empty-state"><Search size={28} /><h3>Aucune prestation trouvée</h3><p>Modifiez votre recherche ou la catégorie.</p></div> : null}
    </section>

    <section className="catalogue-tip panel panel--tinted lace-corner"><span className="catalogue-tip__icon"><Sparkles size={20} /></span><div><span className="eyebrow">Conseil catalogue</span><h2>Gardez les options simples</h2><p>Une prestation principale claire avec quelques suppléments est plus facile à réserver qu’une longue liste de variantes presque identiques.</p></div></section>
  </div>
}
