import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  appointments as initialAppointments,
  clients as initialClients,
  inventory as initialInventory,
  messages as initialMessages,
  services as initialServices,
  team as initialTeam,
  transactions as initialTransactions,
  type Appointment,
  type AppointmentStatus,
  type Client,
  type InventoryItem,
  type Message,
  type PaymentStatus,
  type Service,
  type TeamMember,
  type Transaction,
} from '../data/mock'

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

type DataContextValue = {
  appointments: Appointment[]
  clients: Client[]
  messages: Message[]
  team: TeamMember[]
  services: Service[]
  inventory: InventoryItem[]
  transactions: Transaction[]
  createAppointment: (draft: AppointmentDraft) => Appointment
  updateAppointment: (id: string, patch: Partial<Appointment>) => void
  createClient: (draft: ClientDraft) => Client
  createService: (draft: ServiceDraft) => Service
  markMessageRead: (id: string) => void
  toggleMessageStar: (id: string) => void
  addMessageReply: (conversationId: string, body: string) => void
  toggleService: (id: string) => void
  updateService: (id: string, patch: Partial<Service>) => void
  updateInventory: (id: string, patch: Partial<InventoryItem>) => void
  resetDemo: () => void
}

const DataContext = createContext<DataContextValue | null>(null)
const STORAGE_KEY = 'latelier-admin-demo-v2'

type PersistedData = Pick<DataContextValue, 'appointments' | 'clients' | 'messages' | 'services' | 'inventory'>

const initialsFor = (name: string) => name
  .trim()
  .split(/\s+/)
  .slice(0, 2)
  .map((part) => part[0]?.toUpperCase() ?? '')
  .join('') || 'CL'

const loadPersisted = (): PersistedData | null => {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value ? JSON.parse(value) as PersistedData : null
  } catch {
    return null
  }
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const persisted = typeof window === 'undefined' ? null : loadPersisted()
  const [appointments, setAppointments] = useState<Appointment[]>(persisted?.appointments ?? initialAppointments)
  const [clients, setClients] = useState<Client[]>(persisted?.clients ?? initialClients)
  const [messages, setMessages] = useState<Message[]>(persisted?.messages ?? initialMessages)
  const [services, setServices] = useState<Service[]>(persisted?.services ?? initialServices)
  const [inventory, setInventory] = useState<InventoryItem[]>(persisted?.inventory ?? initialInventory)

  useEffect(() => {
    const payload: PersistedData = { appointments, clients, messages, services, inventory }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // The demo remains functional when storage is unavailable.
    }
  }, [appointments, clients, messages, services, inventory])

  const createAppointment = useCallback((draft: AppointmentDraft) => {
    const appointment: Appointment = {
      ...draft,
      id: `apt-${Date.now()}`,
      initials: initialsFor(draft.client),
      status: draft.status ?? 'pending',
      paymentStatus: draft.paymentStatus ?? (draft.deposit ? 'deposit' : 'unpaid'),
    }
    setAppointments((current) => [...current, appointment].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)))
    return appointment
  }, [])

  const updateAppointment = useCallback((id: string, patch: Partial<Appointment>) => {
    setAppointments((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item))
  }, [])

  const createClient = useCallback((draft: ClientDraft) => {
    const client: Client = {
      ...draft,
      id: `cl-${Date.now()}`,
      initials: initialsFor(draft.name),
      visits: 0,
      totalSpent: 0,
      lastVisit: 'Aucune visite',
      favoriteService: 'À découvrir',
      tags: draft.tags ?? ['Nouvelle cliente'],
      noShows: 0,
      consentMarketing: false,
      joinedAt: 'Aujourd’hui',
    }
    setClients((current) => [client, ...current])
    return client
  }, [])

  const createService = useCallback((draft: ServiceDraft) => {
    const categoryColors: Record<string, Service['color']> = {
      Gel: 'mauve',
      Création: 'rose',
      Soin: 'sage',
      'Semi-permanent': 'sand',
      Pédicure: 'sand',
    }
    const service: Service = {
      ...draft,
      id: `sv-${Date.now()}`,
      bookings: 0,
      color: draft.color ?? categoryColors[draft.category] ?? 'mauve',
    }
    setServices((current) => [service, ...current])
    return service
  }, [])

  const markMessageRead = useCallback((id: string) => {
    setMessages((current) => current.map((item) => item.id === id ? { ...item, unread: false } : item))
  }, [])

  const toggleMessageStar = useCallback((id: string) => {
    setMessages((current) => current.map((item) => item.id === id ? { ...item, starred: !item.starred } : item))
  }, [])

  const addMessageReply = useCallback((conversationId: string, body: string) => {
    setMessages((current) => current.map((item) => item.id === conversationId ? {
      ...item,
      preview: `Vous : ${body}`,
      body: `${item.body}\n\n— Réponse de L’Atelier —\n${body}`,
      time: 'À l’instant',
      unread: false,
    } : item))
  }, [])

  const toggleService = useCallback((id: string) => {
    setServices((current) => current.map((item) => item.id === id ? { ...item, active: !item.active } : item))
  }, [])

  const updateService = useCallback((id: string, patch: Partial<Service>) => {
    setServices((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item))
  }, [])

  const updateInventory = useCallback((id: string, patch: Partial<InventoryItem>) => {
    setInventory((current) => current.map((item) => {
      if (item.id !== id) return item
      const updated = { ...item, ...patch }
      const stock = patch.stock ?? updated.stock
      updated.status = stock <= 0 ? 'out' : stock <= updated.minimum ? 'low' : 'ok'
      return updated
    }))
  }, [])

  const resetDemo = useCallback(() => {
    setAppointments(initialAppointments)
    setClients(initialClients)
    setMessages(initialMessages)
    setServices(initialServices)
    setInventory(initialInventory)
    window.localStorage.removeItem(STORAGE_KEY)
  }, [])

  const value = useMemo<DataContextValue>(() => ({
    appointments,
    clients,
    messages,
    team: initialTeam,
    services,
    inventory,
    transactions: initialTransactions,
    createAppointment,
    updateAppointment,
    createClient,
    createService,
    markMessageRead,
    toggleMessageStar,
    addMessageReply,
    toggleService,
    updateService,
    updateInventory,
    resetDemo,
  }), [appointments, clients, messages, services, inventory, createAppointment, updateAppointment, createClient, createService, markMessageRead, toggleMessageStar, addMessageReply, toggleService, updateService, updateInventory, resetDemo])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useAppData() {
  const value = useContext(DataContext)
  if (!value) throw new Error('useAppData must be used inside AppDataProvider')
  return value
}
