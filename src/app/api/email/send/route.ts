import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/admin-auth'
import { sendCustomEmail, sendCustomerPassEmail } from '@/lib/email'
import { ApplicationPayload } from '@/lib/supabase'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: Request) {
  const auth = await requireAdminUser()
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const mode = body?.mode === 'custom' ? 'custom' : body?.mode === 'resend_pass' ? 'resend_pass' : null
    const application = body?.application as ApplicationPayload | undefined
    const to = String(body?.to ?? application?.email ?? '').trim()

    if (!mode) {
      return NextResponse.json(
        { success: false, error: 'Invalid mode. Expected "resend_pass" or "custom".' },
        { status: 400 }
      )
    }

    if (!to || !EMAIL_RE.test(to)) {
      return NextResponse.json(
        { success: false, error: 'Please provide a valid recipient email address.' },
        { status: 400 }
      )
    }

    if (mode === 'resend_pass') {
      if (!application || typeof application !== 'object') {
        return NextResponse.json(
          { success: false, error: 'Missing application details to generate pass email.' },
          { status: 400 }
        )
      }

      const result = await sendCustomerPassEmail(application, to)
      if (!result.sent) {
        return NextResponse.json(
          {
            success: false,
            mode,
            to: result.to,
            error: result.error || 'Failed to send pass email.',
          },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        mode,
        to: result.to,
        sentCount: result.sentCount,
        totalCount: result.totalCount,
        subjects: result.subjects,
        warning: result.error,
      })
    }

    // Custom email mode
    const subject = String(body?.subject ?? '').trim()
    const message = String(body?.message ?? '').trim()
    const includePassLink = Boolean(body?.includePassLink)
    const festivalName = String(body?.festivalName ?? '').trim() || undefined

    if (!subject) {
      return NextResponse.json(
        { success: false, error: 'Email subject is required.' },
        { status: 400 }
      )
    }

    if (!message) {
      return NextResponse.json(
        { success: false, error: 'Email message is required.' },
        { status: 400 }
      )
    }

    const result = await sendCustomEmail({
      to,
      subject,
      message,
      recipientName: application?.contact_name || application?.brand_name || undefined,
      ticketId: application?.ticket_id || undefined,
      festivalName,
      includePassLink,
    })

    if (!result.sent) {
      return NextResponse.json(
        {
          success: false,
          mode,
          to: result.to,
          error: result.error || 'Failed to send custom email.',
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      mode,
      to: result.to,
      resendId: result.resendId,
    })
  } catch (err: unknown) {
    console.error('[API /api/email/send] Error:', err)
    const errorMessage =
      err instanceof Error ? err.message : 'Unexpected error while sending email.'
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
  }
}
