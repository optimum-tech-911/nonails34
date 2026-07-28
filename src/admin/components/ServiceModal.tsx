import { useEffect, useRef, useState } from 'react'
import { Clock3, Euro, Sparkles, X } from 'lucide-react'
import { useAppData } from './AppDataContext'
import { useUI } from './UIContext'

export function ServiceModal() {
  const { serviceModalOpen, editingService, closeServiceModal, notify } = useUI()
  const { createService, updateService } = useAppData()
  const firstRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Gel')
  const [duration, setDuration] = useState(60)
  const [price, setPrice] = useState(45)
  const [deposit, setDeposit] = useState(15)
  const [description, setDescription] = useState('')
  const [active, setActive] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!serviceModalOpen) return
    setName(editingService?.name ?? '')
    setCategory(editingService?.category ?? 'Gel')
    setDuration(editingService?.duration ?? 60)
    setPrice(editingService?.price ?? 45)
    setDeposit(editingService?.deposit ?? 15)
    setDescription(editingService?.description ?? '')
    setActive(editingService?.active ?? true)
    setError('')
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && closeServiceModal()
    document.addEventListener('keydown', onKeyDown)
    window.setTimeout(() => firstRef.current?.focus(), 20)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [serviceModalOpen, editingService, closeServiceModal])

  if (!serviceModalOpen) return null

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    setError('')
    try {
      if (editingService) {
        await updateService(editingService.id, { name: name.trim(), category, duration, price, deposit, description: description.trim(), active })
        notify('Prestation mise à jour')
      } else {
        await createService({ name: name.trim(), category, duration, price, deposit, description: description.trim(), active })
        notify('Prestation créée')
      }
      closeServiceModal()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Impossible d’enregistrer la prestation.')
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={closeServiceModal}>
      <div className="modal-card modal-card--small lace-corner" role="dialog" aria-modal="true" aria-labelledby="service-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="modal-card__header"><div><span className="eyebrow">Catalogue</span><h2 id="service-modal-title">{editingService ? 'Modifier la prestation' : 'Nouvelle prestation'}</h2><p>Gardez des durées et des tarifs simples à comprendre.</p></div><button className="icon-button" onClick={closeServiceModal} aria-label="Fermer"><X size={19} /></button></header>
        <form className="form-stack" onSubmit={submit}>
          {error ? <div className="form-alert" role="alert">{error}</div> : null}
          <label className="field"><span>Nom de la prestation</span><div className="field-control"><Sparkles size={17} /><input ref={firstRef} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex. Manucure naturelle" /></div></label>
          <div className="form-grid form-grid--2">
            <label className="field"><span>Catégorie</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{['Gel','Création','Soin','Semi-permanent','Pédicure'].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="field"><span>Visibilité</span><select value={active ? 'active' : 'inactive'} onChange={(event) => setActive(event.target.value === 'active')}><option value="active">En ligne</option><option value="inactive">Masquée</option></select></label>
          </div>
          <div className="form-grid form-grid--3">
            <label className="field"><span>Durée</span><div className="field-control"><Clock3 size={17} /><input type="number" min="15" step="15" value={duration} onChange={(event) => setDuration(Number(event.target.value))} /></div></label>
            <label className="field"><span>Prix</span><div className="field-control"><Euro size={17} /><input type="number" min="0" value={price} onChange={(event) => setPrice(Number(event.target.value))} /></div></label>
            <label className="field"><span>Acompte</span><div className="field-control"><Euro size={17} /><input type="number" min="0" value={deposit} onChange={(event) => setDeposit(Number(event.target.value))} /></div></label>
          </div>
          <label className="field"><span>Description</span><textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Décrivez clairement ce qui est inclus." /></label>
          <div className="modal-actions"><button type="button" className="button button--ghost" onClick={closeServiceModal}>Annuler</button><button className="button button--primary" type="submit" disabled={!name.trim()}>{editingService ? 'Enregistrer' : 'Créer la prestation'}</button></div>
        </form>
      </div>
    </div>
  )
}
