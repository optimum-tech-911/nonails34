import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Clock3, Mail, MapPin, Phone, Send, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import { createPublicMessage, fetchBookingContext, type PublicSettings } from '../lib/booking'
import { useScrollReveal, useStaggerReveal } from '../hooks/useAnimations'
import { siteImages } from '../data/siteImages'

export function Contact() {
  const { profile } = useAuth()
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [subject, setSubject] = useState('Conseil sur une prestation')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  useScrollReveal('.contact-reveal')
  useStaggerReveal('.contact-info-list', '.contact-info-item')

  useEffect(() => {
    fetchBookingContext().then((context) => setSettings(context.settings)).catch(() => undefined)
  }, [])

  useEffect(() => {
    if (!profile) return
    setName((current) => current || profile.fullName)
    setEmail((current) => current || profile.email)
    setPhone((current) => current || profile.phone)
  }, [profile])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setSending(true)
    try {
      await createPublicMessage({ name, email, phone, subject, body: message })
      setSent(true)
      setMessage('')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Votre message n’a pas pu être envoyé.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section id="contact" className="relative overflow-hidden bg-gradient-to-br from-brand-blush via-brand-cream to-brand-nude/35 py-24 md:py-36">
      <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-brand-chocolate/10 to-transparent" />
      <div className="relative z-10 mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-[.85fr_1.15fr] lg:gap-20 lg:px-8">
        <div>
          <div className="contact-reveal editorial-kicker mb-6">Contact</div>
          <h1 className="contact-reveal mb-7 font-serif text-4xl leading-[1.05] text-brand-chocolate md:text-6xl">
            Une question avant de <em className="font-normal text-brand-burgundy">vous lancer ?</em>
          </h1>
          <p className="contact-reveal max-w-lg text-lg leading-relaxed text-brand-chocolate/65">
            Décrivez votre envie ou votre situation. Votre message arrive directement dans la messagerie du panneau administrateur.
          </p>

          <div className="contact-reveal group relative my-10 aspect-[4/3] overflow-hidden rounded-[2rem] shadow-xl">
            <img src={siteImages.manicureSession} alt="Une prestation Nonails réalisée avec précision" className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-[1.03]" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-chocolate/35 to-transparent" />
            <span className="absolute bottom-5 left-5 rounded-full bg-white/85 px-4 py-2 text-xs font-semibold text-brand-chocolate backdrop-blur">Sur rendez-vous uniquement</span>
          </div>

          <div className="contact-info-list space-y-4">
            {settings?.address ? <ContactLine icon={MapPin} title="Adresse" value={settings.address} /> : <ContactLine icon={MapPin} title="Adresse" value="Communiquée avec la confirmation du rendez-vous" />}
            {settings?.phone ? <ContactLine icon={Phone} title="Téléphone" value={settings.phone} href={`tel:${settings.phone}`} /> : null}
            {settings?.email ? <ContactLine icon={Mail} title="E-mail" value={settings.email} href={`mailto:${settings.email}`} /> : <ContactLine icon={Mail} title="Écrire à l’atelier" value="Utilisez le formulaire sécurisé" />}
          </div>

          <Link to="/reservation" className="contact-booking-link">
            <span><Clock3 size={19} /></span>
            <span><small>Vous savez déjà ce que vous souhaitez ?</small><strong>Consulter les créneaux disponibles</strong></span>
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="contact-reveal">
          <div className="luxury-card rounded-[2rem] border border-white/70 bg-white/82 p-6 backdrop-blur-xl md:rounded-[2.5rem] md:p-10">
            {sent ? (
              <div className="contact-success" role="status">
                <span><CheckCircle2 size={30} /></span>
                <small>Message transmis</small>
                <h2>Merci {name.split(' ')[0]}.</h2>
                <p>Votre demande est maintenant visible dans la messagerie de l’atelier. Nous vous répondrons dès que possible.</p>
                <button type="button" onClick={() => setSent(false)}>Envoyer un autre message</button>
                <Link to="/reservation">Réserver maintenant <ArrowRight size={15} /></Link>
              </div>
            ) : (
              <>
                <div className="mb-9 flex items-start justify-between gap-5">
                  <div><p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">Votre message</p><h2 className="font-serif text-3xl text-brand-chocolate">Parlez-nous de votre envie.</h2></div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-blush text-brand-burgundy"><Sparkles size={17} /></span>
                </div>
                <form className="contact-live-form" onSubmit={submit}>
                  <div className="contact-form-grid">
                    <FormField label="Nom complet"><input required value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Votre nom" /></FormField>
                    <FormField label="E-mail"><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="vous@email.fr" /></FormField>
                    <FormField label="Téléphone (facultatif)"><input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" placeholder="+33 6 00 00 00 00" /></FormField>
                    <FormField label="Objet"><select value={subject} onChange={(event) => setSubject(event.target.value)}><option>Conseil sur une prestation</option><option>Question sur un rendez-vous</option><option>Projet nail art</option><option>Autre demande</option></select></FormField>
                  </div>
                  <FormField label="Votre message"><textarea required minLength={10} maxLength={3000} rows={7} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Décrivez votre envie, la longueur actuelle ou la question que vous souhaitez poser…" /></FormField>
                  {error ? <p className="contact-form-error" role="alert">{error}</p> : null}
                  <button className="premium-button contact-submit" type="submit" disabled={sending || message.trim().length < 10}>
                    <Send size={17} />{sending ? 'Envoi en cours…' : 'Envoyer à l’atelier'}
                  </button>
                </form>
                <p className="contact-privacy"><CheckCircle2 size={14} />Vos coordonnées servent uniquement à répondre à votre demande.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function ContactLine({ icon: Icon, title, value, href }: { icon: typeof MapPin; title: string; value: string; href?: string }) {
  const content = <><span><Icon size={18} /></span><span><small>{title}</small><strong>{value}</strong></span></>
  return href ? <a className="contact-info-item contact-line" href={href}>{content}</a> : <div className="contact-info-item contact-line">{content}</div>
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="contact-field"><span>{label}</span>{children}</label>
}
