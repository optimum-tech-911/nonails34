import { isSupabaseConfigured, supabase } from './supabase'

export type AuthRole = 'admin' | 'client'

export const isSupabaseAuthConfigured = isSupabaseConfigured

async function roleForUser(userId: string): Promise<AuthRole> {
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single()

  if (error) throw new Error('Impossible de vérifier les droits du compte.')
  return data.role as AuthRole
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.message)
  if (!data.user || !data.session) throw new Error('La session Supabase est incomplète.')

  const actualRole = await roleForUser(data.user.id)
  if (actualRole !== 'admin' && actualRole !== 'client') {
    await supabase.auth.signOut()
    throw new Error('Ce compte ne possède pas encore un rôle valide.')
  }

  return { session: data.session, user: data.user, role: actualRole }
}

export async function signUpClient(
  email: string,
  password: string,
  fullName: string,
  phone?: string,
  address?: string,
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone: phone?.trim() || null,
        address: address?.trim() || null,
      },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  })
  if (error) throw new Error(error.message)
  return data
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw new Error(error.message)
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new Error(error.message)
}
