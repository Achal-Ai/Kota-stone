/**
 * Contact form → Email delivery.
 *
 * The form posts to the Google Apps Script Web App in
 * `google-apps-script/Code.gs`, which emails the enquiry to your inbox. No
 * spreadsheet, no backend server and no third-party account is involved.
 *
 * The endpoint is configured with `VITE_CONTACT_MAIL_ENDPOINT` (see
 * docs/CONTACT_EMAIL_SETUP.md). It is public by design, not a secret.
 */

export interface ContactSubmission {
  name: string
  email: string
  phone: string
  company?: string
  subject?: string
  message: string
  product?: string
}

/**
 * Baked-in fallback so a normal `npm run build` (on a host with no env vars
 * configured) still delivers enquiries. This URL is public by design — it is
 * not a secret. `VITE_CONTACT_MAIL_ENDPOINT` still wins when it is set.
 */
const DEFAULT_MAIL_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbzFM3iLlLbuJB_cgmUlLROeGCp7F1cXJ__fH_aaVpCARS_1LtkOpXKtO_409q7qDrVp/exec'

const MAIL_ENDPOINT =
  (import.meta.env.VITE_CONTACT_MAIL_ENDPOINT as string | undefined)?.trim() ||
  DEFAULT_MAIL_ENDPOINT

// Apps Script can take 15–25s to start cold, so allow a generous window.
const REQUEST_TIMEOUT_MS = 45000
// One retry covers flaky mobile networks and cold starts.
const MAX_ATTEMPTS = 2
const RETRY_DELAY_MS = 900

/** Whether a mail endpoint is configured for this build. */
export function isContactMailConfigured(): boolean {
  return MAIL_ENDPOINT.length > 0
}

/**
 * Apps Script cannot answer CORS preflight (OPTIONS) requests, so JSON is sent
 * as `text/plain` to keep it a "simple" request. Other endpoints expect JSON.
 */
function isAppsScriptEndpoint(url: string): boolean {
  return /script\.google\.com/.test(url)
}

interface MailApiResponse {
  ok?: boolean
  success?: string | boolean
  error?: string
  message?: string
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * AbortSignal.timeout() is missing on Safari < 16.4 (iPhone/iPad), where
 * calling it throws a TypeError and every submission fails. Use a plain
 * AbortController so older browsers keep working.
 */
function createTimeoutSignal(ms: number): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  return { signal: controller.signal, cancel: () => clearTimeout(timer) }
}

/** One delivery attempt. Throws on network failure or a rejected response. */
async function sendOnce(payload: Record<string, unknown>): Promise<void> {
  const { signal, cancel } = createTimeoutSignal(REQUEST_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetch(MAIL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': isAppsScriptEndpoint(MAIL_ENDPOINT)
          ? 'text/plain;charset=utf-8'
          : 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal,
    })
  } finally {
    cancel()
  }

  const data = (await response.json().catch(() => null)) as MailApiResponse | null

  // Apps Script answers { ok: true }, other services may answer { success: ... }.
  const rejected =
    data?.ok === false ||
    data?.success === false ||
    data?.success === 'false'

  if (!response.ok || rejected) {
    throw new Error(data?.error || data?.message || `Mail service returned HTTP ${response.status}.`)
  }
}

/**
 * Sends a contact inquiry by email. Resolves on success, throws a descriptive
 * error on failure.
 */
export async function submitContactByMail(submission: ContactSubmission): Promise<void> {
  if (!MAIL_ENDPOINT) {
    throw new Error(
      'Contact mail endpoint is not configured. Set VITE_CONTACT_MAIL_ENDPOINT and rebuild the site.',
    )
  }

  const payload = {
    name: submission.name,
    email: submission.email,
    phone: submission.phone,
    company: submission.company || '',
    subject: submission.subject || '',
    message: submission.message || '',
    product: submission.product || '',
    submittedAt: new Date().toISOString(),
  }

  let lastError: unknown = null
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      await sendOnce(payload)
      return
    } catch (err) {
      lastError = err
      const isNetworkError = err instanceof TypeError
      if (!isNetworkError || attempt === MAX_ATTEMPTS) break
      await sleep(RETRY_DELAY_MS)
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Could not reach the mail service.')
}
