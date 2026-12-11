# MUKUL Marketplace — content-moderated listings

This Worker provides a public agricultural listing API with a content-only administrator review gate. The legacy intake tables and records remain untouched.

## Operating model

- Anyone may submit a product listing without an account, OTP, seller registration, subscription or payment.
- Every new listing is stored as `pending_review`; it is never visible in the public listing API before approval.
- An administrator reviews only the submitted title, description, product details, image URL and listing content. Approve publishes it; reject prevents publication.
- The seller's Bangladesh mobile/WhatsApp number is public only after approval and only after the seller ticks explicit public-contact consent.
- Buyers contact sellers directly. MUKUL does not collect payments, arrange delivery, guarantee product quality or verify seller identity/business documents.
- Automated request validation, body-size limits, CORS allowlisting and rate limiting are technical abuse controls, not seller approval requirements.

## Routes

- `GET /health`: reports whether D1, rate limiting, salt and admin token are configured.
- `GET /v1/marketplace/listings`: returns only published listings. Supports `q`, `category` and `district` query filters.
- `POST /v1/marketplace/listings`: anonymous public submission; returns a reference and `pending_review`.
- `GET /v1/marketplace/admin/pending`: protected pending review queue.
- `POST /v1/marketplace/admin/listings/{reference}/approve`: protected approval and publication.
- `POST /v1/marketplace/admin/listings/{reference}/reject`: protected rejection.
- `OPTIONS`: CORS preflight.

## Environment isolation

The Worker has separate Wrangler environments:

| Resource | Staging | Production |
|---|---|---|
| Worker | `marketplace-intake-staging` | `marketplace-intake-production` |
| D1 | `mukul-marketplace-intake-staging` | `mukul-marketplace-intake-production` |
| D1 ID | `71df13b1-3929-4848-b7ba-73310075e5c1` | `03da9dc2-09b3-4626-9f4b-f4b557b312f5` |
| Allowed origin | `https://mukul-agri-staging.pages.dev` | `https://mukulagri.com` |
| Rate-limit namespace | `7122026121101` | `7122026121102` |

Production uses a separate rate-limit namespace ID. Confirm that `7122026121102` is not already assigned to another rate-limit binding in the Cloudflare account before deploying. Do not reuse the staging namespace. Production secrets must also be independently generated and configured; never copy or commit staging secret values.

## Staging setup

1. Set a high-entropy administrator token as a Worker runtime secret: `npx wrangler secret put ADMIN_TOKEN --env staging`. Use at least 32 random characters. Do not commit it or paste it into source files.
2. Confirm `RATE_LIMIT_SALT` is configured as a runtime secret.
3. Apply the migration: `npm run db:migrate:staging`.
4. Deploy: `npm run deploy:staging`.
5. Verify `GET /health` returns 200 and all four configuration checks are true.

## Production setup

Production resources are declared in `wrangler.toml` and are separate from staging. The production D1 database has already been created in Cloudflare.

1. Confirm the production rate-limit namespace ID in the table above is unused in this Cloudflare account.
2. From this directory, install the pinned dependencies with `npm ci`.
3. Set a newly generated production-only administrator token: `npx wrangler secret put ADMIN_TOKEN --env production`. It must be at least 32 random characters. Do not reuse the staging token.
4. Set a separately generated production salt: `npx wrangler secret put RATE_LIMIT_SALT --env production`. Do not reuse the staging salt.
5. Apply the production migration: `npm run db:migrate:production`.
6. Deploy the production Worker: `npm run deploy:production`.
7. Verify `https://marketplace-intake-production.<your-workers-subdomain>.workers.dev/health` returns 200 and all four configuration checks are true.
8. Test the production public listings endpoint and a controlled test submission, then approve/reject it through the admin console.

Do not update the production Marketplace page API endpoint until the production Worker health check and end-to-end tests pass. The frontend currently points to staging by design until this final cutover is separately reviewed.

## Administrator email notifications

After a listing has been validated, saved in D1 as `pending_review`, and its submission audit event has been written, the Worker sends an email notification to the configured administrator address using the Resend transactional email API. The email contains the listing title, reference, product, district, pending-review status and a direct link to `https://mukulagri.com/ecosystem/marketplace-admin.html`.

The email never contains the administrator token. The administrator must enter the token in the review panel; the API continues to enforce Bearer-token authorization. The review panel remains marked `noindex,nofollow`, and its public URL is removed from the Ecosystem overview. Hiding the URL is not treated as an access control.

Configure these Worker runtime values independently in staging and production:

- Secret `RESEND_API_KEY`: a Resend API key with permission to send email.
- Variable `ADMIN_NOTIFICATION_EMAIL`: the administrator's receiving email address.
- Variable `RESEND_FROM_EMAIL`: a sender identity verified in Resend, for example `MUKUL Agriculture Hub <notifications@your-verified-domain>`.
- Optional variable `MARKETPLACE_ADMIN_URL`: defaults to the production review-panel URL.

Set the API key as a secret, never as a committed variable. Verify the sending domain and its DNS records with Resend before testing. The health endpoint reports whether all email configuration fields are present without exposing their values.

If the email provider is unavailable or not configured, the listing remains safely saved as `pending_review`; the API response returns `notificationSent: false`. The submitter is not asked to resubmit, avoiding duplicate listings. Monitor Worker logs and retry notification operationally after restoring the provider configuration.

The email is triggered only after successful database persistence. Invalid submissions and failed database writes do not generate notifications. The notification contains no seller mobile number, access token, or password.

## Admin console

The restricted review console is `/ecosystem/marketplace-admin.html`. It sends the administrator token as a Bearer credential over HTTPS and keeps it only in the current page memory. The page is marked noindex/nofollow. The API enforces authorization server-side; hiding the page URL is not treated as security.

## Image handling

The current submission accepts an optional HTTPS image URL and validates the URL scheme. It does not upload image files or proxy remote images. Before accepting user-uploaded files, configure a dedicated R2 bucket, enforce MIME/size limits, scan or moderate files, and serve images from a controlled origin.

## Tests

Run `npm test` from this directory. Tests cover validation, public-contact consent, HTTPS image URLs, published-only public queries, and admin access denial. Validate both Wrangler environments without deploying:

- `npx wrangler deploy --dry-run --env staging`
- `npx wrangler deploy --dry-run --env production`

GitHub Pages deployment does not deploy the Worker or apply D1 migrations.

## Seven-day public listing expiry

- The seven-day period starts when an administrator approves and publishes a listing, not when the seller first submits it.
- An hourly Cloudflare Cron Trigger runs the expiry job. Public listing reads also run the same expiry check, so an overdue listing is removed before it can be returned even if the scheduled run was delayed.
- At seven days after publication, the listing is changed to `withdrawn`, its `image_url` reference is cleared, and a `listing_withdrawn` audit event is recorded. It is no longer returned by the public listing API. The listing row and audit history are retained for operational traceability; this is public removal, not physical deletion of the database record.
- Each public product card displays an English and Bangla notice explaining that the listing will be removed after seven days and that buyers should confirm availability with the seller.
- The current form accepts an external HTTPS image URL only; it does not accept image-file uploads. Clearing `image_url` removes MUKUL's reference to the image but cannot delete a copy hosted on a third-party website. Actual uploaded-file deletion requires a controlled R2 upload flow and object-key retention, which is not part of this change.
- Apply migration `0003_marketplace_seven_day_expiry.sql` to staging and production before deploying this Worker version. The hourly Cron Trigger is included in the Worker configuration and becomes active when the updated Worker is deployed.
