# MUKUL Agri Market — Buyer and Seller Operating Procedure

**Status:** Implementation specification and public onboarding preview. Account intake is not active.
**Payment model:** Direct seller payment. MUKUL does not collect, pool, hold, escrow, split or settle seller funds.

## 1. Buyer onboarding
1. Capture minimum profile data: full name, mobile/email, buyer type, district and preferred language.
2. Verify contact ownership through OTP after a secure authentication service is deployed.
3. For organizational buyers, collect organization name and business category; request supporting evidence only when necessary.
4. Record acceptance of buyer terms, privacy notice and communications preferences with timestamp and policy version.
5. Create a unique buyer reference and activate the account only after verification.
6. Enforce role-based access: buyers can access only their own profile, enquiries, quotations and orders.

## 2. Seller onboarding
1. Capture legal/trading name, seller type, contact details, district, operating area and product/service categories.
2. Verify contact ownership; do not accept passwords or OTPs through public forms or chat.
3. Collect minimum identity/business evidence through a protected private upload channel after storage and access controls are available.
4. Review identity/business evidence, business category, operating locations, product claims and relevant licences/certificates.
5. Independently verify seller-owned payment receiving method and provider approval. Platform merchant accounts are not substitutes.
6. Use states: draft, submitted, under_review, approved, rejected, suspended.
7. Give each seller a unique reference and record reviewer, decision, timestamp and reason.
8. Only approved sellers can submit product listings; listing approval is a separate decision.

## 3. Product listing moderation
Required fields: product/service name, category, description, grade/variety where relevant, quantity, unit, price or quote-only flag, district, availability date, packaging/delivery terms, images/evidence and listing expiry.
- Draft → submitted → moderation → published / rejected / withdrawn / expired.
- Do not publish unverified certification, quality, stock, price or seller claims.
- Show last-updated date and seller approval status.
- Provide report listing and correction workflows.

## 4. Buyer sourcing requests (RFQ)
Capture product specification, quantity/unit, required grade, destination district, required-by date, delivery/packaging needs and buyer contact preference.
- Validate fields and rate-limit submissions.
- Match only to approved sellers in relevant categories/locations.
- Share only the minimum buyer contact data needed with matched sellers, with clear notice.
- RFQ is not an order and does not authorize payment.

## 5. Quotations and order lifecycle
- Seller quotation includes product, grade, quantity, unit price, currency, delivery terms, expiry and seller identity.
- Buyer accepts a quote; seller confirms availability; server freezes an immutable order snapshot.
- Order states: pending_seller_confirmation → confirmed → awaiting_payment → payment_pending → paid_verified → fulfilment → completed; alternate states include cancelled, expired, disputed, refund_pending and refunded.
- Use server-calculated totals, unique IDs, idempotency keys and audit events.
- Define seller responsibility for fulfilment, cancellation, refund and customer support in seller/buyer terms.

## 6. Payment controls
- Direct-to-seller only. Each seller has their own provider-approved receiving arrangement.
- Do not use the MUKUL platform bKash merchant number to receive independent sellers' funds.
- Keep bKash/Nagad checkout disabled until written provider approval, seller-specific eligibility, sandbox integration, signed server-side status verification, reconciliation, refund/dispute controls, security review and separate live approval.
- Client redirects, screenshots and uploaded receipts are not proof of payment.
- Never store PIN, OTP, card PAN/CVV, passwords or provider private keys.

## 7. Required platform controls before accepting real registrations
- Dedicated production database with backup/restore and migration process.
- Secure authentication, verified email/mobile, password hashing or managed identity provider, MFA for administrators, session revocation and account recovery.
- Role-based authorization and seller/buyer record isolation.
- HTTPS, exact-origin CORS, CSRF protections where cookie auth is used, rate limiting, abuse controls and input validation.
- Private object storage, malware scanning, restricted document access, retention/deletion and incident response.
- Admin console with maker-checker approval, audit trail and seller/listing moderation queues.
- Privacy notice, buyer/seller terms, complaint and dispute process, operational support and security review.
- Monitoring, alerting, backup/restore test, incident and rollback runbooks.

## 8. Current implementation boundary
The current GitHub Pages site is static. The existing marketplace API scaffold only exposes health and non-secret payment-provider status. It has no buyer/seller registration, authentication, database persistence, document upload, moderation, RFQ, quotation or order endpoints. The public registration page therefore shows disabled preview fields and explains why intake is not active. Do not claim accounts can be created until the backend, database, security controls and admin review process are deployed and tested.
