import type { Appointment, Client, InboxMessage } from '../data/adminData'
import { supabase } from './supabase'

type ClientSpacePayload = {
  profile?: { id?: string; full_name?: string; email?: string; phone?: string; created_at?: string }
  client?: { id?: string; name?: string; email?: string; phone?: string; joined_at?: string; notes?: string; tags?: string[] }
  appointments?: Array<{ id: string; service_name: string; starts_at: string; duration_minutes: number; status: Appointment['status']; notes?: string; price_cents?: number }>
  messages?: Array<{ conversation_id: string; subject: string; body: string; direction: 'incoming' | 'outgoing'; created_at: string }>
}

function initials(name: string) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

export async function fetchClientSpace(): Promise<{ client: Client; appointments: Appointment[]; messages: InboxMessage[] }> {
  const { data, error } = await supabase.rpc('get_client_space')
  if (error) throw new Error(error.message)
  const payload = data as ClientSpacePayload
  const profile = payload.profile
  const clientRow = payload.client
  if (!profile?.id || !clientRow?.id) throw new Error('Votre fiche cliente n’est pas encore reliée à ce compte.')

  const name = clientRow.name || profile.full_name || 'Cliente'
  const appointments = (payload.appointments ?? []).map((appointment) => {
    const date = new Date(appointment.starts_at)
    return {
      id: appointment.id,
      clientId: clientRow.id as string,
      service: appointment.service_name || 'Prestation',
      date: date.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }),
      time: date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }),
      duration: appointment.duration_minutes,
      status: appointment.status,
      notes: appointment.notes ?? '',
      amount: Math.round((appointment.price_cents ?? 0) / 100),
    }
  })

  const byConversation = new Map<string, ClientSpacePayload['messages']>()
  for (const message of payload.messages ?? []) {
    const current = byConversation.get(message.conversation_id) ?? []
    current.push(message)
    byConversation.set(message.conversation_id, current)
  }
  const messages: InboxMessage[] = Array.from(byConversation.entries()).map(([conversationId, thread]) => {
    const sorted = [...(thread ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
    const latest = sorted.at(-1)
    const body = sorted.map((item) => `${item.direction === 'outgoing' ? 'Atelier' : 'Vous'} : ${item.body}`).join('\n\n')
    return {
      id: conversationId,
      sender: name,
      email: clientRow.email || profile.email || '',
      subject: latest?.subject || 'Conversation',
      preview: latest?.body.slice(0, 90) || '',
      body,
      receivedAt: latest ? new Date(latest.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '',
      status: 'read',
      initials: initials(name),
      color: 'mauve',
      relatedClientId: clientRow.id,
    }
  })

  const completed = appointments.filter((appointment) => appointment.status === 'completed')
  return {
    client: {
      id: clientRow.id,
      name,
      email: clientRow.email || profile.email || '',
      phone: clientRow.phone || profile.phone || '',
      joinedAt: clientRow.joined_at || profile.created_at?.slice(0, 10) || '',
      lastVisit: completed.at(-1)?.date || '',
      visits: completed.length,
      favoriteService: completed[0]?.service || 'À découvrir',
      initials: initials(name),
      color: 'mauve',
      tags: clientRow.tags ?? [],
      notes: clientRow.notes || 'Votre atelier n’a pas encore ajouté de conseil personnalisé.',
    },
    appointments,
    messages,
  }
}

export async function sendClientMessage(subject: string, body: string, conversationId?: string) {
  const { data, error } = await supabase.rpc('send_client_message', {
    p_conversation_id: conversationId || null,
    p_subject: subject,
    p_body: body,
  })
  if (error) throw new Error(error.message)
  return data
}
