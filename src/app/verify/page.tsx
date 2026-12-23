export const revalidate = 0

import React, { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { isAdminEmail, isScannerAllowedEmail } from '@/lib/admin-auth'
import ScannerClient from '@/components/ScannerClient'

export default async function VerifyPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  let currentUserEmail: string | null = null
  let isAdmin = true

  // Server-side staff lock: allows ADMIN_EMAILS/ADMIN_NOTIFICATION_EMAIL + SCANNER_EMAILS volunteers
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
      hasUser = false
    }

    if (!hasUser) {
      redirect('/login?redirectTo=/verify')
    }

    if (!isScannerAllowedEmail(userEmail)) {
      redirect('/login?error=unauthorized')
    }

    currentUserEmail = userEmail
    isAdmin = isAdminEmail(userEmail)
  }

  return (
    <div className="min-h-screen bg-[#141210] text-white flex flex-col items-center justify-start py-4">
      <Suspense fallback={<div className="text-white text-center py-12">Loading gate scanner...</div>}>
        <ScannerClient currentUserEmail={currentUserEmail} isAdmin={isAdmin} />
      </Suspense>
    </div>
  )
}
