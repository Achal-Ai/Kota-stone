# Contact form → email only

Every Contact Us submission is emailed to **pushpnarayanstonesuppliers@gmail.com**. There is no
spreadsheet, no server and no third-party form service — the mail is sent by
your own Gmail account through Google Apps Script.

```
Browser form ──POST (text/plain JSON)──▶ Apps Script Web App ──▶ Gmail inbox
```

## Files involved

| File | Purpose |
| :--- | :--- |
| `google-apps-script/Code.gs` | Script that emails each enquiry |
| `src/services/contact/contactMailService.ts` | Frontend sender |
| `src/features/contact/pages/ContactPage.tsx` | Form validation and states |
| `.env.example` | Documents `VITE_CONTACT_MAIL_ENDPOINT` |

## Setup (one time, ~2 minutes)

1. Open <https://script.new>.
2. Delete the default code, paste the full contents of `google-apps-script/Code.gs`.
3. Confirm `NOTIFICATION_EMAILS` (line near top) has your inbox.
4. Click **Save**, then pick `sendTestEmail` in the function dropdown and click
   **Run**. Approve the permission prompt
   (**Advanced → Go to (project) (unsafe) → Allow** — normal for personal scripts).
   You should get the test mail immediately.
5. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** ← required for public visitors
6. Click **Deploy** and copy the URL (ends with `/exec`).
7. Put it in `.env` (and in your hosting provider's env vars):

   ```bash
   VITE_CONTACT_MAIL_ENDPOINT="https://script.google.com/macros/s/XXXX/exec"
   ```

8. Rebuild / redeploy the website.

## Verifying

- Open the `/exec` URL in a browser → you should see
  `{"ok":true,"service":"sawariya-contact-email",...}`.
- Submit the website form → mail arrives in the inbox.
- Press **Reply** in that mail → it goes to the customer (`replyTo` is set).

## Troubleshooting

| Symptom | Cause |
| :--- | :--- |
| URL shows an HTML login page | "Who has access" is not **Anyone** |
| `ok:false` with an email error | MailApp daily quota (≈100/day on free Gmail) or permission not granted |
| Form shows a generic error | Endpoint missing/wrong in env vars, or site not rebuilt |
| Code changes not live | Use Deploy → Manage deployments → ✏️ → **New version** |

The empty `/exec` URL is public by design; it only accepts form fields and can
be rate-limited or rotated by creating a new deployment.
