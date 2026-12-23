'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, ArrowLeft, Lock, ShieldCheck, CheckCircle2 } from 'lucide-react'
import { RegType, BWC_LABELS as LABELS, BWC_REG_SLUGS } from '@/lib/bwc-events'
import BwcLandingRedesign from './BwcLandingRedesign'

type AgeCat = 'Kids (under 10)' | 'Junior (10 to 17)' | 'Senior (18 and above)'
type DanceFormat = 'Solo' | 'Duet' | 'Group'
type StallSize = '5×10 ft' | '10×10 ft' | 'Brand activation'

// Online Razorpay Checkout enabled for paid competition and stall registrations
const ONLINE_PAYMENTS_ENABLED = true

const ONLINE_PAYABLE: Partial<Record<RegType, boolean>> = {
  dance: true,
  band: true,
  art: true,
  mic: true,
  stall: true,
}

const WA_DEFAULT = '919181051445'
const WA_BRAND = '919051116151'
const STALL_GST = 0.18

const AGE_INDEX_MAP: Record<string, number> = { Kids: 0, Junior: 1, Senior: 2 }
const DANCE_FEE_TABLE: Record<DanceFormat, [number, number, number]> = {
  Solo: [99, 149, 199],
  Duet: [129, 179, 229],
  Group: [149, 199, 249],
}
const SINGLE_AGE_FEES: [number, number, number] = [99, 149, 199]
const getAgeIndex = (cat: AgeCat) => AGE_INDEX_MAP[cat.split(' ')[0]] ?? 0

const NIGHTS = [
  { date: '28 Dec', title: 'Opening Day + Art Competition', day: 'Monday', big: false },
  { date: '29 Dec', title: 'Dance Competitions', day: 'Tuesday', big: false },
  { date: '30 Dec', title: 'Battle of the Bands', day: 'Wednesday', big: false },
  { date: '31 Dec', title: 'New Year’s Eve Countdown', day: 'Thursday', big: true },
  { date: '1 Jan', title: 'Family Day', day: 'Friday', big: false },
  { date: '2 Jan', title: 'Music & Culture Night', day: 'Saturday', big: false },
  { date: '3 Jan', title: 'Grand Finale: Champions Night', day: 'Sunday', big: true },
]

export default function BrahmaputraWinterCarnivalSection({
  standaloneFormType,
  initialStallSize,
}: {
  standaloneFormType?: RegType
  initialStallSize?: StallSize
} = {}) {
  const router = useRouter()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const heroRef = useRef<HTMLElement | null>(null)
  const regRef = useRef<HTMLElement | null>(null)
  const formNameRef = useRef<HTMLInputElement | null>(null)
  const formPhoneRef = useRef<HTMLInputElement | null>(null)
  const formEmailRef = useRef<HTMLInputElement | null>(null)
  const dNameRef = useRef<HTMLInputElement | null>(null)
  const bNameRef = useRef<HTMLInputElement | null>(null)
  const bLinkRef = useRef<HTMLInputElement | null>(null)
  const aNameRef = useRef<HTMLInputElement | null>(null)
  const mNameRef = useRef<HTMLInputElement | null>(null)
  const cHandleRef = useRef<HTMLInputElement | null>(null)
  const panjaAgeRef = useRef<HTMLInputElement | null>(null)
  const photoAgeRef = useRef<HTMLInputElement | null>(null)
  const photoHandleRef = useRef<HTMLInputElement | null>(null)
  const zumbaAgeRef = useRef<HTMLInputElement | null>(null)
  const sNameRef = useRef<HTMLInputElement | null>(null)
  const rNameRef = useRef<HTMLInputElement | null>(null)
  const payBtnRef = useRef<HTMLButtonElement | null>(null)
  const waBtnRef = useRef<HTMLAnchorElement | null>(null)
  const modalBodyRef = useRef<HTMLDivElement | null>(null)

  // Modal & Portal state
  const [mounted, setMounted] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)

  // Reveal & scroll UI state
  const [jsActive, setJsActive] = useState(false)
  const [ready, setReady] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [scrollProg, setScrollProg] = useState(0)
  const [activeNav, setActiveNav] = useState('')
  const [fctaHidden, setFctaHidden] = useState(true)

  // Countdown state
  const [cdState, setCdState] = useState<{
    ended: boolean
    started: boolean
    d: string
    h: string
    m: string
    s: string
  }>({
    ended: false,
    started: false,
    d: '--',
    h: '--',
    m: '--',
    s: '--',
  })

  // Dynamic "in N days" labels for nights
  const [nightInLabels, setNightInLabels] = useState<string[]>([])

  // Copy button feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // Registration form state
  const [regType, setRegType] = useState<RegType>(standaloneFormType ?? 'pass')
  const [fName, setFName] = useState('')
  const [fPhone, setFPhone] = useState('')
  const [fEmail, setFEmail] = useState('')

  // Conditional fields
  const [pSize, setPSize] = useState('')
  const [pArea, setPArea] = useState('')
  const [pAddons, setPAddons] = useState<RegType[]>([])

  const togglePassAddon = (eventType: RegType) => {
    setPAddons((prev) =>
      prev.includes(eventType)
        ? prev.filter((item) => item !== eventType)
        : [...prev, eventType]
    )
  }

  const [dName, setDName] = useState('')
  const [dFormat, setDFormat] = useState<DanceFormat>('Solo')
  const [dAge, setDAge] = useState<AgeCat>('Kids (under 10)')
  const [dSize, setDSize] = useState('')
  const [dStyle, setDStyle] = useState('')

  const [bName, setBName] = useState('')
  const [bSize, setBSize] = useState('3-piece')
  const [bGenre, setBGenre] = useState('')
  const [bLink, setBLink] = useState('')

  const [aName, setAName] = useState('')
  const [aAge, setAAge] = useState<AgeCat>('Kids (under 10)')

  const [mName, setMName] = useState('')
  const [mAge, setMAge] = useState<AgeCat>('Kids (under 10)')
  const [mAct, setMAct] = useState('Singing')
  const [mDay, setMDay] = useState('28 Dec')

  const [cHandle, setCHandle] = useState('')
  const [cFoll, setCFoll] = useState('')

  const [panjaAge, setPanjaAge] = useState('')
  const [panjaGender, setPanjaGender] = useState('Male')

  const [photoAge, setPhotoAge] = useState('')
  const [photoHandle, setPhotoHandle] = useState('')
  const [zumbaAge, setZumbaAge] = useState('')

  const [sName, setSName] = useState('')
  const [sSize, setSSize] = useState<StallSize>(initialStallSize ?? '5×10 ft')
  const [sDays, setSDays] = useState('7')
  const [sStart, setSStart] = useState('28 Dec')
  const [sSell, setSSell] = useState('')

  const [rName, setRName] = useState('')
  const [fConsent, setFConsent] = useState(false)
  const [fNote, setFNote] = useState('')

  // Submission & Payment state
  const [fErr, setFErr] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [doneData, setDoneData] = useState<{
    type: RegType
    label: string
    fee: number | null
    gst: number
    total: number
    payable: boolean
    waHref: string
    waNumDisplay: string
    msg: string
    to: string
    details: string
    name: string
    phone: string
    email: string
    ticketId?: string
    emailSent?: boolean
    paidId?: string
    payStatus?: 'idle' | 'opening' | 'verifying' | 'paid' | 'pending'
    regPayload: Record<string, string | null>
  } | null>(null)

  // Effects: Ready, Countdown, Nights, Reveal on Scroll, Count-up, Scroll progress
  useEffect(() => {
    setMounted(true)
    setJsActive(true)
    const rm =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReducedMotion(Boolean(rm))

    const timerReady = requestAnimationFrame(() => {
      setTimeout(() => setReady(true), 60)
    })

    // Countdown timer
    const start = new Date('2026-12-28T00:00:00+05:30').getTime()
    const end = new Date('2027-01-04T00:00:00+05:30').getTime()
    const pad = (n: number) => (n < 10 ? '0' : '') + n

    const tick = () => {
      const now = Date.now()
      if (now >= end) {
        setCdState({ ended: true, started: true, d: '0', h: '00', m: '00', s: '00' })
        return
      }
      const isStarted = now >= start
      const t = isStarted ? end - now : start - now
      const d = Math.floor(t / 864e5)
      const h = Math.floor((t % 864e5) / 36e5)
      const m = Math.floor((t % 36e5) / 6e4)
      const s = Math.floor((t % 6e4) / 1e3)
      setCdState({
        ended: false,
        started: isStarted,
        d: String(d),
        h: pad(h),
        m: pad(m),
        s: pad(s),
      })
    }
    tick()
    const cdInterval = setInterval(tick, 1000)

    // Nights "in N days"
    const labels = NIGHTS.map((_, i) => {
      const days = Math.ceil((start + i * 864e5 - Date.now()) / 864e5)
      return days > 1 ? `in ${days} days` : days === 1 ? 'tomorrow' : days === 0 ? 'today' : ''
    })
    setNightInLabels(labels)

    // Reveal animations & Count-up via IntersectionObserver
    const root = rootRef.current
    let io: IntersectionObserver | null = null
    let io2: IntersectionObserver | null = null

    if (root) {
      const els = root.querySelectorAll(
        '.sec-head,.card,.night,.step,.stinfo,.stfrom,.duo .cell,details,form'
      )
      els.forEach((e) => e.classList.add('rv'))

      if ('IntersectionObserver' in window && !rm) {
        io = new IntersectionObserver(
          (entries) => {
            entries.forEach((en) => {
              if (en.isIntersecting) {
                en.target.classList.add('in')
                io?.unobserve(en.target)
              }
            })
          },
          { rootMargin: '0px 0px -8% 0px' }
        )
        els.forEach((e, i) => {
          ; (e as HTMLElement).style.transitionDelay = (i % 3) * 0.06 + 's'
          io?.observe(e)
        })
      } else {
        els.forEach((e) => e.classList.add('in'))
      }

      const cnt = root.querySelectorAll('[data-count]')
      if ('IntersectionObserver' in window && !rm) {
        io2 = new IntersectionObserver(
          (entries) => {
            entries.forEach((en) => {
              if (!en.isIntersecting) return
              const el = en.target as HTMLElement
              const to = +(el.dataset.count || 0)
              const suf = el.dataset.suffix || ''
              const t0 = performance.now()
              io2?.unobserve(el)
              const step = (t: number) => {
                const k = Math.min(1, (t - t0) / 1200)
                const v = Math.round(to * (1 - Math.pow(1 - k, 3)))
                el.textContent = v.toLocaleString('en-IN') + (k === 1 ? suf : '')
                if (k < 1) requestAnimationFrame(step)
              }
              requestAnimationFrame(step)
            })
          },
          { threshold: 0.6 }
        )
        cnt.forEach((c) => io2?.observe(c))
      }
    }

    // Scroll progress, active nav, floating CTA visibility
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight
      setScrollProg(h > 0 ? (window.scrollY / h) * 100 : 0)

      const navHrefs = ['#lineup', '#compete', '#draw', '#stalls']
      let cur = ''
      for (const href of navHrefs) {
        const target = document.querySelector(href)
        if (target && target.getBoundingClientRect().top < 140) {
          cur = href
        }
      }
      setActiveNav(cur)

      if (heroRef.current && regRef.current) {
        const r = regRef.current.getBoundingClientRect()
        const pastHero = heroRef.current.getBoundingClientRect().bottom < 0
        const regInView = r.top < window.innerHeight && r.bottom > 0
        setFctaHidden(!pastHero || regInView)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()

    return () => {
      cancelAnimationFrame(timerReady)
      clearInterval(cdInterval)
      window.removeEventListener('scroll', onScroll)
      io?.disconnect()
      io2?.disconnect()
    }
  }, [])

  // Lock body scroll and close on Escape when modal is open
  useEffect(() => {
    if (standaloneFormType || !modalOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [modalOpen, standaloneFormType])

  // Pick a registration type (from cards/buttons) and redirect to its dedicated route page
  const handlePick = (
    type: RegType,
    stallSize?: StallSize,
    e?: React.MouseEvent
  ) => {
    if (e) e.preventDefault()
    const basePath = `/register/${BWC_REG_SLUGS[type]}`
    const target =
      type === 'stall' && stallSize
        ? `${basePath}?size=${encodeURIComponent(stallSize)}`
        : basePath
    router.push(target)
  }

  // Copy contact helper
  const handleCopy = (val: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(val).then(() => {
        setCopiedKey(val)
        setTimeout(() => setCopiedKey(null), 1600)
      })
    }
  }

  // Load Razorpay Checkout script
  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if (typeof window === 'undefined') return resolve(false)
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true)
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.head.appendChild(script)
    })

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const fail = (msg: string, ref?: React.RefObject<HTMLInputElement | null>) => {
      setFErr(msg)
      ref?.current?.focus()
    }

    const name = fName.trim()
    const phone = fPhone.trim()
    const email = fEmail.trim()

    if (!name) return fail('Add the contact person’s name.', formNameRef)
    if (phone.replace(/\D/g, '').length < 10) {
      return fail('Add a 10-digit phone number we can reach on WhatsApp.', formPhoneRef)
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail('Add a valid email. Your confirmation will be sent there.', formEmailRef)
    }

    const lines: string[] = []
    let subjectTitle = name

    if (regType === 'pass') {
      lines.push(`Family members: ${pSize.trim() || '-'}`, `Area: ${pArea.trim() || '-'}`)
      if (pAddons.length > 0) {
        lines.push(`Event add-ons: ${pAddons.map((t) => LABELS[t]).join(', ')}`)
      }
      subjectTitle = `Family Pass: ${name}`
    }
    if (regType === 'dance') {
      if (!dName.trim()) return fail('Add the dancer or team name.', dNameRef)
      lines.push(
        `Dancer / team: ${dName.trim()}`,
        `Entry: ${dFormat}`,
        `Age category: ${dAge}`
      )
      if (dSize.trim()) lines.push(`Number of dancers: ${dSize.trim()}`)
      if (dStyle.trim()) lines.push(`Style: ${dStyle.trim()}`)
      subjectTitle = `Dance: ${dName.trim()}`
    }
    if (regType === 'band') {
      if (!bName.trim()) return fail('Add your band’s name.', bNameRef)
      if (!bLink.trim()) return fail('Add a link to your music so we can shortlist you.', bLinkRef)
      lines.push(
        `Band: ${bName.trim()}`,
        `Line-up: ${bSize}`,
        `Genre: ${bGenre.trim() || '-'}`,
        `Music: ${bLink.trim()}`
      )
      subjectTitle = `Band: ${bName.trim()}`
    }
    if (regType === 'art') {
      if (!aName.trim()) return fail('Add the artist’s name.', aNameRef)
      lines.push(`Artist: ${aName.trim()}`, `Age category: ${aAge}`)
      subjectTitle = `Art: ${aName.trim()}`
    }
    if (regType === 'mic') {
      if (!mName.trim()) return fail('Add the performer’s name.', mNameRef)
      lines.push(
        `Performer: ${mName.trim()}`,
        `Age category: ${mAge}`,
        `Act: ${mAct}`,
        `Preferred day: ${mDay}`
      )
      subjectTitle = `Open Mic: ${mName.trim()}`
    }
    if (regType === 'creator') {
      if (!cHandle.trim()) return fail('Add your Instagram handle.', cHandleRef)
      lines.push(`Instagram: ${cHandle.trim()}`)
      if (cFoll.trim()) lines.push(`Followers: ${cFoll.trim()}`)
      subjectTitle = `Creator: ${cHandle.trim()}`
    }
    if (regType === 'panja') {
      if (!panjaAge.trim()) return fail('Add your age.', panjaAgeRef)
      lines.push(`Age: ${panjaAge.trim()}`, `Gender: ${panjaGender}`)
      subjectTitle = `Panja: ${name}`
    }
    if (regType === 'photography') {
      if (!photoAge.trim()) return fail('Add your age.', photoAgeRef)
      if (!photoHandle.trim()) return fail('Add your social media handle.', photoHandleRef)
      lines.push(`Age: ${photoAge.trim()}`, `Social media: ${photoHandle.trim()}`)
      subjectTitle = `Photography: ${name}`
    }
    if (regType === 'zumba') {
      lines.push('Session: The last workout of 2026', `Age: ${zumbaAge.trim()}`)
      subjectTitle = `Zumba: ${name}`
    }
    if (regType === 'stall') {
      if (!sName.trim()) return fail('Add your business name.', sNameRef)
      const sd = Number(sDays)
      lines.push(
        `Business: ${sName.trim()}`,
        `Stall: ${sSize}`,
        `Days: ${sd === 7 ? 'All 7 days' : `${sd} days from ${sStart}`}`,
        `Sells: ${sSell.trim() || '-'}`
      )
      subjectTitle = `Stall: ${sName.trim()}`
    }
    if (regType === 'brand') {
      if (!rName.trim()) return fail('Add your brand or company name.', rNameRef)
      lines.push(`Brand: ${rName.trim()}`)
      subjectTitle = `Brand: ${rName.trim()}`
    }

    setFErr('')

    // Calculate fees matching brahmaputra-winter-carnival.html exact pricing
    let fee: number | null = null
    if (regType === 'pass') {
      let addonFee = 0
      const addonSummaryParts: string[] = []
      for (const t of pAddons) {
        if (t === 'dance') {
          const df = DANCE_FEE_TABLE[dFormat][getAgeIndex(dAge)]
          addonFee += df
          addonSummaryParts.push(`${LABELS[t]} (${dFormat}, ${dAge}): ₹${df}`)
        } else if (t === 'art') {
          const af = SINGLE_AGE_FEES[getAgeIndex(aAge)]
          addonFee += af
          addonSummaryParts.push(`${LABELS[t]} (${aAge}): ₹${af}`)
        } else if (t === 'mic') {
          const mf = SINGLE_AGE_FEES[getAgeIndex(mAge)]
          addonFee += mf
          addonSummaryParts.push(`${LABELS[t]} (${mAge}): ₹${mf}`)
        } else {
          addonSummaryParts.push(`${LABELS[t]}: Free`)
        }
      }
      if (addonSummaryParts.length > 0) {
        lines.push(`Add-on breakdown: ${addonSummaryParts.join('; ')}`)
      }
      fee = addonFee
    }
    if (regType === 'dance') {
      fee = DANCE_FEE_TABLE[dFormat][getAgeIndex(dAge)]
    }
    if (regType === 'art') fee = SINGLE_AGE_FEES[getAgeIndex(aAge)]
    if (regType === 'mic') fee = SINGLE_AGE_FEES[getAgeIndex(mAge)]
    if (regType === 'band') fee = 1500
    if (regType === 'creator' || regType === 'panja' || regType === 'photography' || regType === 'zumba') fee = 0
    if (regType === 'stall') {
      const dd = Number(sDays)
      const W: Record<StallSize, number> = {
        '5×10 ft': 17500,
        '10×10 ft': 31500,
        'Brand activation': 35000,
      }
      const D: Record<StallSize, number> = {
        '5×10 ft': 2500,
        '10×10 ft': 4500,
        'Brand activation': 6000,
      }
      fee = dd === 7 ? W[sSize] : D[sSize] * dd
    }

    if (fee !== null) {
      const fl =
        regType === 'stall'
          ? 'Stall fee'
          : regType === 'pass'
          ? 'Total (Family Pass + Add-ons)'
          : 'Registration fee'
      lines.push(`${fl}: ${fee ? `₹${fee}` : 'Free'}`)
    }

    const payable = Boolean(
      ONLINE_PAYMENTS_ENABLED &&
        fee &&
        (ONLINE_PAYABLE[regType] || (regType === 'pass' && fee > 0))
    )
    const gst = regType === 'stall' && payable && fee ? Math.round(fee * STALL_GST) : 0
    const total = (fee || 0) + gst

    if (fConsent) lines.push('Partner offers: yes')
    const note = fNote.trim()
    const msg =
      `Hi City Mela! Brahmaputra Winter Carnival registration.\n\n` +
      `Registering for: ${LABELS[regType]}\n` +
      `Contact: ${name}\n` +
      `Phone: ${phone}\n` +
      `Email: ${email}\n` +
      lines.join('\n') +
      (note ? `\nNote: ${note}` : '')

    const to = regType === 'brand' ? WA_BRAND : WA_DEFAULT
    const waNumDisplay = to === WA_BRAND ? '+91 90511 16151' : '+91 91810 51445'
    const waHref = `https://wa.me/${to}?text=${encodeURIComponent(msg)}`

    const regPayload = {
      brand_name: subjectTitle,
      contact_name: name,
      email,
      whatsapp_number: phone.replace(/\D/g, '').slice(-10),
      instagram_handle:
        regType === 'creator'
          ? cHandle.trim()
          : regType === 'photography'
            ? photoHandle.trim()
            : null,
      kitchen_type: `Brahmaputra Winter Carnival · ${LABELS[regType]}`,
      category: `BWC - ${LABELS[regType]}`,
      hero_dishes: lines.join(' | '),
      stall_tier: fee
        ? `₹${total.toLocaleString('en-IN')}${gst ? ' (incl. GST)' : ''}`
        : LABELS[regType],
      location_area: regType === 'pass' ? pArea.trim() || 'Guwahati' : 'Guwahati',
      additional_notes: `Email: ${email}${note ? `, Note: ${note}` : ''}`,
      source: `bwc-${regType}`,
    }

    // For free / WhatsApp-payment flows, register via /api/apply and redirect straight to the pass QR page
    let issuedTicketId: string | undefined
    let emailSent = false
    if (!payable) {
      setIsSubmitting(true)
      try {
        const res = await fetch('/api/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(regPayload),
        })
        const data = await res.json()
        if (res.ok && data.success && data.ticket_id) {
          window.location.href = `/pass/${encodeURIComponent(data.ticket_id)}`
          return
        }
        if (res.ok && data.success) {
          issuedTicketId = data.ticket_id
          emailSent = true
        } else {
          setFErr(data.error || 'Could not save registration. Please try again.')
          setIsSubmitting(false)
          return
        }
      } catch {
        setFErr('Network error submitting registration. Please try again.')
        setIsSubmitting(false)
        return
      }
      setIsSubmitting(false)
    }

    setDoneData({
      type: regType,
      label: LABELS[regType],
      fee,
      gst,
      total,
      payable,
      waHref,
      waNumDisplay,
      msg,
      to,
      details: lines.join(' | '),
      name,
      phone,
      email,
      ticketId: issuedTicketId,
      emailSent,
      payStatus: 'idle',
      regPayload,
    })

    setTimeout(() => {
      if (payable) {
        if (standaloneFormType) {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        } else {
          modalBodyRef.current?.scrollTo({
            top: 0,
            behavior: 'smooth',
          })
        }
        payBtnRef.current?.focus()
      } else {
        modalBodyRef.current?.scrollTo({
          top: modalBodyRef.current.scrollHeight,
          behavior: 'smooth',
        })
        waBtnRef.current?.focus()
      }
    }, 50)
  }

  // Handle Razorpay payment flow
  const handleStartPay = async () => {
    if (!doneData) return
    setFErr('')
    setDoneData((prev) => (prev ? { ...prev, payStatus: 'opening' } : null))

    try {
      const orderRes = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: doneData.total,
          currency: 'INR',
          receipt: `bwc_${doneData.type}_${Date.now()}`,
          notes: {
            type: doneData.type,
            details: doneData.details.slice(0, 250),
          },
        }),
      })

      const orderData = await orderRes.json()
      if (!orderRes.ok || !orderData.success) {
        setFErr('We couldn’t start the payment. Please try again, or WhatsApp us to pay.')
        setDoneData((prev) => (prev ? { ...prev, payStatus: 'idle' } : null))
        return
      }

      // Simulated payment mode when Razorpay keys are not yet configured in .env.local
      if (orderData.isMock) {
        const simPayId = `pay_sim_${Date.now()}`
        const verifyRes = await fetch('/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: orderData.orderId,
            razorpay_payment_id: simPayId,
            razorpay_signature: 'sim_signature',
            applicationData: doneData.regPayload,
          }),
        })
        const verifyData = await verifyRes.json()
        if (verifyRes.ok && verifyData.success) {
          const newWaHref = `https://wa.me/${doneData.to}?text=${encodeURIComponent(
            `${doneData.msg}\nPaid online. Payment ID: ${simPayId}\nPass ID: ${verifyData.ticket_id}`
          )}`
          setDoneData((prev) =>
            prev
              ? {
                ...prev,
                payStatus: 'paid',
                paidId: simPayId,
                ticketId: verifyData.ticket_id,
                waHref: newWaHref,
              }
              : null
          )
        } else {
          setDoneData((prev) =>
            prev ? { ...prev, payStatus: 'pending', paidId: simPayId } : null
          )
        }
        return
      }

      // Real Razorpay Checkout
      const loaded = await loadRazorpayScript()
      if (!loaded) {
        setFErr('The payment window could not load. Please WhatsApp us to pay.')
        setDoneData((prev) => (prev ? { ...prev, payStatus: 'idle' } : null))
        return
      }

      const RazorpayCtor = (
        window as unknown as {
          Razorpay: new (opts: Record<string, unknown>) => {
            on: (ev: string, cb: (r: { error?: { description?: string } }) => void) => void
            open: () => void
          }
        }
      ).Razorpay

      const rz = new RazorpayCtor({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || orderData.keyId,
        order_id: orderData.order_id || orderData.orderId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'City Mela',
        description: `Brahmaputra Winter Carnival · ${doneData.label}`,
        prefill: {
          name: doneData.name,
          email: doneData.email,
          contact: doneData.phone,
        },
        notes: {
          type: doneData.type,
          details: doneData.details.slice(0, 250),
        },
        theme: { color: '#A8741A' },
        handler: async (res: {
          razorpay_order_id: string
          razorpay_payment_id: string
          razorpay_signature: string
        }) => {
          setDoneData((prev) => (prev ? { ...prev, payStatus: 'verifying' } : null))
          try {
            const verifyRes = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...res,
                applicationData: doneData.regPayload,
              }),
            })
            const verifyData = await verifyRes.json()
            if (verifyRes.ok && verifyData.success) {
              if (verifyData.ticket_id) {
                window.location.href = `/pass/${encodeURIComponent(verifyData.ticket_id)}`
                return
              }
              const newWaHref = `https://wa.me/${doneData.to}?text=${encodeURIComponent(
                `${doneData.msg}\nPaid online. Payment ID: ${res.razorpay_payment_id}\nPass ID: ${verifyData.ticket_id}`
              )}`
              setDoneData((prev) =>
                prev
                  ? {
                    ...prev,
                    payStatus: 'paid',
                    paidId: res.razorpay_payment_id,
                    ticketId: verifyData.ticket_id,
                    waHref: newWaHref,
                  }
                  : null
              )
            } else {
              setFErr(
                verifyData.error ||
                'Payment verification failed. Your registration has not been confirmed.'
              )
              setDoneData((prev) =>
                prev ? { ...prev, payStatus: 'idle' } : null
              )
            }
          } catch {
            setFErr('Network error while verifying payment. Please try again or contact support.')
            setDoneData((prev) =>
              prev ? { ...prev, payStatus: 'idle' } : null
            )
          }
        },
        modal: {
          ondismiss: () => {
            setFErr('Payment cancelled. Click Pay whenever you are ready to try again.')
            setDoneData((prev) => (prev ? { ...prev, payStatus: 'idle' } : null))
          },
        },
      })

      rz.on('payment.failed', (r) => {
        setFErr(
          `Payment failed: ${r.error?.description || 'please try again'}.`
        )
        setDoneData((prev) => (prev ? { ...prev, payStatus: 'idle' } : null))
      })
      rz.open()
    } catch {
      setFErr('We couldn’t start the payment. Please try again, or WhatsApp us to pay.')
      setDoneData((prev) => (prev ? { ...prev, payStatus: 'idle' } : null))
    }
  }

  if (!standaloneFormType) {
    return <BwcLandingRedesign />
  }

  return (
    <div
      ref={rootRef}
      className={`bwc-section${jsActive ? ' bwc-js' : ''}${ready ? ' bwc-ready' : ''}`}
      style={{ overflowX: 'hidden' }}
    >
      {!standaloneFormType && (
        <>
          {/* Top Sub-bar */}
          <div className="bar">
            <div className="wrap">
              <span className="brand">
                <span className="badge">
                  <img src="/images/bwc-badge.png" alt="City Mela" />
                </span>
              </span>
              <nav className="nav" aria-label="Sections">
                <a href="#lineup" className={activeNav === '#lineup' ? 'on' : ''}>
                  Line-up
                </a>
                <a href="#compete" className={activeNav === '#compete' ? 'on' : ''}>
                  Compete
                </a>
                <a href="#draw" className={activeNav === '#draw' ? 'on' : ''}>
                  Lucky Draw
                </a>
                <a href="#stalls" className={activeNav === '#stalls' ? 'on' : ''}>
                  Stalls
                </a>
              </nav>
              <a
                className="navcta"
                href="#you"
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById('you')?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                Register <span aria-hidden="true">→</span>
              </a>
            </div>
            <div className="prog" aria-hidden="true">
              <i style={{ width: `${scrollProg}%` }}></i>
            </div>
          </div>

          {/* Hero */}
          <header className="hero" ref={heroRef}>
            <svg className="gam" width="100%" height="72" aria-hidden="true">
              <defs>
                <pattern id="gh" width="56" height="72" patternUnits="userSpaceOnUse">
                  {!reducedMotion && (
                    <animateTransform
                      className="drift"
                      attributeName="patternTransform"
                      type="translate"
                      from="0 0"
                      to="56 0"
                      dur="6s"
                      repeatCount="indefinite"
                    />
                  )}
                  <path d="M28,22 L40,36 L28,50 L16,36Z" fill="#B8862B" />
                  <rect x="2" y="30" width="6" height="12" fill="#B8862B" />
                  <rect x="48" y="30" width="6" height="12" fill="#B8862B" />
                </pattern>
              </defs>
              <rect width="100%" height="72" fill="#FAF6EE" />
              <rect width="100%" height="9" fill="#B8862B" />
              <rect y="13" width="100%" height="3" fill="#B8862B" />
              <rect width="100%" height="72" fill="url(#gh)" />
              <rect y="57" width="100%" height="3" fill="#B8862B" />
              <rect y="63" width="100%" height="9" fill="#B8862B" />
            </svg>

            <div className="wrap">
              <div className="kicker">
                <span className="label">City Mela presents</span>
              </div>
              <h1>
                <span>Brahmaputra</span>
                <span className="w">Winter</span>
                <span className="w">Carnival</span>
              </h1>
              <p className="hdate">
                <span className="nw">28 December 2026 –</span>{' '}
                <span className="nw">3 January 2027</span>
              </p>
              <p className="tagline voice">
                Seven days to say goodbye to 2026 and welcome 2027.
              </p>
              <div className="cd" id="cd" aria-live="polite">
                {cdState.ended ? (
                  <span className="cdl">Thank you, Guwahati. See you next winter.</span>
                ) : (
                  <>
                    <span className="cdl" id="cdl">
                      {cdState.started ? 'Happening now · ends in' : 'Starts in'}
                    </span>
                    <div className="cdg">
                      <div>
                        <b id="cd-d">{cdState.d}</b>
                        <span>days</span>
                      </div>
                      <div>
                        <b id="cd-h">{cdState.h}</b>
                        <span>hours</span>
                      </div>
                      <div>
                        <b id="cd-m">{cdState.m}</b>
                        <span>min</span>
                      </div>
                      <div>
                        <b id="cd-s">{cdState.s}</b>
                        <span>sec</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
              <hr className="rule" />
              <div className="when">
                <div>
                  <p className="place">
                    Sati Radhika Shanti Udyan, Uzan Bazar Riverfront, Guwahati
                  </p>
                </div>
                <div className="cta">
                  <a
                    className="btn btn-solid"
                    href="#register"
                    onClick={(e) => handlePick('pass', undefined, e)}
                  >
                    Get your free Family Pass
                  </a>
                  <a className="btn btn-ghost" href="#compete">
                    Enter a competition
                  </a>
                  <a
                    className="btn btn-ghost"
                    href="#register"
                    onClick={(e) => handlePick('stall', undefined, e)}
                  >
                    Book a stall
                  </a>
                </div>
              </div>
            </div>

            <div className="stats">
              <div className="wrap">
                <div>
                  <b data-count="7">7</b>
                  <span>days by the river</span>
                </div>
                <div>
                  <b data-count="6">6</b>
                  <span>competitions, cash prizes</span>
                </div>
                <div>
                  <b>Free</b>
                  <span>Family Pass + daily Lucky Draw</span>
                </div>
                <div>
                  <b data-count="8000" data-suffix="+">
                    8,000+
                  </b>
                  <span>came to Little Guwahati Festival</span>
                </div>
              </div>
            </div>
          </header>

          {/* Mobile Floating CTA */}
          <a
            className={`fcta${fctaHidden || modalOpen ? ' hide' : ''}`}
            id="fcta"
            href="#register"
            onClick={(e) => handlePick('pass', undefined, e)}
          >
            Get your free Family Pass <span aria-hidden="true">→</span>
          </a>

          {/* Place for everyone */}
          <section className="sec alt" id="you" aria-labelledby="you-h" style={{ scrollMarginTop: 72 }}>
            <div className="wrap">
              <div className="sec-head">
                <span className="label">A carnival for everyone</span>
                <h2 id="you-h">
                  There’s a place <span className="m">for you here.</span>
                </h2>
                <p className="voice">
                  Whoever you are, whatever you do, come and be part of it.
                </p>
              </div>
              <div className="grid4 you g3">
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('pass', undefined, e)}
                >
                  <span className="who">Families</span>
                  <b>Free Family Pass + lucky draw</b>
                </a>
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('dance', undefined, e)}
                >
                  <span className="who">Kids &amp; dancers</span>
                  <b>Dance: solo, duet and group</b>
                </a>
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('band', undefined, e)}
                >
                  <span className="who">Musicians</span>
                  <b>Battle of the Bands</b>
                </a>
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('art', undefined, e)}
                >
                  <span className="who">Artists</span>
                  <b>Art Competition</b>
                </a>
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('mic', undefined, e)}
                >
                  <span className="who">Singers, poets, comics</span>
                  <b>Open Mic, every day</b>
                </a>
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('creator', undefined, e)}
                >
                  <span className="who">Creators</span>
                  <b>Creator Challenge</b>
                </a>
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('panja', undefined, e)}
                >
                  <span className="who">Arm wrestling</span>
                  <b>Panja Championship</b>
                </a>
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('photography', undefined, e)}
                >
                  <span className="who">Photographers</span>
                  <b>Sunset Photography</b>
                </a>
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('zumba', undefined, e)}
                >
                  <span className="who">The last workout of 2026</span>
                  <b>Zumba</b>
                </a>
                <a
                  className="card link"
                  href="#register"
                  onClick={(e) => handlePick('stall', undefined, e)}
                >
                  <span className="who">Home businesses</span>
                  <b>Stalls by the river</b>
                </a>
                <a
                  className="card link hot"
                  href="#register"
                  onClick={(e) => handlePick('brand', undefined, e)}
                >
                  <span className="who">Brands</span>
                  <b>Partner with us</b>
                </a>
              </div>
            </div>
          </section>

          {/* Seven days line-up */}
          <section className="sec" id="lineup" aria-labelledby="nights-h">
            <div className="wrap">
              <div className="sec-head">
                <span className="label">Seven days</span>
                <h2 id="nights-h">
                  One big thing <span className="m">every day.</span>
                </h2>
              </div>
              <div className="nights">
                {NIGHTS.map((n, i) => (
                  <div className={`night${n.big ? ' big' : ''}`} key={n.date}>
                    <b>{n.date}</b>
                    <span className="t">{n.title}</span>
                    <span className="s">
                      {n.day}
                      {nightInLabels[i] && <span className="in">{nightInLabels[i]}</span>}
                    </span>
                  </div>
                ))}
              </div>
              <p className="every">
                <b>Every day:</b> the market, food lanes, sunset sessions on stage by
                the Brahmaputra and Open Mic.
              </p>
            </div>
          </section>

          {/* Competitions */}
          <section className="sec alt" id="compete" aria-labelledby="comp-h">
            <div className="wrap">
              <div className="sec-head">
                <span className="label">Competitions · entries open</span>
                <h2 id="comp-h">
                  Compete. <span className="m">Win cash prizes.</span>
                </h2>
                <p className="voice">
                  Eight competitions with cash prizes. Winners perform or are honoured at
                  Champions Night on 3 January.
                </p>
              </div>
              <div className="comps">
                <article className="card comp">
                  <div className="ch">
                    <h3>Dance</h3>
                    <span className="date">29 Dec</span>
                  </div>
                  <p>Any style. Solo, duet or group.</p>
                  <div className="cats">
                    <span className="tag">Kids · under 10</span>
                    <span className="tag">Junior · 10 to 17</span>
                    <span className="tag">Senior · 18 and above</span>
                  </div>
                  <p className="note">
                    Groups compete in the category of their oldest member.
                  </p>
                  <table className="prz fees">
                    <thead>
                      <tr>
                        <th>Entry fee</th>
                        <th>Solo</th>
                        <th>Duet</th>
                        <th>Group</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th>Kids</th>
                        <td>₹99</td>
                        <td>₹129</td>
                        <td>₹149</td>
                      </tr>
                      <tr>
                        <th>Junior</th>
                        <td>₹149</td>
                        <td>₹179</td>
                        <td>₹199</td>
                      </tr>
                      <tr>
                        <th>Senior</th>
                        <td>₹199</td>
                        <td>₹229</td>
                        <td>₹249</td>
                      </tr>
                    </tbody>
                  </table>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('dance', undefined, e)}
                  >
                    Register for Dance
                  </a>
                </article>

                <article className="card comp">
                  <div className="ch">
                    <h3>Battle of the Bands</h3>
                    <span className="date">30 Dec</span>
                  </div>
                  <p>
                    College and independent bands. The winner plays Champions Night.
                  </p>
                  <div className="cats">
                    <span className="tag">3-piece</span>
                    <span className="tag">4-piece</span>
                    <span className="tag">5-piece</span>
                  </div>
                  <p className="note">
                    <b>Only 10 bands.</b> Shortlisted from the music you send.
                  </p>
                  <p className="fee">
                    <span>Entry fee</span> ₹1,500 per band
                  </p>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('band', undefined, e)}
                  >
                    Register your band
                  </a>
                </article>

                <article className="card comp">
                  <div className="ch">
                    <h3>Art Competition</h3>
                    <span className="date">28 Dec</span>
                  </div>
                  <p>Paint or draw live, by the river, on opening day.</p>
                  <p className="fee">
                    <span>Entry fee</span> Kids ₹99 · Junior ₹149 · Senior ₹199
                  </p>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('art', undefined, e)}
                  >
                    Register for Art
                  </a>
                </article>

                <article className="card comp">
                  <div className="ch">
                    <h3>Open Mic</h3>
                    <span className="date">Every day</span>
                  </div>
                  <p>
                    Singing, poetry, stand-up or storytelling. Pick your day from 28
                    December to 3 January. The top 2 from each day perform in the final
                    on 3 January.
                  </p>
                  <p className="fee">
                    <span>Entry fee</span> Kids ₹99 · Junior ₹149 · Senior ₹199
                  </p>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('mic', undefined, e)}
                  >
                    Register for Open Mic
                  </a>
                </article>

                <article className="card comp dark">
                  <div className="ch">
                    <h3>City Mela Creator Challenge</h3>
                    <span className="date">All 7 days</span>
                  </div>
                  <p>
                    Come to the carnival, make a reel and post it as a collab with{' '}
                    <b>@citymelacelebrations</b> by 2 January. The best reels win cash
                    prizes.
                  </p>
                  <p className="note">Open to every creator, any follower count.</p>
                  <p className="fee">
                    <span>Entry fee</span> Free
                  </p>
                  <a
                    className="btn btn-solid sm"
                    href="#register"
                    onClick={(e) => handlePick('creator', undefined, e)}
                  >
                    Join the challenge
                  </a>
                </article>

                <article className="card comp">
                  <div className="ch">
                    <h3>Brahmaputra Panja Championship</h3>
                    <span className="date">Free entry</span>
                  </div>
                  <p>
                    Arm-wrestling showdown by the river. Open to all challengers.
                  </p>
                  <p className="fee">
                    <span>Entry fee</span> Free
                  </p>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('panja', undefined, e)}
                  >
                    Register for Panja
                  </a>
                </article>

                <article className="card comp">
                  <div className="ch">
                    <h3>Brahmaputra Sunset Photography</h3>
                    <span className="date">All 7 days</span>
                  </div>
                  <p>
                    Capture the golden hour over the Brahmaputra at the carnival.
                  </p>
                  <p className="fee">
                    <span>Entry fee</span> Free
                  </p>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('photography', undefined, e)}
                  >
                    Register for Photography
                  </a>
                </article>

                <article className="card comp">
                  <div className="ch">
                    <h3>Zumba</h3>
                    <span className="date">31 Dec</span>
                  </div>
                  <p>
                    <strong>The last workout of 2026.</strong> High-energy riverside Zumba session to wrap up the year together.
                  </p>
                  <p className="fee">
                    <span>Entry fee</span> Free
                  </p>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('zumba', undefined, e)}
                  >
                    Register for Zumba
                  </a>
                </article>
              </div>
            </div>
          </section>

          {/* Lucky Draw */}
          <section className="sec river" id="draw" aria-labelledby="draw-h">
            <div className="wrap">
              <div className="sec-head">
                <span className="label">Free to enter</span>
                <h2 id="draw-h">
                  The Great Brahmaputra <span className="m">Lucky Draw</span>
                </h2>
                <p className="voice">
                  Get your free Family Pass. Come every day. Win.
                </p>
              </div>
              <div className="steps" aria-label="How the Family Pass works">
                <div className="step">
                  <span className="n">1</span>
                  <b>Register free</b>
                  <p>One pass for the whole family.</p>
                </div>
                <div className="step">
                  <span className="n">2</span>
                  <b>Get your QR code</b>
                  <p>Show it at the Lucky Draw desk.</p>
                </div>
                <div className="step">
                  <span className="n">3</span>
                  <b>Come every day</b>
                  <p>Each visit is one more entry.</p>
                </div>
                <div className="step">
                  <span className="n">4</span>
                  <b>Win</b>
                  <p>Prizes drawn every day, the mega prize on 3 January.</p>
                </div>
              </div>
              <p className="fine">
                Prizes revealed soon. The Family Pass is free; the park entry ticket
                applies as per park rules.
              </p>
            </div>
          </section>

          {/* Stalls */}
          <section className="sec" id="stalls" aria-labelledby="st-h">
            <div className="wrap">
              <div className="sec-head">
                <span className="label">Stalls</span>
                <h2 id="st-h">
                  Take a stall <span className="m">by the river.</span>
                </h2>
                <p className="voice">Seven days of the city’s biggest crowds.</p>
              </div>
              <div className="chiprow">
                <span className="tag">Food</span>
                <span className="tag">Handloom</span>
                <span className="tag">Fashion</span>
                <span className="tag">Crafts</span>
                <span className="tag">Home bakers</span>
                <span className="tag">Gifts</span>
                <span className="tag">Brands</span>
              </div>
              <p className="stfrom">
                Starts from <b>₹2,500 a day</b>*
              </p>
              <div className="comps st3">
                <article className="card comp">
                  <div className="ch">
                    <h3>5×10 ft compact stall</h3>
                    <span className="date">₹2,500/day</span>
                  </div>
                  <p>
                    For home businesses, home bakers, handmade jewellery, first-timers
                    and college students. Share it with a friend.
                  </p>
                  <p className="fee">
                    <span>7 days</span> ₹17,500 + GST
                  </p>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('stall', '5×10 ft', e)}
                  >
                    Book a 5×10 stall
                  </a>
                </article>

                <article className="card comp">
                  <div className="ch">
                    <h3>10×10 ft brand stall</h3>
                    <span className="date">₹4,500/day</span>
                  </div>
                  <p>For brands and established businesses.</p>
                  <p className="fee">
                    <span>7 days</span> ₹31,500 + GST
                  </p>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('stall', '10×10 ft', e)}
                  >
                    Book a 10×10 stall
                  </a>
                </article>

                <article className="card comp">
                  <div className="ch">
                    <h3>Brand activation</h3>
                    <span className="date">₹5,000/day</span>
                  </div>
                  <p>
                    A 10×10 ft stall, and the only brand in your category at the
                    market.
                  </p>
                  <p className="fee">
                    <span>7 days</span> ₹35,000 + GST
                  </p>
                  <a
                    className="btn btn-ghost sm"
                    href="#register"
                    onClick={(e) => handlePick('stall', 'Brand activation', e)}
                  >
                    Book an activation
                  </a>
                </article>
              </div>
              <div className="stinfo">
                <p>
                  <b>Every stall gets</b> a table, 2 chairs, a light, a plug point, a
                  name board, a listing on our website and night security.
                </p>
                <p>
                  <b>Fewer days?</b> Book a minimum of 3 consecutive days: 5×10 ₹2,500 ·
                  10×10 ₹4,500 · Brand activation ₹6,000 a day.
                </p>
                <p>
                  <b>Payment:</b> full payment confirms your stall, or 50% to block it
                  and the balance by 15 December.
                </p>
                <p>
                  <b>Food stalls:</b> no LPG, no high-smoke or strong-smell items, and
                  every food stall brings its own garbage bags and bins.
                </p>
              </div>
              <p className="every">
                <b>Book by 10 December.</b> Rates go up by ₹300 a day after that.
                Stalls are allotted first come, first served. *Per-day rate when
                booked for all 7 days.
              </p>
            </div>
          </section>

          {/* Register Section */}
          <section
            className="sec reg alt"
            id="register"
            ref={regRef}
            aria-labelledby="reg-h"
          >
            <div className="wrap">
              <div className="intro">
                <span className="label">Register</span>
                <h2 id="reg-h">Be part of it</h2>
                <p className="voice">
                  Dedicated registration forms for everything: Family Pass,
                  competitions, stalls and brands.
                </p>
                <p>
                  Your details go to the City Mela team on WhatsApp. We’ll email your
                  confirmation with the details, rules and dates.
                </p>
              </div>

              <div
                className="card"
                style={{
                  padding: "30px",
                  background: "var(--paper)",
                  border: "2px solid var(--ink)",
                  borderRadius: "12px",
                  boxShadow: "0 24px 60px rgba(26, 26, 26, 0.08)",
                  gap: "20px",
                }}
              >
                <div className="field">
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 600,
                      letterSpacing: "0.2em",
                      textTransform: "uppercase",
                      color: "var(--maroon)",
                    }}
                  >
                    Choose a registration form
                  </span>
                  <div className="chips" style={{ marginTop: "12px" }}>
                    {(Object.keys(LABELS) as RegType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className="btn btn-ghost sm"
                        style={{ marginTop: 0, textTransform: "none", letterSpacing: "0.01em" }}
                        onClick={() => handlePick(t)}
                      >
                        {t === "art"
                          ? "Art Competition"
                          : t === "band"
                            ? "Battle of the Bands"
                            : t === "dance"
                              ? "Dance Competition"
                              : t === "creator"
                                ? "Creator Challenge"
                                : t === "panja"
                                  ? "Panja Championship"
                                  : t === "photography"
                                    ? "Sunset Photography"
                                    : t === "zumba"
                                      ? "Zumba (Last Workout of 2026)"
                                      : t === "stall"
                                        ? "Book a Stall"
                                        : LABELS[t]}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", paddingTop: "6px" }}>
                  <button
                    type="button"
                    className="btn btn-solid"
                    onClick={() => handlePick("pass")}
                  >
                    Get Free Family Pass →
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => handlePick("stall")}
                  >
                    Book a Stall
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Partners and Venue */}
          <section className="duo" aria-label="Partners and venue">
            <div className="wrap">
              <div className="cell">
                <span className="label">Brands &amp; partners</span>
                <h3>Put your brand on the riverfront</h3>
                <p>
                  Title, countdown, presenting and category partnerships across seven
                  days, including New Year’s Eve.
                </p>
                <div className="contact">
                  <span>
                    <b>Anupam Bora</b>, Partnerships
                  </span>
                  <span>
                    <span className="num">+91 90511 16151</span>
                    <button
                      className="copy"
                      type="button"
                      onClick={() => handleCopy('+91 90511 16151')}
                    >
                      {copiedKey === '+91 90511 16151' ? 'Copied' : 'Copy'}
                    </button>
                  </span>
                  <span>
                    <span className="num">citymelapartnerships@gmail.com</span>
                    <button
                      className="copy"
                      type="button"
                      onClick={() => handleCopy('citymelapartnerships@gmail.com')}
                    >
                      {copiedKey === 'citymelapartnerships@gmail.com' ? 'Copied' : 'Copy'}
                    </button>
                  </span>
                </div>
              </div>

              <div className="cell">
                <span className="label">The venue</span>
                <h3>Sati Radhika Shanti Udyan</h3>
                <p>
                  Uzan Bazar Riverfront, Guwahati. The park on the Brahmaputra, where
                  City Mela ran Little Guwahati Festival.
                </p>
                <a
                  className="btn btn-ghost"
                  style={{ alignSelf: 'flex-start' }}
                  href="https://www.google.com/maps/search/?api=1&query=Sati+Radhika+Shanti+Udyan+Uzan+Bazar+Guwahati"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Maps
                </a>
                <p className="note">Park entry ticket applies as per park rules.</p>
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section className="faq" aria-labelledby="faq-h">
            <div className="wrap">
              <div className="sec-head">
                <span className="label">Questions</span>
                <h2 id="faq-h" style={{ fontSize: 'clamp(34px,5vw,56px)' }}>
                  Good to know
                </h2>
              </div>
              <details>
                <summary>Who can take part?</summary>
                <p>
                  Everyone. Families, kids, students, artists, musicians, designers,
                  home businesses and brands. Pick what suits you in the form above.
                </p>
              </details>
              <details>
                <summary>How do the age categories work?</summary>
                <p>
                  Kids are under 10, Junior is 10 to 17, and Senior is 18 and above.
                  Groups compete in the category of their oldest member. Please carry
                  an age proof on competition day.
                </p>
              </details>
              <details>
                <summary>What do winners get?</summary>
                <p>
                  Cash prizes in every competition, revealed soon. Group and band
                  prizes go to the team. Winners perform or are honoured on the main
                  stage at Champions Night on 3 January.
                </p>
              </details>
              <details>
                <summary>How many bands can take part?</summary>
                <p>
                  Ten bands in the Battle of the Bands, selected from the work you
                  send when you register.
                </p>
              </details>
              <details>
                <summary>How does the Creator Challenge work?</summary>
                <p>
                  Visit the carnival on any day, shoot a reel about it, and post it as
                  a collab with @citymelacelebrations by 2 January. Register in the
                  form above so we can track your entry. The best reels win cash
                  prizes.
                </p>
              </details>
              <details>
                <summary>Is there an entry fee?</summary>
                <p>
                  Yes, for competitions. Kids (under 10): ₹99 single, ₹129 duet, ₹149
                  group. Junior (10 to 17): ₹149, ₹179, ₹199. Senior (18 and above):
                  ₹199, ₹229, ₹249. Art and Open Mic use the single rate. Battle of the
                  Bands is ₹1,500 per band. The Creator Challenge, Zumba and the Family
                  Pass are free. We’ll send payment details on WhatsApp after you
                  register.
                </p>
              </details>
              <details>
                <summary>Is the Family Pass really free?</summary>
                <p>
                  Yes. Register free, and every visit with your pass is an entry into
                  The Great Brahmaputra Lucky Draw. The park’s own entry ticket
                  applies as per park rules.
                </p>
              </details>
              <details>
                <summary>Is it family-friendly?</summary>
                <p>
                  Yes. It is a no-alcohol, no-smoking event for families, students and
                  everyone in between.
                </p>
              </details>
              <details>
                <summary>Who is behind it?</summary>
                <p>
                  City Mela, a unit of YWE Studios (OPC) Private Limited, the team
                  behind Little Guwahati Festival on the same riverfront.
                </p>
              </details>
            </div>
          </section>

          {/* Policies */}
          <section className="faq pol" id="policies" aria-labelledby="pol-h">
            <div className="wrap">
              <div className="sec-head">
                <span className="label">Policies</span>
                <h2 id="pol-h" style={{ fontSize: 'clamp(34px,5vw,56px)' }}>
                  Terms, payments and refunds
                </h2>
              </div>
              <details id="terms">
                <summary>Terms and conditions</summary>
                <div className="legal">
                  <p>
                    The Brahmaputra Winter Carnival is organised by City Mela, a unit
                    of YWE Studios (OPC) Private Limited. By registering, booking a
                    stall or paying a fee, you agree to these terms and to the full
                    terms and conditions published on citymela.space.
                  </p>
                  <p>
                    Competition entries must follow the rules sent with your
                    confirmation, including age categories and age proof. The
                    organisers’ and judges’ decisions are final. Stall holders must
                    follow the stall rules, including the food stall rules. The
                    carnival is a no-alcohol, no-smoking event. The Family Pass is
                    free; the park’s own entry ticket applies as per park rules.
                  </p>
                  <p>
                    City Mela is not liable for delays, changes or cancellation caused
                    by events beyond its reasonable control, including natural
                    calamities, government or authority orders, public emergencies or
                    severe weather (force majeure).
                  </p>
                </div>
              </details>
              <details id="refunds">
                <summary>Payments, refunds and cancellation</summary>
                <div className="legal">
                  <p>
                    Payments are processed securely by Razorpay. City Mela does not
                    see or store your card or bank details. Stall fees are subject to
                    GST as applicable; a tax invoice is issued on receipt of payment.
                  </p>
                  <p>
                    <b>Competition entry fees</b> are non-refundable once paid. Battle
                    of the Bands fees are collected only after you are shortlisted.
                  </p>
                  <p>
                    <b>Stalls:</b> cancellations requested in writing by 15 December
                    2026 receive a refund of 50% of the amount paid. No refund is made
                    for cancellations after 15 December or for days not used.
                  </p>
                  <p>
                    <b>If City Mela cancels</b> a competition or the carnival, fees
                    paid for it are refunded in full. In a force majeure event, City
                    Mela may reschedule; amounts paid are carried over to the new
                    dates.
                  </p>
                  <p>
                    Approved refunds are made to the original payment method within 7
                    to 10 working days. To request one, email mailcitymela@gmail.com
                    with your name, phone number and payment ID.
                  </p>
                </div>
              </details>
              <details id="delivery">
                <summary>Delivery of services</summary>
                <div className="legal">
                  <p>
                    No physical goods are shipped. After payment, your confirmation is
                    sent to your email and WhatsApp within 48 hours. Competition
                    entries, stalls and all services are delivered at Sati Radhika
                    Shanti Udyan, Uzan Bazar Riverfront, Guwahati, on the carnival
                    dates, 28 December 2026 to 3 January 2027.
                  </p>
                </div>
              </details>
              <details id="privacy">
                <summary>Privacy policy</summary>
                <div className="legal">
                  <p>
                    We collect the details you enter in the registration form (name,
                    phone, email and registration details) to process your
                    registration, confirm payments, run the Lucky Draw and contact you
                    about the carnival.
                  </p>
                  <p>
                    We share your details with carnival partners only if you tick the
                    optional consent box. We do not sell your data. Payment details
                    are handled by Razorpay under its own privacy policy. To have your
                    details deleted, email mailcitymela@gmail.com.
                  </p>
                </div>
              </details>
              <details id="contact" open>
                <summary>Contact us</summary>
                <div className="legal">
                  <p>
                    <b>YWE Studios (OPC) Private Limited</b> (City Mela)
                    <br />
                    Guwahati, Assam, India
                  </p>
                  <p>
                    Email: mailcitymela@gmail.com · Phone / WhatsApp: +91 91810 51445
                    <br />
                    Brands and partnerships: citymelapartnerships@gmail.com · +91
                    90511 16151
                  </p>
                </div>
              </details>
            </div>
          </section>

          {/* Footer */}
          <footer>
            <svg className="gam" width="100%" height="56" aria-hidden="true">
              <defs>
                <pattern id="gf" width="56" height="56" patternUnits="userSpaceOnUse">
                  {!reducedMotion && (
                    <animateTransform
                      className="drift"
                      attributeName="patternTransform"
                      type="translate"
                      from="0 0"
                      to="56 0"
                      dur="6s"
                      repeatCount="indefinite"
                    />
                  )}
                  <path d="M28,17 L40,28 L28,39 L16,28Z" fill="#B8862B" />
                  <rect x="2" y="24" width="6" height="9" fill="#B8862B" />
                  <rect x="48" y="24" width="6" height="9" fill="#B8862B" />
                </pattern>
              </defs>
              <rect width="100%" height="56" fill="#FAF6EE" />
              <rect width="100%" height="7" fill="#B8862B" />
              <rect y="10" width="100%" height="3" fill="#B8862B" />
              <rect width="100%" height="56" fill="url(#gf)" />
              <rect y="44" width="100%" height="3" fill="#B8862B" />
              <rect y="49" width="100%" height="7" fill="#B8862B" />
            </svg>
            <div className="wrap">
              <div className="fbrand">
                <span className="badge">
                  <img src="/images/bwc-badge.png" alt="City Mela" />
                </span>
                <div>
                  <span className="label">City Mela presents</span>
                  <p className="big">Brahmaputra Winter Carnival</p>
                </div>
              </div>
              <div>
                <p>
                  citymela.space · @citymelacelebrations ·{' '}
                  <span className="num">+91 91810 51445</span>
                </p>
                <p>City Mela is a unit of YWE Studios (OPC) Private Limited</p>
                <p className="flinks">
                  <a href="#terms">Terms</a>
                  <a href="#refunds">Refunds &amp; cancellation</a>
                  <a href="#delivery">Delivery</a>
                  <a href="#privacy">Privacy</a>
                  <a href="#contact">Contact us</a>
                </p>
              </div>
            </div>
          </footer>
        </>
      )}
      {/* ================= STANDALONE REGISTRATION ROUTE ================= */}
      {standaloneFormType && (
        <main
          key={regType}
          className="bwc-section"
          style={{
            minHeight: "100vh",
            background: "linear-gradient(180deg, #F6EFE2 0%, #EFE4CF 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            padding: "28px 16px 64px",
            boxSizing: "border-box",
          }}
        >
          <div style={{ width: "100%", maxWidth: 620, marginBottom: 14 }}>
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13.5,
                fontWeight: 700,
                color: "var(--ink)",
                textDecoration: "none",
                padding: "6px 12px",
                borderRadius: 8,
                background: "rgba(255,255,255,0.7)",
                border: "1.5px solid var(--ink)",
              }}
            >
              <ArrowLeft size={15} />
              Back to Brahmaputra Winter Carnival
            </Link>
          </div>
          <div
            style={{
              background: "var(--cream)",
              color: "var(--ink)",
              borderRadius: 16,
              border: "2px solid var(--ink)",
              boxShadow: "0 25px 60px rgba(0, 0, 0, 0.55), 8px 8px 0 var(--maroon)",
              width: "100%",
              maxWidth: 620,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              position: "relative",
            }}
          >
            {/* Fixed Modal Header */}
            <div
              style={{
                background: "var(--maroon)",
                color: "#FAF6EE",
                padding: "18px 22px",
                borderBottom: "2px solid var(--ink)",
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 12,
                flexShrink: 0,
              }}
            >
              <div>
                <span
                  style={{
                    display: "inline-block",
                    background: "#FAF6EE",
                    color: "var(--ink)",
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "0.14em",
                    padding: "3px 10px",
                    borderRadius: 6,
                    textTransform: "uppercase",
                    marginBottom: 8,
                  }}
                >
                  Brahmaputra Winter Carnival · 28 Dec – 3 Jan
                </span>
                <h3 style={{ margin: 0, color: "#fff", fontSize: "clamp(22px, 3vw, 28px)" }}>
                  {LABELS[regType]}
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "rgba(250, 246, 238, 0.88)" }}>
                  Sati Radhika Shanti Udyan, Uzan Bazar Riverfront, Guwahati
                </p>
              </div>
            </div>

            {/* Scrollable Modal Body */}
            <div
              ref={modalBodyRef}
              style={{
                flex: "1 1 auto",
                overflowY: standaloneFormType ? "visible" : "auto",
                WebkitOverflowScrolling: "touch",
                padding: "22px 24px 28px",
              }}
            >
              {doneData?.payable ? (
                <div id="f-done" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Step Progress & Back Navigation */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      type="button"
                      disabled={
                        doneData.payStatus === 'opening' ||
                        doneData.payStatus === 'verifying'
                      }
                      onClick={() => {
                        setDoneData(null)
                        setFErr('')
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'transparent',
                        border: '1.5px solid #D9C8B0',
                        borderRadius: 8,
                        padding: '6px 12px',
                        fontSize: 13,
                        fontWeight: 700,
                        color: '#1C1712',
                        cursor:
                          doneData.payStatus === 'opening' ||
                            doneData.payStatus === 'verifying'
                            ? 'not-allowed'
                            : 'pointer',
                        opacity:
                          doneData.payStatus === 'opening' ||
                            doneData.payStatus === 'verifying'
                            ? 0.5
                            : 1,
                      }}
                    >
                      <ArrowLeft size={14} />
                      <span>Edit details</span>
                    </button>

                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          color: '#1F7A4D',
                        }}
                      >
                        <CheckCircle2 size={14} />
                        Details
                      </span>
                      <span style={{ color: '#B8862B' }}>→</span>
                      <span
                        style={{
                          background: '#A8741A',
                          color: '#FFFFFF',
                          padding: '3px 10px',
                          borderRadius: 999,
                          border: '1.5px solid #1C1712',
                        }}
                      >
                        2. Payment
                      </span>
                    </div>
                  </div>

                  {/* Order Summary Card */}
                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '2px solid #1C1712',
                      borderRadius: 14,
                      overflow: 'hidden',
                      boxShadow: '4px 4px 0 #E5D6BC',
                    }}
                  >
                    {/* Summary Header */}
                    <div
                      style={{
                        padding: '12px 16px',
                        background: '#F3EBDB',
                        borderBottom: '1.5px solid #1C1712',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          letterSpacing: '0.12em',
                          textTransform: 'uppercase',
                          color: '#7E560F',
                        }}
                      >
                        Order Summary
                      </span>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          color: '#1C1712',
                        }}
                      >
                        {doneData.label}
                      </span>
                    </div>

                    {/* Applicant & Selection Info */}
                    <div
                      style={{
                        padding: '14px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        fontSize: 13.5,
                        color: '#3F372E',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <span style={{ color: '#6E6254' }}>Applicant</span>
                        <strong style={{ color: '#1C1712', textAlign: 'right' }}>
                          {doneData.name}
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <span style={{ color: '#6E6254' }}>Email</span>
                        <span style={{ color: '#1C1712', fontWeight: 600, textAlign: 'right', wordBreak: 'break-word' }}>
                          {doneData.email}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <span style={{ color: '#6E6254' }}>Phone</span>
                        <span className="num" style={{ color: '#1C1712', fontWeight: 600 }}>
                          {doneData.phone}
                        </span>
                      </div>

                      {doneData.details
                        .split(' | ')
                        .filter(
                          (part) =>
                            part &&
                            !part.startsWith('Registration fee:') &&
                            !part.startsWith('Stall fee:') &&
                            !part.startsWith('Partner offers:')
                        )
                        .map((part, idx) => {
                          const colonIdx = part.indexOf(':')
                          if (colonIdx === -1) return null
                          const k = part.slice(0, colonIdx).trim()
                          const v = part.slice(colonIdx + 1).trim()
                          return (
                            <div
                              key={`${k}-${idx}`}
                              style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}
                            >
                              <span style={{ color: '#6E6254', flexShrink: 0 }}>{k}</span>
                              <span
                                style={{
                                  color: '#1C1712',
                                  fontWeight: 600,
                                  textAlign: 'right',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {v}
                              </span>
                            </div>
                          )
                        })}
                    </div>

                    {/* Fee Breakdown */}
                    <div
                      style={{
                        padding: '14px 16px',
                        background: '#FAF6EE',
                        borderTop: '1.5px dashed #B8862B',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 13.5,
                          color: '#5A5045',
                        }}
                      >
                        <span>{doneData.type === 'stall' ? 'Stall fee' : 'Registration fee'}</span>
                        <span className="num" style={{ fontWeight: 700, color: '#1C1712' }}>
                          ₹{(doneData.fee || 0).toLocaleString('en-IN')}
                        </span>
                      </div>

                      {doneData.gst > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 13.5,
                            color: '#5A5045',
                          }}
                        >
                          <span>GST (18%)</span>
                          <span className="num" style={{ fontWeight: 700, color: '#1C1712' }}>
                            ₹{doneData.gst.toLocaleString('en-IN')}
                          </span>
                        </div>
                      )}

                      <div
                        style={{
                          borderTop: '1.5px solid #D9C8B0',
                          paddingTop: 10,
                          marginTop: 2,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                        }}
                      >
                        <span style={{ fontSize: 15, fontWeight: 800, color: '#1C1712' }}>
                          Total Payable
                        </span>
                        <span
                          className="num"
                          style={{ fontSize: 22, fontWeight: 900, color: '#A8741A' }}
                        >
                          ₹{doneData.total.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Verifying Payment Banner */}
                  {doneData.payStatus === 'verifying' && (
                    <div
                      role="status"
                      aria-live="polite"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '13px 16px',
                        borderRadius: 10,
                        background: '#F3EBDB',
                        border: '2px solid #A8741A',
                        color: '#1C1712',
                        fontSize: 14,
                        fontWeight: 700,
                      }}
                    >
                      <Loader2
                        size={18}
                        className="animate-spin"
                        style={{ color: '#A8741A', flexShrink: 0 }}
                      />
                      <span>Confirming your payment &amp; issuing your QR pass…</span>
                    </div>
                  )}

                  {/* Error Feedback Banner */}
                  {fErr && (
                    <div
                      role="alert"
                      style={{
                        padding: '11px 14px',
                        borderRadius: 10,
                        background: '#FEF2F2',
                        border: '1.5px solid #DC2626',
                        color: '#991B1B',
                        fontSize: 13.5,
                        fontWeight: 600,
                        lineHeight: 1.45,
                      }}
                    >
                      {fErr}
                    </div>
                  )}

                  {/* Paid / Pending Fallback Confirmation */}
                  {doneData.payStatus === 'paid' && (
                    <p className="payok" id="f-paid">
                      <b>Payment received.</b> Payment ID {doneData.paidId}. Your
                      confirmation is on its way to {doneData.email}.
                    </p>
                  )}

                  {/* Primary Pay CTA */}
                  {doneData.payStatus !== 'paid' && (
                    <button
                      ref={payBtnRef}
                      type="button"
                      id="f-pay"
                      disabled={
                        doneData.payStatus === 'opening' ||
                        doneData.payStatus === 'verifying'
                      }
                      onClick={handleStartPay}
                      style={{
                        width: '100%',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 9,
                        background: '#A8741A',
                        color: '#FFFFFF',
                        border: '2px solid #1C1712',
                        boxShadow: '0 4px 0 #1C1712',
                        borderRadius: 10,
                        padding: '14px 20px',
                        fontSize: 15,
                        fontWeight: 800,
                        letterSpacing: '0.02em',
                        cursor:
                          doneData.payStatus === 'opening' ||
                            doneData.payStatus === 'verifying'
                            ? 'wait'
                            : 'pointer',
                        opacity:
                          doneData.payStatus === 'opening' ||
                            doneData.payStatus === 'verifying'
                            ? 0.8
                            : 1,
                      }}
                    >
                      {doneData.payStatus === 'opening' ||
                        doneData.payStatus === 'verifying' ? (
                        <>
                          <Loader2 size={17} className="animate-spin" />
                          <span>
                            {doneData.payStatus === 'verifying'
                              ? 'Verifying Payment…'
                              : 'Opening Razorpay Checkout…'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Lock size={16} />
                          <span>Pay ₹{doneData.total.toLocaleString('en-IN')} Securely</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* QR Pass button if already paid */}
                  {doneData.ticketId && doneData.payStatus === 'paid' && (
                    <a
                      className="btn btn-pass"
                      href={`/pass/${encodeURIComponent(doneData.ticketId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ width: '100%', justifyContent: 'center', textAlign: 'center' }}
                    >
                      View Digital QR Pass
                    </a>
                  )}

                  {/* Security & Payment Methods Bar */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      paddingTop: 2,
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#1F7A4D',
                      }}
                    >
                      <ShieldCheck size={15} />
                      <span>Secured by Razorpay · UPI, GPay, Cards &amp; NetBanking</span>
                    </div>
                    <p style={{ margin: 0, fontSize: 12.5, color: '#6E6254' }}>
                      Need help with payment?{' '}
                      <a
                        ref={waBtnRef}
                        id="f-wa"
                        href={doneData.waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          color: '#1C1712',
                          fontWeight: 700,
                          textDecoration: 'underline',
                        }}
                      >
                        Chat on WhatsApp ({doneData.waNumDisplay})
                      </a>
                    </p>
                  </div>
                </div>
              ) : (
                <form id="lead" onSubmit={handleSubmit} noValidate style={{ background: "transparent", border: 0, borderRadius: 0, padding: 0, boxShadow: "none" }}>
                  <div className="field">
                    <label htmlFor="f-name">Contact person’s name</label>
                    <input
                      ref={formNameRef}
                      id="f-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      value={fName}
                      onChange={(e) => setFName(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="f-phone">Phone / WhatsApp</label>
                    <input
                      ref={formPhoneRef}
                      id="f-phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="Enter 10-digit WhatsApp number"
                      value={fPhone}
                      onChange={(e) => setFPhone(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="f-email">Email</label>
                    <input
                      ref={formEmailRef}
                      id="f-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="Enter your email address"
                      value={fEmail}
                      onChange={(e) => setFEmail(e.target.value)}
                    />
                    <p className="note">Your confirmation will be sent to this email.</p>
                  </div>

                  {regType === 'pass' && (
                    <div className="grp" data-for="pass">
                      <div className="field">
                        <label htmlFor="p-size">Family members coming</label>
                        <input
                          id="p-size"
                          type="text"
                          inputMode="numeric"
                          placeholder="Enter number of family members"
                          value={pSize}
                          onChange={(e) => setPSize(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="p-area">Your area in Guwahati</label>
                        <input
                          id="p-area"
                          type="text"
                          placeholder="Enter your area or locality"
                          value={pArea}
                          onChange={(e) => setPArea(e.target.value)}
                        />
                      </div>
                      <fieldset className="field">
                        <legend>Event add-ons (optional)</legend>
                        <p className="note" style={{ marginTop: 0, marginBottom: 8 }}>
                          Want to join any events or competitions along with your Family Pass? Select all that apply.
                        </p>
                        <div className="chips">
                          {(Object.keys(LABELS) as RegType[])
                            .filter(
                              (t) =>
                                t !== 'pass' &&
                                t !== 'band' &&
                                t !== 'stall' &&
                                t !== 'brand'
                            )
                            .map((t) => {
                              const checked = pAddons.includes(t)
                              const priceHint =
                                t === 'dance' || t === 'art' || t === 'mic'
                                  ? ' · ₹99+'
                                  : ' · Free'
                              const shortLabel =
                                t === 'art'
                                  ? 'Art'
                                  : t === 'dance'
                                    ? 'Dance'
                                    : t === 'creator'
                                      ? 'Creator Challenge'
                                      : t === 'panja'
                                        ? 'Panja Championship'
                                        : t === 'photography'
                                          ? 'Sunset Photography'
                                          : t === 'zumba'
                                            ? 'Zumba (Last workout of 2026)'
                                            : LABELS[t]
                              return (
                                <label className="chip" key={t}>
                                  <input
                                    type="checkbox"
                                    name="p-addons"
                                    value={t}
                                    checked={checked}
                                    onChange={() => togglePassAddon(t)}
                                  />
                                  <span>
                                    {shortLabel}
                                    <span style={{ opacity: 0.72, fontSize: '0.9em' }}>
                                      {priceHint}
                                    </span>
                                  </span>
                                </label>
                              )
                            })}
                        </div>
                        {/* Paid add-on category selectors */}
                        {pAddons.includes('dance') && (
                          <div
                            style={{
                              marginTop: 12,
                              padding: '12px 14px',
                              borderRadius: 10,
                              background: '#fff',
                              border: '1.5px solid rgba(28, 23, 18, 0.2)',
                            }}
                          >
                            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, color: '#1C1712' }}>
                              Dance Competition — ₹{DANCE_FEE_TABLE[dFormat][getAgeIndex(dAge)]}
                            </div>
                            <div className="chips" style={{ marginBottom: 8 }}>
                              {(['Solo', 'Duet', 'Group'] as DanceFormat[]).map((fmt) => (
                                <label className="chip" key={`p-d-fmt-${fmt}`}>
                                  <input
                                    type="radio"
                                    name="p-d-format"
                                    value={fmt}
                                    checked={dFormat === fmt}
                                    onChange={() => setDFormat(fmt)}
                                  />
                                  <span>{fmt}</span>
                                </label>
                              ))}
                            </div>
                            <div className="chips">
                              {(
                                [
                                  { v: 'Kids (under 10)', l: 'Kids · under 10' },
                                  { v: 'Junior (10 to 17)', l: 'Junior · 10 to 17' },
                                  { v: 'Senior (18 and above)', l: 'Senior · 18+' },
                                ] as { v: AgeCat; l: string }[]
                              ).map((cat) => (
                                <label className="chip" key={`p-d-age-${cat.v}`}>
                                  <input
                                    type="radio"
                                    name="p-d-age"
                                    value={cat.v}
                                    checked={dAge === cat.v}
                                    onChange={() => setDAge(cat.v)}
                                  />
                                  <span>{cat.l}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}
                        {pAddons.includes('art') && (
                          <div
                            style={{
                              marginTop: 10,
                              padding: '12px 14px',
                              borderRadius: 10,
                              background: '#fff',
                              border: '1.5px solid rgba(28, 23, 18, 0.2)',
                            }}
                          >
                            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, color: '#1C1712' }}>
                              Art Competition — ₹{SINGLE_AGE_FEES[getAgeIndex(aAge)]}
                            </div>
                            <div className="chips">
                              {(
                                [
                                  { v: 'Kids (under 10)', l: 'Kids · under 10' },
                                  { v: 'Junior (10 to 17)', l: 'Junior · 10 to 17' },
                                  { v: 'Senior (18 and above)', l: 'Senior · 18+' },
                                ] as { v: AgeCat; l: string }[]
                              ).map((cat) => (
                                <label className="chip" key={`p-a-age-${cat.v}`}>
                                  <input
                                    type="radio"
                                    name="p-a-age"
                                    value={cat.v}
                                    checked={aAge === cat.v}
                                    onChange={() => setAAge(cat.v)}
                                  />
                                  <span>{cat.l}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}
                        {pAddons.includes('mic') && (
                          <div
                            style={{
                              marginTop: 10,
                              padding: '12px 14px',
                              borderRadius: 10,
                              background: '#fff',
                              border: '1.5px solid rgba(28, 23, 18, 0.2)',
                            }}
                          >
                            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, color: '#1C1712' }}>
                              Open Mic — ₹{SINGLE_AGE_FEES[getAgeIndex(mAge)]}
                            </div>
                            <div className="chips">
                              {(
                                [
                                  { v: 'Kids (under 10)', l: 'Kids · under 10' },
                                  { v: 'Junior (10 to 17)', l: 'Junior · 10 to 17' },
                                  { v: 'Senior (18 and above)', l: 'Senior · 18+' },
                                ] as { v: AgeCat; l: string }[]
                              ).map((cat) => (
                                <label className="chip" key={`p-m-age-${cat.v}`}>
                                  <input
                                    type="radio"
                                    name="p-m-age"
                                    value={cat.v}
                                    checked={mAge === cat.v}
                                    onChange={() => setMAge(cat.v)}
                                  />
                                  <span>{cat.l}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}
                        {pAddons.length > 0 && (() => {
                          const danceFee = pAddons.includes('dance')
                            ? DANCE_FEE_TABLE[dFormat][getAgeIndex(dAge)]
                            : 0
                          const artFee = pAddons.includes('art')
                            ? SINGLE_AGE_FEES[getAgeIndex(aAge)]
                            : 0
                          const micFee = pAddons.includes('mic')
                            ? SINGLE_AGE_FEES[getAgeIndex(mAge)]
                            : 0
                          const totalAddonFee = danceFee + artFee + micFee
                          return (
                            <div
                              style={{
                                marginTop: 12,
                                padding: '12px 14px',
                                borderRadius: 10,
                                background: 'rgba(176, 121, 14, 0.08)',
                                border: '1px solid rgba(176, 121, 14, 0.35)',
                                fontSize: 12.5,
                                color: '#1C1712',
                                lineHeight: 1.55,
                              }}
                            >
                              <div style={{ fontWeight: 700, marginBottom: 4 }}>
                                Family Pass (Free) + {pAddons.length} Add-on{pAddons.length > 1 ? 's' : ''}
                              </div>
                              <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>
                                {pAddons.map((t) => {
                                  const itemFee =
                                    t === 'dance'
                                      ? danceFee
                                      : t === 'art'
                                      ? artFee
                                      : t === 'mic'
                                      ? micFee
                                      : 0
                                  const itemDetail =
                                    t === 'dance'
                                      ? ` (${dFormat}, ${dAge})`
                                      : t === 'art'
                                      ? ` (${aAge})`
                                      : t === 'mic'
                                      ? ` (${mAge})`
                                      : ''
                                  return (
                                    <li key={t}>
                                      {LABELS[t]}
                                      {itemDetail} —{' '}
                                      <b>{itemFee > 0 ? `₹${itemFee}` : 'Free'}</b>
                                    </li>
                                  )
                                })}
                              </ul>
                              <div
                                style={{
                                  borderTop: '1px dashed rgba(28, 23, 18, 0.25)',
                                  paddingTop: 6,
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  fontWeight: 800,
                                  fontSize: 13.5,
                                }}
                              >
                                <span>Total Payable</span>
                                <span>
                                  {totalAddonFee > 0 ? `₹${totalAddonFee.toLocaleString('en-IN')}` : 'Free'}
                                </span>
                              </div>
                              <div style={{ marginTop: 4, color: '#5A4E40', fontSize: 12 }}>
                                {totalAddonFee > 0
                                  ? 'Click below to proceed to the secure Razorpay payment page.'
                                  : 'No payment required — you’ll go straight to your QR pass.'}
                              </div>
                            </div>
                          )
                        })()}
                      </fieldset>
                    </div>
                  )}

                  {regType === 'dance' && (
                    <div className="grp" data-for="dance">
                      <div className="field">
                        <label htmlFor="d-name">Dancer or team name</label>
                        <input
                          ref={dNameRef}
                          id="d-name"
                          type="text"
                          placeholder="Enter dancer or team name"
                          value={dName}
                          onChange={(e) => setDName(e.target.value)}
                        />
                      </div>
                      <fieldset className="field">
                        <legend>Entry</legend>
                        <div className="chips">
                          {(['Solo', 'Duet', 'Group'] as DanceFormat[]).map((fmt) => (
                            <label className="chip" key={fmt}>
                              <input
                                type="radio"
                                name="d-format"
                                value={fmt}
                                checked={dFormat === fmt}
                                onChange={() => setDFormat(fmt)}
                              />
                              <span>{fmt}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <fieldset className="field">
                        <legend>Age category</legend>
                        <div className="chips">
                          {(
                            [
                              { v: 'Kids (under 10)', l: 'Kids · under 10' },
                              { v: 'Junior (10 to 17)', l: 'Junior · 10 to 17' },
                              { v: 'Senior (18 and above)', l: 'Senior · 18+' },
                            ] as { v: AgeCat; l: string }[]
                          ).map((cat) => (
                            <label className="chip" key={cat.v}>
                              <input
                                type="radio"
                                name="d-age"
                                value={cat.v}
                                checked={dAge === cat.v}
                                onChange={() => setDAge(cat.v)}
                              />
                              <span>{cat.l}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <div className="field">
                        <label htmlFor="d-size">Number of dancers (duet or group)</label>
                        <input
                          id="d-size"
                          type="text"
                          inputMode="numeric"
                          placeholder="Enter number of dancers"
                          value={dSize}
                          onChange={(e) => setDSize(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="d-style">Dance style (optional)</label>
                        <input
                          id="d-style"
                          type="text"
                          placeholder="Enter dance style (optional)"
                          value={dStyle}
                          onChange={(e) => setDStyle(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {regType === 'band' && (
                    <div className="grp" data-for="band">
                      <div className="field">
                        <label htmlFor="b-name">Band name</label>
                        <input
                          ref={bNameRef}
                          id="b-name"
                          type="text"
                          placeholder="Enter your band name"
                          value={bName}
                          onChange={(e) => setBName(e.target.value)}
                        />
                      </div>
                      <fieldset className="field">
                        <legend>Line-up</legend>
                        <div className="chips">
                          {['3-piece', '4-piece', '5-piece'].map((sz) => (
                            <label className="chip" key={sz}>
                              <input
                                type="radio"
                                name="b-size"
                                value={sz}
                                checked={bSize === sz}
                                onChange={() => setBSize(sz)}
                              />
                              <span>{sz}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <div className="field">
                        <label htmlFor="b-genre">Genre</label>
                        <input
                          id="b-genre"
                          type="text"
                          placeholder="Enter your music genre"
                          value={bGenre}
                          onChange={(e) => setBGenre(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="b-link">Link to your music</label>
                        <input
                          ref={bLinkRef}
                          id="b-link"
                          type="text"
                          placeholder="Paste Instagram, YouTube, or Spotify link"
                          value={bLink}
                          onChange={(e) => setBLink(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {regType === 'art' && (
                    <div className="grp" data-for="art">
                      <div className="field">
                        <label htmlFor="a-name">Artist’s name</label>
                        <input
                          ref={aNameRef}
                          id="a-name"
                          type="text"
                          placeholder="Enter artist’s full name"
                          value={aName}
                          onChange={(e) => setAName(e.target.value)}
                        />
                      </div>
                      <fieldset className="field">
                        <legend>Age category</legend>
                        <div className="chips">
                          {(
                            [
                              { v: 'Kids (under 10)', l: 'Kids · under 10' },
                              { v: 'Junior (10 to 17)', l: 'Junior · 10 to 17' },
                              { v: 'Senior (18 and above)', l: 'Senior · 18+' },
                            ] as { v: AgeCat; l: string }[]
                          ).map((cat) => (
                            <label className="chip" key={cat.v}>
                              <input
                                type="radio"
                                name="a-age"
                                value={cat.v}
                                checked={aAge === cat.v}
                                onChange={() => setAAge(cat.v)}
                              />
                              <span>{cat.l}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    </div>
                  )}

                  {regType === 'mic' && (
                    <div className="grp" data-for="mic">
                      <div className="field">
                        <label htmlFor="m-name">Performer’s name</label>
                        <input
                          ref={mNameRef}
                          id="m-name"
                          type="text"
                          placeholder="Enter performer’s full name"
                          value={mName}
                          onChange={(e) => setMName(e.target.value)}
                        />
                      </div>
                      <fieldset className="field">
                        <legend>Age category</legend>
                        <div className="chips">
                          {(
                            [
                              { v: 'Kids (under 10)', l: 'Kids · under 10' },
                              { v: 'Junior (10 to 17)', l: 'Junior · 10 to 17' },
                              { v: 'Senior (18 and above)', l: 'Senior · 18+' },
                            ] as { v: AgeCat; l: string }[]
                          ).map((cat) => (
                            <label className="chip" key={cat.v}>
                              <input
                                type="radio"
                                name="m-age"
                                value={cat.v}
                                checked={mAge === cat.v}
                                onChange={() => setMAge(cat.v)}
                              />
                              <span>{cat.l}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <fieldset className="field">
                        <legend>Act</legend>
                        <div className="chips">
                          {['Singing', 'Poetry', 'Stand-up', 'Storytelling'].map((act) => (
                            <label className="chip" key={act}>
                              <input
                                type="radio"
                                name="m-act"
                                value={act}
                                checked={mAct === act}
                                onChange={() => setMAct(act)}
                              />
                              <span>{act}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <fieldset className="field">
                        <legend>Preferred day</legend>
                        <div className="chips">
                          {['28 Dec', '29 Dec', '30 Dec', '31 Dec', '1 Jan', '2 Jan', '3 Jan'].map(
                            (day) => (
                              <label className="chip" key={day}>
                                <input
                                  type="radio"
                                  name="m-day"
                                  value={day}
                                  checked={mDay === day}
                                  onChange={() => setMDay(day)}
                                />
                                <span>{day}</span>
                              </label>
                            )
                          )}
                        </div>
                      </fieldset>
                    </div>
                  )}

                  {regType === 'creator' && (
                    <div className="grp" data-for="creator">
                      <div className="field">
                        <label htmlFor="c-handle">Instagram handle</label>
                        <input
                          ref={cHandleRef}
                          id="c-handle"
                          type="text"
                          placeholder="Enter your Instagram handle"
                          value={cHandle}
                          onChange={(e) => setCHandle(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="c-foll">Followers (optional)</label>
                        <input
                          id="c-foll"
                          type="text"
                          placeholder="Enter follower count (optional)"
                          value={cFoll}
                          onChange={(e) => setCFoll(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {regType === 'panja' && (
                    <div className="grp" data-for="panja">
                      <div className="field">
                        <label htmlFor="panja-age">Age</label>
                        <input
                          ref={panjaAgeRef}
                          id="panja-age"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          placeholder="Enter your age"
                          value={panjaAge}
                          onChange={(e) => setPanjaAge(e.target.value)}
                        />
                      </div>
                      <fieldset className="field">
                        <legend>Gender</legend>
                        <div className="chips">
                          {['Male', 'Female', 'Other'].map((g) => (
                            <label className="chip" key={g}>
                              <input
                                type="radio"
                                name="panja-gender"
                                value={g}
                                checked={panjaGender === g}
                                onChange={() => setPanjaGender(g)}
                              />
                              <span>{g}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    </div>
                  )}

                  {regType === 'photography' && (
                    <div className="grp" data-for="photography">
                      <div className="field">
                        <label htmlFor="photo-age">Age</label>
                        <input
                          ref={photoAgeRef}
                          id="photo-age"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          placeholder="Enter your age"
                          value={photoAge}
                          onChange={(e) => setPhotoAge(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="photo-handle">Social media handle</label>
                        <input
                          ref={photoHandleRef}
                          id="photo-handle"
                          type="text"
                          placeholder="Enter your Instagram / social media handle"
                          value={photoHandle}
                          onChange={(e) => setPhotoHandle(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {regType === 'zumba' && (
                    <div className="grp" data-for="zumba">
                      <p className="note" style={{ marginTop: 0, marginBottom: 12, fontWeight: 700, color: '#1C1712' }}>
                      </p>
                      <div className="field">
                        <label htmlFor="zumba-age">Age</label>
                        <input
                          ref={zumbaAgeRef}
                          id="zumba-age"
                          type="text"
                          inputMode="numeric"
                          placeholder="Enter your age"
                          value={zumbaAge}
                          onChange={(e) => setZumbaAge(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {regType === 'stall' && (
                    <div className="grp" data-for="stall">
                      <div className="field">
                        <label htmlFor="s-name">Business name</label>
                        <input
                          ref={sNameRef}
                          id="s-name"
                          type="text"
                          placeholder="Enter your business or brand name"
                          value={sName}
                          onChange={(e) => setSName(e.target.value)}
                        />
                      </div>
                      <fieldset className="field">
                        <legend>Stall size</legend>
                        <div className="chips">
                          {(['5×10 ft', '10×10 ft', 'Brand activation'] as StallSize[]).map(
                            (sz) => (
                              <label className="chip" key={sz}>
                                <input
                                  type="radio"
                                  name="s-size"
                                  value={sz}
                                  checked={sSize === sz}
                                  onChange={() => setSSize(sz)}
                                />
                                <span>{sz}</span>
                              </label>
                            )
                          )}
                        </div>
                      </fieldset>
                      <fieldset className="field">
                        <legend>How many days?</legend>
                        <div className="chips">
                          {[
                            { v: '7', l: 'All 7 days' },
                            { v: '6', l: '6' },
                            { v: '5', l: '5' },
                            { v: '4', l: '4' },
                            { v: '3', l: '3' },
                          ].map((d) => (
                            <label className="chip" key={d.v}>
                              <input
                                type="radio"
                                name="s-days"
                                value={d.v}
                                checked={sDays === d.v}
                                onChange={() => setSDays(d.v)}
                              />
                              <span>{d.l}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      {sDays !== '7' && (
                        <div className="field" id="s-startf">
                          <label htmlFor="s-start">Starting day</label>
                          <select
                            id="s-start"
                            value={sStart}
                            onChange={(e) => setSStart(e.target.value)}
                          >
                            <option>28 Dec</option>
                            <option>29 Dec</option>
                            <option>30 Dec</option>
                            <option>31 Dec</option>
                            <option>1 Jan</option>
                          </select>
                        </div>
                      )}
                      <div className="field">
                        <label htmlFor="s-sell">What you sell</label>
                        <input
                          id="s-sell"
                          type="text"
                          placeholder="Describe what you will sell"
                          value={sSell}
                          onChange={(e) => setSSell(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {regType === 'brand' && (
                    <div className="grp" data-for="brand">
                      <div className="field">
                        <label htmlFor="r-name">Brand / company</label>
                        <input
                          ref={rNameRef}
                          id="r-name"
                          type="text"
                          placeholder="Enter your brand or company name"
                          value={rName}
                          onChange={(e) => setRName(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  <label className="consent">
                    <input
                      type="checkbox"
                      id="f-consent"
                      checked={fConsent}
                      onChange={(e) => setFConsent(e.target.checked)}
                    />
                    <span>
                      I’m happy for City Mela’s carnival partners to contact me with
                      offers. (Optional)
                    </span>
                  </label>

                  <div className="field">
                    <label htmlFor="f-note">Anything else? (optional)</label>
                    <textarea
                      id="f-note"
                      placeholder="Enter any questions or special requests"
                      value={fNote}
                      onChange={(e) => setFNote(e.target.value)}
                    />
                  </div>

                  {fErr && (
                    <p className="err" id="f-err" role="alert">
                      {fErr}
                    </p>
                  )}

                  {isSubmitting && (
                    <div
                      role="status"
                      aria-live="polite"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '12px 16px',
                        borderRadius: 10,
                        background: '#F3EBDB',
                        border: '2px solid #A8741A',
                        color: '#1C1712',
                        fontSize: 14,
                        fontWeight: 700,
                      }}
                    >
                      <Loader2
                        className="w-5 h-5 animate-spin"
                        style={{ color: '#A8741A', flexShrink: 0 }}
                      />
                      <span>Submitting your registration &amp; preparing your QR pass…</span>
                    </div>
                  )}

                  <button
                    className="btn btn-solid"
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      alignSelf: 'flex-start',
                      opacity: isSubmitting ? 0.85 : 1,
                      cursor: isSubmitting ? 'wait' : 'pointer',
                    }}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting…</span>
                      </>
                    ) : regType === 'pass' && pAddons.length > 0 ? (() => {
                      const t =
                        (pAddons.includes('dance') ? DANCE_FEE_TABLE[dFormat][getAgeIndex(dAge)] : 0) +
                        (pAddons.includes('art') ? SINGLE_AGE_FEES[getAgeIndex(aAge)] : 0) +
                        (pAddons.includes('mic') ? SINGLE_AGE_FEES[getAgeIndex(mAge)] : 0)
                      return t > 0 ? `Proceed to Pay ₹${t.toLocaleString('en-IN')}` : 'Continue'
                    })() : (
                      'Continue'
                    )}
                  </button>

                  {doneData && (
                    <div className="done" id="f-done">
                      {doneData.fee !== null && (
                        <p className="feeline" id="f-fee">
                          {doneData.payable && doneData.gst > 0 ? (
                            <>
                              Stall fee: <b>₹{doneData.fee.toLocaleString('en-IN')}</b> + GST ₹
                              {doneData.gst.toLocaleString('en-IN')} ={' '}
                              <b>₹{doneData.total.toLocaleString('en-IN')}</b>
                            </>
                          ) : (
                            <>
                              {doneData.type === 'stall' ? 'Stall fee' : 'Registration fee'}:{' '}
                              <b>
                                {doneData.fee
                                  ? `₹${doneData.fee.toLocaleString('en-IN')}`
                                  : 'Free'}
                              </b>
                              {doneData.type === 'stall' && doneData.fee
                                ? ' + GST as applicable'
                                : ''}
                            </>
                          )}
                        </p>
                      )}

                      <p id="f-step">
                        {doneData.payable ? (
                          doneData.payStatus === 'paid' ? (
                            <>
                              <b>Confirmed.</b> Your entry pass has been issued and emailed to{' '}
                              <b>{doneData.email}</b>.
                            </>
                          ) : (
                            <>
                              <b>One last step.</b> Pay securely to confirm your{' '}
                              {doneData.type === 'stall' ? 'stall' : 'entry'}. Your
                              confirmation comes by email and WhatsApp.
                            </>
                          )
                        ) : doneData.type === 'band' ? (
                          <>
                            <b>One last step.</b> Send your registration on WhatsApp. If
                            you are shortlisted, we’ll send a payment link.
                            {doneData.ticketId && (
                              <>
                                {' '}
                                (Ref: <span className="num">{doneData.ticketId}</span> sent to{' '}
                                {doneData.email})
                              </>
                            )}
                          </>
                        ) : (
                          <>
                            <b>One last step.</b> Tap below to send your registration to
                            us on WhatsApp.
                            {doneData.fee
                              ? ' We’ll reply with payment details to confirm your entry.'
                              : ''}
                            {doneData.ticketId && (
                              <>
                                {' '}
                                {doneData.fee ? (
                                  <>
                                    (Ref:{' '}
                                    <span className="num">{doneData.ticketId}</span> sent
                                    to {doneData.email})
                                  </>
                                ) : (
                                  <>
                                    Your digital pass{' '}
                                    <span className="num">{doneData.ticketId}</span> has
                                    also been emailed to {doneData.email}.
                                  </>
                                )}
                              </>
                            )}
                          </>
                        )}
                      </p>

                      {doneData.payable && fErr && (
                        <p className="err" role="alert">
                          {fErr}
                        </p>
                      )}

                      {doneData.payable &&
                        doneData.payStatus !== 'paid' &&
                        doneData.payStatus !== 'pending' && (
                          <button
                            ref={payBtnRef}
                            type="button"
                            className="btn pay"
                            id="f-pay"
                            disabled={doneData.payStatus === 'opening'}
                            onClick={handleStartPay}
                          >
                            {doneData.payStatus === 'opening'
                              ? 'Opening payment…'
                              : `Pay ₹${doneData.total.toLocaleString('en-IN')} now`}
                          </button>
                        )}

                      {doneData.payStatus === 'paid' && (
                        <p className="payok" id="f-paid">
                          <b>Payment received.</b> Payment ID {doneData.paidId}. Your
                          confirmation is on its way to {doneData.email}.
                        </p>
                      )}

                      {doneData.payStatus === 'pending' && (
                        <p className="payok" id="f-paid">
                          <b>Payment done, verification pending.</b> Payment ID{' '}
                          {doneData.paidId}. Please WhatsApp us this ID.
                        </p>
                      )}

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                        {doneData.ticketId &&
                          (!doneData.fee || doneData.payStatus === 'paid') && (
                            <a
                              className="btn btn-pass"
                              href={`/pass/${encodeURIComponent(doneData.ticketId)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View QR Pass
                            </a>
                          )}
                        <a
                          ref={waBtnRef}
                          className="btn"
                          id="f-wa"
                          href={doneData.waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {doneData.payStatus === 'paid'
                            ? 'Send confirmation on WhatsApp'
                            : doneData.payable
                              ? 'Questions? WhatsApp us'
                              : 'Send on WhatsApp'}
                        </a>
                      </div>

                      <p className="note">
                        If WhatsApp doesn’t open, message us at{' '}
                        <span className="num" id="f-num">
                          {doneData.waNumDisplay}
                        </span>
                        .
                      </p>
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        </main>
      )}
    </div>
  )
}
