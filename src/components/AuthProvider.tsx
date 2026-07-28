import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AuthRole } from '../lib/supabaseAuth'

export type AuthProfile = {
  id: string
  fullName: string
  email: string
  phone: string
  address: string
  role: AuthRole
}

type AuthContextValue = {
  session: Session | null
  profile: AuthProfile | null
  loading: boolean
  configured: boolean
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function loadProfile(session: Session | null): Promise<AuthProfile | null> {
  if (!session) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, phone, address, role')
    .eq('id', session.user.id)
    .single()

  if (error) throw error
  return {
    id: data.id,
    fullName: data.full_name || session.user.email?.split('@')[0] || 'Compte',
    email: data.email || session.user.email || '',
    phone: data.phone || '',
    address: data.address || '',
    role: data.role as AuthRole,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    setSession(data.session)
    setProfile(await loadProfile(data.session))
  }, [])

  useEffect(() => {
    let active = true

    const initialize = async () => {
      try {
        if (!isSupabaseConfigured) return
        const { data } = await supabase.auth.getSession()
        if (!active) return
        setSession(data.session)
        setProfile(await loadProfile(data.session))
      } catch {
        if (active) {
          setSession(null)
          setProfile(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void initialize()
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (!nextSession) {
        setProfile(null)
        setLoading(false)
        return
      }
      window.setTimeout(() => {
        void loadProfile(nextSession)
          .then((nextProfile) => {
            if (active) setProfile(nextProfile)
          })
          .finally(() => {
            if (active) setLoading(false)
          })
      }, 0)
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    session,
    profile,
    loading,
    configured: isSupabaseConfigured,
    refreshProfile,
  }), [session, profile, loading, refreshProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
