export type AppointmentStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled' | 'no-show'
export type PaymentStatus = 'paid' | 'deposit' | 'unpaid' | 'refunded'

export type Appointment = {
  id: string
  date: string
  time: string
  duration: number
  client: string
  clientId?: string
  initials: string
  service: string
  serviceId?: string
  staff: string
  staffId?: string
  price: number
  deposit?: number
  status: AppointmentStatus
  paymentStatus: PaymentStatus
  phone: string
  email?: string
  notes?: string
  source?: 'online' | 'phone' | 'walk-in' | 'internal'
}

export type Client = {
  id: string
  name: string
  initials: string
  phone: string
  email: string
  visits: number
  totalSpent: number
  lastVisit: string
  favoriteService: string
  nextAppointment?: string
  tags: string[]
  notes?: string
  birthday?: string
  noShows: number
  consentMarketing: boolean
  joinedAt: string
}

export type Message = {
  id: string
  sender: string
  initials: string
  subject: string
  preview: string
  body: string
  time: string
  unread: boolean
  starred?: boolean
  channel: 'email' | 'sms' | 'internal'
  clientId?: string
  direction?: 'incoming' | 'outgoing'
}

export type TeamMember = {
  id: string
  name: string
  initials: string
  role: string
  todayBookings: number
  weekRevenue: number
  occupancy: number
  specialties: string[]
  status: 'active' | 'away' | 'invited'
  email: string
  phone: string
  color: 'mauve' | 'sage' | 'sand'
  permissions: string[]
}

export type UserAccount = {
  id: string
  name: string
  initials: string
  email: string
  phone: string
  address: string
  role: 'admin' | 'client'
  createdAt: string
}

export type AvailabilityBlock = {
  id: string
  startsAt: string
  endsAt: string
  reason: string
  createdAt: string
}

export type Service = {
  id: string
  name: string
  category: string
  duration: number
  price: number
  active: boolean
  bookings: number
  description: string
  deposit: number
  color: 'mauve' | 'sage' | 'sand' | 'rose'
}

export type InventoryItem = {
  id: string
  name: string
  brand: string
  category: string
  sku: string
  stock: number
  minimum: number
  unit: string
  purchasePrice: number
  retailPrice?: number
  supplier: string
  lastOrdered: string
  status: 'ok' | 'low' | 'out'
}

export type Transaction = {
  id: string
  client: string
  initials: string
  amount: number
  method: 'Carte' | 'Espèces' | 'Virement' | 'Lien de paiement'
  status: 'paid' | 'pending' | 'refunded'
  date: string
  time: string
  services: string[]
  staff: string
  tip?: number
}

export type ActivityItem = {
  id: string
  type: 'booking' | 'message' | 'payment' | 'stock' | 'client'
  title: string
  detail: string
  time: string
}

export type SalonSettings = {
  salonName: string
  tagline: string
  email: string
  phone: string
  address: string
  openingHours: Record<string, { enabled: boolean; start: string; end: string }>
  bookingLeadHours: number
  bookingWindowDays: number
  cancellationHours: number
  bufferMinutes: number
  onlineBookingEnabled: boolean
  waitlistEnabled: boolean
  depositRequired: boolean
  notifyEmail: boolean
  notifySms: boolean
  confirmationEnabled: boolean
  reminderEnabled: boolean
  smsReminderTemplate: string
}

export const dateOffsetISO = (days: number) => {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('en-CA')
}
