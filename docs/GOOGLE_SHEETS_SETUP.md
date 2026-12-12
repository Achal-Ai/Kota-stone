# Google Sheets integration for the Contact Us form

Each successful Contact Us submission is appended as a new row in a Google Sheet
via a Google Apps Script Web App. No separate backend or npm package is required.

```
Browser form  ──POST (text/plain JSON)──▶  Apps Script Web App  ──▶  Google Sheet
```

## Files involved

| File | Purpose |
| :--- | :--- |
| `google-apps-script/Code.gs` | Apps Script to paste into the Google Sheet's script editor |
| `src/services/contact/contactSheetService.ts` | Frontend service that POSTs to the Web App URL |
| `src/features/contact/pages/ContactPage.tsx` | Form validation, loading, success and error states |
| `src/locales/{en,hi}/translation.json` | Success/error copy in both languages |
| `.env.example` | Documents `VITE_CONTACT_SHEET_ENDPOINT` |

## Setup — step by step

### 1. Create the Google Sheet

1. Go to <https://sheets.new> and create a spreadsheet (name it e.g.
   "Sawariya Stone — Contact Submissions").
2. Copy the spreadsheet ID from the browser URL:
   `https://docs.google.com/spreadsheets/d/`**`1AbCdEf...`**`/edit`
3. Leave the sheet empty. The script creates a `Contact Submissions` tab and
   the column headers automatically on the first submission.

### 2. Open Apps Script

In the spreadsheet menu: **Extensions → Apps Script**.

### 3. Add the script

1. In the editor, delete the default `function myFunction() {}` content.
2. Open `google-apps-script/Code.gs` from this repository and copy its full
   contents into the editor.
3. Replace this line near the top:

   ```js
   var SPREADSHEET_ID = 'PASTE_SPREADSHEET_ID_HERE'
   ```

   with your spreadsheet ID from step 1:

   ```js
   var SPREADSHEET_ID = '1AbCdEf...'
   ```

4. Optionally change `SHEET_NAME` and `TIMEZONE` (defaults:
   `Contact Submissions`, `Asia/Kolkata`).
5. Email notifications are pre-configured to the notification inbox:

   ```js
   var NOTIFICATION_EMAILS = ['jatinKhandelwal76@gmail.com']
   ```

   Add or remove addresses here, or use `[]` to disable email notifications.
   The Sheet is always written first; email is a convenience copy only.
6. Click **Save** (💾).

### 4. Deploy as a Web App

1. Click **Deploy → New deployment**.
2. Select type **Web app** (gear icon next to "Select type").
3. Fill in:
   - **Description:** `Contact form`
   - **Execute as:** `Me (your@email.com)`
   - **Who has access:** `Anyone` — required so anonymous visitors can submit.
     "Anyone with a Google account" will **not** work for public visitors.
4. Click **Deploy**.
5. If prompted, click **Authorize access**, choose your Google account,
   then **Advanced → Go to (project name) (unsafe) → Allow**. This warning is
   normal for personal Apps Script projects; the script only writes to your
   sheet.
6. Copy the **Web App URL**. It looks like:

   ```
   https://script.google.com/macros/s/AKfycb.../exec
   ```

   It must end with `/exec`, not `/dev`.

### 5. Configure the URL in the project

Create `.env.local` in the project root (it is git-ignored):

```bash
cp .env.example .env.local
```

Then set:

```bash
VITE_CONTACT_SHEET_ENDPOINT="https://script.google.com/macros/s/AKfycb.../exec"
```

Restart the dev server (`npm run dev`) because Vite reads env vars at startup.
For production, add the same variable in your hosting dashboard (Netlify/Vercel/
etc.) and redeploy — `VITE_` variables are baked in at build time.

### 6. Test a real submission

1. Run the site and open the Contact page (`/contact`).
2. Fill in name and phone (email optional, but if entered it must look valid),
   add a message and submit.
3. You should see the success panel only after the request completes.
4. Open the Google Sheet → `Contact Submissions` tab. A new row should appear
   with timestamp, name, email, phone, subject, message, company and product.
5. Check the notification inbox `jatinKhandelwal76@gmail.com` (and its Spam
   folder) for the
   "New contact inquiry" email copy. The row is saved even if email delivery
   fails.

You can also verify the deployment by opening the Web App URL in a browser:
it should return `{"ok":true,"service":"sawariya-contact-sheet",...}`.

To test **only** the email notification (without submitting the website form):
in the Apps Script editor choose `sendTestEmail` from the function dropdown
and click **Run**. Authorize if prompted, then check
`jatinKhandelwal76@gmail.com`
(and Spam). The editor's **Execution log** shows the remaining daily quota or
the exact error.

### 7. After changing `Code.gs`

Deploy **new versions** so the live URL serves the updated code:
**Deploy → Manage deployments → pencil icon → Version: New version → Deploy**.
The URL stays the same.

## Sheet columns

Created automatically on first run:

| Submitted At | Name | Email | Phone | Subject | Message | Company | Product |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |

- `Submitted At` is generated server-side by Apps Script in `TIMEZONE`.
- Rows are appended only — existing rows are never overwritten.
- If columns already exist, values are mapped by header name, so manually
  reordering columns will not misalign new rows.
- Missing headers are appended on the right if the script's `HEADERS` list grows.

## Security & CORS limitations

- **The Web App URL is public.** It ships in the JavaScript bundle, so anyone
  can read it and POST to it. It is a form endpoint, not a secret. Keep
  validation in `Code.gs` (it validates name, phone/email and lengths) and
  monitor the sheet for spam.
- **No authentication / rate limiting.** Apps Script Web Apps have no built-in
  per-user rate limit for anonymous deployments. If spam becomes a problem,
  add a CAPTCHA or turn on a form proxy; a shared token embedded in the
  frontend would not be secret.
- **CORS:** Apps Script cannot handle the browser's `OPTIONS` preflight, so the
  frontend deliberately sends `Content-Type: text/plain;charset=utf-8` and the
  script parses `e.postData.contents` as JSON. Do not switch the request to
  `application/json` or add custom headers — that triggers a preflight and the
  call fails.
- **Response status:** `ContentService` always returns HTTP 200, so the
  frontend checks the JSON body for `{ "ok": true }` instead of the status code.
- **Quotas:** Google Apps Script has daily execution quotas and Google Sheets
  has a 10,000,000-cell-per-spreadsheet limit. For normal contact-form volume
  this is far more than enough:
  <https://developers.google.com/apps-script/guides/services/quotas>
- **Email notifications** use `MailApp`, which is rate-limited per Google
  account (free Gmail is roughly 100 recipients/day, Google Workspace about
  1,500). On a quota error the notification is skipped, but the Sheet row is
  still saved. Notifications are sent from the Google account that deployed
  the script, with `Reply-To` set to the visitor's email.
- **No secrets in the repo.** The only configurable value is the public Web App
  URL, provided through `VITE_CONTACT_SHEET_ENDPOINT`. Do not commit
  `.env.local` (already git-ignored).
- **Data location:** submissions are stored in your Google account. Review
  Google's terms/privacy obligations for the personal data you collect.

## Failure behaviour

- If the endpoint is **not configured**, the form falls back to the previous
  local-only behaviour (browser `localStorage`) and the success panel shows a
  demo notice. Useful for local development.
- If the endpoint **is configured but the request fails** (offline, script
  error, permission issue), the form stays filled, shows a translated error
  message, and no local inquiry is recorded, so retrying does not create a
  duplicate.

## Troubleshooting

| Symptom | Fix |
| :--- | :--- |
| `{"ok":false,"error":"SPREADSHEET_ID is not configured..."}` | Set `SPREADSHEET_ID` in `Code.gs` |
| `{"ok":false,"error":"You do not have permission..."}` | Re-deploy with **Execute as: Me** and authorize the script |
| Browser shows a network/CORS error | Confirm the URL ends with `/exec`; confirm access is **Anyone**; do not add custom headers |
| Nothing appears in the sheet | Check the correct tab (`Contact Submissions`); confirm the deployment was updated to a **New version**; check **Executions** in Apps Script for errors |
| Row saved but no email | Check Spam; confirm `NOTIFICATION_EMAILS` is not `[]`; check **Executions** logs for `MailApp` quota errors; re-authorize after adding `MailApp` |
| Form shows demo notice | `VITE_CONTACT_SHEET_ENDPOINT` is missing at build time — restart dev server / rebuild |
