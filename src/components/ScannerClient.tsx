'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  RefreshCw,
  MessageCircle,
  Camera,
  CameraOff,
  ArrowLeft,
  Upload,
  Volume2,
  VolumeX,
  SwitchCamera,
  Gift,
  Trophy,
  History,
  ShieldCheck,
  Ban,
  LogOut,
} from 'lucide-react'
import {
  SCAN_EVENTS,
  SCAN_EVENT_MAP,
  ScanEvaluation,
  ScanEventKey,
  ScanLog,
  PassEntitlements,
  formatIstTime,
  getScanEventShortLabel,
  isValidScanEventKey,
} from '@/lib/scan-rules'

type TicketData = {
  id?: string
  ticket_id?: string
  contact_name: string
  brand_name: string
  whatsapp_number: string
  stall_tier: string
  category: string
  hero_dishes: string
  location_area?: string | null
  checked_in?: boolean
  created_at?: string
  additional_notes?: string | null
  source?: string
}

const STATION_STORAGE_KEY = 'citymela_scanner_event'

function playChime(type: 'valid' | 'already' | 'error') {
  try {
    const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    if (type === 'valid') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(587.33, ctx.currentTime)
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1)
      gain.gain.setValueAtTime(0.25, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
      osc.start()
      osc.stop(ctx.currentTime + 0.35)
    } else if (type === 'already') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(440, ctx.currentTime)
      osc.frequency.setValueAtTime(349.23, ctx.currentTime + 0.15)
      gain.gain.setValueAtTime(0.25, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
      osc.start()
      osc.stop(ctx.currentTime + 0.4)
    } else {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(220, ctx.currentTime)
      osc.frequency.setValueAtTime(164.81, ctx.currentTime + 0.12)
      gain.gain.setValueAtTime(0.2, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
      osc.start()
      osc.stop(ctx.currentTime + 0.3)
    }
  } catch {}
}

function cleanPassInput(raw: string): string {
  const cleaned = (raw || '').trim()
  if (!cleaned) return ''
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    try {
      const url = new URL(cleaned)
      const idParam = url.searchParams.get('id')
      if (idParam) return idParam.trim()
      const match = url.pathname.match(/\/pass\/([^/?#]+)/i)
      if (match && match[1]) return decodeURIComponent(match[1]).trim()
    } catch {}
  }
  if (cleaned.includes('id=')) {
    const match = cleaned.match(/[?&]?id=([^&#]+)/i)
    if (match && match[1]) return decodeURIComponent(match[1]).trim()
  }
  return cleaned
}

export default function ScannerClient({
  currentUserEmail,
  isAdmin = true,
}: {
  currentUserEmail: string | null
  isAdmin?: boolean
}) {
  const searchParams = useSearchParams()
  const initialId = searchParams.get('id') || searchParams.get('ticketId') || ''
  const urlEventParam = searchParams.get('event')

  const [selectedEvent, setSelectedEvent] = useState<ScanEventKey>(() =>
    isValidScanEventKey(urlEventParam) ? urlEventParam : 'lucky_draw'
  )
  const [searchId, setSearchId] = useState(initialId)
  const [ticket, setTicket] = useState<TicketData | null>(null)
  const [entitlements, setEntitlements] = useState<PassEntitlements | null>(null)
  const [evaluation, setEvaluation] = useState<ScanEvaluation | null>(null)
  const [scanLogs, setScanLogs] = useState<ScanLog[]>([])
  const [todayIst, setTodayIst] = useState<string>('')
  const [missingTable, setMissingTable] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [actionBanner, setActionBanner] = useState<{
    type: 'success' | 'warning' | 'error'
    text: string
  } | null>(null)
  const [checkingIn, setCheckingIn] = useState(false)
  const [ldQuantity, setLdQuantity] = useState(1)

  const [isScanning, setIsScanning] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [scanStatus, setScanStatus] = useState('')
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment')

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const lastScannedRef = useRef<string>('')
  const jsQRRef = useRef<any>(null)
  const selectedEventRef = useRef<ScanEventKey>(selectedEvent)

  useEffect(() => {
    selectedEventRef.current = selectedEvent
  }, [selectedEvent])

  // Restore last selected station from localStorage if not supplied in URL
  useEffect(() => {
    if (isValidScanEventKey(urlEventParam)) {
      setSelectedEvent(urlEventParam)
      return
    }
    try {
      const saved = window.localStorage.getItem(STATION_STORAGE_KEY)
      if (isValidScanEventKey(saved)) {
        setSelectedEvent(saved)
      }
    } catch {}
  }, [urlEventParam])

  const loadJsQR = useCallback(async () => {
    if (jsQRRef.current) return jsQRRef.current
    try {
      const mod = await import('jsqr')
      jsQRRef.current = mod.default || mod
      return jsQRRef.current
    } catch (e) {
      console.error('Failed to load jsQR:', e)
      return null
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop())
      mediaStreamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    lastScannedRef.current = ''
    setScanStatus('')
    setIsScanning(false)
  }, [])

  const fetchTicket = useCallback(
    async (idToFetch: string, eventOverride?: ScanEventKey) => {
      const cleaned = cleanPassInput(idToFetch)
      if (!cleaned) return
      const activeEvent = eventOverride || selectedEventRef.current

      setLoading(true)
      setError('')
      setActionBanner(null)
      try {
        const res = await fetch(
          `/api/verify?id=${encodeURIComponent(cleaned)}&source=scanner&event=${encodeURIComponent(
            activeEvent
          )}`
        )
        const data = await res.json().catch(() => ({}))

        if (res.status === 401 || res.status === 403) {
          setError('Your staff session expired. Please sign in again to continue scanning.')
          setTicket(null)
          setEvaluation(null)
          if (soundEnabled) playChime('error')
          return
        }

        if (res.ok && data.found && data.ticket) {
          setTicket(data.ticket)
          setEntitlements(data.entitlements || null)
          setEvaluation(data.evaluation || null)
          setScanLogs(Array.isArray(data.scanLogs) ? data.scanLogs : [])
          setTodayIst(data.todayIst || '')
          setMissingTable(Boolean(data.missingTable))
          setLdQuantity(1)

          if (soundEnabled) {
            const ev: ScanEvaluation | undefined = data.evaluation
            if (!ev || !ev.eligible) playChime('error')
            else if (ev.remaining <= 0) playChime('already')
            else playChime('valid')
          }
        } else {
          setTicket(null)
          setEntitlements(null)
          setEvaluation(null)
          setScanLogs([])
          setError(data.error || `No valid pass found for "${cleaned}".`)
          if (soundEnabled) playChime('error')
        }
      } catch {
        setError('Network error. Please check your connection.')
        if (soundEnabled) playChime('error')
      } finally {
        setLoading(false)
      }
    },
    [soundEnabled]
  )

  const handleStationChange = (nextEvent: ScanEventKey) => {
    setSelectedEvent(nextEvent)
    selectedEventRef.current = nextEvent
    setActionBanner(null)
    try {
      window.localStorage.setItem(STATION_STORAGE_KEY, nextEvent)
      const url = new URL(window.location.href)
      url.searchParams.set('event', nextEvent)
      window.history.replaceState(null, '', url.toString())
    } catch {}

    // Re-evaluate currently open pass against the newly selected station
    if (ticket) {
      fetchTicket(ticket.ticket_id || ticket.id || '', nextEvent)
    }
  }

  const scanFrame = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas) {
      rafRef.current = requestAnimationFrame(scanFrame)
      return
    }

    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      rafRef.current = requestAnimationFrame(scanFrame)
      return
    }

    const jsQR = jsQRRef.current
    if (!jsQR) {
      rafRef.current = requestAnimationFrame(scanFrame)
      return
    }

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d', { willReadFrequently: true })

    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      try {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        })

        if (code && code.data && code.data !== lastScannedRef.current) {
          lastScannedRef.current = code.data
          const detectedId = cleanPassInput(code.data)
          if (detectedId) {
            setScanStatus('QR detected! Verifying...')
            stopCamera()
            setSearchId(detectedId)
            fetchTicket(detectedId)
            return
          }
        }
      } catch {}
    }

    rafRef.current = requestAnimationFrame(scanFrame)
  }, [stopCamera, fetchTicket])

  const startCamera = useCallback(
    async (desiredFacing?: 'environment' | 'user') => {
      setCameraError('')
      setError('')
      setScanStatus('Starting camera...')
      lastScannedRef.current = ''

      if (!navigator?.mediaDevices?.getUserMedia) {
        setCameraError('Camera not supported in this browser. Please try Chrome or Safari.')
        setScanStatus('')
        return
      }

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop())
        mediaStreamRef.current = null
      }

      const targetFacing = desiredFacing || facingMode

      try {
        await loadJsQR()
        let stream: MediaStream | null = null
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          })
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        }

        mediaStreamRef.current = stream
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          video.setAttribute('playsinline', 'true')
          video.setAttribute('muted', 'true')
          video.muted = true

          await new Promise<void>((resolve) => {
            if (video.readyState >= 2 && video.videoWidth > 0) {
              resolve()
            } else {
              const onLoaded = () => {
                video.removeEventListener('loadedmetadata', onLoaded)
                resolve()
              }
              video.addEventListener('loadedmetadata', onLoaded)
              setTimeout(resolve, 800)
            }
          })

          try {
            await video.play()
          } catch {}
        }

        setIsScanning(true)
        setScanStatus(`Scanning for ${SCAN_EVENT_MAP[selectedEventRef.current].shortLabel}...`)
        if (rafRef.current) cancelAnimationFrame(rafRef.current)
        rafRef.current = requestAnimationFrame(scanFrame)
      } catch (err: any) {
        const msg =
          err?.name === 'NotAllowedError'
            ? 'Camera permission denied. Please allow camera access in your browser settings.'
            : err?.name === 'NotFoundError'
            ? 'No camera found on this device.'
            : `Camera error: ${err?.message || 'Unknown error'}. Please enter the pass ID manually.`
        setCameraError(msg)
        setScanStatus('')
        setIsScanning(false)
      }
    },
    [facingMode, loadJsQR, scanFrame]
  )

  const toggleCameraFacing = async () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment'
    setFacingMode(nextMode)
    if (isScanning) {
      await startCamera(nextMode)
    }
  }

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  const submitScanAction = async (opts: {
    quantity?: number
    entryLabel?: string
    action?: 'admitted' | 'denied'
    note?: string
  }) => {
    if (!ticket) return
    setCheckingIn(true)
    setActionBanner(null)
    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: ticket.ticket_id || ticket.id,
          eventKey: selectedEvent,
          quantity: opts.quantity ?? 1,
          entryLabel: opts.entryLabel,
          action: opts.action ?? 'admitted',
          note: opts.note,
        }),
      })
      const data = await res.json().catch(() => ({}))

      if (data.evaluation) setEvaluation(data.evaluation)
      if (Array.isArray(data.scanLogs)) setScanLogs(data.scanLogs)
      if (data.storage === 'local' && data.warning) {
        setMissingTable(true)
      }

      if (res.ok && data.success) {
        setTicket((prev) => (prev ? { ...prev, checked_in: true } : null))
        setLdQuantity(1)
        const bannerText =
          opts.action === 'denied'
            ? 'Flagged / denied scan recorded in audit log.'
            : data.message || 'Check-in recorded!'
        setActionBanner({
          type: opts.action === 'denied' ? 'warning' : 'success',
          text: data.warning ? `${bannerText} (${data.warning})` : bannerText,
        })
        if (soundEnabled) playChime(opts.action === 'denied' ? 'already' : 'valid')
      } else {
        setActionBanner({
          type: 'error',
          text: data.error || 'Could not record entry.',
        })
        if (soundEnabled) playChime('error')
      }
    } catch {
      setActionBanner({
        type: 'error',
        text: 'Network error while recording entry.',
      })
      if (soundEnabled) playChime('error')
    } finally {
      setCheckingIn(false)
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchTicket(searchId)
  }

  const handleScanNext = () => {
    setTicket(null)
    setEntitlements(null)
    setEvaluation(null)
    setScanLogs([])
    setError('')
    setActionBanner(null)
    setSearchId('')
    setLdQuantity(1)
    startCamera()
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''

    try {
      const jsQR = await loadJsQR()
      if (!jsQR) {
        setError('QR decoder not loaded yet. Please try again.')
        return
      }

      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, img.width, img.height)
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        })
        if (code && code.data) {
          const detectedId = cleanPassInput(code.data)
          if (detectedId) {
            setSearchId(detectedId)
            fetchTicket(detectedId)
            return
          }
        }
        setError('No readable QR code found in this photo. Please enter the pass ID manually.')
      }
      img.onerror = () => setError('Could not load the selected image.')
      img.src = URL.createObjectURL(file)
    } catch {
      setError('Error reading QR from image. Please enter pass code manually.')
    }
  }

  useEffect(() => {
    if (initialId) {
      const ev = isValidScanEventKey(urlEventParam) ? urlEventParam : selectedEventRef.current
      fetchTicket(initialId, ev)
    }
  }, [initialId]) // eslint-disable-line react-hooks/exhaustive-deps

  const activeConfig = SCAN_EVENT_MAP[selectedEvent]
  const registeredEventKeys = entitlements
    ? (Object.keys(entitlements.events) as Exclude<ScanEventKey, 'lucky_draw'>[])
    : []

  return (
    <div className="max-w-lg mx-auto w-full p-4 md:p-6 space-y-4">
      {/* Top nav */}
      <div className="flex items-center justify-between gap-2 text-xs text-[#a39b8f]">
        {isAdmin ? (
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1d1a17] hover:bg-[#2a2622] text-[#d8d2c8] rounded-full font-semibold transition border border-[#2a2622]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </Link>
        ) : (
          <form action="/auth/signout" method="POST">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1d1a17] hover:bg-red-500/20 hover:text-red-300 text-[#d8d2c8] rounded-full font-semibold transition border border-[#2a2622] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </form>
        )}
        <div className="flex items-center gap-2">
          {currentUserEmail && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 bg-[#1d1a17] rounded-full border border-[#2a2622] text-[11px] text-[#d8d2c8] max-w-[180px] truncate">
              <ShieldCheck className="w-3 h-3 text-[#22c55e] shrink-0" />
              <span className="truncate">{currentUserEmail}</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1d1a17] text-[#a39b8f] hover:text-white rounded-full transition border border-[#2a2622] cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#1F9D55]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[#FF6B6B]" />
            )}
            {soundEnabled ? 'Chime On' : 'Muted'}
          </button>
        </div>
      </div>

      {/* Header */}
      <div className="text-center space-y-1">
        <span className="inline-block px-3 py-1 bg-[#FFD400] text-[#111111] rounded-full text-[11px] font-black tracking-wider uppercase shadow-sm">
          Staff Gate Scanner
        </span>
        <h1 className="text-2xl font-black text-white">Event-Wise QR Check-In</h1>
        <p className="text-xs text-[#a39b8f]">
          {todayIst ? `Active IST Day: ${todayIst}` : 'Select your event desk below'}
        </p>
      </div>

      {/* Missing table setup warning */}
      {missingTable && (
        <div className="bg-[#2a210f] border border-[#E8B85D]/50 text-[#FDE68A] rounded-2xl p-3 text-xs leading-relaxed">
          <strong>Setup notice:</strong> Table <code>public.scan_logs</code> is not created in Supabase yet. Run <code>supabase_scan_logs.sql</code> in Supabase SQL Editor so logs persist across all devices.
        </div>
      )}

      {/* Station / Event Selector */}
      <div className="bg-[#1d1a17] border border-[#2a2622] rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#a39b8f]">
            Active Scanning Station
          </span>
          <span className="text-[11px] font-bold text-[#FFD400]">
            {activeConfig.mode === 'daily_family_quota' ? 'Resets Daily (IST)' : 'One-Time / Entry'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SCAN_EVENTS.map((ev) => {
            const active = selectedEvent === ev.key
            const isLd = ev.key === 'lucky_draw'
            return (
              <button
                key={ev.key}
                type="button"
                onClick={() => handleStationChange(ev.key)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer border ${
                  active
                    ? isLd
                      ? 'bg-[#FFD400] text-[#111] border-[#FFD400] shadow'
                      : 'bg-[#22c55e] text-[#07190e] border-[#22c55e] shadow'
                    : 'bg-[#141210] text-[#d8d2c8] border-[#332e29] hover:border-[#FFD400]/60'
                }`}
              >
                {isLd ? <Gift className="w-3 h-3" /> : <Trophy className="w-3 h-3" />}
                {ev.shortLabel}
              </button>
            )
          })}
        </div>
        <p className="text-[11px] text-[#a39b8f] leading-snug">{activeConfig.description}</p>
      </div>

      {/* Camera scanner panel */}
      <div className="bg-[#1d1a17] border border-[#2a2622] rounded-3xl p-4 shadow-xl space-y-3 overflow-hidden">
        <div className="relative rounded-2xl overflow-hidden bg-black aspect-square max-h-64 mx-auto border-2 border-[#FFD400]">
          <canvas ref={canvasRef} className="hidden" />
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              isScanning ? 'opacity-100' : 'opacity-0 pointer-events-none'
            } ${facingMode === 'user' ? '-scale-x-100' : ''}`}
          />

          {!isScanning && (
            <div className="absolute inset-0 bg-[#141210] flex flex-col items-center justify-center gap-2.5 text-[#a39b8f]">
              <div className="w-12 h-12 rounded-2xl bg-[#2a2622] flex items-center justify-center">
                <Camera className="w-6 h-6 text-[#FFD400]" />
              </div>
              <span className="text-sm font-bold text-white">{activeConfig.label}</span>
              <span className="text-xs text-[#a39b8f]">Tap below to open camera scanner</span>
            </div>
          )}

          {isScanning && (
            <>
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-44 h-44 relative">
                  <div className="absolute inset-0 border-2 border-[#FFD400]/40 rounded-xl" />
                  <div className="absolute top-0 left-0 w-5 h-5 border-t-4 border-l-4 border-[#FFD400] rounded-tl-md" />
                  <div className="absolute top-0 right-0 w-5 h-5 border-t-4 border-r-4 border-[#FFD400] rounded-tr-md" />
                  <div className="absolute bottom-0 left-0 w-5 h-5 border-b-4 border-l-4 border-[#FFD400] rounded-bl-md" />
                  <div className="absolute bottom-0 right-0 w-5 h-5 border-b-4 border-r-4 border-[#FFD400] rounded-br-md" />
                  <div className="absolute inset-x-4 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-[#FFD400] to-transparent animate-pulse -translate-y-0.5" />
                </div>
              </div>
              {scanStatus && (
                <div className="absolute bottom-3 inset-x-0 text-center pointer-events-none">
                  <span className="bg-black/75 text-[#FFD400] text-xs font-bold px-3 py-1 rounded-full border border-[#FFD400]/40 shadow">
                    {scanStatus}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {cameraError && (
          <div className="text-xs text-[#FF8B8B] bg-[#2A1315] p-3 rounded-xl border border-[#FF6B6B]/30 text-center leading-relaxed">
            {cameraError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {isScanning ? (
            <>
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a2622] hover:bg-[#38332e] text-white rounded-full text-xs font-bold transition cursor-pointer"
              >
                <CameraOff className="w-4 h-4 text-[#FF6B6B]" />
                Stop Camera
              </button>
              <button
                type="button"
                onClick={toggleCameraFacing}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#25211d] hover:bg-[#322c27] text-[#d8d2c8] rounded-full text-xs font-bold transition border border-[#332e29] cursor-pointer"
              >
                <SwitchCamera className="w-3.5 h-3.5 text-[#FFD400]" />
                Flip
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => startCamera()}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#FFD400] hover:bg-[#e6bf00] text-[#111] rounded-full text-sm font-black transition shadow-lg cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Start Camera Scanner
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#25211d] hover:bg-[#322c27] text-[#d8d2c8] rounded-full text-xs font-bold transition border border-[#332e29] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#FFD400]" />
            Upload QR
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      </div>

      {/* Manual search */}
      <form onSubmit={handleSearchSubmit} className="space-y-1.5">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="Enter Ticket ID (BWC-PASS-XXXX) or Phone..."
            className="flex-1 px-4 py-3 rounded-xl bg-[#1d1a17] border border-[#332e29] text-white text-sm focus:outline-none focus:border-[#FFD400] placeholder:text-[#6f675c]"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-3 bg-[#FFD400] text-[#111] rounded-xl font-bold text-sm flex items-center gap-1.5 shadow-md cursor-pointer hover:bg-[#e6bf00] disabled:opacity-50"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Verify
          </button>
        </div>
      </form>

      {/* Result card */}
      {ticket && evaluation && (
        <div className="bg-[#FFFBF4] text-[#1A0F0C] rounded-3xl border-2 border-[#1A0F0C] p-5 shadow-2xl space-y-4">
          {/* Status badge */}
          <div className="text-center space-y-2">
            {!evaluation.eligible ? (
              <div className="inline-flex items-center gap-2 bg-[#FEE2E2] border-2 border-[#DC2626] text-[#991B1B] px-4 py-2 rounded-full text-xs font-black tracking-wide">
                <XCircle className="w-4 h-4 text-[#DC2626]" />
                NOT ELIGIBLE FOR {activeConfig.shortLabel.toUpperCase()}
              </div>
            ) : evaluation.remaining <= 0 ? (
              <div className="inline-flex items-center gap-2 bg-[#FEF3C7] border-2 border-[#D97706] text-[#92400E] px-4 py-2 rounded-full text-xs font-black tracking-wide">
                <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                {evaluation.mode === 'daily_family_quota'
                  ? `DAILY LIMIT FULL (${evaluation.used}/${evaluation.allowed} TODAY)`
                  : `ALREADY CHECKED IN (${evaluation.used}/${evaluation.allowed})`}
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 bg-[#DCFCE7] border-2 border-[#16A34A] text-[#166534] px-4 py-2 rounded-full text-xs font-black tracking-wide">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                {evaluation.mode === 'daily_family_quota'
                  ? `${evaluation.remaining} OF ${evaluation.allowed} LEFT TODAY`
                  : `READY · ${evaluation.remaining} OF ${evaluation.allowed} ENTRY LEFT`}
              </div>
            )}

            {/* Payment Pending WARNING (does NOT block staff!) */}
            {evaluation.eligible && evaluation.paymentPending && (
              <div className="bg-[#FFF7ED] border-2 border-[#EA580C] text-[#9A3412] rounded-2xl p-3 text-xs font-bold flex items-start gap-2 text-left">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#EA580C]" />
                <span>
                  Payment Pending Warning — No Razorpay payment recorded on this pass. Please verify payment receipt before admitting.
                </span>
              </div>
            )}
          </div>

          {/* Identity */}
          <div className="text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              <span className="inline-block px-3 py-1 rounded-full bg-[#1A0F0C] text-[#FFD400] font-mono text-xs uppercase tracking-wider font-extrabold">
                {ticket.ticket_id || ticket.id}
              </span>
              {entitlements?.isFamilyPass && (
                <span className="inline-block px-2.5 py-1 rounded-full bg-[#A8741A]/15 text-[#7E560F] border border-[#A8741A]/40 text-[11px] font-bold">
                  Family Pass · {entitlements.familySize} {entitlements.familySize === 1 ? 'member' : 'members'}
                </span>
              )}
            </div>
            <h2 className="text-xl font-black text-[#1A0F0C] pt-1">{ticket.contact_name}</h2>
            <p className="text-xs font-bold text-[#7A1F2B]">{ticket.category || ticket.brand_name}</p>
          </div>

          {/* Registered events quick switch chips */}
          {entitlements && (entitlements.isFamilyPass || registeredEventKeys.length > 0) && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {entitlements.isFamilyPass && (
                <button
                  type="button"
                  onClick={() => handleStationChange('lucky_draw')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition ${
                    selectedEvent === 'lucky_draw'
                      ? 'bg-[#1A0F0C] text-[#FFD400] border-[#1A0F0C]'
                      : 'bg-[#F5EFE4] text-[#5A5045] border-[#D9C8B0] hover:border-[#1A0F0C]'
                  }`}
                >
                  Lucky Draw ({entitlements.familySize}/day)
                </button>
              )}
              {registeredEventKeys.map((ek) => {
                const info = entitlements.events[ek]
                return (
                  <button
                    key={ek}
                    type="button"
                    onClick={() => handleStationChange(ek)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition ${
                      selectedEvent === ek
                        ? 'bg-[#1A0F0C] text-[#FFD400] border-[#1A0F0C]'
                        : 'bg-[#F5EFE4] text-[#5A5045] border-[#D9C8B0] hover:border-[#1A0F0C]'
                    }`}
                  >
                    {getScanEventShortLabel(ek)} ({info?.allowed || 1})
                  </button>
                )
              })}
            </div>
          )}

          {/* Action feedback banner */}
          {actionBanner && (
            <div
              className={`rounded-2xl p-3 text-xs font-bold border ${
                actionBanner.type === 'success'
                  ? 'bg-[#DCFCE7] text-[#166534] border-[#16A34A]/50'
                  : actionBanner.type === 'warning'
                  ? 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]/50'
                  : 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]/50'
              }`}
            >
              {actionBanner.text}
            </div>
          )}

          {/* Ineligible explanation */}
          {!evaluation.eligible && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-2xl p-3.5 text-xs font-semibold text-center">
              {evaluation.ineligibleReason}
            </div>
          )}

          {/* LUCKY DRAW CONTROLS */}
          {evaluation.eligible && evaluation.mode === 'daily_family_quota' && (
            <div className="bg-[#F5EFE4] border border-[#D9C8B0] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#5A5045]">Today&apos;s Quota ({evaluation.todayIst})</span>
                <span className="text-[#1A0F0C]">
                  {evaluation.used} / {evaluation.allowed} used · {evaluation.remaining} left
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#E5D7C3] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    evaluation.remaining === 0 ? 'bg-[#D97706]' : 'bg-[#1F9D55]'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((evaluation.used / evaluation.allowed) * 100))}%`,
                  }}
                />
              </div>
              <div className="text-[11px] text-[#6B5560] flex justify-between">
                <span>All days combined: <strong>{evaluation.totalAllDays}</strong> entries</span>
                <span>Resets 12:00 AM IST</span>
              </div>

              {evaluation.remaining > 0 ? (
                <div className="space-y-2.5 pt-1">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A5045] block">
                      How many family members entering now?
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from({ length: Math.min(evaluation.remaining, 8) }, (_, i) => i + 1).map(
                        (num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setLdQuantity(num)}
                            className={`min-w-[40px] h-9 px-3 rounded-xl text-sm font-black border cursor-pointer transition ${
                              ldQuantity === num
                                ? 'bg-[#1A0F0C] text-[#FFD400] border-[#1A0F0C]'
                                : 'bg-white text-[#1A0F0C] border-[#D9C8B0] hover:border-[#1A0F0C]'
                            }`}
                          >
                            {num}
                          </button>
                        )
                      )}
                      {evaluation.remaining > 8 && (
                        <input
                          type="number"
                          min={1}
                          max={evaluation.remaining}
                          value={ldQuantity}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10)
                            if (Number.isFinite(val)) {
                              setLdQuantity(Math.min(evaluation.remaining, Math.max(1, val)))
                            }
                          }}
                          className="w-20 h-9 px-2 rounded-xl text-sm font-black border border-[#D9C8B0] bg-white text-center"
                        />
                      )}
                      {evaluation.remaining > 1 && (
                        <button
                          type="button"
                          onClick={() => setLdQuantity(evaluation.remaining)}
                          className={`h-9 px-3 rounded-xl text-xs font-black border cursor-pointer transition ${
                            ldQuantity === evaluation.remaining
                              ? 'bg-[#A8741A] text-white border-[#A8741A]'
                              : 'bg-white text-[#7E560F] border-[#A8741A]/50 hover:bg-[#FAF0D7]'
                          }`}
                        >
                          All {evaluation.remaining}
                        </button>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={checkingIn}
                    onClick={() => submitScanAction({ quantity: ldQuantity })}
                    className="w-full py-3.5 bg-[#1F9D55] hover:bg-[#188044] text-white font-black text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {checkingIn ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Recording entry…
                      </>
                    ) : (
                      <>
                        <Gift className="w-4 h-4" />
                        RECORD LUCKY DRAW ENTRY (+{ldQuantity})
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="text-center p-3 bg-[#FEF3C7] text-[#92400E] rounded-xl text-xs font-bold border border-[#F59E0B]/40">
                  Daily quota reached ({evaluation.used}/{evaluation.allowed}). Resets automatically at 12:00 AM IST.
                </div>
              )}
            </div>
          )}

          {/* COMPETITION / ACTIVITY CONTROLS */}
          {evaluation.eligible && evaluation.mode === 'once' && (
            <div className="bg-[#F5EFE4] border border-[#D9C8B0] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#5A5045]">{evaluation.eventLabel}</span>
                <span className="text-[#1A0F0C]">
                  {evaluation.used} / {evaluation.allowed} checked in
                </span>
              </div>

              {evaluation.allowed > 1 && evaluation.labels.length > 0 ? (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-[#5A5045] block">
                    Tap each participant as they arrive:
                  </span>
                  {evaluation.labels.map((label, i) => {
                    const isUsed = evaluation.usedLabels.some(
                      (ul) => ul.toLowerCase() === label.toLowerCase()
                    )
                    const fallbackDone = !isUsed && evaluation.remaining <= 0
                    const checked = isUsed || fallbackDone
                    return (
                      <div
                        key={`${label}_${i}`}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs ${
                          checked
                            ? 'bg-[#FEF3C7] border-[#F59E0B]/40 text-[#92400E]'
                            : 'bg-white border-[#D9C8B0] text-[#1A0F0C]'
                        }`}
                      >
                        <span className="font-bold break-words">{label}</span>
                        {checked ? (
                          <span className="px-2.5 py-1 rounded-full bg-[#D97706]/15 text-[#92400E] text-[10px] font-black shrink-0">
                            ✓ Checked In
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={checkingIn}
                            onClick={() => submitScanAction({ quantity: 1, entryLabel: label })}
                            className="px-3 py-1.5 rounded-full bg-[#1F9D55] hover:bg-[#188044] text-white text-[11px] font-black cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            Check In
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : evaluation.remaining > 0 ? (
                <button
                  type="button"
                  disabled={checkingIn}
                  onClick={() =>
                    submitScanAction({
                      quantity: 1,
                      entryLabel: evaluation.labels[0] || ticket.contact_name,
                    })
                  }
                  className="w-full py-3.5 bg-[#1F9D55] hover:bg-[#188044] text-white font-black text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {checkingIn ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Checking in…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      CHECK IN FOR {activeConfig.shortLabel.toUpperCase()}
                    </>
                  )}
                </button>
              ) : (
                <div className="text-center p-3 bg-[#FEF3C7] text-[#92400E] rounded-xl text-xs font-bold border border-[#F59E0B]/40">
                  ✓ All {evaluation.allowed} {evaluation.eventLabel} {evaluation.allowed === 1 ? 'entry is' : 'entries are'} already checked in.
                </div>
              )}
            </div>
          )}

          {/* Pass Details */}
          <div className="border-t border-b border-[#EADDD3] py-3 text-xs space-y-2">
            <div className="flex justify-between items-start gap-2">
              <span className="text-[#6B5560] font-semibold">Details:</span>
              <span className="font-bold text-[#1A0F0C] max-w-[230px] text-right break-words">
                {ticket.hero_dishes}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#6B5560] font-semibold">WhatsApp:</span>
              <span className="font-bold text-[#1A0F0C] font-mono">+91 {ticket.whatsapp_number}</span>
            </div>
            {ticket.stall_tier && (
              <div className="flex justify-between items-center">
                <span className="text-[#6B5560] font-semibold">Tier:</span>
                <span className="font-bold text-[#1A0F0C] text-right">{ticket.stall_tier}</span>
              </div>
            )}
          </div>

          {/* Scan History on this pass */}
          {scanLogs.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B5560]">
                <History className="w-3.5 h-3.5" />
                Recent Scan History ({scanLogs.length})
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {scanLogs.slice(0, 8).map((log, idx) => (
                  <div
                    key={log.id || `${log.scanned_at}_${idx}`}
                    className="flex items-center justify-between gap-2 text-[11px] bg-[#F5EFE4] border border-[#EADDD3] rounded-lg px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#1A0F0C]">
                        {getScanEventShortLabel(log.event_key)}
                      </span>
                      {log.entry_label && (
                        <span className="text-[#5A5045]"> · {log.entry_label}</span>
                      )}
                      {log.event_key === 'lucky_draw' && (
                        <span className="text-[#7E560F] font-bold"> (+{log.quantity})</span>
                      )}
                      <div className="text-[10px] text-[#6B5560]">
                        {formatIstTime(log.scanned_at)}
                        {log.scanned_by ? ` · ${log.scanned_by.split('@')[0]}` : ''}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase shrink-0 ${
                        log.status === 'admitted'
                          ? 'bg-[#DCFCE7] text-[#166534]'
                          : 'bg-[#FEE2E2] text-[#991B1B]'
                      }`}
                    >
                      {log.status === 'admitted' ? 'IN' : log.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={handleScanNext}
              className="w-full py-3.5 bg-[#1A0F0C] hover:bg-[#2e2624] text-white font-black text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#FFD400]" />
              SCAN NEXT PASS
            </button>

            <div className="flex items-center justify-between pt-1">
              <a
                href={`https://wa.me/91${ticket.whatsapp_number}?text=${encodeURIComponent(
                  `Hi ${ticket.contact_name}, welcoming you to Brahmaputra Winter Carnival! 🎉`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[#1F9D55] font-bold hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
              <button
                type="button"
                disabled={checkingIn}
                onClick={() =>
                  submitScanAction({
                    action: 'denied',
                    note: `Flagged/denied at ${activeConfig.label} desk`,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#991B1B] hover:underline cursor-pointer disabled:opacity-50"
              >
                <Ban className="w-3 h-3" />
                Flag / Deny Scan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="bg-[#2A1315] border border-[#FF6B6B]/40 rounded-3xl p-6 text-center space-y-3 text-[#FFBABA]">
          <XCircle className="w-10 h-10 mx-auto text-[#FF6B6B]" />
          <h3 className="font-bold text-base text-white">Scan Notice</h3>
          <p className="text-xs max-w-sm mx-auto">{error}</p>
          <div className="pt-2 flex justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleScanNext}
              className="px-4 py-2 bg-[#FFD400] text-[#111] rounded-full text-xs font-bold hover:bg-[#e6bf00] transition cursor-pointer"
            >
              Try Scanning Again
            </button>
            {isAdmin && (
              <Link
                href="/dashboard"
                className="px-4 py-2 bg-[#332e29] text-white rounded-full text-xs font-semibold hover:bg-[#443d36] transition"
              >
                Back to Dashboard
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
