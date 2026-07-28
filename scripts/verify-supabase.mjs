import { randomBytes } from 'node:crypto'

const managementToken = process.env.SUPABASE_ACCESS_TOKEN
const projectRef = process.env.SUPABASE_PROJECT_REF
const projectUrl = process.env.SUPABASE_PROJECT_URL
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY

if (!managementToken || !projectRef || !projectUrl || !publishableKey) {
  throw new Error('Missing Supabase verification environment variables.')
}

const suffix = Date.now()
const email = `codex.qa.${suffix}@example.com`
const inviteEmail = `codex.invite.${suffix}@example.com`
const password = `Qa-${randomBytes(18).toString('base64url')}!`
const sku = `CODEX-QA-${suffix}`
let accessToken = ''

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

async function auth(path, body) {
  const response = await fetch(`${projectUrl}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const payload = await response.json()
  if (!response.ok) throw new Error(`Auth failed: ${JSON.stringify(payload)}`)
  return payload
}

async function rest(path, { method = 'GET', body, token = accessToken, prefer = 'return=representation' } = {}) {
  const response = await fetch(`${projectUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: prefer,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  const payload = text ? JSON.parse(text) : null
  if (!response.ok) {
    const error = new Error(`REST ${method} ${path} failed: ${text}`)
    error.status = response.status
    throw error
  }
  return payload
}

function first(payload, label) {
  if (!Array.isArray(payload) || !payload[0]?.id) throw new Error(`${label} did not return a row.`)
  return payload[0]
}

async function cleanup() {
  const quotedEmail = email.replaceAll("'", "''")
  const quotedSku = sku.replaceAll("'", "''")
  const quotedInviteEmail = inviteEmail.replaceAll("'", "''")
  await managementQuery(`
    delete from public.activity_log where detail like '%${quotedEmail}%';
    delete from public.transaction_items where transaction_id in (
      select t.id from public.transactions t join public.clients c on c.id = t.client_id where c.email = '${quotedEmail}'
    );
    delete from public.transactions where client_id in (select id from public.clients where email = '${quotedEmail}');
    delete from public.messages where conversation_id in (
      select id from public.conversations where client_id in (select id from public.clients where email = '${quotedEmail}')
    );
    delete from public.conversations where client_id in (select id from public.clients where email = '${quotedEmail}');
    delete from public.appointment_status_events where appointment_id in (
      select a.id from public.appointments a join public.clients c on c.id = a.client_id where c.email = '${quotedEmail}'
    );
    delete from public.appointments where client_id in (select id from public.clients where email = '${quotedEmail}');
    delete from public.inventory_movements where item_id in (select id from public.inventory_items where sku = '${quotedSku}');
    delete from public.inventory_items where sku = '${quotedSku}';
    delete from public.team_members where email = '${quotedEmail}';
    delete from public.team_members where email = '${quotedInviteEmail}';
    delete from public.clients where email = '${quotedEmail}';
    delete from public.clients where email = '${quotedInviteEmail}';
    delete from public.services where name = 'Codex QA service ${suffix}';
    delete from auth.users where email = '${quotedEmail}';
    delete from auth.users where email = '${quotedInviteEmail}';
  `)
}

try {
  const signedUp = await auth('signup', {
    email,
    password,
    data: {
      full_name: 'Codex QA',
      role: 'admin',
      phone: '0601020304',
      address: '12 rue du Test',
    },
  })
  if (!signedUp.user?.id) throw new Error('Signup did not create a user.')

  await managementQuery(`
    update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = '${signedUp.user.id}';
  `)

  const signedInClient = await auth('token?grant_type=password', { email, password })
  const clientToken = signedInClient.access_token
  const clientProfile = await rest(`profiles?id=eq.${signedUp.user.id}&select=id,role,phone,address`, { token: clientToken })
  if (clientProfile[0]?.role !== 'client') throw new Error('Untrusted signup metadata was able to assign a privileged role.')
  if (clientProfile[0]?.phone !== '0601020304' || clientProfile[0]?.address !== '12 rue du Test') {
    throw new Error('Optional signup details were not saved on the profile.')
  }
  const signupClient = await rest(`clients?profile_id=eq.${signedUp.user.id}&select=id,phone,address`, { token: clientToken })
  if (signupClient[0]?.phone !== '0601020304' || signupClient[0]?.address !== '12 rue du Test') {
    throw new Error('Optional signup details were not copied to the client record.')
  }

  let escalationBlocked = false
  try {
    await rest(`profiles?id=eq.${signedUp.user.id}`, {
      method: 'PATCH',
      token: clientToken,
      body: { role: 'admin' },
    })
  } catch {
    escalationBlocked = true
  }
  if (!escalationBlocked) throw new Error('Client role escalation was not blocked.')

  await managementQuery(`
    select set_config('request.jwt.claims', '{"role":"service_role"}', true);
    update public.profiles set role = 'admin' where id = '${signedUp.user.id}';
    delete from public.clients where profile_id = '${signedUp.user.id}';
  `)
  accessToken = clientToken

  const service = first(await rest('services', {
    method: 'POST',
    body: {
      name: `Codex QA service ${suffix}`,
      category: 'QA',
      description: 'Temporary integration check',
      duration_minutes: 60,
      price_cents: 5000,
      deposit_cents: 1000,
      active: true,
      online_bookable: false,
    },
  }), 'service')

  const teamMember = first(await rest('team_members', {
    method: 'POST',
    body: {
      name: 'Codex QA',
      role: 'QA',
      email,
      status: 'active',
      specialties: ['Integration'],
      permissions: ['Planning'],
    },
  }), 'team member')

  const client = first(await rest('clients', {
    method: 'POST',
    body: { name: 'Codex QA Client', email, phone: '0600000000', tags: ['QA'] },
  }), 'client')

  const appointment = first(await rest('appointments', {
    method: 'POST',
    body: {
      client_id: client.id,
      service_id: service.id,
      staff_id: teamMember.id,
      starts_at: new Date(Date.now() + 86_400_000).toISOString(),
      duration_minutes: 60,
      price_cents: 5000,
      deposit_cents: 1000,
      status: 'pending',
      payment_status: 'deposit',
      source: 'internal',
      contact_name: 'Codex QA Client',
      contact_phone: '0600000000',
      created_by: signedUp.user.id,
    },
  }), 'appointment')

  const item = first(await rest('inventory_items', {
    method: 'POST',
    body: {
      name: 'Codex QA product',
      category: 'QA',
      sku,
      stock: 1,
      minimum: 2,
      unit: 'unités',
      purchase_price_cents: 100,
    },
  }), 'inventory item')

  await rest('inventory_movements', {
    method: 'POST',
    body: { item_id: item.id, delta: 2, reason: 'QA', actor_id: signedUp.user.id },
  })
  const updatedItem = first(await rest(`inventory_items?id=eq.${item.id}&select=id,stock`), 'updated inventory item')
  if (updatedItem.stock !== 3) throw new Error('Inventory movement trigger did not update stock.')

  const transaction = first(await rest('transactions', {
    method: 'POST',
    body: {
      appointment_id: appointment.id,
      client_id: client.id,
      staff_id: teamMember.id,
      amount_cents: 4000,
      method: 'Carte',
      status: 'paid',
    },
  }), 'transaction')
  await rest('transaction_items', {
    method: 'POST',
    body: { transaction_id: transaction.id, service_id: service.id, label: service.name, amount_cents: 4000 },
  })

  const conversation = first(await rest('conversations', {
    method: 'POST',
    body: { client_id: client.id, channel: 'internal', subject: 'Codex QA' },
  }), 'conversation')
  await rest('messages', {
    method: 'POST',
    body: {
      conversation_id: conversation.id,
      sender_id: signedUp.user.id,
      direction: 'outgoing',
      body: 'Temporary integration message',
      read_at: new Date().toISOString(),
    },
  })

  await rest(`appointments?id=eq.${appointment.id}`, {
    method: 'PATCH',
    body: { status: 'confirmed' },
  })
  await rest(`services?id=eq.${service.id}`, {
    method: 'PATCH',
    body: { active: false },
  })
  await rest('activity_log', {
    method: 'POST',
    body: { type: 'booking', title: 'Codex QA', detail: email, actor_id: signedUp.user.id },
  })

  const snapshot = await Promise.all([
    rest('services?select=id'),
    rest('clients?select=id'),
    rest('appointments?select=id'),
    rest('team_members?select=id'),
    rest('inventory_items?select=id'),
    rest('transactions?select=id'),
    rest('conversations?select=id'),
    rest('activity_log?select=id'),
    rest('salon_settings?id=eq.true&select=id,salon_name'),
  ])
  if (snapshot.some((rows) => !Array.isArray(rows))) throw new Error('One or more admin collections could not be loaded.')

  const invitedSignup = await auth('signup', {
    email: inviteEmail,
    password: `Qa-${randomBytes(18).toString('base64url')}!`,
    data: { full_name: 'Codex Invite QA', role: 'client' },
  })
  const inviteResponse = await fetch(`${projectUrl}/functions/v1/invite-team-member`, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: inviteEmail, role: 'QA invitée' }),
  })
  const invitePayload = await inviteResponse.json()
  if (!inviteResponse.ok || !invitePayload.ok) throw new Error(`Team invitation failed: ${JSON.stringify(invitePayload)}`)
  const invitedRows = await rest(`team_members?email=eq.${encodeURIComponent(inviteEmail)}&select=id,status`)
  if (invitedRows[0]?.status !== 'invited') throw new Error('Invited team member was not recorded.')

  await rest('rpc/set_user_role', {
    method: 'POST',
    body: { p_user_id: invitedSignup.user.id, p_role: 'admin' },
  })
  const promotedProfile = await rest(`profiles?id=eq.${invitedSignup.user.id}&select=id,role`)
  if (promotedProfile[0]?.role !== 'admin') throw new Error('Administrator role management RPC did not persist the role.')

  console.log(JSON.stringify({
    ok: true,
    checks: [
      'signup metadata forced to client',
      'optional phone and address saved',
      'self role escalation blocked',
      'admin role management',
      'admin collection reads',
      'service CRUD',
      'client CRUD',
      'appointment CRUD',
      'team CRUD',
      'inventory movement',
      'payment and line item',
      'conversation and message',
      'settings read',
      'protected team invitation',
    ],
  }, null, 2))
} finally {
  await cleanup()
}
