import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../components/AuthProvider'
import type {
  ActivityItem,
  Appointment,
  AppointmentStatus,
  AvailabilityBlock,
  Client,
  InventoryItem,
  Message,
  PaymentStatus,
  SalonSettings,
  Service,
  TeamMember,
  Transaction,
  UserAccount,
} from '../data/types'

type AppointmentDraft = Omit<Appointment, 'id' | 'initials' | 'paymentStatus' | 'status'> & {
  status?: AppointmentStatus
  paymentStatus?: PaymentStatus
}

type ClientDraft = Omit<Client, 'id' | 'initials' | 'visits' | 'totalSpent' | 'lastVisit' | 'favoriteService' | 'tags' | 'noShows' | 'consentMarketing' | 'joinedAt'> & {
  tags?: string[]
}

type ServiceDraft = Omit<Service, 'id' | 'bookings' | 'color'> & {
  color?: Service['color']
}

type InventoryDraft = Omit<InventoryItem, 'id' | 'status' | 'lastOrdered'> & {
  lastOrdered?: string
}

type AvailabilityBlockDraft = {
  date: string
  start: string
  end: string
  allDay: boolean
  reason: string
}

type DataContextValue = {
  appointments: Appointment[]
  clients: Client[]
  messages: Message[]
  team: TeamMember[]
  services: Service[]
  inventory: InventoryItem[]
  transactions: Transaction[]
  activity: ActivityItem[]
  users: UserAccount[]
  availabilityBlocks: AvailabilityBlock[]
  settings: SalonSettings
  loading: boolean
  error: string
  refresh: () => Promise<void>
  createAppointment: (draft: AppointmentDraft) => Promise<Appointment>
  updateAppointment: (id: string, patch: Partial<Appointment>) => Promise<void>
  createClient: (draft: ClientDraft) => Promise<Client>
  createService: (draft: ServiceDraft) => Promise<Service>
  markMessageRead: (id: string) => Promise<void>
  toggleMessageStar: (id: string) => Promise<void>
  addMessageReply: (conversationId: string, body: string) => Promise<void>
  archiveMessage: (conversationId: string) => Promise<void>
  toggleService: (id: string) => Promise<void>
  updateService: (id: string, patch: Partial<Service>) => Promise<void>
  createInventoryItem: (draft: InventoryDraft) => Promise<void>
  updateInventory: (id: string, patch: Partial<InventoryItem>) => Promise<void>
  recordPayment: (appointment: Appointment, method: Transaction['method'], tip: number) => Promise<void>
  updateTeamMember: (id: string, patch: Partial<TeamMember>) => Promise<void>
  inviteTeamMember: (email: string, role: string) => Promise<void>
  updateUserRole: (id: string, role: UserAccount['role']) => Promise<void>
  updateSettings: (patch: Partial<SalonSettings>) => Promise<void>
  createAvailabilityBlock: (draft: AvailabilityBlockDraft) => Promise<void>
  deleteAvailabilityBlock: (id: string) => Promise<void>
}

const defaultSettings: SalonSettings = {
  salonName: 'Nonails',
  tagline: 'Nail Beauty',
  email: '',
  phone: '',
  address: '',
  openingHours: {},
  bookingLeadHours: 12,
  bookingWindowDays: 90,
  cancellationHours: 24,
  bufferMinutes: 15,
  onlineBookingEnabled: true,
  waitlistEnabled: false,
  depositRequired: false,
  notifyEmail: true,
  notifySms: false,
  confirmationEnabled: true,
  reminderEnabled: true,
  smsReminderTemplate: '',
}

const DataContext = createContext<DataContextValue | null>(null)

const initialsFor = (name: string) => name
  .trim()
  .split(/\s+/)
  .slice(0, 2)
  .map((part) => part[0]?.toUpperCase() ?? '')
  .join('') || 'CL'

const dateTimeParts = (value: string) => {
  const date = new Date(value)
  return {
    date: date.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }),
    time: date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }),
  }
}

const localTimestamp = (date: string, time: string) => new Date(`${date}T${time}:00`).toISOString()

const friendlyDateTime = (value?: string | null) => {
  if (!value) return undefined
  return new Date(value).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  })
}

const friendlyDate = (value?: string | null) => {
  if (!value) return 'Aucune visite'
  return new Date(value).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Europe/Paris',
  })
}

const relativeTime = (value: string) => {
  const deltaMinutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60_000))
  if (deltaMinutes < 1) return 'à l’instant'
  if (deltaMinutes < 60) return `il y a ${deltaMinutes} min`
  const hours = Math.round(deltaMinutes / 60)
  if (hours < 24) return `il y a ${hours} h`
  return friendlyDate(value)
}

function throwFor(error: { message: string } | null | undefined, fallback: string) {
  if (error) throw new Error(error.message || fallback)
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [team, setTeam] = useState<TeamMember[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [users, setUsers] = useState<UserAccount[]>([])
  const [availabilityBlocks, setAvailabilityBlocks] = useState<AvailabilityBlock[]>([])
  const [settings, setSettings] = useState<SalonSettings>(defaultSettings)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!profile || profile.role === 'client') return
    setError('')

    try {
      const [
        appointmentsResult,
        clientsResult,
        servicesResult,
        teamResult,
        conversationsResult,
        inventoryResult,
        transactionsResult,
        activityResult,
        settingsResult,
        usersResult,
        availabilityResult,
      ] = await Promise.all([
        supabase.from('appointments').select('*, clients(id,name,email,phone), services(id,name), team_members(id,name)').order('starts_at'),
        supabase.from('clients').select('*').order('created_at', { ascending: false }),
        supabase.from('services').select('*').order('sort_order').order('created_at'),
        supabase.from('team_members').select('*').order('created_at'),
        supabase.from('conversations').select('*, clients(id,name,email), messages(id,direction,body,read_at,created_at)').eq('archived', false).order('last_message_at', { ascending: false }),
        supabase.from('inventory_items').select('*').order('name'),
        supabase.from('transactions').select('*, clients(name), team_members(name), transaction_items(label)').order('occurred_at', { ascending: false }),
        supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('salon_settings').select('*').eq('id', true).maybeSingle(),
        supabase.from('profiles').select('id, full_name, email, phone, address, role, created_at').order('created_at', { ascending: false }),
        supabase.from('booking_availability_blocks').select('*').gte('ends_at', new Date().toISOString()).order('starts_at'),
      ])

      const firstError = [
        appointmentsResult.error,
        clientsResult.error,
        servicesResult.error,
        teamResult.error,
        conversationsResult.error,
        inventoryResult.error,
        transactionsResult.error,
        activityResult.error,
        settingsResult.error,
        usersResult.error,
        availabilityResult.error,
      ].find(Boolean)
      throwFor(firstError, 'Impossible de charger les données de l’atelier.')

      const rawAppointments = appointmentsResult.data ?? []
      const rawTransactions = transactionsResult.data ?? []

      const mappedAppointments: Appointment[] = rawAppointments.map((row: any) => {
        const parts = dateTimeParts(row.starts_at)
        const clientName = row.clients?.name || row.contact_name || 'Cliente sans fiche'
        return {
          id: row.id,
          date: parts.date,
          time: parts.time,
          duration: row.duration_minutes,
          client: clientName,
          clientId: row.client_id ?? undefined,
          initials: initialsFor(clientName),
          service: row.services?.name || 'Prestation supprimée',
          serviceId: row.service_id ?? undefined,
          staff: row.team_members?.name || 'Non assigné',
          staffId: row.staff_id ?? undefined,
          price: row.price_cents / 100,
          deposit: row.deposit_cents ? row.deposit_cents / 100 : undefined,
          status: row.status as AppointmentStatus,
          paymentStatus: row.payment_status as PaymentStatus,
          phone: row.clients?.phone || row.contact_phone || '',
          email: row.clients?.email || row.contact_email || undefined,
          notes: row.notes || undefined,
          source: row.source,
        }
      })

      const mappedServices: Service[] = (servicesResult.data ?? []).map((row: any) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        duration: row.duration_minutes,
        price: row.price_cents / 100,
        active: row.active,
        bookings: rawAppointments.filter((appointment: any) => appointment.service_id === row.id).length,
        description: row.description,
        deposit: row.deposit_cents / 100,
        color: row.color,
      }))

      const mappedClients: Client[] = (clientsResult.data ?? []).map((row: any) => {
        const clientAppointments = mappedAppointments.filter((appointment) => appointment.clientId === row.id)
        const completed = clientAppointments.filter((appointment) => appointment.status === 'completed')
        const paidClientTransactions = rawTransactions.filter((transaction: any) => transaction.client_id === row.id && transaction.status === 'paid')
        const serviceCounts = completed.reduce<Record<string, number>>((counts, appointment) => {
          counts[appointment.service] = (counts[appointment.service] ?? 0) + 1
          return counts
        }, {})
        const favoriteService = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'À découvrir'
        const lastVisit = [...completed].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))[0]
        const nextAppointment = clientAppointments
          .filter((appointment) => new Date(`${appointment.date}T${appointment.time}`) > new Date() && ['pending', 'confirmed'].includes(appointment.status))
          .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0]
        return {
          id: row.id,
          name: row.name,
          initials: initialsFor(row.name),
          phone: row.phone || '',
          email: row.email || '',
          visits: completed.length,
          totalSpent: paidClientTransactions.reduce((sum: number, transaction: any) => sum + transaction.amount_cents / 100, 0),
          lastVisit: lastVisit ? friendlyDate(`${lastVisit.date}T${lastVisit.time}:00`) : 'Aucune visite',
          favoriteService,
          nextAppointment: nextAppointment ? friendlyDateTime(`${nextAppointment.date}T${nextAppointment.time}:00`) : undefined,
          tags: row.tags ?? [],
          notes: row.notes || undefined,
          birthday: row.birthday || undefined,
          noShows: row.no_shows,
          consentMarketing: row.consent_marketing,
          joinedAt: friendlyDate(row.joined_at),
        }
      })

      const weekStart = new Date()
      weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
      weekStart.setHours(0, 0, 0, 0)
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 7)
      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })

      const mappedTeam: TeamMember[] = (teamResult.data ?? []).map((row: any) => {
        const memberAppointments = mappedAppointments.filter((appointment) => appointment.staffId === row.id)
        const weeklyAppointments = memberAppointments.filter((appointment) => {
          const starts = new Date(`${appointment.date}T${appointment.time}`)
          return starts >= weekStart && starts < weekEnd && appointment.status !== 'cancelled'
        })
        const weeklyRevenue = rawTransactions
          .filter((transaction: any) => transaction.staff_id === row.id && transaction.status === 'paid' && new Date(transaction.occurred_at) >= weekStart)
          .reduce((sum: number, transaction: any) => sum + transaction.amount_cents / 100, 0)
        const bookedMinutes = weeklyAppointments.reduce((sum, appointment) => sum + appointment.duration, 0)
        return {
          id: row.id,
          name: row.name,
          initials: initialsFor(row.name),
          role: row.role,
          todayBookings: memberAppointments.filter((appointment) => appointment.date === today && appointment.status !== 'cancelled').length,
          weekRevenue: weeklyRevenue,
          occupancy: Math.min(100, Math.round(bookedMinutes / (6 * 9 * 60) * 100)),
          specialties: row.specialties ?? [],
          status: row.status,
          email: row.email || '',
          phone: row.phone || '',
          color: row.color,
          permissions: row.permissions ?? [],
        }
      })

      const mappedMessages: Message[] = (conversationsResult.data ?? []).map((conversation: any) => {
        const thread = [...(conversation.messages ?? [])].sort((a: any, b: any) => a.created_at.localeCompare(b.created_at))
        const latest = thread.at(-1)
        const sender = conversation.clients?.name || (conversation.channel === 'internal' ? 'Équipe' : 'Contact')
        return {
          id: conversation.id,
          sender,
          initials: initialsFor(sender),
          subject: conversation.subject || 'Sans objet',
          preview: latest?.body?.slice(0, 110) || 'Conversation vide',
          body: thread.map((item: any) => `${item.direction === 'outgoing' ? 'Vous' : sender} : ${item.body}`).join('\n\n'),
          time: latest ? relativeTime(latest.created_at) : relativeTime(conversation.created_at),
          unread: thread.some((item: any) => item.direction === 'incoming' && !item.read_at),
          starred: conversation.starred,
          channel: conversation.channel,
          clientId: conversation.client_id ?? undefined,
          direction: latest?.direction,
        }
      })

      const mappedInventory: InventoryItem[] = (inventoryResult.data ?? []).map((row: any) => ({
        id: row.id,
        name: row.name,
        brand: row.brand,
        category: row.category,
        sku: row.sku || '',
        stock: row.stock,
        minimum: row.minimum,
        unit: row.unit,
        purchasePrice: row.purchase_price_cents / 100,
        retailPrice: row.retail_price_cents == null ? undefined : row.retail_price_cents / 100,
        supplier: row.supplier,
        lastOrdered: friendlyDate(row.last_ordered),
        status: row.stock <= 0 ? 'out' : row.stock <= row.minimum ? 'low' : 'ok',
      }))

      const mappedTransactions: Transaction[] = rawTransactions.map((row: any) => {
        const parts = dateTimeParts(row.occurred_at)
        const clientName = row.clients?.name || 'Client comptoir'
        return {
          id: row.id,
          client: clientName,
          initials: initialsFor(clientName),
          amount: row.amount_cents / 100,
          method: row.method,
          status: row.status,
          date: parts.date,
          time: parts.time,
          services: row.transaction_items?.map((item: any) => item.label) ?? [],
          staff: row.team_members?.name || 'Équipe',
          tip: row.tip_cents ? row.tip_cents / 100 : undefined,
        }
      })

      const mappedActivity: ActivityItem[] = (activityResult.data ?? []).map((row: any) => ({
        id: row.id,
        type: row.type,
        title: row.title,
        detail: row.detail,
        time: relativeTime(row.created_at),
      }))

      const mappedUsers: UserAccount[] = (usersResult.data ?? []).map((row: any) => {
        const name = row.full_name || row.email?.split('@')[0] || 'Compte'
        return {
          id: row.id,
          name,
          initials: initialsFor(name),
          email: row.email || '',
          phone: row.phone || '',
          address: row.address || '',
          role: row.role as UserAccount['role'],
          createdAt: friendlyDate(row.created_at),
        }
      })

      const rawSettings: any = settingsResult.data
      const mappedSettings: SalonSettings = rawSettings ? {
        salonName: rawSettings.salon_name,
        tagline: rawSettings.tagline,
        email: rawSettings.email || '',
        phone: rawSettings.phone || '',
        address: rawSettings.address || '',
        openingHours: rawSettings.opening_hours ?? {},
        bookingLeadHours: rawSettings.booking_lead_hours,
        bookingWindowDays: rawSettings.booking_window_days,
        cancellationHours: rawSettings.cancellation_hours,
        bufferMinutes: rawSettings.buffer_minutes,
        onlineBookingEnabled: rawSettings.online_booking_enabled,
        waitlistEnabled: rawSettings.waitlist_enabled,
        depositRequired: rawSettings.deposit_required,
        notifyEmail: rawSettings.notify_email,
        notifySms: rawSettings.notify_sms,
        confirmationEnabled: rawSettings.confirmation_enabled,
        reminderEnabled: rawSettings.reminder_enabled,
        smsReminderTemplate: rawSettings.sms_reminder_template || '',
      } : defaultSettings

      const mappedAvailability: AvailabilityBlock[] = (availabilityResult.data ?? []).map((row: any) => ({
        id: row.id,
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        reason: row.reason || '',
        createdAt: row.created_at,
      }))

      setAppointments(mappedAppointments)
      setClients(mappedClients)
      setServices(mappedServices)
      setTeam(mappedTeam)
      setMessages(mappedMessages)
      setInventory(mappedInventory)
      setTransactions(mappedTransactions)
      setActivity(mappedActivity)
      setUsers(mappedUsers)
      setAvailabilityBlocks(mappedAvailability)
      setSettings(mappedSettings)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les données de l’atelier.')
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    setLoading(true)
    void refresh()
  }, [refresh])

  const logActivity = useCallback(async (type: ActivityItem['type'], title: string, detail = '') => {
    const { error: activityError } = await supabase.from('activity_log').insert({
      type,
      title,
      detail,
      actor_id: profile?.id,
    })
    throwFor(activityError, 'Impossible d’enregistrer l’activité.')
  }, [profile?.id])

  const createAppointment = useCallback(async (draft: AppointmentDraft) => {
    let clientId = draft.clientId
    if (!clientId) {
      const { data: client, error: clientError } = await supabase.from('clients').insert({
        name: draft.client,
        phone: draft.phone,
        email: draft.email || null,
        tags: ['Nouvelle cliente'],
      }).select('id').single()
      throwFor(clientError, 'Impossible de créer la fiche cliente.')
      if (!client) throw new Error('La fiche cliente créée est introuvable.')
      clientId = client.id
    }

    const { data, error: insertError } = await supabase.from('appointments').insert({
      client_id: clientId,
      service_id: draft.serviceId,
      staff_id: draft.staffId,
      starts_at: localTimestamp(draft.date, draft.time),
      duration_minutes: draft.duration,
      price_cents: Math.round(draft.price * 100),
      deposit_cents: Math.round((draft.deposit ?? 0) * 100),
      status: draft.status ?? 'pending',
      payment_status: draft.paymentStatus ?? (draft.deposit ? 'deposit' : 'unpaid'),
      source: draft.source ?? 'internal',
      contact_name: draft.client,
      contact_phone: draft.phone,
      contact_email: draft.email || null,
      notes: draft.notes ?? '',
      created_by: profile?.id,
    }).select('id').single()
    throwFor(insertError, 'Impossible de créer le rendez-vous.')
    if (!data) throw new Error('Le rendez-vous créé est introuvable.')
    await logActivity('booking', 'Nouveau rendez-vous', `${draft.client} · ${draft.service}`)
    await refresh()
    return { ...draft, id: data.id, clientId, initials: initialsFor(draft.client), status: draft.status ?? 'pending', paymentStatus: draft.paymentStatus ?? (draft.deposit ? 'deposit' : 'unpaid') }
  }, [logActivity, profile?.id, refresh])

  const updateAppointment = useCallback(async (id: string, patch: Partial<Appointment>) => {
    const current = appointments.find((item) => item.id === id)
    if (!current) throw new Error('Rendez-vous introuvable.')
    const payload: Record<string, unknown> = {}
    if (patch.date || patch.time) payload.starts_at = localTimestamp(patch.date ?? current.date, patch.time ?? current.time)
    if (patch.duration != null) payload.duration_minutes = patch.duration
    if (patch.clientId !== undefined) payload.client_id = patch.clientId || null
    if (patch.serviceId !== undefined) payload.service_id = patch.serviceId || null
    if (patch.staffId !== undefined) payload.staff_id = patch.staffId || null
    if (patch.price != null) payload.price_cents = Math.round(patch.price * 100)
    if (patch.deposit != null) payload.deposit_cents = Math.round(patch.deposit * 100)
    if (patch.status) payload.status = patch.status
    if (patch.paymentStatus) payload.payment_status = patch.paymentStatus
    if (patch.source) payload.source = patch.source
    if (patch.client) payload.contact_name = patch.client
    if (patch.phone !== undefined) payload.contact_phone = patch.phone
    if (patch.email !== undefined) payload.contact_email = patch.email || null
    if (patch.notes !== undefined) payload.notes = patch.notes ?? ''

    const { error: updateError } = await supabase.from('appointments').update(payload).eq('id', id)
    throwFor(updateError, 'Impossible de mettre à jour le rendez-vous.')
    if (patch.status && patch.status !== current.status) {
      const { error: eventError } = await supabase.from('appointment_status_events').insert({
        appointment_id: id,
        from_status: current.status,
        to_status: patch.status,
        actor_id: profile?.id,
      })
      throwFor(eventError, 'Impossible de conserver l’historique du statut.')
    }
    await refresh()
  }, [appointments, profile?.id, refresh])

  const createClient = useCallback(async (draft: ClientDraft) => {
    const { data, error: insertError } = await supabase.from('clients').insert({
      name: draft.name,
      phone: draft.phone || null,
      email: draft.email || null,
      notes: draft.notes ?? '',
      tags: draft.tags ?? ['Nouvelle cliente'],
    }).select('id').single()
    throwFor(insertError, 'Impossible de créer la cliente.')
    if (!data) throw new Error('La cliente créée est introuvable.')
    await logActivity('client', 'Nouvelle cliente', draft.name)
    await refresh()
    return {
      ...draft,
      id: data.id,
      initials: initialsFor(draft.name),
      visits: 0,
      totalSpent: 0,
      lastVisit: 'Aucune visite',
      favoriteService: 'À découvrir',
      tags: draft.tags ?? ['Nouvelle cliente'],
      noShows: 0,
      consentMarketing: false,
      joinedAt: friendlyDate(new Date().toISOString()),
    }
  }, [logActivity, refresh])

  const createService = useCallback(async (draft: ServiceDraft) => {
    const { data, error: insertError } = await supabase.from('services').insert({
      name: draft.name,
      category: draft.category,
      duration_minutes: draft.duration,
      price_cents: Math.round(draft.price * 100),
      deposit_cents: Math.round(draft.deposit * 100),
      description: draft.description,
      active: draft.active,
      color: draft.color ?? 'mauve',
    }).select('id').single()
    throwFor(insertError, 'Impossible de créer la prestation.')
    if (!data) throw new Error('La prestation créée est introuvable.')
    await refresh()
    return { ...draft, id: data.id, bookings: 0, color: draft.color ?? 'mauve' }
  }, [refresh])

  const markMessageRead = useCallback(async (id: string) => {
    const { error: updateError } = await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', id)
      .eq('direction', 'incoming')
      .is('read_at', null)
    throwFor(updateError, 'Impossible de marquer la conversation comme lue.')
    setMessages((current) => current.map((item) => item.id === id ? { ...item, unread: false } : item))
  }, [])

  const toggleMessageStar = useCallback(async (id: string) => {
    const current = messages.find((item) => item.id === id)
    const { error: updateError } = await supabase.from('conversations').update({ starred: !current?.starred }).eq('id', id)
    throwFor(updateError, 'Impossible de mettre à jour le favori.')
    setMessages((items) => items.map((item) => item.id === id ? { ...item, starred: !item.starred } : item))
  }, [messages])

  const addMessageReply = useCallback(async (conversationId: string, body: string) => {
    const { error: insertError } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: profile?.id,
      direction: 'outgoing',
      body: body.trim(),
      read_at: new Date().toISOString(),
    })
    throwFor(insertError, 'Impossible d’envoyer la réponse.')
    await logActivity('message', 'Réponse envoyée', body.trim().slice(0, 80))
    await refresh()
  }, [logActivity, profile?.id, refresh])

  const archiveMessage = useCallback(async (conversationId: string) => {
    const { error: updateError } = await supabase.from('conversations').update({ archived: true }).eq('id', conversationId)
    throwFor(updateError, 'Impossible d’archiver la conversation.')
    setMessages((current) => current.filter((item) => item.id !== conversationId))
  }, [])

  const updateService = useCallback(async (id: string, patch: Partial<Service>) => {
    const payload: Record<string, unknown> = {}
    if (patch.name !== undefined) payload.name = patch.name
    if (patch.category !== undefined) payload.category = patch.category
    if (patch.duration !== undefined) payload.duration_minutes = patch.duration
    if (patch.price !== undefined) payload.price_cents = Math.round(patch.price * 100)
    if (patch.deposit !== undefined) payload.deposit_cents = Math.round(patch.deposit * 100)
    if (patch.description !== undefined) payload.description = patch.description
    if (patch.active !== undefined) payload.active = patch.active
    if (patch.color !== undefined) payload.color = patch.color
    const { error: updateError } = await supabase.from('services').update(payload).eq('id', id)
    throwFor(updateError, 'Impossible de mettre à jour la prestation.')
    await refresh()
  }, [refresh])

  const toggleService = useCallback(async (id: string) => {
    const service = services.find((item) => item.id === id)
    if (!service) throw new Error('Prestation introuvable.')
    await updateService(id, { active: !service.active })
  }, [services, updateService])

  const createInventoryItem = useCallback(async (draft: InventoryDraft) => {
    const { error: insertError } = await supabase.from('inventory_items').insert({
      name: draft.name,
      brand: draft.brand,
      category: draft.category,
      sku: draft.sku || null,
      stock: draft.stock,
      minimum: draft.minimum,
      unit: draft.unit,
      purchase_price_cents: Math.round(draft.purchasePrice * 100),
      retail_price_cents: draft.retailPrice == null ? null : Math.round(draft.retailPrice * 100),
      supplier: draft.supplier,
      last_ordered: draft.lastOrdered || null,
    })
    throwFor(insertError, 'Impossible de créer le produit.')
    await refresh()
  }, [refresh])

  const updateInventory = useCallback(async (id: string, patch: Partial<InventoryItem>) => {
    const current = inventory.find((item) => item.id === id)
    if (!current) throw new Error('Produit introuvable.')
    if (patch.stock != null && patch.stock !== current.stock) {
      const { error: movementError } = await supabase.from('inventory_movements').insert({
        item_id: id,
        delta: patch.stock - current.stock,
        reason: 'inventaire manuel',
        actor_id: profile?.id,
      })
      throwFor(movementError, 'Impossible de mettre à jour le stock.')
      await logActivity('stock', 'Inventaire ajusté', `${current.name} · ${patch.stock} ${current.unit}`)
    }
    const direct: Record<string, unknown> = {}
    if (patch.name !== undefined) direct.name = patch.name
    if (patch.brand !== undefined) direct.brand = patch.brand
    if (patch.category !== undefined) direct.category = patch.category
    if (patch.sku !== undefined) direct.sku = patch.sku || null
    if (patch.minimum !== undefined) direct.minimum = patch.minimum
    if (patch.unit !== undefined) direct.unit = patch.unit
    if (patch.purchasePrice !== undefined) direct.purchase_price_cents = Math.round(patch.purchasePrice * 100)
    if (patch.retailPrice !== undefined) direct.retail_price_cents = Math.round(patch.retailPrice * 100)
    if (patch.supplier !== undefined) direct.supplier = patch.supplier
    if (Object.keys(direct).length) {
      const { error: updateError } = await supabase.from('inventory_items').update(direct).eq('id', id)
      throwFor(updateError, 'Impossible de mettre à jour le produit.')
    }
    await refresh()
  }, [inventory, logActivity, profile?.id, refresh])

  const recordPayment = useCallback(async (appointment: Appointment, method: Transaction['method'], tip: number) => {
    const amount = Math.max(0, appointment.price - (appointment.deposit ?? 0))
    const { data, error: transactionError } = await supabase.from('transactions').insert({
      appointment_id: appointment.id,
      client_id: appointment.clientId || null,
      staff_id: appointment.staffId || null,
      amount_cents: Math.round(amount * 100),
      tip_cents: Math.round(tip * 100),
      method,
      status: 'paid',
    }).select('id').single()
    throwFor(transactionError, 'Impossible d’enregistrer le paiement.')
    if (!data) throw new Error('Le paiement créé est introuvable.')
    const { error: itemError } = await supabase.from('transaction_items').insert({
      transaction_id: data.id,
      service_id: appointment.serviceId || null,
      label: appointment.service,
      amount_cents: Math.round(amount * 100),
    })
    throwFor(itemError, 'Impossible de détailler le paiement.')
    await updateAppointment(appointment.id, {
      paymentStatus: 'paid',
      status: appointment.status === 'pending' ? 'confirmed' : appointment.status,
    })
    await logActivity('payment', 'Paiement encaissé', `${appointment.client} · ${(amount + tip).toFixed(2)} €`)
    await refresh()
  }, [logActivity, refresh, updateAppointment])

  const updateTeamMember = useCallback(async (id: string, patch: Partial<TeamMember>) => {
    const payload: Record<string, unknown> = {}
    if (patch.name !== undefined) payload.name = patch.name
    if (patch.role !== undefined) payload.role = patch.role
    if (patch.email !== undefined) payload.email = patch.email
    if (patch.phone !== undefined) payload.phone = patch.phone
    if (patch.color !== undefined) payload.color = patch.color
    if (patch.status !== undefined) payload.status = patch.status
    if (patch.specialties !== undefined) payload.specialties = patch.specialties
    if (patch.permissions !== undefined) payload.permissions = patch.permissions
    const { error: updateError } = await supabase.from('team_members').update(payload).eq('id', id)
    throwFor(updateError, 'Impossible de mettre à jour le membre.')
    await refresh()
  }, [refresh])

  const inviteTeamMember = useCallback(async (email: string, role: string) => {
    const { data, error: functionError } = await supabase.functions.invoke('invite-team-member', {
      body: { email, role },
    })
    if (functionError) throw new Error(functionError.message)
    if (data?.error) throw new Error(data.error)
    await refresh()
  }, [refresh])

  const updateUserRole = useCallback(async (id: string, role: UserAccount['role']) => {
    const { error: roleError } = await supabase.rpc('set_user_role', {
      p_user_id: id,
      p_role: role,
    })
    throwFor(roleError, 'Impossible de modifier le rôle du compte.')
    await refresh()
  }, [refresh])

  const updateSettings = useCallback(async (patch: Partial<SalonSettings>) => {
    const next = { ...settings, ...patch }
    const { error: updateError } = await supabase.from('salon_settings').upsert({
      id: true,
      salon_name: next.salonName,
      tagline: next.tagline,
      email: next.email || null,
      phone: next.phone || null,
      address: next.address || null,
      opening_hours: next.openingHours,
      booking_lead_hours: next.bookingLeadHours,
      booking_window_days: next.bookingWindowDays,
      cancellation_hours: next.cancellationHours,
      buffer_minutes: next.bufferMinutes,
      online_booking_enabled: next.onlineBookingEnabled,
      waitlist_enabled: next.waitlistEnabled,
      deposit_required: next.depositRequired,
      notify_email: next.notifyEmail,
      notify_sms: next.notifySms,
      confirmation_enabled: next.confirmationEnabled,
      reminder_enabled: next.reminderEnabled,
      sms_reminder_template: next.smsReminderTemplate,
    })
    throwFor(updateError, 'Impossible d’enregistrer les paramètres.')
    setSettings(next)
  }, [settings])

  const createAvailabilityBlock = useCallback(async (draft: AvailabilityBlockDraft) => {
    const { error: createError } = await supabase.rpc('admin_create_availability_block', {
      p_date: draft.date,
      p_start: draft.start || '00:00',
      p_end: draft.end || '23:59',
      p_all_day: draft.allDay,
      p_reason: draft.reason,
    })
    throwFor(createError, 'Impossible d’ajouter cette indisponibilité.')
    await refresh()
  }, [refresh])

  const deleteAvailabilityBlock = useCallback(async (id: string) => {
    const { error: deleteError } = await supabase
      .from('booking_availability_blocks')
      .delete()
      .eq('id', id)
    throwFor(deleteError, 'Impossible de supprimer cette indisponibilité.')
    await refresh()
  }, [refresh])

  const value = useMemo<DataContextValue>(() => ({
    appointments,
    clients,
    messages,
    team,
    services,
    inventory,
    transactions,
    activity,
    users,
    availabilityBlocks,
    settings,
    loading,
    error,
    refresh,
    createAppointment,
    updateAppointment,
    createClient,
    createService,
    markMessageRead,
    toggleMessageStar,
    addMessageReply,
    archiveMessage,
    toggleService,
    updateService,
    createInventoryItem,
    updateInventory,
    recordPayment,
    updateTeamMember,
    inviteTeamMember,
    updateUserRole,
    updateSettings,
    createAvailabilityBlock,
    deleteAvailabilityBlock,
  }), [
    appointments, clients, messages, team, services, inventory, transactions, activity,
    users, availabilityBlocks, settings, loading, error, refresh, createAppointment, updateAppointment, createClient,
    createService, markMessageRead, toggleMessageStar, addMessageReply, archiveMessage,
    toggleService, updateService, createInventoryItem, updateInventory, recordPayment,
    updateTeamMember, inviteTeamMember, updateUserRole, updateSettings,
    createAvailabilityBlock, deleteAvailabilityBlock,
  ])

  if (loading) {
    return <div className="admin-data-state" role="status">Chargement des données Supabase…</div>
  }

  if (error) {
    return <div className="admin-data-state admin-data-state--error" role="alert"><strong>Connexion aux données impossible</strong><span>{error}</span><button type="button" onClick={() => { setLoading(true); void refresh() }}>Réessayer</button></div>
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useAppData() {
  const value = useContext(DataContext)
  if (!value) throw new Error('useAppData must be used inside AppDataProvider')
  return value
}
