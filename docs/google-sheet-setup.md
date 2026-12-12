# Save contact-form messages to a Google Sheet (about 5 minutes)

Every message sent through the Contact page is appended as a new row — Received at, Name, Email, Message, IP, Browser, Status.
The Sheet and its Apps Script stay in **your** Google account; the portfolio only knows a secret URL that lives in Vercel.

1. Go to https://sheets.new and name the sheet e.g. **Portfolio contact messages**.
2. **Extensions → Apps Script**. Delete the sample code, paste in `docs/google-sheet-apps-script.gs`, save.
3. **Project Settings (gear) → Script properties → Add** `SECRET` = a long random string (you'll reuse it below).
4. **Deploy → New deployment → Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and approve the permissions.
5. Copy the **Web app URL** (ends in `/exec`).
6. In Vercel → Project → Settings → Environment Variables add (Production):
   - `GOOGLE_SHEET_WEBHOOK_URL` = the Web app URL
   - `GOOGLE_SHEET_SECRET` = the same string as `SECRET`
7. Redeploy, send a test message from the live Contact page and check that a row appears.

If you edit the script later, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.
`RESEND_API_KEY` is optional once the Sheet is set up, but keep it if you also want an email for each message.
