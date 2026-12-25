# MUKUL Agri Market — End-to-End Operating Procedures

**Status:** Pre-launch operating design. The marketplace remains a demo; these procedures do not mean live services are enabled.

## 1. Operating model and boundaries

- MUKUL facilitates discovery, enquiries, quotations and order records. The seller remains the supplier and payee under the selected **direct seller payment** model.
- MUKUL must not collect, pool, hold, escrow, split, route or settle independent sellers' funds.
- The platform's own bKash merchant account is for the platform's own provider-approved transactions only. It must not be used as a generic receiving account for independent sellers, and its number must not be published as a seller payment destination.
- bKash and Nagad remain disabled until written provider approval, seller-specific eligibility and secure integration are verified. A merchant-only account does not prove online gateway/API or marketplace permission.
- Screenshots, browser redirects and buyer-entered transaction IDs are not proof of payment. Verify through provider-approved server-to-server status checks or an approved seller-side account evidence process.
- Demo listings/prices remain synthetic and visibly labelled. Do not imply real stock, real sellers, live prices or firm offers.
- Never request or store wallet PINs, OTPs, passwords, card data, provider private keys or identity documents through public forms, chat or email.

## 2. Roles and segregation of duties

| Role | Responsibility |
|---|---|
| Buyer | Submit sourcing requirements, compare quotations, accept terms, confirm receipt or raise an issue |
| Seller | Complete onboarding, maintain accurate listings, quote, fulfil orders and handle seller-side refunds |
| Seller reviewer | Review seller identity/business evidence; approve, reject or suspend |
| Payment reviewer | Independently verify seller-owned payment method and provider permission |
| Marketplace operator | Moderate listings, route enquiries, monitor orders and complaints |
| System administrator | Maintain service, security, backups, access and audit logs |
| Compliance/privacy owner | Approve terms, privacy, retention, legal and provider boundaries |

Privileged roles require MFA, least privilege and audit logging. No person may approve their own seller account or payment method. Seller approval, listing approval and payment-method verification are separate decisions.

## 3. End-to-end lifecycle

`Seller application → seller review → payment-method review → listing submission → listing moderation → buyer RFQ → seller quotation → buyer acceptance → order confirmation → seller-direct payment → payment verification → fulfilment → delivery acceptance → completion / complaint / dispute`

A failed or pending gate stops the workflow. No client-side form may override a server-controlled status.

## 4. Seller onboarding and verification

### Intake
After privacy/security controls are approved, collect only necessary profile fields: display/legal name, seller type, verified contact status, operating district/service area, product categories, language preference and versioned terms/privacy acknowledgement.

Do not collect NID numbers or identity-document uploads through the current demo. If evidence is later legally required, use restricted document storage and store only a non-public evidence reference in the application database.

### Review
1. Assign a reviewer independent of the applicant.
2. Review evidence against an approved policy.
3. Record reviewer, policy version, evidence reference, decision, reason code and timestamp.
4. Return incomplete applications for clarification.
5. Apply decisions through server-authorized actions and create an audit event.

| Seller state | Meaning | Permission |
|---|---|---|
| draft | Not submitted | Seller-only editing |
| submitted | Awaiting review | No public listing |
| under_review | Evidence being checked | No public listing |
| approved | Seller review passed | May submit listings for separate moderation |
| rejected | Review failed | No listing or orders |
| suspended | Approval paused/withdrawn | Hide listings; block new orders |

Approval is not a product-quality certification or guarantee.

## 5. Seller payment-method verification

1. Seller identifies the proposed receiving provider/account.
2. Obtain provider-issued evidence of account ownership, merchant status and exact capability (manual receipt, payment link, online checkout or API).
3. Obtain written confirmation that the precise seller-direct marketplace use is permitted.
4. A designated reviewer checks ownership, legal-name match, approval reference, capability, currency and relevant provider terms.
5. Store only non-secret account reference, evidence reference, capability, reviewer and verification timestamp.
6. Store API credentials only in a managed secret manager after approval; never in Git, browser code, database rows, logs or support messages.
7. Suspend a method if approval expires/withdraws, ownership changes or suspicious activity occurs.
8. Checkout is unavailable unless both seller and exact payment method are verified for that transaction flow.

**Platform account rule:** the platform merchant account is not a seller account. Do not display it as a generic marketplace payment destination or use it to receive independent sellers' funds.

## 6. Product listing and moderation

A listing should specify product/category, variety/grade, quality attributes, quantity/unit, availability window, district, packaging/handling, fulfilment terms, price/currency/unit or “request quotation”, minimum order quantity, relevant evidence and image-use rights.

The operator checks:
- seller is approved and not suspended;
- category is permitted;
- product, quantity, unit, price and availability are clear;
- claims are supportable and not falsely certified;
- images are appropriate and authorized;
- no personal contact details, identity data or payment secrets are exposed;
- agricultural-input claims do not include unverified safety, efficacy or dosage claims.

| Listing state | Meaning | Visibility |
|---|---|---|
| draft | Seller editing | Seller only |
| submitted / under_review | Awaiting moderation | Not public |
| published | Moderation passed | Public, until expiry |
| changes_requested | Seller must amend | Not public/paused |
| rejected | Not eligible | Not public |
| paused / expired / removed | Unavailable or withdrawn | Hidden from new enquiries |

Published does not mean MUKUL has independently certified product quality. Price and availability must be reconfirmed before order acceptance.

## 7. Buyer enquiry / Request for Quotation (RFQ)

1. Buyer selects a listing or submits product, grade/specification, quantity/unit, destination, required date, packaging/handling and contact preference.
2. Display privacy notice and obtain required acknowledgement before storing/sharing contact data.
3. Validate server-side, rate-limit abuse and assign a unique enquiry reference.
4. Route only to approved sellers matching category and service area.
5. Share only the minimum buyer information needed to quote.
6. Record withdrawal/cancellation if buyer withdraws before order acceptance.

An enquiry is not an order, reservation, price guarantee or payment request.

## 8. Quotation and negotiation

Each quotation identifies seller and RFQ reference; product/grade, quantity/unit, unit and total price, currency and separate charges; delivery point/date/responsibility; packaging and inspection terms; validity/expiry; cancellation/return/refund terms; and seller payment route only if independently verified.

Preserve quotation versions. Any change to price, quantity, product or delivery terms requires a revised quotation. Buyer acceptance must be explicit and time-stamped. Expired/withdrawn quotations cannot be accepted.

## 9. Order creation and confirmation

Create an order only after buyer acceptance of a valid quotation and seller confirmation of availability. Freeze seller/buyer references, accepted quotation version, product/grade, quantity/unit, price/currency, delivery/inspection terms, payee/payment route, cancellation/refund/dispute terms and timestamps.

Suggested states:

| State | Control |
|---|---|
| pending_seller_confirmation | Buyer accepted; seller must confirm |
| confirmed | Seller confirmed; order terms frozen |
| awaiting_payment | Approved seller payment route exists |
| payment_pending | Buyer says payment initiated; not yet paid |
| paid_verified | Independent evidence confirms payee, amount, currency and reference |
| fulfilment | Seller preparing/dispatching |
| delivered_pending_acceptance | Delivery reported; buyer checks |
| completed | Buyer accepts or approved completion rule is met |
| cancelled | Cancellation under accepted terms recorded |
| disputed | Case raised; closure paused |
| refund_pending / refunded | Seller/provider refund evidence recorded |

Never allow a client-side request to set paid, completed, refunded or dispute-resolved states.

## 10. Seller-direct payment and reconciliation

Before showing payment instructions, verify seller status, seller-owned method, provider permission, amount calculated server-side, currency and order reference. The payee must be the seller under the direct-seller model, not MUKUL.

For API payments, verify server-to-server and validate signature, merchant, amount, currency, order/attempt reference, final status and timestamp. Use unique payment attempts, idempotency and duplicate-reference checks.

For a provider-approved manual route, seller confirms receipt against their own provider transaction history/statement; exceptions receive second-person review. A screenshot or buyer-entered transaction ID is untrusted. Pending, mismatched, reversed or ambiguous transactions remain pending/exception, never paid.

Reconcile order records with provider/seller evidence on an approved cadence. Track duplicate references, wrong payees/amounts, reversals, delayed callbacks and unallocated payments with owner, age, action and closure evidence. MUKUL records status evidence; it does not receive or hold funds.

## 11. Fulfilment and delivery

Seller records preparation/dispatch date, transport reference if relevant, dispatched quantity and agreed quality evidence. Buyer/recipient checks quantity, packaging, condition and agreed specification. Record acceptance, partial acceptance or rejection with timestamp and reason. Track outstanding quantity separately. MUKUL is not automatically the carrier, warehouse, insurer or guarantor. Do not represent a logistics partner as approved until due diligence and commercial terms are complete.

## 12. Cancellation, returns, refunds and disputes

Apply the terms accepted in the order; do not promise universal return rights or unverified refund timelines. Record case category, order reference, parties, timeline, evidence references and requested resolution. Assign an impartial case owner, preserve audit records, distinguish verified facts from each party's statements, and notify both parties of the reasoned outcome.

Possible outcomes include replacement, partial/complete refund, revised delivery, negotiated settlement or rejection, subject to applicable law and accepted terms. Any refund is executed by the seller/provider through the approved route. MUKUL must not pay out from pooled marketplace funds. Close only when outcome and evidence are recorded.

## 13. Complaints, fraud and safety escalation

Escalation triggers include suspected counterfeit/prohibited/unsafe goods, non-delivery, forged payment evidence, duplicate references, account takeover, suspicious seller/payment changes, harassment, data misuse or false certification.

Proportionate actions may include pausing a listing, suspending a seller/payment method, restricting access, preserving logs and referring to the provider or relevant authority. Record reasons and reviewability; do not disclose sensitive investigation details to unrelated users.

## 14. Admin operations and audit

Every material event records event ID/time, actor/role, action/entity, prior and new state, reason, evidence reference, request/correlation ID and redacted metadata. Log seller review, payment verification, listing moderation, RFQ routing, quotation acceptance, order changes, payment verification, fulfilment, cancellation, refund, dispute, admin access and data export/deletion.

Require MFA for admin access, periodic access review, least privilege, backups/restore tests, incident procedures, access revocation and release/rollback controls.

## 15. Privacy and security prerequisites

Before real user data is collected:
- approve privacy notice, buyer/seller terms, purposes, lawful basis, sharing disclosures and retention/deletion schedule;
- define controller/processor roles and vendor access;
- implement authentication, privileged MFA, RBAC and object-level ownership checks;
- use HTTPS, exact-origin CORS, server-side validation, rate limits, abuse controls and secure sessions;
- encrypt restricted evidence and log evidence access;
- redact logs; never log credentials, PINs, OTPs or identity documents;
- implement access/correction/deletion requests and incident response;
- test IDOR, privilege escalation, mass assignment, injection, CSRF where applicable, replay, duplicate requests and rate-limit bypass;
- test backup encryption and restoration.

Retention periods, legal bases, KYC requirements and consumer obligations require qualified Bangladesh legal/compliance review; this document does not determine them.

## 16. Monitoring and management information

Proposed indicators (not current results): seller applications by status/age; verification turnaround; payment methods pending/verified/suspended; listing approval/rejection/expiry; RFQ response rate; time to first quotation; quotation-to-order conversion; order cancellation and fulfilment exceptions; delivery acceptance; complaint/dispute ageing; payment exceptions/reconciliation breaks; fraud/safety incidents; privacy requests and security incidents.

Dashboards must distinguish production data from demo/sample data. Do not publish performance claims until actual data is available and quality-controlled.

## 17. Staged launch gates

| Gate | Required state | Permitted scope |
|---|---|---|
| 0 — demo (current) | Static page and synthetic data; local browser previews only | Demonstration only |
| 1 — backend staging | Separate staging API/DB, authentication, roles, audit, seller/listing/RFQ/order workflows tested with synthetic data | Staging only; no production personal data |
| 2 — provider/legal readiness | Written bKash/Nagad approval for exact seller-direct flow; seller-specific onboarding; approved terms/privacy/refund/dispute; security review | Controlled readiness testing |
| 3 — pilot approval | Owner approves named seller cohort, geography, categories, limits and pilot window; rollback and reconciliation tested | Limited pilot only |
| 4 — live activation | Separate explicit owner approval immediately before activation | Only approved features/providers |

Merging code or deploying a static page does not pass a launch gate.

## 18. Current readiness register

| Capability | Current status |
|---|---|
| Marketplace discovery page | Exists; demo only |
| Buyer/seller preview forms | Browser-only; not submitted or saved |
| Seller lifecycle specification | Documented |
| bKash/Nagad configuration placeholders | Staging scaffold; disabled |
| Seller payment-method schema baseline | Documented in staging SQL |
| Persistent seller registration backend | Not implemented |
| Listing moderation backend | Not implemented |
| Persistent RFQ/quotation/order workflow | Not implemented |
| Delivery/dispute case management | Not implemented |
| Payment initiation/callback/reconciliation | Not implemented |
| Production marketplace API/database | Not approved or deployed |
| Seller-direct provider permission | Pending written confirmation |
| Public seller onboarding/live payments | Not authorized |

## 19. Change control

This is a proposed operating baseline, not legal advice or provider authorization. Review with the platform owner, Bangladesh legal/compliance adviser, security owner and providers before implementation. Changes to fund flows, payment model, data collected, provider configuration, production infrastructure or live activation require documented approval. Existing MUKUL homepage, Farm Records, crop guidance, calculators and unrelated modules remain out of scope.
