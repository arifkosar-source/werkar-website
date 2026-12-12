# WERKAR project enquiries

The public site on GitHub Pages offers an email draft and links to the online form at https://werkar-website.arifkosar.workers.dev/contact. The Worker accepts same-origin form submissions and writes them to the existing D1 database, werkar-inquiries. Do not recreate the database for an update.

## Operations

- Open the Worker’s /inquiries.html page with the existing administrator credentials to review saved requests. The API requires ADMIN_TOKEN. Never put credentials in the repository or chat.
- The owner selected info@werkar.ca as the sole enquiry destination. The recipient is set in worker/index.js. The previous MAIL_TO setting is no longer used.
- In the werkar-website Worker settings, check RESEND_API_KEY and MAIL_FROM. The key needs sending permission and the sender domain must be verified in Resend. A provider receipt indicates acceptance, not inbox delivery. Check Resend delivery events for final status.
- A 201 response with notificationSent false means the record exists but the provider has not confirmed acceptance. Review the saved record directly. Do not resubmit to test delivery.
- Review deployment status independently for GitHub Pages and Workers. From the repository root, use npx wrangler deploy --dry-run to check bundling. With an authenticated production account, verify the D1 binding and any pending migrations before deploying. The oversized PEKSAN PDF stays on GitHub Pages and is served via a redirect from the Worker.
- Run node --test tests/*.mjs with Node 24. Storage tests use an in-memory database and provider responses are simulated. No real mail is sent.
