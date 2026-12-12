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

const MAIL_ENDPOINT =
  (import.meta.env.VITE_CONTACT_MAIL_ENDPOINT as string | undefined)?.trim() ?? ''

const REQUEST_TIMEOUT_MS = 30000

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

/**
 * Sends a contact inquiry by email. Resolves on success, throws a descriptive
 * error on failure.
 */
export async function submitContactByMail(submission: ContactSubmission): Promise<void> {
  if (!MAIL_ENDPOINT) {
    throw new Error('Contact mail endpoint is not configured.')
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
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch {
    throw new Error('Could not reach the mail service.')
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
