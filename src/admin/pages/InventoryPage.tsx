import { useMemo, useState } from 'react'
import {
  AlertTriangle, Boxes, CheckCircle2, MoreHorizontal, PackageCheck, PackagePlus,
  Search, ShoppingCart, SlidersHorizontal, Truck, Warehouse, X
} from 'lucide-react'
import type { InventoryItem } from '../data/types'
import { formatCurrency } from '../lib/format'
import { useAppData } from '../components/AppDataContext'
import { useUI } from '../components/UIContext'

type StockFilter = 'all' | 'low' | 'out' | 'ok'

export function InventoryPage() {
  const { inventory, updateInventory, createInventoryItem } = useAppData()
  const { notify } = useUI()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<StockFilter>('all')
  const [category, setCategory] = useState('Toutes')
  const [selected, setSelected] = useState<InventoryItem | null>(null)
  const [addOpen, setAddOpen] = useState(false)

  const categories = useMemo(() => ['Toutes', ...Array.from(new Set(inventory.map((item) => item.category)))], [inventory])
  const filtered = useMemo(() => inventory.filter((item) => {
    const matchQuery = `${item.name} ${item.brand} ${item.sku} ${item.supplier}`.toLowerCase().includes(query.trim().toLowerCase())
    const matchStatus = filter === 'all' || item.status === filter
    const matchCategory = category === 'Toutes' || item.category === category
    return matchQuery && matchStatus && matchCategory
  }), [inventory, query, filter, category])

  const low = inventory.filter((item) => item.status === 'low').length
  const out = inventory.filter((item) => item.status === 'out').length
  const value = inventory.reduce((sum, item) => sum + item.stock * item.purchasePrice, 0)
  const retailProducts = inventory.filter((item) => item.retailPrice).length
  const suppliers = Array.from(new Set(inventory.map((item) => item.supplier).filter(Boolean)))
  const prepareOrder = () => {
    const items = inventory.filter((item) => item.status !== 'ok')
    const content = ['Produit,Fournisseur,Quantité,Unité', ...items.map((item) => `"${item.name}","${item.supplier}",${Math.max(item.minimum * 2 - item.stock, 1)},"${item.unit}"`)].join('\n')
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'commande-stock.csv'
    link.click()
    URL.revokeObjectURL(url)
    notify('Bon de commande téléchargé')
  }

  return <div className="page inventory-page">
    <section className="page-heading"><div><span className="eyebrow">Produits & consommables</span><h1>Stock</h1><p>Anticipez les ruptures sans transformer le suivi en tâche administrative lourde.</p></div><button className="button button--primary" onClick={() => setAddOpen(true)}><PackagePlus size={17} /> Ajouter un produit</button></section>

    {(low || out) ? <section className="stock-alert panel"><span className="stock-alert__icon"><AlertTriangle size={20} /></span><div><span className="eyebrow">Action recommandée</span><h2>{low + out} produits demandent votre attention</h2><p>{out} rupture et {low} niveaux faibles. Une commande groupée évitera plusieurs frais de livraison.</p></div><button className="button button--primary button--compact" onClick={prepareOrder}><ShoppingCart size={16} /> Télécharger la commande</button></section> : null}

    <section className="inventory-insights">
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--mauve"><Warehouse size={17} /></span><span><small>Références suivies</small><strong>{inventory.length}</strong></span></article>
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--rose"><AlertTriangle size={17} /></span><span><small>Stock faible</small><strong>{low}</strong></span></article>
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sand"><Boxes size={17} /></span><span><small>Valeur du stock</small><strong>{formatCurrency(value)}</strong></span></article>
      <article className="panel panel--flat"><span className="mini-kpi-icon mini-kpi-icon--sage"><PackageCheck size={17} /></span><span><small>Produits à la vente</small><strong>{retailProducts}</strong></span></article>
    </section>

    <section className="list-toolbar panel panel--flat">
      <label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Produit, marque, référence ou fournisseur…" /></label>
      <div className="list-toolbar__actions">
        <label className="compact-select"><SlidersHorizontal size={15} /><span className="sr-only">Filtrer par catégorie</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <div className="segmented"><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>Tous</button><button className={filter === 'low' ? 'active' : ''} onClick={() => setFilter('low')}>Faible</button><button className={filter === 'out' ? 'active' : ''} onClick={() => setFilter('out')}>Rupture</button></div>
      </div>
    </section>

    <section className="inventory-table panel">
      <div className="inventory-table__head"><span>Produit</span><span>Stock</span><span>Seuil</span><span>Valeur</span><span>Fournisseur</span><span>Statut</span><span /></div>
      {filtered.map((item) => {
        const ratio = Math.min(100, item.minimum ? item.stock / (item.minimum * 2) * 100 : 100)
        return <article className="inventory-row" key={item.id}>
          <div className="inventory-product"><span className={`inventory-product__icon inventory-product__icon--${item.status}`}><Boxes size={18} /></span><span><strong>{item.name}</strong><small>{item.brand} · {item.sku}</small><em>{item.category}</em></span></div>
          <div className="stock-level"><span><strong>{item.stock}</strong> {item.unit}</span><i><b style={{ width: `${ratio}%` }} /></i></div>
          <span>{item.minimum} {item.unit}</span>
          <span>{formatCurrency(item.stock * item.purchasePrice)}</span>
          <span className="supplier-cell"><strong>{item.supplier}</strong><small>Dernière commande {item.lastOrdered}</small></span>
          <span className={`status status--stock-${item.status}`}><i />{item.status === 'ok' ? 'Disponible' : item.status === 'low' ? 'Faible' : 'Rupture'}</span>
          <button className="icon-button" onClick={() => setSelected(item)} aria-label={`Gérer ${item.name}`}><MoreHorizontal size={18} /></button>
        </article>
      })}
      {!filtered.length ? <div className="empty-state"><Search size={28} /><h3>Aucun produit trouvé</h3><p>Modifiez les filtres ou la recherche.</p></div> : null}
    </section>

    <section className="supplier-summary panel panel--tinted lace-corner"><div><span className="supplier-summary__icon"><Truck size={21} /></span><div><span className="eyebrow">Fournisseurs</span><h2>{suppliers.length} partenaire{suppliers.length === 1 ? '' : 's'} actif{suppliers.length === 1 ? '' : 's'}</h2><p>{suppliers.length ? suppliers.join(' · ') : 'Ajoutez un produit pour commencer le suivi fournisseur.'}</p></div></div></section>

    {selected ? <StockDrawer item={selected} onClose={() => setSelected(null)} onUpdate={async (stock) => { try { await updateInventory(selected.id, { stock }); notify('Stock mis à jour'); setSelected(null) } catch (error) { notify(error instanceof Error ? error.message : 'Mise à jour impossible', 'error') } }} notify={notify} /> : null}
    {addOpen ? <InventoryModal onClose={() => setAddOpen(false)} onCreate={async (draft) => { await createInventoryItem(draft); notify('Produit ajouté'); setAddOpen(false) }} /> : null}
  </div>
}

function StockDrawer({ item, onClose, onUpdate, notify }: { item: InventoryItem; onClose: () => void; onUpdate: (stock: number) => Promise<void>; notify: ReturnType<typeof useUI>['notify'] }) {
  const [quantity, setQuantity] = useState(item.stock)
  const [orderQuantity, setOrderQuantity] = useState(Math.max(item.minimum * 2 - item.stock, 1))
  const downloadOrder = () => {
    const csv = `Produit,Fournisseur,Quantité,Unité,Coût estimé\n"${item.name}","${item.supplier}",${orderQuantity},"${item.unit}",${(orderQuantity * item.purchasePrice).toFixed(2)}`
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `commande-${item.sku || item.id}.csv`
    link.click()
    URL.revokeObjectURL(url)
    notify('Bon de commande téléchargé')
  }
  return <><button className="drawer-scrim" onClick={onClose} aria-label="Fermer" /><aside className="drawer stock-drawer" role="dialog" aria-modal="true" aria-label={`Stock de ${item.name}`}><header className="drawer__header"><div><span className="eyebrow">Fiche produit</span><h2>{item.name}</h2></div><button className="icon-button" onClick={onClose}><X size={19} /></button></header><div className="stock-product-hero lace-corner"><span className={`inventory-product__icon inventory-product__icon--${item.status}`}><Boxes size={24} /></span><div><span className={`status status--stock-${item.status}`}><i />{item.status === 'ok' ? 'Disponible' : item.status === 'low' ? 'Stock faible' : 'Rupture'}</span><h3>{item.name}</h3><p>{item.brand} · {item.sku}</p></div></div><section className="drawer-section"><span className="eyebrow">Niveau actuel</span><div className="stock-counter"><button onClick={() => setQuantity(Math.max(0, quantity - 1))}>−</button><span><strong>{quantity}</strong><small>{item.unit}</small></span><button onClick={() => setQuantity(quantity + 1)}>+</button></div><button className="button button--ghost button--full" onClick={() => void onUpdate(quantity)}><CheckCircle2 size={16} /> Enregistrer l’inventaire</button></section><section className="drawer-section"><span className="eyebrow">Réapprovisionnement</span><div className="order-box"><div><span>Quantité recommandée</span><strong>{Math.max(item.minimum * 2 - item.stock, 1)} {item.unit}</strong></div><label className="field"><span>Quantité à commander</span><input type="number" min="1" value={orderQuantity} onChange={(event) => setOrderQuantity(Number(event.target.value))} /></label><div className="order-total"><span>Coût estimé</span><strong>{formatCurrency(orderQuantity * item.purchasePrice, 2)}</strong></div><button className="button button--primary button--full" onClick={downloadOrder}><ShoppingCart size={16} /> Télécharger le bon</button></div></section><section className="drawer-section detail-list"><span className="eyebrow">Informations</span><dl><div><dt>Catégorie</dt><dd>{item.category}</dd></div><div><dt>Fournisseur</dt><dd>{item.supplier}</dd></div><div><dt>Prix d’achat</dt><dd>{formatCurrency(item.purchasePrice, 2)}</dd></div><div><dt>Prix de vente</dt><dd>{item.retailPrice ? formatCurrency(item.retailPrice) : 'Non vendu'}</dd></div><div><dt>Seuil d’alerte</dt><dd>{item.minimum} {item.unit}</dd></div></dl></section></aside></>
}

function InventoryModal({ onClose, onCreate }: { onClose: () => void; onCreate: (draft: Omit<InventoryItem, 'id' | 'status' | 'lastOrdered'>) => Promise<void> }) {
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [category, setCategory] = useState('Consommables')
  const [sku, setSku] = useState('')
  const [stock, setStock] = useState(0)
  const [minimum, setMinimum] = useState(1)
  const [unit, setUnit] = useState('unités')
  const [purchasePrice, setPurchasePrice] = useState(0)
  const [supplier, setSupplier] = useState('')
  const [error, setError] = useState('')

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    try {
      await onCreate({ name: name.trim(), brand: brand.trim(), category, sku: sku.trim(), stock, minimum, unit, purchasePrice, supplier: supplier.trim() })
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Impossible d’ajouter le produit.')
    }
  }

  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal-card modal-card--small lace-corner" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><header className="modal-card__header"><div><span className="eyebrow">Stock</span><h2>Ajouter un produit</h2><p>Créez une référence réellement suivie dans Supabase.</p></div><button className="icon-button" onClick={onClose}><X size={19} /></button></header><form className="form-stack" onSubmit={submit}>{error ? <div className="form-alert" role="alert">{error}</div> : null}<label className="field"><span>Nom</span><input autoFocus required value={name} onChange={(event) => setName(event.target.value)} /></label><div className="form-grid form-grid--2"><label className="field"><span>Marque</span><input value={brand} onChange={(event) => setBrand(event.target.value)} /></label><label className="field"><span>Catégorie</span><input value={category} onChange={(event) => setCategory(event.target.value)} /></label></div><div className="form-grid form-grid--2"><label className="field"><span>Référence SKU</span><input value={sku} onChange={(event) => setSku(event.target.value)} /></label><label className="field"><span>Fournisseur</span><input value={supplier} onChange={(event) => setSupplier(event.target.value)} /></label></div><div className="form-grid form-grid--3"><label className="field"><span>Stock</span><input type="number" min="0" value={stock} onChange={(event) => setStock(Number(event.target.value))} /></label><label className="field"><span>Seuil</span><input type="number" min="0" value={minimum} onChange={(event) => setMinimum(Number(event.target.value))} /></label><label className="field"><span>Unité</span><input value={unit} onChange={(event) => setUnit(event.target.value)} /></label></div><label className="field"><span>Prix d’achat (€)</span><input type="number" min="0" step="0.01" value={purchasePrice} onChange={(event) => setPurchasePrice(Number(event.target.value))} /></label><div className="modal-actions"><button type="button" className="button button--ghost" onClick={onClose}>Annuler</button><button className="button button--primary" type="submit" disabled={!name.trim()}>Ajouter</button></div></form></div></div>
}
