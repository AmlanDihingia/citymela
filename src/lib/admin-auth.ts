import { createClient as createServerSupabase } from '@/lib/supabase/server'

export type AdminAuthResult =
  | { authorized: true; email: string | null }
  | { authorized: false; status: number; error: string }

export async function requireAdminUser(): Promise<AdminAuthResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder.supabase.co')) {
    return { authorized: true, email: null }
  }

  try {
    const serverSupabase = await createServerSupabase()
    const {
      data: { user },
    } = await serverSupabase.auth.getUser()

    if (!user) {
      return { authorized: false, status: 401, error: 'Authentication required' }
    }

    const adminEmails = (
      process.env.ADMIN_EMAILS ||
      process.env.ADMIN_NOTIFICATION_EMAIL ||
      ''
    )
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)

    if (adminEmails.length > 0 && user.email) {
      if (!adminEmails.includes(user.email.toLowerCase())) {
        return { authorized: false, status: 403, error: 'Admin access required' }
      }
    }

    return { authorized: true, email: user.email || null }
  } catch {
    return { authorized: false, status: 401, error: 'Unable to verify admin session' }
  }
}
