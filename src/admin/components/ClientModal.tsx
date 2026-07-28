import { useEffect, useRef, useState } from 'react'
import { Mail, Phone, Tag, UserRound, X } from 'lucide-react'
import { useAppData } from './AppDataContext'
import { useUI } from './UIContext'

export function ClientModal() {
  const { clientModalOpen, closeClientModal, notify } = useUI()
  const { createClient, clients } = useAppData()
  const firstRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [tag, setTag] = useState('Nouvelle cliente')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!clientModalOpen) return
    setName('')
    setPhone('')
    setEmail('')
    setNotes('')
    setTag('Nouvelle cliente')
    setError('')
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && closeClientModal()
    document.addEventListener('keydown', onKeyDown)
    window.setTimeout(() => firstRef.current?.focus(), 20)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [clientModalOpen, closeClientModal])

  if (!clientModalOpen) return null

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (name.trim().length < 2 || !phone.trim()) {
      setError('Le nom et le téléphone sont nécessaires.')
      return
    }
    if (clients.some((client) => client.phone.replace(/\s/g, '') === phone.replace(/\s/g, ''))) {
      setError('Une cliente utilise déjà ce numéro de téléphone.')
      return
    }
    try {
      const client = await createClient({ name: name.trim(), phone: phone.trim(), email: email.trim(), notes: notes.trim() || undefined, tags: [tag] })
      notify(`${client.name} a été ajoutée`)
      closeClientModal()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Impossible d’ajouter la cliente.')
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={closeClientModal}>
      <div className="modal-card modal-card--small lace-corner" role="dialog" aria-modal="true" aria-labelledby="client-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="modal-card__header">
          <div><span className="eyebrow">Nouvelle cliente</span><h2 id="client-modal-title">Créer une fiche claire</h2><p>Les informations pourront être complétées après le premier rendez-vous.</p></div>
          <button className="icon-button" onClick={closeClientModal} aria-label="Fermer"><X size={19} /></button>
        </header>
        <form className="form-stack" onSubmit={submit}>
          {error ? <div className="form-alert" role="alert">{error}</div> : null}
          <label className="field"><span>Nom complet</span><div className="field-control"><UserRound size={17} /><input ref={firstRef} value={name} onChange={(event) => setName(event.target.value)} placeholder="Prénom et nom" /></div></label>
          <div className="form-grid form-grid--2">
            <label className="field"><span>Téléphone</span><div className="field-control"><Phone size={17} /><input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="06 00 00 00 00" inputMode="tel" /></div></label>
            <label className="field"><span>E-mail</span><div className="field-control"><Mail size={17} /><input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="cliente@email.fr" type="email" /></div></label>
          </div>
          <label className="field"><span>Étiquette</span><div className="field-control field-control--select"><Tag size={17} /><select value={tag} onChange={(event) => setTag(event.target.value)}><option>Nouvelle cliente</option><option>VIP</option><option>À relancer</option><option>Régulière</option></select></div></label>
          <label className="field"><span>Note interne <em>facultatif</em></span><textarea rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Préférences, sensibilités, contexte utile…" /></label>
          <div className="modal-actions"><button type="button" className="button button--ghost" onClick={closeClientModal}>Annuler</button><button className="button button--primary" type="submit">Ajouter la cliente</button></div>
        </form>
      </div>
    </div>
  )
}
