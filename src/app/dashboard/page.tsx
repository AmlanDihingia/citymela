export const revalidate = 0 // Disable caching so submissions are always live

import React from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { isAdminEmail, isVolunteerOnlyEmail } from '@/lib/admin-auth'
import { getLocalApplications } from '@/lib/storage'
import { ApplicationPayload } from '@/lib/supabase'
import DashboardClient from '@/components/DashboardClient'
import { getAllScanLogs } from '@/lib/scan-storage'
import { getIstDateString } from '@/lib/scan-rules'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ festival?: string }>
}) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  let currentUserEmail: string | null = null

  // 1. Verify authenticated admin user (volunteers are redirected to /verify)
  if (supabaseUrl && !supabaseUrl.includes('placeholder.supabase.co')) {
    let userEmail: string | null = null
    let hasUser = false

    try {
      const serverSupabase = await createServerSupabase()
      const {
        data: { user },
      } = await serverSupabase.auth.getUser()
      if (user) {
        hasUser = true
        userEmail = user.email || null
      }
    } catch {
      // Allow fallback if auth cannot connect in local-only dev
      hasUser = true
    }

    if (!hasUser) {
      redirect('/login')
    }
    if (userEmail && !isAdminEmail(userEmail)) {
      if (isVolunteerOnlyEmail(userEmail)) {
        redirect('/verify')
      }
      redirect('/login?error=unauthorized')
    }
    currentUserEmail = userEmail
  }

  // 2. Fetch local applications
  const localApps = await getLocalApplications()

  // 3. Fetch Supabase applications if configured
  let supabaseApps: ApplicationPayload[] = []

  if (supabaseUrl && !supabaseUrl.includes('placeholder.supabase.co')) {
    try {
      const supabase = createClient()
      const pageSize = 1000
      let from = 0

      while (true) {
        const { data, error } = await supabase
          .from('applications')
          .select('*')
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, from + pageSize - 1)

        if (error || !Array.isArray(data) || data.length === 0) break

        supabaseApps.push(...data)
        if (data.length < pageSize) break
        from += pageSize
      }
    } catch {
      // Supabase is offline or paused; fallback to local apps
    }
  }

  // Merge and deduplicate by phone + brand + minute
  const map = new Map<string, ApplicationPayload>()
  for (const app of [...localApps, ...supabaseApps]) {
    const key = `${app.whatsapp_number}_${app.brand_name}_${app.created_at?.slice(0, 16)}`
    if (!map.has(key)) {
      map.set(key, app)
    }
  }

  const applications = Array.from(map.values()).sort(
    (a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime()
  )

  const { logs: initialScanLogs, missingTable: scanLogsMissingTable } = await getAllScanLogs({
    limit: 3000,
  })
  const todayIst = getIstDateString()

  const resolvedParams = await searchParams
  const rawFest = resolvedParams?.festival
  const initialFestival =
    rawFest === 'bwc' || rawFest === 'lgf' || rawFest === 'other' ? rawFest : 'all'

  return (
    <DashboardClient
      applications={applications}
      currentUserEmail={currentUserEmail}
      initialFestival={initialFestival}
      initialScanLogs={initialScanLogs}
      initialTodayIst={todayIst}
      scanLogsMissingTable={scanLogsMissingTable}
    />
  )
}
