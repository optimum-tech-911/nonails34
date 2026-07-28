import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2, Clock3,
  Mail, Phone, ShieldCheck, Sparkles, UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import {
  createBooking,
  fetchBookingContext,
  fetchBookingSlots,
  type BookingConfirmation,
  type BookingContext,
  type BookingSlot,
  type PublicService,
} from '../lib/booking'

const formatCurrency = (cents: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100)

const localISODate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const formatDate = (date: string) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date(`${date}T12:00:00`))

export function ReservationPage() {
  const { profile, session } = useAuth()
  const [context, setContext] = useState<BookingContext | null>(null)
  const [selectedService, setSelectedService] = useState<PublicService | null>(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSlot, setSelectedSlot] = useState<BookingSlot | null>(null)
  const [slots, setSlots] = useState<BookingSlot[]>([])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null)

  useEffect(() => {
    let active = true
    fetchBookingContext()
      .then((data) => {
        if (!active) return
        setContext(data)
        setSelectedService(data.services[0] ?? null)
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Réservation indisponible.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!profile) return
    setName((current) => current || profile.fullName)
    setEmail((current) => current || profile.email)
    setPhone((current) => current || profile.phone)
  }, [profile])

  useEffect(() => {
    if (!selectedService || !selectedDate) {
      setSlots([])
      setSelectedSlot(null)
      return
    }
    let active = true
    setSlotsLoading(true)
    setError('')
    fetchBookingSlots(selectedService.id, selectedDate)
      .then((available) => {
        if (!active) return
        setSlots(available)
        setSelectedSlot((current) => available.some((slot) => slot.slot_start === current?.slot_start) ? current : null)
      })
      .catch((slotError) => {
        if (active) setError(slotError instanceof Error ? slotError.message : 'Impossible de charger les créneaux.')
      })
      .finally(() => {
        if (active) setSlotsLoading(false)
      })
    return () => { active = false }
  }, [selectedDate, selectedService])

  const dates = useMemo(() => {
    const count = Math.min(21, context?.settings.booking_window_days ?? 21)
    return Array.from({ length: count }, (_, index) => {
      const date = new Date()
      date.setDate(date.getDate() + index)
      return localISODate(date)
    })
  }, [context?.settings.booking_window_days])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedService || !selectedSlot || !name.trim() || !email.trim() || !phone.trim()) {
      setError('Choisissez une prestation, une date, un créneau et renseignez vos coordonnées.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await createBooking({
        serviceId: selectedService.id,
        startsAt: selectedSlot.slot_start,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        notes: notes.trim(),
      })
      setConfirmation(result)
    } catch (bookingError) {
      setError(bookingError instanceof Error ? bookingError.message : 'La réservation n’a pas pu être enregistrée.')
      if (selectedDate) {
        setSlots(await fetchBookingSlots(selectedService.id, selectedDate).catch(() => []))
        setSelectedSlot(null)
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <section className="booking-page booking-page--state"><Sparkles /><p>Préparation des disponibilités…</p></section>
  }

  if (confirmation) {
    const confirmedDate = new Date(confirmation.starts_at)
    return (
      <section className="booking-page booking-page--success">
        <div className="booking-success-card">
          <span className="booking-success-icon"><CheckCircle2 size={34} /></span>
          <span className="editorial-kicker">Demande enregistrée</span>
          <h1>Votre créneau est pré-réservé.</h1>
          <p>
            La demande est bien arrivée dans le planning de l’atelier. Son statut reste
            « en attente » jusqu’à validation.
          </p>
          <dl>
            <div><dt>Prestation</dt><dd>{confirmation.service_name}</dd></div>
            <div><dt>Date</dt><dd>{confirmedDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}</dd></div>
            <div><dt>Heure</dt><dd>{confirmedDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })}</dd></div>
            <div><dt>Référence</dt><dd>#{confirmation.id.slice(0, 8).toUpperCase()}</dd></div>
          </dl>
          <div className="booking-success-actions">
            {session ? <Link to={profile?.role === 'admin' ? '/admin/reservations' : '/client'}>Voir mon espace <ArrowRight size={16} /></Link> : <Link to="/login">Créer mon espace client <ArrowRight size={16} /></Link>}
            <Link to="/">Retour à l’accueil</Link>
          </div>
        </div>
      </section>
    )
  }

  if (!context?.settings.online_booking_enabled || !context.services.length) {
    return (
      <section className="booking-page booking-page--state">
        <CalendarDays size={34} />
        <h1>La réservation en ligne est momentanément indisponible.</h1>
        <p>Vous pouvez toujours nous écrire depuis la page contact.</p>
        <Link to="/contact">Contacter l’atelier</Link>
      </section>
    )
  }

  return (
    <section className="booking-page">
      <div className="booking-page__intro">
        <span className="editorial-kicker">Réservation en ligne</span>
        <h1>Choisissez votre prochain <em>moment.</em></h1>
        <p>Prestation, date, heure : le créneau est ajouté immédiatement au planning de l’atelier.</p>
        <div className="booking-trust">
          <span><ShieldCheck size={16} />Créneaux en temps réel</span>
          <span><Check size={16} />Demande sans paiement immédiat</span>
        </div>
      </div>

      <form className="booking-shell" onSubmit={submit}>
        <div className="booking-main">
          <section className="booking-step">
            <header><span>01</span><div><h2>Votre prestation</h2><p>Choisissez le temps que vous souhaitez vous accorder.</p></div></header>
            <div className="booking-services">
              {context.services.map((service) => (
                <button
                  type="button"
                  className={selectedService?.id === service.id ? 'is-selected' : ''}
                  key={service.id}
                  onClick={() => { setSelectedService(service); setSelectedSlot(null) }}
                >
                  <span className={`booking-service-dot booking-service-dot--${service.color}`} />
                  <span><strong>{service.name}</strong><small>{service.description}</small></span>
                  <span><strong>{formatCurrency(service.price_cents)}</strong><small>{service.duration_minutes} min</small></span>
                  <i>{selectedService?.id === service.id ? <Check size={14} /> : null}</i>
                </button>
              ))}
            </div>
          </section>

          <section className="booking-step">
            <header><span>02</span><div><h2>Date & heure</h2><p>Seuls les créneaux réellement disponibles sont proposés.</p></div></header>
            <div className="booking-date-strip">
              {dates.map((date) => {
                const value = new Date(`${date}T12:00:00`)
                return (
                  <button type="button" className={selectedDate === date ? 'is-selected' : ''} key={date} onClick={() => setSelectedDate(date)}>
                    <small>{value.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</small>
                    <strong>{value.getDate()}</strong>
                    <span>{value.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</span>
                  </button>
                )
              })}
            </div>
            {selectedDate ? (
              <div className="booking-slots">
                <div className="booking-slots__label"><Clock3 size={15} />{formatDate(selectedDate)}</div>
                {slotsLoading ? <p>Recherche des créneaux…</p> : slots.length ? (
                  <div>{slots.map((slot) => <button type="button" className={selectedSlot?.slot_start === slot.slot_start ? 'is-selected' : ''} key={slot.slot_start} onClick={() => setSelectedSlot(slot)}>{slot.label}</button>)}</div>
                ) : <p>Aucun créneau disponible ce jour. Essayez une autre date.</p>}
              </div>
            ) : <div className="booking-date-hint"><CalendarDays size={18} />Sélectionnez une date pour afficher les heures disponibles.</div>}
          </section>

          <section className="booking-step">
            <header><span>03</span><div><h2>Vos coordonnées</h2><p>Elles permettent à l’atelier de confirmer ou ajuster votre demande.</p></div></header>
            <div className="booking-fields">
              <label><span>Nom complet</span><div><UserRound size={16} /><input required value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Votre nom" /></div></label>
              <label><span>E-mail</span><div><Mail size={16} /><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="vous@email.fr" /></div></label>
              <label><span>Téléphone</span><div><Phone size={16} /><input required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" placeholder="+33 6 00 00 00 00" /></div></label>
              <label className="booking-field--wide"><span>Une précision ? <small>(facultatif)</small></span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} maxLength={1000} placeholder="Longueur actuelle, inspiration, dépose à prévoir…" /></label>
            </div>
          </section>
        </div>

        <aside className="booking-summary">
          <span className="editorial-kicker">Votre sélection</span>
          <h2>{selectedService?.name}</h2>
          <dl>
            <div><dt><Clock3 size={14} />Durée</dt><dd>{selectedService?.duration_minutes} min</dd></div>
            <div><dt><CalendarDays size={14} />Date</dt><dd>{selectedDate ? formatDate(selectedDate) : 'À choisir'}</dd></div>
            <div><dt>Heure</dt><dd>{selectedSlot?.label ?? 'À choisir'}</dd></div>
            <div className="booking-summary__price"><dt>Tarif</dt><dd>{selectedService ? formatCurrency(selectedService.price_cents) : '—'}</dd></div>
          </dl>
          {error ? <p className="booking-error" role="alert">{error}</p> : null}
          <button className="premium-button" type="submit" disabled={!selectedSlot || submitting}>
            {submitting ? 'Enregistrement…' : 'Confirmer ma demande'} {!submitting && <ArrowRight size={16} />}
          </button>
          <small>Le rendez-vous apparaît immédiatement dans le panneau administrateur avec le statut « en attente ».</small>
          <Link to="/contact"><ArrowLeft size={14} />Une question avant de réserver ?</Link>
        </aside>
      </form>
    </section>
  )
}
