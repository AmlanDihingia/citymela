import { NextResponse } from 'next/server'
import { getRazorpayInstance, getRazorpayConfig } from '@/lib/razorpay'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const amountInRupees = Number(body.amount) || 0
    const currency = body.currency || 'INR'
    const receipt = body.receipt || `rcpt_${Date.now()}`
    const notes = body.notes || {}

    const amountInPaise = Math.round(amountInRupees * 100)
    if (amountInRupees <= 0 || amountInPaise < 100) {
      return NextResponse.json(
        { error: 'Invalid amount: minimum order amount is ₹1 (100 paise)' },
        { status: 400 }
      )
    }

    const { keyId, isConfigured } = getRazorpayConfig()

    // If Razorpay keys are configured, create real Razorpay Order
    if (isConfigured) {
      const razorpay = getRazorpayInstance()
      if (!razorpay) {
        return NextResponse.json(
          { error: 'Razorpay authentication credentials missing' },
          { status: 401 }
        )
      }

      const order = await razorpay.orders.create({
        amount: amountInPaise,
        currency,
        receipt,
        notes,
      })

      return NextResponse.json({
        success: true,
        order_id: order.id,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId,
        isMock: false,
      })
    }

    // Fallback: Test simulation mode if keys haven't been provided yet
    const mockOrderId = `order_sim_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    return NextResponse.json({
      success: true,
      order_id: mockOrderId,
      orderId: mockOrderId,
      amount: amountInPaise,
      currency,
      keyId: keyId || 'rzp_test_placeholder',
      isMock: true,
      message: 'Razorpay keys not configured yet in .env.local; running in simulated payment mode.',
    })
  } catch (error: unknown) {
    console.error('Error creating Razorpay order:', error)
    const errObj = error as { statusCode?: number; error?: { description?: string }; message?: string }
    const statusCode = errObj?.statusCode === 401 ? 401 : 500
    const message =
      statusCode === 401
        ? 'Razorpay authentication failed. Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.'
        : errObj?.error?.description || errObj?.message || 'Failed to create payment order'
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}
