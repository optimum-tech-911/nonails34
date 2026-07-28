const managementToken = process.env.SUPABASE_ACCESS_TOKEN
const projectRef = process.env.SUPABASE_PROJECT_REF
const projectUrl = process.env.SUPABASE_PROJECT_URL
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY

if (!managementToken || !projectRef || !projectUrl || !publishableKey) {
  throw new Error('Missing Supabase booking verification environment variables.')
}

const suffix = Date.now()
const name = `Booking QA ${suffix}`
const email = `booking.qa.${suffix}@example.com`
const phone = '0601020304'
let bookingId = ''

async function managementQuery(query) {
  const response = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${managementToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  const payload = await response.json()
  if (!response.ok) throw new Error(`Management query failed: ${JSON.stringify(payload)}`)
  return payload
}

async function rpc(name, body = {}) {
  const response = await fetch(`${projectUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const payload = await response.json()
  if (!response.ok) throw new Error(`RPC ${name} failed: ${JSON.stringify(payload)}`)
  return payload
}

function localDateOffset(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

async function cleanup() {
  const quotedEmail = email.replaceAll("'", "''")
  const quotedName = name.replaceAll("'", "''")
  await managementQuery(`
    delete from public.activity_log where detail like '%${quotedName}%';
    delete from public.messages where conversation_id in (
      select id from public.conversations where client_id in (
        select id from public.clients where lower(email) = lower('${quotedEmail}')
      )
    );
    delete from public.conversations where client_id in (
      select id from public.clients where lower(email) = lower('${quotedEmail}')
    );
    delete from public.appointment_status_events where appointment_id in (
      select id from public.appointments where lower(contact_email) = lower('${quotedEmail}')
    );
    delete from public.appointments where lower(contact_email) = lower('${quotedEmail}');
    delete from public.clients where lower(email) = lower('${quotedEmail}');
  `)
}

try {
  const context = await rpc('get_public_booking_context')
  if (!context.settings?.online_booking_enabled) throw new Error('Online booking is not enabled.')
  if (!Array.isArray(context.services) || !context.services.length) throw new Error('Public service catalogue is empty.')
  const service = context.services[0]

  let date = ''
  let slots = []
  for (let offset = 1; offset <= 21; offset += 1) {
    const candidate = localDateOffset(offset)
    const available = await rpc('get_available_booking_slots', {
      p_service_id: service.id,
      p_date: candidate,
    })
    if (available.length) {
      date = candidate
      slots = available
      break
    }
  }
  if (!slots.length) throw new Error('No available slot found in the next 21 days.')

  const chosen = slots[0]
  const booking = await rpc('create_public_booking', {
    p_service_id: service.id,
    p_starts_at: chosen.slot_start,
    p_name: name,
    p_email: email,
    p_phone: phone,
    p_notes: 'Temporary public booking integration check',
  })
  bookingId = booking.id
  if (!bookingId || booking.status !== 'pending') throw new Error('Public booking did not return a pending appointment.')

  const slotsAfterBooking = await rpc('get_available_booking_slots', {
    p_service_id: service.id,
    p_date: date,
  })
  if (slotsAfterBooking.some((slot) => slot.slot_start === chosen.slot_start)) {
    throw new Error('Booked slot remained publicly available.')
  }

  const message = await rpc('create_public_message', {
    p_name: name,
    p_email: email,
    p_phone: phone,
    p_subject: 'Booking QA contact',
    p_body: 'Temporary contact message for the booking integration verification.',
  })
  if (!message.ok || !message.conversation_id) throw new Error('Public contact message was not created.')

  const persisted = await managementQuery(`
    select
      a.id,
      a.status,
      a.source,
      a.starts_at,
      c.email,
      s.name as service_name,
      exists (
        select 1
        from public.conversations conversation
        join public.messages message on message.conversation_id = conversation.id
        where conversation.client_id = c.id
          and message.direction = 'incoming'
      ) as contact_visible
    from public.appointments a
    join public.clients c on c.id = a.client_id
    join public.services s on s.id = a.service_id
    where a.id = '${bookingId}';
  `)
  if (persisted[0]?.status !== 'pending' || persisted[0]?.source !== 'online' || !persisted[0]?.contact_visible) {
    throw new Error('Booking/contact did not persist in the expected admin-facing records.')
  }

  console.log(JSON.stringify({
    ok: true,
    checks: [
      'public catalogue',
      'live availability',
      'public booking creation',
      'double-booking prevention',
      'admin calendar persistence',
      'public contact to admin inbox',
    ],
  }, null, 2))
} finally {
  await cleanup()
}
