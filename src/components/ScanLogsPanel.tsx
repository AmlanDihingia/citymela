'use client'

import React, { useMemo, useState } from 'react'
import {
  Gift,
  Trophy,
  Download,
  RefreshCw,
  Search,
  AlertTriangle,
  Calendar,
  Ban,
  ExternalLink,
} from 'lucide-react'
import { ApplicationPayload } from '@/lib/supabase'
import {
  SCAN_EVENTS,
  ScanLog,
  formatIstDateLabel,
  formatIstTime,
  getScanEventLabel,
  getScanEventShortLabel,
} from '@/lib/scan-rules'

interface ScanLogsPanelProps {
  logs: ScanLog[]
  applications: ApplicationPayload[]
  todayIst: string
  missingTable: boolean
  loading: boolean
  onRefresh: () => void
}

function escapeCsv(val: unknown) {
  const str = String(val ?? '').replace(/\r?\n/g, ' ')
  return `"${str.replace(/"/g, '""')}"`
}

function downloadCsv(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default function ScanLogsPanel({
  logs,
  applications,
  todayIst,
  missingTable,
  loading,
  onRefresh,
}: ScanLogsPanelProps) {
  const [eventFilter, setEventFilter] = useState('all')
  const [dayFilter, setDayFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandPool, setExpandPool] = useState(true)

  const appByTicket = useMemo(() => {
    const map = new Map<string, ApplicationPayload>()
    for (const app of applications) {
      if (app.ticket_id) map.set(app.ticket_id.trim().toLowerCase(), app)
      if (app.id) map.set(String(app.id).trim().toLowerCase(), app)
    }
    return map
  }, [applications])

  const availableDays = useMemo(() => {
    const set = new Set<string>()
    if (todayIst) set.add(todayIst)
    for (const l of logs) {
      if (l.event_day) set.add(l.event_day)
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  }, [logs, todayIst])

  const summary = useMemo(() => {
    let luckyDrawToday = 0
    let luckyDrawAll = 0
    let competitionAdmitted = 0
    let blocked = 0
    const byDay: Record<string, { ld: number; comp: number }> = {}
    const byEvent: Record<string, number> = {}
    const uniquePasses = new Set<string>()

    for (const log of logs) {
      const qty = Math.max(1, Number(log.quantity) || 1)
      if (log.status !== 'admitted') {
        blocked++
        continue
      }
      uniquePasses.add(log.ticket_id.trim().toLowerCase())
      byEvent[log.event_key] = (byEvent[log.event_key] || 0) + qty

      if (!byDay[log.event_day]) byDay[log.event_day] = { ld: 0, comp: 0 }
      if (log.event_key === 'lucky_draw') {
        luckyDrawAll += qty
        byDay[log.event_day].ld += qty
        if (log.event_day === todayIst) luckyDrawToday += qty
      } else {
        competitionAdmitted += qty
        byDay[log.event_day].comp += qty
      }
    }

    const dayRows = Object.entries(byDay).sort((a, b) => a[0].localeCompare(b[0]))
    return {
      luckyDrawToday,
      luckyDrawAll,
      competitionAdmitted,
      blocked,
      uniquePasses: uniquePasses.size,
      dayRows,
      byEvent,
    }
  }, [logs, todayIst])

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return logs.filter((log) => {
      if (eventFilter !== 'all' && log.event_key !== eventFilter) return false
      if (dayFilter !== 'all' && log.event_day !== dayFilter) return false
      if (statusFilter !== 'all' && log.status !== statusFilter) return false
      if (q) {
        const app = appByTicket.get(log.ticket_id.trim().toLowerCase())
        const hay = [
          log.ticket_id,
          log.event_key,
          log.entry_label,
          log.scanned_by,
          log.note,
          app?.contact_name,
          app?.whatsapp_number,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [logs, eventFilter, dayFilter, statusFilter, searchQuery, appByTicket])

  const handleExportLogsCsv = () => {
    const headers = [
      'Scanned At (IST)',
      'Event Day (IST)',
      'Event',
      'Status',
      'Ticket ID',
      'Pass Holder',
      'WhatsApp',
      'Quantity',
      'Participant Label',
      'Scanned By',
      'Note',
    ]
    const rows = filteredLogs.map((log) => {
      const app = appByTicket.get(log.ticket_id.trim().toLowerCase())
      return [
        formatIstTime(log.scanned_at),
        log.event_day,
        getScanEventLabel(log.event_key),
        log.status,
        log.ticket_id,
        app?.contact_name || '',
        app?.whatsapp_number || '',
        log.quantity,
        log.entry_label || '',
        log.scanned_by || '',
        log.note || '',
      ]
        .map(escapeCsv)
        .join(',')
    })
    downloadCsv(`citymela-scan-logs-${todayIst || 'export'}.csv`, [headers.join(','), ...rows].join('\n'))
  }

  const handleExportLuckyDrawPool = (scope: 'today' | 'all') => {
    const eligible = logs.filter(
      (l) =>
        l.event_key === 'lucky_draw' &&
        l.status === 'admitted' &&
        (scope === 'all' || l.event_day === todayIst)
    )
    const headers = expandPool
      ? ['Coupon #', 'Event Day (IST)', 'Ticket ID', 'Name', 'WhatsApp', 'Email', 'Scanned At (IST)']
      : ['Event Day (IST)', 'Ticket ID', 'Name', 'WhatsApp', 'Email', 'Entries Weight', 'Scanned At (IST)']

    const rows: string[] = []
    let coupon = 1
    for (const log of eligible) {
      const app = appByTicket.get(log.ticket_id.trim().toLowerCase())
      const qty = Math.max(1, Number(log.quantity) || 1)
      if (expandPool) {
        for (let i = 0; i < qty; i++) {
          rows.push(
            [
              coupon++,
              log.event_day,
              log.ticket_id,
              app?.contact_name || '',
              app?.whatsapp_number || '',
              app?.email || '',
              formatIstTime(log.scanned_at),
            ]
              .map(escapeCsv)
              .join(',')
          )
        }
      } else {
        rows.push(
          [
            log.event_day,
            log.ticket_id,
            app?.contact_name || '',
            app?.whatsapp_number || '',
            app?.email || '',
            qty,
            formatIstTime(log.scanned_at),
          ]
            .map(escapeCsv)
            .join(',')
        )
      }
    }

    const label = scope === 'today' ? `today-${todayIst}` : 'all-days'
    downloadCsv(`lucky-draw-pool-${label}.csv`, [headers.join(','), ...rows].join('\n'))
  }

  return (
    <div className="space-y-5">
      {missingTable && (
        <div className="bg-[#2a210f] border border-[#E8B85D]/50 text-[#FDE68A] rounded-2xl p-4 text-xs flex items-start gap-2.5 leading-relaxed">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FFD400]" />
          <div>
            <strong>One-time database setup needed:</strong> The <code>public.scan_logs</code> table
            hasn&apos;t been created in Supabase yet. Run{' '}
            <code className="text-white">supabase_scan_logs.sql</code> in the Supabase SQL Editor
            so every gate scan is persisted centrally across all devices.
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#2a210f] border border-[#FFD400]/50 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#FFD400] uppercase tracking-wider font-semibold">
              Lucky Draw Today
            </span>
            <div className="text-3xl font-extrabold text-white mt-1">{summary.luckyDrawToday}</div>
            <span className="text-[11px] text-[#a39b8f]">IST day: {todayIst}</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#FFD400]/15 text-[#FFD400] flex items-center justify-center">
            <Gift className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#1d1a17] border border-[#2a2622] rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#E8B85D] uppercase tracking-wider font-semibold">
              Lucky Draw (All Days)
            </span>
            <div className="text-3xl font-extrabold text-white mt-1">{summary.luckyDrawAll}</div>
            <span className="text-[11px] text-[#a39b8f]">For Grand Draw pool</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#A8741A]/20 text-[#E8B85D] flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#1d1a17] border border-[#2a2622] rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#22c55e] uppercase tracking-wider font-semibold">
              Competition Check-ins
            </span>
            <div className="text-3xl font-extrabold text-white mt-1">
              {summary.competitionAdmitted}
            </div>
            <span className="text-[11px] text-[#a39b8f]">
              {summary.uniquePasses} unique passes scanned
            </span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#16A34A]/20 text-[#22c55e] flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#1d1a17] border border-[#2a2622] rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#FF8B8B] uppercase tracking-wider font-semibold">
              Blocked / Flagged
            </span>
            <div className="text-3xl font-extrabold text-white mt-1">{summary.blocked}</div>
            <span className="text-[11px] text-[#a39b8f]">Over-quota, ineligible &amp; invalid</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-red-500/15 text-[#FF8B8B] flex items-center justify-center">
            <Ban className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Breakdown strips: by day + by event */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#1d1a17] border border-[#2a2622] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#a39b8f]">
              Entries by Day (IST)
            </h3>
            <div className="flex items-center gap-2 text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-[#d8d2c8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={expandPool}
                  onChange={(e) => setExpandPool(e.target.checked)}
                  className="accent-[#FFD400]"
                />
                Expand coupon rows
              </label>
            </div>
          </div>
          {summary.dayRows.length === 0 ? (
            <p className="text-xs text-[#78716c]">No admitted scans recorded yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {summary.dayRows.map(([day, val]) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setDayFilter((prev) => (prev === day ? 'all' : day))}
                  className={`text-left px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
                    dayFilter === day
                      ? 'bg-[#2a210f] border-[#FFD400] text-white'
                      : 'bg-[#141210] border-[#2f2a25] text-[#d8d2c8] hover:border-[#FFD400]/50'
                  }`}
                >
                  <div className="font-bold">{formatIstDateLabel(day)}</div>
                  <div className="text-[11px] text-[#a39b8f]">
                    LD: <strong className="text-[#FFD400]">{val.ld}</strong> · Comp:{' '}
                    <strong className="text-[#22c55e]">{val.comp}</strong>
                  </div>
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleExportLuckyDrawPool('today')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFD400] hover:bg-[#e6bf00] text-[#111] text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Lucky Draw Pool (Today)
            </button>
            <button
              type="button"
              onClick={() => handleExportLuckyDrawPool('all')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2a2622] hover:bg-[#38332e] text-[#E8B85D] border border-[#A8741A]/50 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Lucky Draw Pool (All Days)
            </button>
          </div>
        </div>

        <div className="bg-[#1d1a17] border border-[#2a2622] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#a39b8f]">
              Admitted Counts by Event
            </h3>
            <a
              href="/verify?event=lucky_draw"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FFD400] hover:underline"
            >
              Open Lucky Draw Scanner <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="flex flex-wrap gap-2">
            {SCAN_EVENTS.map((ev) => {
              const count = summary.byEvent[ev.key] || 0
              const active = eventFilter === ev.key
              return (
                <button
                  key={ev.key}
                  type="button"
                  onClick={() => setEventFilter((prev) => (prev === ev.key ? 'all' : ev.key))}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#14261c] border-[#22c55e] text-white'
                      : 'bg-[#141210] border-[#2f2a25] text-[#d8d2c8] hover:border-[#22c55e]/50'
                  }`}
                >
                  {ev.shortLabel}:{' '}
                  <strong className={ev.key === 'lucky_draw' ? 'text-[#FFD400]' : 'text-[#22c55e]'}>
                    {count}
                  </strong>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Log Table Card */}
      <div className="bg-[#1d1a17] border border-[#2a2622] rounded-3xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-[#2a2622] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg text-white">Live Scan &amp; Entry Audit Log</h2>
              <p className="text-xs text-[#a39b8f]">
                Showing {filteredLogs.length} of {logs.length} scan events
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2a2622] hover:bg-[#38332e] text-xs font-bold text-[#d8d2c8] cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh Logs
              </button>
              <button
                type="button"
                onClick={handleExportLogsCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2a2622] hover:bg-[#38332e] text-xs font-bold text-[#FFD400] border border-[#FFD400]/30 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export Log CSV
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[#a39b8f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ticket ID, pass holder, participant, staff…"
                className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#FFD400] rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-[#78716c] outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#FFD400] rounded-xl px-3 py-2 text-sm text-white outline-none cursor-pointer"
              >
                <option value="all">All Events</option>
                {SCAN_EVENTS.map((ev) => (
                  <option key={ev.key} value={ev.key}>
                    {ev.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={dayFilter}
                onChange={(e) => setDayFilter(e.target.value)}
                className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#FFD400] rounded-xl px-3 py-2 text-sm text-white outline-none cursor-pointer"
              >
                <option value="all">All Days</option>
                {availableDays.map((d) => (
                  <option key={d} value={d}>
                    {d === todayIst ? `Today (${d})` : d}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#FFD400] rounded-xl px-3 py-2 text-sm text-white outline-none cursor-pointer"
              >
                <option value="all">All Status</option>
                <option value="admitted">Admitted</option>
                <option value="denied">Denied / Over Quota</option>
                <option value="not_eligible">Not Eligible</option>
                <option value="not_found">Not Found</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase bg-[#24201c] text-[#a39b8f] border-b border-[#2a2622]">
              <tr>
                <th className="px-5 py-3 font-semibold">Time (IST)</th>
                <th className="px-5 py-3 font-semibold">Event</th>
                <th className="px-5 py-3 font-semibold">Pass &amp; Holder</th>
                <th className="px-5 py-3 font-semibold">Qty / Entry</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Scanned By &amp; Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2622]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-[#78716c]">
                    No scan events match these filters yet.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, idx) => {
                  const app = appByTicket.get(log.ticket_id.trim().toLowerCase())
                  return (
                    <tr
                      key={log.id || `${log.ticket_id}_${log.scanned_at}_${idx}`}
                      className="hover:bg-[#25211d] transition-colors align-top"
                    >
                      <td className="px-5 py-3.5 text-xs text-[#a39b8f] whitespace-nowrap">
                        <div className="text-[#e7e5e4] font-semibold">
                          {formatIstTime(log.scanned_at)}
                        </div>
                        <div className="text-[11px]">{log.event_day}</div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            log.event_key === 'lucky_draw'
                              ? 'bg-[#FFD400]/15 text-[#FFD400] border-[#FFD400]/40'
                              : 'bg-[#16A34A]/15 text-[#4ade80] border-[#16A34A]/40'
                          }`}
                        >
                          {getScanEventShortLabel(log.event_key)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-mono text-xs font-bold text-[#FFD400]">
                          {log.ticket_id}
                        </div>
                        {app && (
                          <div className="text-xs text-white font-semibold mt-0.5">
                            {app.contact_name}{' '}
                            <span className="text-[#a39b8f] font-mono font-normal">
                              ({app.whatsapp_number})
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <span className="font-bold text-white">+{log.quantity}</span>
                        {log.entry_label && (
                          <div className="text-[11px] text-[#d8d2c8] mt-0.5">{log.entry_label}</div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            log.status === 'admitted'
                              ? 'bg-[#16A34A]/20 text-[#4ade80] border border-[#16A34A]/40'
                              : log.status === 'denied'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-red-500/20 text-red-300 border border-red-500/40'
                          }`}
                        >
                          {log.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#a39b8f] max-w-xs">
                        <div className="text-[#d8d2c8]">{log.scanned_by || '—'}</div>
                        {log.note && (
                          <div className="text-[11px] text-[#a39b8f] mt-0.5 break-words">
                            {log.note}
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
