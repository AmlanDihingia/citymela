'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { BWC_REG_SLUGS, RegType } from '@/lib/bwc-events'

const MARQUEE_ITEMS = [
  'Art Competition',
  'Brahmaputra Dance Off',
  'Battle of the Bands',
  'Havells Power Heroes',
  'Ply Story Karigar Samman',
  'Zumba with Narzi',
  'Count down with the world',
  'Open Mic',
  'Sunset Photography',
  'Panja Championship',
  'Creator Challenge',
  'Big Brahmaputra Lucky Draw',
  'Food Court',
  'Handloom & Craft Market',
  'Grand Finale',
]

interface DayItem {
  d: string
  w: string
  m: string
  title: string
  img: string
  tag: string
  items: [string, string, string][]
}

const DAYS: DayItem[] = [
  {
    d: '28',
    w: 'MON',
    m: 'Dec',
    title: 'Grand Opening',
    img: 'p-wide',
    tag: 'Opening Day',
    items: [
      ['12 noon', 'Gates open', 'Stalls, food court, handloom & craft market open by the river'],
      ['Afternoon', 'Art Competition', 'Live painting and drawing by the river · kids, juniors & seniors'],
      ['On stage', 'Havells Power Heroes', '100 electricians honoured with a certificate and gamusa, families in the audience'],
      ['Evening', 'Grand Opening on the main stage', 'Live music, Open Mic Day 1 and the first daily Lucky Draw'],
    ],
  },
  {
    d: '29',
    w: 'TUE',
    m: 'Dec',
    title: 'Dance Day',
    img: 'p-dance',
    tag: 'Dance Day',
    items: [
      ['12 – 2 PM', 'Ply Story Karigar Samman', '25 master carpenters felicitated on stage, followed by lunch'],
      ['Afternoon', 'Brahmaputra Dance Off', 'Solo, duet & group · curated by Amrapali Society for Arts'],
      ['Every day', 'Open Mic, Panja & Sunset Photography', 'Daily rounds; daily picks go through to the finale'],
      ['Evening', 'Daily Lucky Draw', 'Show your Family Pass QR at the desk'],
    ],
  },
  {
    d: '30',
    w: 'WED',
    m: 'Dec',
    title: 'Battle of the Bands',
    img: 'p-band',
    tag: 'Music Day',
    items: [
      ['Evening', 'Battle of the Bands', '10 shortlisted bands · in association with Polyphony Studios'],
      ['Prize', '₹15,000 to the winning band', 'The champions perform and are crowned at the Grand Finale'],
      ['All day', 'Market, food & sunset sessions', 'Open Mic and Panja rounds continue'],
      ['Evening', 'Daily Lucky Draw', 'Another day, another winner'],
    ],
  },
  {
    d: '31',
    w: 'THU',
    m: 'Dec',
    title: "New Year's Eve",
    img: 'p-nye',
    tag: "New Year's Eve",
    items: [
      ['4:30 PM', 'The last sunset of 2026', 'Wave goodbye to the year by the Brahmaputra'],
      ['5 – 6 PM', 'Zumba with Narzi', 'Our last dance of 2026 · ladies only'],
      ['6:30 PM', 'Countdown #1 with Sydney', 'Confetti, cheers and Lucky Draw surprises'],
      ['8:30 PM', 'Countdown #2 with Tokyo', 'One more countdown before we close'],
    ],
  },
  {
    d: '01',
    w: 'FRI',
    m: 'Jan',
    title: 'Hello 2027 · Family Day',
    img: 'p-family',
    tag: 'Family Day',
    items: [
      ['12 noon', 'The first day of 2027, by the river', 'Bring the whole family: grandparents to grandkids'],
      ['All day', 'Food court & market', 'New-year shopping, local flavours and handloom'],
      ['Every day', 'Open Mic, Panja & Sunset Photography', 'Daily rounds continue'],
      ['Evening', 'Daily Lucky Draw', 'Start the year with a win'],
    ],
  },
  {
    d: '02',
    w: 'SAT',
    m: 'Jan',
    title: 'Something special',
    img: 'p-handloom',
    tag: 'To be announced',
    items: [
      ['Soon', 'To be announced', 'Something special is coming to the riverfront. Watch @citymelacelebrations'],
      ['All day', 'Food court & market', 'Last full day of shopping before the finale'],
      ['Last day', 'Creator Challenge closes', 'Post your reel and collab with @citymelacelebrations by 2 January'],
      ['Evening', 'Daily Lucky Draw', 'The last daily draw before the finale'],
    ],
  },
  {
    d: '03',
    w: 'SUN',
    m: 'Jan',
    title: 'Grand Finale',
    img: 'p-finale',
    tag: 'Champions Night',
    items: [
      ['Afternoon', 'Sunset Photography final shoot', 'Every photographer selected in the daily rounds shoots one last sunset · top photos exhibited'],
      ['Evening', 'Champions crowned', 'Battle of the Bands winners perform · Open Mic finalists take the main stage'],
      ['Evening', 'Creator Challenge winners', 'Top 3 creators and the Most Promising Creator of Brahmaputra'],
      ['Finale', 'The Grand Lucky Draw', 'The mega prizes, drawn live'],
    ],
  },
]

const EVERY_DAY_PILLS = [
  'Open Mic',
  'Sunset Photography',
  'Panja Championship',
  'Creator Challenge',
  'Daily Lucky Draw',
  'Food Court',
  'Handloom & Craft Market',
  'Live Music',
  'Sunsets on the river',
]

interface CompItem {
  type: RegType
  t: string
  img: string
  when: string
  by: string | null
  byt: string
  prize: React.ReactNode
  fee: string
  hl?: boolean
}

const COMPS: CompItem[] = [
  {
    type: 'art',
    t: 'Art Competition',
    img: 'p-kids',
    when: 'Mon 28 Dec',
    by: null,
    byt: 'Live painting & drawing by the river',
    prize: (
      <>
        Draw the river, the city, the carnival. <b>Winners crowned</b> in every age group.
      </>
    ),
    fee: 'Kids (under 10) ₹99 · Junior (10–17) ₹149 · Senior (18+) ₹199',
  },
  {
    type: 'dance',
    t: 'Brahmaputra Dance Off',
    img: 'p-dance',
    when: 'Tue 29 Dec',
    by: 'amrapali',
    byt: 'Curated by Amrapali Society for Arts',
    prize: (
      <>
        Solo, duet or group. <b>Judged on the main stage</b> in front of the whole city.
      </>
    ),
    fee: 'Solo ₹99 / ₹149 / ₹199 · Duet ₹129 / ₹179 / ₹229 · Group ₹149 / ₹199 / ₹249 (Kids / Junior / Senior)',
  },
  {
    type: 'band',
    t: 'Battle of the Bands',
    img: 'p-band',
    when: 'Wed 30 Dec',
    by: 'polyphony',
    byt: 'In association with Polyphony Studios',
    prize: (
      <>
        <b>₹15,000</b> to the winning band, who perform and are crowned at the Grand Finale.
      </>
    ),
    fee: '10 bands, shortlisted from your music · ₹1,500 per band, collected only after shortlisting',
    hl: true,
  },
  {
    type: 'mic',
    t: 'Open Mic',
    img: 'p-openmic',
    when: 'Every day',
    by: 'irshaad',
    byt: 'With Irshaad',
    prize: (
      <>
        Sing, rap, recite or make us laugh. <b>Top 2 each day</b> perform one song on the main stage at the Grand Finale.
      </>
    ),
    fee: 'Kids (under 10) ₹99 · Junior (10–17) ₹149 · Senior (18+) ₹199',
  },
  {
    type: 'photography',
    t: 'Sunset Photography',
    img: 'p-sunset',
    when: 'Every day',
    by: 'sunsetclub',
    byt: 'In collaboration with Sunset Club',
    prize: (
      <>
        <b>3 best photos picked daily</b> · final shoot on 3 Jan · winners crowned and the best frames exhibited.
      </>
    ),
    fee: 'Free · phone or camera',
  },
  {
    type: 'panja',
    t: 'Panja Championship',
    img: 'p-panja',
    when: 'Every day',
    by: 'fit7',
    byt: 'Powered by Fit 7',
    prize: (
      <>
        Arm-wrestle your way to the title. <b>Daily champions</b> for men and women.
      </>
    ),
    fee: 'Free to enter',
  },
  {
    type: 'creator',
    t: 'Creator Challenge',
    img: 'p-creator',
    when: 'All week',
    by: 'socialbuzz',
    byt: 'With Social Buzz',
    prize: (
      <>
        <b>₹15,000</b> for the Top 3 + the title of <b>Most Promising Creator of Brahmaputra</b>. Top 10 get certificates.
      </>
    ),
    fee: 'Free · post & collab with @citymelacelebrations by 2 Jan',
    hl: true,
  },
  {
    type: 'zumba',
    t: 'Zumba with Narzi',
    img: 'p-zumba',
    when: 'Thu 31 Dec · 5–6 PM',
    by: 'zumbanarzi',
    byt: 'Powered by Zumba Fitness Studio Guwahati',
    prize: (
      <>
        <b>The last workout of 2026.</b> One hour of music, moves and joy by the river.
      </>
    ),
    fee: 'Ladies only · free with the Family Pass · limited spots',
  },
]

const PARTNERS: [string, string, string, string, boolean?][] = [
  ['havells', 'Havells', 'Partner', 'Havells Power Heroes · honouring 100 electricians', true],
  ['plystory', 'Ply Story', 'Partner', 'Ply Story Karigar Samman · honouring 25 carpenters', true],
  ['narayana', 'Narayana School', 'Official Academic Partner', 'Full admission fee waiver in the Lucky Draw', true],
  ['amrapali', 'Amrapali Society for Arts', 'Cultural Partner', 'Curator of the Brahmaputra Dance Off'],
  ['polyphony', 'Polyphony Studios', 'Music Partner', 'In association with the Battle of the Bands'],
  ['irshaad', 'Irshaad', 'Open Mic Partner', 'The Open Mic, every day'],
  ['socialbuzz', 'Social Buzz', 'Social Media Partner', 'Taking the carnival online'],
  ['sunsetclub', 'Sunset Club', 'Photography Partner', 'Brahmaputra Sunset Photography Championship'],
  ['fit7', 'Fit 7 Health Club & Studio', 'Fitness Partner', 'Powering the Panja Championship'],
  ['zumbanarzi', 'Zumba Fitness Studio Guwahati', 'Zumba Partner', "Zumba with Narzi on New Year's Eve"],
]

const REG_LIST: { type: RegType; title: string; sub: string }[] = [
  { type: 'dance', title: 'Brahmaputra Dance Off', sub: 'Tue 29 Dec' },
  { type: 'band', title: 'Battle of the Bands', sub: 'Wed 30 Dec' },
  { type: 'art', title: 'Art Competition', sub: 'Mon 28 Dec' },
  { type: 'mic', title: 'Open Mic', sub: 'Every day' },
  { type: 'photography', title: 'Sunset Photography', sub: 'Every day' },
  { type: 'panja', title: 'Panja Championship', sub: 'Every day' },
  { type: 'creator', title: 'Creator Challenge', sub: 'All week' },
  { type: 'zumba', title: 'Zumba with Narzi', sub: 'Thu 31 Dec · ladies' },
  { type: 'stall', title: 'Book a stall', sub: 'Closes 23 Dec' },
  { type: 'brand', title: 'Brand partnership', sub: 'Talk to us' },
]

type AgeCatKey = 'kids' | 'junior' | 'senior' | ''
type DanceFmt = 'solo' | 'duet' | 'group'

interface AddonEntry {
  name: string
  age: string
  gender: string
  format: DanceFmt
  category: AgeCatKey
}

interface AddonDef {
  type: RegType
  label: string
  desc: string
  max: number
  paid?: 'dance' | 'solo'
  ladies?: boolean
}

const AGE_CATS: { k: Exclude<AgeCatKey, ''>; t: string }[] = [
  { k: 'kids', t: 'Kids under 10' },
  { k: 'junior', t: 'Junior 10–17' },
  { k: 'senior', t: 'Senior 18+' },
]

const SOLO_FEES: Record<Exclude<AgeCatKey, ''>, number> = {
  kids: 99,
  junior: 149,
  senior: 199,
}

const DANCE_FEES: Record<DanceFmt, Record<Exclude<AgeCatKey, ''>, number>> = {
  solo: { kids: 99, junior: 149, senior: 199 },
  duet: { kids: 129, junior: 179, senior: 229 },
  group: { kids: 149, junior: 199, senior: 249 },
}

const catOfAge = (ageStr: string): AgeCatKey => {
  if (ageStr === '' || Number.isNaN(Number(ageStr))) return ''
  const n = Number(ageStr)
  return n < 10 ? 'kids' : n <= 17 ? 'junior' : 'senior'
}

const entryFee = (addon: AddonDef, entry: AddonEntry): number | null => {
  if (!addon.paid) return 0
  if (!entry.category) return null
  return addon.paid === 'dance'
    ? DANCE_FEES[entry.format][entry.category]
    : SOLO_FEES[entry.category]
}

const formatInr = (n: number) => '₹' + n.toLocaleString('en-IN')

const ALL_ADDONS: AddonDef[] = [
  {
    type: 'dance',
    label: 'Brahmaputra Dance Off',
    desc: 'Tue 29 Dec · solo, duet or group · groups compete in their oldest member’s category',
    max: 10,
    paid: 'dance',
  },
  {
    type: 'mic',
    label: 'Open Mic',
    desc: 'Every day · with Irshaad · ₹99 / ₹149 / ₹199 by age group',
    max: 10,
    paid: 'solo',
  },
  {
    type: 'art',
    label: 'Art Competition',
    desc: 'Mon 28 Dec · ₹99 / ₹149 / ₹199 by age group',
    max: 10,
    paid: 'solo',
  },
  {
    type: 'panja',
    label: 'Panja Championship',
    desc: 'Free · every day · powered by Fit 7',
    max: 10,
  },
  {
    type: 'photography',
    label: 'Sunset Photography Championship',
    desc: 'Free · every day · phone or camera · with Sunset Club',
    max: 10,
  },
  {
    type: 'creator',
    label: 'Creator Challenge',
    desc: 'Free · all week · post & collab by 2 Jan',
    max: 10,
  },
  {
    type: 'zumba',
    label: 'Zumba with Narzi',
    desc: 'Free · Thu 31 Dec · 5–6 PM · ladies only',
    max: 10,
    ladies: true,
  },
]

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false)
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true)
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    )
    if (existing) {
      existing.addEventListener('load', () => resolve(true))
      existing.addEventListener('error', () => resolve(false))
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

export default function BwcLandingRedesign() {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeDayIdx, setActiveDayIdx] = useState(0)
  const [cd, setCd] = useState<{ mode: 'before' | 'live' | 'ended'; d: string; h: string; m: string; s: string }>({
    mode: 'before',
    d: '--',
    h: '--',
    m: '--',
    s: '--',
  })

  // Inline Family Pass form state (supports free & paid competition add-ons with per-person fields)
  const [fpName, setFpName] = useState('')
  const [fpPhone, setFpPhone] = useState('')
  const [fpEmail, setFpEmail] = useState('')
  const [fpSize, setFpSize] = useState('4')
  const [addonEntries, setAddonEntries] = useState<Record<string, AddonEntry[]>>({})
  const [badFields, setBadFields] = useState<Record<string, boolean>>({})
  const [fpSubmitting, setFpSubmitting] = useState(false)
  const [fpError, setFpError] = useState('')

  // 18-point starburst polygon matching reference HTML
  const starburstPoints = useMemo(() => {
    const n = 18
    const pts: string[] = []
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? 42 : 50
      const a = (Math.PI * i) / n
      pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`)
    }
    return pts.join(' ')
  }, [])

  // Auto-open today's tab during the carnival (28 Dec 2026 - 3 Jan 2027)
  useEffect(() => {
    const now = new Date()
    const start = new Date('2026-12-28T00:00:00+05:30')
    const k = Math.floor((now.getTime() - start.getTime()) / 864e5)
    if (k >= 0 && k < 7) {
      setActiveDayIdx(k)
    }
  }, [])

  // Live countdown timer
  useEffect(() => {
    const T = new Date('2026-12-28T12:00:00+05:30').getTime()
    const E = new Date('2027-01-03T21:00:00+05:30').getTime()
    const f = (n: number) => String(n).padStart(2, '0')
    const tick = () => {
      const now = Date.now()
      const d = T - now
      if (d <= 0) {
        setCd({
          mode: now < E ? 'live' : 'ended',
          d: '00',
          h: '00',
          m: '00',
          s: '00',
        })
        return
      }
      const s = Math.floor(d / 1e3)
      setCd({
        mode: 'before',
        d: String(Math.floor(s / 86400)),
        h: f(Math.floor((s % 86400) / 3600)),
        m: f(Math.floor((s % 3600) / 60)),
        s: f(s % 60),
      })
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  // Scroll reveal observer
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const els = root.querySelectorAll('.reveal')
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            io.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12 }
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const scrollTo = (id: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault()
    setMenuOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  const adjustAddon = (addon: AddonDef, delta: number) => {
    setAddonEntries((prev) => {
      const cur = prev[addon.type] || []
      const nextLen = Math.max(0, Math.min(addon.max, cur.length + delta))
      if (nextLen === cur.length) return prev
      if (nextLen < cur.length) {
        return { ...prev, [addon.type]: cur.slice(0, nextLen) }
      }
      const added: AddonEntry = {
        name: '',
        age: '',
        gender: addon.ladies ? 'Female' : '',
        format: 'solo',
        category: '',
      }
      return { ...prev, [addon.type]: [...cur, added] }
    })
  }

  const updateEntry = (
    addonType: string,
    idx: number,
    patch: Partial<AddonEntry>
  ) => {
    setAddonEntries((prev) => {
      const list = [...(prev[addonType] || [])]
      const current = list[idx]
      if (!current) return prev
      const next: AddonEntry = { ...current, ...patch }
      if (patch.age !== undefined) {
        const autoCat = catOfAge(patch.age)
        if (autoCat) next.category = autoCat
      }
      list[idx] = next
      return { ...prev, [addonType]: list }
    })
  }

  const cartSummary = useMemo(() => {
    let total = 0
    let spots = 0
    let pending = 0
    const lines: { label: string; count: number; sub: number; paid: boolean }[] = []

    ALL_ADDONS.forEach((a) => {
      const list = addonEntries[a.type] || []
      if (!list.length) return
      spots += list.length
      let sub = 0
      list.forEach((entry) => {
        const f = entryFee(a, entry)
        if (a.paid) {
          if (f === null) pending += 1
          else sub += f
        }
      })
      total += sub
      lines.push({ label: a.label, count: list.length, sub, paid: Boolean(a.paid) })
    })

    return { total, spots, pending, lines }
  }, [addonEntries])

  const handleFamilyPassSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFpError('')

    const bad: Record<string, boolean> = {}
    const name = fpName.trim()
    const phone = fpPhone.trim()
    const email = fpEmail.trim()

    if (!name) bad['fp-name'] = true
    if (!/^[0-9+ ]{10,14}$/.test(phone) || phone.replace(/\D/g, '').length < 10) {
      bad['fp-phone'] = true
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      bad['fp-email'] = true
    }

    ALL_ADDONS.forEach((a) => {
      const list = addonEntries[a.type] || []
      list.forEach((entry, i) => {
        const base = `${a.type}-${i}`
        if (!entry.name.trim()) bad[`${base}-name`] = true
        if (!entry.age.trim()) bad[`${base}-age`] = true
        if (!entry.gender.trim()) bad[`${base}-gender`] = true
        if (a.paid && !entry.category) bad[`${base}-cat`] = true
      })
    })

    setBadFields(bad)
    if (Object.keys(bad).length > 0) {
      return setFpError(
        'Please fill in the highlighted fields (name, phone, valid email, and name, age, gender and age group for every entry).'
      )
    }

    const pickedSummary: string[] = []
    ALL_ADDONS.forEach((a) => {
      const list = addonEntries[a.type] || []
      if (!list.length) return
      const entriesDesc = list
        .map((entry, idx) => {
          const f = entryFee(a, entry) || 0
          const parts = [
            `#${idx + 1} ${entry.name.trim()}`,
            `Age ${entry.age}`,
            entry.gender,
            ...(a.paid === 'dance' ? [entry.format] : []),
            ...(a.paid ? [entry.category, `₹${f}`] : ['Free']),
          ]
          return parts.join(', ')
        })
        .join('; ')
      pickedSummary.push(`${a.label} (${list.length}): ${entriesDesc}`)
    })

    const totalFees = cartSummary.total
    const details = [
      `Family members: ${fpSize.trim() || '-'}`,
      'Area: Guwahati',
      ...(pickedSummary.length > 0 ? [`Add-ons: ${pickedSummary.join(' | ')}`] : []),
      totalFees > 0 ? `Total entry fees: ₹${totalFees}` : 'Registration fee: Free',
    ].join(' | ')

    const applicationData = {
      brand_name: `Family Pass: ${name}`,
      contact_name: name,
      email,
      whatsapp_number: phone.replace(/\D/g, '').slice(-10),
      instagram_handle: null,
      kitchen_type: 'Brahmaputra Winter Carnival · Family Pass',
      category: 'BWC - Family Pass',
      hero_dishes: details,
      stall_tier: totalFees > 0 ? `Family Pass + Add-ons (₹${totalFees})` : 'Family Pass',
      location_area: 'Guwahati',
      additional_notes: `Email: ${email}`,
      source: 'bwc-pass',
    }

    setFpSubmitting(true)
    try {
      // Free pass (no paid add-ons) -> submit directly to /api/apply
      if (totalFees === 0) {
        const res = await fetch('/api/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(applicationData),
        })
        const data = await res.json()
        if (res.ok && data.success && data.ticket_id) {
          window.location.href = `/pass/${encodeURIComponent(data.ticket_id)}`
          return
        }
        setFpError(data.error || 'Could not save your pass. Please try again.')
        return
      }

      // Paid competition add-ons -> create Razorpay order & verify
      const orderRes = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: totalFees,
          currency: 'INR',
          receipt: `bwc_pass_${Date.now()}`,
          notes: {
            type: 'pass',
            details: details.slice(0, 250),
          },
        }),
      })
      const orderData = await orderRes.json()
      if (!orderRes.ok || !orderData.success) {
        setFpError(orderData.error || 'Could not start payment. Please try again.')
        return
      }

      // Simulated payment mode when Razorpay keys are not yet configured locally
      if (orderData.isMock) {
        const verifyRes = await fetch('/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: orderData.orderId,
            razorpay_payment_id: `pay_sim_${Date.now()}`,
            razorpay_signature: 'sim_signature',
            applicationData,
          }),
        })
        const verifyData = await verifyRes.json()
        if (verifyRes.ok && verifyData.success && verifyData.ticket_id) {
          window.location.href = `/pass/${encodeURIComponent(verifyData.ticket_id)}`
          return
        }
        setFpError(verifyData.error || 'Could not confirm your pass. Please try again.')
        return
      }

      const loaded = await loadRazorpayScript()
      if (!loaded) {
        setFpError('The payment window could not load. Please try again or WhatsApp us.')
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
        description: 'Brahmaputra Winter Carnival · Family Pass & Competitions',
        prefill: {
          name,
          email,
          contact: phone.replace(/\D/g, '').slice(-10),
        },
        notes: {
          type: 'pass',
          details: details.slice(0, 250),
        },
        theme: { color: '#A8741A' },
        handler: async (res: {
          razorpay_order_id: string
          razorpay_payment_id: string
          razorpay_signature: string
        }) => {
          try {
            const verifyRes = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...res,
                applicationData,
              }),
            })
            const verifyData = await verifyRes.json()
            if (verifyRes.ok && verifyData.success && verifyData.ticket_id) {
              window.location.href = `/pass/${encodeURIComponent(verifyData.ticket_id)}`
              return
            }
            setFpError(
              verifyData.error ||
                'Payment received, but we could not finish generating your pass. Please WhatsApp us.'
            )
          } catch {
            setFpError('Network error verifying payment. Please WhatsApp us.')
          } finally {
            setFpSubmitting(false)
          }
        },
        modal: {
          ondismiss: () => {
            setFpSubmitting(false)
          },
        },
      })

      rz.on('payment.failed', (r) => {
        setFpError(r.error?.description || 'Payment failed. Please try again.')
        setFpSubmitting(false)
      })
      rz.open()
      return
    } catch {
      setFpError('Network error submitting registration. Please try again.')
    } finally {
      setFpSubmitting(false)
    }
  }

  const currentDay = DAYS[activeDayIdx] || DAYS[0]

  return (
    <div className="bwc-v2" ref={rootRef}>
      {/* NAV */}
      <nav className="nav" aria-label="Main">
        <div className="wrap">
          <a className="logo" href="#top" aria-label="City Mela home" onClick={(e) => scrollTo('top', e)}>
            <img src="/bwc-assets/l-citymela.png" alt="City Mela" />
          </a>
          <ul id="menu" className={menuOpen ? 'open' : undefined}>
            <li><a href="#programme" onClick={(e) => scrollTo('programme', e)}>Programme</a></li>
            <li><a href="#compete" onClick={(e) => scrollTo('compete', e)}>Compete</a></li>
            <li><a href="#nye" onClick={(e) => scrollTo('nye', e)}>New Year&apos;s Eve</a></li>
            <li><a href="#draw" onClick={(e) => scrollTo('draw', e)}>Lucky Draw</a></li>
            <li><a href="#partners" onClick={(e) => scrollTo('partners', e)}>Partners</a></li>
            <li><a href="#stalls" onClick={(e) => scrollTo('stalls', e)}>Stalls</a></li>
            <li><a href="#visit" onClick={(e) => scrollTo('visit', e)}>Visit</a></li>
          </ul>
          <a className="btn g" href="#register" onClick={(e) => scrollTo('register', e)}>
            Get your Family Pass
          </a>
          <button
            type="button"
            className="burger"
            aria-label="Open menu"
            aria-controls="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </nav>

      <div className="band" id="top" />

      {/* HERO */}
      <header className="hero dots">
        <div className="wrap hero-grid">
          <div>
            <span className="kick">City Mela presents</span>
            <h1 style={{ marginTop: 14 }}>
              Brahmaputra <span>Winter Carnival</span>
            </h1>
            <p className="sub">
              Seven days by the river to say goodbye to 2026 and welcome 2027, together.
            </p>
            <div className="meta">
              <span className="pill k">28 Dec 2026 – 3 Jan 2027</span>
              <span className="pill y">Daily · 12 noon – 9 PM</span>
              <span className="pill">Sati Radhika Shanti Udyan · Gate No. 5</span>
            </div>
            <div className="ctas">
              <a className="btn g" href="#register" onClick={(e) => scrollTo('register', e)}>
                Get your free Family Pass
              </a>
              <a className="btn y" href="#compete" onClick={(e) => scrollTo('compete', e)}>
                Register for competitions
              </a>
              <a className="btn" href="#stalls" onClick={(e) => scrollTo('stalls', e)}>
                Book a stall
              </a>
            </div>
            <div className="count" id="count" aria-live="polite">
              {cd.mode === 'before' ? (
                <>
                  <div className="lbl">Gates open in</div>
                  <div><b>{cd.d}</b><small>DAYS</small></div>
                  <div><b>{cd.h}</b><small>HRS</small></div>
                  <div><b>{cd.m}</b><small>MIN</small></div>
                  <div><b>{cd.s}</b><small>SEC</small></div>
                </>
              ) : cd.mode === 'live' ? (
                <div className="lbl" style={{ fontSize: 18 }}>
                  The carnival is live · 12 noon – 9 PM today
                </div>
              ) : (
                <div className="lbl" style={{ fontSize: 18 }}>
                  Thank you, Guwahati. See you next winter.
                </div>
              )}
            </div>
          </div>

          <div className="collage" aria-hidden="true">
            <div className="ph ph1">
              <img src="/bwc-assets/p-wide.jpg" alt="" />
            </div>
            <div className="ph ph2">
              <img src="/bwc-assets/p-band.jpg" alt="" />
            </div>
            <div className="ph ph3">
              <img src="/bwc-assets/p-dance.jpg" alt="" />
            </div>
            <div className="burst">
              <svg viewBox="0 0 100 100">
                <polygon points={starburstPoints} fill="#E9C46A" stroke="#1C1712" strokeWidth="1.6" />
              </svg>
              <span style={{ color: '#1C1712' }}>
                7 DAYS
                <br />
                BY THE
                <br />
                RIVER
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* MARQUEE */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`}>
              {item}
              <i />
            </span>
          ))}
        </div>
      </div>

      {/* STATS */}
      <div className="wrap">
        <div className="stats">
          <div className="card stat reveal">
            <b>7</b>
            <p>days by the Brahmaputra</p>
          </div>
          <div className="card stat reveal">
            <b>8</b>
            <p>competitions to enter</p>
          </div>
          <div className="card stat reveal">
            <b>Daily</b>
            <p>Lucky Draw winners, mega draw on 3 Jan</p>
          </div>
          <div className="card stat reveal">
            <b>8,000+</b>
            <p>came to our last festival, Little Guwahati Festival</p>
          </div>
        </div>
      </div>

      {/* PROGRAMME */}
      <section className="sec" id="programme">
        <div className="wrap">
          <div className="sec-head reveal">
            <div>
              <span className="kick">Day by day</span>
              <h2 className="h2" style={{ marginTop: 12 }}>
                Something big, <em>every single day.</em>
              </h2>
            </div>
            <p className="lead">Gates open 12 noon to 9 PM daily. Pick a day to see what&apos;s on.</p>
          </div>

          <div className="days" role="tablist" aria-label="Festival programme">
            {DAYS.map((x, i) => (
              <button
                key={x.d}
                type="button"
                className="day-tab"
                role="tab"
                aria-selected={activeDayIdx === i}
                aria-controls={`pn-${x.d}`}
                id={`t-${x.d}`}
                onClick={() => setActiveDayIdx(i)}
              >
                <small>{x.w}</small>
                <b>
                  {x.d} {x.m}
                </b>
              </button>
            ))}
          </div>

          <div
            className="card day-panel"
            id={`pn-${currentDay.d}`}
            role="tabpanel"
            aria-labelledby={`t-${currentDay.d}`}
            key={currentDay.d}
          >
            <div className="img">
              <img src={`/bwc-assets/${currentDay.img}.jpg`} alt={currentDay.title} loading="lazy" />
              <span className="pill y">{currentDay.tag}</span>
            </div>
            <div className="txt">
              <span className="kick">
                {currentDay.w} {currentDay.d} {currentDay.m}
              </span>
              <h3 style={{ marginTop: 8 }}>{currentDay.title}</h3>
              <ul className="tl">
                {currentDay.items.map((r, idx) => (
                  <li key={`${currentDay.d}-${idx}-${r[0]}`}>
                    <span className="t">{r[0]}</span>
                    <div>
                      <b>{r[1]}</b>
                      <span>{r[2]}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card everyday reveal">
            <span className="kick">Every day</span>
            {EVERY_DAY_PILLS.map((label) => (
              <span className="pill" key={label}>
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* COMPETITIONS */}
      <section className="sec dots" id="compete" style={{ paddingTop: 40 }}>
        <div className="wrap">
          <div className="sec-head reveal">
            <div>
              <span className="kick">Take the stage</span>
              <h2 className="h2" style={{ marginTop: 12 }}>
                Pick your stage. <em>Win in front of the city.</em>
              </h2>
            </div>
            <p className="lead">
              Eight ways to show Guwahati what you&apos;ve got. Registrations close <b>25 December</b>.
            </p>
          </div>

          <div className="comp-grid">
            {COMPS.map((c) => (
              <article className={`card comp reveal${c.hl ? ' hl' : ''}`} key={c.type}>
                <div className="im">
                  <img src={`/bwc-assets/${c.img}.jpg`} alt={c.t} loading="lazy" />
                  <span className={`pill ${c.hl ? 'k' : 'y'}`}>{c.when}</span>
                </div>
                <div className="bd">
                  <h3>{c.t}</h3>
                  <div className="by">
                    {c.by && <img src={`/bwc-assets/l-${c.by}.png`} alt="" />}
                    <span>{c.byt}</span>
                  </div>
                  <div className="prize">{c.prize}</div>
                  <div className="fee">{c.fee}</div>
                  <div className="go">
                    <small>Closes 25 Dec</small>
                    <Link href={`/register/${BWC_REG_SLUGS[c.type]}`}>Register →</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* HONOUR */}
      <section className="sec honour">
        <div className="wrap">
          <div className="reveal">
            <span className="kick">Honouring the hands that build the city</span>
            <h2 className="h2" style={{ marginTop: 12 }}>
              Our city&apos;s <em>quiet heroes,</em> on the main stage.
            </h2>
            <p className="lead" style={{ marginTop: 16 }}>
              The carnival puts Guwahati&apos;s skilled workers in the spotlight, with their families in the audience.
            </p>
          </div>
          <div className="hon-grid">
            <div className="hon reveal">
              <div className="top">
                <span className="pill y">Mon 28 Dec · Opening Day</span>
                <img src="/bwc-assets/l-havells.png" alt="Havells" />
              </div>
              <h3>Havells Power Heroes</h3>
              <div className="big">100 electricians</div>
              <p>
                On the opening day, Havells honours 100 of Guwahati&apos;s electricians on the main stage with a certificate of recognition and a gamusa, in front of their families.
              </p>
            </div>
            <div className="hon reveal">
              <div className="top">
                <span className="pill y">Tue 29 Dec · 12 noon – 2 PM</span>
                <img src="/bwc-assets/l-plystory.png" alt="Ply Story" style={{ height: 70 }} />
              </div>
              <h3>Ply Story Karigar Samman</h3>
              <div className="big">25 carpenters</div>
              <p>
                Ply Story felicitates 25 master carpenters on stage with a certificate and a gamusa, followed by lunch, with their families invited to share the moment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* NYE */}
      <section className="sec nye" id="nye">
        <div className="wrap nye-grid">
          <div className="ph reveal">
            <img src="/bwc-assets/p-nye.jpg" alt="Families celebrating with sparklers by the river" />
          </div>
          <div className="reveal">
            <span className="kick">Thursday 31 December</span>
            <h2 className="h2" style={{ marginTop: 12 }}>
              New Year&apos;s Eve. <em>Count down with the world.</em>
            </h2>
            <p className="lead" style={{ marginTop: 14 }}>
              No one has to wait up till midnight. Grandparents and the youngest kids can ring in 2027 with everyone else.
            </p>
            <div className="clock">
              <div className="card row">
                <b>4:30 PM</b>
                <div>
                  <h4>The last sunset of 2026</h4>
                  <p>Gather by the Brahmaputra and wave goodbye to the year.</p>
                </div>
              </div>
              <Link href="/register/zumba" className="card row zm">
                <b>5 – 6 PM</b>
                <div>
                  <h4>Zumba with Narzi: our last dance of 2026</h4>
                  <p>Ladies only · powered by Zumba Fitness Studio Guwahati · Register →</p>
                </div>
              </Link>
              <div className="card row hot">
                <b>6:30 PM</b>
                <div>
                  <h4>Countdown #1, with Sydney</h4>
                  <p>One of the first cities on Earth to enter 2027. Confetti, cheers and Lucky Draw surprises.</p>
                </div>
              </div>
              <div className="card row">
                <b>8:30 PM</b>
                <div>
                  <h4>Countdown #2, with Tokyo</h4>
                  <p>One more time, louder, before we close for the night.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LUCKY DRAW */}
      <section className="sec draw" id="draw">
        <div className="wrap">
          <div className="sec-head reveal">
            <div>
              <span className="kick">Free Family Pass</span>
              <h2 className="h2" style={{ marginTop: 12 }}>
                The Big Brahmaputra <em>Lucky Draw.</em>
              </h2>
            </div>
            <p className="lead">
              One free pass for the whole family. Winners every day, and a mega draw at the Grand Finale on 3 January.
            </p>
          </div>
          <div className="steps">
            <div className="card step reveal">
              <div className="n">1</div>
              <h4>Register free</h4>
              <p>Get your Family Pass at citymela.space in under a minute.</p>
            </div>
            <div className="card step reveal">
              <div className="n">2</div>
              <h4>Get your QR</h4>
              <p>Your pass comes with a QR code. Show it at the Lucky Draw desk.</p>
            </div>
            <div className="card step reveal">
              <div className="n">3</div>
              <h4>Visit every day</h4>
              <p>Every visit with your pass is one more entry into the draw.</p>
            </div>
            <div className="card step reveal">
              <div className="n">4</div>
              <h4>Win</h4>
              <p>Daily draws all week, and the Grand Lucky Draw on 3 January.</p>
            </div>
          </div>
          <p className="kick" style={{ marginTop: 44, color: '#fff' }}>
            What you can win
          </p>
          <div className="prizes">
            <div className="card prize-c mega reveal">
              <small>Grand Lucky Draw · 3 Jan</small>
              <b>A brand-new laptop</b>
              <span style={{ fontWeight: 600, color: '#D9CFC0' }}>
                and a recliner sofa chair, drawn live at the Grand Finale
              </span>
            </div>
            <div className="card prize-c nar reveal">
              <small>Narayana School</small>
              <b>A full admission fee waiver</b>
            </div>
            <div className="card prize-c reveal">
              <small>Fit 7 Gym</small>
              <b>Gym memberships</b>
            </div>
            <div className="card prize-c reveal">
              <small>Daily prizes</small>
              <b>Smartwatches</b>
            </div>
            <div className="card prize-c reveal">
              <small>Daily prizes</small>
              <b>Bluetooth speakers</b>
            </div>
            <div className="card prize-c reveal">
              <small>Daily prizes</small>
              <b>Air fryers</b>
            </div>
            <div className="card prize-c reveal">
              <small>And more</small>
              <b>Gifts &amp; hampers every day</b>
            </div>
          </div>
          <div className="draw-cta">
            <a className="btn k" href="#register" onClick={(e) => scrollTo('register', e)}>
              Get your free Family Pass
            </a>
            <p>The Family Pass is free. The park&apos;s own entry ticket applies. T&amp;C apply.</p>
          </div>
        </div>
      </section>

      {/* PARTNERS */}
      <section className="sec dots" id="partners">
        <div className="wrap">
          <div className="sec-head reveal">
            <div>
              <span className="kick">Made possible by</span>
              <h2 className="h2" style={{ marginTop: 12 }}>
                Our <em>partners.</em>
              </h2>
            </div>
            <p className="lead">The brands and people helping Guwahati celebrate together.</p>
          </div>
          <div className="p-grid">
            {PARTNERS.map(([slug, name, role, what, feat]) => (
              <div className={`card p-card reveal${feat ? ' feat' : ''}`} key={slug}>
                <div className="lg">
                  <img src={`/bwc-assets/l-${slug}.png`} alt={name} loading="lazy" />
                </div>
                <span className="role">{role}</span>
                <b>{name}</b>
                <span className="what">{what}</span>
              </div>
            ))}
          </div>

          <div className="card anchor-c reveal">
            <img src="/bwc-assets/p-anchor.jpg" alt="Akangshya Montry, Official Anchor" />
            <div className="t">
              <span className="kick">Official Anchor · the voice of the carnival</span>
              <h3>
                Akangshya <span>Montry</span>
              </h3>
              <p>
                Seven days on the main stage: the competitions, the Lucky Draw, the countdowns and the Grand Finale. Come say hello by the river.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STALLS */}
      <section className="sec" id="stalls">
        <div className="wrap">
          <div className="sec-head reveal">
            <div>
              <span className="kick">For brands &amp; home businesses</span>
              <h2 className="h2" style={{ marginTop: 12 }}>
                Book your stall <em>by the river.</em>
              </h2>
            </div>
            <p className="lead">
              Seven days of footfall at Guwahati&apos;s biggest week of celebration. Last date to book: <b>23 December</b>.
            </p>
          </div>
          <div className="stall-grid">
            <Link href="/register/stall?size=10%C3%9710%20ft" className="card st reveal">
              <small>Full stall</small>
              <h3>10 × 10 ft</h3>
              <div className="pr">
                ₹30,000 <sub>7 days + GST</sub>
              </div>
              <ul>
                <li>Table, 2 chairs</li>
                <li>Light &amp; plug point</li>
                <li>Name board</li>
                <li>Night security</li>
              </ul>
              <span className="st-go">Book 10×10 ft →</span>
            </Link>
            <Link href="/register/stall?size=5%C3%9710%20ft" className="card st hl reveal">
              <small>Half stall · most popular</small>
              <h3>5 × 10 ft</h3>
              <div className="pr">
                ₹15,000 <sub>7 days + GST</sub>
              </div>
              <ul>
                <li>Table, 2 chairs</li>
                <li>Light &amp; plug point</li>
                <li>Name board</li>
                <li>Night security</li>
              </ul>
              <span className="st-go">Book 5×10 ft →</span>
            </Link>
            <Link href="/register/stall" className="card st reveal">
              <small>Open-air</small>
              <h3>Uncovered</h3>
              <div className="pr">
                ₹10,000 <sub>7 days + GST</sub>
              </div>
              <ul>
                <li>1 table, 2 chairs</li>
                <li>No plug points</li>
                <li>Great for crafts &amp; display</li>
              </ul>
              <span className="st-go">Book uncovered →</span>
            </Link>
            <Link href="/register/stall?size=Brand%20activation" className="card st reveal">
              <small>Brands</small>
              <h3>Brand Activation</h3>
              <div className="pr">
                ₹40,000 <sub>7 days + GST</sub>
              </div>
              <ul>
                <li>Prime activation zone</li>
                <li>Category partner</li>
                <li>All 7 days</li>
              </ul>
              <span className="st-go">Book activation →</span>
            </Link>
          </div>
          <div className="card stall-foot reveal">
            <p>
              <b>Food stalls:</b> a valid FSSAI registration, no LPG, no alcohol or smoking. Stall locations are allotted by City Mela. Booked and confirmed on full payment. Shorter bookings may be possible; message us.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link className="btn g" href="/register/stall">
                Book a stall
              </Link>
              <Link className="btn" href="/register/brand-partnership">
                Become a brand partner
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* REGISTER */}
      <section className="sec reg" id="register">
        <div className="wrap">
          <div className="reveal">
            <span className="kick">Registrations open</span>
            <h2 className="h2" style={{ marginTop: 12 }}>
              Your week by the river <em>starts here.</em>
            </h2>
            <p className="lead" style={{ marginTop: 14 }}>
              Competitions and the Family Pass close on <b style={{ color: '#fff' }}>25 December</b>. Stall bookings close on <b style={{ color: '#fff' }}>23 December</b>.
            </p>
          </div>
          <div className="reg-grid">
            <form className="reg-main reveal" onSubmit={handleFamilyPassSubmit} noValidate>
              <span className="pill k" style={{ alignSelf: 'flex-start' }}>
                Free
              </span>
              <h3>Get your Family Pass</h3>
              <p>
                One pass for the whole family: entry to the Big Brahmaputra Lucky Draw, with winners every day. Add competition entries and free activities for your family below; entry fees are worked out by age group.
              </p>
              <div className="fgrid">
                <label>
                  Your name
                  <input
                    id="fp-name"
                    name="name"
                    autoComplete="name"
                    className={badFields['fp-name'] ? 'bad' : undefined}
                    value={fpName}
                    onChange={(e) => {
                      setFpName(e.target.value)
                      if (badFields['fp-name']) setBadFields((b) => ({ ...b, 'fp-name': false }))
                    }}
                    required
                  />
                </label>
                <label>
                  Phone (WhatsApp)
                  <input
                    id="fp-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className={badFields['fp-phone'] ? 'bad' : undefined}
                    value={fpPhone}
                    onChange={(e) => {
                      setFpPhone(e.target.value)
                      if (badFields['fp-phone']) setBadFields((b) => ({ ...b, 'fp-phone': false }))
                    }}
                    required
                  />
                </label>
                <label>
                  Email
                  <input
                    id="fp-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    className={badFields['fp-email'] ? 'bad' : undefined}
                    value={fpEmail}
                    onChange={(e) => {
                      setFpEmail(e.target.value)
                      if (badFields['fp-email']) setBadFields((b) => ({ ...b, 'fp-email': false }))
                    }}
                    required
                  />
                </label>
                <label>
                  Family members visiting
                  <input
                    id="fp-size"
                    name="size"
                    type="number"
                    min="1"
                    max="20"
                    inputMode="numeric"
                    value={fpSize}
                    onChange={(e) => setFpSize(e.target.value)}
                  />
                </label>
              </div>

              <div id="addons">
                {ALL_ADDONS.map((a, idx) => {
                  const list = addonEntries[a.type] || []
                  const q = list.length
                  return (
                    <React.Fragment key={a.type}>
                      {idx === 0 && (
                        <p className="kick" style={{ color: 'var(--ink)', margin: '14px 0 8px' }}>
                          Competitions · fee by age group
                        </p>
                      )}
                      {idx === 3 && (
                        <p className="kick" style={{ color: 'var(--ink)', margin: '14px 0 8px' }}>
                          Free add-ons
                        </p>
                      )}
                      <div className={`addon${a.paid ? ' paid' : ''}${q > 0 ? ' on' : ''}`}>
                        <div className="row1">
                          <div>
                            <b>{a.label}</b>
                            <small>{a.desc}</small>
                          </div>
                          <div className="qty">
                            <button
                              type="button"
                              disabled={q === 0}
                              aria-label={`Remove one from ${a.label}`}
                              onClick={() => adjustAddon(a, -1)}
                            >
                              −
                            </button>
                            <output>{q}</output>
                            <button
                              type="button"
                              disabled={q === a.max}
                              aria-label={`Add one to ${a.label}`}
                              onClick={() => adjustAddon(a, 1)}
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {q > 0 && (
                          <div className="people">
                            {list.map((entry, i) => {
                              const base = `${a.type}-${i}`
                              const fee = entryFee(a, entry)
                              return (
                                <div
                                  className={`person${a.paid ? ' pd' : ''}${a.paid === 'dance' ? ' dn' : ''}`}
                                  key={base}
                                >
                                  <span className="n">{i + 1}</span>
                                  <input
                                    data-f="name"
                                    placeholder={a.paid === 'dance' ? 'Name / team name' : 'Full name'}
                                    aria-label={`Entry ${i + 1} name`}
                                    autoComplete="off"
                                    className={badFields[`${base}-name`] ? 'bad' : undefined}
                                    value={entry.name}
                                    onChange={(e) => {
                                      updateEntry(a.type, i, { name: e.target.value })
                                      if (badFields[`${base}-name`]) {
                                        setBadFields((b) => ({ ...b, [`${base}-name`]: false }))
                                      }
                                    }}
                                  />
                                  <input
                                    data-f="age"
                                    type="number"
                                    min="3"
                                    max="99"
                                    inputMode="numeric"
                                    placeholder={a.paid === 'dance' ? 'Age (oldest)' : 'Age'}
                                    aria-label={`Entry ${i + 1} age`}
                                    className={badFields[`${base}-age`] ? 'bad' : undefined}
                                    value={entry.age}
                                    onChange={(e) => {
                                      updateEntry(a.type, i, { age: e.target.value })
                                      if (badFields[`${base}-age`]) {
                                        setBadFields((b) => ({ ...b, [`${base}-age`]: false }))
                                      }
                                    }}
                                  />
                                  <select
                                    data-f="gender"
                                    aria-label={`Entry ${i + 1} gender`}
                                    className={badFields[`${base}-gender`] ? 'bad' : undefined}
                                    value={entry.gender}
                                    onChange={(e) => {
                                      updateEntry(a.type, i, { gender: e.target.value })
                                      if (badFields[`${base}-gender`]) {
                                        setBadFields((b) => ({ ...b, [`${base}-gender`]: false }))
                                      }
                                    }}
                                  >
                                    {a.ladies ? (
                                      <option value="Female">Female</option>
                                    ) : (
                                      <>
                                        <option value="">Gender</option>
                                        <option value="Female">Female</option>
                                        <option value="Male">Male</option>
                                        <option value="Other">Other</option>
                                        {a.paid === 'dance' && <option value="Mixed">Mixed</option>}
                                      </>
                                    )}
                                  </select>

                                  {a.paid === 'dance' && (
                                    <select
                                      data-f="fmt"
                                      aria-label="Format"
                                      value={entry.format}
                                      onChange={(e) =>
                                        updateEntry(a.type, i, {
                                          format: e.target.value as DanceFmt,
                                        })
                                      }
                                    >
                                      <option value="solo">Solo</option>
                                      <option value="duet">Duet</option>
                                      <option value="group">Group</option>
                                    </select>
                                  )}

                                  {a.paid && (
                                    <>
                                      <select
                                        data-f="cat"
                                        aria-label="Age group"
                                        className={badFields[`${base}-cat`] ? 'bad' : undefined}
                                        value={entry.category}
                                        onChange={(e) => {
                                          updateEntry(a.type, i, {
                                            category: e.target.value as AgeCatKey,
                                          })
                                          if (badFields[`${base}-cat`]) {
                                            setBadFields((b) => ({ ...b, [`${base}-cat`]: false }))
                                          }
                                        }}
                                      >
                                        <option value="">Age group</option>
                                        {AGE_CATS.map((c) => (
                                          <option value={c.k} key={c.k}>
                                            {c.t}
                                          </option>
                                        ))}
                                      </select>
                                      <span className={`fee-tag${fee !== null ? ' set' : ''}`}>
                                        {fee === null ? 'Pick age group' : formatInr(fee)}
                                      </span>
                                    </>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </React.Fragment>
                  )
                })}
              </div>

              <div className="cart">
                {cartSummary.spots > 0 ? (
                  <>
                    <div>
                      <b>
                        {cartSummary.spots} {cartSummary.spots > 1 ? 'entries' : 'entry'} added
                      </b>
                      {cartSummary.lines.map((line) => (
                        <div key={line.label}>
                          {line.label} × {line.count}
                          {line.paid ? ` · ${formatInr(line.sub)}` : ' · free'}
                        </div>
                      ))}
                    </div>
                    <div className="tot">
                      <small>Total entry fees</small>
                      {formatInr(cartSummary.total)}
                      {cartSummary.pending > 0 && (
                        <small>
                          {cartSummary.pending} age group{cartSummary.pending > 1 ? 's' : ''} to pick
                        </small>
                      )}
                    </div>
                  </>
                ) : (
                  'No add-ons yet. Your pass still enters you in the Lucky Draw.'
                )}
              </div>

              {fpError && (
                <p className="fmsg err" role="alert">
                  {fpError}
                </p>
              )}

              <button
                className="btn k"
                type="submit"
                disabled={fpSubmitting}
                style={{ alignSelf: 'flex-start', fontSize: 19, padding: '17px 28px' }}
              >
                {fpSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Processing…
                  </>
                ) : cartSummary.total > 0 ? (
                  `Pay ${formatInr(cartSummary.total)} & get my Family Pass`
                ) : (
                  'Get my free Family Pass'
                )}
              </button>

              <p style={{ fontSize: 14, fontWeight: 600 }}>
                The park&apos;s own entry ticket applies as per park rules.
              </p>
            </form>

            <div className="reg-list reveal">
              {REG_LIST.map((r) => (
                <Link key={r.type} href={`/register/${BWC_REG_SLUGS[r.type]}`}>
                  <span>
                    {r.title}
                    <small>{r.sub}</small>
                  </span>
                  <ArrowIcon />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* VISIT */}
      <section className="sec dots" id="visit">
        <div className="wrap">
          <div className="reveal">
            <span className="kick">Plan your visit</span>
            <h2 className="h2" style={{ marginTop: 12 }}>
              See you <em>by the river.</em>
            </h2>
          </div>
          <div className="visit-grid">
            <div className="card vi reveal">
              <h3>Sati Radhika Shanti Udyan</h3>
              <dl>
                <dt>Where</dt>
                <dd>Uzan Bazar Riverfront, Guwahati · enter at Gate No. 5</dd>
                <dt>When</dt>
                <dd>28 December 2026 – 3 January 2027</dd>
                <dt>Timings</dt>
                <dd>12 noon – 9 PM, every day</dd>
                <dt>Entry</dt>
                <dd>Park entry ticket applies · Family Pass is free</dd>
                <dt>Questions</dt>
                <dd>
                  <a href="https://wa.me/919181051445" target="_blank" rel="noopener noreferrer">
                    WhatsApp +91 91810 51445
                  </a>
                </dd>
              </dl>
              <div style={{ marginTop: 24 }}>
                <a
                  className="btn y"
                  href="https://www.google.com/maps/search/?api=1&query=Sati+Radhika+Shanti+Udyan+Uzan+Bazar+Guwahati"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Maps
                </a>
              </div>
            </div>
            <div className="rules">
              <div className="card rule reveal">
                <div className="ic">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1C1712" strokeWidth="2.4">
                    <circle cx="9" cy="7" r="3" />
                    <circle cx="17" cy="8" r="2.4" />
                    <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14 20c.2-2.6 1.6-4.5 3.6-4.5S21 17.4 21 20" />
                  </svg>
                </div>
                <div>
                  <b>A family celebration</b>
                  <span>Built for kids, parents and grandparents alike.</span>
                </div>
              </div>
              <div className="card rule reveal">
                <div className="ic">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1C1712" strokeWidth="2.4">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M5.6 5.6l12.8 12.8" />
                  </svg>
                </div>
                <div>
                  <b>No alcohol, no smoking</b>
                  <span>An alcohol-free, smoke-free riverfront.</span>
                </div>
              </div>
              <div className="card rule reveal">
                <div className="ic">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1C1712" strokeWidth="2.4">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M5.6 5.6l12.8 12.8" />
                    <circle cx="12" cy="13" r="2" />
                  </svg>
                </div>
                <div>
                  <b>No pets inside the park</b>
                  <span>As per park rules.</span>
                </div>
              </div>
              <div className="card rule reveal">
                <div className="ic">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#1C1712" strokeWidth="2.4">
                    <rect x="4" y="5" width="16" height="15" rx="2" />
                    <path d="M4 10h16M9 3v4M15 3v4" />
                  </svg>
                </div>
                <div>
                  <b>Come every day</b>
                  <span>Every visit is one more Lucky Draw entry.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="band" />
      <footer>
        <div className="wrap f-grid">
          <img src="/bwc-assets/l-citymela.png" alt="City Mela" />
          <p>
            Brahmaputra Winter Carnival is presented by <b>City Mela</b>, a unit of YWE Studios (OPC) Pvt Ltd.
            <br />
            <a href="https://wa.me/919181051445" target="_blank" rel="noopener noreferrer">
              WhatsApp +91 91810 51445
            </a>{' '}
            · <a href="mailto:mailcitymela@gmail.com">mailcitymela@gmail.com</a> ·{' '}
            <a href="https://www.instagram.com/citymelacelebrations" target="_blank" rel="noopener noreferrer">
              @citymelacelebrations
            </a>{' '}
            · <Link href="/terms">Terms &amp; policies</Link>
          </p>
        </div>
      </footer>
    </div>
  )
}
