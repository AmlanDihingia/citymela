'use client'

import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import QRCode from 'qrcode'
import { Loader2, X, Sparkles, CheckCircle2 } from 'lucide-react'

const WA_NUMBER = '919181051445'

interface SavedPass {
  kind: string
  id: string
  line1: string
  line2: string
  msg: string
  qrUrl?: string
  verifyUrl?: string
  email?: string
}

export default function ChristmasTownSection() {
  // Client mount state for portal
  const [mounted, setMounted] = useState(false)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const modalBodyRef = useRef<HTMLDivElement | null>(null)

  // Countdown state
  const [countdownNum, setCountdownNum] = useState('-')
  const [countdownLbl, setCountdownLbl] = useState('days until the first snow')

  // Tab state: "pass" | "contest"
  const [activeFormTab, setActiveFormTab] = useState<'pass' | 'contest'>('pass')
  const [isDone, setIsDone] = useState(false)
  const [ticketData, setTicketData] = useState<SavedPass | null>(null)

  // Pass Form state
  const [pName, setPName] = useState('')
  const [pEmail, setPEmail] = useState('')
  const [pPhone, setPPhone] = useState('')
  const [pArea, setPArea] = useState('')
  const [pAdults, setPAdults] = useState('2')
  const [pKids, setPKids] = useState('1')
  const [pDay, setPDay] = useState('Not sure yet')
  const [pOptin, setPOptin] = useState(true)
  const [pErr, setPErr] = useState('')
  const [isSubmittingPass, setIsSubmittingPass] = useState(false)

  // Contest Form state
  const [cContest, setCContest] = useState('Art Contest')
  const [cWho, setCWho] = useState('')
  const [cAge, setCAge] = useState('')
  const [cName, setCName] = useState('')
  const [cEmail, setCEmail] = useState('')
  const [cPhone, setCPhone] = useState('')
  const [cOptin, setCOptin] = useState(true)
  const [cErr, setCErr] = useState('')
  const [isSubmittingContest, setIsSubmittingContest] = useState(false)

  // Stall Booking state
  const [stallSize, setStallSize] = useState('10×10 stall · ₹25,000')
  const [sBiz, setSBiz] = useState('')
  const [sWhat, setSWhat] = useState('')
  const [sName, setSName] = useState('')
  const [sPhone, setSPhone] = useState('')
  const [sLgf, setSLgf] = useState(false)
  const [sErr, setSErr] = useState('')

  // Toast state
  const [toastMsg, setToastMsg] = useState('')
  const [toastVisible, setToastVisible] = useState(false)

  // Canvas ref for snowfall animation
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Lock body scroll when modal is open and handle Escape key
  useEffect(() => {
    if (!modalOpen) return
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
  }, [modalOpen])

  // Helper validation
  const phoneOk = (p: string) => /^(\+?91)?[6-9]\d{9}$/.test(p.replace(/[\s-]/g, ''))
  const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())

  const loadRazorpayScript = () => {
    return new Promise<boolean>((resolve) => {
      if (typeof window === 'undefined') return resolve(false)
      if ((window as any).Razorpay) return resolve(true)
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.body.appendChild(script)
    })
  }

  const generateCode = () =>
    'CT-' +
    Array.from({ length: 5 }, () =>
      'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]
    ).join('')

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setToastVisible(true)
    setTimeout(() => setToastVisible(false), 2200)
  }

  const handleCopy = (val: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(val)
        .then(() => showToast('Copied ' + val))
        .catch(() => showToast('Number: ' + val))
    } else {
      showToast('Number: ' + val)
    }
  }

  // Countdown timer effect
  useEffect(() => {
    function tick() {
      const start = new Date('2026-12-23T00:00:00+05:30')
      const end = new Date('2026-12-28T00:00:00+05:30')
      const now = new Date()
      if (now < start) {
        const d = Math.ceil((start.getTime() - now.getTime()) / 864e5)
        setCountdownNum(String(d))
        setCountdownLbl(d === 1 ? 'day until the first snow' : 'days until the first snow')
      } else if (now < end) {
        setCountdownNum('Now')
        setCountdownLbl('open on the riverfront, snow every evening')
      } else {
        setCountdownNum('See you')
        setCountdownLbl('next Christmas')
      }
    }
    tick()
    const timer = setInterval(tick, 60000)
    return () => clearInterval(timer)
  }, [])

  // Snowfall animation effect
  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let animationFrameId: number
    let flakes: Array<{ x: number; y: number; r: number; s: number; d: number }> = []
    let W = 0
    let H = 0

    function size() {
      if (!cv || !ctx) return
      const r = cv.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = r.width
      H = r.height
      cv.width = W * dpr
      cv.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.round(Math.min(160, (W * H) / 9000))
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 2.6 + 0.8,
        s: Math.random() * 0.6 + 0.3,
        d: Math.random() * Math.PI * 2,
      }))
      draw()
    }

    function draw() {
      if (!ctx) return
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = 'rgba(251, 245, 236, 0.85)'
      for (const f of flakes) {
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    function step() {
      for (const f of flakes) {
        f.y += f.s * 1.2
        f.d += 0.01
        f.x += Math.sin(f.d) * 0.35
        if (f.y > H + 4) {
          f.y = -4
          f.x = Math.random() * W
        }
      }
      draw()
      animationFrameId = requestAnimationFrame(step)
    }

    size()
    window.addEventListener('resize', size)
    if (!reduce) {
      animationFrameId = requestAnimationFrame(step)
    }

    return () => {
      window.removeEventListener('resize', size)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  // Contest config
  const isChoir = cContest === 'Choir Fest'
  const isAdult = cContest === 'Adults’ Open Mic'
  const isKidsOpenMic = cContest === 'Kids’ Open Mic'
  const isArt = cContest === 'Art Contest'
  const contestFee = isKidsOpenMic || isAdult ? 199 : isArt ? 99 : 0
  const whoLabel = isChoir ? 'Choir, church or school name' : isAdult ? 'Performer’s name' : 'Child’s name'
  const whoPlaceholder = isChoir ? 'e.g. St. Mary’s School Choir' : 'Who is taking part?'
  const showAgeField = !isChoir && !isAdult
  const feeText = contestFee > 0
    ? `Entry ₹${contestFee}. Secure online payment via Razorpay (UPI, GPay, Cards).`
    : isChoir
    ? 'Free entry. We’ll send heat dates and guidelines to your email & WhatsApp.'
    : 'Free with your family pass.'

  // Handle Pass submission (Free Family Pass)
  const handlePassSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pName.trim()) {
      setPErr('Add your name so we know whose pass this is.')
      return
    }
    if (!pEmail.trim() || !emailOk(pEmail)) {
      setPErr('Please enter a valid email address to receive your official entry pass.')
      return
    }
    if (!phoneOk(pPhone.trim())) {
      setPErr('Enter a 10-digit Indian mobile number, the one you use on WhatsApp.')
      return
    }
    setPErr('')
    setIsSubmittingPass(true)

    const fam = `${pAdults} adults, ${pKids} kids`
    const l1 = `${pName.trim()} · ${fam}`
    const l2 = pDay === 'Not sure yet' ? 'Valid 23–27 December' : pDay

    try {
      const res = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand_name: `Christmas Town Family Pass: ${pName.trim()}`,
          contact_name: pName.trim(),
          email: pEmail.trim().toLowerCase(),
          whatsapp_number: pPhone.trim(),
          kitchen_type: 'Christmas Town Pass',
          category: 'Christmas Town - Family Pass',
          hero_dishes: `${fam} · ${l2}`,
          stall_tier: 'Free Family Pass',
          location_area: pArea.trim() || 'Guwahati',
          additional_notes: `Family: ${fam}, Day: ${pDay}, Opt-in: ${pOptin ? 'Yes' : 'No'}`,
          source: 'christmas-town-family-pass',
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        setPErr(data.error || 'Failed to generate pass. Please try again.')
        setIsSubmittingPass(false)
        return
      }

      const id = data.ticket_id || generateCode()
      const verifyUrl = `${window.location.origin}/verify?id=${encodeURIComponent(id)}`
      const msg = `Christmas Town – Free Family Pass\nPass: ${id}\nName: ${pName.trim()}\nEmail: ${pEmail.trim()}\nPhone: ${pPhone.trim()}\nArea: ${pArea.trim() || '-'}\nFamily: ${fam}\nDay: ${pDay}\nVerify: ${verifyUrl}`

      let qrUrl = ''
      try {
        qrUrl = await QRCode.toDataURL(verifyUrl, {
          width: 140,
          margin: 0,
          color: { dark: '#24140F', light: '#ffffff' },
        })
      } catch {
        // fallback
      }

      const saved: SavedPass = {
        kind: 'Free family pass',
        id,
        line1: l1,
        line2: l2,
        msg,
        qrUrl,
        verifyUrl,
        email: pEmail.trim(),
      }
      setTicketData(saved)
      setIsDone(true)
      setModalOpen(true)

      try {
        localStorage.setItem('ct-last', JSON.stringify(saved))
      } catch {
        // ignore
      }

      modalBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setPErr('Network error. Please try again.')
    } finally {
      setIsSubmittingPass(false)
    }
  }

  // Handle Contest submission (Free or Paid via Razorpay)
  const handleContestSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cWho.trim()) {
      setCErr('Tell us who is taking part.')
      return
    }
    if (!cName.trim()) {
      setCErr('Add your name as the contact person.')
      return
    }
    if (!cEmail.trim() || !emailOk(cEmail)) {
      setCErr('Please enter a valid email address to receive your entry pass.')
      return
    }
    if (!phoneOk(cPhone.trim())) {
      setCErr('Enter a 10-digit Indian mobile number, the one you use on WhatsApp.')
      return
    }
    setCErr('')
    setIsSubmittingContest(true)

    const agePart = showAgeField && cAge.trim() ? ` (age ${cAge.trim()})` : ''
    const l1 = `${cWho.trim()}${agePart}`
    const l2 = contestFee > 0
      ? `Entry ₹${contestFee} · Slot Confirmed`
      : 'Free with your family pass'

    // If Free Contest (₹0)
    if (contestFee === 0) {
      try {
        const res = await fetch('/api/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            brand_name: `Christmas Town Contest: ${cContest} (${cWho.trim()})`,
            contact_name: cName.trim(),
            email: cEmail.trim().toLowerCase(),
            whatsapp_number: cPhone.trim(),
            kitchen_type: 'Christmas Town Contest',
            category: `Christmas Town - ${cContest}`,
            hero_dishes: `Participant: ${l1}`,
            stall_tier: `${cContest} · Free Entry`,
            location_area: 'Guwahati',
            additional_notes: `Contest: ${cContest}, Participant: ${cWho.trim()}, Age: ${cAge || 'N/A'}, Opt-in: ${cOptin ? 'Yes' : 'No'}`,
            source: 'christmas-town-contest',
          }),
        })

        const data = await res.json()
        if (!res.ok || !data.success) {
          setCErr(data.error || 'Failed to register contest. Please try again.')
          setIsSubmittingContest(false)
          return
        }

        const id = data.ticket_id || generateCode()
        const verifyUrl = `${window.location.origin}/verify?id=${encodeURIComponent(id)}`
        const msg = `Christmas Town – Contest entry\nRef: ${id}\nContest: ${cContest}\nParticipant: ${l1}\nContact: ${cName.trim()}\nEmail: ${cEmail.trim()}\nPhone: ${cPhone.trim()}\nVerify: ${verifyUrl}`

        let qrUrl = ''
        try {
          qrUrl = await QRCode.toDataURL(verifyUrl, {
            width: 140,
            margin: 0,
            color: { dark: '#24140F', light: '#ffffff' },
          })
        } catch {
          // fallback
        }

        const saved: SavedPass = {
          kind: cContest,
          id,
          line1: l1,
          line2: l2,
          msg,
          qrUrl,
          verifyUrl,
          email: cEmail.trim(),
        }
        setTicketData(saved)
        setIsDone(true)
        setModalOpen(true)

        try {
          localStorage.setItem('ct-last', JSON.stringify(saved))
        } catch {
          // ignore
        }

        modalBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      } catch {
        setCErr('Network error. Please try again.')
      } finally {
        setIsSubmittingContest(false)
      }
      return
    }

    // Paid Contest via Razorpay Gateway
    try {
      const orderRes = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: contestFee,
          receipt: `rcpt_ct_${Date.now()}`,
          notes: {
            contest: cContest,
            participant: cWho.trim(),
            contact: cName.trim(),
            email: cEmail.trim(),
            phone: cPhone.trim(),
          },
        }),
      })

      const orderData = await orderRes.json()
      if (!orderRes.ok || !orderData.success) {
        setCErr(orderData.error || 'Failed to initiate payment. Please try again.')
        setIsSubmittingContest(false)
        return
      }

      // If in simulated mock mode (Razorpay keys not yet added to .env.local)
      if (orderData.isMock) {
        const verifyRes = await fetch('/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: orderData.orderId,
            razorpay_payment_id: `pay_sim_${Date.now()}`,
            razorpay_signature: 'simulated_signature',
            applicationData: {
              brand_name: `Christmas Town Contest: ${cContest} (${cWho.trim()})`,
              contact_name: cName.trim(),
              email: cEmail.trim().toLowerCase(),
              whatsapp_number: cPhone.trim(),
              kitchen_type: 'Christmas Town Contest',
              category: `Christmas Town - ${cContest}`,
              hero_dishes: `Participant: ${l1}`,
              stall_tier: `${cContest} · ₹${contestFee} Paid`,
              location_area: 'Guwahati',
              source: 'christmas-town-contest',
            },
          }),
        })

        const verifyData = await verifyRes.json()
        if (!verifyRes.ok || !verifyData.success) {
          setCErr(verifyData.error || 'Failed to complete registration.')
          setIsSubmittingContest(false)
          return
        }

        const id = verifyData.ticket_id
        const verifyUrl = `${window.location.origin}/verify?id=${encodeURIComponent(id)}`
        const msg = `Christmas Town – Contest entry\nRef: ${id}\nContest: ${cContest}\nParticipant: ${l1}\nContact: ${cName.trim()}\nEmail: ${cEmail.trim()}\nPhone: ${cPhone.trim()}\nAmount: ₹${contestFee} (Paid)\nVerify: ${verifyUrl}`

        let qrUrl = ''
        try {
          qrUrl = await QRCode.toDataURL(verifyUrl, {
            width: 140,
            margin: 0,
            color: { dark: '#24140F', light: '#ffffff' },
          })
        } catch {
          // fallback
        }

        const saved: SavedPass = {
          kind: cContest,
          id,
          line1: l1,
          line2: l2,
          msg,
          qrUrl,
          verifyUrl,
          email: cEmail.trim(),
        }
        setTicketData(saved)
        setIsDone(true)
        setModalOpen(true)

        modalBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
        setIsSubmittingContest(false)
        return
      }

      // Real Razorpay Checkout flow
      const loaded = await loadRazorpayScript()
      if (!loaded) {
        setCErr('Failed to load payment gateway. Please check your internet connection.')
        setIsSubmittingContest(false)
        return
      }

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'Christmas Town Guwahati',
        description: `${cContest} Entry Fee (₹${contestFee})`,
        image: '/images/christmas-town/logo.png',
        order_id: orderData.order_id || orderData.orderId,
        prefill: {
          name: cName.trim(),
          email: cEmail.trim(),
          contact: cPhone.trim(),
        },
        theme: {
          color: '#D7102E',
        },
        modal: {
          ondismiss: function () {
            setIsSubmittingContest(false)
            setCErr('Payment was cancelled. You can try again whenever you are ready.')
          },
        },
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                applicationData: {
                  brand_name: `Christmas Town Contest: ${cContest} (${cWho.trim()})`,
                  contact_name: cName.trim(),
                  email: cEmail.trim().toLowerCase(),
                  whatsapp_number: cPhone.trim(),
                  kitchen_type: 'Christmas Town Contest',
                  category: `Christmas Town - ${cContest}`,
                  hero_dishes: `Participant: ${l1}`,
                  stall_tier: `${cContest} · ₹${contestFee} Paid`,
                  location_area: 'Guwahati',
                  source: 'christmas-town-contest',
                },
              }),
            })

            const verifyData = await verifyRes.json()
            if (!verifyRes.ok || !verifyData.success) {
              setCErr(verifyData.error || 'Payment recorded but pass generation failed. Please WhatsApp us.')
              setIsSubmittingContest(false)
              return
            }

            const id = verifyData.ticket_id
            const verifyUrl = `${window.location.origin}/verify?id=${encodeURIComponent(id)}`
            const msg = `Christmas Town – Contest entry\nRef: ${id}\nContest: ${cContest}\nParticipant: ${l1}\nContact: ${cName.trim()}\nEmail: ${cEmail.trim()}\nPhone: ${cPhone.trim()}\nAmount: ₹${contestFee} (Paid)\nVerify: ${verifyUrl}`

            let qrUrl = ''
            try {
              qrUrl = await QRCode.toDataURL(verifyUrl, {
                width: 140,
                margin: 0,
                color: { dark: '#24140F', light: '#ffffff' },
              })
            } catch {
              // fallback
            }

            const saved: SavedPass = {
              kind: cContest,
              id,
              line1: l1,
              line2: l2,
              msg,
              qrUrl,
              verifyUrl,
              email: cEmail.trim(),
            }
            setTicketData(saved)
            setIsDone(true)
            setModalOpen(true)

            modalBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
          } catch {
            setCErr('Network error confirming payment. Please contact festival support.')
          } finally {
            setIsSubmittingContest(false)
          }
        },
      }

      const rzp = new (window as any).Razorpay(options)
      rzp.on('payment.failed', function (response: any) {
        setCErr(`Payment failed: ${response.error?.description || 'Transaction unsuccessful'}`)
        setIsSubmittingContest(false)
      })
      rzp.open()
    } catch {
      setCErr('Network error starting payment. Please try again.')
      setIsSubmittingContest(false)
    }
  }

  // Modal open helpers
  const openPassModal = () => {
    setActiveFormTab('pass')
    setIsDone(false)
    setPErr('')
    setModalOpen(true)
    setTimeout(() => {
      modalBodyRef.current?.scrollTo({ top: 0 })
    }, 20)
  }

  const openContestModal = (contestName?: string) => {
    if (contestName) {
      setCContest(contestName)
    }
    setActiveFormTab('contest')
    setIsDone(false)
    setCErr('')
    setModalOpen(true)
    setTimeout(() => {
      modalBodyRef.current?.scrollTo({ top: 0 })
    }, 20)
  }

  // Select contest from contest card button
  const handleSelectContest = (contestName: string) => {
    openContestModal(contestName)
  }

  // Handle Stall Booking WhatsApp click
  const handleStallBooking = (e: React.MouseEvent) => {
    let err = ''
    if (!sBiz.trim()) err = 'Add your business name.'
    else if (!sWhat.trim()) err = 'Tell us what you will sell.'
    else if (!sName.trim()) err = 'Add your name.'
    else if (!phoneOk(sPhone.trim())) err = 'Enter a 10-digit Indian mobile number, the one you use on WhatsApp.'

    setSErr(err)
    if (err) {
      e.preventDefault()
      return
    }

    const text = `Christmas Town – Stall booking request\nStall: ${stallSize}\nBusiness: ${sBiz.trim()}\nSelling: ${sWhat.trim()}\nName: ${sName.trim()}\nPhone: ${sPhone.trim()}\nLGF stall owner: ${sLgf ? 'Yes' : 'No'}`
    const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`
    window.open(url, '_blank')
  }

  return (
    <div className="christmas-town-section animate-fade-in" style={{ overflowX: 'hidden' }}>
      {/* Christmas Town Header */}
      <header className="top">
        <div className="wrap">
          <a href="#top" aria-label="Christmas Town home">
            <img
              src="/images/christmas-town/logo.png"
              alt="City Mela presents Christmas Town, by the Brahmaputra"
              width={177}
              height={60}
              style={{ height: 60, width: 'auto' }}
            />
          </a>
          <nav className="links" aria-label="Sections">
            <a href="#whats-on">What’s on</a>
            <a href="#days">Five days</a>
            <a href="#contests">Contests</a>
            <a href="#beat-santa">Beat Santa</a>
            <a href="#stalls">Book a stall</a>
            <a href="#visit">Visit</a>
            <button
              type="button"
              className="btn btn-gold"
              onClick={openPassModal}
            >
              Free family pass
            </button>
          </nav>
        </div>
      </header>

      <main id="top">
        {/* HERO SECTION */}
        <div className="hero">
          <canvas ref={canvasRef} id="snow" aria-hidden="true"></canvas>
          <div className="wrap">
            <div>
              <p className="eyebrow">City Mela presents · Christmas Town</p>
              <h1>
                Snow comes to <em>Guwahati.</em>
              </h1>
              <p className="lead">
                Five evenings of Christmas by the Brahmaputra. Snow falls every evening, the Great Tree lights up, Santa is home and the carols don’t stop. Free for every family.
              </p>
              <div className="facts">
                <span className="chip">
                  <b>23–27</b> December 2026
                </span>
                <span className="chip">Sati Radhika Shanti Udyan, Uzan Bazar riverfront</span>
                <span className="chip">
                  <b>Free</b> with a family pass*
                </span>
              </div>
              <div className="cta-row">
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={openPassModal}
                >
                  Get your free family pass
                </button>
                <a className="btn btn-ghost" href="#contests">
                  Enter a contest
                </a>
                <a className="btn btn-ghost" href="#stalls">
                  Book a stall
                </a>
              </div>
              <p className="disc">
                * The park entry ticket is mandatory for every visitor and is bought separately at the park gate.
              </p>
              <p className="count" id="count" aria-live="polite">
                <strong id="countNum">{countdownNum}</strong> <span id="countLbl">{countdownLbl}</span>
              </p>
            </div>
          </div>
          <div className="ground gamusa" aria-hidden="true"></div>
        </div>

        {/* WHAT’S ON SECTION */}
        <section id="whats-on">
          <div className="wrap">
            <div className="sec-head">
              <p className="eyebrow">Inside Christmas Town</p>
              <h2>Christmas Town, corner by corner</h2>
              <p className="lead">
                Nine corners to explore, each with its own name. Come for the snow, stay for the plum cake.
              </p>
            </div>
            <div className="zones">
              <article className="zone feature">
                <span className="ico">❄</span>
                <h3>Snow Square</h3>
                <p>
                  Real snowfall over the riverfront every evening at six, with a countdown from the stage. Guwahati has never had a white Christmas. For five evenings, it gets one.
                </p>
              </article>
              <article className="zone">
                <span className="ico">✦</span>
                <h3>The Great Tree</h3>
                <p>A giant tree, lit on opening night. The city’s Christmas photo.</p>
              </article>
              <article className="zone">
                <span className="ico">⌂</span>
                <h3>Santa’s House</h3>
                <p>Meet Santa, take a photo, and every child goes home with a gift.</p>
              </article>
              <article className="zone">
                <span className="ico">✉</span>
                <h3>North Pole Post Office</h3>
                <p>Write a letter to Santa and post it. Replies are read out on closing night.</p>
              </article>
              <article className="zone">
                <span className="ico">◆</span>
                <h3>Christmas Market</h3>
                <p>Wooden-cabin stalls with gifts, cakes, winter wear and décor from local makers.</p>
              </article>
              <article className="zone">
                <span className="ico">●</span>
                <h3>Plum Cake Lane</h3>
                <p>Plum cake, hot chocolate and the food that tastes like December in the Northeast.</p>
              </article>
              <article className="zone">
                <span className="ico">♪</span>
                <h3>Carol Stage</h3>
                <p>Choirs, open mics, contests and Winners’ Night, every evening.</p>
              </article>
              <article className="zone">
                <span className="ico">★</span>
                <h3>Elf Trail</h3>
                <p>Kids collect stamps across five zones. A full passport earns a treat at Santa’s House.</p>
              </article>
              <article className="zone">
                <span className="ico">♥</span>
                <h3>Giving Tree</h3>
                <p>Leave a gift for a child who needs one. We hand them over through an NGO.</p>
              </article>
            </div>
          </div>
        </section>

        {/* FIVE DAYS SECTION */}
        <section id="days" className="pine">
          <div className="wrap">
            <div className="sec-head">
              <p className="eyebrow">Wednesday to Sunday</p>
              <h2>Five days, five names</h2>
              <p className="lead">Snow every evening, Santa every day. Each day has its own big moment.</p>
            </div>
            <div className="days">
              <article className="day">
                <p className="date">
                  <strong>23</strong>
                  <span>Wed · Dec</span>
                </p>
                <h3>Lights On</h3>
                <ul>
                  <li>Lighting of the Great Tree</li>
                  <li>The first snow</li>
                  <li>Art Contest, day 1</li>
                </ul>
              </article>
              <article className="day">
                <p className="date">
                  <strong>24</strong>
                  <span>Thu · Dec</span>
                </p>
                <h3>Christmas Eve</h3>
                <ul>
                  <li>Kids’ Open Mic</li>
                  <li>Carols by the river</li>
                  <li>Art Contest, day 2</li>
                </ul>
              </article>
              <article className="day">
                <p className="date">
                  <strong>25</strong>
                  <span>Fri · Dec</span>
                </p>
                <h3>Christmas Day</h3>
                <ul>
                  <li>Little Santas: best-dressed families</li>
                  <li>Adults’ Open Mic</li>
                </ul>
              </article>
              <article className="day">
                <p className="date">
                  <strong>26</strong>
                  <span>Sat · Dec</span>
                </p>
                <h3>Family Saturday</h3>
                <ul>
                  <li>Crawl Race and Toddler Race</li>
                  <li>The big family day</li>
                </ul>
              </article>
              <article className="day big">
                <p className="date">
                  <strong>27</strong>
                  <span>Sun · Dec</span>
                </p>
                <h3>Grand Finale</h3>
                <ul>
                  <li>Choir Fest final</li>
                  <li>Winners’ Night, with the Beat Santa champions</li>
                  <li>The last snow</li>
                </ul>
              </article>
            </div>
            <p className="note">Stage timings are shared with registered families on WhatsApp closer to the day.</p>
          </div>
        </section>

        {/* CONTESTS SECTION */}
        <section id="contests">
          <div className="wrap">
            <div className="sec-head">
              <p className="eyebrow">On the Carol Stage</p>
              <h2>Contests for little ones and big ones</h2>
              <p className="lead">Most are free with your family pass. Winners are crowned on stage on Sunday’s Winners’ Night.</p>
            </div>
            <div className="contests">
              <article className="contest">
                <p className="meta">
                  <span className="when">Wed 23 &amp; Thu 24</span>
                  <span className="fee paid">₹99</span>
                </p>
                <h3>Art Contest</h3>
                <p>Paint your Christmas. For kids, with materials on the spot.</p>
                <button type="button" onClick={() => handleSelectContest('Art Contest')}>
                  Register for this
                </button>
              </article>
              <article className="contest">
                <p className="meta">
                  <span className="when">Thu 24</span>
                  <span className="fee paid">₹199</span>
                </p>
                <h3>Kids’ Open Mic</h3>
                <p>Sing, recite, play or tell a story on Christmas Eve.</p>
                <button type="button" onClick={() => handleSelectContest('Kids’ Open Mic')}>
                  Register for this
                </button>
              </article>
              <article className="contest">
                <p className="meta">
                  <span className="when">Fri 25</span>
                  <span className="fee paid">₹199</span>
                </p>
                <h3>Adults’ Open Mic</h3>
                <p>Your song, your poem, your stand-up, on Christmas night.</p>
                <button type="button" onClick={() => handleSelectContest('Adults’ Open Mic')}>
                  Register for this
                </button>
              </article>
              <article className="contest">
                <p className="meta">
                  <span className="when">Fri 25</span>
                  <span className="fee">Free</span>
                </p>
                <h3>Little Santas</h3>
                <p>Best-dressed family. The kids come as Santa, the family dresses to match.</p>
                <button type="button" onClick={() => handleSelectContest('Little Santas')}>
                  Register for this
                </button>
              </article>
              <article className="contest">
                <p className="meta">
                  <span className="when">Sat 26</span>
                  <span className="fee">Free</span>
                </p>
                <h3>Crawl Race &amp; Toddler Race</h3>
                <p>The cutest race in Guwahati. One for crawlers, one for toddlers.</p>
                <button type="button" onClick={() => handleSelectContest('Crawl Race')}>
                  Register for this
                </button>
              </article>
              <article className="contest">
                <p className="meta">
                  <span className="when">Final Sun 27</span>
                  <span className="fee">Free</span>
                </p>
                <h3>Choir Fest</h3>
                <p>Church and school choirs compete through the week. The final is on closing night.</p>
                <button type="button" onClick={() => handleSelectContest('Choir Fest')}>
                  Register your choir
                </button>
              </article>
            </div>
          </div>
        </section>

        {/* BEAT SANTA SECTION */}
        <section id="beat-santa" className="pine" style={{ paddingBlock: 64 }}>
          <div className="wrap bs">
            <div className="bs-copy">
              <p className="eyebrow" style={{ color: 'var(--gold)' }}>
                At the OGFC Penalty Box · All 5 days
              </p>
              <h2>Beat Santa</h2>
              <p className="lead" style={{ color: '#DCE7DF', marginTop: 14 }}>
                Santa is in goal, and he doesn’t give anything away for free. Three kicks for ₹20. Score past him and win Open Goal Football Community goodies.
              </p>
              <ul className="bs-list">
                <li>
                  <b>₹20</b> for 3 kicks, for kids and grown-ups
                </li>
                <li>The more you score, the bigger the prize</li>
                <li>Daily leaderboard. The champions are crowned on Winners’ Night, Sun 27</li>
                <li>Love football? Join Open Goal Football Community (OGFC) right at the Penalty Box</li>
              </ul>
            </div>
            <div className="bs-score" aria-hidden="true">
              <p className="bs-big">3</p>
              <p className="bs-sub">kicks</p>
              <p className="bs-big" style={{ color: 'var(--cream)' }}>
                ₹20
              </p>
              <p className="bs-sub">one Santa in goal</p>
            </div>
          </div>
        </section>

        {/* REGISTRATION & FAMILY PASS SECTION */}
        <section id="register">
          <div className="wrap">
            <div className="sec-head">
              <p className="eyebrow">Register</p>
              <h2>Free family pass</h2>
              <p className="lead">
                Entry is free, but every family needs a pass. It takes a minute, and it helps us keep Christmas Town comfortable for everyone.
              </p>
            </div>
            <div className="reg">
              <div
                className="panel"
                style={{
                  textAlign: 'center',
                  padding: 'clamp(28px, 5vw, 44px) 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 18,
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFF3D6', border: '1.5px solid #FFD400', borderRadius: 999, padding: '6px 14px', fontSize: 13, fontWeight: 800, color: '#9A6700' }}>
                  <Sparkles size={14} />
                  <span>Instant Gate Pass with QR Code</span>
                </div>
                <h3 style={{ margin: 0, fontFamily: 'var(--display)', fontSize: 'clamp(26px, 4vw, 36px)', color: 'var(--maroon)' }}>
                  Reserve Your Christmas Town Passes
                </h3>
                <p style={{ maxWidth: 500, margin: 0, color: 'var(--muted)', fontSize: 16, lineHeight: 1.6 }}>
                  Snow falls every evening by the Brahmaputra! Click below to open the quick registration form. Your official scannable pass will be emailed to your inbox instantly.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center', marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-gold"
                    onClick={openPassModal}
                    style={{ fontSize: 17, padding: '16px 32px' }}
                  >
                    👨‍👩‍👧‍👦 Get Free Family Pass
                  </button>
                  <button
                    type="button"
                    className="btn btn-maroon"
                    onClick={() => openContestModal()}
                    style={{ fontSize: 17, padding: '16px 32px' }}
                  >
                    🎨 Register for Contests
                  </button>
                </div>
              </div>

              <div className="side">
                <div className="card">
                  <h3>What the pass gets you</h3>
                  <ul>
                    <li>Free entry for your family, any of the five days</li>
                    <li>Snow every evening, Santa’s House and a gift for every child</li>
                    <li>Free entry to the races, Little Santas and the Elf Trail</li>
                    <li>Stage timings and updates on WhatsApp</li>
                  </ul>
                  <p className="disc-s">
                    The park entry ticket is mandatory for every visitor and is bought separately at the park gate.
                  </p>
                </div>
                <div className="card">
                  <h3>Good to know</h3>
                  <ul>
                    <li>One pass covers your whole family.</li>
                    <li>Art Contest entry is ₹99 and Open Mic entries are ₹199 each (secure online payment via Razorpay).</li>
                    <li>Christmas Town is for everyone, whatever you celebrate.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PROOF SECTION */}
        <section id="proof">
          <div className="wrap proof">
            <div>
              <p className="eyebrow" style={{ color: 'var(--maroon)' }}>
                Same riverfront, one month ago
              </p>
              <p className="big-num">8,000+</p>
              <h2 style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', marginTop: 10 }}>
                came to Little Guwahati Festival
              </h2>
              <p className="lead" style={{ marginTop: 14, color: 'var(--muted)' }}>
                City Mela’s Children’s Day festival filled Sati Radhika Shanti Udyan on 14 and 15 November. Christmas Town is the same team, the same riverfront, and now there’s snow.
              </p>
              <p className="media">
                Little Guwahati Festival was covered by{' '}
                <b>DY365, News18, Prag News, Pratidin Time, The Assam Tribune, Dainik Janambhumi, The Guwahati Times and Assam Talks</b>.
              </p>
            </div>
            <div className="photos">
              <figure className="a">
                <img src="/images/christmas-town/lgf-1.jpg" alt="Festival Crowd" width={400} height={300} />
              </figure>
              <figure className="b">
                <img src="/images/christmas-town/lgf-2.jpg" alt="Festival Joy" width={200} height={300} />
              </figure>
              <figure className="c">
                <img src="/images/christmas-town/lgf-3.jpg" alt="Kids at Festival" width={200} height={300} />
              </figure>
              <figure className="d">
                <img src="/images/christmas-town/lgf-4.jpg" alt="Performance" width={200} height={300} />
              </figure>
              <figure className="e">
                <img src="/images/christmas-town/lgf-5.jpg" alt="Riverfront Evening" width={200} height={300} />
              </figure>
            </div>
          </div>
        </section>

        {/* STALLS BOOKING SECTION */}
        <section id="stalls">
          <div className="wrap">
            <div className="sec-head">
              <p className="eyebrow">For businesses</p>
              <h2>Book a stall at the Christmas Market</h2>
              <p className="lead">
                Five days in front of Guwahati’s families during the biggest gifting week of the year. Gifts, cakes, winter wear, décor, food. Little Guwahati Festival stall owners get first pick.
              </p>
            </div>
            <div className="stall-grid">
              <div className="sizes" role="radiogroup" aria-label="Stall size">
                <label className="size" htmlFor="s-5">
                  <input
                    type="radio"
                    id="s-5"
                    name="size"
                    value="5×10 stall · ₹15,000"
                    checked={stallSize === '5×10 stall · ₹15,000'}
                    onChange={() => setStallSize('5×10 stall · ₹15,000')}
                  />
                  <span className="dim">
                    5×10<small>feet</small>
                  </span>
                  <span className="price">
                    ₹15,000 <small>for all 5 days</small>
                  </span>
                  <p>Room for a counter and display. Good for gifts, décor, cakes and crafts.</p>
                </label>
                <label className="size" htmlFor="s-10">
                  <input
                    type="radio"
                    id="s-10"
                    name="size"
                    value="10×10 stall · ₹25,000"
                    checked={stallSize === '10×10 stall · ₹25,000'}
                    onChange={() => setStallSize('10×10 stall · ₹25,000')}
                  />
                  <span className="dim">
                    10×10<small>feet</small>
                  </span>
                  <span className="price">
                    ₹25,000 <small>for all 5 days</small>
                  </span>
                  <p>Double the space. Good for food, winter wear and brands that need a bigger front.</p>
                </label>
                <p style={{ gridColumn: '1/-1', fontSize: 14, color: 'var(--muted)' }}>
                  23–27 December 2026. GST as applicable, on the final invoice. Stalls are allotted in the order bookings are confirmed.
                </p>
              </div>
              <div className="stall-form">
                <form id="stallForm" onSubmit={(e) => e.preventDefault()} noValidate>
                  <label htmlFor="s-biz">
                    Business name
                    <input
                      id="s-biz"
                      name="biz"
                      placeholder="Enter your business name"
                      value={sBiz}
                      onChange={(e) => setSBiz(e.target.value)}
                      required
                    />
                  </label>
                  <label htmlFor="s-what">
                    What will you sell?
                    <input
                      id="s-what"
                      name="what"
                      placeholder="Describe what you will sell"
                      value={sWhat}
                      onChange={(e) => setSWhat(e.target.value)}
                      required
                    />
                  </label>
                  <div className="row">
                    <label htmlFor="s-name">
                      Your name
                      <input
                        id="s-name"
                        name="name"
                        autoComplete="name"
                        placeholder="Enter your full name"
                        value={sName}
                        onChange={(e) => setSName(e.target.value)}
                        required
                      />
                    </label>
                    <label htmlFor="s-phone">
                      WhatsApp number
                      <input
                        id="s-phone"
                        name="phone"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="Enter 10-digit WhatsApp number"
                        value={sPhone}
                        onChange={(e) => setSPhone(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                  <label className="check" htmlFor="s-lgf">
                    <input
                      type="checkbox"
                      id="s-lgf"
                      name="lgf"
                      checked={sLgf}
                      onChange={(e) => setSLgf(e.target.checked)}
                    />
                    I had a stall at Little Guwahati Festival.
                  </label>
                  {sErr && (
                    <p className="err" id="s-err" role="alert">
                      {sErr}
                    </p>
                  )}
                  <button
                    type="button"
                    className="btn btn-wa"
                    id="s-wa"
                    onClick={handleStallBooking}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    Send booking request on WhatsApp
                  </button>
                  <p style={{ fontSize: 14, color: 'var(--muted)' }}>
                    Our team replies on WhatsApp to confirm your stall and payment. City Mela:{' '}
                    <span className="num" style={{ fontSize: 15 }}>
                      +91 91810 51445
                    </span>
                  </p>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* PLAN YOUR VISIT SECTION */}
        <section id="visit" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="sec-head">
              <p className="eyebrow">Plan your visit</p>
              <h2>See you by the river</h2>
            </div>
            <div className="two">
              <div className="box">
                <dl>
                  <dt>Where</dt>
                  <dd>Sati Radhika Shanti Udyan, Uzan Bazar riverfront, Guwahati</dd>
                  <dt>When</dt>
                  <dd>Wednesday 23 to Sunday 27 December 2026, every afternoon into the evening</dd>
                  <dt>Snow</dt>
                  <dd>Every evening at six, at Snow Square</dd>
                  <dt>Entry</dt>
                  <dd>
                    Free with a family pass. Show your QR at the gate.
                    <span className="disc-d">
                      The park entry ticket is mandatory for every visitor and is bought separately at the park gate.
                    </span>
                  </dd>
                  <dt>Please</dt>
                  <dd>No smoking or alcohol inside. Keep the riverfront clean; bins are everywhere.</dd>
                </dl>
              </div>
              <div className="faq">
                <details>
                  <summary>Is it really free?</summary>
                  <p>
                    Christmas Town is free with a family pass: Santa’s House, the snow and most contests. Art Contest entry is ₹99, Open Mic entries are ₹199, Beat Santa is ₹20 for 3 kicks, and food and market stalls are paid. The park entry ticket is mandatory for every visitor and is bought separately at the park gate.
                  </p>
                </details>
                <details>
                  <summary>Do I need a pass for every person?</summary>
                  <p>No. One pass covers your family. Tell us how many adults and kids are coming.</p>
                </details>
                <details>
                  <summary>Is it only for Christians?</summary>
                  <p>
                    Christmas Town is a city festival for every family in Guwahati, whatever you celebrate. Choirs and churches are part of it, and we keep it respectful of the season.
                  </p>
                </details>
                <details>
                  <summary>Can I come on more than one day?</summary>
                  <p>Yes. Your pass works on all five days.</p>
                </details>
              </div>
            </div>
          </div>
        </section>

        {/* BE PART OF IT / PARTNER SECTION */}
        <section id="partner" className="pine">
          <div className="wrap">
            <div className="sec-head">
              <p className="eyebrow">Be part of it</p>
              <h2>Bring your brand to Christmas Town</h2>
            </div>
            <div>
              <div className="box dark" style={{ background: 'var(--pine-deep)', boxShadow: 'none', maxWidth: 760 }}>
                <h3 style={{ color: 'var(--gold)' }}>Partner with Christmas Town</h3>
                <p>
                  Name the snow, light the Great Tree, present the Choir Fest or set up your own experience zone. Five evenings in front of Guwahati’s families.
                </p>
                <div className="contact">
                  <span>Anupam Bora</span>
                  <span className="num">+91 90511 16151</span>
                  <button className="copy" type="button" onClick={() => handleCopy('+91 90511 16151')}>
                    Copy
                  </button>
                </div>
                <a
                  className="btn btn-gold"
                  style={{ alignSelf: 'flex-start' }}
                  href="https://wa.me/919051116151?text=Hi%20Anupam%2C%20I%27d%20like%20to%20know%20about%20partnering%20with%20Christmas%20Town."
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Message on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <div className="gamusa" aria-hidden="true"></div>
      <footer>
        <div className="wrap">
          <div>
            <p className="sign">Merry Christmas, Guwahati!</p>
            <p style={{ marginTop: 10 }}>
              #ChristmasTownGuwahati · Instagram{' '}
              <a href="https://instagram.com/citymelacelebrations" target="_blank" rel="noopener noreferrer">
                @citymelacelebrations
              </a>
            </p>
          </div>
          <div style={{ textAlign: 'right', minWidth: 0 }}>
            <p>City Mela, a unit of YWE Studios (OPC) Pvt Ltd</p>
            <p>mailcitymela@gmail.com · +91 69016 25919</p>
          </div>
        </div>
      </footer>
      <div className="candy" aria-hidden="true"></div>

      {/* ================= POPUP REGISTRATION MODAL ================= */}
      {mounted && modalOpen && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="christmas-town-section"
          onClick={() => setModalOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            zIndex: 999999,
            background: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            boxSizing: 'border-box',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--cream)',
              color: 'var(--ink)',
              borderRadius: 24,
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.6), 0 0 0 2px var(--maroon)',
              width: '100%',
              maxWidth: 540,
              maxHeight: 'min(88vh, 720px)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #D7102E 0%, #A80C24 100%)',
                color: '#FFF7F2',
                padding: '18px 22px',
                borderTopLeftRadius: 22,
                borderTopRightRadius: 22,
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 12,
                flexShrink: 0,
              }}
            >
              <div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'var(--gold)',
                    color: 'var(--ink)',
                    fontSize: 11,
                    fontWeight: 900,
                    letterSpacing: '0.08em',
                    padding: '3px 10px',
                    borderRadius: 999,
                    textTransform: 'uppercase',
                    marginBottom: 6,
                  }}
                >
                  <Sparkles size={12} />
                  CHRISTMAS TOWN 2026
                </span>
                <h3 style={{ margin: 0, fontFamily: 'var(--display)', fontSize: 24, color: '#FFF7F2' }}>
                  {isDone
                    ? 'Registration Confirmed! 🎉'
                    : activeFormTab === 'pass'
                    ? 'Free Family Pass'
                    : `${cContest} Registration`}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#F3E6D6' }}>
                  {isDone
                    ? 'Your scannable gate pass has been issued and emailed'
                    : 'Snow falls every evening · 23–27 Dec · Sati Radhika Shanti Udyan'}
                </p>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                style={{
                  background: 'rgba(255, 255, 255, 0.18)',
                  border: 'none',
                  color: '#FFF7F2',
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'background 0.15s ease',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div
              ref={modalBodyRef}
              style={{
                flex: '1 1 auto',
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch',
                padding: '20px 24px 28px',
              }}
            >
              {/* Tab Switcher (if not done) */}
              {!isDone && (
                <div className="tabs" role="tablist" style={{ marginBottom: 20 }}>
                  <button
                    type="button"
                    role="tab"
                    id="mtab-pass"
                    aria-selected={activeFormTab === 'pass'}
                    onClick={() => {
                      setActiveFormTab('pass')
                      setPErr('')
                    }}
                  >
                    Family Pass (Free)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="mtab-contest"
                    aria-selected={activeFormTab === 'contest'}
                    onClick={() => {
                      setActiveFormTab('contest')
                      setCErr('')
                    }}
                  >
                    Contest Entry
                  </button>
                </div>
              )}

              {/* Form 1: Family Pass Form */}
              {!isDone && activeFormTab === 'pass' && (
                <div id="modal-pane-pass">
                  <form onSubmit={handlePassSubmit} noValidate>
                    <label htmlFor="mp-name">
                      Your name
                      <input
                        id="mp-name"
                        name="name"
                        autoComplete="name"
                        placeholder="Enter your full name"
                        value={pName}
                        onChange={(e) => setPName(e.target.value)}
                        required
                      />
                    </label>
                    <label htmlFor="mp-email">
                      Email address <span style={{ color: 'var(--maroon)' }}>*</span>
                      <input
                        id="mp-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="Enter your email address"
                        value={pEmail}
                        onChange={(e) => setPEmail(e.target.value)}
                        required
                      />
                    </label>
                    <div className="row">
                      <label htmlFor="mp-phone">
                        WhatsApp number
                        <input
                          id="mp-phone"
                          name="phone"
                          inputMode="tel"
                          autoComplete="tel"
                          placeholder="Enter 10-digit WhatsApp number"
                          value={pPhone}
                          onChange={(e) => setPPhone(e.target.value)}
                          required
                        />
                      </label>
                      <label htmlFor="mp-area">
                        Area <small>(optional)</small>
                        <input
                          id="mp-area"
                          name="area"
                          placeholder="Enter your area or locality"
                          value={pArea}
                          onChange={(e) => setPArea(e.target.value)}
                        />
                      </label>
                    </div>
                    <div className="row">
                      <label htmlFor="mp-adults">
                        Adults
                        <select
                          id="mp-adults"
                          name="adults"
                          value={pAdults}
                          onChange={(e) => setPAdults(e.target.value)}
                        >
                          <option>1</option>
                          <option>2</option>
                          <option>3</option>
                          <option>4</option>
                          <option>5</option>
                          <option>6</option>
                        </select>
                      </label>
                      <label htmlFor="mp-kids">
                        Kids
                        <select
                          id="mp-kids"
                          name="kids"
                          value={pKids}
                          onChange={(e) => setPKids(e.target.value)}
                        >
                          <option>0</option>
                          <option>1</option>
                          <option>2</option>
                          <option>3</option>
                          <option>4</option>
                          <option>5</option>
                        </select>
                      </label>
                    </div>
                    <label htmlFor="mp-day">
                      Which day are you coming?
                      <select
                        id="mp-day"
                        name="day"
                        value={pDay}
                        onChange={(e) => setPDay(e.target.value)}
                      >
                        <option>Not sure yet</option>
                        <option>Wed 23 · Lights On</option>
                        <option>Thu 24 · Christmas Eve</option>
                        <option>Fri 25 · Christmas Day</option>
                        <option>Sat 26 · Family Saturday</option>
                        <option>Sun 27 · Grand Finale</option>
                      </select>
                    </label>
                    <label className="check" htmlFor="mp-optin">
                      <input
                        type="checkbox"
                        id="mp-optin"
                        name="optin"
                        checked={pOptin}
                        onChange={(e) => setPOptin(e.target.checked)}
                      />
                      Send me Christmas Town updates and offers from our partners on WhatsApp.
                    </label>
                    {pErr && (
                      <p className="err" role="alert">
                        {pErr}
                      </p>
                    )}
                    <button className="btn btn-maroon" type="submit" disabled={isSubmittingPass} style={{ width: '100%', marginTop: 8 }}>
                      {isSubmittingPass ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Generating your pass...</span>
                        </>
                      ) : (
                        'Get my free pass'
                      )}
                    </button>
                  </form>
                </div>
              )}

              {/* Form 2: Contest Entry Form */}
              {!isDone && activeFormTab === 'contest' && (
                <div id="modal-pane-contest">
                  <form onSubmit={handleContestSubmit} noValidate>
                    <label htmlFor="mc-contest">
                      Contest
                      <select
                        id="mc-contest"
                        name="contest"
                        value={cContest}
                        onChange={(e) => setCContest(e.target.value)}
                      >
                        <option>Art Contest</option>
                        <option>Kids’ Open Mic</option>
                        <option>Adults’ Open Mic</option>
                        <option>Little Santas</option>
                        <option>Crawl Race</option>
                        <option>Toddler Race</option>
                        <option>Choir Fest</option>
                      </select>
                    </label>
                    <div className="row">
                      <label htmlFor="mc-who">
                        <span>{whoLabel}</span>
                        <input
                          id="mc-who"
                          name="who"
                          placeholder={whoPlaceholder}
                          value={cWho}
                          onChange={(e) => setCWho(e.target.value)}
                          required
                        />
                      </label>
                      {showAgeField && (
                        <label htmlFor="mc-age">
                          Age
                          <input
                            id="mc-age"
                            name="age"
                            inputMode="numeric"
                            placeholder="Enter age in years"
                            value={cAge}
                            onChange={(e) => setCAge(e.target.value)}
                          />
                        </label>
                      )}
                    </div>
                    <div className="row">
                      <label htmlFor="mc-name">
                        Your name
                        <input
                          id="mc-name"
                          name="name"
                          autoComplete="name"
                          placeholder="Enter parent or contact person's name"
                          value={cName}
                          onChange={(e) => setCName(e.target.value)}
                          required
                        />
                      </label>
                      <label htmlFor="mc-phone">
                        WhatsApp number
                        <input
                          id="mc-phone"
                          name="phone"
                          inputMode="tel"
                          autoComplete="tel"
                          placeholder="Enter 10-digit WhatsApp number"
                          value={cPhone}
                          onChange={(e) => setCPhone(e.target.value)}
                          required
                        />
                      </label>
                    </div>
                    <label htmlFor="mc-email">
                      Email address <span style={{ color: 'var(--maroon)' }}>*</span>
                      <input
                        id="mc-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="Enter your email address"
                        value={cEmail}
                        onChange={(e) => setCEmail(e.target.value)}
                        required
                      />
                    </label>
                    <p className="err" style={{ color: 'var(--muted)', fontSize: 13, background: 'rgba(215, 16, 46, 0.06)', padding: '8px 12px', borderRadius: 8 }}>
                      {feeText}
                    </p>
                    <label className="check" htmlFor="mc-optin">
                      <input
                        type="checkbox"
                        id="mc-optin"
                        name="optin"
                        checked={cOptin}
                        onChange={(e) => setCOptin(e.target.checked)}
                      />
                      Send me Christmas Town updates and offers from our partners on WhatsApp.
                    </label>
                    {cErr && (
                      <p className="err" role="alert">
                        {cErr}
                      </p>
                    )}
                    <button className="btn btn-maroon" type="submit" disabled={isSubmittingContest} style={{ width: '100%', marginTop: 8 }}>
                      {isSubmittingContest ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Processing registration...</span>
                        </>
                      ) : contestFee > 0 ? (
                        `Pay ₹${contestFee} & Register`
                      ) : (
                        'Register for free'
                      )}
                    </button>
                  </form>
                </div>
              )}

              {/* View: Ticket Done (Option B Inline in Modal) */}
              {isDone && ticketData && (
                <div className="pass" style={{ margin: 0 }}>
                  <div className="ticket">
                    <div>
                      <p className="eyebrow" style={{ color: 'var(--gold)' }}>
                        {ticketData.kind}
                      </p>
                      <p className="code">
                        {ticketData.id}
                      </p>
                      <p className="small">
                        {ticketData.line1}
                      </p>
                      <p className="small">
                        {ticketData.line2}
                      </p>
                    </div>
                    <div className="qr" aria-label="QR code for your pass">
                      {ticketData.qrUrl ? (
                        <img src={ticketData.qrUrl} alt="Pass QR Code" width={116} height={116} />
                      ) : (
                        <span>{ticketData.id}</span>
                      )}
                    </div>
                  </div>

                  {/* Confirmation Banner */}
                  <div
                    style={{
                      background: 'rgba(31, 143, 85, 0.12)',
                      border: '1.5px solid rgba(31, 143, 85, 0.35)',
                      borderRadius: 16,
                      padding: '14px 18px',
                      textAlign: 'center',
                      marginTop: 18,
                      marginBottom: 16,
                    }}
                  >
                    <p style={{ color: '#1F8F55', fontWeight: 900, fontSize: 16, margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                      <CheckCircle2 size={18} />
                      Pass Confirmed &amp; Emailed!
                    </p>
                    <p style={{ fontSize: 13, color: 'var(--ink)', marginTop: 4, margin: 0 }}>
                      A digital pass with your gate QR code has been emailed to{' '}
                      <strong>{ticketData.email || 'your email'}</strong>. Show it at the riverfront entrance!
                    </p>
                  </div>

                  <div className="actions" style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>
                    <a
                      className="btn btn-gold"
                      href={`/pass/${encodeURIComponent(ticketData.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      🎟️ View &amp; Download Digital Pass
                    </a>
                    <a
                      className="btn btn-wa"
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `I just got my official pass for Christmas Town Guwahati (23–27 Dec)! 🎄\nPass ID: ${ticketData.id}\nGet your free family pass here: https://citymela.space/#bwc`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      Share on WhatsApp
                    </a>
                    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 6 }}>
                      <button
                        className="linkbtn"
                        type="button"
                        onClick={() => {
                          setIsDone(false)
                          setActiveFormTab('pass')
                          setPName('')
                          setPEmail('')
                          setPPhone('')
                          setPArea('')
                          setPErr('')
                          setCWho('')
                          setCAge('')
                          setCName('')
                          setCEmail('')
                          setCPhone('')
                          setCErr('')
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', color: 'var(--ink)', fontSize: 14 }}
                      >
                        Register another pass
                      </button>
                      <span style={{ color: 'var(--sand)' }}>&bull;</span>
                      <button
                        className="linkbtn"
                        type="button"
                        onClick={() => setModalOpen(false)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', color: 'var(--maroon)', fontWeight: 800, fontSize: 14 }}
                      >
                        Done &amp; Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Toast notification */}
      {toastVisible && (
        <div className="toast" id="toast">
          {toastMsg}
        </div>
      )}
    </div>
  )
}

