import { useEffect, useRef } from 'react'
import { CalendarClock, Check, Clock3, CreditCard, Mail, MessageSquareText, Phone, RotateCcw, UserRound, X, XCircle } from 'lucide-react'
import { formatCurrency, formatDateLongFromISO } from '../lib/format'
import { useAppData } from './AppDataContext'
import { useUI } from './UIContext'

const statusLabel = {
  confirmed: 'Confirmé',
  pending: 'À confirmer',
  completed: 'Terminé',
  cancelled: 'Annulé',
  'no-show': 'Absence',
}

const paymentLabel = {
  paid: 'Payé',
  deposit: 'Acompte versé',
  unpaid: 'À encaisser',
  refunded: 'Remboursé',
}

export function AppointmentDrawer() {
  const { appointmentDrawerId, closeAppointmentDrawer, openAppointment, notify } = useUI()
  const { appointments, updateAppointment } = useAppData()
  const drawerRef = useRef<HTMLElement>(null)
  const appointment = appointments.find((item) => item.id === appointmentDrawerId)

  useEffect(() => {
    if (!appointmentDrawerId) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAppointmentDrawer()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => drawerRef.current?.focus(), 10)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [appointmentDrawerId, closeAppointmentDrawer])

  if (!appointmentDrawerId || !appointment) return null

  const updateStatus = (status: typeof appointment.status) => {
    updateAppointment(appointment.id, { status })
    notify(`Rendez-vous ${statusLabel[status].toLowerCase()}`)
  }

  return (
    <>
      <button className="drawer-scrim" onClick={closeAppointmentDrawer} aria-label="Fermer le détail du rendez-vous" />
      <aside ref={drawerRef} className="drawer appointment-drawer" role="dialog" aria-modal="true" aria-labelledby="appointment-drawer-title" tabIndex={-1}>
        <header className="drawer__header">
          <div><span className="eyebrow">Rendez-vous</span><h2 id="appointment-drawer-title">{appointment.client}</h2></div>
          <button className="icon-button" onClick={closeAppointmentDrawer} aria-label="Fermer"><X size={19} /></button>
        </header>

        <section className="appointment-hero lace-corner">
          <span className="avatar avatar--xl avatar-tone-1">{appointment.initials}</span>
          <div>
            <span className={`status status--${appointment.status}`}><i />{statusLabel[appointment.status]}</span>
            <h3>{appointment.service}</h3>
            <p>{formatDateLongFromISO(appointment.date)} · {appointment.time}</p>
          </div>
        </section>

        <div className="drawer-actions drawer-actions--3">
          <button className="button button--ghost" onClick={() => notify(`Appel de ${appointment.client}`, 'neutral')}><Phone size={16} /> Appeler</button>
          <button className="button button--ghost" onClick={() => notify('Conversation ouverte', 'neutral')}><MessageSquareText size={16} /> Message</button>
          <button className="button button--ghost" onClick={() => { closeAppointmentDrawer(); openAppointment(appointment) }}><RotateCcw size={16} /> Modifier</button>
        </div>

        {appointment.status === 'pending' ? (
          <div className="appointment-alert appointment-alert--warning">
            <CalendarClock size={18} />
            <span><strong>Confirmation nécessaire</strong><small>Le créneau reste réservé mais la cliente n’a pas encore confirmé.</small></span>
            <button className="button button--primary button--compact" onClick={() => updateStatus('confirmed')}><Check size={15} /> Confirmer</button>
          </div>
        ) : null}

        <section className="drawer-section detail-list">
          <span className="eyebrow">Détails</span>
          <dl>
            <div><dt><Clock3 size={15} /> Durée</dt><dd>{appointment.duration} min</dd></div>
            <div><dt><UserRound size={15} /> Avec</dt><dd>{appointment.staff}</dd></div>
            <div><dt><Phone size={15} /> Téléphone</dt><dd>{appointment.phone}</dd></div>
            {appointment.email ? <div><dt><Mail size={15} /> E-mail</dt><dd>{appointment.email}</dd></div> : null}
          </dl>
        </section>

        <section className="drawer-section payment-summary">
          <div className="drawer-section__heading"><span className="eyebrow">Paiement</span><span className={`payment-chip payment-chip--${appointment.paymentStatus}`}>{paymentLabel[appointment.paymentStatus]}</span></div>
          <div className="payment-total"><span>Total de la prestation</span><strong>{formatCurrency(appointment.price)}</strong></div>
          {appointment.deposit ? <div className="payment-line"><span>Acompte déjà versé</span><strong>− {formatCurrency(appointment.deposit)}</strong></div> : null}
          <div className="payment-line payment-line--due"><span>Reste à encaisser</span><strong>{formatCurrency(Math.max(0, appointment.price - (appointment.deposit ?? 0)))}</strong></div>
          {appointment.paymentStatus !== 'paid' ? <button className="button button--primary button--full" onClick={() => { updateAppointment(appointment.id, { paymentStatus: 'paid', status: appointment.status === 'pending' ? 'confirmed' : appointment.status }); notify('Paiement enregistré') }}><CreditCard size={17} /> Encaisser maintenant</button> : null}
        </section>

        <section className="drawer-section">
          <span className="eyebrow">Note interne</span>
          <p className={appointment.notes ? 'note-card' : 'note-card note-card--empty'}>{appointment.notes || 'Aucune note pour ce rendez-vous.'}</p>
        </section>

        <footer className="drawer-danger-zone">
          {appointment.status !== 'cancelled' ? (
            <button className="text-link text-link--danger" onClick={() => updateStatus('cancelled')}><XCircle size={16} /> Annuler le rendez-vous</button>
          ) : (
            <button className="text-link" onClick={() => updateStatus('pending')}><RotateCcw size={16} /> Restaurer le rendez-vous</button>
          )}
        </footer>
      </aside>
    </>
  )
}
