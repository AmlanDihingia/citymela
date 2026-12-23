import { createClient as createServerSupabase } from '@/lib/supabase/server'

export type AdminAuthResult =
  | { authorized: true; email: string | null; role: 'admin' | 'volunteer' }
  | { authorized: false; status: number; error: string }

function parseEmailList(raw: string | undefined): string[] {
  return (raw || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function getAdminEmails(): string[] {
  return parseEmailList(process.env.ADMIN_EMAILS || process.env.ADMIN_NOTIFICATION_EMAIL)
}

export function getScannerEmails(): string[] {
  return parseEmailList(process.env.SCANNER_EMAILS)
}

export function isAdminEmail(email: string | null | undefined): boolean {
  const adminEmails = getAdminEmails()
  if (adminEmails.length === 0) return true
  if (!email) return false
  return adminEmails.includes(email.toLowerCase())
}

export function isVolunteerOnlyEmail(email: string | null | undefined): boolean {
  if (!email) return false
  const lower = email.toLowerCase()
  const adminEmails = getAdminEmails()
  const scannerEmails = getScannerEmails()
  const isAdmin = adminEmails.length > 0 && adminEmails.includes(lower)
  return !isAdmin && scannerEmails.includes(lower)
}

export function isScannerAllowedEmail(email: string | null | undefined): boolean {
  const adminEmails = getAdminEmails()
  const scannerEmails = getScannerEmails()
  if (adminEmails.length === 0 && scannerEmails.length === 0) return true
  if (!email) return false
  const lower = email.toLowerCase()
  return adminEmails.includes(lower) || scannerEmails.includes(lower)
}

function isSupabaseConfigured(): boolean {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return Boolean(supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('placeholder.supabase.co'))
}

export async function requireAdminUser(): Promise<AdminAuthResult> {
  if (!isSupabaseConfigured()) {
    return { authorized: true, email: null, role: 'admin' }
  }

  try {
    const serverSupabase = await createServerSupabase()
    const {
      data: { user },
    } = await serverSupabase.auth.getUser()

    if (!user) {
      return { authorized: false, status: 401, error: 'Authentication required' }
    }

    if (!isAdminEmail(user.email)) {
      return { authorized: false, status: 403, error: 'Admin access required' }
    }

    return { authorized: true, email: user.email || null, role: 'admin' }
  } catch {
    return { authorized: false, status: 401, error: 'Unable to verify admin session' }
  }
}

export async function requireScannerUser(): Promise<AdminAuthResult> {
  if (!isSupabaseConfigured()) {
    return { authorized: true, email: null, role: 'admin' }
  }

  try {
    const serverSupabase = await createServerSupabase()
    const {
      data: { user },
    } = await serverSupabase.auth.getUser()

    if (!user) {
      return { authorized: false, status: 401, error: 'Staff sign-in required' }
    }

    const adminEmails = getAdminEmails()
    const scannerEmails = getScannerEmails()
    const lower = (user.email || '').toLowerCase()

    if (adminEmails.length === 0 && scannerEmails.length === 0) {
      return { authorized: true, email: user.email || null, role: 'admin' }
    }

    if (adminEmails.includes(lower)) {
      return { authorized: true, email: user.email || null, role: 'admin' }
    }

    if (scannerEmails.includes(lower)) {
      return { authorized: true, email: user.email || null, role: 'volunteer' }
    }

    return {
      authorized: false,
      status: 403,
      error: 'Scanner access required. Ask admin to add your email to SCANNER_EMAILS.',
    }
  } catch {
    return { authorized: false, status: 401, error: 'Unable to verify staff session' }
  }
}
