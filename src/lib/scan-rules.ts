import { ApplicationPayload } from '@/lib/supabase'

export type ScanEventKey =
  | 'lucky_draw'
  | 'dance'
  | 'art'
  | 'band'
  | 'mic'
  | 'creator'
  | 'panja'
  | 'photography'
  | 'zumba'

export type ScanLogStatus = 'admitted' | 'denied' | 'not_eligible' | 'not_found'

export type ScanLog = {
  id?: string
  application_id?: string | null
  ticket_id: string
  festival?: string | null
  event_key: ScanEventKey | string
  event_day: string // IST YYYY-MM-DD
  quantity: number
  entry_label?: string | null
  status: ScanLogStatus
  note?: string | null
  scanned_by?: string | null
  scanned_at: string
}

export type ScanEventConfig = {
  key: ScanEventKey
  label: string
  shortLabel: string
  mode: 'daily_family_quota' | 'once'
  paidPossible: boolean
  description: string
}

export const SCAN_EVENTS: ScanEventConfig[] = [
  {
    key: 'lucky_draw',
    label: 'Daily Lucky Draw',
    shortLabel: 'Lucky Draw',
    mode: 'daily_family_quota',
    paidPossible: false,
    description: 'Family Passes only · Quota = family members · Resets daily at 12:00 AM IST',
  },
  {
    key: 'dance',
    label: 'Dance Competition',
    shortLabel: 'Dance',
    mode: 'once',
    paidPossible: true,
    description: 'One-time check-in per registered entry',
  },
  {
    key: 'art',
    label: 'Art Competition',
    shortLabel: 'Art',
    mode: 'once',
    paidPossible: true,
    description: 'One-time check-in per registered entry',
  },
  {
    key: 'band',
    label: 'Battle of the Bands',
    shortLabel: 'Bands',
    mode: 'once',
    paidPossible: true,
    description: 'One-time check-in per registered entry',
  },
  {
    key: 'mic',
    label: 'Open Mic',
    shortLabel: 'Open Mic',
    mode: 'once',
    paidPossible: true,
    description: 'One-time check-in per registered entry',
  },
  {
    key: 'creator',
    label: 'Creator Challenge',
    shortLabel: 'Creator',
    mode: 'once',
    paidPossible: false,
    description: 'One-time check-in per registered entry',
  },
  {
    key: 'panja',
    label: 'Panja Championship',
    shortLabel: 'Panja',
    mode: 'once',
    paidPossible: false,
    description: 'One-time check-in per registered entry',
  },
  {
    key: 'photography',
    label: 'Sunset Photography',
    shortLabel: 'Photo',
    mode: 'once',
    paidPossible: false,
    description: 'One-time check-in per registered entry',
  },
  {
    key: 'zumba',
    label: 'Zumba',
    shortLabel: 'Zumba',
    mode: 'once',
    paidPossible: false,
    description: 'One-time check-in per registered spot',
  },
]

export const SCAN_EVENT_MAP: Record<ScanEventKey, ScanEventConfig> = SCAN_EVENTS.reduce(
  (acc, ev) => {
    acc[ev.key] = ev
    return acc
  },
  {} as Record<ScanEventKey, ScanEventConfig>
)

export function isValidScanEventKey(val: string | null | undefined): val is ScanEventKey {
  if (!val) return false
  return Object.prototype.hasOwnProperty.call(SCAN_EVENT_MAP, val)
}

export function getScanEventLabel(key: string): string {
  if (isValidScanEventKey(key)) return SCAN_EVENT_MAP[key].label
  return key
}

export function getScanEventShortLabel(key: string): string {
  if (isValidScanEventKey(key)) return SCAN_EVENT_MAP[key].shortLabel
  return key
}

/**
 * Returns the current date in India Standard Time (Asia/Kolkata) as YYYY-MM-DD.
 * Using IST ensures Daily Lucky Draw quotas reset at 12:00 AM IST rather than UTC midnight.
 */
export function getIstDateString(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date)
  } catch {
    // Fallback offset +5:30
    const istMs = date.getTime() + 5.5 * 60 * 60 * 1000
    return new Date(istMs).toISOString().slice(0, 10)
  }
}

export function formatIstDateLabel(dateStr: string): string {
  if (!dateStr) return '—'
  try {
    const dt = new Date(`${dateStr}T12:00:00+05:30`)
    return dt.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

export function formatIstTime(isoString: string): string {
  if (!isoString) return '—'
  try {
    return new Date(isoString).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  } catch {
    return isoString
  }
}

export function detectFestivalKey(app: ApplicationPayload): string {
  const src = (app.source || '').toLowerCase()
  const cat = (app.category || '').toLowerCase()
  const kt = (app.kitchen_type || '').toLowerCase()
  const tid = (app.ticket_id || '').toUpperCase()

  if (
    src.startsWith('bwc-') ||
    src.includes('bwc') ||
    tid.startsWith('BWC-') ||
    cat.startsWith('bwc') ||
    cat.includes('winter carnival') ||
    kt.includes('brahmaputra winter carnival')
  ) {
    return 'bwc'
  }
  if (
    src.startsWith('lgf-') ||
    src.includes('lgf') ||
    tid.startsWith('LGF-') ||
    cat.startsWith('lgf') ||
    cat.includes('little guwahati')
  ) {
    return 'lgf'
  }
  if (tid.startsWith('CT-') || src.includes('christmas') || cat.includes('christmas')) {
    return 'ct'
  }
  return 'other'
}

export function hasPaymentRecorded(app: ApplicationPayload): boolean {
  const combined = `${app.additional_notes || ''} ${app.stall_tier || ''}`
  return /pay_[a-zA-Z0-9]+|paid via razorpay|payment id:\s*(?!none|n\/a)[^\s,]+/i.test(combined)
}

function hasPositiveFee(text: string): boolean {
  const matches = text.match(/₹\s*([\d,]+)/g)
  if (!matches) return false
  return matches.some((m) => {
    const num = Number(m.replace(/[^\d]/g, ''))
    return Number.isFinite(num) && num > 0
  })
}

function mapTextToEventKey(text: string): Exclude<ScanEventKey, 'lucky_draw'> | null {
  const s = text.toLowerCase()
  if (s.includes('battle of the bands') || /\bbands?\b/.test(s)) return 'band'
  if (s.includes('open mic')) return 'mic'
  if (s.includes('dance')) return 'dance'
  if (s.includes('art competition') || /\bart\b/.test(s)) return 'art'
  if (s.includes('creator challenge') || /\bcreator\b/.test(s)) return 'creator'
  if (s.includes('panja')) return 'panja'
  if (s.includes('photography') || s.includes('sunset photo')) return 'photography'
  if (s.includes('zumba')) return 'zumba'
  return null
}

export type EventEntitlement = {
  allowed: number
  labels: string[]
  requiresPayment: boolean
}

export type PassEntitlements = {
  isFamilyPass: boolean
  familySize: number
  isPaid: boolean
  passHasFee: boolean
  events: Partial<Record<Exclude<ScanEventKey, 'lucky_draw'>, EventEntitlement>>
}

const EVENT_REGEX_MAP: Array<{
  key: Exclude<ScanEventKey, 'lucky_draw'>
  regex: RegExp
}> = [
  { key: 'dance', regex: /\bdance(?:\s+(?:competition|off))?\b/i },
  { key: 'art', regex: /\bart\s+competition\b|\bart\b/i },
  { key: 'band', regex: /battle\s+of\s+the\s+bands|\bband\b/i },
  { key: 'mic', regex: /open\s+mic/i },
  { key: 'creator', regex: /creator(?:\s+challenge)?/i },
  { key: 'panja', regex: /panja/i },
  { key: 'photography', regex: /photography/i },
  { key: 'zumba', regex: /zumba/i },
]

function parseEntryLabels(rawDetail: string, count: number, fallbackLabel: string): string[] {
  const cleaned = rawDetail.trim()
  if (!cleaned) {
    return Array.from({ length: count }, (_, i) =>
      count === 1 ? fallbackLabel : `${fallbackLabel} #${i + 1}`
    )
  }
  const parts = cleaned
    .split(/\s*;\s*/)
    .map((p) => p.trim())
    .filter(Boolean)

  if (parts.length === count) return parts
  if (parts.length > count) return parts.slice(0, count)
  return Array.from({ length: count }, (_, i) => parts[i] || `${fallbackLabel} #${i + 1}`)
}

export function parsePassEntitlements(app: ApplicationPayload): PassEntitlements {
  const src = (app.source || '').toLowerCase()
  const cat = (app.category || '').toLowerCase()
  const kt = (app.kitchen_type || '').toLowerCase()
  const brand = (app.brand_name || '').toLowerCase()
  const details = app.hero_dishes || ''
  const tier = app.stall_tier || ''
  const fallbackName = (app.contact_name || app.brand_name || 'Participant').trim()

  const isFamilyPass =
    src === 'bwc-pass' ||
    src.includes('family-pass') ||
    cat.includes('family pass') ||
    kt.includes('family pass') ||
    brand.startsWith('family pass:')

  let familySize = 0
  if (isFamilyPass) {
    const fm =
      details.match(/Family members:\s*(\d+)/i) ||
      `${app.additional_notes || ''}`.match(/Family members:\s*(\d+)/i) ||
      details.match(/(\d+)\s*members?/i)
    const parsed = fm && fm[1] ? parseInt(fm[1], 10) : 1
    familySize = Number.isFinite(parsed) && parsed > 0 ? parsed : 1
  }

  const isPaid = hasPaymentRecorded(app)
  const passHasFee = hasPositiveFee(`${tier} ${details}`)

  const events: Partial<Record<Exclude<ScanEventKey, 'lucky_draw'>, EventEntitlement>> = {}

  const addEvent = (
    key: Exclude<ScanEventKey, 'lucky_draw'>,
    count: number,
    labels: string[],
    requiresPayment: boolean
  ) => {
    const safeCount = Math.max(1, count)
    const existing = events[key]
    if (existing) {
      // Avoid double counting if matched both by structured parser and fallback
      if (safeCount > existing.allowed) {
        existing.allowed = safeCount
        existing.labels = labels
      }
      if (requiresPayment) existing.requiresPayment = true
    } else {
      events[key] = {
        allowed: safeCount,
        labels,
        requiresPayment,
      }
    }
  }

  // 1. Standalone competition / activity registration (non-Family Pass)
  if (!isFamilyPass) {
    const standaloneKey =
      mapTextToEventKey(src.replace(/^bwc-/, '').replace(/-/g, ' ')) ||
      mapTextToEventKey(cat) ||
      mapTextToEventKey(kt)

    if (standaloneKey) {
      let count = 1
      if (standaloneKey === 'zumba') {
        const zm = details.match(/Zumba[^|(]*\((\d+)\)/i)
        const sm = details.match(/Spots(?:\s*booked)?:\s*(\d+)/i)
        const n = zm?.[1] || sm?.[1]
        if (n) count = Math.max(1, parseInt(n, 10) || 1)
      }
      const evRequiresPay = SCAN_EVENT_MAP[standaloneKey].paidPossible || passHasFee
      const labels = Array.from({ length: count }, (_, i) =>
        count === 1 ? fallbackName : `${fallbackName} #${i + 1}`
      )
      addEvent(standaloneKey, count, labels, evRequiresPay)
    }
  }

  // 2. Parse structured add-ons inside Family Pass hero_dishes
  // Example: "Family members: 4 | Area: Guwahati | Add-ons: Dance Competition (2): Aarav (Solo); Maya (Duet) | Art Competition (1): Diya (Kids) | Total entry fees: ₹500"
  const segments = details.split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean)
  for (const rawSeg of segments) {
    const seg = rawSeg.replace(/^Add-ons:\s*/i, '').trim()
    if (/^(Family members:|Area:|Total entry fees:|Registration fee:|Fee:)/i.test(seg)) {
      continue
    }

    const structured = seg.match(/^([^(]+?)\s*\((\d+)\)\s*(?::\s*(.*))?$/)
    if (structured) {
      const labelPart = structured[1].trim()
      const count = Math.max(1, parseInt(structured[2], 10) || 1)
      const rest = (structured[3] || '').trim()
      const evKey = mapTextToEventKey(labelPart)
      if (evKey) {
        const evRequiresPay = SCAN_EVENT_MAP[evKey].paidPossible || hasPositiveFee(rest)
        const labels = parseEntryLabels(rest, count, `${labelPart.trim()}`)
        addEvent(evKey, count, labels, evRequiresPay)
        continue
      }
    }

    // Loose segment match for older/alternate formats (only inside Family Pass add-on segments)
    if (isFamilyPass) {
      for (const { key, regex } of EVENT_REGEX_MAP) {
        if (regex.test(seg)) {
          const countMatch = seg.match(/\((\d+)\)/)
          const count = countMatch?.[1] ? Math.max(1, parseInt(countMatch[1], 10) || 1) : 1
          const evRequiresPay = SCAN_EVENT_MAP[key].paidPossible || hasPositiveFee(seg)
          const colonIdx = seg.indexOf(':')
          const rest = colonIdx !== -1 ? seg.slice(colonIdx + 1) : ''
          const labels = parseEntryLabels(rest, count, SCAN_EVENT_MAP[key].shortLabel)
          addEvent(key, count, labels, evRequiresPay)
        }
      }
    }
  }

  return {
    isFamilyPass,
    familySize,
    isPaid,
    passHasFee,
    events,
  }
}

export type ScanEvaluation = {
  eventKey: ScanEventKey
  eventLabel: string
  mode: 'daily_family_quota' | 'once'
  todayIst: string
  eligible: boolean
  ineligibleReason?: string
  allowed: number
  used: number
  remaining: number
  totalAllDays: number
  labels: string[]
  usedLabels: string[]
  paymentPending: boolean
  isPaid: boolean
  isFamilyPass: boolean
  familySize: number
  relevantLogs: ScanLog[]
}

export function evaluateScanStatus(params: {
  app: ApplicationPayload
  eventKey: ScanEventKey
  logs: ScanLog[]
  todayIst?: string
}): ScanEvaluation {
  const { app, eventKey, logs } = params
  const todayIst = params.todayIst || getIstDateString()
  const config = SCAN_EVENT_MAP[eventKey]
  const ent = parsePassEntitlements(app)

  const eventLogs = logs
    .filter((l) => l.event_key === eventKey)
    .sort((a, b) => new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime())

  const admittedAllDays = eventLogs.filter((l) => l.status === 'admitted')
  const totalAllDays = admittedAllDays.reduce((sum, l) => sum + Math.max(1, Number(l.quantity) || 1), 0)

  if (eventKey === 'lucky_draw') {
    if (!ent.isFamilyPass) {
      return {
        eventKey,
        eventLabel: config.label,
        mode: config.mode,
        todayIst,
        eligible: false,
        ineligibleReason: 'Lucky Draw is only for Family Passes. Standalone event passes are not eligible.',
        allowed: 0,
        used: 0,
        remaining: 0,
        totalAllDays,
        labels: [],
        usedLabels: [],
        paymentPending: false,
        isPaid: ent.isPaid,
        isFamilyPass: false,
        familySize: 0,
        relevantLogs: eventLogs.slice(0, 10),
      }
    }

    const admittedToday = admittedAllDays.filter((l) => l.event_day === todayIst)
    const usedToday = admittedToday.reduce((sum, l) => sum + Math.max(1, Number(l.quantity) || 1), 0)
    const allowed = Math.max(1, ent.familySize)
    const remaining = Math.max(0, allowed - usedToday)

    return {
      eventKey,
      eventLabel: config.label,
      mode: config.mode,
      todayIst,
      eligible: true,
      allowed,
      used: usedToday,
      remaining,
      totalAllDays,
      labels: [],
      usedLabels: [],
      paymentPending: ent.passHasFee && !ent.isPaid,
      isPaid: ent.isPaid,
      isFamilyPass: true,
      familySize: allowed,
      relevantLogs: eventLogs.slice(0, 10),
    }
  }

  // Competition / activity one-time check-in per registered entry
  const evEnt = ent.events[eventKey]
  if (!evEnt) {
    return {
      eventKey,
      eventLabel: config.label,
      mode: config.mode,
      todayIst,
      eligible: false,
      ineligibleReason: `This pass is not registered for ${config.label}.`,
      allowed: 0,
      used: totalAllDays,
      remaining: 0,
      totalAllDays,
      labels: [],
      usedLabels: [],
      paymentPending: false,
      isPaid: ent.isPaid,
      isFamilyPass: ent.isFamilyPass,
      familySize: ent.familySize,
      relevantLogs: eventLogs.slice(0, 10),
    }
  }

  const usedLabels = admittedAllDays
    .map((l) => (l.entry_label || '').trim())
    .filter(Boolean)

  const remaining = Math.max(0, evEnt.allowed - totalAllDays)
  const paymentPending = (evEnt.requiresPayment || ent.passHasFee) && !ent.isPaid

  return {
    eventKey,
    eventLabel: config.label,
    mode: config.mode,
    todayIst,
    eligible: true,
    allowed: evEnt.allowed,
    used: totalAllDays,
    remaining,
    totalAllDays,
    labels: evEnt.labels,
    usedLabels,
    paymentPending,
    isPaid: ent.isPaid,
    isFamilyPass: ent.isFamilyPass,
    familySize: ent.familySize,
    relevantLogs: eventLogs.slice(0, 10),
  }
}
