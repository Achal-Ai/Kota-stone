/**
 * Pushp Narayan Stone Suppliers — Contact Us form → Email only
 * =============================================
 *
 * Receives the website contact form and emails the enquiry straight to your
 * inbox. No spreadsheet, no sheet ID, no paid service.
 *
 * ---------------------------------------------------------------------------
 * SETUP (one time, ~2 minutes)
 * ---------------------------------------------------------------------------
 * 1. Open https://script.new  (or any Apps Script project).
 * 2. Delete whatever is in the editor and paste this whole file.
 * 3. Make sure NOTIFICATION_EMAILS below contains your inbox (default:
 *    pushpnarayanstonesuppliers@gmail.com).
 * 4. Click Save (💾), then choose `sendTestEmail` in the function dropdown and
 *    click Run. Approve the permission popup when asked
 *    (Advanced → Go to project (unsafe) → Allow — normal for personal scripts).
 *    If the test mail arrives, everything works.
 * 5. Deploy → New deployment → type "Web app".
 *      - Description:      Contact form
 *      - Execute as:       Me
 *      - Who has access:   Anyone        ← required for public visitors
 * 6. Click Deploy, copy the Web App URL (it ends with /exec), and put it in the
 *    website's .env / hosting env vars:
 *      VITE_CONTACT_MAIL_ENDPOINT="https://script.google.com/macros/s/XXXX/exec"
 * 7. Rebuild / redeploy the website.
 *
 * After editing this file: Deploy → Manage deployments → pencil → Version:
 * New version → Deploy (plain Save does not update the live URL).
 *
 * ---------------------------------------------------------------------------
 * NOTES
 * ---------------------------------------------------------------------------
 * - The website posts JSON as `text/plain` on purpose: Apps Script cannot answer
 *   CORS preflight (OPTIONS) requests, and text/plain keeps it a "simple" request.
 * - Free consumer Gmail accounts can send ~100 mails/day through MailApp.
 * - The Web App URL is public by design; it is not a secret.
 */

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

var NOTIFICATION_EMAILS = ['pushpnarayanstonesuppliers@gmail.com']
var SENDER_NAME = 'Pushp Narayan Stone Suppliers'
var TIMEZONE = 'Asia/Kolkata'
var MAX_FIELD_LENGTH = 5000

/* -------------------------------------------------------------------------- */
/* HTTP handlers                                                              */
/* -------------------------------------------------------------------------- */

function doPost(e) {
  try {
    var data = validatePayload_(parsePayload_(e))
    sendInquiryEmail_(data)
    return jsonResponse_({ ok: true })
  } catch (err) {
    console.error(err)
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : 'Unexpected error'
    })
  }
}

/** Health check: open the Web App URL in a browser, you should see JSON. */
function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'sawariya-contact-email',
    time: new Date().toISOString()
  })
}

/* -------------------------------------------------------------------------- */
/* Request parsing & validation                                               */
/* -------------------------------------------------------------------------- */

function parsePayload_(e) {
  if (!e) throw new Error('Empty request')

  if (e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents)
    } catch (_) {
      // Fall through to form-encoded handling below.
    }
  }

  if (e.parameter && Object.keys(e.parameter).length > 0) {
    return e.parameter
  }

  throw new Error('Request body is missing or invalid')
}

function validatePayload_(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('Invalid payload')

  var data = {
    name: clean_(payload.name),
    email: clean_(payload.email).toLowerCase(),
    phone: clean_(payload.phone),
    subject: clean_(payload.subject),
    message: clean_(payload.message),
    company: clean_(payload.company),
    product: clean_(payload.product)
  }

  if (!data.name || data.name.length < 2) {
    throw new Error('A valid name is required')
  }
  if (!data.phone && !data.email) {
    throw new Error('A phone number or email address is required')
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
    throw new Error('A valid email address is required')
  }
  if (data.phone && !/^[+0-9()\-\s]{6,20}$/.test(data.phone)) {
    throw new Error('A valid phone number is required')
  }

  return data
}

function clean_(value) {
  if (value === null || value === undefined) return ''
  return String(value).replace(/^\s+|\s+$/g, '').slice(0, MAX_FIELD_LENGTH)
}

/* -------------------------------------------------------------------------- */
/* Email                                                                      */
/* -------------------------------------------------------------------------- */

function sendInquiryEmail_(data) {
  if (!NOTIFICATION_EMAILS || NOTIFICATION_EMAILS.length === 0) {
    throw new Error('NOTIFICATION_EMAILS is empty — add an address in Code.gs')
  }

  var lines = [
    'A new inquiry was submitted via the website contact form.',
    '',
    'Name:     ' + data.name,
    'Email:    ' + (data.email || '—'),
    'Phone:    ' + (data.phone || '—'),
    'Company:  ' + (data.company || '—'),
    'Product:  ' + (data.product || '—'),
    'Subject:  ' + (data.subject || '—'),
    '',
    'Message:',
    data.message || '—',
    '',
    'Submitted at: ' + Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss') +
      ' (' + TIMEZONE + ')'
  ]

  // A mail failure must reach the visitor, so they know to retry / use WhatsApp.
  try {
    var options = {
      to: NOTIFICATION_EMAILS.join(','),
      subject: 'New contact inquiry — ' + data.name,
      body: lines.join('\n'),
      name: SENDER_NAME
    }
    if (data.email) options.replyTo = data.email

    MailApp.sendEmail(options)
  } catch (err) {
    console.error('Enquiry email failed', err)
    throw new Error('Email could not be sent right now. Please try again or contact us on WhatsApp.')
  }
}

/**
 * Manual test: select `sendTestEmail` in the editor's function dropdown → Run.
 * Throws on failure so the editor shows the real error (e.g. quota).
 */
function sendTestEmail() {
  if (!NOTIFICATION_EMAILS || NOTIFICATION_EMAILS.length === 0) {
    throw new Error('NOTIFICATION_EMAILS is empty — add at least one address')
  }

  var remaining = MailApp.getRemainingDailyQuota()

  MailApp.sendEmail({
    to: NOTIFICATION_EMAILS.join(','),
    subject: 'Test email — Pushp Narayan Stone Suppliers contact form',
    body: [
      'If you received this, website enquiries will reach this inbox.',
      '',
      'Remaining MailApp quota today: ' + remaining
    ].join('\n'),
    name: SENDER_NAME
  })

  console.log('Test email sent to ' + NOTIFICATION_EMAILS.join(', ') + '. Remaining quota: ' + remaining)
}

/* -------------------------------------------------------------------------- */
/* Response helper                                                            */
/* -------------------------------------------------------------------------- */

function jsonResponse_(body) {
  return ContentService
    .createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON)
}
