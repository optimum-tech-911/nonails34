import { AlertTriangle, BellRing, CalendarClock, Check, CreditCard, PackageSearch, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppData } from './AppDataContext'
import { useUI } from './UIContext'

export function NotificationPanel() {
  const { notificationsOpen, setNotificationsOpen, notify } = useUI()
  const { appointments, inventory, messages } = useAppData()
  const navigate = useNavigate()

  if (!notificationsOpen) return null

  const pendingAppointments = appointments.filter((item) => item.status === 'pending').length
  const lowStock = inventory.filter((item) => item.status !== 'ok').length
  const unreadMessages = messages.filter((item) => item.unread).length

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
          <button onClick={() => openPage('/reservations')}>
            <span className="notification-icon notification-icon--sand"><CalendarClock size={18} /></span>
            <span><strong>{pendingAppointments} rendez-vous à confirmer</strong><small>Répondez avant que les créneaux ne restent bloqués.</small><time>Maintenant</time></span>
          </button>
          <button onClick={() => openPage('/messages')}>
            <span className="notification-icon notification-icon--mauve"><BellRing size={18} /></span>
            <span><strong>{unreadMessages} messages non lus</strong><small>Nina et Sofia attendent une réponse.</small><time>Il y a 28 min</time></span>
          </button>
          <button onClick={() => openPage('/stock')}>
            <span className="notification-icon notification-icon--rose"><PackageSearch size={18} /></span>
            <span><strong>{lowStock} produits à réapprovisionner</strong><small>Un produit est déjà épuisé.</small><time>Il y a 2 h</time></span>
          </button>
          <button onClick={() => openPage('/encaissement')}>
            <span className="notification-icon notification-icon--sage"><CreditCard size={18} /></span>
            <span><strong>35 € restent à encaisser</strong><small>Dépose & soin de Nina Rossi aujourd’hui.</small><time>À 14:45</time></span>
          </button>
        </div>
        <footer>
          <button className="button button--ghost button--full" onClick={() => { notify('Toutes les notifications sont marquées comme lues'); setNotificationsOpen(false) }}><Check size={16} /> Tout marquer comme lu</button>
          <p><AlertTriangle size={14} /> Les alertes importantes restent visibles dans les pages concernées.</p>
        </footer>
      </aside>
    </>
  )
}
