import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authorization = request.headers.get('Authorization')
    if (!authorization) throw new Error('Session administrateur manquante.')

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const publishableKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const callerClient = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false },
    })
    const { data: callerData, error: callerError } = await callerClient.auth.getUser()
    if (callerError || !callerData.user) throw new Error('Session administrateur invalide.')

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', callerData.user.id)
      .single()
    if (callerProfile?.role !== 'admin') throw new Error('Droits administrateur requis.')

    const body = await request.json()
    const email = String(body.email ?? '').trim().toLowerCase()
    const jobRole = String(body.role ?? 'Prothésiste ongulaire').trim()
    if (!email || !email.includes('@')) throw new Error('Adresse e-mail invalide.')

    const fullName = email.split('@')[0].split(/[._-]/).filter(Boolean)
      .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')

    const { data: existingProfile } = await adminClient
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle()

    let userId = existingProfile?.id as string | undefined
    if (!userId) {
      const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
        data: { full_name: fullName },
      })
      if (inviteError) throw inviteError
      userId = invited.user.id
    }

    const { error: profileError } = await adminClient
      .from('profiles')
      .update({ full_name: fullName, email })
      .eq('id', userId)
    if (profileError) throw profileError

    const { error: teamError } = await adminClient.from('team_members').upsert({
      profile_id: userId,
      name: fullName,
      email,
      role: jobRole,
      status: 'invited',
      permissions: ['Planning', 'Clientes', 'Messages'],
      specialties: [],
    }, { onConflict: 'profile_id' })
    if (teamError) throw teamError

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Invitation impossible.' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
