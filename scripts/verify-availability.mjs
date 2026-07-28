import { randomBytes } from 'node:crypto'

const managementToken = process.env.SUPABASE_ACCESS_TOKEN
const projectRef = process.env.SUPABASE_PROJECT_REF
const projectUrl = process.env.SUPABASE_PROJECT_URL
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY

if (!managementToken || !projectRef || !projectUrl || !publishableKey) {
  throw new Error('Missing Supabase availability verification environment variables.')
}

const suffix = Date.now()
const email = `availability.qa.${suffix}@example.com`
const password = `Qa-${randomBytes(18).toString('base64url')}!`
let userId = ''
let blockId = ''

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

async function request(path, { body = {}, token = '', expectOk = true } = {}) {
  const response = await fetch(`${projectUrl}/${path}`, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const text = await response.text()
  const payload = text ? JSON.parse(text) : null
  if (expectOk && !response.ok) {
    throw new Error(`${path} failed: ${response.status} ${text}`)
  }
  return { response, payload }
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
  const escapedEmail = email.replaceAll("'", "''")
  await managementQuery(`
    delete from public.booking_availability_blocks
      where id = nullif('${blockId}', '')::uuid
         or created_by = nullif('${userId}', '')::uuid;
    delete from public.activity_log
      where actor_id = nullif('${userId}', '')::uuid;
    delete from auth.users where email = '${escapedEmail}';
  `)
}

try {
  const signup = await request('auth/v1/signup', {
    body: { email, password, data: { full_name: 'Availability QA' } },
  })
  userId = signup.payload.user?.id || ''
  if (!userId) throw new Error('QA admin signup failed.')

  await managementQuery(`
    update auth.users
      set email_confirmed_at = coalesce(email_confirmed_at, now())
      where id = '${userId}';
    update public.profiles set role = 'admin' where id = '${userId}';
    delete from public.clients where profile_id = '${userId}';
  `)

  const signin = await request('auth/v1/token?grant_type=password', {
    body: { email, password },
  })
  const adminToken = signin.payload.access_token
  if (!adminToken) throw new Error('QA admin sign-in failed.')

  const contextResult = await request('rest/v1/rpc/get_public_booking_context')
  const services = contextResult.payload.services
  if (!services?.length) throw new Error('No public service is available for the test.')

  let chosenDate = ''
  let slotsBefore = []
  for (let offset = 1; offset <= 21; offset += 1) {
    const date = localDateOffset(offset)
    const result = await request('rest/v1/rpc/get_available_booking_slots', {
      body: { p_service_id: services[0].id, p_date: date },
    })
    if (result.payload.length) {
      chosenDate = date
      slotsBefore = result.payload
      break
    }
  }
  if (!slotsBefore.length) throw new Error('No available date found for availability testing.')

  const anonymousCreate = await request('rest/v1/rpc/admin_create_availability_block', {
    body: {
      p_date: chosenDate,
      p_start: '00:00',
      p_end: '23:59',
      p_all_day: true,
      p_reason: 'Anonymous attempt',
    },
    expectOk: false,
  })
  if (anonymousCreate.response.ok) {
    throw new Error('Anonymous caller was allowed to create an availability block.')
  }

  const created = await request('rest/v1/rpc/admin_create_availability_block', {
    token: adminToken,
    body: {
      p_date: chosenDate,
      p_start: '00:00',
      p_end: '23:59',
      p_all_day: true,
      p_reason: 'Temporary availability QA',
    },
  })
  blockId = created.payload.id
  if (!blockId) throw new Error('Admin availability block was not created.')

  const slotsAfter = await request('rest/v1/rpc/get_available_booking_slots', {
    body: { p_service_id: services[0].id, p_date: chosenDate },
  })
  if (slotsAfter.payload.length !== 0) {
    throw new Error('A full-day admin block did not remove all public slots.')
  }

  const adminListResponse = await fetch(
    `${projectUrl}/rest/v1/booking_availability_blocks?id=eq.${blockId}&select=id,reason`,
    {
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${adminToken}`,
      },
    },
  )
  const adminRows = await adminListResponse.json()
  if (!adminListResponse.ok || adminRows[0]?.reason !== 'Temporary availability QA') {
    throw new Error('Admin could not read the persisted availability block.')
  }

  const anonymousListResponse = await fetch(
    `${projectUrl}/rest/v1/booking_availability_blocks?id=eq.${blockId}&select=id`,
    { headers: { apikey: publishableKey } },
  )
  const anonymousRows = await anonymousListResponse.json()
  if (!anonymousListResponse.ok || anonymousRows.length !== 0) {
    throw new Error('Availability block details leaked to anonymous callers.')
  }

  const deleteResponse = await fetch(
    `${projectUrl}/rest/v1/booking_availability_blocks?id=eq.${blockId}`,
    {
      method: 'DELETE',
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${adminToken}`,
      },
    },
  )
  if (!deleteResponse.ok) throw new Error('Admin could not delete an availability block.')
  blockId = ''

  const slotsRestored = await request('rest/v1/rpc/get_available_booking_slots', {
    body: { p_service_id: services[0].id, p_date: chosenDate },
  })
  if (!slotsRestored.payload.length) {
    throw new Error('Public slots were not restored after removing the block.')
  }

  console.log(JSON.stringify({
    ok: true,
    checks: [
      'admin-only availability creation',
      'availability persistence',
      'public slot removal',
      'anonymous block privacy',
      'admin block deletion',
      'public slot restoration',
    ],
  }, null, 2))
} finally {
  await cleanup()
}
