import { useState } from 'react'
import {
  BellRing, Building2, CalendarRange, Check, Clock3, CreditCard, Globe2, KeyRound,
  Link2, LockKeyhole, Mail, MapPin, RefreshCw, Save, ShieldCheck, Smartphone, Trash2
} from 'lucide-react'
import { useUI } from '../components/UIContext'
import { useAppData } from '../components/AppDataContext'

const sections = [
  { id: 'atelier', label: 'L’atelier', icon: Building2 },
  { id: 'planning', label: 'Planning', icon: CalendarRange },
  { id: 'notifications', label: 'Notifications', icon: BellRing },
  { id: 'paiements', label: 'Paiements', icon: CreditCard },
  { id: 'securite', label: 'Sécurité', icon: ShieldCheck },
] as const

type SectionId = typeof sections[number]['id']

export function SettingsPage() {
  const { notify } = useUI()
  const { resetDemo } = useAppData()
  const [active, setActive] = useState<SectionId>('atelier')
  const [saved, setSaved] = useState(true)
  const [onlineBooking, setOnlineBooking] = useState(true)
  const [reminders, setReminders] = useState(true)
  const [confirmations, setConfirmations] = useState(true)
  const [waitlist, setWaitlist] = useState(false)
  const [deposits, setDeposits] = useState(true)
  const [twoFactor, setTwoFactor] = useState(false)

  const markDirty = () => setSaved(false)
  const save = () => { setSaved(true); notify('Modifications enregistrées') }

  return <div className="page settings-page">
    <section className="page-heading"><div><span className="eyebrow">Configuration</span><h1>Paramètres</h1><p>Adaptez l’espace à la manière de travailler de l’atelier.</p></div><button className="button button--primary" onClick={save}><Save size={17} /> {saved ? 'Enregistré' : 'Enregistrer'}</button></section>
    {!saved ? <div className="unsaved-banner"><span><i />Des modifications ne sont pas encore enregistrées.</span><button onClick={save}><Check size={15} /> Enregistrer maintenant</button></div> : null}
    <section className="settings-layout">
      <nav className="settings-nav panel" aria-label="Sections des paramètres">{sections.map((section) => { const Icon = section.icon; return <button className={active === section.id ? 'active' : ''} onClick={() => setActive(section.id)} key={section.id}><Icon size={18} /><span>{section.label}</span></button> })}<div className="settings-nav__footer"><small>Version démo 2.0</small><span>Dernière sauvegarde à l’instant</span></div></nav>
      <div className="settings-content panel lace-corner">
        {active === 'atelier' ? <AtelierSettings markDirty={markDirty} onlineBooking={onlineBooking} setOnlineBooking={(value) => { setOnlineBooking(value); markDirty() }} /> : null}
        {active === 'planning' ? <PlanningSettings markDirty={markDirty} waitlist={waitlist} setWaitlist={(value) => { setWaitlist(value); markDirty() }} /> : null}
        {active === 'notifications' ? <NotificationSettings markDirty={markDirty} reminders={reminders} setReminders={(value) => { setReminders(value); markDirty() }} confirmations={confirmations} setConfirmations={(value) => { setConfirmations(value); markDirty() }} /> : null}
        {active === 'paiements' ? <PaymentSettings markDirty={markDirty} deposits={deposits} setDeposits={(value) => { setDeposits(value); markDirty() }} notify={notify} /> : null}
        {active === 'securite' ? <SecuritySettings twoFactor={twoFactor} setTwoFactor={(value) => { setTwoFactor(value); markDirty() }} notify={notify} resetDemo={() => { resetDemo(); notify('Données de démonstration réinitialisées'); setSaved(true) }} /> : null}
      </div>
    </section>
  </div>
}

function SectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <header className="settings-section-header"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></header>
}

function AtelierSettings({ markDirty, onlineBooking, setOnlineBooking }: { markDirty: () => void; onlineBooking: boolean; setOnlineBooking: (value: boolean) => void }) {
  const { notify } = useUI()
  const copyBookingLink = async () => {
    const link = 'https://latelier.fr/reserver'
    try {
      await navigator.clipboard.writeText(link)
      notify('Lien de réservation copié')
    } catch {
      notify(link, 'neutral')
    }
  }
  return <>
    <SectionHeader eyebrow="Identité" title="Informations de l’atelier" description="Ces informations apparaissent sur les confirmations, reçus et l’espace de réservation." />
    <div className="brand-settings"><span className="brand-settings__logo"><Building2 size={24} /></span><div><strong>Logo de L’Atelier</strong><small>PNG ou SVG, fond transparent recommandé.</small></div><label className="button button--ghost button--compact file-button">Remplacer<input className="sr-only" type="file" accept="image/png,image/svg+xml,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) { markDirty(); notify(`Logo « ${file.name} » sélectionné`) } }} /></label></div>
    <div className="form-grid form-grid--2"><label className="field"><span>Nom commercial</span><input defaultValue="L’Atelier" onChange={markDirty} /></label><label className="field"><span>Téléphone</span><input defaultValue="04 67 00 00 00" onChange={markDirty} /></label></div>
    <label className="field"><span>Adresse</span><div className="field-control"><MapPin size={17} /><input defaultValue="24 rue des Fleurs, 34200 Sète" onChange={markDirty} /></div></label>
    <div className="form-grid form-grid--2"><label className="field"><span>E-mail</span><div className="field-control"><Mail size={17} /><input defaultValue="bonjour@latelier.fr" onChange={markDirty} /></div></label><label className="field"><span>Fuseau horaire</span><select defaultValue="Europe/Paris" onChange={markDirty}><option>Europe/Paris</option></select></label></div>
    <hr />
    <SectionHeader eyebrow="Expérience cliente" title="Réservation en ligne" description="Choisissez ce que les clientes peuvent voir et faire depuis le site." />
    <ToggleRow icon={<Globe2 size={19} />} title="Réservation en ligne" description="Autoriser les clientes à réserver depuis le site." value={onlineBooking} onChange={setOnlineBooking} />
    <div className="booking-link"><Link2 size={17} /><span><strong>Votre lien de réservation</strong><small>latelier.fr/reserver</small></span><button type="button" className="button button--ghost button--compact" onClick={copyBookingLink}>Copier</button></div>
  </>
}

function PlanningSettings({ markDirty, waitlist, setWaitlist }: { markDirty: () => void; waitlist: boolean; setWaitlist: (value: boolean) => void }) {
  return <>
    <SectionHeader eyebrow="Horaires" title="Cadre du planning" description="Définissez les règles générales. Les disponibilités individuelles restent gérées dans Équipe." />
    <div className="opening-hours">{['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'].map((day, index) => <div key={day}><label><input type="checkbox" defaultChecked onChange={markDirty} /><span>{day}</span></label><div><input type="time" defaultValue={index === 5 ? '09:00' : '09:30'} onChange={markDirty} /><span>à</span><input type="time" defaultValue={index === 5 ? '17:00' : '18:30'} onChange={markDirty} /></div></div>)}</div>
    <hr />
    <SectionHeader eyebrow="Règles" title="Réservation & annulation" description="Des règles simples réduisent les créneaux vides et les échanges manuels." />
    <div className="form-grid form-grid--2"><label className="field"><span>Délai minimal avant réservation</span><select defaultValue="2" onChange={markDirty}><option value="1">1 heure</option><option value="2">2 heures</option><option value="24">24 heures</option></select></label><label className="field"><span>Fenêtre de réservation</span><select defaultValue="90" onChange={markDirty}><option value="30">30 jours</option><option value="60">60 jours</option><option value="90">90 jours</option></select></label></div>
    <div className="form-grid form-grid--2"><label className="field"><span>Délai d’annulation sans frais</span><select defaultValue="24" onChange={markDirty}><option value="12">12 heures</option><option value="24">24 heures</option><option value="48">48 heures</option></select></label><label className="field"><span>Temps de battement</span><select defaultValue="15" onChange={markDirty}><option value="0">Aucun</option><option value="10">10 minutes</option><option value="15">15 minutes</option></select></label></div>
    <ToggleRow icon={<CalendarRange size={19} />} title="Liste d’attente" description="Proposer automatiquement un créneau libéré aux clientes intéressées." value={waitlist} onChange={setWaitlist} />
  </>
}

function NotificationSettings({ markDirty, reminders, setReminders, confirmations, setConfirmations }: { markDirty: () => void; reminders: boolean; setReminders: (value: boolean) => void; confirmations: boolean; setConfirmations: (value: boolean) => void }) {
  const { notify } = useUI()
  return <>
    <SectionHeader eyebrow="Messages automatiques" title="Confirmations & rappels" description="Les messages restent courts, personnalisés et envoyés uniquement lorsqu’ils sont utiles." />
    <ToggleRow icon={<Mail size={19} />} title="Confirmation immédiate" description="Envoyer une confirmation après chaque nouvelle réservation." value={confirmations} onChange={setConfirmations} />
    <ToggleRow icon={<BellRing size={19} />} title="Rappel 24 h avant" description="Réduire les oublis avec un rappel automatique." value={reminders} onChange={setReminders} />
    <div className="message-preview"><header><span className="message-preview__icon"><Smartphone size={18} /></span><span><strong>Aperçu du rappel SMS</strong><small>160 caractères maximum</small></span></header><textarea defaultValue="Bonjour {{prenom}}, votre rendez-vous à L’Atelier est prévu demain à {{heure}}. Pour toute modification : 04 67 00 00 00." onChange={markDirty} /><footer><span>138 / 160 caractères</span><button type="button" className="text-link" onClick={() => notify('SMS de test envoyé à Sarah')}>Envoyer un test</button></footer></div>
    <hr />
    <SectionHeader eyebrow="Équipe" title="Notifications internes" description="Évitez le bruit : seules les informations qui nécessitent une action doivent interrompre l’équipe." />
    <ToggleRow icon={<CalendarRange size={19} />} title="Nouvelle réservation" description="Notifier le membre concerné par le rendez-vous." value onChange={() => markDirty()} />
    <ToggleRow icon={<BellRing size={19} />} title="Annulation de dernière minute" description="Notifier l’administratrice et la personne concernée." value onChange={() => markDirty()} />
  </>
}

function PaymentSettings({ markDirty, deposits, setDeposits, notify }: { markDirty: () => void; deposits: boolean; setDeposits: (value: boolean) => void; notify: ReturnType<typeof useUI>['notify'] }) {
  return <>
    <SectionHeader eyebrow="Encaissement" title="Paiements & acomptes" description="Gérez les moyens de paiement et protégez les créneaux les plus longs." />
    <div className="payment-connection"><span className="payment-connection__icon"><CreditCard size={22} /></span><span><strong>Terminal de paiement</strong><small>Mode démonstration · aucune transaction réelle</small></span><span className="status status--confirmed"><i />Connecté</span><button className="button button--ghost button--compact" onClick={() => notify('Test de connexion réussi')}>Tester</button></div>
    <ToggleRow icon={<CreditCard size={19} />} title="Acomptes en ligne" description="Demander un acompte lors de la réservation des prestations configurées." value={deposits} onChange={setDeposits} />
    <div className="form-grid form-grid--2"><label className="field"><span>Moyen de paiement préféré</span><select defaultValue="card" onChange={markDirty}><option value="card">Carte bancaire</option><option value="cash">Espèces</option></select></label><label className="field"><span>Pourboires proposés</span><select defaultValue="3-5-10" onChange={markDirty}><option value="3-5-10">3 €, 5 €, 10 €</option><option value="percent">5 %, 10 %, 15 %</option></select></label></div>
    <hr />
    <SectionHeader eyebrow="Documents" title="Reçus & facturation" description="Les reçus peuvent être envoyés par e-mail après chaque encaissement." />
    <ToggleRow icon={<Mail size={19} />} title="Reçu numérique automatique" description="Proposer l’envoi du reçu après le paiement." value onChange={() => markDirty()} />
  </>
}

function SecuritySettings({ twoFactor, setTwoFactor, notify, resetDemo }: { twoFactor: boolean; setTwoFactor: (value: boolean) => void; notify: ReturnType<typeof useUI>['notify']; resetDemo: () => void }) {
  return <>
    <SectionHeader eyebrow="Compte" title="Sécurité & sessions" description="Protégez les données clientes et gardez le contrôle sur les appareils connectés." />
    <div className="security-card"><span className="security-card__icon"><LockKeyhole size={20} /></span><span><strong>Mot de passe</strong><small>Dernière modification il y a 42 jours</small></span><button className="button button--ghost button--compact" onClick={() => notify('Modification du mot de passe ouverte', 'neutral')}>Modifier</button></div>
    <ToggleRow icon={<KeyRound size={19} />} title="Double authentification" description="Demander un code supplémentaire lors d’une nouvelle connexion." value={twoFactor} onChange={setTwoFactor} />
    <div className="session-list"><header><span className="eyebrow">Sessions actives</span><button className="text-link" onClick={() => notify('Les autres sessions ont été déconnectées')}>Tout déconnecter</button></header><div><span className="session-device"><Smartphone size={18} /></span><span><strong>iPhone de Sarah</strong><small>Sète, France · actif maintenant</small></span><span className="status status--confirmed"><i />Cette session</span></div><div><span className="session-device"><Globe2 size={18} /></span><span><strong>Chrome sur MacBook</strong><small>Sète, France · il y a 8 min</small></span><button type="button" className="text-link" onClick={() => notify('Session Chrome déconnectée')}>Déconnecter</button></div></div>
    <hr />
    <SectionHeader eyebrow="Démonstration" title="Données locales" description="Les changements de cette maquette sont conservés dans ce navigateur uniquement." />
    <div className="danger-card"><span className="danger-card__icon"><RefreshCw size={20} /></span><span><strong>Réinitialiser les données de démonstration</strong><small>Restaure les rendez-vous, clientes, messages, prestations et stocks d’origine.</small></span><button className="button button--danger button--compact" onClick={resetDemo}><Trash2 size={16} /> Réinitialiser</button></div>
  </>
}

function ToggleRow({ icon, title, description, value, onChange }: { icon: React.ReactNode; title: string; description: string; value: boolean; onChange: (value: boolean) => void }) {
  return <div className="toggle-row"><span className="toggle-row__icon">{icon}</span><span><strong>{title}</strong><small>{description}</small></span><button type="button" className={`switch ${value ? 'switch--on' : ''}`} onClick={() => onChange(!value)} aria-pressed={value} aria-label={`${value ? 'Désactiver' : 'Activer'} ${title}`}><i /></button></div>
}
