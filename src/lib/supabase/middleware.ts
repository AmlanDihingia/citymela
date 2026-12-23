import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder.supabase.co')) {
    // If Supabase is not configured, allow request or handle gracefully
    return supabaseResponse
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: Do NOT run code between createServerClient and
  // supabase.auth.getUser(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  const adminEmails = (
    process.env.ADMIN_EMAILS ||
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    ''
  )
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

  const scannerEmails = (process.env.SCANNER_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

  const userEmail = (user?.email || '').toLowerCase()
  const isAdmin = adminEmails.length === 0 || (Boolean(userEmail) && adminEmails.includes(userEmail))
  const isScannerVolunteer =
    Boolean(userEmail) && !isAdmin && scannerEmails.includes(userEmail)
  const canScan =
    (adminEmails.length === 0 && scannerEmails.length === 0) || isAdmin || isScannerVolunteer

  // 1. Protect /dashboard route (Admin only — volunteers are sent to /verify)
  if (pathname.startsWith('/dashboard')) {
    if (!user) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.search = ''
      url.searchParams.set('redirectTo', `${pathname}${request.nextUrl.search}`)
      return NextResponse.redirect(url)
    }

    if (!isAdmin) {
      const url = request.nextUrl.clone()
      if (isScannerVolunteer) {
        url.pathname = '/verify'
        url.search = ''
      } else {
        url.pathname = '/login'
        url.search = ''
        url.searchParams.set('error', 'unauthorized')
      }
      return NextResponse.redirect(url)
    }
  }

  // 2. Protect /verify route (Admins + SCANNER_EMAILS volunteers)
  if (pathname.startsWith('/verify')) {
    if (!user) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.search = ''
      url.searchParams.set('redirectTo', `${pathname}${request.nextUrl.search}`)
      return NextResponse.redirect(url)
    }

    if (!canScan) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.search = ''
      url.searchParams.set('error', 'unauthorized')
      return NextResponse.redirect(url)
    }
  }

  // 3. If user is already authenticated and visits /login, redirect based on role
  if (pathname === '/login' && user) {
    const rawRedirect = request.nextUrl.searchParams.get('redirectTo')
    const defaultHome = isScannerVolunteer ? '/verify' : '/dashboard'
    let safeRedirect = defaultHome
    if (rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')) {
      safeRedirect = isScannerVolunteer && rawRedirect.startsWith('/dashboard')
        ? '/verify'
        : rawRedirect
    }
    return NextResponse.redirect(new URL(safeRedirect, request.url))
  }

  return supabaseResponse
}

