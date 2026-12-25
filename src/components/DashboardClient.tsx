'use client'

import React, { useMemo, useRef, useState } from 'react'
import { ApplicationPayload } from '@/lib/supabase'
import {
  MessageCircle,
  Store,
  RefreshCw,
  LogOut,
  Search,
  CheckCircle2,
  Download,
  QrCode,
  ExternalLink,
  Filter,
  Sparkles,
  Users,
  Send,
  CreditCard,
  X,
  Loader2,
  Copy,
  Check,
  AlertCircle,
  Mail,
  History,
  Gift,
  Eye,
  EyeOff,
} from 'lucide-react'
import {
  BWC_BRIEFING_TEMPLATES,
  type BwcBriefingDeliveryStyle,
  type BwcBriefingKey,
  detectAllBwcBriefingKeys,
  extractFirstName,
  getBwcBriefingTemplate,
  getSuggestedBriefingSubject,
  renderBwcBriefingEmail,
} from '@/lib/bwc-briefing-templates'
import ScanLogsPanel from '@/components/ScanLogsPanel'
import {
  ScanLog,
  formatIstTime,
  getScanEventShortLabel,
  parsePassEntitlements,
} from '@/lib/scan-rules'

type FestivalFilter = 'all' | 'bwc' | 'lgf' | 'other'
type StatusFilter = 'all' | 'checked_in' | 'pending_checkin'

export function classifyFestival(app: ApplicationPayload): 'bwc' | 'lgf' | 'other' {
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
    cat.includes('little guwahati') ||
    kt === 'family pass' ||
    kt === 'activity registration' ||
    kt === 'school championship' ||
    kt === 'lgf stall'
  ) {
    return 'lgf'
  }

  return 'other'
}

function getOtherLabel(app: ApplicationPayload): string {
  const src = (app.source || '').toLowerCase()
  const cat = (app.category || '').toLowerCase()
  const tid = (app.ticket_id || '').toUpperCase()

  if (tid.startsWith('CT-') || src.includes('christmas') || cat.includes('christmas')) {
    return 'Christmas Town'
  }
  if (src.includes('-dd-') || cat.includes('discount dhamaka')) {
    return 'Discount Dhamaka'
  }
  return 'Other'
}

function formatDate(dateString: string) {
  if (!dateString) return '—'
  try {
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return dateString
  }
}

function extractSuggestedAmount(app: ApplicationPayload): string {
  const combined = `${app.stall_tier || ''} ${app.hero_dishes || ''}`
  const match = combined.match(/₹\s*([\d,]+)/)
  if (match && match[1]) {
    return match[1].replace(/,/g, '')
  }
  return ''
}

interface DashboardClientProps {
  applications: ApplicationPayload[]
  currentUserEmail: string | null
  initialFestival?: FestivalFilter
  initialScanLogs?: ScanLog[]
  initialTodayIst?: string
  scanLogsMissingTable?: boolean
}

export default function DashboardClient({
  applications,
  currentUserEmail,
  initialFestival = 'all',
  initialScanLogs = [],
  initialTodayIst = '',
  scanLogsMissingTable = false,
}: DashboardClientProps) {
  const [activeTab, setActiveTab] = useState<'registrations' | 'scans'>('registrations')
  const [scanLogs, setScanLogs] = useState<ScanLog[]>(initialScanLogs)
  const [todayIst, setTodayIst] = useState(initialTodayIst)
  const [missingScanTable, setMissingScanTable] = useState(scanLogsMissingTable)
  const [loadingScanLogs, setLoadingScanLogs] = useState(false)
  const [historyTarget, setHistoryTarget] = useState<ApplicationPayload | null>(null)

  const [festivalFilter, setFestivalFilter] = useState<FestivalFilter>(initialFestival)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // BWC Interakt WhatsApp actions state
  const [resendingKey, setResendingKey] = useState<string | null>(null)
  const [waFeedback, setWaFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [payLinkTarget, setPayLinkTarget] = useState<ApplicationPayload | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [payDescription, setPayDescription] = useState('')
  const [sendingPayLink, setSendingPayLink] = useState(false)
  const [payLinkError, setPayLinkError] = useState<string | null>(null)
  const [payLinkResult, setPayLinkResult] = useState<{
    url: string
    whatsappSent: boolean
    whatsappError?: string
    isMock?: boolean
  } | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  // Bulk Briefing Email modal state (send activity briefings by category)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkKey, setBulkKey] = useState<BwcBriefingKey>('art')
  const [bulkStyle, setBulkStyle] = useState<BwcBriefingDeliveryStyle>('primary')
  const [bulkSubjectBase, setBulkSubjectBase] = useState(
    getSuggestedBriefingSubject('art', 'primary')
  )
  const [bulkIncludeRegIdInSubject, setBulkIncludeRegIdInSubject] = useState(true)
  const [bulkSelectedEmails, setBulkSelectedEmails] = useState<Set<string>>(() => new Set())
  const [bulkRunning, setBulkRunning] = useState(false)
  const [bulkStatuses, setBulkStatuses] = useState<
    Record<string, { state: 'pending' | 'sending' | 'sent' | 'error'; error?: string }>
  >({})
  const [bulkProgress, setBulkProgress] = useState({ done: 0, total: 0, sent: 0, failed: 0 })
  const [bulkShowPreview, setBulkShowPreview] = useState(false)
  const [bulkNotice, setBulkNotice] = useState<string | null>(null)
  const [sentBriefingMap, setSentBriefingMap] = useState<Record<string, string>>(() => {
    if (typeof window === 'undefined') return {}
    try {
      const raw = window.localStorage.getItem('bwc_briefing_sent_v1')
      return raw ? (JSON.parse(raw) as Record<string, string>) : {}
    } catch {
      return {}
    }
  })
  const bulkStopRef = useRef(false)

  const EMAIL_SIMPLE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  const markBriefingSent = (email: string, key: BwcBriefingKey) => {
    const mapKey = `${email.trim().toLowerCase()}::${key}`
    setSentBriefingMap((prev) => {
      const next = { ...prev, [mapKey]: new Date().toISOString() }
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('bwc_briefing_sent_v1', JSON.stringify(next))
        } catch {}
      }
      return next
    })
  }

  const clearSentBriefingHistory = (key: BwcBriefingKey) => {
    setSentBriefingMap((prev) => {
      const next: Record<string, string> = {}
      const suffix = `::${key}`
      for (const [k, v] of Object.entries(prev)) {
        if (!k.endsWith(suffix)) next[k] = v
      }
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('bwc_briefing_sent_v1', JSON.stringify(next))
        } catch {}
      }
      return next
    })
  }

  const getBulkRecipients = (key: BwcBriefingKey) => {
    const seen = new Set<string>()
    const recipients: Array<{
      email: string
      normEmail: string
      firstName: string
      registrationId: string
      app: ApplicationPayload
      isFamilyAddon: boolean
    }> = []
    let skippedNoEmail = 0
    let duplicateCount = 0

    for (const app of applications) {
      if (classifyFestival(app) !== 'bwc') continue
      const keys = detectAllBwcBriefingKeys(app)
      if (!keys.includes(key)) continue

      const email = (app.email || '').trim()
      if (!email || !EMAIL_SIMPLE_RE.test(email)) {
        skippedNoEmail += 1
        continue
      }

      const normEmail = email.toLowerCase()
      if (seen.has(normEmail)) {
        duplicateCount += 1
        continue
      }
      seen.add(normEmail)

      const isFamilyAddon =
        app.source === 'bwc-pass' ||
        (app.category || '').toLowerCase() === 'bwc - family pass'

      recipients.push({
        email,
        normEmail,
        firstName: extractFirstName(app.contact_name || app.brand_name),
        registrationId: (app.ticket_id || '').trim() || 'Pending',
        app,
        isFamilyAddon,
      })
    }

    return { recipients, skippedNoEmail, duplicateCount }
  }

  const bulkData = useMemo(() => {
    if (!bulkOpen) return { recipients: [], skippedNoEmail: 0, duplicateCount: 0 }
    return getBulkRecipients(bulkKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulkOpen, bulkKey, applications])

  const buildDefaultSelection = (
    key: BwcBriefingKey,
    recipients: ReturnType<typeof getBulkRecipients>['recipients'],
    sentMap: Record<string, string>
  ) => {
    const next = new Set<string>()
    for (const r of recipients) {
      if (!sentMap[`${r.normEmail}::${key}`]) {
        next.add(r.normEmail)
      }
    }
    return next
  }

  const inferBulkKeyFromFilter = (): BwcBriefingKey => {
    const c = categoryFilter.toLowerCase()
    if (c.includes('dance')) return 'dance'
    if (c.includes('battle of the bands') || c.includes('band')) return 'band'
    if (c.includes('open mic')) return 'mic'
    if (c.includes('panja')) return 'panja'
    if (c.includes('photography')) return 'photography'
    if (c.includes('zumba')) return 'zumba'
    if (c.includes('creator')) return 'creator'
    if (c.includes('art')) return 'art'
    return 'art'
  }

  const openBulkModal = () => {
    const initialKey = inferBulkKeyFromFilter()
    const { recipients } = getBulkRecipients(initialKey)
    setBulkKey(initialKey)
    setBulkStyle('primary')
    setBulkSubjectBase(getSuggestedBriefingSubject(initialKey, 'primary'))
    setBulkIncludeRegIdInSubject(true)
    setBulkSelectedEmails(buildDefaultSelection(initialKey, recipients, sentBriefingMap))
    setBulkStatuses({})
    setBulkProgress({ done: 0, total: 0, sent: 0, failed: 0 })
    setBulkShowPreview(false)
    setBulkNotice(null)
    setBulkRunning(false)
    bulkStopRef.current = false
    setBulkOpen(true)
  }

  const handleBulkKeyChange = (nextKey: BwcBriefingKey) => {
    const { recipients } = getBulkRecipients(nextKey)
    setBulkKey(nextKey)
    setBulkSubjectBase(getSuggestedBriefingSubject(nextKey, bulkStyle))
    setBulkSelectedEmails(buildDefaultSelection(nextKey, recipients, sentBriefingMap))
    setBulkStatuses({})
    setBulkProgress({ done: 0, total: 0, sent: 0, failed: 0 })
    setBulkNotice(null)
  }

  const handleBulkStyleChange = (nextStyle: BwcBriefingDeliveryStyle) => {
    setBulkStyle(nextStyle)
    setBulkSubjectBase(getSuggestedBriefingSubject(bulkKey, nextStyle))
  }

  const toggleBulkRecipient = (normEmail: string) => {
    setBulkSelectedEmails((prev) => {
      const next = new Set(prev)
      if (next.has(normEmail)) next.delete(normEmail)
      else next.add(normEmail)
      return next
    })
  }

  const bulkSubjectForRecipient = (registrationId: string) => {
    const base = bulkSubjectBase.trim() || getSuggestedBriefingSubject(bulkKey, bulkStyle)
    if (
      bulkIncludeRegIdInSubject &&
      bulkStyle === 'primary' &&
      registrationId &&
      registrationId.toLowerCase() !== 'pending' &&
      !base.includes(registrationId)
    ) {
      return `${base} [${registrationId}]`
    }
    return base
  }

  const bulkSampleRecipient = useMemo(() => {
    return (
      bulkData.recipients.find((r) => bulkSelectedEmails.has(r.normEmail)) ||
      bulkData.recipients[0] ||
      null
    )
  }, [bulkData.recipients, bulkSelectedEmails])

  const bulkPreviewHtml = useMemo(() => {
    if (!bulkOpen || !bulkShowPreview) return ''
    const firstName = bulkSampleRecipient?.firstName || 'Amlan'
    const regId = bulkSampleRecipient?.registrationId || 'BWC-1001'
    return renderBwcBriefingEmail({
      key: bulkKey,
      firstName,
      registrationId: regId,
      subjectOverride: bulkSubjectForRecipient(regId),
      deliveryStyle: bulkStyle,
    }).html
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    bulkOpen,
    bulkShowPreview,
    bulkKey,
    bulkStyle,
    bulkSubjectBase,
    bulkIncludeRegIdInSubject,
    bulkSampleRecipient,
  ])

  const handleSendBulkBriefings = async () => {
    const targets = bulkData.recipients.filter((r) => bulkSelectedEmails.has(r.normEmail))
    if (targets.length === 0 || bulkRunning) return

    bulkStopRef.current = false
    setBulkRunning(true)
    setBulkNotice(null)
    setBulkProgress({ done: 0, total: targets.length, sent: 0, failed: 0 })

    const initStatuses: Record<
      string,
      { state: 'pending' | 'sending' | 'sent' | 'error'; error?: string }
    > = {}
    for (const t of targets) {
      initStatuses[t.normEmail] = { state: 'pending' }
    }
    setBulkStatuses(initStatuses)

    let sent = 0
    let failed = 0
    let done = 0
    let stopped = false

    for (let i = 0; i < targets.length; i++) {
      if (bulkStopRef.current) {
        stopped = true
        break
      }

      const target = targets[i]
      setBulkStatuses((prev) => ({
        ...prev,
        [target.normEmail]: { state: 'sending' },
      }))

      try {
        const res = await fetch('/api/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'briefing',
            to: target.email,
            application: target.app,
            templateKey: bulkKey,
            firstName: target.firstName,
            registrationId: target.registrationId,
            subject: bulkSubjectForRecipient(target.registrationId),
            deliveryStyle: bulkStyle,
          }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || !data.success) {
          failed += 1
          setBulkStatuses((prev) => ({
            ...prev,
            [target.normEmail]: {
              state: 'error',
              error: data.error || 'Failed to send',
            },
          }))
        } else {
          sent += 1
          markBriefingSent(target.normEmail, bulkKey)
          setBulkSelectedEmails((prev) => {
            const next = new Set(prev)
            next.delete(target.normEmail)
            return next
          })
          setBulkStatuses((prev) => ({
            ...prev,
            [target.normEmail]: { state: 'sent' },
          }))
        }
      } catch {
        failed += 1
        setBulkStatuses((prev) => ({
          ...prev,
          [target.normEmail]: { state: 'error', error: 'Network error' },
        }))
      }

      done += 1
      setBulkProgress({ done, total: targets.length, sent, failed })

      // Stay comfortably within Resend's per-second rate limit
      if (i < targets.length - 1 && !bulkStopRef.current) {
        await new Promise((resolve) => setTimeout(resolve, 650))
      }
    }

    setBulkRunning(false)
    const label = getBwcBriefingTemplate(bulkKey).label
    const summary = stopped
      ? `Stopped after ${done}/${targets.length}. Sent: ${sent}, Failed: ${failed}.`
      : `Finished ${label} briefing: ${sent} sent, ${failed} failed (of ${targets.length}).`
    setBulkNotice(summary)
    setWaFeedback({
      type: failed > 0 && sent === 0 ? 'error' : 'success',
      text: summary,
    })
  }

  // Admin Email modal state (Resend Pass, Activity Briefing & Custom Email)
  const [emailTarget, setEmailTarget] = useState<ApplicationPayload | null>(null)
  const [emailMode, setEmailMode] = useState<'resend_pass' | 'briefing' | 'custom'>('resend_pass')
  const [emailTo, setEmailTo] = useState('')
  const [emailSubject, setEmailSubject] = useState('')
  const [emailMessage, setEmailMessage] = useState('')
  const [emailIncludePassLink, setEmailIncludePassLink] = useState(true)
  const [briefingKey, setBriefingKey] = useState<BwcBriefingKey>('art')
  const [briefingDeliveryStyle, setBriefingDeliveryStyle] =
    useState<BwcBriefingDeliveryStyle>('primary')
  const [briefingFirstName, setBriefingFirstName] = useState('')
  const [briefingRegId, setBriefingRegId] = useState('')
  const [briefingSubject, setBriefingSubject] = useState(
    getSuggestedBriefingSubject('art', 'primary')
  )
  const [detectedBriefings, setDetectedBriefings] = useState<BwcBriefingKey[]>([])
  const [showBriefingPreview, setShowBriefingPreview] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null)

  const refreshScanLogs = async () => {
    setLoadingScanLogs(true)
    try {
      const res = await fetch('/api/scan-logs')
      const data = await res.json().catch(() => ({}))
      if (res.ok && Array.isArray(data.logs)) {
        setScanLogs(data.logs)
        if (data.todayIst) setTodayIst(data.todayIst)
        setMissingScanTable(Boolean(data.missingTable))
      }
    } catch {}
    finally {
      setLoadingScanLogs(false)
    }
  }

  // Group scan logs by normalized ticket_id for fast per-row badges & history modal
  const scanLogsByTicket = useMemo(() => {
    const map = new Map<string, ScanLog[]>()
    for (const log of scanLogs) {
      const key = (log.ticket_id || '').trim().toLowerCase()
      if (!key) continue
      const existing = map.get(key)
      if (existing) existing.push(log)
      else map.set(key, [log])
    }
    return map
  }, [scanLogs])

  const getTicketLogs = (app: ApplicationPayload): ScanLog[] => {
    const tid = (app.ticket_id || '').trim().toLowerCase()
    const id = app.id ? String(app.id).trim().toLowerCase() : ''
    const byTid = tid ? scanLogsByTicket.get(tid) || [] : []
    const byId = id && id !== tid ? scanLogsByTicket.get(id) || [] : []
    return [...byTid, ...byId].sort(
      (a, b) => new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime()
    )
  }

  // Counts per festival
  const counts = useMemo(() => {
    let bwc = 0
    let lgf = 0
    let other = 0
    let checkedIn = 0

    for (const app of applications) {
      const fest = classifyFestival(app)
      if (fest === 'bwc') bwc++
      else if (fest === 'lgf') lgf++
      else other++

      if (app.checked_in) checkedIn++
    }

    return { all: applications.length, bwc, lgf, other, checkedIn }
  }, [applications])

  // Distinct clean registration types available in the currently chosen festival
  const availableTypes = useMemo(() => {
    const set = new Set<string>()
    for (const app of applications) {
      if (festivalFilter !== 'all' && classifyFestival(app) !== festivalFilter) {
        continue
      }
      const label = (app.category || app.kitchen_type || '').trim()
      if (label) set.add(label)
    }
    return Array.from(set).sort()
  }, [applications, festivalFilter])

  // Match both direct event registrations and Family Passes that selected the event as an add-on
  const matchesCategory = (app: ApplicationPayload, selected: string) => {
    const label = (app.category || app.kitchen_type || '').trim()
    if (label === selected) return true

    const isFamilyPass =
      app.source === 'bwc-pass' || label.toLowerCase() === 'bwc - family pass'
    if (!isFamilyPass) return false

    const sel = selected.toLowerCase()
    const details = `${app.hero_dishes || ''} ${app.additional_notes || ''}`.toLowerCase()
    if (!details) return false

    if (sel.includes('zumba')) return details.includes('zumba')
    if (sel.includes('dance')) return details.includes('dance')
    if (sel.includes('art')) return details.includes('art competition') || /\bart\b/.test(details)
    if (sel.includes('open mic')) return details.includes('open mic')
    if (sel.includes('panja')) return details.includes('panja')
    if (sel.includes('photography')) return details.includes('photography')
    if (sel.includes('creator')) return details.includes('creator challenge') || details.includes('creator')
    if (sel.includes('battle of the bands')) return details.includes('battle of the bands')
    return false
  }

  // Filtered list
  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return applications.filter((app) => {
      if (festivalFilter !== 'all' && classifyFestival(app) !== festivalFilter) {
        return false
      }
      if (statusFilter === 'checked_in' && !app.checked_in) return false
      if (statusFilter === 'pending_checkin' && app.checked_in) return false
      if (categoryFilter !== 'all' && !matchesCategory(app, categoryFilter)) {
        return false
      }
      if (q) {
        const haystack = [
          app.brand_name,
          app.contact_name,
          app.email,
          app.whatsapp_number,
          app.ticket_id,
          app.category,
          app.kitchen_type,
          app.hero_dishes,
          app.location_area,
          app.additional_notes,
          app.source,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [applications, festivalFilter, statusFilter, categoryFilter, searchQuery])

  const handleFestivalSelect = (next: FestivalFilter) => {
    setFestivalFilter(next)
    setCategoryFilter('all')
    if (typeof window !== 'undefined' && window.history.replaceState) {
      const url = new URL(window.location.href)
      if (next === 'all') url.searchParams.delete('festival')
      else url.searchParams.set('festival', next)
      window.history.replaceState(null, '', url.toString())
    }
  }

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Festival',
      'Ticket ID',
      'Checked In',
      'Brand / Entry',
      'Contact Name',
      'WhatsApp',
      'Email',
      'Category',
      'Tier / Fee',
      'Details',
      'Area',
      'Source',
      'Notes',
    ]

    const escapeCsv = (val: unknown) => {
      const str = String(val ?? '').replace(/\r?\n/g, ' ')
      return `"${str.replace(/"/g, '""')}"`
    }

    const rows = filteredApps.map((app) => {
      const fest = classifyFestival(app)
      const festName =
        fest === 'bwc'
          ? 'Brahmaputra Winter Carnival'
          : fest === 'lgf'
          ? 'Little Guwahati Festival'
          : getOtherLabel(app)
      return [
        formatDate(app.created_at || ''),
        festName,
        app.ticket_id || '',
        app.checked_in ? 'Yes' : 'No',
        app.brand_name,
        app.contact_name,
        app.whatsapp_number,
        app.email || '',
        app.category,
        app.stall_tier,
        app.hero_dishes,
        app.location_area || '',
        app.source || '',
        app.additional_notes || '',
      ]
        .map(escapeCsv)
        .join(',')
    })

    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const dateTag = new Date().toISOString().slice(0, 10)
    a.download = `citymela-${festivalFilter}-${dateTag}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleResendBwcPass = async (app: ApplicationPayload, rowKey: string) => {
    setWaFeedback(null)
    setResendingKey(rowKey)
    try {
      const res = await fetch('/api/whatsapp/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ application: app }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setWaFeedback({
          type: 'error',
          text: `Failed to send WhatsApp pass to ${app.contact_name}: ${
            data.error || 'Interakt error'
          }`,
        })
      } else {
        setWaFeedback({
          type: 'success',
          text: `BWC pass (${data.ticket_id}) sent on WhatsApp to +91 ${app.whatsapp_number} via Interakt.`,
        })
      }
    } catch {
      setWaFeedback({
        type: 'error',
        text: `Network error sending WhatsApp pass to ${app.contact_name}.`,
      })
    } finally {
      setResendingKey(null)
    }
  }

  const openPayLinkModal = (app: ApplicationPayload) => {
    setPayLinkTarget(app)
    setPayAmount(extractSuggestedAmount(app))
    const cat =
      app.category?.replace(/^BWC\s*-\s*/i, '').trim() ||
      'Brahmaputra Winter Carnival'
    setPayDescription(`Brahmaputra Winter Carnival · ${cat}`)
    setPayLinkError(null)
    setPayLinkResult(null)
    setCopiedLink(false)
  }

  const handleCreateAndSendPayLink = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payLinkTarget) return
    const amt = Math.round(Number(payAmount))
    if (!Number.isFinite(amt) || amt < 1) {
      setPayLinkError('Please enter a valid amount in ₹ (minimum ₹1).')
      return
    }

    setSendingPayLink(true)
    setPayLinkError(null)
    setPayLinkResult(null)

    try {
      const res = await fetch('/api/payment/create-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          application: payLinkTarget,
          amount: amt,
          description: payDescription.trim() || undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setPayLinkError(data.error || 'Could not create payment link.')
      } else {
        setPayLinkResult({
          url: data.paymentLinkUrl,
          whatsappSent: Boolean(data.whatsappSent),
          whatsappError: data.whatsappError,
          isMock: Boolean(data.isMock),
        })
      }
    } catch {
      setPayLinkError('Network error while creating payment link.')
    } finally {
      setSendingPayLink(false)
    }
  }

  const getFestivalTitle = (app: ApplicationPayload) => {
    const fest = classifyFestival(app)
    return fest === 'bwc'
      ? 'Brahmaputra Winter Carnival'
      : fest === 'lgf'
      ? 'Little Guwahati Festival'
      : getOtherLabel(app)
  }

  const openEmailModal = (app: ApplicationPayload) => {
    const festTitle = getFestivalTitle(app)
    const detected = detectAllBwcBriefingKeys(app)
    const initialKey: BwcBriefingKey = detected[0] || 'art'
    setEmailTarget(app)
    setEmailMode('resend_pass')
    setEmailTo((app.email || '').trim())
    setEmailSubject(
      app.ticket_id
        ? `Update regarding your ${festTitle} registration (${app.ticket_id})`
        : `Update regarding your ${festTitle} registration`
    )
    setEmailMessage('')
    setEmailIncludePassLink(Boolean(app.ticket_id))
    const initialRegId = (app.ticket_id || '').trim()
    setDetectedBriefings(detected)
    setBriefingKey(initialKey)
    setBriefingDeliveryStyle('primary')
    setBriefingFirstName(extractFirstName(app.contact_name || app.brand_name))
    setBriefingRegId(initialRegId)
    setBriefingSubject(getSuggestedBriefingSubject(initialKey, 'primary', initialRegId))
    setShowBriefingPreview(false)
    setEmailError(null)
    setEmailSuccess(null)
  }

  const handleSelectBriefingTemplate = (nextKey: BwcBriefingKey) => {
    setBriefingKey(nextKey)
    setBriefingSubject(
      getSuggestedBriefingSubject(nextKey, briefingDeliveryStyle, briefingRegId)
    )
    setEmailError(null)
    setEmailSuccess(null)
  }

  const handleSelectBriefingStyle = (nextStyle: BwcBriefingDeliveryStyle) => {
    setBriefingDeliveryStyle(nextStyle)
    setBriefingSubject(getSuggestedBriefingSubject(briefingKey, nextStyle, briefingRegId))
    setEmailError(null)
    setEmailSuccess(null)
  }

  const briefingPreviewHtml = useMemo(() => {
    if (!emailTarget || emailMode !== 'briefing' || !showBriefingPreview) return ''
    return renderBwcBriefingEmail({
      key: briefingKey,
      firstName: briefingFirstName,
      registrationId: briefingRegId,
      subjectOverride: briefingSubject,
      deliveryStyle: briefingDeliveryStyle,
    }).html
  }, [
    emailTarget,
    emailMode,
    showBriefingPreview,
    briefingKey,
    briefingFirstName,
    briefingRegId,
    briefingSubject,
    briefingDeliveryStyle,
  ])

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailTarget) return

    const recipient = emailTo.trim()
    if (!recipient) {
      setEmailError('Please enter a recipient email address.')
      return
    }

    if (emailMode === 'custom' && (!emailSubject.trim() || !emailMessage.trim())) {
      setEmailError('Please enter both a subject and a message.')
      return
    }

    if (emailMode === 'briefing' && !briefingSubject.trim()) {
      setEmailError('Please enter an email subject.')
      return
    }

    setSendingEmail(true)
    setEmailError(null)
    setEmailSuccess(null)

    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          emailMode === 'briefing'
            ? {
                mode: 'briefing',
                to: recipient,
                application: emailTarget,
                templateKey: briefingKey,
                firstName: briefingFirstName.trim() || undefined,
                registrationId: briefingRegId.trim() || undefined,
                subject: briefingSubject.trim() || undefined,
                deliveryStyle: briefingDeliveryStyle,
              }
            : {
                mode: emailMode,
                to: recipient,
                application: emailTarget,
                subject: emailMode === 'custom' ? emailSubject.trim() : undefined,
                message: emailMode === 'custom' ? emailMessage.trim() : undefined,
                includePassLink: emailMode === 'custom' ? emailIncludePassLink : undefined,
                festivalName: getFestivalTitle(emailTarget),
              }
        ),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        const errMsg = data.error || 'Failed to send email.'
        setEmailError(errMsg)
      } else {
        const okMsg =
          emailMode === 'resend_pass'
            ? data.totalCount > 1
              ? `Pass & confirmation bundle (${data.sentCount}/${data.totalCount} emails) sent to ${data.to}.${data.warning ? ` Note: ${data.warning}` : ''}`
              : `Pass confirmation email sent to ${data.to}.`
            : emailMode === 'briefing'
            ? `${getBwcBriefingTemplate(briefingKey).label} briefing sent to ${data.to}.`
            : `Custom email sent to ${data.to}.`
        setEmailSuccess(okMsg)
        setWaFeedback({ type: 'success', text: okMsg })
        if (emailMode === 'briefing') {
          markBriefingSent(recipient, briefingKey)
        }
      }
    } catch {
      setEmailError('Network error while sending email.')
    } finally {
      setSendingEmail(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-[#141210] text-[#F7ECEF] p-4 md:p-8"
      style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
    >
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-[#1d1a17] border border-[#2a2622] rounded-3xl p-6 shadow-xl">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-widest bg-[#FFD400] text-[#111] px-3 py-1 rounded-full">
                City Mela Admin
              </span>
              <span className="text-xs text-[#a39b8f] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#22c55e] inline-block"></span>
                Live Submissions
              </span>
            </div>
            <h1 className="font-extrabold text-3xl md:text-4xl text-white mt-2 tracking-tight">
              Registrations &amp; Space Enquiries
            </h1>
            <p className="text-sm text-[#a39b8f] mt-1">
              Filter by festival to inspect passes, competition entries, stall bookings, and check-ins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {currentUserEmail && (
              <span className="text-xs bg-[#2a2622] text-[#d8d2c8] px-3.5 py-2 rounded-full border border-[#38332e]">
                Signed in: <strong className="text-white">{currentUserEmail}</strong>
              </span>
            )}
            <a
              href="/verify"
              className="inline-flex items-center gap-2 bg-[#FFD400] hover:bg-[#e6bf00] text-[#111] px-4 py-2.5 rounded-full text-sm font-bold transition shadow-md"
            >
              <QrCode className="w-4 h-4" />
              Gate Scanner
            </a>
            <a
              href="/dashboard"
              className="inline-flex items-center gap-2 bg-[#2a2622] hover:bg-[#38332e] text-[#d8d2c8] px-4 py-2.5 rounded-full text-sm font-semibold transition"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </a>
            <a
              href="/"
              className="inline-flex items-center gap-2 bg-[#2a2622] hover:bg-[#38332e] text-[#d8d2c8] px-4 py-2.5 rounded-full text-sm font-semibold transition"
            >
              ← Landing Page
            </a>
            <form action="/auth/signout" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 bg-[#2a2622] hover:bg-red-500/20 hover:text-red-400 text-[#d8d2c8] px-4 py-2.5 rounded-full text-sm font-semibold transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </form>
          </div>
        </header>

        {/* Top View Switcher: Registrations vs Scan Logs & Lucky Draw */}
        <div className="inline-flex items-center gap-1.5 bg-[#1d1a17] p-1.5 rounded-2xl border border-[#2a2622]">
          <button
            type="button"
            onClick={() => setActiveTab('registrations')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer inline-flex items-center gap-2 ${
              activeTab === 'registrations'
                ? 'bg-[#FFD400] text-[#111] shadow'
                : 'text-[#a39b8f] hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            Registrations
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] ${
                activeTab === 'registrations' ? 'bg-[#111]/15 text-[#111]' : 'bg-[#2a2622] text-[#d8d2c8]'
              }`}
            >
              {counts.all}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('scans')
              if (scanLogs.length === 0) refreshScanLogs()
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer inline-flex items-center gap-2 ${
              activeTab === 'scans'
                ? 'bg-[#FFD400] text-[#111] shadow'
                : 'text-[#a39b8f] hover:text-white'
            }`}
          >
            <Gift className="w-4 h-4" />
            Scan Logs &amp; Lucky Draw
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] ${
                activeTab === 'scans' ? 'bg-[#111]/15 text-[#111]' : 'bg-[#2a2622] text-[#d8d2c8]'
              }`}
            >
              {scanLogs.length}
            </span>
          </button>
        </div>

        {activeTab === 'scans' ? (
          <ScanLogsPanel
            logs={scanLogs}
            applications={applications}
            todayIst={todayIst}
            missingTable={missingScanTable}
            loading={loadingScanLogs}
            onRefresh={refreshScanLogs}
          />
        ) : (
        <>
        {/* Interactive Festival Summary Cards (Click to Filter) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => handleFestivalSelect('all')}
            className={`text-left rounded-2xl p-5 border transition cursor-pointer flex items-center justify-between ${
              festivalFilter === 'all'
                ? 'bg-[#26211c] border-[#FFD400] shadow-lg shadow-[#FFD400]/5'
                : 'bg-[#1d1a17] border-[#2a2622] hover:border-[#3d3730]'
            }`}
          >
            <div>
              <span className="text-xs text-[#a39b8f] uppercase tracking-wider font-semibold">
                All Festivals
              </span>
              <div className="text-3xl font-extrabold text-white mt-1">{counts.all}</div>
              <span className="text-[11px] text-[#a39b8f]">Total records</span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#FFD400]/15 text-[#FFD400] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleFestivalSelect('bwc')}
            className={`text-left rounded-2xl p-5 border transition cursor-pointer flex items-center justify-between ${
              festivalFilter === 'bwc'
                ? 'bg-[#2b2113] border-[#E8B85D] shadow-lg shadow-[#A8741A]/10'
                : 'bg-[#1d1a17] border-[#2a2622] hover:border-[#A8741A]/60'
            }`}
          >
            <div>
              <span className="text-xs text-[#E8B85D] uppercase tracking-wider font-semibold">
                Brahmaputra Winter Carnival
              </span>
              <div className="text-3xl font-extrabold text-white mt-1">{counts.bwc}</div>
              <span className="text-[11px] text-[#a39b8f]">28 Dec – 3 Jan</span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#A8741A]/25 text-[#E8B85D] flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleFestivalSelect('lgf')}
            className={`text-left rounded-2xl p-5 border transition cursor-pointer flex items-center justify-between ${
              festivalFilter === 'lgf'
                ? 'bg-[#2a2415] border-[#FFC93C] shadow-lg shadow-[#FFC93C]/10'
                : 'bg-[#1d1a17] border-[#2a2622] hover:border-[#FFC93C]/50'
            }`}
          >
            <div>
              <span className="text-xs text-[#FFC93C] uppercase tracking-wider font-semibold">
                Little Guwahati Festival
              </span>
              <div className="text-3xl font-extrabold text-white mt-1">{counts.lgf}</div>
              <span className="text-[11px] text-[#a39b8f]">14–15 Nov</span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#FFC93C]/15 text-[#FFC93C] flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setStatusFilter((prev) => (prev === 'checked_in' ? 'all' : 'checked_in'))
            }
            className={`text-left rounded-2xl p-5 border transition cursor-pointer flex items-center justify-between ${
              statusFilter === 'checked_in'
                ? 'bg-[#14261c] border-[#22c55e] shadow-lg shadow-[#22c55e]/10'
                : 'bg-[#1d1a17] border-[#2a2622] hover:border-[#22c55e]/50'
            }`}
          >
            <div>
              <span className="text-xs text-[#4ADE80] uppercase tracking-wider font-semibold">
                Checked In at Gate
              </span>
              <div className="text-3xl font-extrabold text-white mt-1">{counts.checkedIn}</div>
              <span className="text-[11px] text-[#a39b8f]">
                {statusFilter === 'checked_in' ? 'Showing checked-in only' : 'Click to filter gate scans'}
              </span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#22c55e]/15 text-[#22c55e] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </button>
        </div>

        {/* Main Table Card with Filter Toolbar */}
        <div className="bg-[#1d1a17] border border-[#2a2622] rounded-3xl shadow-xl overflow-hidden">
          {/* Festival Tab Switcher & Toolbar */}
          <div className="p-5 md:p-6 border-b border-[#2a2622] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Primary Festival Pills */}
              <div
                role="tablist"
                aria-label="Filter submissions by festival"
                className="inline-flex flex-wrap items-center gap-1.5 bg-[#141210] p-1.5 rounded-2xl border border-[#2a2622]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={festivalFilter === 'all'}
                  onClick={() => handleFestivalSelect('all')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-2 ${
                    festivalFilter === 'all'
                      ? 'bg-[#FFD400] text-[#111] shadow'
                      : 'text-[#a39b8f] hover:text-white hover:bg-[#24201c]'
                  }`}
                >
                  <span>All Festivals</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] ${
                      festivalFilter === 'all' ? 'bg-[#111]/15 text-[#111]' : 'bg-[#2a2622] text-[#d8d2c8]'
                    }`}
                  >
                    {counts.all}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={festivalFilter === 'bwc'}
                  onClick={() => handleFestivalSelect('bwc')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-2 ${
                    festivalFilter === 'bwc'
                      ? 'bg-[#A8741A] text-[#FAF6EE] shadow'
                      : 'text-[#a39b8f] hover:text-white hover:bg-[#24201c]'
                  }`}
                >
                  <span>Brahmaputra Winter Carnival</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] ${
                      festivalFilter === 'bwc' ? 'bg-black/25 text-white' : 'bg-[#2a2622] text-[#E8B85D]'
                    }`}
                  >
                    {counts.bwc}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={festivalFilter === 'lgf'}
                  onClick={() => handleFestivalSelect('lgf')}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-2 ${
                    festivalFilter === 'lgf'
                      ? 'bg-[#FFC93C] text-[#1A0F0C] shadow'
                      : 'text-[#a39b8f] hover:text-white hover:bg-[#24201c]'
                  }`}
                >
                  <span>Little Guwahati Festival</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] ${
                      festivalFilter === 'lgf' ? 'bg-black/15 text-[#1A0F0C]' : 'bg-[#2a2622] text-[#FFC93C]'
                    }`}
                  >
                    {counts.lgf}
                  </span>
                </button>

                {counts.other > 0 && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={festivalFilter === 'other'}
                    onClick={() => handleFestivalSelect('other')}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-2 ${
                      festivalFilter === 'other'
                        ? 'bg-[#38332e] text-white shadow'
                        : 'text-[#a39b8f] hover:text-white hover:bg-[#24201c]'
                    }`}
                  >
                    <span>Other / Archived</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#2a2622] text-[#a39b8f]">
                      {counts.other}
                    </span>
                  </button>
                )}
              </div>

              {/* Export, Bulk Briefing & Result Count */}
              <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
                <span className="text-xs text-[#a39b8f] font-medium">
                  Showing <strong className="text-white">{filteredApps.length}</strong> of{' '}
                  {applications.length}
                </span>
                <button
                  type="button"
                  onClick={openBulkModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#A8741A]/25 hover:bg-[#A8741A]/40 text-xs font-bold text-[#E8B85D] border border-[#A8741A]/60 transition cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Bulk Briefing
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredApps.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2a2622] hover:bg-[#38332e] disabled:opacity-40 text-xs font-bold text-[#F7ECEF] border border-[#38332e] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#FFD400]" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Search + Category + Status Controls */}
            {waFeedback && (
              <div
                role="status"
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-xs font-semibold border ${
                  waFeedback.type === 'success'
                    ? 'bg-[#16A34A]/15 border-[#16A34A]/40 text-[#86efac]'
                    : 'bg-red-500/15 border-red-500/40 text-red-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  {waFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{waFeedback.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWaFeedback(null)}
                  className="text-current opacity-70 hover:opacity-100 cursor-pointer"
                  aria-label="Dismiss message"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6 relative">
                <Search className="w-4 h-4 text-[#a39b8f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, brand, pass ID (BWC- / LGF-), phone, or email…"
                  className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#FFD400] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#78716c] outline-none transition"
                />
              </div>

              <div className="md:col-span-3 relative">
                <Filter className="w-3.5 h-3.5 text-[#a39b8f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#FFD400] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white outline-none transition cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  {availableTypes.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filter by check-in status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                  className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#FFD400] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none transition cursor-pointer"
                >
                  <option value="all">All Check-in Status</option>
                  <option value="checked_in">Checked In Only</option>
                  <option value="pending_checkin">Not Checked In</option>
                </select>
              </div>
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-[#24201c] text-[#a39b8f] border-b border-[#2a2622]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Date &amp; Time</th>
                  <th className="px-5 py-3.5 font-semibold">Festival &amp; Type</th>
                  <th className="px-5 py-3.5 font-semibold">Applicant / Brand</th>
                  <th className="px-5 py-3.5 font-semibold">Contact</th>
                  <th className="px-5 py-3.5 font-semibold">Details</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2a2622]">
                {filteredApps.length > 0 ? (
                  filteredApps.map((app: ApplicationPayload, idx: number) => {
                    const fest = classifyFestival(app)
                    const festTitle =
                      fest === 'bwc'
                        ? 'Brahmaputra Winter Carnival'
                        : fest === 'lgf'
                        ? 'Little Guwahati Festival'
                        : getOtherLabel(app)
                    const waText = `Hi ${app.contact_name}, contacting you regarding your ${festTitle} registration (${app.ticket_id || app.brand_name}).`
                    const waUrl = `https://wa.me/91${app.whatsapp_number}?text=${encodeURIComponent(
                      waText
                    )}`

                    return (
                      <tr
                        key={`${app.id || ''}_${app.ticket_id || ''}_${idx}`}
                        className="hover:bg-[#25211d] transition-colors align-top"
                      >
                        {/* Date */}
                        <td className="px-5 py-4 text-[#a39b8f] whitespace-nowrap text-xs">
                          {formatDate(app.created_at || '')}
                        </td>

                        {/* Festival & Category */}
                        <td className="px-5 py-4 space-y-1.5">
                          <div>
                            {fest === 'bwc' && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#A8741A]/25 text-[#E8B85D] border border-[#A8741A]/50">
                                Brahmaputra Winter Carnival
                              </span>
                            )}
                            {fest === 'lgf' && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFC93C]/20 text-[#FFC93C] border border-[#FFC93C]/40">
                                Little Guwahati Festival
                              </span>
                            )}
                            {fest === 'other' && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2a2622] text-[#a39b8f] border border-[#38332e]">
                                {getOtherLabel(app)}
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-[#e7e5e4]">
                            {app.category || app.kitchen_type}
                          </div>
                          {app.stall_tier && app.stall_tier !== 'Standard' && (
                            <div className="text-[11px] text-[#a39b8f]">
                              Tier: <span className="text-[#d8d2c8]">{app.stall_tier}</span>
                            </div>
                          )}
                        </td>

                        {/* Brand / Ticket */}
                        <td className="px-5 py-4">
                          <div className="font-bold text-white text-sm sm:text-base">
                            {app.brand_name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {app.ticket_id && (
                              <span className="px-2 py-0.5 rounded bg-[#2a2622] text-[#FFD400] font-mono text-[11px] font-bold border border-[#38332e]">
                                {app.ticket_id}
                              </span>
                            )}
                            {app.checked_in && (
                              <span className="px-2 py-0.5 rounded bg-[#16A34A]/20 text-[#22c55e] text-[10px] font-bold border border-[#16A34A]/40">
                                ✓ Checked In
                              </span>
                            )}
                            {(() => {
                              const tLogs = getTicketLogs(app)
                              const admitted = tLogs.filter((l) => l.status === 'admitted')
                              if (tLogs.length === 0) return null
                              const ent = parsePassEntitlements(app)
                              const ldToday = admitted
                                .filter((l) => l.event_key === 'lucky_draw' && l.event_day === todayIst)
                                .reduce((sum, l) => sum + (Number(l.quantity) || 1), 0)
                              const compCount = admitted
                                .filter((l) => l.event_key !== 'lucky_draw')
                                .reduce((sum, l) => sum + (Number(l.quantity) || 1), 0)
                              return (
                                <button
                                  type="button"
                                  onClick={() => setHistoryTarget(app)}
                                  title="Click to view full scan history"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFD400]/15 text-[#FFD400] border border-[#FFD400]/35 text-[10px] font-bold cursor-pointer hover:bg-[#FFD400]/25"
                                >
                                  <History className="w-2.5 h-2.5" />
                                  {ent.isFamilyPass && ldToday > 0
                                    ? `LD ${ldToday}/${ent.familySize} today`
                                    : compCount > 0
                                    ? `${compCount} event in`
                                    : `${tLogs.length} scans`}
                                </button>
                              )
                            })()}
                          </div>
                          {app.instagram_handle && (
                            <div className="text-[#FFD400] text-xs mt-1">
                              {app.instagram_handle}
                            </div>
                          )}
                        </td>

                        {/* Contact */}
                        <td className="px-5 py-4">
                          <div className="font-semibold text-white">{app.contact_name}</div>
                          <div className="text-xs text-[#a39b8f] mt-0.5 font-mono">
                            +91 {app.whatsapp_number}
                          </div>
                          {app.email && (
                            <div className="text-xs text-[#E8B85D]/90 mt-0.5 break-all max-w-[200px]">
                              {app.email}
                            </div>
                          )}
                          {app.location_area && (
                            <div className="text-[11px] text-[#78716c] mt-0.5">
                              {app.location_area}
                            </div>
                          )}
                        </td>

                        {/* Details */}
                        <td className="px-5 py-4 max-w-xs">
                          {app.hero_dishes && app.hero_dishes !== 'Space & Stall Enquiry' && (
                            <div className="text-xs text-[#e7e5e4] leading-relaxed break-words">
                              {app.hero_dishes}
                            </div>
                          )}
                          {app.additional_notes && (
                            <div className="text-[11px] text-[#a39b8f] mt-1 break-words">
                              {app.additional_notes}
                            </div>
                          )}
                          {!app.hero_dishes && !app.additional_notes && (
                            <span className="text-xs text-[#78716c]">—</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                            {fest === 'bwc' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleResendBwcPass(
                                      app,
                                      `${app.id || ''}_${app.ticket_id || ''}_${idx}`
                                    )
                                  }
                                  disabled={
                                    resendingKey ===
                                    `${app.id || ''}_${app.ticket_id || ''}_${idx}`
                                  }
                                  title="Send / Resend BWC QR Pass on WhatsApp via Interakt"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#A8741A]/20 hover:bg-[#A8741A]/35 text-[#E8B85D] border border-[#A8741A]/50 rounded-full text-xs font-bold transition cursor-pointer disabled:opacity-50"
                                >
                                  {resendingKey ===
                                  `${app.id || ''}_${app.ticket_id || ''}_${idx}` ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Send className="w-3 h-3" />
                                  )}
                                  WA Pass
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openPayLinkModal(app)}
                                  title="Create Razorpay Payment Link & send on WhatsApp via Interakt"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#FFD400]/15 hover:bg-[#FFD400]/25 text-[#FFD400] border border-[#FFD400]/40 rounded-full text-xs font-bold transition cursor-pointer"
                                >
                                  <CreditCard className="w-3 h-3" />
                                  Pay Link
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => openEmailModal(app)}
                              title={
                                app.email
                                  ? `Email ${app.email} (resend pass or send custom message)`
                                  : 'Send email (enter recipient address)'
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/40 rounded-full text-xs font-bold transition cursor-pointer"
                            >
                              <Mail className="w-3 h-3" />
                              Email
                            </button>
                            {app.ticket_id && (
                              <a
                                href={`/pass/${encodeURIComponent(app.ticket_id)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="View Digital Pass"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#2a2622] hover:bg-[#38332e] text-[#d8d2c8] rounded-full text-xs font-semibold transition"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Pass
                              </a>
                            )}
                            {(app.ticket_id || app.id) && (
                              <a
                                href={`/verify?id=${encodeURIComponent(app.ticket_id || app.id || '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2a2622] hover:bg-[#38332e] text-[#FFD400] rounded-full text-xs font-bold transition"
                              >
                                <QrCode className="w-3 h-3" />
                                Verify
                              </a>
                            )}
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#1F9D55] hover:bg-[#188044] text-white rounded-full text-xs font-bold transition shadow"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              Chat
                            </a>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center text-[#a39b8f]">
                      <div className="max-w-sm mx-auto space-y-2">
                        <Store className="w-10 h-10 mx-auto text-[#a39b8f]/50" />
                        <p className="font-semibold text-white">
                          No matching submissions found
                        </p>
                        <p className="text-xs">
                          {searchQuery || categoryFilter !== 'all' || statusFilter !== 'all'
                            ? 'Try clearing your search or switching festival tabs.'
                            : 'Submissions for this festival will appear here immediately.'}
                        </p>
                        {(festivalFilter !== 'all' ||
                          searchQuery ||
                          categoryFilter !== 'all' ||
                          statusFilter !== 'all') && (
                          <button
                            type="button"
                            onClick={() => {
                              handleFestivalSelect('all')
                              setCategoryFilter('all')
                              setStatusFilter('all')
                              setSearchQuery('')
                            }}
                            className="mt-2 inline-flex items-center px-4 py-2 rounded-full bg-[#2a2622] hover:bg-[#38332e] text-xs font-bold text-[#FFD400] cursor-pointer transition"
                          >
                            Reset all filters
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        </>
        )}
      </div>

      {/* Per-Pass Scan History Modal */}
      {historyTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setHistoryTarget(null)}
        >
          <div
            className="w-full max-w-lg bg-[#1d1a17] border border-[#2a2622] rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-[#2a2622] flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#2a2622] text-[#FFD400] font-mono text-xs font-bold">
                    {historyTarget.ticket_id || historyTarget.id}
                  </span>
                  <span className="text-xs font-bold text-[#a39b8f]">Scan History</span>
                </div>
                <h3 className="text-lg font-extrabold text-white mt-1">
                  {historyTarget.contact_name}
                </h3>
                <p className="text-xs text-[#a39b8f]">{historyTarget.category}</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="p-1.5 rounded-full bg-[#2a2622] text-[#a39b8f] hover:text-white cursor-pointer"
                aria-label="Close scan history"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 max-h-[60vh] overflow-y-auto space-y-2">
              {getTicketLogs(historyTarget).length === 0 ? (
                <p className="text-xs text-[#78716c] text-center py-6">
                  No scan logs recorded for this pass yet.
                </p>
              ) : (
                getTicketLogs(historyTarget).map((log, idx) => (
                  <div
                    key={log.id || `${log.scanned_at}_${idx}`}
                    className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[#141210] border border-[#2a2622] text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-white">
                        {getScanEventShortLabel(log.event_key)}
                        {log.event_key === 'lucky_draw' && (
                          <span className="text-[#FFD400]"> · +{log.quantity} entries</span>
                        )}
                        {log.entry_label && (
                          <span className="text-[#d8d2c8] font-normal"> · {log.entry_label}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#a39b8f]">
                        {formatIstTime(log.scanned_at)} (Day: {log.event_day})
                      </div>
                      {log.scanned_by && (
                        <div className="text-[11px] text-[#78716c]">By: {log.scanned_by}</div>
                      )}
                      {log.note && (
                        <div className="text-[11px] text-[#d8d2c8] pt-0.5">{log.note}</div>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase shrink-0 ${
                        log.status === 'admitted'
                          ? 'bg-[#16A34A]/20 text-[#4ade80]'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {log.status.replace('_', ' ')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* BWC Admin Payment Link Modal */}
      {payLinkTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => !sendingPayLink && setPayLinkTarget(null)}
        >
          <div
            className="w-full max-w-md bg-[#1d1a17] border border-[#2f2a25] rounded-2xl shadow-2xl overflow-hidden text-[#F7ECEF]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#24201c] border-b border-[#2f2a25] flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#E8B85D]">
                  Brahmaputra Winter Carnival · Interakt
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Send Payment Link on WhatsApp
                </h3>
              </div>
              <button
                type="button"
                disabled={sendingPayLink}
                onClick={() => setPayLinkTarget(null)}
                className="p-1.5 rounded-full text-[#a39b8f] hover:text-white hover:bg-[#2a2622] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAndSendPayLink} className="p-5 space-y-4">
              <div className="bg-[#141210] border border-[#2a2622] rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="text-[#a39b8f]">Applicant</span>
                  <span className="font-bold text-white text-right">
                    {payLinkTarget.contact_name}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#a39b8f]">WhatsApp</span>
                  <span className="font-mono text-[#FFD400]">
                    +91 {payLinkTarget.whatsapp_number}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#a39b8f]">Category</span>
                  <span className="text-[#e7e5e4] text-right">
                    {payLinkTarget.category || payLinkTarget.kitchen_type}
                  </span>
                </div>
                {payLinkTarget.ticket_id && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#a39b8f]">Pass / Ref ID</span>
                    <span className="font-mono text-[#e7e5e4]">
                      {payLinkTarget.ticket_id}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                  Amount (₹ INR)
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="e.g. 1500"
                  className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#FFD400] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                  Payment Description (shown on Razorpay)
                </label>
                <input
                  type="text"
                  value={payDescription}
                  onChange={(e) => setPayDescription(e.target.value)}
                  placeholder="Brahmaputra Winter Carnival registration"
                  className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#FFD400] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              {payLinkError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
                  {payLinkError}
                </div>
              )}

              {payLinkResult && (
                <div className="p-3.5 rounded-xl bg-[#141210] border border-[#2f2a25] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-bold ${
                        payLinkResult.whatsappSent ? 'text-[#22c55e]' : 'text-[#FFD400]'
                      }`}
                    >
                      {payLinkResult.whatsappSent
                        ? 'Payment link created & sent on WhatsApp!'
                        : 'Payment link created (WhatsApp not sent)'}
                    </span>
                    {payLinkResult.isMock && (
                      <span className="px-2 py-0.5 rounded bg-[#2a2622] text-[#a39b8f] text-[10px]">
                        Simulated
                      </span>
                    )}
                  </div>

                  {!payLinkResult.whatsappSent && payLinkResult.whatsappError && (
                    <p className="text-red-300">{payLinkResult.whatsappError}</p>
                  )}

                  <div className="flex items-center gap-2 bg-[#1d1a17] border border-[#2f2a25] rounded-lg px-2.5 py-2">
                    <span className="font-mono text-[11px] text-[#FFD400] truncate flex-1">
                      {payLinkResult.url}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(payLinkResult.url)
                        setCopiedLink(true)
                        setTimeout(() => setCopiedLink(false), 1800)
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#2a2622] hover:bg-[#38332e] text-white font-semibold cursor-pointer shrink-0"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3 h-3 text-[#22c55e]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={sendingPayLink}
                  onClick={() => setPayLinkTarget(null)}
                  className="px-4 py-2 rounded-xl bg-[#2a2622] hover:bg-[#38332e] text-xs font-bold text-[#d8d2c8] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={sendingPayLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#A8741A] hover:bg-[#8E6114] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  {sendingPayLink ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Sending…
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Create &amp; Send via Interakt
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Email Modal (Resend Pass, Activity Briefing & Custom Message) */}
      {emailTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
          onClick={() => !sendingEmail && setEmailTarget(null)}
        >
          <div
            className={`w-full ${
              emailMode === 'briefing' && showBriefingPreview ? 'max-w-3xl' : 'max-w-lg'
            } my-auto bg-[#1d1a17] border border-[#2f2a25] rounded-2xl shadow-2xl overflow-hidden text-[#F7ECEF] transition-all`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#24201c] border-b border-[#2f2a25] flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-300">
                  {getFestivalTitle(emailTarget)} · Resend Email
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Send Email to Applicant
                </h3>
              </div>
              <button
                type="button"
                disabled={sendingEmail}
                onClick={() => setEmailTarget(null)}
                className="p-1.5 rounded-full text-[#a39b8f] hover:text-white hover:bg-[#2a2622] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendEmail} className="p-5 space-y-4">
              {/* Applicant Summary */}
              <div className="bg-[#141210] border border-[#2a2622] rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="text-[#a39b8f]">Applicant</span>
                  <span className="font-bold text-white text-right">
                    {emailTarget.contact_name}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#a39b8f]">Category</span>
                  <span className="text-[#e7e5e4] text-right">
                    {emailTarget.category || emailTarget.kitchen_type}
                  </span>
                </div>
                {emailTarget.ticket_id && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#a39b8f]">Pass / Ref ID</span>
                    <span className="font-mono text-[#FFD400]">{emailTarget.ticket_id}</span>
                  </div>
                )}
              </div>

              {/* Mode Switcher */}
              <div className="grid grid-cols-3 gap-1.5 bg-[#141210] p-1 rounded-xl border border-[#2a2622]">
                <button
                  type="button"
                  onClick={() => {
                    setEmailMode('resend_pass')
                    setShowBriefingPreview(false)
                    setEmailError(null)
                    setEmailSuccess(null)
                  }}
                  className={`py-2 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    emailMode === 'resend_pass'
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                      : 'text-[#a39b8f] hover:text-white border border-transparent'
                  }`}
                >
                  Resend Pass
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailMode('briefing')
                    setEmailError(null)
                    setEmailSuccess(null)
                  }}
                  className={`py-2 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    emailMode === 'briefing'
                      ? 'bg-[#A8741A]/30 text-[#E8B85D] border border-[#A8741A]/60'
                      : 'text-[#a39b8f] hover:text-white border border-transparent'
                  }`}
                >
                  Briefing Email
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailMode('custom')
                    setShowBriefingPreview(false)
                    setEmailError(null)
                    setEmailSuccess(null)
                  }}
                  className={`py-2 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    emailMode === 'custom'
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                      : 'text-[#a39b8f] hover:text-white border border-transparent'
                  }`}
                >
                  Custom Message
                </button>
              </div>

              {/* Recipient Email */}
              <div>
                <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                  Recipient Email
                </label>
                <input
                  type="email"
                  required
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-[#141210] border border-[#2f2a25] focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-[#78716c] outline-none"
                />
                {!emailTarget.email && (
                  <p className="text-[11px] text-[#FFD400] mt-1">
                    No email was recorded on this registration — enter one above to send.
                  </p>
                )}
              </div>

              {emailMode === 'resend_pass' ? (
                <div className="p-3.5 rounded-xl bg-[#141210] border border-[#2a2622] text-xs text-[#d8d2c8] leading-relaxed">
                  Sends the official confirmation email for{' '}
                  <strong className="text-white">{getFestivalTitle(emailTarget)}</strong> using the
                  existing template and attached QR code
                  {classifyFestival(emailTarget) === 'bwc'
                    ? ' (including any bundled BWC activity/add-on emails).'
                    : '.'}
                </div>
              ) : emailMode === 'briefing' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                      Activity Briefing Template
                    </label>
                    <select
                      value={briefingKey}
                      onChange={(e) =>
                        handleSelectBriefingTemplate(e.target.value as BwcBriefingKey)
                      }
                      className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#E8B85D] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none cursor-pointer"
                    >
                      {BWC_BRIEFING_TEMPLATES.map((tpl) => (
                        <option key={tpl.key} value={tpl.key}>
                          {tpl.label} — {tpl.schedule}
                        </option>
                      ))}
                    </select>
                    {detectedBriefings.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-[11px] text-[#a39b8f]">Detected:</span>
                        {detectedBriefings.map((key) => {
                          const tpl = getBwcBriefingTemplate(key)
                          const active = briefingKey === key
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleSelectBriefingTemplate(key)}
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                                active
                                  ? 'bg-[#A8741A]/30 border-[#E8B85D] text-[#E8B85D]'
                                  : 'bg-[#141210] border-[#38332e] text-[#d8d2c8] hover:border-[#E8B85D]/60'
                              }`}
                            >
                              {tpl.label}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                        First Name <span className="text-[#78716c] font-normal">({`{{first_name}}`})</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={briefingFirstName}
                        onChange={(e) => setBriefingFirstName(e.target.value)}
                        placeholder="e.g. Amlan"
                        className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#E8B85D] rounded-xl px-3.5 py-2 text-sm text-white placeholder-[#78716c] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                        Registration ID{' '}
                        <span className="text-[#78716c] font-normal">({`{{registration_id}}`})</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={briefingRegId}
                        onChange={(e) => setBriefingRegId(e.target.value)}
                        placeholder="e.g. BWC-123456"
                        className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#E8B85D] rounded-xl px-3.5 py-2 text-sm text-white font-mono placeholder-[#78716c] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                      Format (Gmail Placement)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 bg-[#141210] p-1 rounded-xl border border-[#2a2622]">
                      <button
                        type="button"
                        onClick={() => handleSelectBriefingStyle('primary')}
                        className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          briefingDeliveryStyle === 'primary'
                            ? 'bg-[#16A34A]/20 text-[#86efac] border border-[#16A34A]/40'
                            : 'text-[#a39b8f] hover:text-white border border-transparent'
                        }`}
                      >
                        Primary Inbox (Clean)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectBriefingStyle('styled')}
                        className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          briefingDeliveryStyle === 'styled'
                            ? 'bg-[#A8741A]/30 text-[#E8B85D] border border-[#A8741A]/60'
                            : 'text-[#a39b8f] hover:text-white border border-transparent'
                        }`}
                      >
                        Original Styled Card
                      </button>
                    </div>
                    <p className="text-[11px] text-[#78716c] mt-1">
                      {briefingDeliveryStyle === 'primary'
                        ? 'Strips promo cross-sell, social links, marketing footer & nested tables for best Primary-tab delivery.'
                        : 'Sends the original gold card HTML as-is (more likely to land in Gmail Promotions).'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                      Subject
                    </label>
                    <input
                      type="text"
                      required
                      value={briefingSubject}
                      onChange={(e) => setBriefingSubject(e.target.value)}
                      className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#E8B85D] rounded-xl px-3.5 py-2 text-sm text-white placeholder-[#78716c] outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#a39b8f] truncate">
                      {getBwcBriefingTemplate(briefingKey).previewText}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowBriefingPreview((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2a2622] hover:bg-[#38332e] text-xs font-bold text-[#E8B85D] shrink-0 cursor-pointer transition"
                    >
                      {showBriefingPreview ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          Hide Preview
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          Preview Email
                        </>
                      )}
                    </button>
                  </div>

                  {showBriefingPreview && (
                    <div
                      className={`rounded-xl border border-[#38332e] overflow-hidden ${
                        briefingDeliveryStyle === 'primary' ? 'bg-white' : 'bg-[#EFE8DA]'
                      }`}
                    >
                      <iframe
                        title="Briefing email preview"
                        srcDoc={briefingPreviewHtml}
                        sandbox=""
                        className={`w-full h-[380px] border-0 ${
                          briefingDeliveryStyle === 'primary' ? 'bg-white' : 'bg-[#EFE8DA]'
                        }`}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                      Subject
                    </label>
                    <input
                      type="text"
                      required
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      placeholder="Enter email subject"
                      className="w-full bg-[#141210] border border-[#2f2a25] focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-[#78716c] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                      Message
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={emailMessage}
                      onChange={(e) => setEmailMessage(e.target.value)}
                      placeholder="Write your message here… (A greeting and Team City Mela signature are added automatically.)"
                      className="w-full bg-[#141210] border border-[#2f2a25] focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-[#78716c] outline-none resize-y"
                    />
                  </div>

                  {emailTarget.ticket_id && (
                    <label className="flex items-center gap-2 text-xs text-[#d8d2c8] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={emailIncludePassLink}
                        onChange={(e) => setEmailIncludePassLink(e.target.checked)}
                        className="rounded border-[#38332e] bg-[#141210] accent-sky-400"
                      />
                      Include &ldquo;View Digital Pass ({emailTarget.ticket_id})&rdquo; button
                    </label>
                  )}
                </>
              )}

              {emailError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{emailError}</span>
                </div>
              )}

              {emailSuccess && (
                <div className="p-3 rounded-xl bg-[#16A34A]/15 border border-[#16A34A]/40 text-[#86efac] text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{emailSuccess}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={sendingEmail}
                  onClick={() => setEmailTarget(null)}
                  className="px-4 py-2 rounded-xl bg-[#2a2622] hover:bg-[#38332e] text-xs font-bold text-[#d8d2c8] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={sendingEmail}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-50 ${
                    emailMode === 'briefing'
                      ? 'bg-[#A8741A] hover:bg-[#8E6114]'
                      : 'bg-sky-600 hover:bg-sky-500'
                  }`}
                >
                  {sendingEmail ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Sending…
                    </>
                  ) : (
                    <>
                      <Mail className="w-3.5 h-3.5" />
                      {emailMode === 'resend_pass'
                        ? 'Send Pass Email'
                        : emailMode === 'briefing'
                        ? 'Send Briefing Email'
                        : 'Send Custom Email'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Briefing Emails by Category Modal */}
      {bulkOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
          onClick={() => !bulkRunning && setBulkOpen(false)}
        >
          <div
            className="w-full max-w-3xl my-auto bg-[#1d1a17] border border-[#2f2a25] rounded-2xl shadow-2xl overflow-hidden text-[#F7ECEF]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#24201c] border-b border-[#2f2a25] flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#E8B85D]">
                  Brahmaputra Winter Carnival · Bulk Send
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Send Briefing Emails by Category
                </h3>
              </div>
              <button
                type="button"
                disabled={bulkRunning}
                onClick={() => setBulkOpen(false)}
                className="p-1.5 rounded-full text-[#a39b8f] hover:text-white hover:bg-[#2a2622] cursor-pointer disabled:opacity-40"
                aria-label="Close bulk briefing modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Category + Format */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                    Activity Category
                  </label>
                  <select
                    disabled={bulkRunning}
                    value={bulkKey}
                    onChange={(e) => handleBulkKeyChange(e.target.value as BwcBriefingKey)}
                    className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#E8B85D] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none cursor-pointer disabled:opacity-60"
                  >
                    {BWC_BRIEFING_TEMPLATES.map((tpl) => (
                      <option key={tpl.key} value={tpl.key}>
                        {tpl.label} — {tpl.schedule}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#a39b8f] mb-1.5">
                    Format (Gmail Placement)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 bg-[#141210] p-1 rounded-xl border border-[#2a2622]">
                    <button
                      type="button"
                      disabled={bulkRunning}
                      onClick={() => handleBulkStyleChange('primary')}
                      className={`py-2 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer disabled:opacity-60 ${
                        bulkStyle === 'primary'
                          ? 'bg-[#16A34A]/20 text-[#86efac] border border-[#16A34A]/40'
                          : 'text-[#a39b8f] hover:text-white border border-transparent'
                      }`}
                    >
                      Primary Inbox (Clean)
                    </button>
                    <button
                      type="button"
                      disabled={bulkRunning}
                      onClick={() => handleBulkStyleChange('styled')}
                      className={`py-2 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer disabled:opacity-60 ${
                        bulkStyle === 'styled'
                          ? 'bg-[#A8741A]/30 text-[#E8B85D] border border-[#A8741A]/60'
                          : 'text-[#a39b8f] hover:text-white border border-transparent'
                      }`}
                    >
                      Original Styled Card
                    </button>
                  </div>
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#a39b8f]">
                  Subject (personalized automatically per candidate)
                </label>
                <input
                  type="text"
                  disabled={bulkRunning}
                  value={bulkSubjectBase}
                  onChange={(e) => setBulkSubjectBase(e.target.value)}
                  className="w-full bg-[#141210] border border-[#2f2a25] focus:border-[#E8B85D] rounded-xl px-3.5 py-2 text-sm text-white outline-none disabled:opacity-60"
                />
                {bulkStyle === 'primary' && (
                  <label className="inline-flex items-center gap-2 text-[11px] text-[#d8d2c8] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      disabled={bulkRunning}
                      checked={bulkIncludeRegIdInSubject}
                      onChange={(e) => setBulkIncludeRegIdInSubject(e.target.checked)}
                      className="rounded border-[#38332e] bg-[#141210] accent-[#E8B85D]"
                    />
                    Append each candidate&apos;s <span className="font-mono text-[#E8B85D]">[Registration ID]</span> to subject
                  </label>
                )}
              </div>

              {/* Summary Stats & Preview Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141210] border border-[#2a2622] rounded-xl px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    <strong className="text-white">{bulkData.recipients.length}</strong> unique emails
                  </span>
                  <span className="text-[#E8B85D]">
                    <strong>{bulkSelectedEmails.size}</strong> selected
                  </span>
                  {bulkData.duplicateCount > 0 && (
                    <span className="text-[#a39b8f]">
                      {bulkData.duplicateCount} duplicate{bulkData.duplicateCount === 1 ? '' : 's'} merged
                    </span>
                  )}
                  {bulkData.skippedNoEmail > 0 && (
                    <span className="text-amber-300">
                      {bulkData.skippedNoEmail} skipped (no/invalid email)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={bulkRunning || bulkData.recipients.length === 0}
                    onClick={() =>
                      setBulkSelectedEmails(
                        new Set(bulkData.recipients.map((r) => r.normEmail))
                      )
                    }
                    className="text-[11px] font-bold text-[#d8d2c8] hover:text-white cursor-pointer disabled:opacity-40"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    disabled={bulkRunning || bulkSelectedEmails.size === 0}
                    onClick={() => setBulkSelectedEmails(new Set())}
                    className="text-[11px] font-bold text-[#a39b8f] hover:text-white cursor-pointer disabled:opacity-40"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkShowPreview((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2a2622] hover:bg-[#38332e] text-[11px] font-bold text-[#E8B85D] cursor-pointer"
                  >
                    {bulkShowPreview ? (
                      <>
                        <EyeOff className="w-3 h-3" />
                        Hide Preview
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3" />
                        Preview Sample
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Optional Sample Preview */}
              {bulkShowPreview && (
                <div
                  className={`rounded-xl border border-[#38332e] overflow-hidden ${
                    bulkStyle === 'primary' ? 'bg-white' : 'bg-[#EFE8DA]'
                  }`}
                >
                  <div className="px-3 py-1.5 bg-[#24201c] border-b border-[#38332e] text-[11px] text-[#d8d2c8]">
                    Previewing for{' '}
                    <strong className="text-white">
                      {bulkSampleRecipient?.firstName || 'Amlan'}
                    </strong>{' '}
                    ({bulkSampleRecipient?.registrationId || 'BWC-1001'}) — Subject:{' '}
                    <span className="text-[#E8B85D]">
                      {bulkSubjectForRecipient(bulkSampleRecipient?.registrationId || 'BWC-1001')}
                    </span>
                  </div>
                  <iframe
                    title="Bulk briefing sample preview"
                    srcDoc={bulkPreviewHtml}
                    sandbox=""
                    className={`w-full h-[280px] border-0 ${
                      bulkStyle === 'primary' ? 'bg-white' : 'bg-[#EFE8DA]'
                    }`}
                  />
                </div>
              )}

              {/* Live Progress */}
              {(bulkRunning || bulkProgress.total > 0) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      Progress: {bulkProgress.done} / {bulkProgress.total}
                    </span>
                    <span className="text-[#a39b8f]">
                      <span className="text-[#86efac] font-bold">{bulkProgress.sent} sent</span>
                      {bulkProgress.failed > 0 && (
                        <>
                          {' · '}
                          <span className="text-red-300 font-bold">
                            {bulkProgress.failed} failed
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#141210] border border-[#2a2622] overflow-hidden">
                    <div
                      className="h-full bg-[#E8B85D] transition-all duration-300"
                      style={{
                        width: `${
                          bulkProgress.total > 0
                            ? Math.round((bulkProgress.done / bulkProgress.total) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {bulkNotice && (
                <div className="p-3 rounded-xl bg-[#16A34A]/15 border border-[#16A34A]/40 text-[#86efac] text-xs font-semibold flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{bulkNotice}</span>
                </div>
              )}

              {/* Recipient List */}
              <div className="border border-[#2a2622] rounded-xl overflow-hidden bg-[#141210]">
                <div className="max-h-[260px] overflow-y-auto divide-y divide-[#24201c]">
                  {bulkData.recipients.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#a39b8f]">
                      No BWC candidates with valid email addresses found for{' '}
                      <strong className="text-white">
                        {getBwcBriefingTemplate(bulkKey).label}
                      </strong>
                      .
                    </div>
                  ) : (
                    bulkData.recipients.map((r) => {
                      const checked = bulkSelectedEmails.has(r.normEmail)
                      const previouslySent = Boolean(sentBriefingMap[`${r.normEmail}::${bulkKey}`])
                      const status = bulkStatuses[r.normEmail]

                      return (
                        <label
                          key={r.normEmail}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs ${
                            bulkRunning ? 'cursor-default' : 'cursor-pointer hover:bg-[#1d1a17]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              disabled={bulkRunning}
                              checked={checked}
                              onChange={() => toggleBulkRecipient(r.normEmail)}
                              className="rounded border-[#38332e] bg-[#1d1a17] accent-[#E8B85D] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-white truncate">
                                  {r.app.contact_name || r.firstName}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-[#2a2622] text-[#FFD400] font-mono text-[10px]">
                                  {r.registrationId}
                                </span>
                                {r.isFamilyAddon && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#A8741A]/20 text-[#E8B85D] text-[10px] font-semibold">
                                    Family Pass
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#a39b8f] truncate">{r.email}</div>
                              {status?.state === 'error' && status.error && (
                                <div className="text-[11px] text-red-300 mt-0.5">
                                  {status.error}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0">
                            {status?.state === 'sending' && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#E8B85D] font-bold">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Sending
                              </span>
                            )}
                            {status?.state === 'sent' && (
                              <span className="px-2 py-0.5 rounded-full bg-[#16A34A]/20 text-[#86efac] text-[10px] font-bold">
                                Sent
                              </span>
                            )}
                            {status?.state === 'error' && (
                              <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[10px] font-bold">
                                Failed
                              </span>
                            )}
                            {!status && previouslySent && (
                              <span className="px-2 py-0.5 rounded-full bg-[#16A34A]/15 text-[#86efac] border border-[#16A34A]/30 text-[10px] font-semibold">
                                Sent earlier
                              </span>
                            )}
                          </div>
                        </label>
                      )
                    })
                  )}
                </div>
              </div>

              {/* Footer note + Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="text-[11px] text-[#78716c]">
                  Sent sequentially (650 ms apart) to respect Resend limits.{' '}
                  {bulkData.recipients.some((r) => sentBriefingMap[`${r.normEmail}::${bulkKey}`]) &&
                    !bulkRunning && (
                      <button
                        type="button"
                        onClick={() => clearSentBriefingHistory(bulkKey)}
                        className="text-[#a39b8f] hover:text-white underline cursor-pointer"
                      >
                        Reset sent markers
                      </button>
                    )}
                </div>
                <div className="flex items-center justify-end gap-2">
                  {bulkRunning ? (
                    <button
                      type="button"
                      onClick={() => {
                        bulkStopRef.current = true
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600/80 hover:bg-red-600 text-xs font-bold text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Stop Sending
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setBulkOpen(false)}
                        className="px-4 py-2 rounded-xl bg-[#2a2622] hover:bg-[#38332e] text-xs font-bold text-[#d8d2c8] cursor-pointer"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        disabled={bulkSelectedEmails.size === 0}
                        onClick={handleSendBulkBriefings}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#A8741A] hover:bg-[#8E6114] text-xs font-bold text-white cursor-pointer disabled:opacity-40"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send to {bulkSelectedEmails.size} Recipient
                        {bulkSelectedEmails.size === 1 ? '' : 's'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
