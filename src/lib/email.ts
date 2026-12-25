import { Resend } from 'resend'
import QRCode from 'qrcode'
import { ApplicationPayload } from './supabase'
import { buildBwcEmailBundle } from './bwc-email-templates'
import {
  renderBwcBriefingEmail,
  type BwcBriefingDeliveryStyle,
  type BwcBriefingKey,
} from './bwc-briefing-templates'

// Read API key at module load — it never changes at runtime
const resendApiKey = process.env.RESEND_API_KEY
const resend = resendApiKey ? new Resend(resendApiKey) : null

// Helper to get sender config at call time (not at module load)
// This ensures production env vars are always respected
function getEmailConfig() {
  const FROM_EMAIL = process.env.EMAIL_FROM || 'City Mela <passes@citymela.space>'
  const ADMIN_EMAIL =
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    process.env.ORGANIZER_EMAIL ||
    'mailcitymela@gmail.com'
  return { FROM_EMAIL, ADMIN_EMAIL }
}

function isFamilyPassType(data: ApplicationPayload): boolean {
  return (
    data.kitchen_type === 'Family Pass' ||
    (data.category && data.category.includes('Family Pass')) ||
    data.source === 'lgf-family-pass'
  )
}

function isChristmasTownType(data: ApplicationPayload): boolean {
  return (
    Boolean(data.source && data.source.includes('christmas-town')) ||
    Boolean(data.kitchen_type && data.kitchen_type.includes('Christmas Town')) ||
    Boolean(data.category && data.category.includes('Christmas Town')) ||
    Boolean(data.ticket_id && data.ticket_id.startsWith('CT-'))
  )
}

function isBwcType(data: ApplicationPayload): boolean {
  return (
    Boolean(data.source && data.source.startsWith('bwc-')) ||
    Boolean(data.kitchen_type && data.kitchen_type.includes('Brahmaputra Winter Carnival')) ||
    Boolean(data.category && data.category.startsWith('BWC')) ||
    Boolean(data.ticket_id && data.ticket_id.startsWith('BWC-'))
  )
}

function isSchoolType(data: ApplicationPayload): boolean {
  return (
    data.kitchen_type === 'School Championship' ||
    data.source === 'lgf-school-registration'
  )
}

function isActivityType(data: ApplicationPayload): boolean {
  return (
    data.kitchen_type === 'Activity Registration' ||
    data.source === 'lgf-activity-signup'
  )
}

function isVisitorType(data: ApplicationPayload): boolean {
  return (
    data.kitchen_type === 'Visitor / Shopper' ||
    (data.source && data.source.includes('-alert')) ||
    data.stall_tier === 'Visitor Signup'
  )
}

function getTicketDetails(data: ApplicationPayload) {
  const ticketId = data.ticket_id || `PASS-${(data.id || '2026').slice(-6).toUpperCase()}`
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://citymela.space'
  const verifyUrl = `${baseUrl}/verify?id=${encodeURIComponent(ticketId)}`
  const passUrl = `${baseUrl}/pass/${encodeURIComponent(ticketId)}`
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(verifyUrl)}`

  return { ticketId, verifyUrl, passUrl, qrImageUrl }
}

async function generateQrAttachment(ticketId: string, verifyUrl: string) {
  try {
    const buffer = await QRCode.toBuffer(verifyUrl, {
      type: 'png',
      width: 420,
      margin: 2,
      color: {
        dark: '#1C1712',
        light: '#FFFFFF',
      },
    })
    return {
      filename: `Pass-QR-${ticketId}.png`,
      content: buffer,
      contentType: 'image/png',
      contentId: 'pass-qr',
    }
  } catch (err) {
    console.warn(`[EMAIL] Failed to generate QR PNG buffer for ${ticketId}:`, err)
    return null
  }
}

function renderAdminEmailHtml(data: ApplicationPayload) {
  const isBwc = isBwcType(data)
  const isChristmas = isChristmasTownType(data)
  const isFamily = isFamilyPassType(data)
  const isSchool = isSchoolType(data)
  const isActivity = isActivityType(data)
  const isVisitor = isVisitorType(data)
  const { ticketId, verifyUrl, qrImageUrl } = getTicketDetails(data)

  const subjectTitle = isBwc
    ? `New Brahmaputra Winter Carnival Registration (${data.category || data.kitchen_type})`
    : isChristmas
    ? (data.source?.includes('family') ? 'New Christmas Town Family Pass' : 'New Christmas Town Contest Entry')
    : isFamily
    ? 'New Family Pass Registration'
    : isSchool
    ? 'New School Registration'
    : isActivity
    ? 'New Activity Registration'
    : isVisitor
    ? 'New Festival Alert Signup'
    : 'New Stall Application'

  const waLink = `https://wa.me/91${data.whatsapp_number}?text=${encodeURIComponent(
    `Hi ${data.contact_name}, contacting you regarding your ${subjectTitle} (${ticketId}) for ${data.brand_name}.`
  )}`

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8F5F0; margin: 0; padding: 24px; color: #2A1320; }
    .card { background-color: #FFFFFF; border-radius: 12px; border: 1px solid #EADDD3; max-width: 620px; margin: 0 auto; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .header { background-color: ${isChristmas ? '#D7102E' : '#B3122A'}; color: #FFFFFF; padding: 24px; text-align: center; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 700; }
    .header p { margin: 6px 0 0; opacity: 0.9; font-size: 14px; }
    .content { padding: 24px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 600; background-color: #FFF3D6; color: #9A6700; margin-bottom: 16px; }
    .field-row { display: flex; padding: 10px 0; border-bottom: 1px solid #F1E9E3; font-size: 14px; }
    .field-label { width: 38%; font-weight: 600; color: #6B5560; }
    .field-value { width: 62%; font-weight: 500; color: #2A1320; word-break: break-word; }
    .actions { margin-top: 24px; text-align: center; }
    .btn { display: inline-block; background-color: #1F9D55; color: #FFFFFF !important; text-decoration: none; font-weight: 600; padding: 12px 24px; border-radius: 8px; font-size: 15px; }
    .footer { text-align: center; padding: 16px 24px; font-size: 12px; color: #8C7882; background-color: #FFFBF4; border-top: 1px solid #EADDD3; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>${subjectTitle}</h1>
      <p>City Mela • Admin Alert</p>
    </div>
    <div class="content">
      <div style="text-align: center;">
        <span class="badge">Ticket ID: ${escapeHtml(ticketId)}</span>
      </div>

      <div class="field-row">
        <div class="field-label">Ticket / Pass ID</div>
        <div class="field-value"><strong>${escapeHtml(ticketId)}</strong></div>
      </div>
      <div class="field-row">
        <div class="field-label">${isFamily || isVisitor || isChristmas ? 'Applicant Name' : 'Brand / Business'}</div>
        <div class="field-value"><strong>${escapeHtml(data.brand_name)}</strong></div>
      </div>
      <div class="field-row">
        <div class="field-label">Contact Person</div>
        <div class="field-value">${escapeHtml(data.contact_name)}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Email Address</div>
        <div class="field-value">${data.email ? `<a href="mailto:${escapeHtml(data.email)}" style="color: #B3122A;">${escapeHtml(data.email)}</a>` : '<em>Not provided</em>'}</div>
      </div>
      <div class="field-row">
        <div class="field-label">WhatsApp Number</div>
        <div class="field-value">+91 ${escapeHtml(data.whatsapp_number)}</div>
      </div>
      ${data.instagram_handle ? `
      <div class="field-row">
        <div class="field-label">Instagram</div>
        <div class="field-value">${escapeHtml(data.instagram_handle)}</div>
      </div>` : ''}
      <div class="field-row">
        <div class="field-label">Type / Tier</div>
        <div class="field-value">${escapeHtml(data.stall_tier || data.kitchen_type)}</div>
      </div>
      <div class="field-row">
        <div class="field-label">Category / Detail</div>
        <div class="field-value">${escapeHtml(data.category)}</div>
      </div>
      <div class="field-row">
        <div class="field-label">${isFamily || isChristmas ? 'Pass Items' : isActivity ? 'Participant Details' : 'Details / Dishes'}</div>
        <div class="field-value">${escapeHtml(data.hero_dishes)}</div>
      </div>
      ${data.location_area ? `
      <div class="field-row">
        <div class="field-label">${isFamily || isActivity || isChristmas ? 'Area / Location' : 'Location'}</div>
        <div class="field-value">${escapeHtml(data.location_area)}</div>
      </div>` : ''}
      ${data.additional_notes ? `
      <div class="field-row">
        <div class="field-label">Notes</div>
        <div class="field-value">${escapeHtml(data.additional_notes)}</div>
      </div>` : ''}
      <div class="field-row">
        <div class="field-label">Source</div>
        <div class="field-value">${escapeHtml(data.source || 'direct')}</div>
      </div>

      <!-- Quick QR link for admin -->
      <div style="text-align: center; margin-top: 20px; padding: 12px; background: #FFFBF4; border-radius: 8px;">
        <span style="font-size: 12px; color: #6B5560;">Gate Verification URL: </span>
        <a href="${verifyUrl}" target="_blank" style="font-size: 13px; font-weight: 700; color: #B3122A;">${verifyUrl}</a>
      </div>

      <div class="actions">
        <a href="${waLink}" class="btn" target="_blank">Connect via WhatsApp</a>
      </div>
    </div>
    <div class="footer">
      Received on ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
    </div>
  </div>
</body>
</html>
  `
}

function renderChristmasTownEmailHtml(data: ApplicationPayload, qrSrc?: string) {
  const { ticketId, qrImageUrl } = getTicketDetails(data)
  const resolvedQrSrc = qrSrc || qrImageUrl
  const isFamily = data.source?.includes('family') || data.kitchen_type?.includes('Pass')
  const passBadge = isFamily ? 'CHRISTMAS TOWN FAMILY PASS' : 'CHRISTMAS TOWN CONTEST PASS'
  const passCategory = data.stall_tier || data.category || 'Free Family Pass'
  const helplineNumber = '919181051445'
  const waHelpLink = `https://wa.me/${helplineNumber}?text=${encodeURIComponent(
    `Hi Christmas Town Team, I have a question regarding my pass ${ticketId} for ${data.contact_name}.`
  )}`

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="dark light">
  <title>Your Christmas Town Pass — ${escapeHtml(ticketId)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #141210; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #f5f5f4;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #141210; padding: 32px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #1E1715; border: 1px solid #3d2624; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.6);">
          
          <!-- Maroon Glow Bar -->
          <tr>
            <td style="height: 5px; background: linear-gradient(90deg, #D7102E, #FFE45C, #D7102E); line-height: 5px; font-size: 0;">&nbsp;</td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding: 32px 28px 20px; text-align: center; background: radial-gradient(circle at top, #3A1015 0%, #1E1715 100%);">
              <div style="display: inline-block; padding: 5px 14px; border-radius: 999px; background-color: rgba(215, 16, 46, 0.2); border: 1px solid rgba(215, 16, 46, 0.45); font-size: 11px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; color: #FFE45C; margin-bottom: 12px;">
                🎄 CITY MELA PRESENTS &bull; CHRISTMAS TOWN 2026
              </div>
              <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff; line-height: 1.2;">
                Snow Comes to Guwahati ❄️
              </h1>
              <p style="margin: 8px 0 0; font-size: 14px; color: #F3E6D6; font-weight: 500;">
                Your Official Digital Pass is Confirmed!
              </p>
            </td>
          </tr>

          <!-- Pass Card -->
          <tr>
            <td style="padding: 0 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background: linear-gradient(180deg, #241417 0%, #1A0D0F 100%); border: 1px solid #4D1920; border-radius: 20px; overflow: hidden;">
                
                <!-- Ticket Header Strip -->
                <tr>
                  <td style="padding: 16px 20px; background-color: #2F0E13; border-bottom: 1px solid #4A161E; text-align: center;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="left" style="font-size: 11px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; color: #FFE45C;">
                          ${passBadge}
                        </td>
                        <td align="right" style="font-size: 11px; font-weight: 700; color: #33D1A0;">
                          &bull; VERIFIED ENTRY
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- QR Code & Attendee Hero -->
                <tr>
                  <td style="padding: 28px 24px 20px; text-align: center;">
                    <div style="display: inline-block; padding: 12px; background-color: #ffffff; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border: 3px solid #D7102E;">
                      <img src="${resolvedQrSrc}" alt="Pass QR Code" width="190" height="190" style="display: block; border-radius: 6px;" />
                    </div>

                    <div style="margin-top: 18px;">
                      <span style="display: inline-block; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 22px; font-weight: 900; letter-spacing: 3px; color: #FFE45C; background: rgba(255, 228, 92, 0.1); padding: 6px 18px; border-radius: 8px; border: 1px dashed rgba(255, 228, 92, 0.4);">
                        ${escapeHtml(ticketId)}
                      </span>
                    </div>

                    <div style="margin-top: 14px; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.3px;">
                      ${escapeHtml(data.contact_name)}
                    </div>
                    <div style="margin-top: 4px; font-size: 13px; font-weight: 700; color: #FFE45C; text-transform: uppercase; letter-spacing: 1px;">
                      ${escapeHtml(passCategory)}
                    </div>
                  </td>
                </tr>

                <!-- Perforation Line -->
                <tr>
                  <td style="padding: 0 16px;">
                    <div style="border-top: 2px dashed #4D1920; height: 1px; line-height: 1px; font-size: 0;">&nbsp;</div>
                  </td>
                </tr>

                <!-- Pass Details Grid -->
                <tr>
                  <td style="padding: 20px 24px;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #A67C82;">DATES</div>
                          <div style="font-size: 13px; font-weight: 700; color: #FFF7F2; margin-top: 3px;">23 &ndash; 27 Dec 2026</div>
                          <div style="font-size: 11px; color: #D4B0B6;">4:00 PM &ndash; 10:00 PM</div>
                        </td>
                        <td width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #A67C82;">VENUE</div>
                          <div style="font-size: 13px; font-weight: 700; color: #FFF7F2; margin-top: 3px;">Sati Radhika Shanti Udyan</div>
                          <div style="font-size: 11px; color: #D4B0B6;">Uzan Bazar riverfront, Guwahati</div>
                        </td>
                      </tr>
                      <tr>
                        <td width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #A67C82;">REGISTERED WHATSAPP</div>
                          <div style="font-size: 13px; font-weight: 700; color: #FFF7F2; margin-top: 3px; font-family: monospace;">+91 ${escapeHtml(data.whatsapp_number)}</div>
                        </td>
                        <td width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #A67C82;">LOCATION / AREA</div>
                          <div style="font-size: 13px; font-weight: 700; color: #FFF7F2; margin-top: 3px;">${escapeHtml(data.location_area || 'Guwahati')}</div>
                        </td>
                      </tr>
                      ${data.hero_dishes ? `
                      <tr>
                        <td colspan="2" valign="top" style="padding-top: 4px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #A67C82;">PASS INCLUSIONS</div>
                          <div style="font-size: 12px; font-weight: 600; color: #FFE45C; margin-top: 4px; background: rgba(255, 228, 92, 0.08); padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(255, 228, 92, 0.25);">
                            ${escapeHtml(data.hero_dishes)}
                          </div>
                        </td>
                      </tr>
                      ` : ''}
                    </table>
                  </td>
                </tr>

                <!-- Fast Gate Scan Tip -->
                <tr>
                  <td style="padding: 14px 20px; background-color: rgba(215, 16, 46, 0.12); border-top: 1px solid #4A161E; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #FFF7F2; line-height: 1.5;">
                      ❄️ <strong style="color: #FFE45C;">Snowfalls at 6:00 PM &amp; 8:00 PM daily!</strong> Present this QR code on your phone screen at the riverfront entrance for instant gate check-in. No printout required!
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Highlights Strip -->
          <tr>
            <td style="padding: 24px 24px 8px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #170E10; border: 1px solid #361418; border-radius: 14px; padding: 16px;">
                <tr>
                  <td style="font-size: 12px; color: #D4B0B6; line-height: 1.6;">
                    <strong style="color: #ffffff; font-size: 13px;">What to Expect at Christmas Town:</strong><br/>
                    &bull; ❄️ Guaranteed Snowfall every evening by the Brahmaputra<br/>
                    &bull; 🎄 40-ft Great Christmas Tree Lighting Ceremony<br/>
                    &bull; 🎅 Santa&apos;s Grotto, Live Riverfront Carols &amp; Winter Food<br/>
                    &bull; 🎨 Open Mic, Art Contests &amp; Festive Family Stalls
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- WhatsApp Concierge Button -->
          <tr>
            <td style="padding: 16px 24px 24px; text-align: center;">
              <a href="${waHelpLink}" target="_blank" style="display: inline-block; background-color: #1F8F55; color: #ffffff !important; text-decoration: none; font-size: 13px; font-weight: 800; padding: 12px 28px; border-radius: 999px; box-shadow: 0 4px 14px rgba(31, 143, 85, 0.35);">
                💬 Need Help? Chat with Christmas Town Team on WhatsApp
              </a>
              <p style="margin: 12px 0 0; font-size: 12px; color: #A67C82;">
                You can also reply directly to this email with any queries.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 24px; background-color: #10080A; border-top: 1px solid #280E12; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #8C6A6E; line-height: 1.5;">
                City Mela presents Christmas Town 2026 &bull; Sati Radhika Shanti Udyan, Uzan Bazar riverfront, Guwahati<br/>
                Sent with festive warmth via City Mela &bull; <a href="https://citymela.space" style="color: #FFE45C; text-decoration: none;">www.citymela.space</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `
}

function renderBwcEmailHtml(data: ApplicationPayload) {
  const { ticketId, qrImageUrl } = getTicketDetails(data)
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://citymela.space'
  const passUrl = `${baseUrl}/pass/${encodeURIComponent(ticketId)}`
  const isFamily = data.source === 'bwc-pass' || data.category?.includes('Family Pass')
  const passBadge = isFamily ? 'Entry Pass' : 'Registration Confirmation'
  const passCategory = data.category?.replace(/^BWC\s*-\s*/, '') || data.stall_tier || 'Family Pass'
  const helplineNumber = data.source === 'bwc-brand' ? '919051116151' : '919181051445'
  const helplineDisplay = data.source === 'bwc-brand' ? '+91 90511 16151' : '+91 91810 51445'
  const waHelpLink = `https://wa.me/${helplineNumber}?text=${encodeURIComponent(
    `Hi City Mela Team, here is my Brahmaputra Winter Carnival pass ${ticketId} for ${data.contact_name}.`
  )}`
  const firstName = (data.contact_name || 'there').trim().split(/\s+/)[0]

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>Brahmaputra Winter Carnival Pass (${escapeHtml(ticketId)})</title>
  <style>
    @media only screen and (max-width: 600px) {
      .outer-pad { padding: 14px 8px !important; }
      .header-pad { padding: 20px 16px !important; }
      .body-pad { padding: 18px 14px !important; }
      .ticket-pad { padding: 20px 14px 16px !important; }
      .stack-col { display: block !important; width: 100% !important; padding-bottom: 12px !important; }
      .hero-title { font-size: 22px !important; }
      .btn-full { display: block !important; width: 100% !important; box-sizing: border-box !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF6EE; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1C1712;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" class="outer-pad" style="background-color: #FAF6EE; padding: 24px 14px;">
    <tr>
      <td align="center">
        <!-- Main Website-Themed Paper Container -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; background-color: #FFFFFF; border: 2px solid #1C1712; border-radius: 16px; overflow: hidden;">

          <!-- Top Muga Gold Accent Strip -->
          <tr>
            <td style="height: 6px; background-color: #B8862B; line-height: 6px; font-size: 0;">&nbsp;</td>
          </tr>

          <!-- Muga Gold Header -->
          <tr>
            <td class="header-pad" style="padding: 22px 24px; text-align: left; background-color: #A8741A; border-bottom: 2px solid #1C1712;">
              <p style="margin: 0 0 6px; font-size: 12px; font-weight: 700; color: #FAF6EE;">
                Brahmaputra Winter Carnival &bull; 28 Dec 2026 &ndash; 3 Jan 2027
              </p>
              <h1 class="hero-title" style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.4px; color: #FFFFFF; line-height: 1.2;">
                Your Digital Pass is Ready
              </h1>
            </td>
          </tr>

          <!-- Personal Greeting (drives Primary/Updates inbox snippet) -->
          <tr>
            <td class="body-pad" style="padding: 20px 22px 0;">
              <p style="margin: 0 0 8px; font-size: 15px; line-height: 1.55; color: #1C1712;">
                Hi ${escapeHtml(firstName)},
              </p>
              <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #3F372E;">
                Thank you for registering for <strong>Brahmaputra Winter Carnival</strong>. Your registration ID is <strong>${escapeHtml(ticketId)}</strong> and your entry QR pass is attached below.
              </p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td class="body-pad" style="padding: 18px 22px 24px;">
              <!-- Inner Cream Ticket Stub -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FAF6EE; border: 2px solid #1C1712; border-radius: 14px; overflow: hidden;">
                
                <!-- Ticket Top Strip -->
                <tr>
                  <td style="padding: 11px 18px; background-color: #F3EBDB; border-bottom: 1.5px solid #1C1712;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="left" style="font-size: 12px; font-weight: 800; color: #7E560F;">
                          ${escapeHtml(passBadge)}
                        </td>
                        <td align="right" style="font-size: 12px; font-weight: 800; color: #1F7A4D; white-space: nowrap;">
                          Pass ID: ${escapeHtml(ticketId)}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- QR & Holder Block -->
                <tr>
                  <td class="ticket-pad" style="padding: 22px 20px 18px; text-align: center;">
                    <div style="display: inline-block; padding: 12px; background-color: #FFFFFF; border-radius: 12px; border: 2px solid #1C1712;">
                      <img src="${qrImageUrl}" alt="Pass QR Code" width="176" height="176" style="display: block; border-radius: 4px;" />
                    </div>

                    <div style="margin-top: 14px; font-size: 20px; font-weight: 800; color: #1C1712; letter-spacing: -0.2px;">
                      ${escapeHtml(data.contact_name)}
                    </div>
                    <div style="margin-top: 4px; font-size: 13px; font-weight: 700; color: #A8741A;">
                      ${escapeHtml(passCategory)}
                    </div>
                  </td>
                </tr>

                <!-- Dashed Divider -->
                <tr>
                  <td style="padding: 0 18px;">
                    <div style="border-top: 2px dashed #B8862B; height: 1px; line-height: 1px; font-size: 0;">&nbsp;</div>
                  </td>
                </tr>

                <!-- Responsive Details Grid -->
                <tr>
                  <td style="padding: 18px 20px;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td class="stack-col" width="50%" valign="top" style="padding-bottom: 14px; padding-right: 10px;">
                          <div style="font-size: 11px; font-weight: 700; color: #7E560F;">Dates</div>
                          <div style="font-size: 14px; font-weight: 700; color: #1C1712; margin-top: 3px;">28 Dec 2026 &ndash; 3 Jan 2027</div>
                        </td>
                        <td class="stack-col" width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 11px; font-weight: 700; color: #7E560F;">Venue</div>
                          <div style="font-size: 14px; font-weight: 700; color: #1C1712; margin-top: 3px;">Sati Radhika Shanti Udyan</div>
                          <div style="font-size: 12px; color: #5A5045;">Uzan Bazar Riverfront, Guwahati</div>
                        </td>
                      </tr>
                      <tr>
                        <td class="stack-col" width="50%" valign="top" style="padding-bottom: 14px; padding-right: 10px;">
                          <div style="font-size: 11px; font-weight: 700; color: #7E560F;">Phone / WhatsApp</div>
                          <div style="font-size: 14px; font-weight: 700; color: #1C1712; margin-top: 3px;">
                            <a href="tel:+91${escapeHtml(data.whatsapp_number)}" style="color: #1C1712 !important; text-decoration: none;">+91 ${escapeHtml(data.whatsapp_number)}</a>
                          </div>
                        </td>
                        <td class="stack-col" width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 11px; font-weight: 700; color: #7E560F;">Area / City</div>
                          <div style="font-size: 14px; font-weight: 700; color: #1C1712; margin-top: 3px;">${escapeHtml(data.location_area || 'Guwahati')}</div>
                        </td>
                      </tr>
                      ${data.hero_dishes ? `
                      <tr>
                        <td colspan="2" valign="top" style="padding-top: 4px;">
                          <div style="font-size: 11px; font-weight: 700; color: #7E560F;">Registration Details</div>
                          <div style="font-size: 13px; font-weight: 600; color: #1C1712; margin-top: 6px; background-color: #FFFFFF; padding: 10px 12px; border-radius: 8px; border: 1.5px solid #D9C8B0; line-height: 1.5;">
                            ${escapeHtml(data.hero_dishes)}
                          </div>
                        </td>
                      </tr>
                      ` : ''}
                    </table>
                  </td>
                </tr>

                <!-- Entry Instruction Note -->
                <tr>
                  <td style="padding: 12px 18px; background-color: #F3EBDB; border-top: 1.5px solid #B8862B;">
                    ${isFamily ? `
                    <p style="margin: 0; font-size: 12px; color: #1C1712; line-height: 1.55;">
                      Please note that park tickets are mandatory as per park rules... The family pass gives you access to all free services at the carnival and qualifies you for a lucky draw.
                    </p>
                    <p style="margin: 6px 0 0; font-size: 12px; font-weight: 700; color: #1C1712; line-height: 1.55;">
                      Please Show this QR Code at the Lucky Draw Desk
                    </p>
                    ` : `
                    <p style="margin: 0; font-size: 12px; color: #1C1712; line-height: 1.55;">
                      Please note that park tickets are mandatory as per park rules. Please show this QR code at the venue gate on your phone for quick check-in.
                    </p>
                    `}
                  </td>
                </tr>
              </table>

              <!-- Single Clear Pass Link -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 18px;">
                <tr>
                  <td align="center">
                    <a href="${passUrl}" target="_blank" class="btn-full" style="display: inline-block; background-color: #A8741A; color: #FFFFFF !important; text-decoration: none; font-size: 13px; font-weight: 700; padding: 12px 24px; border-radius: 8px; border: 2px solid #1C1712;">
                      Open Pass in Browser
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 18px 0 0; font-size: 13px; color: #5A5045; line-height: 1.6;">
                Have a question or need to update your registration? Reply directly to this email or reach us on <a href="${waHelpLink}" target="_blank" style="color: #1F7A4D; font-weight: 700; text-decoration: underline;">WhatsApp (${helplineDisplay})</a>.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 16px 22px; background-color: #F3EBDB; border-top: 1.5px solid #D9C8B0;">
              <p style="margin: 0; font-size: 12px; color: #5A5045; line-height: 1.55;">
                Warm regards,<br/>
                <strong style="color: #1C1712;">City Mela Team</strong> &bull; Brahmaputra Winter Carnival, Guwahati
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `
}

function renderBwcEmailText(data: ApplicationPayload): string {
  const { ticketId, passUrl } = getTicketDetails(data)
  const isFamily = data.source === 'bwc-pass' || data.category?.includes('Family Pass')
  const passCategory = data.category?.replace(/^BWC\s*-\s*/, '') || data.stall_tier || 'Family Pass'
  const helplineDisplay = data.source === 'bwc-brand' ? '+91 90511 16151' : '+91 91810 51445'
  const firstName = (data.contact_name || 'there').trim().split(/\s+/)[0]

  const entryNote = isFamily
    ? [
        'Please note that park tickets are mandatory as per park rules... The family pass gives you access to all free services at the carnival and qualifies you for a lucky draw.',
        'Please Show this QR Code at the Lucky Draw Desk',
      ]
    : [
        'Please note that park tickets are mandatory as per park rules. Please show this QR pass at the venue gate on your phone for quick check-in.',
      ]

  return [
    `Hi ${firstName},`,
    '',
    `Thank you for registering for Brahmaputra Winter Carnival. Your registration ID is ${ticketId}.`,
    '',
    `Holder: ${data.contact_name}`,
    `Category: ${passCategory}`,
    `Dates: 28 Dec 2026 - 3 Jan 2027`,
    `Venue: Sati Radhika Shanti Udyan, Uzan Bazar Riverfront, Guwahati`,
    `Phone / WhatsApp: +91 ${data.whatsapp_number}`,
    `Area / City: ${data.location_area || 'Guwahati'}`,
    data.hero_dishes ? `Details: ${data.hero_dishes}` : '',
    '',
    `View your QR pass: ${passUrl}`,
    '',
    ...entryNote,
    `If you have any questions, reply to this email or message us on WhatsApp at ${helplineDisplay}.`,
    '',
    `Warm regards,`,
    `City Mela Team`,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n')
}

function renderCustomerEmailHtml(data: ApplicationPayload, qrSrc?: string) {
  if (isBwcType(data)) {
    return renderBwcEmailHtml(data)
  }
  if (isChristmasTownType(data)) {
    return renderChristmasTownEmailHtml(data, qrSrc)
  }

  const isFamily = isFamilyPassType(data)
  const isSchool = isSchoolType(data)
  const isActivity = isActivityType(data)
  const isVisitor = isVisitorType(data)
  const { ticketId, qrImageUrl } = getTicketDetails(data)
  const resolvedQrSrc = qrSrc || qrImageUrl

  const helplineNumber = '919181051445'
  const waHelpLink = `https://wa.me/${helplineNumber}?text=${encodeURIComponent(
    `Hi City Mela Team, I have a question regarding my pass ${ticketId} for ${data.contact_name}.`
  )}`

  const passBadge = isFamily
    ? 'FAMILY ADMISSION PASS'
    : isSchool
    ? 'SCHOOL CHAMPIONSHIP PASS'
    : isActivity
    ? 'ACTIVITY PARTICIPANT PASS'
    : isVisitor
    ? 'VIP FESTIVAL PASS'
    : 'OFFICIAL STALL PASS'

  const passCategory = data.stall_tier || data.category || 'General Admission'

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="dark light">
  <title>Your Festival Pass — ${escapeHtml(ticketId)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0c0a09; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #f5f5f4;">
  <!-- Email Wrapper -->
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #0c0a09; padding: 32px 12px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #171412; border: 1px solid #2e2824; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.6);">
          
          <!-- Gold Top Glow Bar -->
          <tr>
            <td style="height: 4px; background: linear-gradient(90deg, #d97706, #FFD400, #f59e0b, #d97706); line-height: 4px; font-size: 0;">&nbsp;</td>
          </tr>

          <!-- Festival Header -->
          <tr>
            <td style="padding: 32px 28px 20px; text-align: center;">
              <div style="display: inline-block; padding: 4px 14px; border-radius: 999px; background-color: rgba(255, 212, 0, 0.12); border: 1px solid rgba(255, 212, 0, 0.35); font-size: 10px; font-weight: 800; letter-spacing: 2.5px; text-transform: uppercase; color: #FFD400; margin-bottom: 12px;">
                LITTLE GUWAHATI FESTIVAL &bull; PET PUJA 2026
              </div>
              <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff; line-height: 1.2;">
                Your Official Digital Pass
              </h1>
              <p style="margin: 8px 0 0; font-size: 13px; color: #a8a29e; font-weight: 500;">
                Confirmed &bull; Ready for Instant Gate Check-In
              </p>
            </td>
          </tr>

          <!-- Ticket Stub (Luxury VIP Pass Card) -->
          <tr>
            <td style="padding: 0 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background: linear-gradient(180deg, #1f1a17 0%, #171311 100%); border: 1px solid #3d332c; border-radius: 20px; overflow: hidden; box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);">
                
                <!-- Ticket Header Strip -->
                <tr>
                  <td style="padding: 16px 20px; background-color: #241e1a; border-bottom: 1px solid #362c26; text-align: center;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="left" style="font-size: 10px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; color: #FFD400;">
                          ${passBadge}
                        </td>
                        <td align="right" style="font-size: 11px; font-weight: 700; color: #22c55e;">
                          &bull; VERIFIED ENTRY
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- QR Code & Attendee Hero -->
                <tr>
                  <td style="padding: 28px 24px 20px; text-align: center;">
                    <!-- QR Frame -->
                    <div style="display: inline-block; padding: 12px; background-color: #ffffff; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border: 3px solid #FFD400;">
                      <img src="${resolvedQrSrc}" alt="Pass QR Code" width="190" height="190" style="display: block; border-radius: 6px;" />
                    </div>

                    <!-- Pass ID Display -->
                    <div style="margin-top: 18px;">
                      <span style="display: inline-block; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 22px; font-weight: 900; letter-spacing: 3px; color: #FFD400; background: rgba(255, 212, 0, 0.08); padding: 6px 18px; border-radius: 8px; border: 1px dashed rgba(255, 212, 0, 0.4);">
                        ${escapeHtml(ticketId)}
                      </span>
                    </div>

                    <!-- Attendee Name -->
                    <div style="margin-top: 14px; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.3px;">
                      ${escapeHtml(data.contact_name)}
                    </div>
                    <div style="margin-top: 4px; font-size: 13px; font-weight: 700; color: #f59e0b; text-transform: uppercase; letter-spacing: 1px;">
                      ${escapeHtml(passCategory)}
                    </div>
                  </td>
                </tr>

                <!-- Perforation Line -->
                <tr>
                  <td style="padding: 0 16px;">
                    <div style="border-top: 2px dashed #3a3029; height: 1px; line-height: 1px; font-size: 0;">&nbsp;</div>
                  </td>
                </tr>

                <!-- Pass Details Grid -->
                <tr>
                  <td style="padding: 20px 24px;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #78716c;">DATES</div>
                          <div style="font-size: 13px; font-weight: 700; color: #f5f5f4; margin-top: 3px;">14 &ndash; 15 Nov 2026</div>
                          <div style="font-size: 11px; color: #a8a29e;">11:00 AM &ndash; 9:00 PM</div>
                        </td>
                        <td width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #78716c;">VENUE</div>
                          <div style="font-size: 13px; font-weight: 700; color: #f5f5f4; margin-top: 3px;">Brahmaputra Riverfront</div>
                          <div style="font-size: 11px; color: #a8a29e;">Guwahati, Assam</div>
                        </td>
                      </tr>
                      <tr>
                        <td width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #78716c;">REGISTERED WHATSAPP</div>
                          <div style="font-size: 13px; font-weight: 700; color: #f5f5f4; margin-top: 3px; font-family: monospace;">+91 ${escapeHtml(data.whatsapp_number)}</div>
                        </td>
                        <td width="50%" valign="top" style="padding-bottom: 14px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #78716c;">${data.location_area ? 'SCHOOL / CITY' : 'ADMIT'}</div>
                          <div style="font-size: 13px; font-weight: 700; color: #f5f5f4; margin-top: 3px;">${escapeHtml(data.location_area || '1 Pass (Full Access)')}</div>
                        </td>
                      </tr>
                      ${data.hero_dishes ? `
                      <tr>
                        <td colspan="2" valign="top" style="padding-top: 4px;">
                          <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #78716c;">PASS INCLUSIONS</div>
                          <div style="font-size: 12px; font-weight: 600; color: #fef08a; margin-top: 4px; background: rgba(254, 240, 138, 0.08); padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(254, 240, 138, 0.2);">
                            ${escapeHtml(data.hero_dishes)}
                          </div>
                        </td>
                      </tr>
                      ` : ''}
                    </table>
                  </td>
                </tr>

                <!-- Fast Gate Scan Tip -->
                <tr>
                  <td style="padding: 14px 20px; background-color: rgba(255, 212, 0, 0.05); border-top: 1px solid #362c26; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #d6d3d1; line-height: 1.5;">
                      📲 <strong style="color: #FFD400;">Entrance Gate Tip:</strong> Present this QR code on your phone screen to our gate volunteers for rapid verification. No paper printout required!
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Festival Highlights Strip -->
          <tr>
            <td style="padding: 24px 24px 8px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #12100e; border: 1px solid #29231f; border-radius: 14px; padding: 16px;">
                <tr>
                  <td style="font-size: 12px; color: #a8a29e; line-height: 1.6;">
                    <strong style="color: #ffffff; font-size: 13px;">What to Expect at Little Guwahati Festival:</strong><br/>
                    &bull; 🎪 50+ Curated Stalls &bull; 🐾 Pet Puja Blessings &amp; Adoption<br/>
                    &bull; 🎨 Open Mic &amp; Art Contests &bull; 🍔 Guwahati Street Food Trail<br/>
                    &bull; 🎁 Hourly Lucky Draws &amp; Family Games
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- WhatsApp Concierge Button -->
          <tr>
            <td style="padding: 16px 24px 24px; text-align: center;">
              <a href="${waHelpLink}" target="_blank" style="display: inline-block; background-color: #1F9D55; color: #ffffff !important; text-decoration: none; font-size: 13px; font-weight: 800; padding: 12px 28px; border-radius: 999px; box-shadow: 0 4px 14px rgba(31, 157, 85, 0.35);">
                💬 Need Help? Chat with Festival Team on WhatsApp
              </a>
              <p style="margin: 12px 0 0; font-size: 12px; color: #78716c;">
                You can also reply directly to this email with any questions.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 24px; background-color: #110e0d; border-top: 1px solid #241e1b; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #78716c; line-height: 1.5;">
                Little Guwahati Festival & Pet Puja 2026 &bull; Brahmaputra Riverfront, Guwahati<br/>
                Pass issued to <strong style="color: #a8a29e;">${escapeHtml(data.email || data.contact_name)}</strong> &bull; Ticket ID: <strong style="color: #FFD400;">${escapeHtml(ticketId)}</strong>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export type EmailSendResult = {
  adminSent: boolean
  customerSent: boolean
  adminError?: string
  customerError?: string
}

export type CustomerPassEmailResult = {
  sent: boolean
  to: string
  sentCount: number
  totalCount: number
  subjects: string[]
  error?: string
}

export type CustomEmailPayload = {
  to: string
  subject: string
  message: string
  recipientName?: string
  ticketId?: string
  festivalName?: string
  includePassLink?: boolean
}

export type CustomEmailResult = {
  sent: boolean
  to: string
  resendId?: string
  error?: string
}

export type BwcBriefingEmailPayload = {
  to: string
  templateKey: BwcBriefingKey
  firstName?: string
  registrationId?: string
  subject?: string
  deliveryStyle?: BwcBriefingDeliveryStyle
}

export type BwcBriefingEmailResult = {
  sent: boolean
  to: string
  subject: string
  templateKey: BwcBriefingKey
  resendId?: string
  error?: string
}

function getCustomerEmailSubject(data: ApplicationPayload, ticketId: string): string {
  const isBwc = isBwcType(data)
  const isChristmas = isChristmasTownType(data)
  const isFamily = isFamilyPassType(data)
  const isSchool = isSchoolType(data)
  const isActivity = isActivityType(data)
  const isVisitor = isVisitorType(data)

  return isBwc
    ? `Brahmaputra Winter Carnival Pass (${ticketId})`
    : isChristmas
    ? `🎄 Your Christmas Town Pass [${ticketId}] — City Mela 2026`
    : isFamily
    ? `🎟️ Your Event Pass [${ticketId}] — City Mela 2026`
    : isSchool
    ? `🏫 School Championship Registration Confirmed [${ticketId}] — City Mela 2026`
    : isActivity
    ? `🎨 Activity Pass Confirmed [${ticketId}] — Little Guwahati Festival`
    : isVisitor
    ? `🔔 Welcome to City Mela Festival Updates!`
    : `Application Received [${ticketId}]: Welcome to Pet Puja 2026! 🎉`
}

export async function sendCustomerPassEmail(
  data: ApplicationPayload,
  overrideTo?: string
): Promise<CustomerPassEmailResult> {
  const recipient = (overrideTo || data.email || '').trim()

  if (!resend) {
    return {
      sent: false,
      to: recipient,
      sentCount: 0,
      totalCount: 0,
      subjects: [],
      error: 'RESEND_API_KEY is not configured',
    }
  }

  if (!recipient) {
    return {
      sent: false,
      to: '',
      sentCount: 0,
      totalCount: 0,
      subjects: [],
      error: 'No customer email provided',
    }
  }

  const { FROM_EMAIL, ADMIN_EMAIL } = getEmailConfig()
  const isBwc = isBwcType(data)
  const { ticketId, verifyUrl, passUrl, qrImageUrl } = getTicketDetails(data)
  const qrAttachment = await generateQrAttachment(ticketId, verifyUrl)
  const resolvedQrSrc = qrAttachment ? 'cid:pass-qr' : qrImageUrl

  try {
    if (isBwc) {
      const bundle = buildBwcEmailBundle(data, ticketId, passUrl)
      let sentCount = 0
      const errors: string[] = []
      const subjects: string[] = []

      for (let idx = 0; idx < bundle.length; idx++) {
        const item = bundle[idx]
        if (idx > 0) {
          await new Promise((resolve) => setTimeout(resolve, 550))
        }
        const itemHtml = qrAttachment
          ? item.html
          : item.html.replace(/cid:pass-qr/g, qrImageUrl)
        const res = await resend.emails.send({
          from: FROM_EMAIL,
          to: recipient,
          replyTo: ADMIN_EMAIL,
          subject: item.subject,
          text: item.text,
          html: itemHtml,
          attachments: qrAttachment ? [qrAttachment] : undefined,
        })

        if (res.error) {
          console.error(`Resend BWC Email Error (${item.kind}):`, res.error)
          errors.push(`${item.kind}: ${res.error.message}`)
        } else {
          sentCount += 1
          subjects.push(item.subject)
        }
      }

      const errorMsg =
        errors.length > 0 && sentCount === 0
          ? errors.join('; ')
          : errors.length > 0
          ? `Partial send (${sentCount}/${bundle.length}): ${errors.join('; ')}`
          : undefined

      return {
        sent: sentCount > 0,
        to: recipient,
        sentCount,
        totalCount: bundle.length,
        subjects,
        error: errorMsg,
      }
    }

    const customerSubject = getCustomerEmailSubject(data, ticketId)
    const customerResponse = await resend.emails.send({
      from: FROM_EMAIL,
      to: recipient,
      replyTo: ADMIN_EMAIL,
      subject: customerSubject,
      html: renderCustomerEmailHtml(data, resolvedQrSrc),
      attachments: qrAttachment ? [qrAttachment] : undefined,
    })

    if (customerResponse.error) {
      console.error('Resend Customer Email Error:', customerResponse.error)
      return {
        sent: false,
        to: recipient,
        sentCount: 0,
        totalCount: 1,
        subjects: [],
        error: customerResponse.error.message,
      }
    }

    return {
      sent: true,
      to: recipient,
      sentCount: 1,
      totalCount: 1,
      subjects: [customerSubject],
    }
  } catch (err: unknown) {
    console.error('Failed to send customer confirmation email:', err)
    return {
      sent: false,
      to: recipient,
      sentCount: 0,
      totalCount: 1,
      subjects: [],
      error: err instanceof Error ? err.message : 'Unknown error',
    }
  }
}

export async function sendCustomEmail(payload: CustomEmailPayload): Promise<CustomEmailResult> {
  const recipient = (payload.to || '').trim()

  if (!resend) {
    return {
      sent: false,
      to: recipient,
      error: 'RESEND_API_KEY is not configured',
    }
  }

  if (!recipient) {
    return {
      sent: false,
      to: '',
      error: 'Recipient email address is required',
    }
  }

  const subject = (payload.subject || '').trim()
  const rawMessage = (payload.message || '').trim()

  if (!subject || !rawMessage) {
    return {
      sent: false,
      to: recipient,
      error: 'Subject and message are required',
    }
  }

  const { FROM_EMAIL, ADMIN_EMAIL } = getEmailConfig()
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://citymela.space'
  const ticketId = (payload.ticketId || '').trim()
  const passUrl = ticketId ? `${baseUrl}/pass/${encodeURIComponent(ticketId)}` : ''
  const festivalLabel = (payload.festivalName || 'City Mela').trim()
  const greeting = payload.recipientName?.trim()
    ? `Hi ${escapeHtml(payload.recipientName.trim())},`
    : 'Hello,'
  const messageHtml = escapeHtml(rawMessage).replace(/\r?\n/g, '<br/>')

  const passButtonHtml =
    payload.includePassLink && passUrl
      ? `
        <div style="margin-top: 24px; text-align: center;">
          <a href="${passUrl}" target="_blank" style="display: inline-block; background-color: #A8741A; color: #FFFFFF !important; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 26px; border-radius: 999px;">
            View Digital Pass (${escapeHtml(ticketId)})
          </a>
        </div>
      `
      : ''

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #F8F5F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1C1712;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #EADDD3; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06);">
          <tr>
            <td style="padding: 20px 28px; background-color: #1C1712; color: #FFFFFF;">
              <div style="font-size: 11px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: #FFD400;">
                ${escapeHtml(festivalLabel)}
              </div>
              <div style="font-size: 18px; font-weight: 700; margin-top: 4px; color: #FFFFFF;">
                ${escapeHtml(subject)}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px; font-size: 15px; line-height: 1.65; color: #2A1F18;">
              <p style="margin: 0 0 14px; font-weight: 600;">${greeting}</p>
              <div style="margin: 0;">${messageHtml}</div>
              ${passButtonHtml}
              <p style="margin: 28px 0 0; font-size: 13px; color: #6B5560;">
                Warm regards,<br/>
                <strong style="color: #1C1712;">Team City Mela</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 16px 28px; background-color: #FFFBF4; border-top: 1px solid #EADDD3; text-align: center; font-size: 12px; color: #7C6972;">
              Reply directly to this email or WhatsApp us on <a href="https://wa.me/919181051445" style="color: #A8741A; font-weight: 700; text-decoration: none;">+91 91810 51445</a>.
              ${ticketId ? `<br/>Ref / Pass ID: <strong style="color: #1C1712;">${escapeHtml(ticketId)}</strong>` : ''}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `

  const textParts = [
    payload.recipientName?.trim() ? `Hi ${payload.recipientName.trim()},` : 'Hello,',
    '',
    rawMessage,
  ]
  if (payload.includePassLink && passUrl) {
    textParts.push('', `View Digital Pass (${ticketId}): ${passUrl}`)
  }
  textParts.push('', 'Warm regards,', 'Team City Mela', 'WhatsApp: +91 91810 51445')

  try {
    const response = await resend.emails.send({
      from: FROM_EMAIL,
      to: recipient,
      replyTo: ADMIN_EMAIL,
      subject,
      text: textParts.join('\n'),
      html,
    })

    if (response.error) {
      console.error('Resend Custom Email Error:', response.error)
      return {
        sent: false,
        to: recipient,
        error: response.error.message,
      }
    }

    return {
      sent: true,
      to: recipient,
      resendId: response.data?.id,
    }
  } catch (err: unknown) {
    console.error('Failed to send custom email:', err)
    return {
      sent: false,
      to: recipient,
      error: err instanceof Error ? err.message : 'Unknown error',
    }
  }
}

export async function sendBwcBriefingEmail(
  payload: BwcBriefingEmailPayload
): Promise<BwcBriefingEmailResult> {
  const recipient = (payload.to || '').trim()
  const rendered = renderBwcBriefingEmail({
    key: payload.templateKey,
    firstName: payload.firstName,
    registrationId: payload.registrationId,
    subjectOverride: payload.subject,
    deliveryStyle: payload.deliveryStyle,
  })

  if (!resend) {
    return {
      sent: false,
      to: recipient,
      subject: rendered.subject,
      templateKey: rendered.key,
      error: 'RESEND_API_KEY is not configured',
    }
  }

  if (!recipient) {
    return {
      sent: false,
      to: '',
      subject: rendered.subject,
      templateKey: rendered.key,
      error: 'Recipient email address is required',
    }
  }

  const { FROM_EMAIL, ADMIN_EMAIL } = getEmailConfig()

  try {
    const response = await resend.emails.send({
      from: FROM_EMAIL,
      to: recipient,
      replyTo: ADMIN_EMAIL,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    })

    if (response.error) {
      console.error(`Resend BWC Briefing Error (${rendered.key}):`, response.error)
      return {
        sent: false,
        to: recipient,
        subject: rendered.subject,
        templateKey: rendered.key,
        error: response.error.message,
      }
    }

    return {
      sent: true,
      to: recipient,
      subject: rendered.subject,
      templateKey: rendered.key,
      resendId: response.data?.id,
    }
  } catch (err: unknown) {
    console.error('Failed to send BWC briefing email:', err)
    return {
      sent: false,
      to: recipient,
      subject: rendered.subject,
      templateKey: rendered.key,
      error: err instanceof Error ? err.message : 'Unknown error',
    }
  }
}

export async function sendApplicationEmails(data: ApplicationPayload): Promise<EmailSendResult> {
  const result: EmailSendResult = {
    adminSent: false,
    customerSent: false,
  }

  if (!resend) {
    console.warn(
      'Resend is not initialized. Please set RESEND_API_KEY in environment variables to enable email notifications.'
    )
    result.adminError = 'RESEND_API_KEY is not configured'
    result.customerError = 'RESEND_API_KEY is not configured'
    return result
  }

  // Read config at call time (not module load) for production safety
  const { FROM_EMAIL, ADMIN_EMAIL } = getEmailConfig()

  console.log(`[EMAIL] Sending from: ${FROM_EMAIL} | Admin: ${ADMIN_EMAIL} | Key prefix: ${resendApiKey?.substring(0, 8)}...`)

  const isBwc = isBwcType(data)
  const isChristmas = isChristmasTownType(data)
  const isFamily = isFamilyPassType(data)
  const isSchool = isSchoolType(data)
  const isActivity = isActivityType(data)
  const isVisitor = isVisitorType(data)
  const { ticketId } = getTicketDetails(data)

  const adminSubject = isBwc
    ? `✨ New BWC Registration [${ticketId}]: ${data.contact_name} (${data.category || data.stall_tier})`
    : isChristmas
    ? `🎄 New Christmas Town Pass [${ticketId}]: ${data.contact_name} (${data.stall_tier || data.category})`
    : isFamily
    ? `🎟️ New Family Pass [${ticketId}]: ${data.contact_name} (${data.stall_tier})`
    : isSchool
    ? `🏫 New School Registration [${ticketId}]: ${data.brand_name} (${data.contact_name})`
    : isActivity
    ? `🎨 New Activity Registration [${ticketId}]: ${data.brand_name} (${data.contact_name})`
    : isVisitor
    ? `🔔 New Alert Signup [${ticketId}]: ${data.contact_name} (${data.category})`
    : `🔥 New Stall Application [${ticketId}]: ${data.brand_name} (${data.category})`

  // 1. Send Admin Notification Email
  if (ADMIN_EMAIL) {
    try {
      const adminResponse = await resend.emails.send({
        from: FROM_EMAIL,
        to: ADMIN_EMAIL,
        replyTo: data.email || undefined,
        subject: adminSubject,
        html: renderAdminEmailHtml(data),
      })

      if (adminResponse.error) {
        console.error('Resend Admin Email Error:', adminResponse.error)
        result.adminError = adminResponse.error.message
      } else {
        result.adminSent = true
      }
    } catch (err: unknown) {
      console.error('Failed to send admin notification email:', err)
      result.adminError = err instanceof Error ? err.message : 'Unknown error'
    }
  } else {
    console.warn('ADMIN_NOTIFICATION_EMAIL is not configured in .env.local')
    result.adminError = 'ADMIN_NOTIFICATION_EMAIL is not set'
  }

  // 2. Send Customer Confirmation Email(s) with inline + attached QR Code PNG
  const customerResult = await sendCustomerPassEmail(data)
  result.customerSent = customerResult.sent
  if (customerResult.error) {
    result.customerError = customerResult.error
  }

  return result
}
