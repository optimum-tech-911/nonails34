import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CalendarDays, Check, Clock3, CreditCard, Euro, Sparkles, UserRound, UsersRound, X } from 'lucide-react'
import { dateOffsetISO } from '../data/types'
import { formatCurrency, minutesFromTime, timeFromMinutes } from '../lib/format'
import { useAppData } from './AppDataContext'
import { useUI } from './UIContext'

const buildTimeSlots = (start = '09:00', end = '18:00') => {
  const startMinutes = minutesFromTime(start)
  const endMinutes = minutesFromTime(end)
  return Array.from(
    { length: Math.max(1, Math.floor((endMinutes - startMinutes) / 30) + 1) },
    (_, index) => timeFromMinutes(startMinutes + index * 30),
  )
}
const nextOpenDateISO = () => {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + 1)
  if (date.getDay() === 0) date.setDate(date.getDate() + 1)
  return date.toLocaleDateString('en-CA')
}

export function AppointmentModal() {
  const { appointmentOpen, appointmentPrefill, closeAppointment, notify } = useUI()
  const { appointments, clients, services, team, settings, createAppointment, updateAppointment } = useAppData()
  const dialogRef = useRef<HTMLDivElement>(null)
  const firstFieldRef = useRef<HTMLInputElement>(null)
  const isEditing = Boolean(appointmentPrefill?.id)

  const [clientName, setClientName] = useState('')
  const [phone, setPhone] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [staffId, setStaffId] = useState('')
  const [date, setDate] = useState(nextOpenDateISO())
  const [time, setTime] = useState('10:00')
  const [status, setStatus] = useState<'confirmed' | 'pending'>('confirmed')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const activeServices = useMemo(() => services.filter((item) => item.active), [services])
  const selectedService = services.find((item) => item.id === serviceId) ?? activeServices[0]
  const selectedStaff = team.find((item) => item.id === staffId) ?? team[0]
  const selectedClient = clients.find((client) => client.name.toLowerCase() === clientName.trim().toLowerCase())
  const dayName = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'][new Date(`${date}T12:00:00`).getDay()]
  const dayHours = settings.openingHours[dayName] ?? { enabled: dayName !== 'Dimanche', start: '09:00', end: '18:00' }
  const timeSlots = useMemo(() => buildTimeSlots(dayHours.start, dayHours.end), [dayHours.end, dayHours.start])

  useEffect(() => {
    if (!appointmentOpen) return
    const matchingService = services.find((item) => item.id === appointmentPrefill?.serviceId || item.name === appointmentPrefill?.service)
    const matchingStaff = team.find((item) => item.id === appointmentPrefill?.staffId || item.name === appointmentPrefill?.staff)
    setClientName(appointmentPrefill?.client ?? '')
    setPhone(appointmentPrefill?.phone ?? '')
    setServiceId(matchingService?.id ?? activeServices[0]?.id ?? '')
    setStaffId(matchingStaff?.id ?? team[0]?.id ?? '')
    setDate(appointmentPrefill?.date ?? nextOpenDateISO())
    setTime(appointmentPrefill?.time ?? '10:00')
    setStatus(appointmentPrefill?.status === 'pending' ? 'pending' : 'confirmed')
    setNotes(appointmentPrefill?.notes ?? '')
    setError('')

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAppointment()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => firstFieldRef.current?.focus(), 20)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [activeServices, appointmentOpen, appointmentPrefill, closeAppointment, services, team])

  useEffect(() => {
    if (selectedClient) setPhone(selectedClient.phone)
  }, [selectedClient])

  useEffect(() => {
    if (!timeSlots.includes(time)) setTime(timeSlots[0] ?? '09:00')
  }, [time, timeSlots])

  const conflict = useMemo(() => appointments.find((item) => {
    if (item.id === appointmentPrefill?.id || item.status === 'cancelled') return false
    if (item.date !== date || item.staffId !== staffId) return false
    const existingStart = minutesFromTime(item.time)
    const existingEnd = existingStart + item.duration
    const candidateStart = minutesFromTime(time)
    const candidateEnd = candidateStart + (selectedService?.duration ?? 60)
    return candidateStart < existingEnd && candidateEnd > existingStart
  }), [appointments, appointmentPrefill?.id, date, staffId, time, selectedService?.duration])

  if (!appointmentOpen || !selectedService) return null

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (clientName.trim().length < 2) {
      setError('Indiquez le nom de la cliente.')
      firstFieldRef.current?.focus()
      return
    }
    if (!phone.trim()) {
      setError('Ajoutez un numéro de téléphone pour les confirmations.')
      return
    }
    if (!dayHours.enabled) {
      setError(`L’atelier est fermé le ${dayName.toLowerCase()}. Choisissez un autre jour.`)
      return
    }
    if (conflict) {
      setError(`${selectedStaff?.name ?? 'Le planning'} a déjà un rendez-vous qui chevauche ce créneau.`)
      return
    }

    const payload = {
      date,
      time,
      duration: selectedService.duration,
      client: clientName.trim(),
      clientId: selectedClient?.id,
      service: selectedService.name,
      serviceId: selectedService.id,
      staff: selectedStaff?.name ?? 'Non assigné',
      staffId: selectedStaff?.id,
      price: selectedService.price,
      deposit: selectedService.deposit || undefined,
      phone: phone.trim(),
      email: selectedClient?.email,
      notes: notes.trim() || undefined,
      source: 'internal' as const,
      status,
      paymentStatus: appointmentPrefill?.paymentStatus ?? (selectedService.deposit ? 'deposit' as const : 'unpaid' as const),
    }

    try {
      if (appointmentPrefill?.id) {
        await updateAppointment(appointmentPrefill.id, payload)
        notify(`Rendez-vous de ${clientName.trim()} mis à jour`)
      } else {
        await createAppointment(payload)
        notify(`Rendez-vous créé pour ${clientName.trim()}`)
      }
      closeAppointment()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Impossible d’enregistrer le rendez-vous.')
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={closeAppointment}>
      <div
        ref={dialogRef}
        className="modal-card modal-card--appointment lace-corner"
        role="dialog"
        aria-modal="true"
        aria-labelledby="appointment-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-card__header">
          <div>
            <span className="eyebrow">{isEditing ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous'}</span>
            <h2 id="appointment-title">{isEditing ? 'Ajuster ce moment' : 'Ajouter un moment à l’agenda'}</h2>
            <p>{isEditing ? 'Les changements seront visibles immédiatement dans le planning.' : 'Toutes les informations utiles, sans surcharger l’équipe.'}</p>
          </div>
          <button className="icon-button" onClick={closeAppointment} aria-label="Fermer"><X size={19} /></button>
        </div>

        <form onSubmit={submit} className="appointment-form">
          <div className="appointment-form__fields">
            {error ? <div className="form-alert" role="alert"><AlertCircle size={17} /><span>{error}</span></div> : null}

            <div className="form-grid form-grid--2">
              <label className="field">
                <span>Cliente</span>
                <div className="field-control">
                  <UserRound size={17} />
                  <input ref={firstFieldRef} list="client-list" value={clientName} onChange={(event) => setClientName(event.target.value)} placeholder="Nom de la cliente" autoComplete="off" />
                </div>
                <datalist id="client-list">{clients.map((client) => <option key={client.id} value={client.name}>{client.phone}</option>)}</datalist>
              </label>
              <label className="field">
                <span>Téléphone</span>
                <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" placeholder="06 00 00 00 00" />
              </label>
            </div>

            <label className="field">
              <span>Prestation</span>
              <select value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
                {activeServices.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.duration} min · {formatCurrency(item.price)}</option>)}
              </select>
            </label>

            <div className="form-grid form-grid--2">
              <label className="field">
                <span>Membre de l’équipe</span>
                <div className="field-control field-control--select"><UsersRound size={17} /><select value={staffId} onChange={(event) => setStaffId(event.target.value)}><option value="">Non assigné</option>{team.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></div>
              </label>
              <label className="field">
                <span>Statut initial</span>
                <select value={status} onChange={(event) => setStatus(event.target.value as 'confirmed' | 'pending')}>
                  <option value="confirmed">Confirmé</option>
                  <option value="pending">À confirmer</option>
                </select>
              </label>
            </div>

            <div className="form-grid form-grid--2">
              <label className="field">
                <span>Date</span>
                <div className="field-control"><CalendarDays size={17} /><input type="date" min={dateOffsetISO(0)} value={date} onChange={(event) => setDate(event.target.value)} /></div>
              </label>
              <label className="field">
                <span>Heure de début</span>
                <div className="field-control field-control--select"><Clock3 size={17} /><select value={time} onChange={(event) => setTime(event.target.value)}>{timeSlots.map((slot) => <option key={slot}>{slot}</option>)}</select></div>
              </label>
            </div>

            {conflict ? <div className="availability-warning"><AlertCircle size={16} /><span>Conflit avec {conflict.client}, {conflict.time}–{timeFromMinutes(minutesFromTime(conflict.time) + conflict.duration)}.</span></div> : <div className="availability-ok"><Check size={16} /><span>Créneau disponible{selectedStaff ? ` pour ${selectedStaff.name}` : ''}.</span></div>}

            <label className="field">
              <span>Note interne <em>facultatif</em></span>
              <textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Préférences, inspiration, consigne particulière…" />
            </label>
          </div>

          <aside className="appointment-summary">
            <span className={`service-preview service-preview--${selectedService.color}`}><Sparkles size={21} /></span>
            <span className="eyebrow">Résumé</span>
            <h3>{selectedService.name}</h3>
            <p>{selectedService.description}</p>
            <dl>
              <div><dt><Clock3 size={15} /> Durée</dt><dd>{selectedService.duration} min</dd></div>
              <div><dt><Euro size={15} /> Prestation</dt><dd>{formatCurrency(selectedService.price)}</dd></div>
              <div><dt><CreditCard size={15} /> Acompte</dt><dd>{selectedService.deposit ? formatCurrency(selectedService.deposit) : 'Aucun'}</dd></div>
            </dl>
            <div className="appointment-summary__total"><span>Total</span><strong>{formatCurrency(selectedService.price)}</strong></div>
            <small>Un rappel automatique sera envoyé 24 h avant si cette option est activée.</small>
          </aside>

          <div className="modal-actions modal-actions--wide">
            <button type="button" className="button button--ghost" onClick={closeAppointment}>Annuler</button>
            <button type="submit" className="button button--primary" disabled={Boolean(conflict)}>{isEditing ? 'Enregistrer les changements' : 'Créer le rendez-vous'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
