export type UserRole = 'client' | 'admin'
export type AppointmentStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled'
export type MessageStatus = 'unread' | 'read'

export interface Client {
  id: string
  name: string
  email: string
  phone: string
  joinedAt: string
  lastVisit: string
  visits: number
  favoriteService: string
  initials: string
  color: string
  tags: string[]
  notes: string
}

export interface Appointment {
  id: string
  clientId: string
  service: string
  date: string
  time: string
  duration: number
  status: AppointmentStatus
  notes: string
  amount: number
}

export interface InboxMessage {
  id: string
  sender: string
  email: string
  subject: string
  preview: string
  body: string
  receivedAt: string
  status: MessageStatus
  initials: string
  color: string
  relatedClientId?: string
}

export const serviceColors: Record<string, string> = {
  'Gel naturel': 'plum',
  'Nail art sur mesure': 'sage',
  'Dépose & soin': 'sand',
}
