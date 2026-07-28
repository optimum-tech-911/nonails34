import { useMemo, useState } from 'react'
import {
  ArrowDownRight, ArrowUpRight, CalendarCheck2, Download, Euro, PieChart, Sparkles,
  TrendingUp, UserRoundCheck, UsersRound
} from 'lucide-react'
import { revenueByMonth, services, team, weeklyBookings } from '../data/mock'
import { formatCurrency } from '../lib/format'
import { useUI } from '../components/UIContext'

type Period = 'month' | 'quarter' | 'year'

export function ReportsPage() {
  const { notify } = useUI()
  const [period, setPeriod] = useState<Period>('month')
  const multiplier = period === 'month' ? 1 : period === 'quarter' ? 2.78 : 9.3
  const metrics = useMemo(() => ({
    revenue: 2790 * multiplier,
    bookings: Math.round(68 * multiplier),
    newClients: Math.round(12 * Math.sqrt(multiplier)),
    retention: period === 'month' ? 74 : period === 'quarter' ? 77 : 79,
  }), [multiplier, period])
  const maxServiceBookings = Math.max(...services.map((service) => service.bookings))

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
      <article className="report-kpi panel"><header><span className="report-kpi__icon report-kpi__icon--mauve"><Euro size={19} /></span><span className="trend trend--up"><ArrowUpRight size={14} />13,4 %</span></header><small>Chiffre d’affaires</small><strong>{formatCurrency(metrics.revenue)}</strong><p>Par rapport à la période précédente</p></article>
      <article className="report-kpi panel"><header><span className="report-kpi__icon report-kpi__icon--sage"><CalendarCheck2 size={19} /></span><span className="trend trend--up"><ArrowUpRight size={14} />8,1 %</span></header><small>Rendez-vous réalisés</small><strong>{metrics.bookings}</strong><p>Taux d’occupation moyen : 76 %</p></article>
      <article className="report-kpi panel"><header><span className="report-kpi__icon report-kpi__icon--sand"><UsersRound size={19} /></span><span className="trend trend--up"><ArrowUpRight size={14} />4</span></header><small>Nouvelles clientes</small><strong>{metrics.newClients}</strong><p>Acquises principalement par recommandation</p></article>
      <article className="report-kpi panel"><header><span className="report-kpi__icon report-kpi__icon--rose"><UserRoundCheck size={19} /></span><span className="trend trend--down"><ArrowDownRight size={14} />1,2 %</span></header><small>Taux de fidélisation</small><strong>{metrics.retention} %</strong><p>Clientes revenues dans les 8 semaines</p></article>
    </section>

    <section className="reports-grid reports-grid--top">
      <article className="panel revenue-report lace-corner"><header className="panel__header"><div><span className="eyebrow">Évolution</span><h2>Chiffre d’affaires</h2><p>Revenu encaissé, hors remboursements.</p></div><div className="report-legend"><span><i />CA mensuel</span><strong>{formatCurrency(2790)}</strong></div></header><RevenueChart /><footer><span><i className="insight-dot insight-dot--positive" /><span><strong>Juillet dépasse déjà juin.</strong><small>Le nail art et le gel naturel expliquent 61 % de la progression.</small></span></span><button className="text-link" onClick={() => notify('Détail du chiffre d’affaires ouvert', 'neutral')}>Voir le détail</button></footer></article>
      <article className="panel booking-report"><header className="panel__header"><div><span className="eyebrow">Planning</span><h2>Demande par jour</h2><p>Moyenne des réservations confirmées.</p></div><span className="panel-metric"><strong>9,5</strong><small>par jour</small></span></header><div className="horizontal-bars">{weeklyBookings.map((item) => <div key={item.label}><span>{item.label}</span><i><b style={{ width: `${item.value / 14 * 100}%` }} /></i><strong>{item.value}</strong></div>)}</div><div className="report-note"><Sparkles size={16} /><span><strong>Opportunité</strong><small>Proposer davantage de créneaux courts le mardi après-midi.</small></span></div></article>
    </section>

    <section className="reports-grid reports-grid--middle">
      <article className="panel service-performance"><header className="panel__header"><div><span className="eyebrow">Catalogue</span><h2>Prestations les plus demandées</h2></div><PieChart size={22} /></header><div className="service-performance__list">{[...services].sort((a, b) => b.bookings - a.bookings).slice(0, 5).map((service, index) => <div key={service.id}><span className={`rank rank--${index + 1}`}>{index + 1}</span><span><strong>{service.name}</strong><small>{service.bookings} réservations · {formatCurrency(service.price)}</small></span><i><b style={{ width: `${service.bookings / maxServiceBookings * 100}%` }} /></i><strong>{Math.round(service.bookings / services.reduce((sum, item) => sum + item.bookings, 0) * 100)} %</strong></div>)}</div></article>
      <article className="panel team-performance"><header className="panel__header"><div><span className="eyebrow">Équipe</span><h2>Performance de la semaine</h2></div><button className="text-link" onClick={() => notify('Rapport équipe ouvert', 'neutral')}>Comparer</button></header><div className="team-performance__list">{team.map((member, index) => <div key={member.id}><span className={`avatar avatar-tone-${index + 1}`}>{member.initials}</span><span><strong>{member.name}</strong><small>{member.role}</small></span><span><small>Occupation</small><strong>{member.occupancy} %</strong></span><span><small>CA</small><strong>{formatCurrency(member.weekRevenue)}</strong></span></div>)}</div></article>
    </section>

    <section className="reports-grid reports-grid--bottom">
      <article className="panel retention-card panel--tinted lace-corner"><span className="retention-ring" style={{ '--value': `${metrics.retention * 3.6}deg` } as React.CSSProperties}><i><strong>{metrics.retention}%</strong><small>fidélisées</small></i></span><div><span className="eyebrow">Relation client</span><h2>Une base solide de clientes régulières</h2><p>Six clientes n’ont pas réservé depuis plus de huit semaines. Une relance personnalisée peut les faire revenir sans campagne massive.</p><button className="button button--ghost button--compact" onClick={() => notify('Segment “À relancer” ouvert', 'neutral')}>Voir les clientes à relancer</button></div></article>
      <article className="panel operational-health"><header><span className="eyebrow">Qualité opérationnelle</span><h2>Des indicateurs sains</h2></header><div><span><strong>1,8 %</strong><small>Taux d’absence</small></span><i className="health-meter"><b style={{ width: '18%' }} /></i><em>Très bon</em></div><div><span><strong>92 %</strong><small>Confirmations à temps</small></span><i className="health-meter"><b style={{ width: '92%' }} /></i><em>Excellent</em></div><div><span><strong>4 min</strong><small>Temps de réponse moyen</small></span><i className="health-meter"><b style={{ width: '76%' }} /></i><em>Rapide</em></div></article>
    </section>
  </div>
}

function RevenueChart() {
  const points = revenueByMonth.map((item, index) => {
    const x = 42 + index * 88
    const y = 235 - ((item.value - 1600) / 1400) * 170
    return { ...item, x, y }
  })
  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const area = `42,235 ${line} ${points.at(-1)?.x ?? 570},235`
  return <div className="revenue-chart"><svg viewBox="0 0 620 270" role="img" aria-label="Évolution du chiffre d’affaires de janvier à juillet"><defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity=".18" /><stop offset="100%" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>{[65, 125, 185, 235].map((y) => <line key={y} x1="42" x2="570" y1={y} y2={y} className="chart-grid-line" />)}<polygon points={area} fill="url(#areaFill)" /><polyline points={line} className="revenue-line" />{points.map((point, index) => <g key={point.label}><circle cx={point.x} cy={point.y} r={index === points.length - 1 ? 6 : 4} className={index === points.length - 1 ? 'chart-point chart-point--active' : 'chart-point'} /><text x={point.x} y="258" textAnchor="middle" className="chart-label">{point.label}</text>{index === points.length - 1 ? <g><rect x={point.x - 35} y={point.y - 42} width="70" height="27" rx="7" className="chart-tooltip-bg" /><text x={point.x} y={point.y - 24} textAnchor="middle" className="chart-tooltip-text">2 790 €</text></g> : null}</g>)}</svg></div>
}
