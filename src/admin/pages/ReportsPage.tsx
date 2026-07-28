import { useMemo, useState } from 'react'
import {
  ArrowUpRight, CalendarCheck2, Download, Euro, PieChart, Sparkles,
  UserRoundCheck, UsersRound
} from 'lucide-react'
import { formatCurrency } from '../lib/format'
import { useUI } from '../components/UIContext'
import { useAppData } from '../components/AppDataContext'

type Period = 'month' | 'quarter' | 'year'

export function ReportsPage() {
  const { notify } = useUI()
  const { appointments, clients, services, team, transactions } = useAppData()
  const [period, setPeriod] = useState<Period>('month')
  const now = new Date()
  const periodStart = new Date(now)
  periodStart.setMonth(now.getMonth() - (period === 'month' ? 1 : period === 'quarter' ? 3 : 12))
  const periodAppointments = appointments.filter((item) => new Date(`${item.date}T${item.time}`) >= periodStart)
  const periodTransactions = transactions.filter((item) => new Date(`${item.date}T${item.time}`) >= periodStart)
  const metrics = useMemo(() => ({
    revenue: periodTransactions.filter((item) => item.status === 'paid').reduce((sum, item) => sum + item.amount, 0),
    bookings: periodAppointments.filter((item) => item.status === 'completed').length,
    newClients: clients.filter((item) => item.tags.includes('Nouvelle cliente')).length,
    retention: clients.length ? Math.round(clients.filter((item) => item.visits > 1).length / clients.length * 100) : 0,
  }), [clients, periodAppointments, periodTransactions])
  const maxServiceBookings = Math.max(1, ...services.map((service) => service.bookings))
  const totalServiceBookings = Math.max(1, services.reduce((sum, item) => sum + item.bookings, 0))
  const monthLabels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc']
  const revenueByMonth = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 6 + index, 1)
    const next = new Date(date.getFullYear(), date.getMonth() + 1, 1)
    return {
      label: monthLabels[date.getMonth()],
      value: transactions.filter((item) => {
        const occurred = new Date(`${item.date}T${item.time}`)
        return item.status === 'paid' && occurred >= date && occurred < next
      }).reduce((sum, item) => sum + item.amount, 0),
    }
  })
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7))
  weekStart.setHours(0, 0, 0, 0)
  const weeklyBookings = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'].map((label, index) => ({
    label,
    value: appointments.filter((item) => {
      const starts = new Date(`${item.date}T${item.time}`)
      const dayStart = new Date(weekStart)
      dayStart.setDate(dayStart.getDate() + index)
      const dayEnd = new Date(dayStart)
      dayEnd.setDate(dayEnd.getDate() + 1)
      return starts >= dayStart && starts < dayEnd && item.status !== 'cancelled'
    }).length,
  }))
  const averageDailyBookings = weeklyBookings.reduce((sum, item) => sum + item.value, 0) / 6

  const exportReport = () => {
    const content = `Rapport L’Atelier\nPériode: ${period}\nChiffre d’affaires: ${formatCurrency(metrics.revenue)}\nRendez-vous: ${metrics.bookings}\nNouvelles clientes: ${metrics.newClients}\nFidélisation: ${metrics.retention}%`
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'rapport-latelier.txt'
    link.click()
    URL.revokeObjectURL(url)
    notify('Rapport exporté')
  }

  return <div className="page reports-page">
    <section className="page-heading"><div><span className="eyebrow">Analyse</span><h1>Rapports</h1><p>Comprenez ce qui remplit le planning, fidélise les clientes et développe le chiffre d’affaires.</p></div><div className="page-heading__actions"><div className="segmented segmented--large"><button className={period === 'month' ? 'active' : ''} onClick={() => setPeriod('month')}>Ce mois</button><button className={period === 'quarter' ? 'active' : ''} onClick={() => setPeriod('quarter')}>Trimestre</button><button className={period === 'year' ? 'active' : ''} onClick={() => setPeriod('year')}>Année</button></div><button className="button button--ghost" onClick={exportReport}><Download size={17} /> Exporter</button></div></section>

    <section className="report-kpis">
      <article className="report-kpi panel"><header><span className="report-kpi__icon report-kpi__icon--mauve"><Euro size={19} /></span><span className="trend trend--up"><ArrowUpRight size={14} />Réel</span></header><small>Chiffre d’affaires</small><strong>{formatCurrency(metrics.revenue)}</strong><p>Paiements encaissés sur la période</p></article>
      <article className="report-kpi panel"><header><span className="report-kpi__icon report-kpi__icon--sage"><CalendarCheck2 size={19} /></span></header><small>Rendez-vous réalisés</small><strong>{metrics.bookings}</strong><p>{periodAppointments.length} rendez-vous enregistrés</p></article>
      <article className="report-kpi panel"><header><span className="report-kpi__icon report-kpi__icon--sand"><UsersRound size={19} /></span></header><small>Nouvelles clientes</small><strong>{metrics.newClients}</strong><p>Fiches portant l’étiquette correspondante</p></article>
      <article className="report-kpi panel"><header><span className="report-kpi__icon report-kpi__icon--rose"><UserRoundCheck size={19} /></span></header><small>Taux de fidélisation</small><strong>{metrics.retention} %</strong><p>Clientes avec plusieurs visites terminées</p></article>
    </section>

    <section className="reports-grid reports-grid--top">
      <article className="panel revenue-report lace-corner"><header className="panel__header"><div><span className="eyebrow">Évolution</span><h2>Chiffre d’affaires</h2><p>Revenu encaissé, hors remboursements.</p></div><div className="report-legend"><span><i />CA mensuel</span><strong>{formatCurrency(revenueByMonth.at(-1)?.value ?? 0)}</strong></div></header><RevenueChart data={revenueByMonth} /><footer><span><i className="insight-dot insight-dot--positive" /><span><strong>Données de caisse synchronisées.</strong><small>Chaque paiement validé alimente automatiquement ce graphique.</small></span></span></footer></article>
      <article className="panel booking-report"><header className="panel__header"><div><span className="eyebrow">Planning</span><h2>Demande par jour</h2><p>Réservations de la semaine en cours.</p></div><span className="panel-metric"><strong>{averageDailyBookings.toFixed(1)}</strong><small>par jour</small></span></header><div className="horizontal-bars">{weeklyBookings.map((item) => <div key={item.label}><span>{item.label}</span><i><b style={{ width: `${item.value / Math.max(1, ...weeklyBookings.map((day) => day.value)) * 100}%` }} /></i><strong>{item.value}</strong></div>)}</div><div className="report-note"><Sparkles size={16} /><span><strong>Lecture directe</strong><small>Les barres reflètent le planning actuel.</small></span></div></article>
    </section>

    <section className="reports-grid reports-grid--middle">
      <article className="panel service-performance"><header className="panel__header"><div><span className="eyebrow">Catalogue</span><h2>Prestations les plus demandées</h2></div><PieChart size={22} /></header><div className="service-performance__list">{[...services].sort((a, b) => b.bookings - a.bookings).slice(0, 5).map((service, index) => <div key={service.id}><span className={`rank rank--${index + 1}`}>{index + 1}</span><span><strong>{service.name}</strong><small>{service.bookings} réservations · {formatCurrency(service.price)}</small></span><i><b style={{ width: `${service.bookings / maxServiceBookings * 100}%` }} /></i><strong>{Math.round(service.bookings / totalServiceBookings * 100)} %</strong></div>)}</div></article>
      <article className="panel team-performance"><header className="panel__header"><div><span className="eyebrow">Équipe</span><h2>Performance de la semaine</h2></div></header><div className="team-performance__list">{team.map((member, index) => <div key={member.id}><span className={`avatar avatar-tone-${index + 1}`}>{member.initials}</span><span><strong>{member.name}</strong><small>{member.role}</small></span><span><small>Occupation</small><strong>{member.occupancy} %</strong></span><span><small>CA</small><strong>{formatCurrency(member.weekRevenue)}</strong></span></div>)}</div></article>
    </section>

    <section className="reports-grid reports-grid--bottom">
      <article className="panel retention-card panel--tinted lace-corner"><span className="retention-ring" style={{ '--value': `${metrics.retention * 3.6}deg` } as React.CSSProperties}><i><strong>{metrics.retention}%</strong><small>fidélisées</small></i></span><div><span className="eyebrow">Relation client</span><h2>Suivi de la fidélisation</h2><p>{clients.filter((client) => client.tags.includes('À relancer')).length} clientes sont actuellement marquées « À relancer ».</p></div></article>
      <article className="panel operational-health"><header><span className="eyebrow">Qualité opérationnelle</span><h2>Indicateurs actuels</h2></header><div><span><strong>{appointments.length ? (appointments.filter((item) => item.status === 'no-show').length / appointments.length * 100).toFixed(1) : '0'} %</strong><small>Taux d’absence</small></span><i className="health-meter"><b style={{ width: `${appointments.length ? appointments.filter((item) => item.status === 'no-show').length / appointments.length * 100 : 0}%` }} /></i><em>Calculé</em></div><div><span><strong>{appointments.length ? Math.round(appointments.filter((item) => item.status === 'confirmed' || item.status === 'completed').length / appointments.length * 100) : 0} %</strong><small>Rendez-vous confirmés</small></span><i className="health-meter"><b style={{ width: `${appointments.length ? appointments.filter((item) => item.status === 'confirmed' || item.status === 'completed').length / appointments.length * 100 : 0}%` }} /></i><em>À jour</em></div></article>
    </section>
  </div>
}

function RevenueChart({ data }: { data: Array<{ label: string; value: number }> }) {
  const maxValue = Math.max(1, ...data.map((item) => item.value))
  const points = data.map((item, index) => {
    const x = 42 + index * 88
    const y = 235 - (item.value / maxValue) * 170
    return { ...item, x, y }
  })
  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const area = `42,235 ${line} ${points.at(-1)?.x ?? 570},235`
  return <div className="revenue-chart"><svg viewBox="0 0 620 270" role="img" aria-label="Évolution du chiffre d’affaires"><defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity=".18" /><stop offset="100%" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>{[65, 125, 185, 235].map((y) => <line key={y} x1="42" x2="570" y1={y} y2={y} className="chart-grid-line" />)}<polygon points={area} fill="url(#areaFill)" /><polyline points={line} className="revenue-line" />{points.map((point, index) => <g key={`${point.label}-${index}`}><circle cx={point.x} cy={point.y} r={index === points.length - 1 ? 6 : 4} className={index === points.length - 1 ? 'chart-point chart-point--active' : 'chart-point'} /><text x={point.x} y="258" textAnchor="middle" className="chart-label">{point.label}</text>{index === points.length - 1 ? <g><rect x={point.x - 35} y={point.y - 42} width="70" height="27" rx="7" className="chart-tooltip-bg" /><text x={point.x} y={point.y - 24} textAnchor="middle" className="chart-tooltip-text">{Math.round(point.value)} €</text></g> : null}</g>)}</svg></div>
}
