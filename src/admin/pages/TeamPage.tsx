import { useEffect, useState } from 'react'
import {
  CalendarClock, Check, KeyRound, Mail, MoreHorizontal, Plus, ShieldCheck,
  UserCog, UsersRound, X
} from 'lucide-react'
import type { TeamMember } from '../data/types'
import { formatCurrency } from '../lib/format'
import { useAppData } from '../components/AppDataContext'
import { useUI } from '../components/UIContext'

export function TeamPage() {
  const { team, updateTeamMember, inviteTeamMember } = useAppData()
  const { notify } = useUI()
  const [selected, setSelected] = useState<TeamMember | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)

  const averageOccupancy = team.length ? Math.round(team.reduce((sum, member) => sum + member.occupancy, 0) / team.length) : 0
  const totalBookings = team.reduce((sum, member) => sum + member.todayBookings, 0)
  const totalRevenue = team.reduce((sum, member) => sum + member.weekRevenue, 0)

  return <div className="page team-page">
    <section className="page-heading"><div><span className="eyebrow">Organisation</span><h1>Équipe & accès</h1><p>Donnez à chacune une vue claire de son planning et seulement les accès nécessaires.</p></div><button className="button button--primary" onClick={() => setInviteOpen(true)}><Plus size={17} /> Inviter un membre</button></section>

    <section className="team-overview panel panel--tinted lace-corner"><div><span className="eyebrow">Cette semaine</span><h2>Une équipe à {averageOccupancy} % d’occupation</h2><p>Ces chiffres sont calculés depuis les rendez-vous et paiements enregistrés.</p><div className="team-overview__badges"><span><i />{team.filter((member) => member.status === 'active').length} membres disponibles</span></div></div><div className="team-overview__stats"><span><strong>{team.length}</strong><small>membres</small></span><span><strong>{totalBookings}</strong><small>rendez-vous aujourd’hui</small></span><span><strong>{formatCurrency(totalRevenue)}</strong><small>CA encaissé</small></span></div></section>

    <section className="team-grid">{team.map((member, index) => <article className="team-card panel" key={member.id}>
      <header><span className={`avatar avatar--lg avatar-tone-${index + 1}`}>{member.initials}</span><div><h3>{member.name}</h3><p>{member.role}</p><span className={`presence presence--${member.status}`}><i />{member.status === 'active' ? 'Disponible' : member.status === 'away' ? 'Absente aujourd’hui' : 'Invitation envoyée'}</span></div><button className="icon-button" onClick={() => setSelected(member)} aria-label={`Options pour ${member.name}`}><MoreHorizontal size={18} /></button></header>
      <div className="progress-block"><div><span>Occupation</span><strong>{member.occupancy} %</strong></div><div className="progress-track"><i style={{ width: `${member.occupancy}%` }} /></div><small>{member.occupancy >= 80 ? 'Planning presque complet' : `${100 - member.occupancy} % de disponibilité restante`}</small></div>
      <div className="team-card__metrics"><span><CalendarClock size={17} /><small>Rendez-vous aujourd’hui</small><strong>{member.todayBookings}</strong></span><span><ShieldCheck size={17} /><small>CA de la semaine</small><strong>{formatCurrency(member.weekRevenue)}</strong></span></div>
      <div className="tag-row">{member.specialties.map((specialty) => <span className="tag" key={specialty}>{specialty}</span>)}</div>
      <footer><a className="text-link" href="/admin/reservations"><CalendarClock size={16} /> Voir le planning</a><button className="text-link" onClick={() => setSelected(member)}><KeyRound size={16} /> Gérer l’accès</button></footer>
    </article>)}</section>

    <section className="permissions-summary panel"><div><span className="permissions-summary__icon"><ShieldCheck size={20} /></span><div><span className="eyebrow">Sécurité</span><h2>Des accès adaptés à chaque rôle</h2><p>Les autorisations enregistrées ici sont conservées dans Supabase.</p></div></div></section>

    {selected ? <MemberDrawer member={selected} onClose={() => setSelected(null)} onSave={async (permissions) => { await updateTeamMember(selected.id, { permissions }); notify(`Accès de ${selected.name} mis à jour`); setSelected(null) }} /> : null}
    {inviteOpen ? <InviteModal onClose={() => setInviteOpen(false)} onInvite={async (email, role) => { await inviteTeamMember(email, role); setInviteOpen(false); notify(`Invitation envoyée à ${email}`) }} /> : null}
  </div>
}

function MemberDrawer({ member, onClose, onSave }: { member: TeamMember; onClose: () => void; onSave: (permissions: string[]) => Promise<void> }) {
  const [permissions, setPermissions] = useState(member.permissions)
  const [error, setError] = useState('')
  const allPermissions = ['Administration', 'Finance', 'Planning', 'Clientes', 'Stock', 'Messages']
  return <><button className="drawer-scrim" onClick={onClose} aria-label="Fermer" /><aside className="drawer member-drawer" role="dialog" aria-modal="true" aria-label={`Accès de ${member.name}`}><header className="drawer__header"><div><span className="eyebrow">Membre de l’équipe</span><h2>{member.name}</h2></div><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={19} /></button></header><div className="drawer-profile lace-corner"><span className="avatar avatar--xl avatar-tone-1">{member.initials}</span><h3>{member.name}</h3><p>{member.role}<br />{member.email}</p><span className={`presence presence--${member.status}`}><i />{member.status === 'active' ? 'Compte actif' : 'Indisponible'}</span></div><section className="drawer-section"><span className="eyebrow">Coordonnées</span><div className="contact-actions"><a className="button button--ghost" href={`mailto:${member.email}`}><Mail size={16} /> {member.email}</a><a className="button button--ghost" href={`tel:${member.phone}`}>{member.phone}</a></div></section><section className="drawer-section"><span className="eyebrow">Autorisations</span><p className="drawer-help">Activez uniquement les zones dont cette personne a besoin dans son travail quotidien.</p>{error ? <div className="form-alert" role="alert">{error}</div> : null}<div className="permission-list">{allPermissions.map((permission) => { const active = permissions.includes(permission); return <button key={permission} className={active ? 'active' : ''} onClick={() => setPermissions((current) => active ? current.filter((item) => item !== permission) : [...current, permission])}><span className="permission-check">{active ? <Check size={14} /> : null}</span><span><strong>{permission}</strong><small>{permission === 'Finance' ? 'Rapports, paiements et chiffre d’affaires' : permission === 'Administration' ? 'Paramètres et gestion des accès' : `Accès à la section ${permission.toLowerCase()}`}</small></span></button> })}</div></section><section className="drawer-section"><span className="eyebrow">Spécialités</span><div className="tag-row">{member.specialties.map((specialty) => <span className="tag" key={specialty}>{specialty}</span>)}</div></section><div className="drawer-sticky-actions"><button className="button button--ghost" onClick={onClose}>Annuler</button><button className="button button--primary" onClick={() => { setError(''); void onSave(permissions).catch((saveError) => setError(saveError instanceof Error ? saveError.message : 'Enregistrement impossible')) }}>Enregistrer les accès</button></div></aside></>
}

function InviteModal({ onClose, onInvite }: { onClose: () => void; onInvite: (email: string, role: string) => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Prothésiste ongulaire')
  const [error, setError] = useState('')
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal-card modal-card--small lace-corner" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><header className="modal-card__header"><div><span className="eyebrow">Équipe</span><h2>Inviter une collaboratrice</h2><p>Elle recevra un lien sécurisé pour créer son accès.</p></div><button className="icon-button" onClick={onClose}><X size={19} /></button></header><form className="form-stack" onSubmit={(event) => { event.preventDefault(); setError(''); if (email.trim()) void onInvite(email.trim(), role).catch((inviteError) => setError(inviteError instanceof Error ? inviteError.message : 'Invitation impossible')) }}>{error ? <div className="form-alert" role="alert">{error}</div> : null}<label className="field"><span>Adresse e-mail</span><div className="field-control"><Mail size={17} /><input autoFocus type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="prenom@latelier.fr" /></div></label><label className="field"><span>Rôle</span><div className="field-control field-control--select"><UserCog size={17} /><select value={role} onChange={(event) => setRole(event.target.value)}><option>Prothésiste ongulaire</option><option>Nail artist junior</option><option>Responsable d’atelier</option><option>Réception</option></select></div></label><div className="invite-preview"><UsersRound size={18} /><span><strong>Accès initial</strong><small>Planning, clientes et messages. Les droits pourront être modifiés ensuite.</small></span></div><div className="modal-actions"><button type="button" className="button button--ghost" onClick={onClose}>Annuler</button><button className="button button--primary" type="submit" disabled={!email.trim()}>Envoyer l’invitation</button></div></form></div></div>
}
