# MUKUL Agri Market — Direct Seller Payment Implementation Plan

**Status:** Staging design baseline — not deployed, not production approval.
**Decision:** Buyer pays the approved seller directly. MUKUL facilitates discovery, enquiries, order records and payment-status evidence; MUKUL does not receive, pool, hold, escrow, split or settle seller funds under this model.

## 1. Current verified baseline

- The production marketplace page is a static GitHub Pages page with synthetic catalogue listings and browser-only buyer/seller previews.
- The existing `quiz-api-staging` is an isolated quiz scaffold. It is not a marketplace backend and must not be repurposed.
- bKash and Nagad accounts are reported by the platform owner as merchant-only; online payment/API access has not been confirmed.
- No marketplace API host, database, identity provider, production secrets, seller acquiring arrangement or live payment integration has been approved or configured.

## 2. Payment model and non-negotiable boundary

### Direct-to-seller

1. Each seller applies to MUKUL and completes identity/business checks.
2. Seller independently obtains an eligible bKash and/or Nagad merchant/online-payment arrangement in the seller's own legal/business name (or another arrangement expressly approved by the provider).
3. MUKUL verifies the provider-issued merchant/payment capability and records only non-secret provider references and verification status.
4. Buyer places an order with that seller. Checkout presents only payment methods verified for that seller.
5. Payment is made to the seller's approved receiving account or provider checkout. MUKUL records order/payment references and status evidence.
6. Seller remains responsible for fulfilment, refunds and customer support unless a written agreement and provider-approved model expressly allocate another role.

**MUKUL platform merchant accounts must not be used to collect funds for independent sellers, and platform-to-seller transfers must not be improvised, unless bKash/Nagad and the relevant legal/compliance review explicitly approve that marketplace arrangement.** No pooled balance, escrow, split settlement, wallet, cash custody or payout feature is in scope.

### Provider onboarding

- bKash: request written confirmation whether the seller's merchant account can access the online payment gateway/API, and what seller-specific checkout, payment-link, refund, reconciliation and marketplace use terms apply. The platform's existing merchant-only status is not proof of API approval.
- Nagad: request written confirmation of merchant online-payment gateway/API eligibility, seller onboarding requirements, technical integration pack, sandbox availability, callback/status-verification procedure, refund support, reconciliation and marketplace terms. Do not infer API access from a merchant account.
- Obtain current provider-issued agreements, fees, settlement timelines, limits, support/escalation contacts and approved use cases before implementation.

## 3. Delivery stages

### Stage A — marketplace backend foundation (staging only)
- Separate service and database from the quiz API and all Farm Records data.
- HTTPS ingress, exact-origin CORS, request limits, rate limiting, bot/abuse controls, schema validation and structured redacted logs.
- Seller, buyer enquiry, product listing, quotation, order, payment-attempt and audit-event data contracts.
- Versioned migrations; least-privilege database roles; no public database access.
- Authentication and role-based authorization for seller and MUKUL-admin functions; MFA for privileged users.
- Privacy notice, purpose limitation, retention/deletion, data-subject request and incident processes before collecting real personal data.

### Stage B — seller onboarding and moderation
- Collect minimum seller identity/contact, business type, operating district, product categories and provider onboarding evidence.
- Verify seller identity/business documents through an authorized review process; store restricted document references, not public URLs.
- Verify payment receiving account ownership and provider approval separately from general seller approval.
- States: draft → submitted → under_review → approved / rejected / suspended.
- Payment capability states: not_submitted → pending_verification → verified / rejected / suspended.
- No public seller listing or checkout until the relevant approvals pass.

### Stage C — buyer enquiries and quotations
- Persist buyer enquiries with unique reference IDs, product/grade, quantity/unit, delivery district, target date and contact preference.
- Apply consent, anti-spam/rate limits and minimum-data collection.
- Route enquiries only to approved sellers; seller responses and status changes are auditable.
- Buyer may compare quotations; an enquiry is not an order and does not create a payment obligation.

### Stage D — order lifecycle
- Create an order only after buyer accepts a seller quotation.
- Freeze agreed product, grade, quantity, unit, price, delivery terms, taxes/fees if applicable, seller identity and cancellation/refund terms.
- Use explicit states: pending_seller_confirmation → confirmed → awaiting_payment → payment_pending → paid (verified) → fulfilment → completed; also cancelled, expired, disputed and refund_pending/refunded where supported.
- Use idempotency keys and database constraints to prevent duplicate order/payment records.
- Seller is the payee; the order must identify the exact seller and verified receiving route.

### Stage E — provider integrations (sandbox first)
- Integrate each provider only against provider-issued documentation and credentials, server-side.
- Never put API secrets, signing keys, private keys, merchant credentials, PINs or OTPs in browser JavaScript, Git, logs or support tickets.
- Generate a unique payment attempt per retry; bind it to order, seller, provider, currency and server-calculated amount.
- Treat browser redirects and screenshots as untrusted. Verify payment server-to-server using provider-approved status verification; validate merchant, amount, currency, order/attempt reference and final status.
- Enforce callback idempotency, replay protection, timeout handling, reconciliation and exception queues.
- Do not mark an order paid from a client-side success message or uploaded receipt alone.
- Do not advertise refunds unless provider support and seller process are confirmed and tested.

### Stage F — controlled live pilot
- Written provider approval for the precise seller-direct marketplace flow.
- Approved legal/compliance assessment, seller terms, buyer terms, privacy/consumer disclosures and dispute/refund process.
- Security review, abuse testing, backup/restore drill, monitoring, incident and rollback runbooks.
- Pilot with a small, manually approved seller cohort and transaction limits set by provider agreement.
- Live activation is a separate approval; this document does not authorize production deployment, DNS/Cloudflare changes or live payments.

## 4. Minimum data model (logical)

| Entity | Core fields | Access |
|---|---|---|
| sellers | seller_id, legal_name, business_type, district, status, created_at | Seller own record; authorized admin |
| seller_verifications | seller_id, check_type, evidence_ref, reviewer_id, status, reviewed_at | Restricted admin only |
| seller_payment_methods | seller_id, provider, merchant_reference, capability, verification_status, verified_at | Restricted admin; safe display only |
| buyer_enquiries | enquiry_id, buyer_contact_ref, product_spec, quantity, unit, destination, required_by, status | Buyer own; matched approved sellers; admin |
| quotations | quote_id, enquiry_id, seller_id, unit_price, currency, terms, expires_at, status | Buyer and issuing seller |
| orders | order_id, quote_id, buyer_ref, seller_id, immutable_terms_snapshot, amount_minor, currency, status | Buyer, seller, admin |
| payment_attempts | attempt_id, order_id, seller_id, provider, provider_reference, amount_minor, currency, status, verified_at | Buyer/seller safe subset; restricted operations |
| audit_events | event_id, actor_id, entity_type, entity_id, action, timestamp, redacted_metadata | Authorized audit/admin |

No card PAN/CVV, wallet PIN, OTP, passwords or provider private keys are stored. Personal data and evidence documents require approved retention and access policies.

## 5. Acceptance criteria

- Seller cannot publish or receive an order until seller approval and payment-method verification are complete.
- A seller can access only their own enquiries, quotations, listings and orders.
- A buyer can access only their own enquiries and orders.
- Admin actions require MFA, least privilege and immutable audit events.
- Payment amount is calculated and locked server-side from the accepted quotation/order.
- Invalid signature/status, wrong merchant, amount mismatch, currency mismatch, expired attempt, duplicate callback and replay tests all fail closed.
- An unverified payment never changes an order to paid.
- Provider outage or delayed callback leaves a visible pending/exception state; no false success.
- No credentials or sensitive payment data appear in frontend assets, logs, Git history or API responses.
- Desktop/mobile and Bangla/English tests pass without changing existing homepage, calculators, Farm Records, crop guidance or existing demo behaviour.
- Automated staging checks pass; production deployment remains a separate approval.

## 6. External regulatory and provider references to verify during onboarding

- Bangladesh Bank, Mobile Financial Services Regulations, 2022: https://www.bb.org.bd/mediaroom/circulars/psd/feb152022psd04e.pdf
- Bangladesh Bank Payment Systems Department: https://www.bb.org.bd/en/index.php/financialsystems/paysystems
- bKash Merchant: https://www.bkash.com/en/business/merchant
- bKash Online Business: https://www.bkash.com/en/business/online-business
- bKash Developer Portal: https://developer.bka.sh/
- Nagad official site / merchant service: https://nagad.com.bd/services/?service=merchant-pay

Provider features, onboarding requirements, settlement terms and technical documentation must be reconfirmed directly with each provider. Public marketing pages are not proof of approval for a marketplace or seller-direct integration.

## 7. Explicit exclusions

No live payment, production API, Cloudflare/DNS change, production database, seller payout, pooled funds, escrow, split settlement, automated KYC vendor, scraping, public document upload or changes to existing MUKUL business logic are included in this staging plan.
