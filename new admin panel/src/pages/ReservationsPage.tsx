import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CalendarDays, ChevronLeft, ChevronRight, Clock3, Filter, ListFilter, MoreHorizontal,
  Search, SlidersHorizontal, Sparkles, UsersRound
} from 'lucide-react'
import type { Appointment } from '../data/mock'
import { formatCurrency, formatDateShort, formatWeekRange, fromISODate, minutesFromTime } from '../lib/format'
import { useUI } from '../components/UIContext'
import { useAppData } from '../components/AppDataContext'

const statusLabel = { confirmed: 'Confirmé', pending: 'À confirmer', completed: 'Terminé', cancelled: 'Annulé', 'no-show': 'Absence' }
const dayFormatter = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' })
const isoLocal = (date: Date) => date.toLocaleDateString('en-CA')

function getWeek(startOffset = 0) {
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  const day = today.getDay() || 7
  const monday = new Date(today)
  monday.setDate(today.getDate() - day + 1 + startOffset * 7)
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    return { iso: isoLocal(date), date, day: dayFormatter.format(date).replace('.', ''), number: date.getDate() }
  })
}

export function ReservationsPage() {
  const { openAppointment, openAppointmentDrawer, notify } = useUI()
  const { appointments, team } = useAppData()
  const [searchParams] = useSearchParams()
  const [view, setView] = useState<'week' | 'day' | 'list'>(() => window.matchMedia('(max-width: 720px)').matches ? 'day' : 'week')
  const [query, setQuery] = useState('')
  const [weekOffset, setWeekOffset] = useState(0)
  const [selectedDay, setSelectedDay] = useState(isoLocal(new Date()))
  const [visibleStaff, setVisibleStaff] = useState<string[]>(team.map((member) => member.id))
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed'>('all')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const activeDayRef = useRef<HTMLButtonElement>(null)

  const weekDays = useMemo(() => getWeek(weekOffset), [weekOffset])

  useEffect(() => {
    if (!weekDays.some((day) => day.iso === selectedDay)) setSelectedDay(weekDays[0].iso)
  }, [weekDays, selectedDay])

  useEffect(() => {
    if (!window.matchMedia('(max-width: 780px)').matches) return
    const frame = window.requestAnimationFrame(() => {
      const activeDay = activeDayRef.current
      const strip = activeDay?.parentElement
      if (!activeDay || !strip) return
      strip.scrollTo({ left: activeDay.offsetLeft - (strip.clientWidth - activeDay.clientWidth) / 2, behavior: 'instant' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [selectedDay, view, weekOffset])

  useEffect(() => {
    const id = searchParams.get('appointment')
    if (id && appointments.some((item) => item.id === id)) openAppointmentDrawer(id)
  }, [appointments, openAppointmentDrawer, searchParams])

  const filtered = useMemo(() => appointments.filter((item) => {
    const matchQuery = `${item.client} ${item.service} ${item.staff} ${item.phone}`.toLowerCase().includes(query.trim().toLowerCase())
    const matchStaff = !item.staffId || visibleStaff.includes(item.staffId)
    const matchStatus = statusFilter === 'all' || item.status === statusFilter
    const inWeek = weekDays.some((day) => day.iso === item.date)
    return matchQuery && matchStaff && matchStatus && inWeek && item.status !== 'cancelled'
  }), [appointments, query, visibleStaff, statusFilter, weekDays])

  const selectedAppointments = filtered.filter((item) => item.date === selectedDay).sort((a, b) => a.time.localeCompare(b.time))
  const weekRevenue = filtered.reduce((sum, item) => sum + item.price, 0)
  const pending = filtered.filter((item) => item.status === 'pending').length
  const occupancy = Math.min(100, Math.round(filtered.reduce((sum, item) => sum + item.duration, 0) / (6 * team.length * 8 * 60) * 100))

  const toggleStaff = (id: string) => setVisibleStaff((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])

  return (
    <div className="page reservations-page">
      <section className="page-heading">
        <div><span className="eyebrow">Planning</span><h1>Réservations</h1><p>Visualisez les disponibilités, confirmez les demandes et évitez les chevauchements.</p></div>
        <button className="button button--primary" onClick={() => openAppointment({ date: selectedDay })}>+ Nouveau rendez-vous</button>
      </section>

      <section className="calendar-toolbar panel panel--flat">
        <div className="toolbar-group">
          <button className="icon-button" onClick={() => setWeekOffset((value) => value - 1)} aria-label="Semaine précédente"><ChevronLeft size={18} /></button>
          <button className="button button--ghost button--compact" onClick={() => setWeekOffset(0)}>Aujourd’hui</button>
          <button className="icon-button" onClick={() => setWeekOffset((value) => value + 1)} aria-label="Semaine suivante"><ChevronRight size={18} /></button>
          <div className="toolbar-title"><strong>{formatWeekRange(weekDays.map((day) => day.iso))}</strong><small>{filtered.length} rendez-vous visibles</small></div>
        </div>
        <div className="toolbar-group toolbar-group--right">
          <label className="search-box search-box--compact"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cliente, prestation…" /></label>
          <div className="filter-popover-wrap">
            <button className={`button button--ghost button--compact ${filtersOpen ? 'is-active' : ''}`} onClick={() => setFiltersOpen(!filtersOpen)}><Filter size={16} /> Filtres {(visibleStaff.length !== team.length || statusFilter !== 'all') ? <i className="filter-dot" /> : null}</button>
            {filtersOpen ? <div className="filter-popover panel"><span className="eyebrow">Statut</span><div className="filter-chips"><button className={statusFilter === 'all' ? 'active' : ''} onClick={() => setStatusFilter('all')}>Tous</button><button className={statusFilter === 'confirmed' ? 'active' : ''} onClick={() => setStatusFilter('confirmed')}>Confirmés</button><button className={statusFilter === 'pending' ? 'active' : ''} onClick={() => setStatusFilter('pending')}>À confirmer</button></div><hr /><span className="eyebrow">Équipe</span>{team.map((member) => <label className="filter-check" key={member.id}><input type="checkbox" checked={visibleStaff.includes(member.id)} onChange={() => toggleStaff(member.id)} /><span className={`avatar avatar--xs avatar-tone-${team.indexOf(member) + 1}`}>{member.initials}</span><span>{member.name}</span></label>)}</div> : null}
          </div>
          <div className="segmented" aria-label="Type de vue"><button className={view === 'week' ? 'active' : ''} onClick={() => setView('week')}>Semaine</button><button className={view === 'day' ? 'active' : ''} onClick={() => setView('day')}>Jour</button><button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}><ListFilter size={14} /><span className="sr-only">Liste</span></button></div>
        </div>
      </section>

      <section className="calendar-kpis">
        <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--mauve"><CalendarDays size={17} /></span><span><small>Cette semaine</small><strong>{filtered.length} rendez-vous</strong></span></article>
        <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sage"><UsersRound size={17} /></span><span><small>Occupation estimée</small><strong>{occupancy} %</strong></span></article>
        <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sand"><Sparkles size={17} /></span><span><small>À confirmer</small><strong>{pending}</strong></span></article>
        <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--rose"><Clock3 size={17} /></span><span><small>Prévision</small><strong>{formatCurrency(weekRevenue)}</strong></span></article>
      </section>

      <section className="calendar-layout calendar-layout--wide">
        <aside className="calendar-summary panel">
          <span className="eyebrow">Équipe visible</span>
          <h2>{visibleStaff.length} sur {team.length}</h2>
          <div className="filter-list">
            {team.map((member, index) => <label key={member.id}><input type="checkbox" checked={visibleStaff.includes(member.id)} onChange={() => toggleStaff(member.id)} /><span className={`avatar avatar--xs avatar-tone-${index + 1}`}>{member.initials}</span><span>{member.name.split(' ')[0]}</span><small>{filtered.filter((item) => item.staffId === member.id).length}</small></label>)}
          </div>
          <hr />
          <span className="eyebrow">Repères</span>
          <div className="legend-list"><span><i className="legend-dot legend-dot--confirmed" />Confirmé</span><span><i className="legend-dot legend-dot--pending" />À confirmer</span><span><i className="legend-dot legend-dot--paid" />Déjà payé</span></div>
          <button className="text-link text-link--full" onClick={() => notify('Gestion des disponibilités ouverte', 'neutral')}><SlidersHorizontal size={16} /> Gérer les disponibilités</button>
        </aside>

        <div className="calendar-board panel">
          <div className="week-strip">
            {weekDays.map((day) => {
              const count = filtered.filter((item) => item.date === day.iso).length
              return <button ref={selectedDay === day.iso ? activeDayRef : undefined} key={day.iso} className={selectedDay === day.iso ? 'active' : ''} onClick={() => { setSelectedDay(day.iso); if (view === 'list') setView('day') }}><span>{day.day}</span><strong>{day.number}</strong><small>{count} rdv</small></button>
            })}
          </div>

          {view === 'week' ? <WeekCalendar days={weekDays} appointments={filtered} onOpen={openAppointmentDrawer} onCreate={(date, time) => openAppointment({ date, time })} /> : null}
          {view === 'day' ? <DayCalendar appointments={selectedAppointments} selectedDay={selectedDay} onOpen={openAppointmentDrawer} onCreate={(time) => openAppointment({ date: selectedDay, time })} /> : null}
          {view === 'list' ? <ListCalendar appointments={filtered} onOpen={openAppointmentDrawer} /> : null}
        </div>
      </section>
    </div>
  )
}

function WeekCalendar({ days, appointments, onOpen, onCreate }: { days: ReturnType<typeof getWeek>; appointments: Appointment[]; onOpen: (id: string) => void; onCreate: (date: string, time: string) => void }) {
  const hours = Array.from({ length: 10 }, (_, index) => `${String(index + 9).padStart(2, '0')}:00`)
  return <div className="week-calendar-scroll"><div className="week-calendar"><div className="week-time-rail">{hours.map((hour) => <span key={hour}>{hour}</span>)}</div>{days.map((day) => <div className="week-day-column" key={day.iso} onDoubleClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); const ratio = (event.clientY - rect.top) / rect.height; const minutes = Math.round((9 * 60 + ratio * 9 * 60) / 30) * 30; onCreate(day.iso, `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`) }}>{appointments.filter((item) => item.date === day.iso).map((appointment) => <CompactBookingCard key={appointment.id} appointment={appointment} onClick={() => onOpen(appointment.id)} />)}</div>)}</div></div>
}

function DayCalendar({ appointments, selectedDay, onOpen, onCreate }: { appointments: Appointment[]; selectedDay: string; onOpen: (id: string) => void; onCreate: (time: string) => void }) {
  const hours = Array.from({ length: 10 }, (_, index) => `${String(index + 9).padStart(2, '0')}:00`)
  return <div className="day-agenda day-agenda--refined"><div className="time-rail">{hours.map((time) => <span key={time}>{time}</span>)}</div><div className="booking-column" onDoubleClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); const ratio = (event.clientY - rect.top) / rect.height; const minutes = Math.round((9 * 60 + ratio * 9 * 60) / 30) * 30; onCreate(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`) }}>{appointments.length ? appointments.map((appointment) => <BookingCard key={appointment.id} appointment={appointment} onClick={() => onOpen(appointment.id)} />) : <div className="empty-state"><CalendarDays size={28} /><h3>Aucun rendez-vous</h3><p>Double-cliquez dans le planning pour créer un créneau le {formatDateShort(fromISODate(selectedDay))}.</p></div>}</div></div>
}

function ListCalendar({ appointments, onOpen }: { appointments: Appointment[]; onOpen: (id: string) => void }) {
  return <div className="reservation-list"><div className="reservation-list__head"><span>Horaire</span><span>Cliente & prestation</span><span>Membre</span><span>Paiement</span><span>Statut</span><span /></div>{appointments.length ? [...appointments].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).map((appointment) => <button className="reservation-list__row" key={appointment.id} onClick={() => onOpen(appointment.id)}><span><strong>{formatDateShort(fromISODate(appointment.date))}</strong><small>{appointment.time}</small></span><span className="reservation-list__identity"><i className="avatar avatar--xs">{appointment.initials}</i><span><strong>{appointment.client}</strong><small>{appointment.service} · {appointment.duration} min</small></span></span><span>{appointment.staff}</span><span>{formatCurrency(appointment.price)}<small>{appointment.paymentStatus === 'paid' ? 'Payé' : appointment.paymentStatus === 'deposit' ? 'Acompte' : 'À encaisser'}</small></span><span className={`status status--${appointment.status}`}><i />{statusLabel[appointment.status]}</span><MoreHorizontal size={17} /></button>) : <div className="empty-state"><Search size={28} /><h3>Aucun résultat</h3><p>Modifiez les filtres ou la recherche.</p></div>}</div>
}

function CompactBookingCard({ appointment, onClick }: { appointment: Appointment; onClick: () => void }) {
  const start = minutesFromTime(appointment.time)
  const top = ((start - 9 * 60) / (9 * 60)) * 100
  const height = Math.max(6.5, (appointment.duration / (9 * 60)) * 100)
  return <button className={`compact-booking compact-booking--${appointment.status} compact-booking--${appointment.staffId ?? 'default'}`} style={{ top: `${top}%`, height: `${height}%` }} onClick={(event) => { event.stopPropagation(); onClick() }}><strong>{appointment.time} · {appointment.client}</strong><small>{appointment.service}</small>{appointment.duration >= 75 ? <span>{appointment.staff.split(' ')[0]}</span> : null}</button>
}

function BookingCard({ appointment, onClick }: { appointment: Appointment; onClick: () => void }) {
  const start = minutesFromTime(appointment.time)
  const top = ((start - 9 * 60) / (9 * 60)) * 100
  const height = Math.max(9, (appointment.duration / (9 * 60)) * 100)
  return <button className={`booking-card booking-card--${appointment.status}`} style={{ top: `${top}%`, height: `${height}%` }} onClick={(event) => { event.stopPropagation(); onClick() }}><span className="booking-card__time">{appointment.time}<small>{appointment.duration} min</small></span><span className="booking-card__main"><strong>{appointment.client}</strong><span>{appointment.service} · {appointment.staff}</span></span><span className={`payment-chip payment-chip--${appointment.paymentStatus}`}>{appointment.paymentStatus === 'paid' ? 'Payé' : appointment.paymentStatus === 'deposit' ? 'Acompte' : 'À encaisser'}</span><span className={`status status--${appointment.status}`}><i />{statusLabel[appointment.status]}</span><MoreHorizontal size={17} /></button>
}
