import { Link } from 'react-router-dom'
import {
  ArrowRight, CalendarDays, CheckCircle2, Clock3, CreditCard, Euro, MessageSquareText,
  PackageSearch, Sparkles, TrendingUp, UserPlus, UsersRound
} from 'lucide-react'
import { activity, revenueByMonth, weeklyBookings } from '../data/mock'
import { formatCurrency, formatDateLong, getGreeting } from '../lib/format'
import { useUI } from '../components/UIContext'
import { useAppData } from '../components/AppDataContext'

const statusLabel = {
  confirmed: 'Confirmé', pending: 'À confirmer', completed: 'Terminé', cancelled: 'Annulé', 'no-show': 'Absence',
}

const activityIcon = {
  booking: CalendarDays,
  message: MessageSquareText,
  payment: CreditCard,
  stock: PackageSearch,
  client: UserPlus,
}

export function OverviewPage() {
  const { openAppointment, openAppointmentDrawer, notify } = useUI()
  const { appointments, clients, messages, inventory, transactions } = useAppData()
  const todayISO = new Date().toLocaleDateString('en-CA')
  const todayAppointments = appointments.filter((item) => item.date === todayISO && item.status !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time))
  const confirmedToday = todayAppointments.filter((item) => item.status === 'confirmed').length
  const pendingToday = todayAppointments.filter((item) => item.status === 'pending').length
  const unreadMessages = messages.filter((item) => item.unread).length
  const stockAlerts = inventory.filter((item) => item.status !== 'ok').length
  const paidRevenue = transactions.filter((item) => item.status === 'paid').reduce((sum, item) => sum + item.amount, 0)
  const maxRevenue = Math.max(...revenueByMonth.map((item) => item.value))
  const maxBookings = Math.max(...weeklyBookings.map((item) => item.value))

  return (
    <div className="page page--overview">
      <section className="hero-heading hero-heading--dashboard">
        <div>
          <span className="eyebrow">{formatDateLong()}</span>
          <h1>{getGreeting()} Sarah</h1>
          <p>Votre journée est organisée. Voici ce qui mérite votre attention.</p>
        </div>
        <div className="hero-heading__actions">
          <span className="day-health"><i />{confirmedToday} rendez-vous confirmés</span>
          <button className="button button--primary hero-heading__action" onClick={() => openAppointment()}>+ Nouveau rendez-vous</button>
        </div>
      </section>

      <section className="stats-grid" aria-label="Indicateurs principaux">
        <article className="stat-card stat-card--interactive" onClick={() => notify('Vue mensuelle des rendez-vous', 'neutral')}>
          <span className="stat-card__icon stat-card__icon--rose"><CalendarDays size={19} /></span>
          <div><span>Rendez-vous ce mois</span><strong>68</strong><small className="positive"><TrendingUp size={12} /> +12 % vs. juin</small></div>
          <span className="stat-card__sparkline"><i style={{ height: '33%' }} /><i style={{ height: '46%' }} /><i style={{ height: '39%' }} /><i style={{ height: '64%' }} /><i style={{ height: '78%' }} /></span>
        </article>
        <article className="stat-card stat-card--interactive" onClick={() => notify('Rapport de chiffre d’affaires', 'neutral')}>
          <span className="stat-card__icon stat-card__icon--sand"><Euro size={19} /></span>
          <div><span>Chiffre d’affaires</span><strong>{formatCurrency(2790)}</strong><small className="positive"><TrendingUp size={12} /> +13,4 % vs. juin</small></div>
          <span className="stat-card__sparkline"><i style={{ height: '28%' }} /><i style={{ height: '42%' }} /><i style={{ height: '58%' }} /><i style={{ height: '52%' }} /><i style={{ height: '82%' }} /></span>
        </article>
        <article className="stat-card stat-card--interactive" onClick={() => notify('Liste des nouvelles clientes', 'neutral')}>
          <span className="stat-card__icon stat-card__icon--sage"><UsersRound size={19} /></span>
          <div><span>Nouvelles clientes</span><strong>{clients.filter((client) => client.tags.includes('Nouvelle cliente')).length + 8}</strong><small>depuis le 1er du mois</small></div>
          <span className="stat-card__mini-avatar"><i>AB</i><i>ZL</i><i>+8</i></span>
        </article>
        <article className="stat-card stat-card--interactive" onClick={() => notify('Priorités ouvertes', 'neutral')}>
          <span className="stat-card__icon stat-card__icon--blush"><MessageSquareText size={19} /></span>
          <div><span>À traiter maintenant</span><strong>{unreadMessages + pendingToday + stockAlerts}</strong><small>{unreadMessages} messages · {pendingToday} confirmations</small></div>
          <span className="stat-card__priority"><i /> Prioritaire</span>
        </article>
      </section>

      <section className="dashboard-grid dashboard-grid--primary">
        <article className="panel agenda-panel">
          <header className="panel__header">
            <div><span className="eyebrow">Aujourd’hui</span><h2>Votre agenda</h2><p>{todayAppointments.length} rendez-vous · {formatCurrency(todayAppointments.reduce((sum, item) => sum + item.price, 0))} prévus</p></div>
            <Link to="/reservations" className="text-link">Voir le calendrier <ArrowRight size={16} /></Link>
          </header>
          <div className="agenda-list">
            {todayAppointments.length ? todayAppointments.slice(0, 5).map((appointment) => (
              <button key={appointment.id} className="agenda-row" onClick={() => openAppointmentDrawer(appointment.id)}>
                <time>{appointment.time}</time>
                <span className={`timeline-dot timeline-dot--${appointment.status}`} />
                <span className="agenda-row__content">
                  <strong>{appointment.service}</strong>
                  <span><i className="avatar avatar--xs">{appointment.initials}</i>{appointment.client}<Clock3 size={14} />{appointment.duration} min</span>
                </span>
                <span className={`status status--${appointment.status}`}><i />{statusLabel[appointment.status]}</span>
                <ArrowRight className="agenda-row__arrow" size={16} />
              </button>
            )) : (
              <div className="empty-state empty-state--compact"><CalendarDays size={28} /><h3>Aucun rendez-vous aujourd’hui</h3><p>Profitez de cette journée ou ajoutez un nouveau créneau.</p><button className="button button--primary button--compact" onClick={() => openAppointment()}>Ajouter un rendez-vous</button></div>
            )}
          </div>
          <footer className="agenda-footer">
            <span><i className="avatar avatar--xs avatar-tone-1">SM</i><i className="avatar avatar--xs avatar-tone-2">CM</i><i className="avatar avatar--xs avatar-tone-3">ID</i><small>3 membres planifiés</small></span>
            <strong>{confirmedToday}/{todayAppointments.length} confirmés</strong>
          </footer>
        </article>

        <article className="panel panel--tinted growth-panel lace-corner">
          <header className="panel__header">
            <div><span className="eyebrow">Ce mois-ci</span><h2>Un atelier qui grandit</h2><p>Revenu mensuel encaissé</p></div>
            <span className="panel-metric"><strong>+13,4 %</strong><small>progression</small></span>
          </header>
          <div className="bar-chart bar-chart--refined" aria-label="Chiffre d’affaires mensuel">
            <div className="chart-axis"><span>3 000 €</span><span>1 500 €</span><span>0 €</span></div>
            <div className="chart-bars">
              {revenueByMonth.map((item, index) => (
                <div className="chart-bar-wrap" key={item.label}>
                  <span className={`chart-bar ${index === revenueByMonth.length - 1 ? 'chart-bar--active' : ''}`} style={{ height: `${Math.max(18, (item.value / maxRevenue) * 100)}%` }}>
                    {index === revenueByMonth.length - 1 ? <b>{formatCurrency(item.value)}</b> : null}
                  </span>
                  <small>{item.label}</small>
                </div>
              ))}
            </div>
          </div>
          <footer className="chart-footer"><span><i />Objectif mensuel : 3 200 €</span><strong>87 % atteint</strong></footer>
        </article>
      </section>

      <section className="attention-panel panel">
        <div><span className="eyebrow">À ne pas oublier</span><h2>Trois actions pour garder la journée fluide</h2><p>Les priorités sont classées selon leur impact sur les clientes et l’équipe.</p></div>
        <Link className="quick-action" to="/messages"><MessageSquareText size={18} /><span><strong>Répondre aux messages</strong><small>{unreadMessages} conversations non lues</small></span><ArrowRight size={17} /></Link>
        <Link className="quick-action" to="/reservations"><CheckCircle2 size={18} /><span><strong>Confirmer les rendez-vous</strong><small>{pendingToday} demandes aujourd’hui</small></span><ArrowRight size={17} /></Link>
        <Link className="quick-action" to="/stock"><PackageSearch size={18} /><span><strong>Préparer la commande</strong><small>{stockAlerts} produits à surveiller</small></span><ArrowRight size={17} /></Link>
      </section>

      <section className="dashboard-grid dashboard-grid--secondary">
        <article className="panel activity-panel">
          <header className="panel__header"><div><span className="eyebrow">Activité récente</span><h2>Ce qui vient de se passer</h2></div><button className="text-link" onClick={() => notify('Historique complet ouvert', 'neutral')}>Tout voir <ArrowRight size={16} /></button></header>
          <div className="activity-list">
            {activity.map((item) => {
              const Icon = activityIcon[item.type]
              return <div className="activity-item" key={item.id}><span className={`activity-icon activity-icon--${item.type}`}><Icon size={16} /></span><span><strong>{item.title}</strong><small>{item.detail}</small></span><time>{item.time}</time></div>
            })}
          </div>
        </article>

        <article className="panel weekly-panel">
          <header className="panel__header"><div><span className="eyebrow">Rythme de la semaine</span><h2>Réservations par jour</h2></div><span className="panel-metric"><strong>57</strong><small>au total</small></span></header>
          <div className="weekly-chart" aria-label="Réservations par jour">
            {weeklyBookings.map((item) => <div key={item.label}><span className="weekly-chart__bar"><i style={{ height: `${(item.value / maxBookings) * 100}%` }}><b>{item.value}</b></i></span><small>{item.label}</small></div>)}
          </div>
          <div className="weekly-insight"><Sparkles size={17} /><span><strong>Samedi est presque complet.</strong><small>Il reste deux créneaux courts avant 12 h.</small></span></div>
        </article>
      </section>

      <section className="cash-summary panel panel--flat">
        <div><span className="stat-card__icon stat-card__icon--sage"><CreditCard size={19} /></span><span><small>Encaissements récents</small><strong>{formatCurrency(paidRevenue)}</strong></span></div>
        <p>Les paiements, acomptes et pourboires sont regroupés dans un seul suivi.</p>
        <Link to="/encaissement" className="button button--ghost button--compact">Ouvrir la caisse <ArrowRight size={16} /></Link>
      </section>
    </div>
  )
}
