import { NextResponse } from 'next/server'
import { getRazorpayInstance, getRazorpayConfig } from '@/lib/razorpay'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const amountInRupees = Number(body.amount) || 0
    const currency = body.currency || 'INR'
    const receipt = body.receipt || `rcpt_${Date.now()}`
    const notes = body.notes || {}

    if (amountInRupees <= 0) {
      return NextResponse.json(
        { error: 'Invalid amount for payment order' },
        { status: 400 }
      )
    }

    const { keyId, isConfigured } = getRazorpayConfig()
    const amountInPaise = Math.round(amountInRupees * 100)

    // If Razorpay keys are configured, create real Razorpay Order
    if (isConfigured) {
      const razorpay = getRazorpayInstance()
      if (!razorpay) {
        throw new Error('Failed to initialize Razorpay')
      }

      const order = await razorpay.orders.create({
        amount: amountInPaise,
        currency,
        receipt,
        notes,
      })

      return NextResponse.json({
        success: true,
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
      orderId: mockOrderId,
      amount: amountInPaise,
      currency,
      keyId: keyId || 'rzp_test_placeholder',
      isMock: true,
      message: 'Razorpay keys not configured yet in .env.local; running in simulated payment mode.',
    })
  } catch (error: any) {
    console.error('Error creating Razorpay order:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to create payment order' },
      { status: 500 }
    )
  }
}
