import { NextResponse } from 'next/server'
import { createClient, ApplicationPayload } from '@/lib/supabase'
import { getLocalApplications } from '@/lib/storage'
import { requireScannerUser } from '@/lib/admin-auth'
import {
  evaluateScanStatus,
  getIstDateString,
  isValidScanEventKey,
  parsePassEntitlements,
} from '@/lib/scan-rules'
import { getScanLogsForTicket, insertScanLog } from '@/lib/scan-storage'

function extractPassId(raw: string): string {
  const cleaned = (raw || '').trim()
  if (!cleaned) return ''

  // Full URL (e.g. from QR scan: https://citymela.space/verify?id=BWC-PASS-9HBG or /pass/BWC-PASS-9HBG)
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    try {
      const url = new URL(cleaned)
      const idParam = url.searchParams.get('id')
      if (idParam) return idParam.trim()
      const match = url.pathname.match(/\/pass\/([^/?#]+)/i)
      if (match && match[1]) return decodeURIComponent(match[1]).trim()
    } catch {
      // ignore URL parse failure
    }
  }

  // URL query string format: ?id=... or id=...
  if (cleaned.includes('id=')) {
    const match = cleaned.match(/[?&]?id=([^&#]+)/i)
    if (match && match[1]) return decodeURIComponent(match[1]).trim()
  }

  return cleaned
}

async function findTicket(id: string): Promise<{
  ticket: ApplicationPayload | null
  source: 'local' | 'supabase' | null
}> {
  const cleanPhone = id.replace(/\D/g, '')

  // 1. Check local storage
  const localApps = await getLocalApplications()
  const foundLocal = localApps.find(
    (a) =>
      (a.ticket_id && a.ticket_id.trim().toLowerCase() === id.toLowerCase()) ||
      (a.id && String(a.id).trim().toLowerCase() === id.toLowerCase()) ||
      (cleanPhone.length >= 10 &&
        a.whatsapp_number &&
        a.whatsapp_number.includes(cleanPhone.slice(-10)))
  )

  if (foundLocal) {
    return { ticket: foundLocal, source: 'local' }
  }

  // 2. Check Supabase
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (supabaseUrl && !supabaseUrl.includes('placeholder.supabase.co')) {
    try {
      const supabase = createClient()
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
      let foundTicket: ApplicationPayload | null = null

      // 2A. Direct match by ticket_id (case-insensitive)
      try {
        const { data, error } = await supabase
          .from('applications')
          .select('*')
          .ilike('ticket_id', id)
          .limit(1)

        if (!error && Array.isArray(data) && data.length > 0) {
          foundTicket = data[0] as ApplicationPayload
        }
      } catch (err) {
        console.warn('Supabase ticket_id query notice:', err)
      }

      // 2B. If id looks like a valid UUID, match by id column
      if (!foundTicket && isUuid) {
        try {
          const { data, error } = await supabase
            .from('applications')
            .select('*')
            .eq('id', id)
            .limit(1)

          if (!error && Array.isArray(data) && data.length > 0) {
            foundTicket = data[0] as ApplicationPayload
          }
        } catch (err) {
          console.warn('Supabase UUID query notice:', err)
        }
      }

      // 2C. If phone number entered (10 digits)
      if (!foundTicket && cleanPhone.length >= 10) {
        try {
          const { data, error } = await supabase
            .from('applications')
            .select('*')
            .ilike('whatsapp_number', `%${cleanPhone.slice(-10)}%`)
            .order('created_at', { ascending: false })
            .limit(1)

          if (!error && Array.isArray(data) && data.length > 0) {
            foundTicket = data[0] as ApplicationPayload
          }
        } catch (err) {
          console.warn('Supabase phone query notice:', err)
        }
      }

      // 2D. Paginated fallback scan across registrations (handles missing indexes or notes matches)
      if (!foundTicket) {
        try {
          const pageSize = 1000
          let from = 0
          const maxRows = 5000

          while (!foundTicket && from < maxRows) {
            const { data, error } = await supabase
              .from('applications')
              .select('*')
              .order('created_at', { ascending: false })
              .range(from, from + pageSize - 1)

            if (error || !Array.isArray(data) || data.length === 0) break

            const matched = (data as ApplicationPayload[]).find((a) => {
              if (a.ticket_id && a.ticket_id.trim().toLowerCase() === id.toLowerCase()) return true
              if (a.id && String(a.id).trim().toLowerCase() === id.toLowerCase()) return true
              if (
                cleanPhone.length >= 10 &&
                a.whatsapp_number &&
                a.whatsapp_number.includes(cleanPhone.slice(-10))
              ) {
                return true
              }
              if (a.additional_notes && a.additional_notes.toLowerCase().includes(id.toLowerCase())) {
                return true
              }
              return false
            })

            if (matched) {
              foundTicket = matched
              break
            }
            if (data.length < pageSize) break
            from += pageSize
          }
        } catch (err) {
          console.warn('Supabase list fallback notice:', err)
        }
      }

      if (foundTicket) {
        return { ticket: foundTicket, source: 'supabase' }
      }
    } catch (sbErr) {
      console.warn('Supabase verify notice:', sbErr)
    }
  }

  return { ticket: null, source: null }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const rawId =
      searchParams.get('id') || searchParams.get('ticketId') || searchParams.get('ticket_id') || ''
    const id = extractPassId(rawId)
    const isScanner = searchParams.get('source') === 'scanner'
    const rawEvent = searchParams.get('event')
    const eventKey = isValidScanEventKey(rawEvent) ? rawEvent : 'lucky_draw'

    if (!id) {
      return NextResponse.json({ error: 'Missing id parameter' }, { status: 400 })
    }

    // Scanner mode is locked to logged-in staff; public pass pages (/pass/[id]) remain public.
    let staffEmail: string | null = null
    if (isScanner) {
      const auth = await requireScannerUser()
      if (!auth.authorized) {
        return NextResponse.json({ error: auth.error }, { status: auth.status })
      }
      staffEmail = auth.email
    }

    const { ticket, source } = await findTicket(id)

    if (!ticket) {
      if (isScanner) {
        await insertScanLog({
          ticket_id: id,
          event_key: eventKey,
          quantity: 1,
          status: 'not_found',
          note: 'No matching registration found',
          scanned_by: staffEmail,
        })
      }
      return NextResponse.json(
        { found: false, error: `Pass ID "${id}" not found in registrations.` },
        { status: 404 }
      )
    }

    // Public pass display response (no scan logs leaked)
    if (!isScanner) {
      return NextResponse.json({
        found: true,
        source,
        ticket,
      })
    }

    // Scanner response includes parsed entitlements + scan history + evaluation for selected event
    const todayIst = getIstDateString()
    const entitlements = parsePassEntitlements(ticket)
    const lookupIds = [ticket.ticket_id, ticket.id ? String(ticket.id) : ''].filter(
      Boolean
    ) as string[]
    const { logs: scanLogs, missingTable } = await getScanLogsForTicket(lookupIds)
    const evaluation = evaluateScanStatus({
      app: ticket,
      eventKey,
      logs: scanLogs,
      todayIst,
    })

    return NextResponse.json({
      found: true,
      source,
      ticket,
      todayIst,
      entitlements,
      evaluation,
      scanLogs: scanLogs.slice(0, 30),
      missingTable,
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Verification error' },
      { status: 500 }
    )
  }
}
