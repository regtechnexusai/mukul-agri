# MUKUL Phase 3B — Operating Model & Feasibility Readiness Pack

**Status:** Prepared for review; not approved for implementation or pilot  
**Prepared:** 26 December 2026  
**Repository:** regtechnexusai/mukul-agri  
**Branch:** phase-3b/operating-model-readiness  
**Classification:** Documentation-only; no production or live-service impact  
**Predecessor:** `docs/MUKUL-PHASE-3A-ECOSYSTEM-DISCOVERY-REGISTER.md`

## 1. Purpose and decision sought

This pack translates the Phase 3A discovery hypothesis into a controlled Stage 3B operating-model design for the proposed **Agricultural Service & Export-Readiness Navigator**.

It is a readiness framework, not evidence that the proposed service has market demand, a viable commercial model, confirmed partners, lawful source-reuse rights or sufficient operating capacity. No interviews, surveys, partner confirmations, legal opinions, cost quotations or field verification are claimed.

**Decision sought:** review the proposed operating model and approve only the bounded discovery/validation activities described here. Approval of this document does not authorise code implementation, public listings, provider onboarding, personal-data collection, external partner contact, transactions, payments or a live pilot.

## 2. Design principles and service proposition

### 2.1 Proposed proposition

Provide a lightweight bilingual information service that helps a defined user understand:
- the questions to resolve before approaching an agricultural service provider or exploring an export pathway;
- which competent authority or official source is relevant;
- which requirements are product- and destination-dependent;
- what evidence is current, what is unverified, and when a human/authority confirmation is required.

The Navigator is an educational signposting service. It is not a regulator, customs broker, export agent, legal adviser, certifier, laboratory, inspection body, marketplace or guarantee of compliance.

### 2.2 Non-negotiable design principles

1. **Evidence before assertion:** each substantive requirement must have an exact source, scope, version/date, review date and accountable reviewer.
2. **No false authority:** distinguish official requirements from MUKUL explanation and unresolved research questions.
3. **Product/destination specificity:** never present a generic checklist as universally applicable.
4. **Data minimisation:** no account, identity-document, farm-record or sensitive personal-data collection in the prototype.
5. **No transaction intermediation:** no buyer/seller matching, quotes, booking, orders, payments, escrow or commissions.
6. **Human accountability:** content approval, complaints, security and release decisions must have named accountable owners before launch.
7. **Accessible delivery:** Bangla and English, low-bandwidth design, mobile-first layout and accessible interaction.
8. **Reversibility:** staging isolation, feature disablement, documented rollback and no dependency on production data.

## 3. Scope and service blueprint

| Layer | In-scope Stage 3C prototype capability | Out of scope |
|---|---|---|
| Entry | Clearly labelled information-only prototype; choose language | User accounts, profiles or identity verification |
| Learning | Generic export-readiness learning sequence and glossary | Automated legal/regulatory advice |
| Source library | Curated official links with metadata and review status | Scraping, mirroring or bulk republication without permission |
| Pathway | Explain decision points and questions for a selected illustrative product/destination only after source review | Claiming one pathway applies to all commodities/markets |
| Evidence | Show source date, applicability, reviewer and limitations | MUKUL-issued certification or compliance status |
| Feedback | Optional non-identifying feedback with no free-text personal data | Contact forms, uploads, precise location or farmer records |
| Support | Direct users to the competent authority/source | MUKUL case management, brokerage or dispute adjudication |

**Prototype data:** synthetic examples only. No real provider, buyer, farmer, facility, partner or transaction records.

## 4. User groups and validation hypotheses

The following are hypotheses from desk discovery, not validated findings.

| Candidate user group | Hypothesis to test | Evidence required | Validation outcome |
|---|---|---|---|
| Export-oriented SME / producer group | Users struggle to identify the correct sequence of product- and destination-specific checks | Interviews across more than one organisation; examples of recent information journeys | Confirm / revise / reject the problem |
| Farmer/producer-group representative | Users need plain-language explanations of what to ask before engaging a buyer or service provider | Interviews; current information sources; trust concerns | Define whether this is a separate use case or outside MVP |
| Extension/research professional | A versioned official-source register could reduce outdated or decontextualised guidance | Reviewer feedback; source correction process; permissible-use terms | Confirm content governance model |
| Buyer/processor or service operator | Standardised information questions may improve enquiry quality | Interviews; required fields; conflicts and misuse risks | Research only; no public listings in MVP |

### Validation safeguards
- Obtain informed consent before any interview or survey.
- Explain purpose, voluntary participation, recording/transcription choices, retention and withdrawal.
- Do not collect NID, bank details, precise farm coordinates, health data or commercially sensitive records.
- Do not imply government endorsement or promise access to finance, buyers, export markets or services.
- Record negative and dissenting feedback, non-users and reasons for non-adoption.
- Keep participant notes access-controlled; do not place identifiable notes in the public GitHub repository.
- No external organisation is contacted until the user separately approves the outreach scope, message and recipient category.

## 5. Operating model and accountability

No individual or institution is appointed by this document. The roles below are mandatory role definitions; named owners and deputies must be approved before Stage 3C.

| Role | Core accountability | Minimum control evidence |
|---|---|---|
| Product owner | Scope, prioritisation, acceptance and release recommendation | Approved scope, decision log, risk acceptance |
| Content owner | Source register, content lifecycle and correction | Source inventory, review calendar, change history |
| Technical reviewer | Technical accuracy within assigned subject | Review record, qualifications/role, limitations |
| Bangladesh export/regulatory reviewer | Product/destination applicability and competent-authority referral | Exact source review, dated written comments |
| Bangla language reviewer | Meaning-preserving Bangla translation and readability | Versioned bilingual review sign-off |
| Privacy/security reviewer | Data minimisation, security and privacy assessment | Threat/privacy review and test evidence |
| Accessibility/UX reviewer | Mobile, low-bandwidth and accessible usability | Test results and remediation log |
| Incident/complaints owner | Receive, triage and escalate reported content/service harms | Published process, monitored channel, escalation matrix |
| Release approver | Independent go/no-go decision | Signed release checklist and rollback confirmation |

One person may hold more than one role only where conflicts are documented and an independent reviewer covers high-risk decisions. Content authors must not self-approve high-impact regulatory claims.

### RACI summary

R = responsible; A = accountable; C = consulted; I = informed.

| Activity | Product | Content | Regulatory reviewer | Security/privacy | Release approver |
|---|---|---|---|---|---|
| Scope and user problem | A/R | C | C | C | I |
| Source register maintenance | I | A/R | C | I | I |
| Regulatory applicability sign-off | I | R | A | C | I |
| Privacy/threat assessment | C | I | I | A/R | I |
| Bilingual publication review | I | A/R | C | I | I |
| Staging acceptance | A/R | R | C | R | I |
| Release/rollback decision | C | C | C | C | A/R |

## 6. Content and source governance

### 6.1 Required source metadata

Every source item must include:
- source_id and content topic;
- exact title and issuing authority;
- canonical URL and document identifier, where available;
- publication date, effective date, amendment/revision date and version (as applicable);
- access date and last verified date;
- commodity, product form, destination and user scope;
- mandatory / conditional / explanatory classification;
- exact section/page/article supporting the statement;
- source reuse permission and permitted presentation method;
- reviewer, review outcome, next review date and superseded status.

If an effective date or permission cannot be established, show it as unknown and do not imply currency or reuse permission.

### 6.2 Content lifecycle

1. Discover candidate source.
2. Confirm publisher authenticity and exact document.
3. Check current status, amendments, effective date and scope.
4. Determine whether link-only use, quotation, reproduction or automated access is permitted.
5. Draft a plain-language explanation without expanding the source's meaning.
6. Obtain relevant technical/regulatory review and Bangla review.
7. Publish only after approval; show review date and limitations.
8. Monitor for source change, correction or withdrawal.
9. Suspend or mark content when currency or applicability is uncertain.
10. Retain version history and decision evidence.

### 6.3 Review triggers

Review a source when an authority publishes an amendment, a source URL changes, a user reports a credible error, a reviewer identifies a scope mismatch, or the scheduled review date arrives. High-impact regulatory content should be checked before each release and at a review interval set by the accountable regulatory reviewer. Do not invent a universal review interval.

### 6.4 Source permission rule

A publicly accessible webpage is not automatically licensed for scraping, republication, bulk extraction or commercial reuse. Default to a link and short factual description unless the source owner’s terms or written permission support more. Record the permitted use and evidence. DAM, BAMIS and other data feeds remain link-only until access, reuse, attribution, methodology and commercial-use terms are confirmed.

## 7. Trust, complaints and incident model

The Stage 3C information-only prototype does not verify or list service providers. If a later phase proposes provider records, it must first approve a separate operating model covering identity evidence, scope-specific verification, expiry, re-verification, conflicts, suspension, appeals and complaint capacity.

### 7.1 Prototype feedback handling

- Provide a clear route to report an inaccurate or outdated source.
- Do not ask for names, phone numbers, NID, farm location or attachments.
- Explain that feedback is not an official complaint to a regulator or service provider.
- Assign an internal owner and response target before enabling the channel.
- Log issue category, source reference, severity, received date, decision and closure date without unnecessary identifiers.
- Remove or correct disputed content promptly where credible risk exists; preserve a restricted audit record.
- Refer users to the competent authority for official complaints or decisions.

If no monitored owner/channel is available, do not enable a feedback submission function; provide source links and a non-transactional correction instruction instead.

### 7.2 Incident severity

| Severity | Example | Minimum response |
|---|---|---|
| Critical | Content could cause material safety, legal or financial harm; unauthorised data exposure; impersonation of an authority | Disable affected content/feature, escalate immediately to accountable owners, preserve evidence, assess notification/referral duties |
| High | Materially outdated or wrong product/destination requirement | Suspend affected pathway, obtain reviewer decision, publish correction history |
| Medium | Broken link, incomplete metadata or translation ambiguity | Mark/repair, record owner and due date |
| Low | Cosmetic or non-material usability issue | Prioritise in backlog and regression test |

No statutory notification deadline is prescribed here. Any legal notification duty must be assessed by qualified counsel against applicable law and facts.

## 8. Privacy, security and technical control requirements

### 8.1 Data boundary

Stage 3C must not collect or process:
- national identity or identity-document images;
- bank/payment credentials or account details;
- precise GPS or farm coordinates;
- farmer records, crop histories or identifiable production data;
- buyer/seller contact lists or private commercial documents;
- health, biometric or other sensitive personal data.

Synthetic sample data must be visibly labelled. Feedback must be non-identifying. Avoid analytics events that reveal sensitive user choices or precise location.

### 8.2 Security baseline

- Keep prototype on an isolated staging origin or explicitly isolated preview; verify this before implementation.
- No production secrets, credentials, APIs, databases, Worker bindings or service tokens.
- No cross-environment database or storage bindings.
- No third-party scripts or analytics unless separately reviewed and approved.
- Apply content-security and transport controls supported by the existing architecture.
- Validate all rendered content; encode output and avoid unsafe HTML injection.
- Keep dependencies minimal and pinned; review known vulnerabilities.
- Apply least privilege to repository and deployment credentials.
- Keep audit evidence free of secrets and personal data.
- Add a feature-disable switch and documented rollback.
- Run accessibility, mobile, low-bandwidth, link integrity, bilingual and regression tests.
- Confirm existing Farm Records, calculators, classifier and current site navigation remain unchanged.

This is a control baseline, not a claim that any implementation has been tested.

## 9. Cost and sustainability model

No monetary estimates are supplied because staffing rates, scope, vendor quotes, review frequency and support coverage are unknown.

Before Stage 3C, estimate separately:
- one-time content research and source validation;
- Bangla translation and independent language review;
- technical/regulatory review effort;
- design, implementation and accessibility testing;
- security/privacy review and remediation;
- hosting, monitoring and backup costs;
- source-change monitoring and periodic re-review;
- feedback/incident handling capacity;
- contingency and maintenance.

Use this model:

**Total initial cost** = discovery + content validation + translation/review + design/build + security/accessibility testing + contingency.

**Monthly operating cost** = hosting/monitoring + content maintenance + reviewer time + support/incident capacity + maintenance contingency.

For each estimate, record quantity, unit, rate, source/quote, date, owner and confidence. Separate cash cost from internal staff time. Do not count volunteer or uncommitted partner capacity as free operating capacity.

**Financial gate:** a named budget owner must approve a one-time ceiling, monthly run-rate ceiling and contingency before build approval.

## 10. MVP definition and acceptance criteria

### Proposed Stage 3C MVP
- Bilingual landing page with clear information-only disclaimer.
- One generic learning pathway.
- A limited source register of exact official sources that have passed document-level review.
- One illustrative product/destination pathway only if all relevant current sources, applicability and reuse terms are confirmed; otherwise use a generic non-prescriptive learning example.
- Source metadata, last-reviewed date, limitations and correction status.
- Accessible, mobile-first, low-bandwidth interface.
- Synthetic examples only.
- No login, forms collecting personal data, provider listings, matching, booking or payment.

### Acceptance criteria
1. Product owner signs off the narrow scope and explicit exclusions.
2. Each substantive regulatory statement has an exact, current, applicable source and reviewer sign-off.
3. Source reuse permission is recorded; otherwise link-only presentation is used.
4. Bangla and English convey equivalent meaning and limitations.
5. All examples are synthetic and labelled.
6. No personal or sensitive data is collected or transmitted.
7. No production secrets, services, data stores or bindings are reachable.
8. Existing MUKUL features and architecture pass regression checks.
9. Keyboard, screen-reader labels, responsive/mobile and low-bandwidth tests pass.
10. Broken links, outdated-source and correction workflows are tested.
11. Feature disablement and rollback are demonstrated in staging.
12. Security/privacy and release approvers sign the evidence pack.

## 11. Stage gates and decision matrix

| Gate | Required evidence | Decision |
|---|---|---|
| 3B-1: Problem validation | Direct evidence from at least two relevant stakeholder segments; problem frequency/severity and dissent recorded | Continue, revise or stop |
| 3B-2: Content feasibility | Exact source set, applicability, current status and reuse terms for selected scope | Continue or narrow scope |
| 3B-3: Operating ownership | Named product/content/regulatory/security/privacy/incident/release owners and deputies | Continue or hold |
| 3B-4: Legal and risk | Written review of disclaimers, liability, source use, privacy and any proposed commercial model | Continue, revise or stop |
| 3B-5: Cost and capacity | Approved budget ceiling, monthly run-rate, reviewer capacity and support coverage | Continue or hold |
| 3B-6: Build authorisation | Approved prototype spec, test plan, staging isolation, rollback and explicit written implementation approval | Authorise Stage 3C only |

A failed or incomplete gate is a hold, not an implied approval. No weighted score can override a critical legal, privacy, security or operational blocker.

## 12. Required validation plan and evidence templates

### 12.1 Interview plan (not yet conducted)

Suggested initial qualitative sample: 2–3 participants in each of two or more relevant segments, subject to feasibility and informed consent. This is an exploratory sample, not statistically representative and not a market-size estimate.

Use open questions:
- Tell me about the last time you tried to understand requirements for this product/service or destination.
- Where did you look first, and what was difficult to verify?
- Which step caused delay, extra cost or uncertainty?
- What would make an official source understandable and trustworthy?
- What information would you avoid sharing online?
- What would make this Navigator unhelpful or risky?
- What alternative do you currently use?
- Would you use a source-linked guide again, and in what situation?

Record segment, consent status, anonymised participant code, date, interviewer, question notes, evidence quote only with permission, theme, contradictory evidence and follow-up. Store identifiable consent records separately with restricted access; do not commit them to GitHub.

### 12.2 Source review record

| Field | Required entry |
|---|---|
| Source ID / exact title | Unique ID and exact official title |
| Issuer / canonical URL | Authentic issuing body and URL |
| Version / effective date | Exact date or “not established” |
| Product / destination scope | Explicit applicability and exclusions |
| Supporting section | Article, section, page or table |
| Reuse permission | Link-only / quote / reproduce / automated access; evidence |
| Reviewer / decision | Named role, date and approval status |
| Next review trigger | Date or event-based trigger |
| Publication status | Draft / approved / suspended / superseded |

### 12.3 Decision log

For each gate record: decision ID, date, evidence reviewed, decision-maker, conflicts, dissent, conditions, owner, due date and next review. Do not record a gate as passed based solely on a meeting or verbal assurance.

## 13. Open blockers and owner nominations

The following are unresolved and must not be treated as satisfied:

- Direct user validation has not been performed.
- No user segment or product/destination combination has been selected on validated evidence.
- No named accountable product, content, regulatory, Bangla, security/privacy, incident or release owner has been appointed.
- No official source reuse permissions have been obtained.
- No Bangladesh legal review has been completed.
- No budget, operating-cost ceiling or support capacity has been approved.
- No external partner or service provider is confirmed.
- No staging prototype implementation approval exists.

**Owner nomination template (to be completed by project leadership):**

| Role | Named owner | Deputy | Authority / evidence | Conflict check | Approval date |
|---|---|---|---|---|---|
| Product owner | Pending | Pending | Pending | Pending | Pending |
| Content owner | Pending | Pending | Pending | Pending | Pending |
| Regulatory reviewer | Pending | Pending | Pending | Pending | Pending |
| Bangla reviewer | Pending | Pending | Pending | Pending | Pending |
| Security/privacy reviewer | Pending | Pending | Pending | Pending | Pending |
| Incident/complaints owner | Pending | Pending | Pending | Pending | Pending |
| Release approver | Pending | Pending | Pending | Pending | Pending |
| Budget owner | Pending | Pending | Pending | Pending | Pending |

## 14. Risk register

| ID | Risk | Inherent rating | Required treatment / exit condition |
|---|---|---|---|
| P3B-01 | User problem is not sufficiently evidenced | High | Conduct consent-based validation; stop or revise if value is not demonstrated |
| P3B-02 | Incorrect or outdated regulatory content | Critical | Exact source, scope and reviewer sign-off; suspend on uncertainty |
| P3B-03 | Unauthorised source reuse | High | Link-only until written/terms-based permission is documented |
| P3B-04 | Implied government/partner endorsement | High | Clear disclaimers; no logos or partner claims without permission |
| P3B-05 | Personal/commercial data leakage | High | No collection in MVP; minimise logs; security/privacy review |
| P3B-06 | Unfunded ongoing content maintenance | High | Budget and named reviewer capacity before build |
| P3B-07 | Feedback channel without response capacity | High | Do not enable without monitored owner and escalation process |
| P3B-08 | Scope creep into marketplace/transactions | Critical | Explicit exclusions, feature flags, separate approval gate |
| P3B-09 | Existing MUKUL feature regression | High | Isolated staging and regression evidence |
| P3B-10 | Digital exclusion or poor comprehension | Medium | Bangla, mobile, accessibility and low-bandwidth testing |

## 15. Stage 3B exit assessment

| Requirement | Current status |
|---|---|
| Operating-model design documented | **Prepared in this pack** |
| User problem validated by direct evidence | **Pending** |
| Product/destination scope selected on evidence | **Pending** |
| Named accountable owners | **Pending** |
| Exact source set and reuse permissions | **Pending** |
| Bangladesh legal review | **Pending** |
| Privacy/security review of proposed implementation | **Pending** |
| Cost ceiling and operating capacity | **Pending** |
| Stage 3B sign-off | **Not granted** |
| Stage 3C implementation approval | **Not granted** |
| Stage 3D pilot approval | **Not granted** |

## 16. Change-control and security boundary

This pack is documentation only. It does not change application code, user-facing pages, Farm Records, calculators, classifier behaviour, authentication, APIs, databases, Cloudflare Workers, DNS, secrets, payments, production configuration or data collection. It does not contact external organisations, conduct interviews or collect participant data.

Keep this work on the feature branch for review. Do not merge or deploy it without review and explicit approval. Any Stage 3C implementation must be separately authorised, staging-only, isolated from production, tested for regression and accompanied by rollback evidence. Any public pilot, provider listing, personal-data processing or transaction feature requires a separate written decision with scope and controls.

---

**Recommended next decision:** review this readiness pack, nominate accountable owners and authorise a narrowly scoped, consent-based user-validation exercise. Do not approve Stage 3C until the evidence and exit gates in Sections 11 and 15 are satisfied.
