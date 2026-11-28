'use client'

import React, { useState, useEffect, use } from 'react'
import {
  CheckCircle2,
  Calendar,
  MapPin,
  Download,
  MessageCircle,
  Share2,
  Clock,
  Sparkles,
  AlertTriangle
} from 'lucide-react'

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
}

export default function DigitalPassPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = use(params)
  const ticketId = resolvedParams.id

  const [ticket, setTicket] = useState<TicketData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadTicket() {
      try {
        const res = await fetch(`/api/verify?id=${encodeURIComponent(ticketId)}`)
        const data = await res.json()
        if (res.ok && data.found && data.ticket) {
          setTicket(data.ticket)
        } else {
          setError(data.error || 'Ticket not found')
        }
      } catch {
        setError('Network error loading ticket')
      } finally {
        setLoading(false)
      }
    }
    loadTicket()
  }, [ticketId])

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data=${encodeURIComponent(
    typeof window !== 'undefined' ? `${window.location.origin}/verify?id=${ticketId}` : ticketId
  )}`

  const handleDownloadQR = async () => {
    try {
      const response = await fetch(qrImageUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `CityMela-Pass-${ticketId}.png`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch {
      window.open(qrImageUrl, '_blank')
    }
  }

  const handleShare = () => {
    const eventName = ticket?.ticket_id?.startsWith('BWC-')
      ? 'Brahmaputra Winter Carnival'
      : ticket?.ticket_id?.startsWith('CT-')
      ? 'Christmas Town Guwahati'
      : 'Little Guwahati Festival'
    if (navigator.share) {
      navigator.share({
        title: `${eventName} Pass — ${ticket?.contact_name}`,
        text: `Here is my official entry pass for ${eventName} (City Mela 2026). Pass ID: ${ticketId}`,
        url: window.location.href,
      })
    } else {
      navigator.clipboard.writeText(window.location.href)
      alert('Ticket link copied to clipboard!')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#141210] text-[#F7ECEF] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-[#FFD400] border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-sm font-semibold text-[#a39b8f]">Loading your digital pass…</p>
      </div>
    )
  }

  if (error || !ticket) {
    return (
      <div className="min-h-screen bg-[#141210] text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black">Pass Not Found</h1>
        <p className="text-sm text-[#a39b8f] mt-1 max-w-sm">
          We couldn&apos;t locate pass ID: <span className="font-mono text-[#FFD400]">{ticketId}</span>. Please verify your link or check your confirmation email.
        </p>
        <a
          href="/"
          className="mt-6 px-6 py-2.5 rounded-full bg-[#FFD400] text-black font-bold text-sm"
        >
          Back to Homepage
        </a>
      </div>
    )
  }

  const isBwc =
    Boolean(ticket?.ticket_id?.startsWith('BWC-')) ||
    Boolean(ticket?.category?.startsWith('BWC')) ||
    Boolean(ticket?.category?.toLowerCase().includes('winter carnival'))

  const isChristmasTown =
    !isBwc &&
    (Boolean(ticket?.ticket_id?.startsWith('CT-')) ||
      Boolean(ticket?.category?.toLowerCase().includes('christmas')) ||
      Boolean(ticket?.stall_tier?.toLowerCase().includes('christmas')))

  return (
    <div className="min-h-screen bg-[#141210] text-[#1A0F0C] p-4 sm:p-6 flex flex-col items-center justify-center">
      {/* Celebratory Booking Confirmation Banner */}
      <div className="w-full max-w-sm mb-4 bg-[#1F9D55]/15 border-2 border-[#1F9D55]/50 rounded-3xl p-4 text-center text-white space-y-1 shadow-xl animate-fadeIn">
        <div className="inline-flex items-center gap-2 text-base font-black text-[#22c55e]">
          <CheckCircle2 className="w-5 h-5 text-[#22c55e]" />
          <span>
            {isBwc
              ? 'Carnival Pass Confirmed!'
              : isChristmasTown
              ? 'Christmas Pass Confirmed! 🎄'
              : 'Booking Confirmed! 🎉'}
          </span>
        </div>
        <p className="text-xs text-[#d6d3d1] leading-relaxed">
          Your registration is confirmed! A copy of this pass with your gate QR code has been emailed to you.
        </p>
      </div>

      {/* Wallet Pass Container */}
      <div className="w-full max-w-sm bg-[#FFFBF4] rounded-3xl overflow-hidden shadow-2xl border border-[#2a2622] relative animate-fadeIn">
        {/* Pass Header */}
        <div
          className={`text-white p-6 text-center relative ${
            isBwc
              ? 'bg-gradient-to-r from-[#A8741A] to-[#7E560F]'
              : isChristmasTown
              ? 'bg-gradient-to-r from-[#D7102E] to-[#A80C24]'
              : 'bg-gradient-to-r from-[#B3122A] to-[#870D1F]'
          }`}
        >
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black tracking-widest uppercase mb-2 ${
              isBwc
                ? 'bg-[#FAF6EE] text-[#1C1712]'
                : isChristmasTown
                ? 'bg-[#FFE45C] text-[#2A0F12]'
                : 'bg-[#FFD400] text-[#111]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>
              {isBwc
                ? 'Brahmaputra Winter Carnival Pass'
                : isChristmasTown
                ? '❄️ Christmas Town Official Pass'
                : 'Booking Confirmed • Official Pass'}
            </span>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight">
            {isBwc
              ? 'Brahmaputra Winter Carnival'
              : isChristmasTown
              ? 'Christmas Town Guwahati'
              : 'Little Guwahati Festival'}
          </h1>
          <p className="text-xs text-white/80 mt-0.5">
            {isBwc
              ? 'City Mela • Seven Days by the Brahmaputra'
              : isChristmasTown
              ? 'City Mela 2026 • Snow Comes to Guwahati'
              : 'City Mela 2026 • Children’s Day Celebration'}
          </p>
        </div>

        {/* Perforated Divider */}
        <div className="relative h-6 bg-[#FFFBF4] flex items-center justify-between px-4">
          <div className="w-6 h-6 rounded-full bg-[#141210] -ml-7 border-r border-[#2a2622]"></div>
          <div className="flex-1 border-b-2 border-dashed border-[#EADDD3] mx-2"></div>
          <div className="w-6 h-6 rounded-full bg-[#141210] -mr-7 border-l border-[#2a2622]"></div>
        </div>

        {/* QR Code Section */}
        <div className="p-6 text-center space-y-4">
          <div
            className={`p-3 bg-white rounded-2xl shadow-md inline-block border-2 ${
              isBwc
                ? 'border-[#A8741A]'
                : isChristmasTown
                ? 'border-[#D7102E]'
                : 'border-[#1A0F0C]'
            }`}
          >
            <img
              src={qrImageUrl}
              alt="Event Pass QR Code"
              width={200}
              height={200}
              className="rounded-xl mx-auto block"
            />
          </div>

          <div>
            <div className="font-mono text-xl font-black tracking-widest text-[#1A0F0C]">
              {ticket.ticket_id || ticket.id}
            </div>
            <div
              className={`text-xs font-semibold mt-0.5 ${
                isBwc
                  ? 'text-[#A8741A]'
                  : isChristmasTown
                  ? 'text-[#D7102E]'
                  : 'text-[#7A1F2B]'
              }`}
            >
              {isBwc
                ? 'Show this QR code at the Lucky Draw desk'
                : 'Show this QR code at the entrance gate'}
            </div>
          </div>

          {/* Attendee Info Card */}
          <div className="bg-white border border-[#EADDD3] rounded-2xl p-4 text-left space-y-2 text-xs">
            <div className="flex justify-between items-center border-b border-[#F1E9E3] pb-2">
              <span className="text-[#6B5560] font-semibold">Pass Holder</span>
              <span className="font-bold text-sm text-[#1A0F0C]">{ticket.contact_name}</span>
            </div>
            <div className="flex justify-between items-center border-b border-[#F1E9E3] pb-2">
              <span className="text-[#6B5560] font-semibold">Pass Type</span>
              <span
                className={`font-bold ${
                  isBwc
                    ? 'text-[#A8741A]'
                    : isChristmasTown
                    ? 'text-[#D7102E]'
                    : 'text-[#B3122A]'
                }`}
              >
                {ticket.stall_tier || ticket.category}
              </span>
            </div>
            <div className="flex justify-between items-start border-b border-[#F1E9E3] pb-2">
              <span className="text-[#6B5560] font-semibold">Includes</span>
              <span className="font-semibold text-right max-w-[180px] text-[#2A1320]">{ticket.hero_dishes}</span>
            </div>
            {ticket.location_area && (
              <div className="flex justify-between items-center">
                <span className="text-[#6B5560] font-semibold">Area / City</span>
                <span className="font-semibold text-[#2A1320]">{ticket.location_area}</span>
              </div>
            )}
          </div>

          {/* Event Details Box */}
          <div
            className={`border rounded-xl p-3 text-xs space-y-1.5 text-left text-[#1A0F0C] ${
              isBwc
                ? 'bg-[#FAF6EE] border-[#E5D3B3]'
                : isChristmasTown
                ? 'bg-[#FFF7F2] border-[#F6D9DE]'
                : 'bg-[#FFF3D6] border-[#FFD400]'
            }`}
          >
            <div
              className={`flex items-center gap-2 font-bold ${
                isBwc
                  ? 'text-[#7E560F]'
                  : isChristmasTown
                  ? 'text-[#A80C24]'
                  : 'text-[#8C5E00]'
              }`}
            >
              <Calendar className="w-4 h-4 flex-shrink-0" />
              <span>
                {isBwc
                  ? '28 Dec 2026 – 3 Jan 2027'
                  : isChristmasTown
                  ? '23–27 December 2026 (4 PM – 10 PM)'
                  : '14–15 November 2026 (11 AM – 9 PM)'}
              </span>
            </div>
            <div
              className={`flex items-center gap-2 font-bold ${
                isBwc
                  ? 'text-[#7E560F]'
                  : isChristmasTown
                  ? 'text-[#A80C24]'
                  : 'text-[#8C5E00]'
              }`}
            >
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span>
                {isBwc
                  ? 'Sati Radhika Shanti Udyan, Uzan Bazar Riverfront'
                  : isChristmasTown
                  ? 'Sati Radhika Shanti Udyan, Uzan Bazar riverfront'
                  : 'Brahmaputra Riverfront, Guwahati'}
              </span>
            </div>
            {isChristmasTown && (
              <div className="text-[11px] font-bold text-[#D7102E] pt-1 border-t border-[#F6D9DE]">
                ❄️ Snowfall every evening at 6:00 PM &amp; 8:00 PM!
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={handleDownloadQR}
              className="w-full py-3 px-3 bg-[#1A0F0C] hover:bg-[#332e29] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow"
            >
              <Download className="w-4 h-4" />
              <span>Save to Phone</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="w-full py-3 px-3 bg-[#FFD400] hover:bg-[#e6bf00] text-[#111] rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer shadow"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Pass</span>
            </button>
          </div>

          {/* WhatsApp Help */}
          <div className="pt-1">
            <a
              href={`https://wa.me/919181051445?text=${encodeURIComponent(
                `Hi Pet Puja Team, I have a question regarding my pass ${ticket.ticket_id || ticket.id}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#1F9D55] font-bold hover:underline"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Have questions? WhatsApp Helpdesk</span>
            </a>
          </div>
        </div>
      </div>

      {/* Return to homepage */}
      <div className="mt-6 text-center">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1d1a17] hover:bg-[#2a2622] text-[#FFD400] text-xs font-bold transition border border-[#332e29]"
        >
          &larr; Back to Festival Homepage
        </a>
      </div>
    </div>
  )
}

