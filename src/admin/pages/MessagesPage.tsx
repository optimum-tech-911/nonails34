import { useMemo, useState } from 'react'
import {
  Archive, CheckCheck, ChevronDown, Mail, MessageCircleMore,
  Search, Send, Smartphone, Star, UsersRound, X
} from 'lucide-react'
import { useAppData } from '../components/AppDataContext'
import { useUI } from '../components/UIContext'

type InboxTab = 'all' | 'unread' | 'internal' | 'starred'

const channelIcon = { email: Mail, sms: Smartphone, internal: UsersRound }
const channelLabel = { email: 'E-mail', sms: 'SMS', internal: 'Message interne' }
const replyTemplates = [
  'Bonjour, merci pour votre message. Votre rendez-vous est bien confirmé. À très bientôt à L’Atelier.',
  'Bonjour, nous avons bien reçu votre demande. Je vérifie le planning et je reviens vers vous dans quelques minutes.',
  'Bonjour, aucun problème pour ce changement. Je vous propose le prochain créneau disponible indiqué ci-dessous.',
]

export function MessagesPage() {
  const { notify } = useUI()
  const { messages, markMessageRead, toggleMessageStar, addMessageReply, archiveMessage } = useAppData()
  const [selectedId, setSelectedId] = useState(messages[0]?.id ?? '')
  const [query, setQuery] = useState('')
  const [reply, setReply] = useState('')
  const [tab, setTab] = useState<InboxTab>('all')
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false)

  const selected = messages.find((message) => message.id === selectedId) ?? messages[0]
  const counts = {
    all: messages.length,
    unread: messages.filter((item) => item.unread).length,
    internal: messages.filter((item) => item.channel === 'internal').length,
    starred: messages.filter((item) => item.starred).length,
  }

  const filtered = useMemo(() => messages.filter((message) => {
    const matchQuery = `${message.sender} ${message.subject} ${message.preview}`.toLowerCase().includes(query.trim().toLowerCase())
    const matchTab = tab === 'all' || (tab === 'unread' && message.unread) || (tab === 'internal' && message.channel === 'internal') || (tab === 'starred' && message.starred)
    return matchQuery && matchTab
  }), [messages, query, tab])

  const selectMessage = (id: string) => {
    setSelectedId(id)
    void markMessageRead(id).catch((error) => notify(error instanceof Error ? error.message : 'Mise à jour impossible', 'error'))
    setMobileThreadOpen(true)
  }

  const sendReply = async () => {
    if (!reply.trim() || !selected) return
    try {
      await addMessageReply(selected.id, reply.trim())
      notify('Réponse envoyée')
      setReply('')
      setTemplatesOpen(false)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Envoi impossible', 'error')
    }
  }

  if (!selected) return <div className="page messages-page"><section className="page-heading"><div><span className="eyebrow">Boîte de réception</span><h1>Messages</h1><p>Aucune conversation pour le moment.</p></div></section></div>
  const ChannelIcon = channelIcon[selected.channel]
  const bodyParts = selected.body.split('\n\n')

  return (
    <div className="page messages-page">
      <section className="page-heading page-heading--compact">
        <div><span className="eyebrow">Boîte de réception</span><h1>Messages</h1><p>Répondez rapidement sans perdre les informations liées à chaque cliente.</p></div>
      </section>

      <section className="messages-shell panel">
        <aside className="inbox-list">
          <div className="inbox-list__header">
            <label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une conversation" /></label>
            <div className="inbox-tabs" aria-label="Filtres des conversations">
              <button className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>Tous <span>{counts.all}</span></button>
              <button className={tab === 'unread' ? 'active' : ''} onClick={() => setTab('unread')}>Non lus <span>{counts.unread}</span></button>
              <button className={tab === 'internal' ? 'active' : ''} onClick={() => setTab('internal')}>Internes <span>{counts.internal}</span></button>
              <button className={tab === 'starred' ? 'active' : ''} onClick={() => setTab('starred')}><Star size={13} /> <span>{counts.starred}</span></button>
            </div>
          </div>

          <div className="conversation-list">
            {filtered.length ? filtered.map((message) => {
              const Icon = channelIcon[message.channel]
              return (
                <button key={message.id} className={`conversation ${selectedId === message.id ? 'conversation--active' : ''} ${message.unread ? 'conversation--unread' : ''}`} onClick={() => selectMessage(message.id)}>
                  <span className={`avatar avatar-tone-${message.channel === 'internal' ? 3 : 2}`}>{message.initials}</span>
                  <span className="conversation__body">
                    <span><strong>{message.sender}</strong><time>{message.time}</time></span>
                    <b>{message.subject}</b>
                    <small>{message.preview}</small>
                    <em><Icon size={12} /> {channelLabel[message.channel]}</em>
                  </span>
                  <span className="conversation__signals">{message.starred ? <Star size={13} fill="currentColor" /> : null}{message.unread ? <i className="unread-dot" /> : null}</span>
                </button>
              )
            }) : <div className="empty-state empty-state--compact"><Search size={24} /><h3>Aucune conversation</h3><p>Essayez un autre filtre ou terme.</p></div>}
          </div>
        </aside>

        <article className={`message-thread ${mobileThreadOpen ? 'message-thread--mobile-open' : ''}`}>
          <header className="thread-header">
            <div>
              <button className="thread-mobile-close icon-button icon-button--plain" onClick={() => setMobileThreadOpen(false)} aria-label="Retour aux conversations"><X size={18} /></button>
              <span className="avatar avatar-tone-2">{selected.initials}</span>
              <span><strong>{selected.sender}</strong><small><ChannelIcon size={12} /> {channelLabel[selected.channel]} · {selected.unread ? 'Nouveau' : 'Lu'}</small></span>
            </div>
            <div>
              <button className={`icon-button ${selected.starred ? 'is-active' : ''}`} onClick={() => { void toggleMessageStar(selected.id).catch((error) => notify(error instanceof Error ? error.message : 'Mise à jour impossible', 'error')) }} aria-label={selected.starred ? 'Retirer des favoris' : 'Ajouter aux favoris'}><Star size={18} fill={selected.starred ? 'currentColor' : 'none'} /></button>
              <button className="icon-button" onClick={() => { void archiveMessage(selected.id).then(() => notify('Conversation archivée')).catch((error) => notify(error instanceof Error ? error.message : 'Archivage impossible', 'error')) }} aria-label="Archiver"><Archive size={18} /></button>
            </div>
          </header>

          <div className="thread-content lace-corner">
            <div className="thread-date"><span>Aujourd’hui</span></div>
            <span className="eyebrow">{selected.subject}</span>
            {bodyParts.map((part, index) => {
              const outgoing = part.startsWith('Vous : ')
              const text = part.replace(/^[^:]+ : /, '')
              return <div className={`message-bubble message-bubble--${outgoing ? 'outgoing' : 'incoming'}`} key={`${selected.id}-${index}`}><p>{text}</p><small>{outgoing ? <>Vous <CheckCheck size={13} /></> : selected.sender}</small></div>
            })}
            <div className="thread-note"><MessageCircleMore size={16} /><span>La fiche cliente, ses rendez-vous et ses préférences sont accessibles depuis la page Clientes.</span></div>
          </div>

          <footer className="reply-box">
            <textarea value={reply} onChange={(event) => setReply(event.target.value)} placeholder={`Répondre à ${selected.sender}…`} rows={3} onKeyDown={(event) => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') sendReply() }} />
            <div className="reply-box__footer">
              <span className="reply-hint"><kbd>⌘</kbd><kbd>↵</kbd> pour envoyer</span>
              <div>
                <div className="template-menu-wrap">
                  <button className="button button--ghost button--compact" onClick={() => setTemplatesOpen(!templatesOpen)}>Modèle <ChevronDown size={15} /></button>
                  {templatesOpen ? <div className="template-menu panel">{replyTemplates.map((template) => <button key={template} onClick={() => { setReply(template); setTemplatesOpen(false) }}>{template}</button>)}</div> : null}
                </div>
                <button className="button button--primary button--compact" disabled={!reply.trim()} onClick={sendReply}>Envoyer <Send size={16} /></button>
              </div>
            </div>
          </footer>
        </article>
      </section>
    </div>
  )
}
