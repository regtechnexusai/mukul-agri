# MUKUL Agri Market — Seller Onboarding & Verification Readiness

**Status:** Staging design specification only. No live seller registration or personal-data collection is enabled.

## 1. Purpose and boundary

Define the minimum controlled workflow required before a seller can publish a real listing or receive an order through MUKUL.

- Seller onboarding and seller payment-method verification are separate decisions.
- A seller must not be represented as verified merely because a form was submitted.
- No identity documents, national ID numbers, bank details, wallet credentials, PINs or OTPs are to be collected by this scaffold.
- Do not enable public registration until the privacy notice, lawful purpose, retention schedule, access controls, secure evidence storage and operational review are approved.
- MUKUL remains a discovery and facilitation platform under the seller-direct payment model. MUKUL does not receive, pool, hold, escrow, split or settle seller funds.

## 2. Proposed seller lifecycle

| State | Meaning | Permitted action |
|---|---|---|
| draft | Seller profile not submitted | Seller may edit draft |
| submitted | Minimum profile submitted for review | No public listing |
| under_review | Authorized reviewer is checking evidence | No public listing or checkout |
| approved | Seller identity/business review passed | Listing eligibility may be granted separately |
| rejected | Review did not pass | No listing; reason communicated safely |
| suspended | Approval temporarily withdrawn | Hide listings; block new orders |

Transitions must be server-authorized and audited. A seller must not be able to set their own status to approved or suspended.

## 3. Minimum profile fields (future collection)

Collect only after the privacy and security gates are approved:

- Seller display name and legal/business name
- Seller type: individual farmer, cooperative, producer group, registered business or other reviewed category
- Contact channel and verification status (do not expose contact details publicly)
- Operating district and service area
- Product categories
- Preferred language
- Terms and privacy acknowledgement version and timestamp

Do not request a national ID number or upload identity documents through a public form in this phase. If evidence is later legally and operationally required, use restricted document storage and store only a non-public evidence reference in the application database.

## 4. Separate verification dimensions

### A. Seller identity/business review

Record:
- review type and policy version
- evidence reference (restricted, non-public)
- reviewer identifier
- decision and reason code
- reviewed timestamp
- next review date, if applicable

### B. Seller payment-method review

For each provider method, record:
- provider name
- seller-owned merchant/account reference (non-secret)
- capability: offline_manual, payment_link or online_checkout
- provider approval evidence reference
- ownership verification status
- reviewer and verification timestamp

A seller can be approved as a seller while their payment method remains unverified. Checkout must remain unavailable until the payment method is independently verified and the provider has confirmed the precise seller-direct use case in writing.

## 5. Authorization matrix

| Action | Seller | Reviewer | Marketplace admin |
|---|---:|---:|---:|
| View/edit own draft | Yes | No | Support only |
| Submit own profile | Yes | No | No |
| View own review status | Yes | No | Yes |
| Review evidence | No | Assigned only | Authorized |
| Approve/reject/suspend | No | Assigned reviewer | Authorized admin |
| Verify seller payment method | No | Assigned payment reviewer | Authorized admin |
| Change own approval state | No | No | No |

Privileged roles require MFA, least privilege and auditable access. Reviewers should not approve their own seller account or payment method.

## 6. Required controls before implementation

- Approved privacy notice, purpose limitation, retention/deletion schedule and seller terms.
- Documented seller acceptance and versioned consent/acknowledgement.
- HTTPS, exact-origin CORS, request size limits, rate limiting and abuse controls.
- Server-side validation and output encoding.
- Role-based access control and object-level ownership checks on every seller resource.
- Restricted evidence storage; no public object URLs.
- Redacted logs; no identity documents, secrets or full payment account data in logs.
- Audit events for submission, evidence access, reviewer assignment, decision, suspension and payment-method verification.
- Duplicate seller detection with a documented manual review process; do not automatically reject based only on a name match.
- Backup, restore, incident response and data-subject request procedures.
- Security testing for IDOR, privilege escalation, mass assignment, injection, CSRF where cookie sessions are used, and rate-limit bypass.

## 7. Acceptance tests for a future implementation

1. A newly submitted seller is not publicly discoverable.
2. A seller can read or edit only their own draft and profile.
3. A seller cannot set approval, verification or payment capability fields.
4. An unassigned reviewer cannot access restricted evidence.
5. A reviewer cannot approve their own account.
6. Rejected or suspended sellers cannot publish or receive new orders.
7. Seller approval alone does not enable checkout.
8. Unverified, suspended or provider-unapproved payment methods are never offered at checkout.
9. Every privileged status change creates an audit event.
10. Logs and API responses contain no identity-document content, credentials, PINs or OTPs.
11. Deletion/retention and access-request procedures work as approved.
12. Existing marketplace demo, homepage, Farm Records, crop guidance and calculators remain unchanged.

## 8. Release gates

Do not build public seller registration or connect a production database until the platform owner separately approves:
- privacy and legal review,
- hosting/database and authentication architecture,
- secure evidence-storage design,
- reviewer staffing and operating procedure,
- seller terms and dispute process,
- security test plan.

This specification does not authorize production deployment, DNS/Cloudflare changes, live seller onboarding, or payment activation.
