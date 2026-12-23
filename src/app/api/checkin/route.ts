import { NextResponse } from 'next/server'
import { createClient as createAnonSupabase, ApplicationPayload } from '@/lib/supabase'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { getLocalApplications } from '@/lib/storage'
import { requireScannerUser } from '@/lib/admin-auth'
import {
  detectFestivalKey,
  evaluateScanStatus,
  getIstDateString,
  isValidScanEventKey,
} from '@/lib/scan-rules'
import { getScanLogsForTicket, insertScanLog } from '@/lib/scan-storage'
import fs from 'fs/promises'
import path from 'path'

const DATA_FILE = path.join(process.cwd(), 'data', 'applications.json')

async function findApplicationByTicket(ticketId: string): Promise<ApplicationPayload | null> {
  const needle = ticketId.trim().toLowerCase()
  const localApps = await getLocalApplications()
  const localMatch = localApps.find(
    (a) =>
      (a.ticket_id && a.ticket_id.trim().toLowerCase() === needle) ||
      (a.id && String(a.id).trim().toLowerCase() === needle)
  )
  if (localMatch) return localMatch

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!supabaseUrl || supabaseUrl.includes('placeholder.supabase.co')) return null

  const supabase = await createServerSupabase().catch(() => createAnonSupabase())
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ticketId)

  const byTicket = await supabase
    .from('applications')
    .select('*')
    .ilike('ticket_id', ticketId)
    .limit(1)
  if (!byTicket.error && Array.isArray(byTicket.data) && byTicket.data.length > 0) {
    return byTicket.data[0] as ApplicationPayload
  }

  if (isUuid) {
    const byId = await supabase
      .from('applications')
      .select('*')
      .eq('id', ticketId)
      .limit(1)
    if (!byId.error && Array.isArray(byId.data) && byId.data.length > 0) {
      return byId.data[0] as ApplicationPayload
    }
  }

  return null
}

export async function POST(request: Request) {
  try {
    // Locked to logged-in staff (admins + SCANNER_EMAILS volunteers)
    const auth = await requireScannerUser()
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const body = await request.json()
    const rawTicketId = String(body.ticketId || '').trim()
    const rawEventKey = body.eventKey ? String(body.eventKey).trim() : 'lucky_draw'
    const requestedAction = body.action === 'denied' ? 'denied' : 'admitted'
    const requestedQuantity = Math.max(1, parseInt(String(body.quantity ?? 1), 10) || 1)
    const entryLabel = body.entryLabel ? String(body.entryLabel).trim() : null
    const note = body.note ? String(body.note).trim() : null

    if (!rawTicketId) {
      return NextResponse.json({ error: 'Missing ticketId' }, { status: 400 })
    }

    if (!isValidScanEventKey(rawEventKey)) {
      return NextResponse.json(
        { error: `Invalid eventKey "${rawEventKey}".` },
        { status: 400 }
      )
    }

    const app = await findApplicationByTicket(rawTicketId)
    const todayIst = getIstDateString()

    if (!app) {
      await insertScanLog({
        ticket_id: rawTicketId,
        event_key: rawEventKey,
        event_day: todayIst,
        quantity: 1,
        status: 'not_found',
        note: note || 'Ticket not found during check-in attempt',
        scanned_by: auth.email,
      })
      return NextResponse.json(
        { error: `Pass "${rawTicketId}" not found.` },
        { status: 404 }
      )
    }

    const canonicalTicketId = (app.ticket_id || String(app.id || rawTicketId)).trim()
    const festival = detectFestivalKey(app)
    const lookupIds = [canonicalTicketId, app.id ? String(app.id) : ''].filter(Boolean) as string[]

    // Explicit manual deny / flag by staff
    if (requestedAction === 'denied') {
      const saved = await insertScanLog({
        application_id: app.id ? String(app.id) : null,
        ticket_id: canonicalTicketId,
        festival,
        event_key: rawEventKey,
        event_day: todayIst,
        quantity: 1,
        entry_label: entryLabel,
        status: 'denied',
        note: note || 'Manually denied by staff',
        scanned_by: auth.email,
      })
      const { logs: updatedLogs } = await getScanLogsForTicket(lookupIds)
      const evaluation = evaluateScanStatus({
        app,
        eventKey: rawEventKey,
        logs: updatedLogs,
        todayIst,
      })
      return NextResponse.json({
        success: true,
        log: saved.log,
        storage: saved.storage,
        warning: saved.warning,
        evaluation,
        scanLogs: updatedLogs.slice(0, 30),
      })
    }

    // Re-evaluate rules strictly on the server before admitting
    const { logs: existingLogs } = await getScanLogsForTicket(lookupIds)
    const preEval = evaluateScanStatus({
      app,
      eventKey: rawEventKey,
      logs: existingLogs,
      todayIst,
    })

    if (!preEval.eligible) {
      await insertScanLog({
        application_id: app.id ? String(app.id) : null,
        ticket_id: canonicalTicketId,
        festival,
        event_key: rawEventKey,
        event_day: todayIst,
        quantity: 1,
        entry_label: entryLabel,
        status: 'not_eligible',
        note: preEval.ineligibleReason || 'Not eligible for this event',
        scanned_by: auth.email,
      })
      return NextResponse.json(
        {
          error: preEval.ineligibleReason || 'Pass is not eligible for this event.',
          evaluation: preEval,
        },
        { status: 400 }
      )
    }

    if (preEval.remaining <= 0) {
      const limitMsg =
        preEval.mode === 'daily_family_quota'
          ? `Daily Lucky Draw quota full (${preEval.used}/${preEval.allowed} used today). Resets at 12:00 AM IST.`
          : `All ${preEval.allowed} ${preEval.eventLabel} ${preEval.allowed === 1 ? 'entry has' : 'entries have'} already been checked in.`
      await insertScanLog({
        application_id: app.id ? String(app.id) : null,
        ticket_id: canonicalTicketId,
        festival,
        event_key: rawEventKey,
        event_day: todayIst,
        quantity: requestedQuantity,
        entry_label: entryLabel,
        status: 'denied',
        note: limitMsg,
        scanned_by: auth.email,
      })
      return NextResponse.json(
        { error: limitMsg, evaluation: preEval },
        { status: 409 }
      )
    }

    // Prevent duplicate check-in of the exact same named participant on multi-entry competition passes
    if (
      preEval.mode === 'once' &&
      entryLabel &&
      preEval.usedLabels.some((l) => l.toLowerCase() === entryLabel.toLowerCase())
    ) {
      return NextResponse.json(
        {
          error: `"${entryLabel}" is already checked in for ${preEval.eventLabel}.`,
          evaluation: preEval,
        },
        { status: 409 }
      )
    }

    // For competition/activity events, enforce 1 entry per check-in call unless explicitly within remaining
    const finalQuantity =
      preEval.mode === 'once' ? Math.min(requestedQuantity, preEval.remaining) : requestedQuantity

    if (finalQuantity > preEval.remaining) {
      const overMsg = `Only ${preEval.remaining} remaining today (${preEval.used}/${preEval.allowed} already used).`
      await insertScanLog({
        application_id: app.id ? String(app.id) : null,
        ticket_id: canonicalTicketId,
        festival,
        event_key: rawEventKey,
        event_day: todayIst,
        quantity: requestedQuantity,
        entry_label: entryLabel,
        status: 'denied',
        note: overMsg,
        scanned_by: auth.email,
      })
      return NextResponse.json(
        { error: overMsg, evaluation: preEval },
        { status: 409 }
      )
    }

    const logNoteParts: string[] = []
    if (note) logNoteParts.push(note)
    if (preEval.paymentPending) logNoteParts.push('Admitted with Payment Pending warning')

    const saved = await insertScanLog({
      application_id: app.id ? String(app.id) : null,
      ticket_id: canonicalTicketId,
      festival,
      event_key: rawEventKey,
      event_day: todayIst,
      quantity: finalQuantity,
      entry_label: entryLabel,
      status: 'admitted',
      note: logNoteParts.length > 0 ? logNoteParts.join(' · ') : null,
      scanned_by: auth.email,
    })

    // Keep legacy checked_in flag synced on applications WITHOUT overwriting status
    let updatedLocal = false
    let updatedSupabase = false
    const checkinTime = saved.log.scanned_at

    try {
      const apps = await getLocalApplications()
      const idx = apps.findIndex(
        (a) => a.ticket_id === canonicalTicketId || a.id === canonicalTicketId
      )
      if (idx !== -1) {
        apps[idx].checked_in = true
        await fs.writeFile(DATA_FILE, JSON.stringify(apps, null, 2), 'utf-8')
        updatedLocal = true
      }
    } catch (e) {
      console.error('Error updating local checked_in:', e)
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (supabaseUrl && !supabaseUrl.includes('placeholder.supabase.co')) {
      try {
        const supabase = await createServerSupabase().catch(() => createAnonSupabase())
        if (app.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(app.id))) {
          const upd = await supabase
            .from('applications')
            .update({ checked_in: true })
            .eq('id', app.id)
          if (!upd.error) updatedSupabase = true
        } else {
          const upd = await supabase
            .from('applications')
            .update({ checked_in: true })
            .ilike('ticket_id', canonicalTicketId)
          if (!upd.error) updatedSupabase = true
        }
      } catch (sbErr) {
        console.warn('Supabase checked_in sync notice:', sbErr)
      }
    }

    const { logs: updatedLogs } = await getScanLogsForTicket(lookupIds)
    const evaluation = evaluateScanStatus({
      app,
      eventKey: rawEventKey,
      logs: updatedLogs,
      todayIst,
    })

    return NextResponse.json({
      success: true,
      message:
        rawEventKey === 'lucky_draw'
          ? `Recorded ${finalQuantity} Lucky Draw ${finalQuantity === 1 ? 'entry' : 'entries'} (${evaluation.used}/${evaluation.allowed} today).`
          : `Checked in for ${evaluation.eventLabel} (${evaluation.used}/${evaluation.allowed}).`,
      ticketId: canonicalTicketId,
      checkinTime,
      log: saved.log,
      storage: saved.storage,
      warning: saved.warning,
      evaluation,
      scanLogs: updatedLogs.slice(0, 30),
      updated: {
        local: updatedLocal,
        supabase: updatedSupabase,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Check-in failed' },
      { status: 500 }
    )
  }
}
