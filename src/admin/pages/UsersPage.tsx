import { useMemo, useState } from 'react'
import { Mail, MapPin, Phone, Search, ShieldCheck, ShieldOff, Users } from 'lucide-react'
import { useAuth } from '../../components/AuthProvider'
import { useAppData } from '../components/AppDataContext'
import { useUI } from '../components/UIContext'
import type { UserAccount } from '../data/types'

export function UsersPage() {
  const { profile } = useAuth()
  const { users, updateUserRole } = useAppData()
  const { notify } = useUI()
  const [query, setQuery] = useState('')
  const [savingId, setSavingId] = useState('')
  const [error, setError] = useState('')

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return users
    return users.filter((user) =>
      `${user.name} ${user.email} ${user.phone} ${user.address} ${user.role}`
        .toLowerCase()
        .includes(needle),
    )
  }, [query, users])

  const changeRole = async (user: UserAccount, role: UserAccount['role']) => {
    const action = role === 'admin'
      ? `donner l’accès administrateur à ${user.name}`
      : `retirer l’accès administrateur à ${user.name}`
    if (!window.confirm(`Voulez-vous vraiment ${action} ?`)) return

    setSavingId(user.id)
    setError('')
    try {
      await updateUserRole(user.id, role)
      notify(role === 'admin'
        ? `${user.name} est maintenant administrateur`
        : `L’accès administrateur de ${user.name} a été retiré`)
    } catch (changeError) {
      setError(changeError instanceof Error ? changeError.message : 'Modification impossible.')
    } finally {
      setSavingId('')
    }
  }

  const adminCount = users.filter((user) => user.role === 'admin').length

  return (
    <div className="page users-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow">Sécurité & accès</span>
          <h1>Utilisateurs</h1>
          <p>Gérez les comptes et choisissez précisément qui peut ouvrir le panneau d’administration.</p>
        </div>
      </section>

      <section className="client-insights">
        <article className="panel panel--flat">
          <span className="mini-kpi-icon mini-kpi-icon--mauve"><Users size={17} /></span>
          <span><small>Comptes enregistrés</small><strong>{users.length}</strong></span>
        </article>
        <article className="panel panel--flat">
          <span className="mini-kpi-icon mini-kpi-icon--sage"><ShieldCheck size={17} /></span>
          <span><small>Administrateurs</small><strong>{adminCount}</strong></span>
        </article>
      </section>

      <section className="list-toolbar panel panel--flat">
        <label className="search-box">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom, e-mail, téléphone ou adresse…" />
        </label>
      </section>

      {error ? <div className="form-alert users-page__alert" role="alert">{error}</div> : null}

      <section className="user-table panel">
        <div className="user-table__head">
          <span>Utilisateur</span><span>Coordonnées</span><span>Adresse</span><span>Rôle</span><span>Action</span>
        </div>
        {filteredUsers.map((user, index) => {
          const isCurrentUser = user.id === profile?.id
          return (
            <div className="user-table__row" key={user.id}>
              <span className="user-table__identity">
                <i className={`avatar avatar-tone-${(index % 3) + 1}`}>{user.initials}</i>
                <span>
                  <strong>{user.name}{isCurrentUser ? ' (vous)' : ''}</strong>
                  <small>Inscrit le {user.createdAt}</small>
                </span>
              </span>
              <span className="user-contact">
                <small><Mail size={13} />{user.email || 'E-mail non renseigné'}</small>
                <small><Phone size={13} />{user.phone || 'Téléphone non renseigné'}</small>
              </span>
              <span className="user-address"><MapPin size={13} />{user.address || 'Non renseignée'}</span>
              <span>
                <i className={`user-role user-role--${user.role}`}>
                  {user.role === 'admin' ? 'Administrateur' : 'Client'}
                </i>
              </span>
              <span>
                {user.role === 'admin' ? (
                  <button
                    className="button button--ghost button--compact"
                    type="button"
                    disabled={savingId === user.id || isCurrentUser}
                    title={isCurrentUser ? 'Vous ne pouvez pas retirer votre propre accès ici.' : undefined}
                    onClick={() => void changeRole(user, 'client')}
                  >
                    <ShieldOff size={15} /> Retirer l’accès
                  </button>
                ) : (
                  <button
                    className="button button--primary button--compact"
                    type="button"
                    disabled={savingId === user.id}
                    onClick={() => void changeRole(user, 'admin')}
                  >
                    <ShieldCheck size={15} /> Rendre admin
                  </button>
                )}
              </span>
            </div>
          )
        })}
      </section>

      {!filteredUsers.length ? (
        <div className="panel empty-state">
          <Search size={28} /><h3>Aucun utilisateur trouvé</h3><p>Essayez une autre recherche.</p>
        </div>
      ) : null}
    </div>
  )
}
