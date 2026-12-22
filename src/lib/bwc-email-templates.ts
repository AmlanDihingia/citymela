import { ApplicationPayload } from './supabase'

export type BwcEmailKind =
  | 'pass'
  | 'zumba'
  | 'panja'
  | 'photography'
  | 'creator'
  | 'mic'
  | 'dance'
  | 'art'
  | 'band'
  | 'other'

export interface BwcEmailVars {
  name: string
  registrationId: string
  category: string
  format: string
  entryFee: string
  paymentRef: string
  numEntries: string
  passUrl: string
  waHelpLink: string
  helplineDisplay: string
  phone: string
  area: string
  details: string
  isPaid: boolean
}

export interface RenderedBwcEmail {
  kind: BwcEmailKind
  subject: string
  html: string
  text: string
}

const SHARED_FOOTER_LINES = [
  'Brahmaputra Winter Carnival · 28 December 2026 – 3 January 2027 · daily 12 noon – 9 PM',
  'Sati Radhika Shanti Udyan, Gate No. 5, Uzan Bazar Riverfront, Guwahati',
  'Questions? WhatsApp us on +91 91810 51445 or read the FAQs at www.citymela.space',
  'Park entry ticket applies as per park rules. A family celebration: no alcohol, no smoking, no pets.',
  'Team City Mela · a unit of YWE Studios (OPC) Pvt Ltd · @citymelacelebrations',
]

const SHARED_FOOTER_HTML = `
  <tr>
    <td style="padding: 18px 24px; background-color: #F3EBDC; border-top: 2px solid #1C1712; text-align: center;">
      <p style="margin: 0 0 6px; font-size: 12px; font-weight: 700; color: #1C1712; line-height: 1.5;">
        Brahmaputra Winter Carnival &middot; 28 December 2026 &ndash; 3 January 2027 &middot; daily 12 noon &ndash; 9 PM
      </p>
      <p style="margin: 0 0 6px; font-size: 12px; color: #5A5045; line-height: 1.5;">
        Sati Radhika Shanti Udyan, Gate No. 5, Uzan Bazar Riverfront, Guwahati
      </p>
      <p style="margin: 0 0 6px; font-size: 12px; color: #5A5045; line-height: 1.5;">
        Questions? WhatsApp us on <a href="https://wa.me/919181051445" style="color: #A8741A; font-weight: 700; text-decoration: none;">+91 91810 51445</a> or read the FAQs at <a href="https://www.citymela.space" style="color: #A8741A; font-weight: 700; text-decoration: none;">www.citymela.space</a>
      </p>
      <p style="margin: 0 0 6px; font-size: 11.5px; color: #5A5045; line-height: 1.5;">
        Park entry ticket applies as per park rules. A family celebration: no alcohol, no smoking, no pets.
      </p>
      <p style="margin: 0; font-size: 11.5px; font-weight: 700; color: #1C1712; line-height: 1.5;">
        Team City Mela &middot; a unit of YWE Studios (OPC) Pvt Ltd &middot; <a href="https://www.instagram.com/citymelacelebrations" style="color: #A8741A; text-decoration: none;">@citymelacelebrations</a>
      </p>
    </td>
  </tr>
`

function esc(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function normalizeCategory(raw: string): string {
  const s = (raw || '').trim()
  if (!s) return 'General'
  const low = s.toLowerCase()
  if (low.includes('kids') || low.includes('under 10')) return 'Kids (under 10)'
  if (low.includes('junior') || low.includes('10 to 17') || low.includes('10–17')) return 'Junior (10 to 17)'
  if (low.includes('senior') || low.includes('18')) return 'Senior (18 and above)'
  return s
}

function normalizeFormat(raw: string): string {
  const low = (raw || '').trim().toLowerCase()
  if (low.includes('group')) return 'Group'
  if (low.includes('duet')) return 'Duet'
  if (low.includes('solo')) return 'Solo'
  return raw.trim() || 'Solo'
}

function formatFee(raw: string | null | undefined, fallback: string): string {
  if (!raw) return fallback
  const m = raw.match(/₹\s?([\d,]+)/)
  if (m) return `₹${m[1]}`
  if (/free/i.test(raw)) return 'Free'
  return fallback
}

export function detectPrimaryBwcKind(data: ApplicationPayload): BwcEmailKind {
  const src = (data.source || '').toLowerCase()
  const cat = (data.category || '').toLowerCase()
  const type = (data.kitchen_type || '').toLowerCase()

  if (src === 'bwc-pass' || cat.includes('family pass') || type.includes('family pass')) return 'pass'
  if (src === 'bwc-zumba' || cat.includes('zumba')) return 'zumba'
  if (src === 'bwc-panja' || cat.includes('panja')) return 'panja'
  if (src === 'bwc-photography' || cat.includes('photography')) return 'photography'
  if (src === 'bwc-creator' || cat.includes('creator')) return 'creator'
  if (src === 'bwc-mic' || cat.includes('open mic')) return 'mic'
  if (src === 'bwc-dance' || cat.includes('dance')) return 'dance'
  if (src === 'bwc-art' || cat.includes('art competition') || cat === 'bwc - art') return 'art'
  if (src === 'bwc-band' || cat.includes('battle of the bands')) return 'band'
  return 'other'
}

function hasPaymentRecorded(data: ApplicationPayload): boolean {
  const combined = `${data.additional_notes || ''} ${data.stall_tier || ''}`
  return /pay_[a-zA-Z0-9]+|paid via razorpay|payment id:\s*(?!none|n\/a)[^\s,]+/i.test(combined)
}

function extractPaymentRef(data: ApplicationPayload): string {
  const combined = `${data.additional_notes || ''} ${data.stall_tier || ''}`
  const payIdMatch =
    combined.match(/Payment ID:\s*([A-Za-z0-9_-]+)/i) ||
    combined.match(/ID:\s*(pay_[A-Za-z0-9_-]+)/i) ||
    combined.match(/(pay_[A-Za-z0-9_-]+)/i)
  if (payIdMatch && payIdMatch[1]) return payIdMatch[1]
  return 'Confirmed'
}

function getActivitySegment(details: string, kind: BwcEmailKind): string {
  const parts = details.split(/\s*\|\s*/)
  const kwMap: Partial<Record<BwcEmailKind, RegExp>> = {
    dance: /dance/i,
    mic: /open mic/i,
    art: /art competition|\bart\b/i,
    zumba: /zumba/i,
    panja: /panja/i,
    photography: /photography/i,
    creator: /creator/i,
    band: /battle of the bands|\bband\b/i,
  }
  const kw = kwMap[kind]
  if (!kw) return details
  const matched = parts.filter((p) => kw.test(p))
  return matched.length > 0 ? matched.join(' | ') : details
}

export function extractBwcEmailVars(
  data: ApplicationPayload,
  ticketId: string,
  passUrl: string,
  kind: BwcEmailKind
): BwcEmailVars {
  const details = data.hero_dishes || ''
  const segment = getActivitySegment(details, kind)
  const isPaid = hasPaymentRecorded(data)
  const paymentRef = extractPaymentRef(data)

  const catMatch =
    segment.match(/(?:Age category|Category):\s*([^|;]+)/i) ||
    (kind === 'dance' || kind === 'art' || kind === 'mic'
      ? segment.match(/\b(kids|junior|senior)\b/i)
      : null)
  const category = normalizeCategory(catMatch ? catMatch[1] : '')

  const fmtMatch =
    segment.match(/Format:\s*([^|;]+)/i) ||
    (kind === 'dance' ? segment.match(/\b(solo|duet|group)\b/i) : null)
  const format = normalizeFormat(fmtMatch ? fmtMatch[1] : 'Solo')

  // Entry fee — try activity-specific segment fee first, then general registration fee
  const generalFeeMatch =
    segment.match(/(?:Registration fee|Stall fee|Fee|Total entry fees):\s*(₹\s?[\d,]+|Free)/i) ||
    segment.match(/(₹\s?[\d,]+)/) ||
    details.match(/(?:Total entry fees|Registration fee|Stall fee|Fee):\s*(₹\s?[\d,]+|Free)/i) ||
    (data.stall_tier || '').match(/(₹\s?[\d,]+)/)

  let defaultFee = 'Free'
  if (kind === 'band') defaultFee = '₹1,500'
  else if (kind === 'dance' || kind === 'mic' || kind === 'art') {
    const lowCat = category.toLowerCase()
    if (kind === 'dance') {
      const f = format.toLowerCase()
      if (f === 'group') defaultFee = lowCat.includes('junior') ? '₹199' : lowCat.includes('senior') ? '₹249' : '₹149'
      else if (f === 'duet') defaultFee = lowCat.includes('junior') ? '₹179' : lowCat.includes('senior') ? '₹229' : '₹129'
      else defaultFee = lowCat.includes('junior') ? '₹149' : lowCat.includes('senior') ? '₹199' : '₹99'
    } else {
      defaultFee = lowCat.includes('junior') ? '₹149' : lowCat.includes('senior') ? '₹199' : '₹99'
    }
  }
  const entryFee = formatFee(generalFeeMatch ? generalFeeMatch[1] : null, defaultFee)

  // Number of entries (especially for Zumba with Narzi)
  let numEntries = '1'
  if (kind === 'zumba') {
    const zm = details.match(/Zumba[^|(]*\((\d+)\)/i)
    const sm = details.match(/Spots(?:\s*booked)?:\s*(\d+)/i)
    if (zm && zm[1]) numEntries = zm[1]
    else if (sm && sm[1]) numEntries = sm[1]
  } else {
    const fm = details.match(/Family members:\s*(\d+)/i)
    if (fm && fm[1]) numEntries = fm[1]
  }

  const helplineNumber = data.source === 'bwc-brand' ? '919051116151' : '919181051445'
  const helplineDisplay = data.source === 'bwc-brand' ? '+91 90511 16151' : '+91 91810 51445'
  const waHelpLink = `https://wa.me/${helplineNumber}?text=${encodeURIComponent(
    `Hi City Mela Team, I have a question about my Brahmaputra Winter Carnival registration (${ticketId}) for ${data.contact_name}.`
  )}`

  return {
    name: (data.contact_name || 'Guest').trim(),
    registrationId: ticketId,
    category,
    format,
    entryFee,
    paymentRef,
    numEntries,
    passUrl,
    waHelpLink,
    helplineDisplay,
    phone: data.whatsapp_number || '',
    area: data.location_area || 'Guwahati',
    details,
    isPaid,
  }
}

export function detectBundledBwcAddons(data: ApplicationPayload): BwcEmailKind[] {
  const details = `${data.hero_dishes || ''}`.toLowerCase()
  const addons: BwcEmailKind[] = []
  const isPaid = hasPaymentRecorded(data)

  if (details.includes('zumba')) addons.push('zumba')
  if (details.includes('panja')) addons.push('panja')
  if (details.includes('photography')) addons.push('photography')
  if (details.includes('creator challenge') || /\bcreator\b/.test(details)) addons.push('creator')

  // PDF rule: Paid entries (Open Mic, Dance Off, Art) only send confirmation after entry fee is received
  if (isPaid) {
    if (details.includes('open mic')) addons.push('mic')
    if (details.includes('dance')) addons.push('dance')
    if (details.includes('art competition') || /\bart\b/.test(details)) addons.push('art')
  }

  return addons
}

function wrapBwcHtml(opts: {
  title: string
  badge: string
  heading: string
  vars: BwcEmailVars
  metaLine: string
  qrCaption: string
  bodyHtml: string
  signoffHtml: string
}): string {
  const { title, badge, heading, vars, metaLine, qrCaption, bodyHtml, signoffHtml } = opts

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>${esc(title)}</title>
  <style>
    @media only screen and (max-width: 600px) {
      .outer-pad { padding: 12px 6px !important; }
      .content-pad { padding: 20px 16px !important; }
      .header-pad { padding: 20px 16px !important; }
      .hero-h { font-size: 22px !important; }
      .btn-full { display: block !important; width: 100% !important; box-sizing: border-box !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF6EE; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1C1712;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" class="outer-pad" style="background-color: #FAF6EE; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; background-color: #FFFFFF; border: 2.5px solid #1C1712; border-radius: 18px; overflow: hidden;">
          <!-- Gold top bar -->
          <tr>
            <td style="height: 6px; background-color: #B8862B; line-height: 6px; font-size: 0;">&nbsp;</td>
          </tr>

          <!-- Header -->
          <tr>
            <td class="header-pad" style="padding: 22px 26px; background-color: #A8741A; border-bottom: 2.5px solid #1C1712;">
              <div style="display: inline-block; padding: 4px 11px; background-color: #1C1712; color: #E9C46A; border-radius: 999px; font-size: 11px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 10px;">
                ${esc(badge)}
              </div>
              <h1 class="hero-h" style="margin: 0; font-size: 24px; font-weight: 800; color: #FFFFFF; line-height: 1.2; letter-spacing: -0.3px;">
                ${esc(heading)}
              </h1>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td class="content-pad" style="padding: 24px 26px 20px; font-size: 14.5px; line-height: 1.6; color: #1C1712;">
              <p style="margin: 0 0 12px;">Dear <strong>${esc(vars.name)}</strong>,</p>
              ${bodyHtml}

              <!-- Meta Pill Bar -->
              <div style="margin: 16px 0; padding: 11px 14px; background-color: #F3EBDC; border: 1.5px solid #1C1712; border-radius: 10px; font-size: 13px; font-weight: 700; color: #1C1712;">
                ${metaLine}
              </div>

              <!-- QR Code Pass Card (inline CID image + attached PNG) -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 18px 0; background-color: #FAF6EE; border: 2px solid #1C1712; border-radius: 14px;">
                <tr>
                  <td style="padding: 20px 16px; text-align: center;">
                    <div style="font-size: 11px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #A8741A; margin-bottom: 10px;">
                      Official Entry QR Code
                    </div>
                    <div style="display: inline-block; padding: 10px; background-color: #FFFFFF; border: 2px solid #1C1712; border-radius: 12px;">
                      <img src="cid:pass-qr" alt="Entry QR Code for ${esc(vars.registrationId)}" width="180" height="180" style="display: block; border-radius: 4px;" />
                    </div>
                    <div style="margin-top: 12px; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 16px; font-weight: 800; letter-spacing: 0.08em; color: #1C1712;">
                      ${esc(vars.registrationId)}
                    </div>
                    <p style="margin: 6px 0 0; font-size: 12.5px; color: #5A5045; line-height: 1.45;">
                      ${qrCaption}
                    </p>
                    <div style="margin-top: 14px;">
                      <a href="${esc(vars.passUrl)}" target="_blank" class="btn-full" style="display: inline-block; background-color: #1C1712; color: #E9C46A !important; text-decoration: none; font-size: 13px; font-weight: 800; padding: 11px 22px; border-radius: 10px;">
                        Open Digital Pass in Browser
                      </a>
                    </div>
                  </td>
                </tr>
              </table>

              <p style="margin: 18px 0 0; font-size: 14.5px; line-height: 1.6; color: #1C1712;">
                ${signoffHtml}
              </p>
            </td>
          </tr>

          ${SHARED_FOOTER_HTML}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function headingHtml(text: string): string {
  return `<h3 style="margin: 18px 0 8px; font-size: 15px; font-weight: 800; color: #A8741A; letter-spacing: -0.1px;">${esc(text)}</h3>`
}

function ulHtml(items: string[]): string {
  return `<ul style="margin: 0 0 12px; padding-left: 20px; color: #1C1712;">${items
    .map((item) => `<li style="margin-bottom: 6px; font-size: 14px; line-height: 1.55;">${item}</li>`)
    .join('')}</ul>`
}

function olHtml(items: string[]): string {
  return `<ol style="margin: 0 0 12px; padding-left: 20px; color: #1C1712;">${items
    .map((item) => `<li style="margin-bottom: 6px; font-size: 14px; line-height: 1.55;">${item}</li>`)
    .join('')}</ol>`
}

function tableHtml(headers: string[], rows: string[][]): string {
  const th = headers
    .map(
      (h) =>
        `<th align="left" style="padding: 9px 10px; font-size: 12px; font-weight: 800; color: #1C1712; background-color: #E9C46A; border-bottom: 1.5px solid #1C1712;">${esc(h)}</th>`
    )
    .join('')
  const trs = rows
    .map(
      (r, idx) =>
        `<tr>${r
          .map(
            (cell) =>
              `<td style="padding: 8px 10px; font-size: 13px; color: #1C1712; background-color: ${idx % 2 === 0 ? '#FFFFFF' : '#FAF6EE'}; border-bottom: 1px solid #E2D3B5;">${esc(cell)}</td>`
          )
          .join('')}</tr>`
    )
    .join('')
  return `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 10px 0 12px; border: 1.5px solid #1C1712; border-radius: 8px; overflow: hidden; border-collapse: collapse;"><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table>`
}

function renderTemplateByKind(kind: BwcEmailKind, vars: BwcEmailVars): RenderedBwcEmail {
  const footerText = ['', '---', ...SHARED_FOOTER_LINES].join('\n')

  switch (kind) {
    case 'pass': {
      const subject = 'Your free Family Pass is confirmed · Brahmaputra Winter Carnival'
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Free Family Pass',
        heading: 'Your free Family Pass is confirmed',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)}`,
        qrCaption: 'Show this email or QR code (also attached as PNG), or give your registered phone number, at the Lucky Draw desk.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering your interest in the Brahmaputra Winter Carnival. Your free Family Pass is confirmed.</p>
          ${headingHtml('What your Family Pass gets your family')}
          ${ulHtml([
            '<strong>Entry to the Big Brahmaputra Lucky Draw.</strong> Winners are drawn every day, and the Grand Lucky Draw takes place at the Grand Finale on 3 January.',
            '<strong>More chances to win.</strong> Every day you visit with your pass is one more entry into the draw.',
            '<strong>Free activities:</strong> the Panja Championship, the Sunset Photography Championship, the Creator Challenge and, for ladies, Zumba with Narzi on New Year&rsquo;s Eve.',
            '<strong>Seven days of celebration:</strong> live music, the competitions on the main stage, the food court and the handloom and craft market.',
          ])}
          ${headingHtml('At the carnival')}
          ${ulHtml([
            'Show this email, or give your registered phone number, at the Lucky Draw desk.',
            'On 31 December, count down to 2027 with the world: with Sydney at 6:30 PM and with Tokyo at 8:30 PM.',
            'Want to compete? Register for the Open Mic, Brahmaputra Dance Off, Art Competition or Battle of the Bands at <a href="https://www.citymela.space" style="color: #A8741A; font-weight: 700;">www.citymela.space</a> before 25 December.',
          ])}
          <p style="margin: 12px 0 0;">We can&rsquo;t wait to celebrate with your family by the river.</p>
        `,
        signoffHtml: 'Warm regards,<br/><strong>Team City Mela</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        'Thank you for registering your interest in the Brahmaputra Winter Carnival. Your free Family Pass is confirmed.',
        '',
        `Registration ID: ${vars.registrationId}`,
        `View your QR pass: ${vars.passUrl}`,
        '(Your QR code PNG is also attached to this email.)',
        '',
        'What your Family Pass gets your family',
        '- Entry to the Big Brahmaputra Lucky Draw. Winners are drawn every day, and the Grand Lucky Draw takes place at the Grand Finale on 3 January.',
        '- More chances to win. Every day you visit with your pass is one more entry into the draw.',
        '- Free activities: the Panja Championship, the Sunset Photography Championship, the Creator Challenge and, for ladies, Zumba with Narzi on New Year’s Eve.',
        '- Seven days of celebration: live music, the competitions on the main stage, the food court and the handloom and craft market.',
        '',
        'At the carnival',
        '- Show this email, or give your registered phone number, at the Lucky Draw desk.',
        '- On 31 December, count down to 2027 with the world: with Sydney at 6:30 PM and with Tokyo at 8:30 PM.',
        '- Want to compete? Register for the Open Mic, Brahmaputra Dance Off, Art Competition or Battle of the Bands at www.citymela.space before 25 December.',
        '',
        'We can’t wait to celebrate with your family by the river.',
        '',
        'Warm regards,',
        'Team City Mela',
        footerText,
      ].join('\n')
      return { kind, subject, html, text }
    }

    case 'zumba': {
      const subject = 'You’re in! Zumba with Narzi on New Year’s Eve · 31 Dec, 5–6 PM'
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Zumba with Narzi',
        heading: 'You’re in for Zumba with Narzi!',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)} &middot; Spots booked: ${esc(vars.numEntries)}`,
        qrCaption: 'Your entry QR code is attached to this email. Show it at the Zumba zone on 31 December.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering for <strong>Zumba with Narzi</strong>, our last dance of 2026, at the Brahmaputra Winter Carnival. Your spot is confirmed.</p>
          ${headingHtml('The session')}
          ${ulHtml([
            '<strong>When:</strong> Thursday 31 December, 5 &ndash; 6 PM. Please arrive by 4:45 PM.',
            '<strong>Where:</strong> the Zumba zone at Sati Radhika Shanti Udyan, Gate No. 5, Uzan Bazar Riverfront.',
            '<strong>Led by:</strong> Narzi, powered by Zumba Fitness Studio Guwahati.',
            '<strong>Ladies only.</strong> The session is free with your Family Pass.',
          ])}
          ${headingHtml('What to bring')}
          ${ulHtml([
            'Comfortable workout clothes and sports shoes',
            'A water bottle and a small towel',
            'Lots of energy, and your friends',
          ])}
          <p style="margin: 10px 0;"><strong>What to expect:</strong> one hour of music and moves by the river, right after the last sunset of 2026. Stay on afterwards and count down to 2027 with Sydney at 6:30 PM and Tokyo at 8:30 PM.</p>
          <p style="margin: 10px 0 0;">Spots are limited, so please let us know on WhatsApp if you can no longer make it.</p>
        `,
        signoffHtml: 'See you on the dance floor,<br/><strong>Team City Mela</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        'Thank you for registering for Zumba with Narzi, our last dance of 2026, at the Brahmaputra Winter Carnival. Your spot is confirmed.',
        '',
        `Registration ID: ${vars.registrationId} · Spots booked: ${vars.numEntries}`,
        `View your QR pass: ${vars.passUrl}`,
        '(Your QR code PNG is also attached to this email.)',
        '',
        'The session',
        '- When: Thursday 31 December, 5 – 6 PM. Please arrive by 4:45 PM.',
        '- Where: the Zumba zone at Sati Radhika Shanti Udyan, Gate No. 5, Uzan Bazar Riverfront.',
        '- Led by: Narzi, powered by Zumba Fitness Studio Guwahati.',
        '- Ladies only. The session is free with your Family Pass.',
        '',
        'What to bring',
        '- Comfortable workout clothes and sports shoes',
        '- A water bottle and a small towel',
        '- Lots of energy, and your friends',
        '',
        'What to expect: one hour of music and moves by the river, right after the last sunset of 2026. Stay on afterwards and count down to 2027 with Sydney at 6:30 PM and Tokyo at 8:30 PM.',
        '',
        'Spots are limited, so please let us know on WhatsApp if you can no longer make it.',
        '',
        'See you on the dance floor,',
        'Team City Mela',
        footerText,
      ].join('\n')
      return { kind, subject, html, text }
    }

    case 'panja': {
      const subject = 'You’re registered for the Brahmaputra Panja Championship · Powered by Fit 7'
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Panja Championship',
        heading: 'You’re in the Panja Championship!',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)}`,
        qrCaption: 'Your entry QR code is attached to this email. Show it at the Panja table to check in.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering for the <strong>Brahmaputra Panja Championship</strong>, powered by Fit 7, at the Brahmaputra Winter Carnival. Get your arm ready.</p>
          ${headingHtml('How it works')}
          ${ulHtml([
            '<strong>Every day, 28 December &ndash; 2 January:</strong> open bouts for men and women at the Panja table. One King and one Queen of the Day are crowned each day, and each wins a monthly Fit 7 membership.',
            '<strong>3 January, Grand Finale:</strong> the six Kings and six Queens of the Day face off for the crowns of <strong>Panja King and Panja Queen of Brahmaputra</strong>, and a <strong>six-month Fit 7 membership</strong> each.',
            'Entry is free.',
          ])}
          ${headingHtml('Basic rules (Fit 7 referees explain the full rules at the table)')}
          ${ulHtml([
            'Bouts are one arm against one arm, with your elbow on the pad at all times.',
            'Start only on the referee&rsquo;s call; a false start is a warning, two is a loss.',
            'Lifting your elbow, standing over the table or grabbing the table edge loses the bout.',
            'The referee&rsquo;s decision is final.',
          ])}
          ${headingHtml('On the day')}
          ${ulHtml([
            'Come to the Panja table at Sati Radhika Shanti Udyan, Gate No. 5, Uzan Bazar Riverfront. We&rsquo;ll share the daily bout timings with you on WhatsApp.',
            'Wear comfortable clothes; remove rings, watches and bracelets before your bout.',
            'Bring your friends to cheer: the bouts happen in front of the whole carnival.',
          ])}
        `,
        signoffHtml: 'See you at the table,<br/><strong>Team City Mela &amp; Fit 7</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        'Thank you for registering for the Brahmaputra Panja Championship, powered by Fit 7, at the Brahmaputra Winter Carnival. Get your arm ready.',
        '',
        `Registration ID: ${vars.registrationId}`,
        `View your QR pass: ${vars.passUrl}`,
        '(Your QR code PNG is also attached to this email.)',
        '',
        'How it works',
        '- Every day, 28 December – 2 January: open bouts for men and women at the Panja table. One King and one Queen of the Day are crowned each day, and each wins a monthly Fit 7 membership.',
        '- 3 January, Grand Finale: the six Kings and six Queens of the Day face off for the crowns of Panja King and Panja Queen of Brahmaputra, and a six-month Fit 7 membership each.',
        '- Entry is free.',
        '',
        'Basic rules (Fit 7 referees explain the full rules at the table)',
        '- Bouts are one arm against one arm, with your elbow on the pad at all times.',
        '- Start only on the referee’s call; a false start is a warning, two is a loss.',
        '- Lifting your elbow, standing over the table or grabbing the table edge loses the bout.',
        '- The referee’s decision is final.',
        '',
        'On the day',
        '- Come to the Panja table at Sati Radhika Shanti Udyan, Gate No. 5, Uzan Bazar Riverfront. We’ll share the daily bout timings with you on WhatsApp.',
        '- Wear comfortable clothes; remove rings, watches and bracelets before your bout.',
        '- Bring your friends to cheer: the bouts happen in front of the whole carnival.',
        '',
        'See you at the table,',
        'Team City Mela & Fit 7',
        footerText,
      ].join('\n')
      return { kind, subject, html, text }
    }

    case 'photography': {
      const subject = 'You’re registered for the Brahmaputra Sunset Photography Championship'
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Sunset Photography',
        heading: 'You’re in Sunset Photography!',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)}`,
        qrCaption: 'Your entry QR code is attached to this email. Show it at the carnival gate or registration desk.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering for the <strong>Brahmaputra Sunset Photography Championship</strong>, in collaboration with Sunset Club, at the Brahmaputra Winter Carnival.</p>
          ${headingHtml('How it works')}
          ${ulHtml([
            '<strong>Days 1 to 6 (28 December &ndash; 2 January):</strong> shoot the sunset over the Brahmaputra at the carnival. Every day, the <strong>3 best photos</strong> are selected.',
            '<strong>Day 7 (3 January):</strong> everyone selected in the first six days comes back for a <strong>final sunset shoot</strong> on Grand Finale day. The winners are crowned that evening.',
            'The <strong>top 3 photos from each day</strong> are exhibited at the carnival on the final day.',
            'Entry is free. Phones and cameras are both welcome.',
          ])}
          ${headingHtml('How to enter each day')}
          ${olHtml([
            'Shoot your photo at the carnival, Sati Radhika Shanti Udyan, Uzan Bazar Riverfront.',
            'Post it on Instagram the same day.',
            'Collab with <strong>@citymelacelebrations</strong> and <strong>@sunsetclubworld</strong>.',
          ])}
          ${headingHtml('Rules')}
          ${ulHtml([
            'Photos must be taken at the carnival on the day you submit them.',
            'Your own photos only. Basic edits are fine; no added skies, AI-generated images or heavy manipulation.',
            'Keep your account public so we can see your collab.',
            'The judges&rsquo; decision is final.',
          ])}
          <p style="margin: 10px 0 0;">Sunset in Guwahati is around 4:30 PM, so be in position by 4 PM.</p>
        `,
        signoffHtml: 'See you by the river,<br/><strong>Team City Mela &amp; Sunset Club</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        'Thank you for registering for the Brahmaputra Sunset Photography Championship, in collaboration with Sunset Club, at the Brahmaputra Winter Carnival.',
        '',
        `Registration ID: ${vars.registrationId}`,
        `View your QR pass: ${vars.passUrl}`,
        '(Your QR code PNG is also attached to this email.)',
        '',
        'How it works',
        '- Days 1 to 6 (28 December – 2 January): shoot the sunset over the Brahmaputra at the carnival. Every day, the 3 best photos are selected.',
        '- Day 7 (3 January): everyone selected in the first six days comes back for a final sunset shoot on Grand Finale day. The winners are crowned that evening.',
        '- The top 3 photos from each day are exhibited at the carnival on the final day.',
        '- Entry is free. Phones and cameras are both welcome.',
        '',
        'How to enter each day',
        '1. Shoot your photo at the carnival, Sati Radhika Shanti Udyan, Uzan Bazar Riverfront.',
        '2. Post it on Instagram the same day.',
        '3. Collab with @citymelacelebrations and @sunsetclubworld.',
        '',
        'Rules',
        '- Photos must be taken at the carnival on the day you submit them.',
        '- Your own photos only. Basic edits are fine; no added skies, AI-generated images or heavy manipulation.',
        '- Keep your account public so we can see your collab.',
        '- The judges’ decision is final.',
        '',
        'Sunset in Guwahati is around 4:30 PM, so be in position by 4 PM.',
        '',
        'See you by the river,',
        'Team City Mela & Sunset Club',
        footerText,
      ].join('\n')
      return { kind, subject, html, text }
    }

    case 'creator': {
      const subject = 'You’re in the Creator Challenge · ₹15,000 for the Top 3'
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Creator Challenge',
        heading: 'You’re in the Creator Challenge!',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)}`,
        qrCaption: 'Your entry QR code is attached to this email. Show it at the carnival desk when you visit.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering for the <strong>City Mela Creator Challenge</strong> at the Brahmaputra Winter Carnival.</p>
          ${headingHtml('What you can win')}
          ${ulHtml([
            '<strong>₹15,000 in cash</strong> for the <strong>Top 3</strong> creators.',
            'The title of <strong>Most Promising Creator of Brahmaputra</strong>.',
            '<strong>Certificates</strong> for the Top 10.',
          ])}
          ${headingHtml('How to take part')}
          ${olHtml([
            'Visit the carnival any day between 28 December and 2 January.',
            'Shoot a reel at the carnival: the food, the market, the competitions, the river, the people.',
            'Post it on Instagram and <strong>collab with @citymelacelebrations by 2 January</strong>.',
          ])}
          ${headingHtml('Rules')}
          ${ulHtml([
            'The reel must be shot at the Brahmaputra Winter Carnival.',
            'Original content only; keep your account public so we can see the collab.',
            'Content must be family-friendly: no alcohol, smoking or offensive material.',
            'Winners are judged on creativity, storytelling and reach, and announced at the Grand Finale on 3 January.',
          ])}
          <p style="margin: 10px 0 0;">We can&rsquo;t wait to see Guwahati through your lens.</p>
        `,
        signoffHtml: '<strong>Team City Mela</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        'Thank you for registering for the City Mela Creator Challenge at the Brahmaputra Winter Carnival.',
        '',
        `Registration ID: ${vars.registrationId}`,
        `View your QR pass: ${vars.passUrl}`,
        '(Your QR code PNG is also attached to this email.)',
        '',
        'What you can win',
        '- ₹15,000 in cash for the Top 3 creators.',
        '- The title of Most Promising Creator of Brahmaputra.',
        '- Certificates for the Top 10.',
        '',
        'How to take part',
        '1. Visit the carnival any day between 28 December and 2 January.',
        '2. Shoot a reel at the carnival: the food, the market, the competitions, the river, the people.',
        '3. Post it on Instagram and collab with @citymelacelebrations by 2 January.',
        '',
        'Rules',
        '- The reel must be shot at the Brahmaputra Winter Carnival.',
        '- Original content only; keep your account public so we can see the collab.',
        '- Content must be family-friendly: no alcohol, smoking or offensive material.',
        '- Winners are judged on creativity, storytelling and reach, and announced at the Grand Finale on 3 January.',
        '',
        'We can’t wait to see Guwahati through your lens.',
        '',
        'Team City Mela',
        footerText,
      ].join('\n')
      return { kind, subject, html, text }
    }

    case 'mic': {
      const subject = 'Payment received: your Open Mic entry is confirmed · Brahmaputra Winter Carnival'
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Open Mic · Confirmed',
        heading: 'Your Open Mic entry is confirmed',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)} &middot; Category: ${esc(vars.category)} &middot; Fee paid: ${esc(vars.entryFee)} &middot; Payment ref: ${esc(vars.paymentRef)}`,
        qrCaption: 'Your entry QR code is attached to this email. Show it at the registration desk to check in on the day of your performance.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering for the <strong>Open Mic with Irshaad</strong> at the Brahmaputra Winter Carnival. We&rsquo;ve received your entry fee of <strong>${esc(vars.entryFee)}</strong>, and your entry is confirmed. The stage is yours.</p>
          ${headingHtml('How it works')}
          ${ulHtml([
            'The Open Mic runs <strong>every day, 28 December &ndash; 2 January</strong>, on the carnival stage.',
            'Sing, rap, recite poetry or do stand-up: any act that&rsquo;s family-friendly.',
            'The <strong>top 2 performers each day</strong> win a spot to perform <strong>one song on the main stage at the Grand Finale on 3 January</strong>.',
          ])}
          ${headingHtml('Categories and fees')}
          ${tableHtml(
            ['Category', 'Age', 'Entry fee'],
            [
              ['Kids', 'under 10', '₹99'],
              ['Junior', '10 to 17', '₹149'],
              ['Senior', '18 and above', '₹199'],
            ]
          )}
          <p style="margin: 0 0 12px; font-size: 13px; color: #5A5045;">Entry fees are non-refundable once paid.</p>
          ${headingHtml('Before you perform')}
          ${ulHtml([
            'We&rsquo;ll share your day, reporting time and time limit on WhatsApp.',
            'Bring your own backing track on your phone or a pen drive, or your own instrument.',
            'Keep your act family-friendly: no offensive language.',
          ])}
        `,
        signoffHtml: 'See you on stage,<br/><strong>Team City Mela &amp; Irshaad</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        `Thank you for registering for the Open Mic with Irshaad at the Brahmaputra Winter Carnival. We’ve received your entry fee of ${vars.entryFee}, and your entry is confirmed. The stage is yours.`,
        '',
        `Registration ID: ${vars.registrationId} · Category: ${vars.category} · Fee paid: ${vars.entryFee} · Payment ref: ${vars.paymentRef}`,
        `View your QR pass: ${vars.passUrl}`,
        '',
        'Your entry QR code is attached to this email. Show it at the registration desk to check in on the day of your performance.',
        '',
        'How it works',
        '- The Open Mic runs every day, 28 December – 2 January, on the carnival stage.',
        '- Sing, rap, recite poetry or do stand-up: any act that’s family-friendly.',
        '- The top 2 performers each day win a spot to perform one song on the main stage at the Grand Finale on 3 January.',
        '',
        'Categories and fees',
        '- Kids (under 10): ₹99',
        '- Junior (10 to 17): ₹149',
        '- Senior (18 and above): ₹199',
        'Entry fees are non-refundable once paid.',
        '',
        'Before you perform',
        '- We’ll share your day, reporting time and time limit on WhatsApp.',
        '- Bring your own backing track on your phone or a pen drive, or your own instrument.',
        '- Keep your act family-friendly: no offensive language.',
        '',
        'See you on stage,',
        'Team City Mela & Irshaad',
        footerText,
      ].join('\n')
      return { kind, subject, html, text }
    }

    case 'dance': {
      const subject = 'Payment received: your Brahmaputra Dance Off entry is confirmed · Tue 29 Dec'
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Brahmaputra Dance Off · Confirmed',
        heading: 'Your Dance Off entry is confirmed',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)} &middot; Format: ${esc(vars.format)} &middot; Category: ${esc(vars.category)} &middot; Fee paid: ${esc(vars.entryFee)} &middot; Payment ref: ${esc(vars.paymentRef)}`,
        qrCaption: 'Your entry QR code is attached to this email. Show it at the registration desk on 29 December to check in your solo, duet or group.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering for the <strong>Brahmaputra Dance Off</strong>, curated by Amrapali Society for Arts, at the Brahmaputra Winter Carnival. We&rsquo;ve received your entry fee of <strong>${esc(vars.entryFee)}</strong>, and your entry is confirmed.</p>
          ${headingHtml('The competition')}
          ${ulHtml([
            '<strong>When:</strong> Tuesday 29 December, on the carnival&rsquo;s main stage.',
            '<strong>Formats:</strong> solo, duet or group, in any dance style.',
            '<strong>Judged by:</strong> a panel curated by Amrapali Society for Arts, in front of the whole carnival.',
            'Winners are crowned at the carnival.',
          ])}
          ${headingHtml('Categories and fees')}
          ${tableHtml(
            ['Category (age)', 'Solo', 'Duet', 'Group'],
            [
              ['Kids (under 10)', '₹99', '₹129', '₹149'],
              ['Junior (10 to 17)', '₹149', '₹179', '₹199'],
              ['Senior (18 and above)', '₹199', '₹229', '₹249'],
            ]
          )}
          <p style="margin: 0 0 6px; font-size: 13px; color: #1C1712;">Duets and groups compete in the category of their oldest member.</p>
          <p style="margin: 0 0 12px; font-size: 13px; color: #5A5045;">Entry fees are non-refundable once paid.</p>
          ${headingHtml('Before the day')}
          ${ulHtml([
            'Send us your music track on WhatsApp by 27 December, and bring a backup on your phone or a pen drive.',
            'We&rsquo;ll share your reporting time and performance time limit on WhatsApp.',
            'Costumes and props are welcome; no fire, glitter bombs or anything that damages the stage.',
            'Performances must be family-friendly.',
          ])}
        `,
        signoffHtml: 'See you on stage,<br/><strong>Team City Mela &amp; Amrapali Society for Arts</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        `Thank you for registering for the Brahmaputra Dance Off, curated by Amrapali Society for Arts, at the Brahmaputra Winter Carnival. We’ve received your entry fee of ${vars.entryFee}, and your entry is confirmed.`,
        '',
        `Registration ID: ${vars.registrationId} · Format: ${vars.format} · Category: ${vars.category} · Fee paid: ${vars.entryFee} · Payment ref: ${vars.paymentRef}`,
        `View your QR pass: ${vars.passUrl}`,
        '',
        'Your entry QR code is attached to this email. Show it at the registration desk on 29 December to check in your solo, duet or group.',
        '',
        'The competition',
        '- When: Tuesday 29 December, on the carnival’s main stage.',
        '- Formats: solo, duet or group, in any dance style.',
        '- Judged by: a panel curated by Amrapali Society for Arts, in front of the whole carnival.',
        '- Winners are crowned at the carnival.',
        '',
        'Categories and fees',
        '- Kids (under 10): Solo ₹99 · Duet ₹129 · Group ₹149',
        '- Junior (10 to 17): Solo ₹149 · Duet ₹179 · Group ₹199',
        '- Senior (18 and above): Solo ₹199 · Duet ₹229 · Group ₹249',
        'Duets and groups compete in the category of their oldest member.',
        'Entry fees are non-refundable once paid.',
        '',
        'Before the day',
        '- Send us your music track on WhatsApp by 27 December, and bring a backup on your phone or a pen drive.',
        '- We’ll share your reporting time and performance time limit on WhatsApp.',
        '- Costumes and props are welcome; no fire, glitter bombs or anything that damages the stage.',
        '- Performances must be family-friendly.',
        '',
        'See you on stage,',
        'Team City Mela & Amrapali Society for Arts',
        footerText,
      ].join('\n')
      return { kind, subject, html, text }
    }

    case 'art': {
      const subject = 'Payment received: your Art Competition entry is confirmed · Mon 28 Dec'
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Art Competition · Confirmed',
        heading: 'Your Art Competition entry is confirmed',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)} &middot; Category: ${esc(vars.category)} &middot; Fee paid: ${esc(vars.entryFee)} &middot; Payment ref: ${esc(vars.paymentRef)}`,
        qrCaption: 'Your entry QR code is attached to this email. Show it at the registration desk on 28 December to check in.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering for the <strong>Art Competition</strong> at the Brahmaputra Winter Carnival. We&rsquo;ve received your entry fee of <strong>${esc(vars.entryFee)}</strong>, and your entry is confirmed.</p>
          ${headingHtml('The competition')}
          ${ulHtml([
            '<strong>When:</strong> Monday 28 December, the opening day of the carnival.',
            '<strong>What:</strong> an on-the-spot drawing and painting competition by the river. The theme is announced on the spot.',
            'Winners are crowned in every age category.',
          ])}
          ${headingHtml('Categories and fees')}
          ${tableHtml(
            ['Category', 'Age', 'Entry fee'],
            [
              ['Kids', 'under 10', '₹99'],
              ['Junior', '10 to 17', '₹149'],
              ['Senior', '18 and above', '₹199'],
            ]
          )}
          <p style="margin: 0 0 12px; font-size: 13px; color: #5A5045;">Entry fees are non-refundable once paid.</p>
          ${headingHtml('What to bring')}
          ${ulHtml([
            'Your own colours, pencils, brushes and eraser',
            'A drawing board or something firm to work on',
            'Water and a small snack for the little ones',
          ])}
          <p style="margin: 10px 0 0;">We&rsquo;ll share the reporting time on WhatsApp. Parents are welcome to stay with children under 10.</p>
        `,
        signoffHtml: 'See you by the river,<br/><strong>Team City Mela</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        `Thank you for registering for the Art Competition at the Brahmaputra Winter Carnival. We’ve received your entry fee of ${vars.entryFee}, and your entry is confirmed.`,
        '',
        `Registration ID: ${vars.registrationId} · Category: ${vars.category} · Fee paid: ${vars.entryFee} · Payment ref: ${vars.paymentRef}`,
        `View your QR pass: ${vars.passUrl}`,
        '',
        'Your entry QR code is attached to this email. Show it at the registration desk on 28 December to check in.',
        '',
        'The competition',
        '- When: Monday 28 December, the opening day of the carnival.',
        '- What: an on-the-spot drawing and painting competition by the river. The theme is announced on the spot.',
        '- Winners are crowned in every age category.',
        '',
        'Categories and fees',
        '- Kids (under 10): ₹99',
        '- Junior (10 to 17): ₹149',
        '- Senior (18 and above): ₹199',
        'Entry fees are non-refundable once paid.',
        '',
        'What to bring',
        '- Your own colours, pencils, brushes and eraser',
        '- A drawing board or something firm to work on',
        '- Water and a small snack for the little ones',
        '',
        'We’ll share the reporting time on WhatsApp. Parents are welcome to stay with children under 10.',
        '',
        'See you by the river,',
        'Team City Mela',
        footerText,
      ].join('\n')
      return { kind, subject, html, text }
    }

    case 'band': {
      const subject = 'We’ve received your Battle of the Bands entry · Wed 30 Dec'
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Battle of the Bands',
        heading: 'We’ve received your band’s entry',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)}`,
        qrCaption: 'Your registration QR code is attached to this email. Keep it handy for check-in if your band is shortlisted.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering your band for the <strong>Battle of the Bands</strong>, in association with Polyphony Studios, at the Brahmaputra Winter Carnival.</p>
          ${headingHtml('What happens next')}
          ${olHtml([
            '<strong>Shortlisting:</strong> we pick <strong>10 bands</strong> from the music you shared with us. We&rsquo;ll let you know on WhatsApp whether your band is in.',
            '<strong>Entry fee:</strong> ₹1,500 per band, payable <strong>only if your band is shortlisted</strong>. Payment details come with your shortlist message. Fees are non-refundable once paid.',
            '<strong>The battle:</strong> Wednesday 30 December, on the carnival&rsquo;s main stage.',
          ])}
          ${headingHtml('What’s at stake')}
          ${ulHtml([
            '<strong>₹15,000</strong> for the winning band.',
            'The winners perform and are crowned at the <strong>Grand Finale on 3 January</strong>.',
          ])}
          ${headingHtml('If you’re shortlisted')}
          ${ulHtml([
            'We&rsquo;ll share your reporting time, sound-check slot, set length and the backline provided.',
            'Bring your own instruments and any pedals or extras you need.',
            'Keep your set family-friendly: no offensive lyrics.',
          ])}
        `,
        signoffHtml: 'Good luck,<br/><strong>Team City Mela &amp; Polyphony Studios</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        'Thank you for registering your band for the Battle of the Bands, in association with Polyphony Studios, at the Brahmaputra Winter Carnival.',
        '',
        `Registration ID: ${vars.registrationId}`,
        `View your QR pass: ${vars.passUrl}`,
        '(Your QR code PNG is also attached to this email.)',
        '',
        'What happens next',
        '1. Shortlisting: we pick 10 bands from the music you shared with us. We’ll let you know on WhatsApp whether your band is in.',
        '2. Entry fee: ₹1,500 per band, payable only if your band is shortlisted. Payment details come with your shortlist message. Fees are non-refundable once paid.',
        '3. The battle: Wednesday 30 December, on the carnival’s main stage.',
        '',
        'What’s at stake',
        '- ₹15,000 for the winning band.',
        '- The winners perform and are crowned at the Grand Finale on 3 January.',
        '',
        'If you’re shortlisted',
        '- We’ll share your reporting time, sound-check slot, set length and the backline provided.',
        '- Bring your own instruments and any pedals or extras you need.',
        '- Keep your set family-friendly: no offensive lyrics.',
        '',
        'Good luck,',
        'Team City Mela & Polyphony Studios',
        footerText,
      ].join('\n')
      return { kind, subject, html, text }
    }

    default: {
      const subject = `Brahmaputra Winter Carnival Registration Confirmed · ${vars.registrationId}`
      const html = wrapBwcHtml({
        title: subject,
        badge: 'Registration Confirmed',
        heading: 'Your registration is confirmed',
        vars,
        metaLine: `Registration ID: ${esc(vars.registrationId)}${vars.isPaid ? ` &middot; Payment ref: ${esc(vars.paymentRef)}` : ''}`,
        qrCaption: 'Your entry QR code is attached to this email. Show it at the venue gate on your phone for quick check-in.',
        bodyHtml: `
          <p style="margin: 0 0 10px;">Thank you for registering for the <strong>Brahmaputra Winter Carnival</strong>. Here are your registration details:</p>
          ${vars.details ? `<div style="margin: 12px 0; padding: 12px 14px; background-color: #FFFFFF; border: 1.5px solid #D9C8B0; border-radius: 10px; font-size: 13.5px; color: #1C1712; line-height: 1.5;">${esc(vars.details)}</div>` : ''}
          <p style="margin: 12px 0 0;">We&rsquo;ll follow up on WhatsApp at <strong>+91 ${esc(vars.phone)}</strong> with next steps and venue coordination details.</p>
        `,
        signoffHtml: 'Warm regards,<br/><strong>Team City Mela</strong>',
      })
      const text = [
        `Dear ${vars.name},`,
        '',
        'Thank you for registering for the Brahmaputra Winter Carnival.',
        '',
        `Registration ID: ${vars.registrationId}`,
        vars.isPaid ? `Payment ref: ${vars.paymentRef}` : '',
        vars.details ? `Details: ${vars.details}` : '',
        `View your QR pass: ${vars.passUrl}`,
        '(Your QR code PNG is also attached to this email.)',
        '',
        `We’ll follow up on WhatsApp at +91 ${vars.phone} with next steps and venue coordination details.`,
        '',
        'Warm regards,',
        'Team City Mela',
        footerText,
      ]
        .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
        .join('\n')
      return { kind, subject, html, text }
    }
  }
}

/**
 * Builds the primary confirmation email plus, for Family Passes with add-ons,
 * one additional confirmation email per selected activity (per PDF guidelines).
 */
export function buildBwcEmailBundle(
  data: ApplicationPayload,
  ticketId: string,
  passUrl: string
): RenderedBwcEmail[] {
  const primaryKind = detectPrimaryBwcKind(data)
  const primaryVars = extractBwcEmailVars(data, ticketId, passUrl, primaryKind)
  const emails: RenderedBwcEmail[] = [renderTemplateByKind(primaryKind, primaryVars)]

  if (primaryKind === 'pass') {
    const addons = detectBundledBwcAddons(data)
    for (const addonKind of addons) {
      const addonVars = extractBwcEmailVars(data, ticketId, passUrl, addonKind)
      emails.push(renderTemplateByKind(addonKind, addonVars))
    }
  }

  return emails
}
