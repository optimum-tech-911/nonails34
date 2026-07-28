import { useMemo, useState } from 'react'
import {
  Banknote, CheckCircle2, CreditCard, Euro, Gift, Link2, MoreHorizontal, ReceiptText,
  Search, Smartphone, Sparkles, WalletCards
} from 'lucide-react'
import type { Appointment } from '../data/types'
import { formatCurrency, formatDateShortFromISO } from '../lib/format'
import { useAppData } from '../components/AppDataContext'
import { useUI } from '../components/UIContext'

type PaymentMethod = 'Carte' | 'Espèces' | 'Lien de paiement'

export function CheckoutPage() {
  const { appointments, transactions, recordPayment } = useAppData()
  const { notify, openAppointmentDrawer } = useUI()
  const [tab, setTab] = useState<'due' | 'history'>('due')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Appointment | null>(null)

  const dueAppointments = useMemo(() => appointments.filter((item) => item.paymentStatus !== 'paid' && item.status !== 'cancelled').filter((item) => `${item.client} ${item.service}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), [appointments, query])
  const paidToday = transactions.filter((item) => item.status === 'paid').reduce((sum, item) => sum + item.amount + (item.tip ?? 0), 0)
  const tips = transactions.reduce((sum, item) => sum + (item.tip ?? 0), 0)
  const outstanding = dueAppointments.reduce((sum, item) => sum + Math.max(0, item.price - (item.deposit ?? 0)), 0)
  const methodShare = (method: PaymentMethod) => {
    const paid = transactions.filter((item) => item.status === 'paid')
    return paid.length ? Math.round(paid.filter((item) => item.method === method).length / paid.length * 100) : 0
  }

  return <div className="page checkout-page">
    <section className="page-heading"><div><span className="eyebrow">Caisse</span><h1>Encaissement</h1><p>Encaissez les prestations, acomptes et pourboires sans quitter le contexte du rendez-vous.</p></div></section>

    <section className="checkout-insights">
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sage"><WalletCards size={17} /></span><span><small>Encaissé récemment</small><strong>{formatCurrency(paidToday)}</strong></span></article>
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sand"><Euro size={17} /></span><span><small>À encaisser</small><strong>{formatCurrency(outstanding)}</strong></span></article>
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--rose"><Gift size={17} /></span><span><small>Pourboires</small><strong>{formatCurrency(tips)}</strong></span></article>
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--mauve"><ReceiptText size={17} /></span><span><small>Transactions</small><strong>{transactions.length}</strong></span></article>
    </section>

    <section className="checkout-layout">
      <div className="checkout-main panel">
        <header className="checkout-header"><div className="segmented"><button className={tab === 'due' ? 'active' : ''} onClick={() => setTab('due')}>À encaisser <span>{dueAppointments.length}</span></button><button className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>Historique</button></div><label className="search-box search-box--compact"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher…" /></label></header>

        {tab === 'due' ? <div className="payment-due-list">{dueAppointments.map((appointment) => <button className={`payment-due-row ${selected?.id === appointment.id ? 'active' : ''}`} key={appointment.id} onClick={() => setSelected(appointment)}><span className="avatar avatar-tone-1">{appointment.initials}</span><span><strong>{appointment.client}</strong><small>{formatDateShortFromISO(appointment.date)} · {appointment.time} · {appointment.service}</small></span><span className={`payment-chip payment-chip--${appointment.paymentStatus}`}>{appointment.paymentStatus === 'deposit' ? `Acompte ${formatCurrency(appointment.deposit ?? 0)}` : 'Non payé'}</span><strong>{formatCurrency(Math.max(0, appointment.price - (appointment.deposit ?? 0)))}</strong><MoreHorizontal size={17} /></button>)}{!dueAppointments.length ? <div className="empty-state"><CheckCircle2 size={28} /><h3>Tout est encaissé</h3><p>Aucun paiement en attente pour le moment.</p></div> : null}</div> : <TransactionHistory transactions={transactions} />}
      </div>

      <aside className="checkout-side panel panel--tinted lace-corner">
        {selected ? <PaymentPanel appointment={selected} onPay={async (method, tip) => { try { await recordPayment(selected, method, tip); notify(`${formatCurrency(selected.price - (selected.deposit ?? 0) + tip)} encaissés par ${method}`); setSelected(null) } catch (error) { notify(error instanceof Error ? error.message : 'Encaissement impossible', 'error') } }} onOpen={() => openAppointmentDrawer(selected.id)} /> : <div className="checkout-placeholder"><span className="checkout-placeholder__icon"><CreditCard size={24} /></span><span className="eyebrow">Encaissement rapide</span><h2>Sélectionnez une prestation</h2><p>Le solde, l’acompte et les informations du rendez-vous apparaîtront ici.</p><div className="checkout-placeholder__steps"><span><i>1</i>Choisissez une cliente</span><span><i>2</i>Vérifiez le montant</span><span><i>3</i>Encaissez</span></div></div>}
      </aside>
    </section>

    <section className="payment-method-summary panel panel--flat"><div><span><CreditCard size={17} />Carte</span><strong>{methodShare('Carte')} %</strong></div><div><span><Banknote size={17} />Espèces</span><strong>{methodShare('Espèces')} %</strong></div><div><span><Link2 size={17} />Liens de paiement</span><strong>{methodShare('Lien de paiement')} %</strong></div><p>Répartition calculée depuis les transactions enregistrées.</p></section>
  </div>
}

function PaymentPanel({ appointment, onPay, onOpen }: { appointment: Appointment; onPay: (method: PaymentMethod, tip: number) => Promise<void>; onOpen: () => void }) {
  const [method, setMethod] = useState<PaymentMethod>('Carte')
  const [tip, setTip] = useState(0)
  const [customTip, setCustomTip] = useState('')
  const balance = Math.max(0, appointment.price - (appointment.deposit ?? 0))
  const effectiveTip = customTip ? Number(customTip) || 0 : tip
  const total = balance + effectiveTip

  return <div className="payment-panel"><header><div><span className="avatar avatar--lg avatar-tone-1">{appointment.initials}</span><span><span className="eyebrow">À encaisser</span><h2>{appointment.client}</h2><p>{appointment.service} · {appointment.staff}</p></span></div><button className="text-link" onClick={onOpen}>Voir le rendez-vous</button></header><div className="payment-breakdown"><div><span>Prestation</span><strong>{formatCurrency(appointment.price)}</strong></div>{appointment.deposit ? <div><span>Acompte versé</span><strong>− {formatCurrency(appointment.deposit)}</strong></div> : null}<div className="payment-breakdown__balance"><span>Solde</span><strong>{formatCurrency(balance)}</strong></div></div><section><span className="eyebrow">Pourboire</span><div className="tip-options">{[0, 3, 5, 10].map((value) => <button className={tip === value && !customTip ? 'active' : ''} key={value} onClick={() => { setTip(value); setCustomTip('') }}>{value === 0 ? 'Aucun' : `+ ${value} €`}</button>)}<label><Euro size={14} /><input value={customTip} onChange={(event) => setCustomTip(event.target.value)} inputMode="decimal" placeholder="Autre" /></label></div></section><section><span className="eyebrow">Moyen de paiement</span><div className="payment-methods"><button className={method === 'Carte' ? 'active' : ''} onClick={() => setMethod('Carte')}><CreditCard size={18} /><span><strong>Carte</strong><small>Terminal ou sans contact</small></span></button><button className={method === 'Espèces' ? 'active' : ''} onClick={() => setMethod('Espèces')}><Banknote size={18} /><span><strong>Espèces</strong><small>Montant reçu en caisse</small></span></button><button className={method === 'Lien de paiement' ? 'active' : ''} onClick={() => setMethod('Lien de paiement')}><Smartphone size={18} /><span><strong>Lien</strong><small>Envoyé par SMS</small></span></button></div></section><div className="payment-final"><span>Total à encaisser</span><strong>{formatCurrency(total)}</strong><button className="button button--primary button--full" onClick={() => onPay(method, effectiveTip)}><Sparkles size={17} /> Encaisser {formatCurrency(total)}</button><small>Un reçu numérique pourra être envoyé après confirmation.</small></div></div>
}

function TransactionHistory({ transactions }: { transactions: ReturnType<typeof useAppData>['transactions'] }) {
  return <div className="transaction-table"><div className="transaction-table__head"><span>Cliente</span><span>Date</span><span>Moyen</span><span>Équipe</span><span>Montant</span><span>Statut</span></div>{transactions.map((transaction) => <div className="transaction-row" key={transaction.id}><span className="transaction-identity"><i className="avatar avatar--xs avatar-tone-2">{transaction.initials}</i><span><strong>{transaction.client}</strong><small>{transaction.services.join(', ')}</small></span></span><span>{formatDateShortFromISO(transaction.date)}<small>{transaction.time}</small></span><span>{transaction.method}</span><span>{transaction.staff}</span><strong>{formatCurrency(transaction.amount + (transaction.tip ?? 0))}</strong><span className={`status ${transaction.status === 'paid' ? 'status--confirmed' : transaction.status === 'pending' ? 'status--pending' : 'status--cancelled'}`}><i />{transaction.status === 'paid' ? 'Payé' : transaction.status === 'pending' ? 'En attente' : 'Remboursé'}</span></div>)}</div>
}
