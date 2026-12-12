/**
 * Contact form → Google Sheets service.
 *
 * The form posts to a Google Apps Script Web App (see `google-apps-script/Code.gs`)
 * which appends each submission to a spreadsheet. The endpoint is configured via
 * `VITE_CONTACT_SHEET_ENDPOINT` so no credentials live in the repository.
 *
 * CORS note: Apps Script Web Apps cannot answer the OPTIONS preflight request, so
 * the body is sent as `text/plain` (a "simple" CORS request). The Apps Script
 * still parses it as JSON from `e.postData.contents`.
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

interface SheetApiResponse {
  ok?: boolean
  error?: string
}

const SHEET_ENDPOINT =
  (import.meta.env.VITE_CONTACT_SHEET_ENDPOINT as string | undefined)?.trim() ?? ''

const REQUEST_TIMEOUT_MS = 20000

/** Whether a Google Sheets endpoint is configured for this build. */
export function isContactSheetConfigured(): boolean {
  return SHEET_ENDPOINT.length > 0
}

/**
 * Sends a contact inquiry to the configured Google Apps Script Web App.
 * Resolves on success, throws a descriptive error on failure.
 */
export async function submitContactToSheet(submission: ContactSubmission): Promise<void> {
  if (!SHEET_ENDPOINT) {
    throw new Error('Contact sheet endpoint is not configured.')
  }

  let response: Response
  try {
    response = await fetch(SHEET_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        ...submission,
        page: typeof window !== 'undefined' ? window.location.href : '',
        submittedAt: new Date().toISOString(),
      }),
      redirect: 'follow',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch {
    throw new Error('Could not reach the contact service.')
  }

  if (!response.ok) {
    throw new Error(`Contact service returned HTTP ${response.status}.`)
  }

  const data = (await response.json().catch(() => null)) as SheetApiResponse | null
  if (!data?.ok) {
    throw new Error(data?.error || 'The contact service rejected the submission.')
  }
}
