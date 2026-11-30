import { NextResponse } from 'next/server'
import { verifyRazorpaySignature, getRazorpayConfig } from '@/lib/razorpay'
import { saveLocalApplication } from '@/lib/storage'
import { createClient } from '@/lib/supabase'
import { sendApplicationEmails } from '@/lib/email'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      applicationData,
    } = body

    const { isConfigured } = getRazorpayConfig()

    // If Razorpay keys are configured, strictly verify signature first
    if (isConfigured) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json(
          { error: 'Missing payment signature verification parameters' },
          { status: 400 }
        )
      }

      const isValid = verifyRazorpaySignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      })

      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid payment signature' },
          { status: 400 }
        )
      }
    }

    if (!applicationData) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json(
          { error: 'Missing payment signature verification parameters' },
          { status: 400 }
        )
      }
      return NextResponse.json({
        success: true,
        verified: true,
        payment_id: razorpay_payment_id,
        order_id: razorpay_order_id,
        message: 'Payment signature verified successfully.',
      })
    }

    // Generate unique ticket ID (BWC or Christmas Town)
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase()
    const isBwc =
      Boolean(applicationData.source?.startsWith('bwc-')) ||
      Boolean(applicationData.category?.startsWith('BWC')) ||
      Boolean(applicationData.kitchen_type?.includes('Brahmaputra Winter Carnival'))
    const prefix = isBwc
      ? applicationData.source === 'bwc-stall'
        ? 'BWC-STALL'
        : 'BWC-ACT'
      : applicationData.source?.includes('family')
      ? 'CT-PASS'
      : 'CT-ACT'
    const ticketId = applicationData.ticket_id || `${prefix}-${randomSuffix}`

    const rawEmail = (applicationData.email || '').trim().toLowerCase()
    const rawPhone = (applicationData.whatsapp_number || applicationData.phone || '').toString()
    const phoneDigits = rawPhone.replace(/\D/g, '').slice(-10)

    const paymentInfo = razorpay_payment_id
      ? `Paid via Razorpay (ID: ${razorpay_payment_id})`
      : 'Paid'

    const payload = {
      brand_name: (applicationData.brand_name || 'Christmas Town Registration').trim(),
      contact_name: (applicationData.contact_name || '').trim(),
      email: rawEmail,
      ticket_id: ticketId,
      checked_in: false,
      whatsapp_number: phoneDigits,
      instagram_handle: (applicationData.instagram_handle || '').trim() || null,
      kitchen_type: applicationData.kitchen_type || 'Christmas Town Contest',
      category: applicationData.category || 'Christmas Town - Contest Entry',
      hero_dishes: applicationData.hero_dishes || 'Contest Participant',
      stall_tier: `${applicationData.stall_tier || 'Entry Pass'} · ${paymentInfo}`,
      daily_capacity: 'Confirmed',
      fssai_status: 'N/A',
      location_area: (applicationData.location_area || '').trim() || null,
      additional_notes: `Payment ID: ${razorpay_payment_id || 'simulated'}, Order ID: ${razorpay_order_id || 'simulated'}, Notes: ${applicationData.additional_notes || 'None'}`,
      source: applicationData.source || 'christmas-town-contest',
      status: 'pending' as const,
    }

    // 1. Save locally
    await saveLocalApplication(payload)

    // 2. Save to Supabase if configured
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (supabaseUrl && !supabaseUrl.includes('placeholder.supabase.co')) {
      try {
        const supabase = createClient()
        let { error } = await supabase.from('applications').insert([payload])

        if (
          error &&
          (error.message?.includes('email') ||
            error.message?.includes('ticket_id') ||
            error.message?.includes('checked_in'))
        ) {
          const { email: _, ticket_id: _t, checked_in: _c, ...basePayload } = payload
          await supabase.from('applications').insert([basePayload])
        }
      } catch (sbErr: any) {
        console.warn('Supabase Insert Warning:', sbErr?.message || sbErr)
      }
    }

    // 3. Send Resend emails (with QR Code to Customer & Admin Alert)
    let emailResult = { adminSent: false, customerSent: false }
    try {
      emailResult = await sendApplicationEmails(payload)
    } catch (emErr) {
      console.error('Error sending confirmation email via Resend:', emErr)
    }

    return NextResponse.json({
      success: true,
      ticket_id: ticketId,
      emailSent: emailResult.customerSent,
      payment_id: razorpay_payment_id,
      message: 'Payment verified and Christmas Town pass issued successfully.',
    })
  } catch (error: any) {
    console.error('Error in payment verification route:', error)
    return NextResponse.json(
      { error: error?.message || 'Payment verification failed' },
      { status: 500 }
    )
  }
}
