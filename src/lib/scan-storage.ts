import fs from 'fs/promises'
import path from 'path'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createClient as createAnonSupabase } from '@/lib/supabase'
import { ScanLog, ScanLogStatus, getIstDateString } from '@/lib/scan-rules'

const SCAN_LOGS_FILE = path.join(process.cwd(), 'data', 'scan_logs.json')

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return Boolean(url && key && !url.includes('placeholder.supabase.co'))
}

function isMissingTableError(err: any): boolean {
  const msg = String(err?.message || err?.details || '').toLowerCase()
  const code = String(err?.code || '')
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('scan_logs') && (msg.includes('does not exist') || msg.includes('schema cache'))
  )
}

async function getDbClient() {
  try {
    return await createServerSupabase()
  } catch {
    return createAnonSupabase()
  }
}

export async function getLocalScanLogs(): Promise<ScanLog[]> {
  try {
    const content = await fs.readFile(SCAN_LOGS_FILE, 'utf-8')
    const list = JSON.parse(content)
    return Array.isArray(list) ? list : []
  } catch (err: any) {
    if (err?.code === 'ENOENT') return []
    console.error('Error reading local scan logs:', err)
    return []
  }
}

async function saveLocalScanLog(log: ScanLog): Promise<ScanLog> {
  const entry: ScanLog = {
    ...log,
    id: log.id || `scan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    scanned_at: log.scanned_at || new Date().toISOString(),
    event_day: log.event_day || getIstDateString(),
    quantity: Math.max(1, Number(log.quantity) || 1),
  }
  try {
    await fs.mkdir(path.dirname(SCAN_LOGS_FILE), { recursive: true })
    const existing = await getLocalScanLogs()
    existing.unshift(entry)
    await fs.writeFile(SCAN_LOGS_FILE, JSON.stringify(existing, null, 2), 'utf-8')
  } catch (err) {
    console.error('Error saving local scan log:', err)
  }
  return entry
}

export type InsertScanLogResult = {
  log: ScanLog
  storage: 'supabase' | 'local'
  warning?: string
}

export async function insertScanLog(
  input: Omit<ScanLog, 'id' | 'scanned_at' | 'event_day'> & {
    event_day?: string
    scanned_at?: string
  }
): Promise<InsertScanLogResult> {
  const entry: ScanLog = {
    application_id: input.application_id || null,
    ticket_id: input.ticket_id.trim(),
    festival: input.festival || null,
    event_key: input.event_key,
    event_day: input.event_day || getIstDateString(),
    quantity: Math.max(1, Number(input.quantity) || 1),
    entry_label: input.entry_label ? input.entry_label.trim() : null,
    status: input.status,
    note: input.note ? input.note.trim() : null,
    scanned_by: input.scanned_by || null,
    scanned_at: input.scanned_at || new Date().toISOString(),
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await getDbClient()
      const { data, error } = await supabase
        .from('scan_logs')
        .insert([
          {
            application_id: entry.application_id,
            ticket_id: entry.ticket_id,
            festival: entry.festival,
            event_key: entry.event_key,
            event_day: entry.event_day,
            quantity: entry.quantity,
            entry_label: entry.entry_label,
            status: entry.status,
            note: entry.note,
            scanned_by: entry.scanned_by,
            scanned_at: entry.scanned_at,
          },
        ])
        .select('*')
        .single()

      if (!error && data) {
        return { log: data as ScanLog, storage: 'supabase' }
      }

      if (isMissingTableError(error)) {
        const localSaved = await saveLocalScanLog(entry)
        return {
          log: localSaved,
          storage: 'local',
          warning:
            'Supabase table public.scan_logs is not created yet. Run supabase_scan_logs.sql in Supabase SQL Editor. Logged locally for now.',
        }
      }

      console.warn('Supabase scan_logs insert error:', error)
      const localSaved = await saveLocalScanLog(entry)
      return {
        log: localSaved,
        storage: 'local',
        warning: error?.message || 'Could not write to Supabase scan_logs; logged locally.',
      }
    } catch (err: any) {
      console.warn('Supabase scan_logs exception:', err)
      const localSaved = await saveLocalScanLog(entry)
      return {
        log: localSaved,
        storage: 'local',
        warning: err?.message || 'Supabase error; logged locally.',
      }
    }
  }

  const localSaved = await saveLocalScanLog(entry)
  return { log: localSaved, storage: 'local' }
}

export async function getScanLogsForTicket(ticketIds: string[]): Promise<{
  logs: ScanLog[]
  missingTable?: boolean
}> {
  const normalized = Array.from(
    new Set(ticketIds.map((t) => (t || '').trim().toLowerCase()).filter(Boolean))
  )
  if (normalized.length === 0) return { logs: [] }

  const localLogs = (await getLocalScanLogs()).filter((l) =>
    normalized.includes((l.ticket_id || '').trim().toLowerCase())
  )

  let supabaseLogs: ScanLog[] = []
  let missingTable = false

  if (isSupabaseConfigured()) {
    try {
      const supabase = await getDbClient()
      const queries = normalized.map((tid) =>
        supabase
          .from('scan_logs')
          .select('*')
          .ilike('ticket_id', tid)
          .order('scanned_at', { ascending: false })
          .limit(500)
      )
      const results = await Promise.all(queries)
      for (const { data, error } of results) {
        if (error) {
          if (isMissingTableError(error)) {
            missingTable = true
            break
          }
          continue
        }
        if (Array.isArray(data)) {
          supabaseLogs.push(...(data as ScanLog[]))
        }
      }
    } catch (err) {
      console.warn('Error querying scan_logs for ticket:', err)
    }
  }

  const dedup = new Map<string, ScanLog>()
  for (const row of [...supabaseLogs, ...localLogs]) {
    const key =
      row.id || `${row.ticket_id}_${row.event_key}_${row.scanned_at}_${row.status}_${row.quantity}`
    if (!dedup.has(key)) dedup.set(key, row)
  }

  const logs = Array.from(dedup.values()).sort(
    (a, b) => new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime()
  )
  return { logs, missingTable }
}

export async function getAllScanLogs(filters?: {
  event?: string
  day?: string
  status?: ScanLogStatus | string
  festival?: string
  q?: string
  limit?: number
}): Promise<{ logs: ScanLog[]; missingTable: boolean }> {
  const localLogs = await getLocalScanLogs()
  let supabaseLogs: ScanLog[] = []
  let missingTable = false

  if (isSupabaseConfigured()) {
    try {
      const supabase = await getDbClient()
      const pageSize = 1000
      const maxRows = filters?.limit || 5000
      let from = 0

      while (from < maxRows) {
        let query = supabase
          .from('scan_logs')
          .select('*')
          .order('scanned_at', { ascending: false })
          .range(from, from + Math.min(pageSize, maxRows - from) - 1)

        if (filters?.event && filters.event !== 'all') {
          query = query.eq('event_key', filters.event)
        }
        if (filters?.day && filters.day !== 'all') {
          query = query.eq('event_day', filters.day)
        }
        if (filters?.status && filters.status !== 'all') {
          query = query.eq('status', filters.status)
        }
        if (filters?.festival && filters.festival !== 'all') {
          query = query.eq('festival', filters.festival)
        }

        const { data, error } = await query
        if (error) {
          if (isMissingTableError(error)) {
            missingTable = true
            break
          }
          console.warn('Supabase getAllScanLogs error:', error)
          break
        }
        if (!Array.isArray(data) || data.length === 0) break
        supabaseLogs.push(...(data as ScanLog[]))
        if (data.length < pageSize) break
        from += pageSize
      }
    } catch (err) {
      console.warn('Supabase getAllScanLogs exception:', err)
    }
  }

  const dedup = new Map<string, ScanLog>()
  for (const row of [...supabaseLogs, ...localLogs]) {
    const key =
      row.id || `${row.ticket_id}_${row.event_key}_${row.scanned_at}_${row.status}_${row.quantity}`
    if (!dedup.has(key)) dedup.set(key, row)
  }

  let logs = Array.from(dedup.values())

  if (filters?.event && filters.event !== 'all') {
    logs = logs.filter((l) => l.event_key === filters.event)
  }
  if (filters?.day && filters.day !== 'all') {
    logs = logs.filter((l) => l.event_day === filters.day)
  }
  if (filters?.status && filters.status !== 'all') {
    logs = logs.filter((l) => l.status === filters.status)
  }
  if (filters?.festival && filters.festival !== 'all') {
    logs = logs.filter((l) => l.festival === filters.festival)
  }
  if (filters?.q && filters.q.trim()) {
    const needle = filters.q.trim().toLowerCase()
    logs = logs.filter((l) =>
      [l.ticket_id, l.event_key, l.entry_label, l.scanned_by, l.note]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(needle)
    )
  }

  logs.sort((a, b) => new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime())
  return { logs, missingTable }
}
