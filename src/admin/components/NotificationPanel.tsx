import { AlertTriangle, BellRing, CalendarClock, Check, CreditCard, PackageSearch, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppData } from './AppDataContext'
import { useUI } from './UIContext'

export function NotificationPanel() {
  const { notificationsOpen, setNotificationsOpen, notify } = useUI()
  const { appointments, inventory, messages, markMessageRead } = useAppData()
  const navigate = useNavigate()

  if (!notificationsOpen) return null

  const pendingAppointments = appointments.filter((item) => item.status === 'pending').length
  const lowStock = inventory.filter((item) => item.status !== 'ok').length
  const unreadMessages = messages.filter((item) => item.unread).length
  const outstanding = appointments.filter((item) => item.paymentStatus !== 'paid' && item.status !== 'cancelled').reduce((sum, item) => sum + Math.max(0, item.price - (item.deposit ?? 0)), 0)

  const openPage = (path: string) => {
    navigate(path)
    setNotificationsOpen(false)
  }

  return (
    <>
      <button className="popover-scrim" onClick={() => setNotificationsOpen(false)} aria-label="Fermer les notifications" />
      <aside className="notification-panel panel" aria-label="Notifications">
        <header>
          <div><span className="eyebrow">À surveiller</span><h2>Notifications</h2></div>
          <button className="icon-button icon-button--plain" onClick={() => setNotificationsOpen(false)} aria-label="Fermer"><X size={18} /></button>
        </header>
        <div className="notification-list">
          <button onClick={() => openPage('/admin/reservations')}>
            <span className="notification-icon notification-icon--sand"><CalendarClock size={18} /></span>
            <span><strong>{pendingAppointments} rendez-vous à confirmer</strong><small>Répondez avant que les créneaux ne restent bloqués.</small><time>Maintenant</time></span>
          </button>
          <button onClick={() => openPage('/admin/messages')}>
            <span className="notification-icon notification-icon--mauve"><BellRing size={18} /></span>
            <span><strong>{unreadMessages} messages non lus</strong><small>Ouvrez la boîte de réception pour répondre.</small><time>Maintenant</time></span>
          </button>
          <button onClick={() => openPage('/admin/stock')}>
            <span className="notification-icon notification-icon--rose"><PackageSearch size={18} /></span>
            <span><strong>{lowStock} produits à réapprovisionner</strong><small>Les niveaux sont calculés depuis le stock réel.</small><time>Maintenant</time></span>
          </button>
          <button onClick={() => openPage('/admin/encaissement')}>
            <span className="notification-icon notification-icon--sage"><CreditCard size={18} /></span>
            <span><strong>{outstanding.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })} restent à encaisser</strong><small>{appointments.filter((item) => item.paymentStatus !== 'paid' && item.status !== 'cancelled').length} rendez-vous concernés.</small><time>Maintenant</time></span>
          </button>
        </div>
        <footer>
          <button className="button button--ghost button--full" onClick={() => { void Promise.all(messages.filter((item) => item.unread).map((item) => markMessageRead(item.id))).then(() => { notify('Tous les messages sont marqués comme lus'); setNotificationsOpen(false) }).catch((error) => notify(error instanceof Error ? error.message : 'Mise à jour impossible', 'error')) }}><Check size={16} /> Marquer les messages comme lus</button>
          <p><AlertTriangle size={14} /> Les alertes importantes restent visibles dans les pages concernées.</p>
        </footer>
      </aside>
    </>
  )
}
