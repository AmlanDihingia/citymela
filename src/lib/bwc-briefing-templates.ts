import type { ApplicationPayload } from './supabase'
import { BWC_BRIEFING_HTML, type BwcBriefingKey } from './bwc-briefing-html'

export type { BwcBriefingKey }

export type BwcBriefingDeliveryStyle = 'primary' | 'styled'

export interface BwcBriefingTemplateMeta {
  key: BwcBriefingKey
  label: string
  schedule: string
  subject: string
  primarySubject: string
  previewText: string
}

export const BWC_BRIEFING_TEMPLATES: BwcBriefingTemplateMeta[] = [
  {
    key: 'art',
    label: 'Art Competition (28 Dec)',
    schedule: 'Mon 28 Dec · Report 2 PM',
    subject: 'Art Competition: report at 2 PM on Mon 28 Dec | Brahmaputra Winter Carnival',
    primarySubject: 'Your Art Competition details for Mon 28 Dec (report 2 PM)',
    previewText:
      'Everything you need for the Art Competition on opening day: reporting time, what to bring and the rules.',
  },
  {
    key: 'dance',
    label: 'Brahmaputra Dance Off (29 Dec)',
    schedule: 'Tue 29 Dec · Report 3 PM',
    subject: 'Brahmaputra Dance Off: report at 3 PM on Tue 29 Dec | Brahmaputra Winter Carnival',
    primarySubject: 'Your Brahmaputra Dance Off briefing for Tue 29 Dec (report 3 PM)',
    previewText:
      'Your Dance Off briefing: 3 PM reporting, music, rules and what to expect on the main stage.',
  },
  {
    key: 'band',
    label: 'Battle of the Bands (30 Dec)',
    schedule: 'Wed 30 Dec · Sound check 12 noon',
    subject: 'Battle of the Bands: sound check 12 noon, Wed 30 Dec | Brahmaputra Winter Carnival',
    primarySubject: 'Battle of the Bands: sound check 12 noon, Wed 30 Dec',
    previewText:
      'Sound check at 12 noon, reporting at 3 PM. Your Battle of the Bands briefing.',
  },
  {
    key: 'mic',
    label: 'Open Mic (28 Dec – 2 Jan)',
    schedule: 'Daily · Report 2 PM',
    subject: 'Open Mic: report at 2 PM on your day | Brahmaputra Winter Carnival',
    primarySubject: 'Your Open Mic details: report at 2 PM on your day',
    previewText:
      'Your Open Mic briefing: 2 PM reporting, time limits, rules and how to reach the Grand Finale.',
  },
  {
    key: 'panja',
    label: 'Panja Championship',
    schedule: '28 Dec – 2 Jan · Bouts 6 PM, report 5:30 PM',
    subject: 'Panja Championship: bouts at 6 PM daily, report 5:30 PM | Brahmaputra Winter Carnival',
    primarySubject: 'Your Panja Championship details: bouts at 6 PM daily (report 5:30 PM)',
    previewText:
      'Bouts from 6 PM every day; report by 5:30 PM. Rules and how to become King or Queen.',
  },
  {
    key: 'photography',
    label: 'Sunset Photography Championship',
    schedule: 'Daily · Report 3:30 PM',
    subject: 'Sunset Photography: report at 3:30 PM | Brahmaputra Winter Carnival',
    primarySubject: 'Your Sunset Photography details (report 3:30 PM)',
    previewText:
      'Be in position by 3:30 PM. How to enter each day, the rules and the Grand Finale shoot.',
  },
  {
    key: 'zumba',
    label: 'Zumba with Narzi (31 Dec)',
    schedule: 'Thu 31 Dec · Report 4:30 PM',
    subject: 'Zumba with Narzi: report at 4:30 PM, 31 Dec | Brahmaputra Winter Carnival',
    primarySubject: 'Your Zumba with Narzi details for 31 Dec (report 4:30 PM)',
    previewText:
      'Your last dance of 2026: report at 4:30 PM, session 5 to 6 PM. What to bring and the rules.',
  },
  {
    key: 'creator',
    label: 'Creator Challenge',
    schedule: 'Deadline 2 Jan',
    subject: 'Creator Challenge: your reel, the rules and the deadline | Brahmaputra Winter Carnival',
    primarySubject: 'Your Creator Challenge details & 2 Jan deadline',
    previewText:
      'Shoot a reel at the carnival, collab with @citymelacelebrations by 2 January. Rules inside.',
  },
]

const TEMPLATE_MAP: Record<BwcBriefingKey, BwcBriefingTemplateMeta> =
  BWC_BRIEFING_TEMPLATES.reduce(
    (acc, tpl) => {
      acc[tpl.key] = tpl
      return acc
    },
    {} as Record<BwcBriefingKey, BwcBriefingTemplateMeta>
  )

export function isBwcBriefingKey(value: unknown): value is BwcBriefingKey {
  return typeof value === 'string' && value in BWC_BRIEFING_HTML
}

export function getBwcBriefingTemplate(key: BwcBriefingKey): BwcBriefingTemplateMeta {
  return TEMPLATE_MAP[key]
}

export function extractFirstName(fullName?: string | null): string {
  const cleaned = (fullName || '').trim()
  if (!cleaned) return 'there'
  return cleaned.split(/\s+/)[0] || 'there'
}

export function detectAllBwcBriefingKeys(app: ApplicationPayload): BwcBriefingKey[] {
  const keys: BwcBriefingKey[] = []
  const add = (k: BwcBriefingKey) => {
    if (!keys.includes(k)) keys.push(k)
  }

  const src = (app.source || '').toLowerCase()
  const cat = (app.category || '').toLowerCase()

  if (src === 'bwc-art' || cat.includes('art competition') || cat === 'bwc - art') add('art')
  if (src === 'bwc-dance' || cat.includes('dance')) add('dance')
  if (src === 'bwc-band' || cat.includes('battle of the bands')) add('band')
  if (src === 'bwc-mic' || cat.includes('open mic')) add('mic')
  if (src === 'bwc-panja' || cat.includes('panja')) add('panja')
  if (src === 'bwc-photography' || cat.includes('photography')) add('photography')
  if (src === 'bwc-zumba' || cat.includes('zumba')) add('zumba')
  if (src === 'bwc-creator' || cat.includes('creator')) add('creator')

  // For Family Pass holders (or combined notes), also match selected activity add-ons
  const details = `${app.hero_dishes || ''} ${app.additional_notes || ''}`.toLowerCase()
  if (details) {
    if (details.includes('art competition') || /\bart\b/.test(details)) add('art')
    if (details.includes('dance')) add('dance')
    if (details.includes('battle of the bands')) add('band')
    if (details.includes('open mic')) add('mic')
    if (details.includes('panja')) add('panja')
    if (details.includes('photography')) add('photography')
    if (details.includes('zumba')) add('zumba')
    if (details.includes('creator challenge') || /\bcreator\b/.test(details)) add('creator')
  }

  return keys
}

export function detectBwcBriefingKey(app: ApplicationPayload): BwcBriefingKey | null {
  return detectAllBwcBriefingKeys(app)[0] || null
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h1|h2|h3|h4|tr|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#8377;/g, '₹')
    .replace(/&#9670;/g, '•')
    .replace(/&middot;/gi, '·')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function getSuggestedBriefingSubject(
  key: BwcBriefingKey,
  style: BwcBriefingDeliveryStyle,
  registrationId?: string
): string {
  const meta = getBwcBriefingTemplate(key)
  if (style === 'styled') return meta.subject
  const regId = (registrationId || '').trim()
  return regId && regId.toLowerCase() !== 'pending'
    ? `${meta.primarySubject} [${regId}]`
    : meta.primarySubject
}

/**
 * Converts a styled briefing template into a minimal, 1-to-1 personal email
 * by stripping marketing/promotional triggers (hidden preheader, Family Pass
 * cross-sell, social follow line, "You're receiving this because..." footer,
 * and heavy nested card layout) while preserving every event detail, rule,
 * reporting time, park ticket note, and FAQ.
 */
function buildPrimaryBriefingHtml(
  filledStyledHtml: string,
  subject: string,
  firstName: string,
  registrationId: string
): string {
  const h1Start = filledStyledHtml.indexOf('<h1')
  const promoStart = filledStyledHtml.indexOf('No Free Family Pass yet?')
  const coreSlice =
    h1Start !== -1 && promoStart !== -1 && promoStart > h1Start
      ? filledStyledHtml.slice(h1Start, promoStart)
      : filledStyledHtml

  // Strip the opening <p ...><b> wrapper left immediately before "No Free Family Pass yet?"
  const cleanedCore = coreSlice.replace(/<p[^>]*>\s*<b>\s*$/i, '')

  // Flatten innermost <tr> rows outward so nested layout tables keep row breaks intact
  const ROW_BREAK = '___ROW_BREAK___'
  let flattened = cleanedCore
  let prev = ''
  while (prev !== flattened) {
    prev = flattened
    flattened = flattened.replace(
      /<tr[^>]*>((?:(?!<tr)[\s\S])*?)<\/tr>/gi,
      (_match, rowContent: string) => {
        const cells = Array.from(
          rowContent.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi),
          (m) =>
            m[1]
              .replace(/<[^>]+>/g, '')
              .replace(/&#9670;/g, '•')
              .replace(/&nbsp;/gi, ' ')
              .replace(/\s+/g, ' ')
              .trim()
        ).filter(Boolean)

        if (cells.length === 2 && cells[0] === '•') {
          return `${ROW_BREAK}• ${cells[1]}${ROW_BREAK}`
        }
        if (cells.length === 2 && cells[0].length <= 28) {
          return `${ROW_BREAK}${cells[0]}: ${cells[1]}${ROW_BREAK}`
        }
        return `${ROW_BREAK}${cells.join(' ')}${ROW_BREAK}`
      }
    )
  }

  // Convert to clean, natural paragraph/list text blocks
  const textLines = flattened
    .split(ROW_BREAK)
    .join('\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h1|h2|h3|h4|div|li)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#8377;/g, '₹')
    .replace(/&#9670;/g, '•')
    .replace(/&middot;/gi, '·')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .split('\n\n')
    .map((block) => block.trim())
    .filter(Boolean)

  // Drop the original greeting headline if it's purely decorative, and start with a natural "Hi Name,"
  const bodyBlocks = textLines.map((block, idx) => {
    const safe = escapeHtml(block).replace(/\n/g, '<br/>')
    const isAllCapsHeading =
      block.length <= 42 && !block.includes('\n') && /^[A-Z0-9 &'?!-]+$/.test(block)
    if (idx === 0) {
      return `<p style="margin:0 0 14px;">Hi ${escapeHtml(firstName)},</p><p style="margin:0 0 14px;font-weight:700;">${safe}</p>`
    }
    if (isAllCapsHeading) {
      return `<p style="margin:20px 0 8px;font-weight:700;">${safe}</p>`
    }
    return `<p style="margin:0 0 12px;">${safe}</p>`
  })

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:16px;background:#ffffff;color:#222222;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:15px;line-height:1.6;">
<div style="max-width:600px;">
${bodyBlocks.join('\n')}
<p style="margin:20px 0 0;">See you by the river,<br>Team City Mela<br>Brahmaputra Winter Carnival, Guwahati<br>WhatsApp: +91 91810 51445<br>Ref: ${escapeHtml(registrationId)}</p>
<p style="margin:14px 0 0;font-size:13px;color:#555555;">You can reply directly to this email if you have any questions or are running late.</p>
</div>
</body>
</html>`
}

export interface RenderedBwcBriefing {
  key: BwcBriefingKey
  deliveryStyle: BwcBriefingDeliveryStyle
  subject: string
  previewText: string
  html: string
  text: string
  firstName: string
  registrationId: string
}

export function renderBwcBriefingEmail(opts: {
  key: BwcBriefingKey
  firstName?: string
  registrationId?: string
  subjectOverride?: string
  deliveryStyle?: BwcBriefingDeliveryStyle
}): RenderedBwcBriefing {
  const meta = getBwcBriefingTemplate(opts.key)
  const deliveryStyle: BwcBriefingDeliveryStyle =
    opts.deliveryStyle === 'styled' ? 'styled' : 'primary'
  const firstName = (opts.firstName || '').trim() || 'there'
  const registrationId = (opts.registrationId || '').trim() || 'Pending'
  const subject =
    (opts.subjectOverride || '').trim() ||
    getSuggestedBriefingSubject(opts.key, deliveryStyle, registrationId)

  const filledStyledHtml = BWC_BRIEFING_HTML[opts.key]
    .replace(/\{\{first_name\}\}/g, escapeHtml(firstName))
    .replace(/\{\{registration_id\}\}/g, escapeHtml(registrationId))

  const html =
    deliveryStyle === 'styled'
      ? filledStyledHtml
      : buildPrimaryBriefingHtml(filledStyledHtml, subject, firstName, registrationId)

  const text = htmlToPlainText(html)

  return {
    key: opts.key,
    deliveryStyle,
    subject,
    previewText: meta.previewText,
    html,
    text,
    firstName,
    registrationId,
  }
}
