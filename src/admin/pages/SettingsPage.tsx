import { useEffect, useState } from 'react'
import {
  BellRing, Building2, CalendarOff, CalendarRange, Check, Clock3, CreditCard,
  KeyRound, Mail, MapPin, Plus, Save, ShieldCheck, Trash2,
} from 'lucide-react'
import { useAppData } from '../components/AppDataContext'
import { useUI } from '../components/UIContext'
import { signOut, updatePassword } from '../../lib/supabaseAuth'
import { dateOffsetISO, type SalonSettings } from '../data/types'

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
  const { settings, updateSettings } = useAppData()
  const [active, setActive] = useState<SectionId>('atelier')
  const [draft, setDraft] = useState(settings)
  const [saved, setSaved] = useState(true)

  useEffect(() => setDraft(settings), [settings])

  const update = <K extends keyof SalonSettings>(key: K, value: SalonSettings[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setSaved(false)
  }

  const save = async () => {
    try {
      await updateSettings(draft)
      setSaved(true)
      notify('Modifications enregistrées')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Enregistrement impossible', 'error')
    }
  }

  return <div className="page settings-page">
    <section className="page-heading"><div><span className="eyebrow">Configuration</span><h1>Paramètres</h1><p>Les valeurs affichées sont celles enregistrées dans Supabase.</p></div><button className="button button--primary" onClick={() => void save()} disabled={saved}><Save size={17} /> {saved ? 'Enregistré' : 'Enregistrer'}</button></section>
    {!saved ? <div className="unsaved-banner"><span><i />Des modifications ne sont pas encore enregistrées.</span><button onClick={() => void save()}><Check size={15} /> Enregistrer maintenant</button></div> : null}
    <section className="settings-layout">
      <nav className="settings-nav panel" aria-label="Sections des paramètres">{sections.map((section) => { const Icon = section.icon; return <button className={active === section.id ? 'active' : ''} onClick={() => setActive(section.id)} key={section.id}><Icon size={18} /><span>{section.label}</span></button> })}<div className="settings-nav__footer"><small>Supabase connecté</small><span>{saved ? 'Toutes les modifications sont enregistrées' : 'Modifications en attente'}</span></div></nav>
      <div className="settings-content panel lace-corner">
        {active === 'atelier' ? <AtelierSettings draft={draft} update={update} /> : null}
        {active === 'planning' ? <PlanningSettings draft={draft} update={update} /> : null}
        {active === 'notifications' ? <NotificationSettings draft={draft} update={update} /> : null}
        {active === 'paiements' ? <PaymentSettings draft={draft} update={update} /> : null}
        {active === 'securite' ? <SecuritySettings notify={notify} /> : null}
      </div>
    </section>
  </div>
}

function SectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <header className="settings-section-header"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></header>
}

type SettingsEditorProps = {
  draft: SalonSettings
  update: <K extends keyof SalonSettings>(key: K, value: SalonSettings[K]) => void
}

function AtelierSettings({ draft, update }: SettingsEditorProps) {
  return <>
    <SectionHeader eyebrow="Identité" title="Informations de l’atelier" description="Ces informations sont utilisées par les parcours de réservation et les communications." />
    <div className="form-grid form-grid--2"><label className="field"><span>Nom commercial</span><input value={draft.salonName} onChange={(event) => update('salonName', event.target.value)} /></label><label className="field"><span>Téléphone</span><input value={draft.phone} onChange={(event) => update('phone', event.target.value)} /></label></div>
    <label className="field"><span>Signature</span><input value={draft.tagline} onChange={(event) => update('tagline', event.target.value)} /></label>
    <label className="field"><span>Adresse</span><div className="field-control"><MapPin size={17} /><input value={draft.address} onChange={(event) => update('address', event.target.value)} /></div></label>
    <label className="field"><span>E-mail</span><div className="field-control"><Mail size={17} /><input type="email" value={draft.email} onChange={(event) => update('email', event.target.value)} /></div></label>
    <hr />
    <SectionHeader eyebrow="Expérience cliente" title="Réservation en ligne" description="Contrôlez l’accès aux réservations depuis le site." />
    <ToggleRow icon={<CalendarRange size={19} />} title="Réservation en ligne" description="Autoriser la consultation et la création de réservations en ligne." value={draft.onlineBookingEnabled} onChange={(value) => update('onlineBookingEnabled', value)} />
  </>
}

function PlanningSettings({ draft, update }: SettingsEditorProps) {
  const { availabilityBlocks, createAvailabilityBlock, deleteAvailabilityBlock } = useAppData()
  const { notify } = useUI()
  const [blockDate, setBlockDate] = useState(dateOffsetISO(1))
  const [blockStart, setBlockStart] = useState('09:00')
  const [blockEnd, setBlockEnd] = useState('18:00')
  const [blockReason, setBlockReason] = useState('')
  const [allDay, setAllDay] = useState(true)
  const [savingBlock, setSavingBlock] = useState(false)
  const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
  const hours = draft.openingHours
  const updateHours = (day: string, patch: Partial<{ enabled: boolean; start: string; end: string }>) => {
    const current = hours[day] ?? { enabled: true, start: '09:00', end: '18:00' }
    update('openingHours', { ...hours, [day]: { ...current, ...patch } })
  }

  const addBlock = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!blockDate) {
      notify('Choisissez une date.', 'warning')
      return
    }
    if (!allDay && (!blockStart || !blockEnd || blockEnd <= blockStart)) {
      notify('L’heure de fin doit être après l’heure de début.', 'warning')
      return
    }
    setSavingBlock(true)
    try {
      await createAvailabilityBlock({
        date: blockDate,
        start: blockStart,
        end: blockEnd,
        allDay,
        reason: blockReason.trim(),
      })
      setBlockReason('')
      notify('Indisponibilité ajoutée au planning')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Ajout impossible', 'error')
    } finally {
      setSavingBlock(false)
    }
  }

  const removeBlock = async (id: string) => {
    try {
      await deleteAvailabilityBlock(id)
      notify('Indisponibilité supprimée')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Suppression impossible', 'error')
    }
  }

  const blockLabel = (startsAt: string, endsAt: string) => {
    const starts = new Date(startsAt)
    const ends = new Date(endsAt)
    const date = starts.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Paris',
    })
    const startTime = starts.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Paris',
    })
    const endTime = ends.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Paris',
    })
    const startsDate = starts.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })
    const endsDate = ends.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })
    const isFullDay = startTime === '00:00' && endTime === '00:00' && startsDate !== endsDate
    return { date, time: isFullDay ? 'Journée entière' : `${startTime} – ${endTime}` }
  }

  return <>
    <SectionHeader eyebrow="Horaires récurrents" title="Cadre du planning" description="Définissez les jours et plages horaires proposés chaque semaine sur le site." />
    <div className="opening-hours">{days.map((day) => { const value = hours[day] ?? { enabled: true, start: '09:00', end: '18:00' }; return <div key={day}><label><input type="checkbox" checked={value.enabled} onChange={(event) => updateHours(day, { enabled: event.target.checked })} /><span>{day}</span></label><div><input type="time" disabled={!value.enabled} value={value.start} onChange={(event) => updateHours(day, { start: event.target.value })} /><span>à</span><input type="time" disabled={!value.enabled} value={value.end} onChange={(event) => updateHours(day, { end: event.target.value })} /></div></div> })}</div>
    <hr />
    <SectionHeader eyebrow="Exceptions" title="Fermetures & indisponibilités" description="Bloquez une journée entière ou quelques heures. Les créneaux concernés disparaissent immédiatement de la réservation en ligne." />
    <form className="availability-editor" onSubmit={addBlock}>
      <div className="availability-editor__fields">
        <label className="field"><span>Date</span><input type="date" min={dateOffsetISO(0)} required value={blockDate} onChange={(event) => setBlockDate(event.target.value)} /></label>
        <label className="field availability-editor__reason"><span>Motif interne <small>(facultatif)</small></span><input maxLength={160} value={blockReason} onChange={(event) => setBlockReason(event.target.value)} placeholder="Congé, formation, rendez-vous personnel…" /></label>
      </div>
      <label className="availability-all-day">
        <input type="checkbox" checked={allDay} onChange={(event) => setAllDay(event.target.checked)} />
        <span><strong>Journée entière</strong><small>Bloquer tous les rendez-vous de cette date</small></span>
      </label>
      {!allDay ? <div className="availability-time-range">
        <label className="field"><span>Début</span><div className="field-control"><Clock3 size={16} /><input type="time" required value={blockStart} onChange={(event) => setBlockStart(event.target.value)} /></div></label>
        <span>à</span>
        <label className="field"><span>Fin</span><div className="field-control"><Clock3 size={16} /><input type="time" required value={blockEnd} onChange={(event) => setBlockEnd(event.target.value)} /></div></label>
      </div> : null}
      <button className="button button--primary" type="submit" disabled={savingBlock}><Plus size={16} />{savingBlock ? 'Ajout…' : 'Bloquer cette disponibilité'}</button>
    </form>
    <div className="availability-list">
      <header><span><CalendarOff size={17} />Indisponibilités à venir</span><strong>{availabilityBlocks.length}</strong></header>
      {availabilityBlocks.length ? availabilityBlocks.map((block) => {
        const label = blockLabel(block.startsAt, block.endsAt)
        return <div className="availability-row" key={block.id}>
          <span className="availability-row__icon"><CalendarOff size={17} /></span>
          <span><strong>{label.date}</strong><small>{label.time}{block.reason ? ` · ${block.reason}` : ''}</small></span>
          <button type="button" onClick={() => void removeBlock(block.id)} aria-label={`Supprimer l’indisponibilité du ${label.date}`}><Trash2 size={15} /></button>
        </div>
      }) : <div className="availability-empty"><Check size={18} /><span><strong>Aucune fermeture programmée</strong><small>Les horaires hebdomadaires s’appliquent sans exception.</small></span></div>}
    </div>
    <p className="availability-note">Les rendez-vous déjà enregistrés ne sont jamais supprimés automatiquement. Cette règle bloque uniquement les nouvelles demandes.</p>
    <hr />
    <SectionHeader eyebrow="Règles" title="Réservation & annulation" description="Définissez les délais appliqués aux prochains parcours de réservation." />
    <div className="form-grid form-grid--2"><label className="field"><span>Délai minimal (heures)</span><input type="number" min="0" value={draft.bookingLeadHours} onChange={(event) => update('bookingLeadHours', Number(event.target.value))} /></label><label className="field"><span>Fenêtre de réservation (jours)</span><input type="number" min="1" value={draft.bookingWindowDays} onChange={(event) => update('bookingWindowDays', Number(event.target.value))} /></label></div>
    <div className="form-grid form-grid--2"><label className="field"><span>Délai d’annulation (heures)</span><input type="number" min="0" value={draft.cancellationHours} onChange={(event) => update('cancellationHours', Number(event.target.value))} /></label><label className="field"><span>Temps de battement (minutes)</span><input type="number" min="0" step="5" value={draft.bufferMinutes} onChange={(event) => update('bufferMinutes', Number(event.target.value))} /></label></div>
    <ToggleRow icon={<CalendarRange size={19} />} title="Liste d’attente" description="Activer la liste d’attente dans la configuration." value={draft.waitlistEnabled} onChange={(value) => update('waitlistEnabled', value)} />
  </>
}

function NotificationSettings({ draft, update }: SettingsEditorProps) {
  return <>
    <SectionHeader eyebrow="Messages automatiques" title="Confirmations & rappels" description="Configurez ce que l’atelier souhaite envoyer. L’envoi effectif nécessite un fournisseur e-mail ou SMS." />
    <ToggleRow icon={<Mail size={19} />} title="Confirmation immédiate" description="Activer les confirmations de nouvelle réservation." value={draft.confirmationEnabled} onChange={(value) => update('confirmationEnabled', value)} />
    <ToggleRow icon={<BellRing size={19} />} title="Rappel 24 h avant" description="Activer les rappels avant rendez-vous." value={draft.reminderEnabled} onChange={(value) => update('reminderEnabled', value)} />
    <ToggleRow icon={<Mail size={19} />} title="Notifications e-mail" description="Canal e-mail activé." value={draft.notifyEmail} onChange={(value) => update('notifyEmail', value)} />
    <ToggleRow icon={<BellRing size={19} />} title="Notifications SMS" description="Canal SMS activé." value={draft.notifySms} onChange={(value) => update('notifySms', value)} />
    <label className="field"><span>Modèle de rappel</span><textarea rows={5} maxLength={320} value={draft.smsReminderTemplate} onChange={(event) => update('smsReminderTemplate', event.target.value)} placeholder="Bonjour {{prenom}}, votre rendez-vous est prévu demain à {{heure}}." /><small>{draft.smsReminderTemplate.length} / 320 caractères</small></label>
  </>
}

function PaymentSettings({ draft, update }: SettingsEditorProps) {
  return <>
    <SectionHeader eyebrow="Encaissement" title="Paiements & acomptes" description="Les encaissements saisis dans la caisse sont enregistrés dans Supabase. Aucun terminal bancaire n’est connecté par défaut." />
    <ToggleRow icon={<CreditCard size={19} />} title="Acompte requis" description="Demander un acompte pour les prestations qui en prévoient un." value={draft.depositRequired} onChange={(value) => update('depositRequired', value)} />
  </>
}

function SecuritySettings({ notify }: { notify: ReturnType<typeof useUI>['notify'] }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault()
    if (password.length < 8) {
      notify('Le mot de passe doit contenir au moins 8 caractères.', 'warning')
      return
    }
    if (password !== confirm) {
      notify('Les deux mots de passe ne correspondent pas.', 'warning')
      return
    }
    try {
      await updatePassword(password)
      setPassword('')
      setConfirm('')
      notify('Mot de passe modifié')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Modification impossible', 'error')
    }
  }
  const logout = async () => {
    try {
      await signOut()
      window.location.assign('/login')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Déconnexion impossible', 'error')
    }
  }
  return <>
    <SectionHeader eyebrow="Compte" title="Sécurité" description="Modifiez le mot de passe de la session Supabase actuellement connectée." />
    <form className="form-stack" onSubmit={changePassword}>
      <label className="field"><span>Nouveau mot de passe</span><div className="field-control"><KeyRound size={17} /><input type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} /></div></label>
      <label className="field"><span>Confirmer le mot de passe</span><input type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label>
      <button className="button button--primary" type="submit" disabled={!password || !confirm}>Modifier le mot de passe</button>
    </form>
    <hr />
    <button className="button button--ghost" type="button" onClick={() => void logout()}>Se déconnecter de cette session</button>
  </>
}

function ToggleRow({ icon, title, description, value, onChange }: { icon: React.ReactNode; title: string; description: string; value: boolean; onChange: (value: boolean) => void }) {
  return <div className="toggle-row"><span className="toggle-row__icon">{icon}</span><span><strong>{title}</strong><small>{description}</small></span><button type="button" className={`switch ${value ? 'switch--on' : ''}`} onClick={() => onChange(!value)} aria-pressed={value} aria-label={`${value ? 'Désactiver' : 'Activer'} ${title}`}><i /></button></div>
}
