import Razorpay from 'razorpay'
import crypto from 'crypto'

export function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || ''
  const keySecret = process.env.RAZORPAY_KEY_SECRET || ''
  const isConfigured = Boolean(keyId && keySecret && !keyId.includes('placeholder'))
  return { keyId, keySecret, isConfigured }
}

export function getRazorpayInstance(): Razorpay | null {
  const { keyId, keySecret, isConfigured } = getRazorpayConfig()
  if (!isConfigured) return null
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  })
}

export function verifyRazorpaySignature({
  orderId,
  paymentId,
  signature,
}: {
  orderId: string
  paymentId: string
  signature: string
}): boolean {
  const { keySecret, isConfigured } = getRazorpayConfig()
  if (!isConfigured) {
    // Simulated test mode when keys are not yet provided
    return Boolean(orderId && paymentId)
  }

  try {
    const generatedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex')

    const expectedBuf = Buffer.from(generatedSignature, 'utf8')
    const actualBuf = Buffer.from(signature, 'utf8')
    if (expectedBuf.length !== actualBuf.length) {
      return false
    }
    return crypto.timingSafeEqual(expectedBuf, actualBuf)
  } catch (err) {
    console.error('Error verifying Razorpay signature:', err)
    return false
  }
}
