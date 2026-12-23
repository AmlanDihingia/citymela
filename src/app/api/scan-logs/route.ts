import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/admin-auth'
import { getIstDateString } from '@/lib/scan-rules'
import { getAllScanLogs } from '@/lib/scan-storage'

export async function GET(request: Request) {
  try {
    const auth = await requireAdminUser()
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const { searchParams } = new URL(request.url)
    const event = searchParams.get('event') || 'all'
    const day = searchParams.get('day') || 'all'
    const status = searchParams.get('status') || 'all'
    const festival = searchParams.get('festival') || 'all'
    const q = searchParams.get('q') || ''
    const limitParam = parseInt(searchParams.get('limit') || '3000', 10)
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 10000) : 3000

    const { logs, missingTable } = await getAllScanLogs({
      event,
      day,
      status,
      festival,
      q,
      limit,
    })

    const todayIst = getIstDateString()

    let luckyDrawToday = 0
    let luckyDrawAll = 0
    let competitionAdmitted = 0
    let blockedCount = 0
    const byDay: Record<string, { luckyDraw: number; competitions: number; total: number }> = {}
    const byEvent: Record<string, number> = {}

    for (const log of logs) {
      const qty = Math.max(1, Number(log.quantity) || 1)
      if (log.status !== 'admitted') {
        blockedCount++
        continue
      }

      byEvent[log.event_key] = (byEvent[log.event_key] || 0) + qty

      if (!byDay[log.event_day]) {
        byDay[log.event_day] = { luckyDraw: 0, competitions: 0, total: 0 }
      }
      byDay[log.event_day].total += qty

      if (log.event_key === 'lucky_draw') {
        luckyDrawAll += qty
        byDay[log.event_day].luckyDraw += qty
        if (log.event_day === todayIst) luckyDrawToday += qty
      } else {
        competitionAdmitted += qty
        byDay[log.event_day].competitions += qty
      }
    }

    return NextResponse.json({
      todayIst,
      missingTable,
      logs,
      stats: {
        luckyDrawToday,
        luckyDrawAll,
        competitionAdmitted,
        blockedCount,
        byDay,
        byEvent,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load scan logs' },
      { status: 500 }
    )
  }
}
