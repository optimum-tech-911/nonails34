import { supabase } from './supabase'

export type PublicService = {
  id: string
  name: string
  category: string
  description: string
  duration_minutes: number
  price_cents: number
  deposit_cents: number
  color: 'mauve' | 'sage' | 'sand' | 'rose'
}

export type PublicSettings = {
  salon_name: string
  email: string | null
  phone: string | null
  address: string | null
  opening_hours: Record<string, { enabled: boolean; start: string; end: string }>
  booking_lead_hours: number
  booking_window_days: number
  online_booking_enabled: boolean
  deposit_required: boolean
}

export type BookingContext = {
  settings: PublicSettings
  services: PublicService[]
}

export type BookingSlot = {
  slot_start: string
  label: string
}

export type BookingConfirmation = {
  id: string
  status: 'pending'
  starts_at: string
  service_name: string
  duration_minutes: number
  price_cents: number
}

export async function fetchBookingContext(): Promise<BookingContext> {
  const { data, error } = await supabase.rpc('get_public_booking_context')
  if (error) throw new Error(error.message)
  return data as BookingContext
}

export async function fetchBookingSlots(serviceId: string, date: string): Promise<BookingSlot[]> {
  const { data, error } = await supabase.rpc('get_available_booking_slots', {
    p_service_id: serviceId,
    p_date: date,
  })
  if (error) throw new Error(error.message)
  return (data ?? []) as BookingSlot[]
}

export async function createBooking(input: {
  serviceId: string
  startsAt: string
  name: string
  email: string
  phone: string
  notes: string
}): Promise<BookingConfirmation> {
  const { data, error } = await supabase.rpc('create_public_booking', {
    p_service_id: input.serviceId,
    p_starts_at: input.startsAt,
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone,
    p_notes: input.notes,
  })
  if (error) throw new Error(error.message)
  return data as BookingConfirmation
}

export async function createPublicMessage(input: {
  name: string
  email: string
  phone: string
  subject: string
  body: string
}) {
  const { data, error } = await supabase.rpc('create_public_message', {
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone,
    p_subject: input.subject,
    p_body: input.body,
  })
  if (error) throw new Error(error.message)
  return data as { conversation_id: string; ok: boolean }
}
