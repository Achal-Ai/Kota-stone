/**
 * Sawariya Stone — Contact Us form → Google Sheets
 * ================================================
 *
 * Receives POST requests from the website's Contact Us form and appends each
 * submission as a new row in a Google Sheet.
 *
 * ---------------------------------------------------------------------------
 * SETUP (one time)
 * ---------------------------------------------------------------------------
 * 1. Create a Google Sheet and copy its ID from the URL:
 *      https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit
 * 2. In that Sheet: Extensions → Apps Script.
 * 3. Delete the placeholder Code.gs content and paste this whole file.
 * 4. Replace PASTE_SPREADSHEET_ID_HERE below with your spreadsheet ID.
 *    Optionally edit NOTIFICATION_EMAILS to receive an email copy of each
 *    submission (currently set to jatinKhandelwal76@gmail.com).
 * 5. Deploy → New deployment → type "Web app".
 *      - Description:      Contact form
 *      - Execute as:       Me
 *      - Who has access:   Anyone            ← required for public visitors
 * 6. Authorize the script when prompted, then copy the Web App URL.
 *      It must end with /exec  (not /dev).
 * 7. Put that URL in the website's `.env.local` (or hosting env vars):
 *      VITE_CONTACT_SHEET_ENDPOINT="https://script.google.com/macros/s/XXXX/exec"
 * 8. Restart / rebuild the website.
 *
 * After editing this file, publish the change with
 * Deploy → Manage deployments → (pencil) → Version: New version → Deploy.
 *
 * ---------------------------------------------------------------------------
 * SECURITY / CORS NOTES
 * ---------------------------------------------------------------------------
 * - The Web App URL is visible in the browser bundle. Treat it as a public
 *   form endpoint; it is not a secret.
 * - Apps Script Web Apps cannot answer CORS preflight (OPTIONS) requests, so
 *   the website sends JSON as `text/plain`. Do not add custom headers on the
 *   client or browsers will preflight and the call will fail.
 * - Input is validated and length-limited here as well as in the browser, and
 *   values that look like spreadsheet formulas are escaped.
 * - Apps Script and Google Sheets have usage quotas/limits; see
 *   https://developers.google.com/apps-script/guides/services/quotas
 */

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

var SPREADSHEET_ID = 'PASTE_SPREADSHEET_ID_HERE'
var SHEET_NAME = 'Contact Submissions'
var TIMEZONE = 'Asia/Kolkata'
var MAX_FIELD_LENGTH = 5000

/**
 * Optional: email a copy of every submission to these addresses.
 * Leave the array empty (`[]`) to disable email notifications.
 * The Google Sheet remains the source of truth; email is only a convenience.
 * Add or remove recipients here, e.g. ['jatinKhandelwal76@gmail.com'].
 */
var NOTIFICATION_EMAILS = ['jatinKhandelwal76@gmail.com'];

/**
 * Column order for newly created sheets. Existing sheets keep their own column
 * order; missing headers are appended on the right and rows are mapped by
 * header name so nothing gets shifted.
 */
var HEADERS = [
  'Submitted At',
  'Name',
  'Email',
  'Phone',
  'Subject',
  'Message',
  'Company',
  'Product'
]

/* -------------------------------------------------------------------------- */
/* HTTP handlers                                                              */
/* -------------------------------------------------------------------------- */

function doPost(e) {
  try {
    var payload = parsePayload_(e)
    var data = validatePayload_(payload)

    // Try the Sheet backup first, but never let a Sheet failure suppress the
    // notification email: the inquiry is still worth delivering by mail.
    var sheetError = null
    try {
      appendSubmission_(data)
    } catch (sheetErr) {
      sheetError = sheetErr
      console.error('Sheet append failed (continuing to email):', sheetErr)
    }

    notifyByEmail_(data)

    if (sheetError) throw sheetError
    return jsonResponse_({ ok: true })
  } catch (err) {
    console.error(err)
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : 'Unexpected error'
    })
  }
}

/** Simple health check: open the Web App URL in a browser to verify deployment. */
function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'sawariya-contact-sheet',
    time: new Date().toISOString()
  })
}

/* -------------------------------------------------------------------------- */
/* Request parsing & validation                                               */
/* -------------------------------------------------------------------------- */

function parsePayload_(e) {
  if (!e) throw new Error('Empty request')

  // Primary path: JSON body sent as text/plain by the website.
  if (e.postData && e.postData.contents) {
    var raw = e.postData.contents
    try {
      return JSON.parse(raw)
    } catch (_) {
      // Fall through to form-encoded handling below.
    }
  }

  // Fallback: application/x-www-form-urlencoded submissions.
  if (e.parameter && Object.keys(e.parameter).length > 0) {
    return e.parameter
  }

  throw new Error('Request body is missing or invalid')
}

function validatePayload_(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid payload')
  }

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

/** Trims, coerces to string and hard-limits length (Sheets cell safety). */
function clean_(value) {
  if (value === null || value === undefined) return ''
  return String(value).replace(/^\s+|\s+$/g, '').slice(0, MAX_FIELD_LENGTH)
}

/** Escapes values that Sheets would otherwise treat as formulas. */
function safeCell_(value) {
  var text = String(value)
  return /^[=+\-@]/.test(text) ? "'" + text : text
}

/* -------------------------------------------------------------------------- */
/* Spreadsheet writing                                                        */
/* -------------------------------------------------------------------------- */

function getSheet_() {
  if (!SPREADSHEET_ID || SPREADSHEET_ID === 'PASTE_SPREADSHEET_ID_HERE') {
    throw new Error('SPREADSHEET_ID is not configured in Code.gs')
  }

  var spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID)
  var sheet = spreadsheet.getSheetByName(SHEET_NAME)

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME)
  }

  ensureHeaders_(sheet)
  return sheet
}

/** Creates the header row if empty and appends any newly-added columns. */
function ensureHeaders_(sheet) {
  var lastColumn = sheet.getLastColumn()
  var existing = lastColumn > 0
    ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(function (cell) {
        return String(cell).replace(/^\s+|\s+$/g, '')
      })
    : []

  var hasHeaders = existing.some(function (cell) {
    return cell !== ''
  })

  if (!hasHeaders) {
    sheet
      .getRange(1, 1, 1, HEADERS.length)
      .setValues([HEADERS])
      .setFontWeight('bold')
    sheet.setFrozenRows(1)
    return
  }

  var missing = HEADERS.filter(function (header) {
    return existing.indexOf(header) === -1
  })

  if (missing.length > 0) {
    sheet
      .getRange(1, existing.length + 1, 1, missing.length)
      .setValues([missing])
      .setFontWeight('bold')
  }
}

function appendSubmission_(data) {
  var lock = LockService.getScriptLock()

  // Serialize writes; concurrent visitors otherwise risk collisions.
  if (!lock.tryLock(30000)) {
    throw new Error('Server is busy, please retry')
  }

  try {
    var sheet = getSheet_()
    var lastColumn = Math.max(sheet.getLastColumn(), HEADERS.length)
    var headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(function (cell) {
      return String(cell).replace(/^\s+|\s+$/g, '')
    })

    var record = {
      'Submitted At': Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'),
      'Name': data.name,
      'Email': data.email,
      'Phone': data.phone,
      'Subject': data.subject,
      'Message': data.message,
      'Company': data.company,
      'Product': data.product
    }

    // Map values by header name so manual column reordering never misaligns rows.
    var row = headers.map(function (header) {
      var value = record[header]
      return value === undefined ? '' : safeCell_(value)
    })

    sheet.appendRow(row)

    // Keep the timestamp column readable even if the sheet was formatted before.
    sheet.getRange(sheet.getLastRow(), 1).setNumberFormat('@STRING@')

    return true
  } finally {
    lock.releaseLock()
  }
}

/* -------------------------------------------------------------------------- */
/* Email notification                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Sends a plain-text copy of the inquiry to NOTIFICATION_EMAILS.
 * Failures are logged and swallowed: a mail quota issue must never turn a
 * successful submission into an error.
 */
function notifyByEmail_(data) {
  if (!NOTIFICATION_EMAILS || NOTIFICATION_EMAILS.length === 0) return

  try {
    var options = {
      to: NOTIFICATION_EMAILS.join(','),
      subject: 'New contact inquiry — ' + (data.name || 'Website visitor'),
      body: [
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
        'Submitted at: ' + Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss') + ' (' + TIMEZONE + ')',
        'Spreadsheet: https://docs.google.com/spreadsheets/d/' + SPREADSHEET_ID + '/edit'
      ].join('\n')
    }

    if (data.email) {
      options.replyTo = data.email
    }

    MailApp.sendEmail(options)
  } catch (err) {
    console.error('Notification email failed (submission was still saved)', err)
  }
}

/**
 * Manual test: run this once from the Apps Script editor to confirm email
 * delivery. Select `sendTestEmail` in the function dropdown → Run.
 * Throws on failure so the editor shows the real error (e.g. quota).
 */
function sendTestEmail() {
  if (!NOTIFICATION_EMAILS || NOTIFICATION_EMAILS.length === 0) {
    throw new Error('NOTIFICATION_EMAILS is empty — add at least one address')
  }

  var remaining = MailApp.getRemainingDailyQuota()

  MailApp.sendEmail({
    to: NOTIFICATION_EMAILS.join(','),
    subject: 'Test email — Sawariya Stone contact form',
    body: [
      'This is a test email from your Google Apps Script contact form integration.',
      '',
      'If you received this, email notifications are working.',
      'Remaining MailApp quota today: ' + remaining,
      '',
      'Spreadsheet: https://docs.google.com/spreadsheets/d/' + SPREADSHEET_ID + '/edit'
    ].join('\n')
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
