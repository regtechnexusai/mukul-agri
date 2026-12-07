# MUKUL Phase 3 — Agricultural Ecosystem Discovery & Design

**Status:** Planning / discovery only  
**Date:** 7 December 2026  
**Repository:** regtechnexusai/mukul-agri  
**Branch:** phase-3/agricultural-ecosystem-discovery  
**Production impact:** None; no production release or live integration is authorised by this document.

## 1. Purpose

Phase 3 explores how MUKUL can develop from a Bangladesh-focused agricultural knowledge and information platform into a responsible, partner-supported agricultural ecosystem. Work begins with demand validation, partner and service mapping, operating-model design and risk controls—not with an open marketplace or live transactions.

This plan follows the MUKUL 2.0 Strategic Development Reference dated 7 December 2026.

## 2. Phase 3 workstreams

1. **Buyer–seller discovery and verification**
   - Map user needs and discovery journeys for farmers, producer groups, aggregators, processors, wholesalers, retailers and institutional buyers.
   - Define evidence required to verify an organisation or participant, authorised representatives, business identity, contact channels and listing claims.
   - Design reporting, complaints, suspension and re-verification processes.
   - Do not publish real listings or imply verification until evidence and an accountable reviewer exist.

2. **Supply-chain and logistics information**
   - Map collection, transport, aggregation, handling and delivery information needs.
   - Identify potential service categories and partner responsibilities.
   - Do not quote availability, capacity, delivery times or prices without dated, attributable evidence.

3. **Storage and quality services**
   - Map storage types, service locations, capacity, commodity suitability, quality requirements and handling standards.
   - Define evidence and review requirements for any facility or service listing.
   - Do not certify facilities or guarantee quality based solely on self-declared information.

4. **Export-readiness information**
   - Create an educational pathway covering product/market research, applicable standards, documentation, traceability, testing/certification and competent-authority requirements.
   - Every jurisdiction-specific requirement must be checked against current official sources before publication.
   - Do not imply that MUKUL is an exporter, certifier, customs broker or government authority.

5. **Institutional and research partnerships**
   - Identify potential public, academic, research, finance and private-sector partner categories.
   - Define a partner due-diligence checklist, role boundaries, data-sharing principles and conflict-of-interest controls.
   - No institution or organisation is a MUKUL partner unless a documented agreement or independently verifiable confirmation exists.

## 3. Stage sequence

### Stage 3A — Ecosystem discovery (first deliverable)
- Define user segments and their priority jobs-to-be-done.
- Prepare a service and stakeholder map for the five workstreams.
- Record Bangladesh-specific constraints and evidence gaps.
- Identify potential pilot use cases without naming unconfirmed partners.
- Prepare a prioritised opportunity register with user value, feasibility, trust risk, operating cost and dependencies.

**Exit evidence:** documented user problems, evidence-backed service categories, priority ranking, and explicit no-go items.

### Stage 3B — Operating model and trust framework
- Define participant/service-provider onboarding and verification tiers.
- Define listing fields, evidence standards, review cadence and expiry/re-verification.
- Define complaints, dispute, fraud reporting, takedown and appeal workflows.
- Define commercial boundaries, disclosures, liability allocation and referral rules.
- Define privacy, consent, retention, access control and audit-trail requirements.

**Exit evidence:** reviewed operating model, trust and safety controls, privacy/security review, and named accountable owners.

### Stage 3C — Non-transactional prototype
- Build a staging-only, clearly labelled prototype for the highest-priority use case.
- Use synthetic examples only; do not expose real personal or business information.
- No payments, escrow, order placement, messaging, location tracking, user-generated public listings or external data feeds.
- Test accessibility, Bangla/English usability, mobile/desktop behaviour, abuse cases and moderation workflows.

**Exit evidence:** test report, user feedback, risk register, cost estimate and rollback plan.

### Stage 3D — Controlled pilot proposal
- Select a narrow geography, commodity/service category and participant group only after discovery evidence.
- Obtain written partner permissions and participant consent.
- Define pilot owner, agronomy/technical reviewers where relevant, success measures, service levels, complaint handling, monitoring and exit criteria.
- Submit a separate implementation and release proposal.

**Exit evidence:** explicit written approval for the named pilot scope. A general Phase 3 start does not approve public launch or production transactions.

## 4. Initial prioritisation criteria

Score candidate use cases against:
- Demonstrated user need and frequency.
- Measurable benefit to farmers or other intended users.
- Availability of credible, verifiable providers or institutional sources.
- Trust, fraud, safety and reputational risk.
- Operational burden and ability to resolve complaints.
- Legal, regulatory, privacy and contractual dependencies.
- Build and recurring operating cost.
- Ability to test safely without payments or sensitive personal data.

Do not select a workstream solely because it is technically easy to build.

## 5. Mandatory trust and data controls

Any future provider/listing record should, where applicable, capture:
- Record type and service category.
- Legal/operating name and relevant registration evidence, where applicable.
- Verification method, evidence reference, reviewer and verification date.
- Service area and precise limits of coverage.
- Commodity/service scope, capacity and constraints.
- Source of each material claim and last-confirmed date.
- Status: unverified, pending review, verified (scope-limited), suspended, expired or withdrawn.
- Complaints and review history, with access controls.

“Verified” must describe exactly what was checked; it must not imply a government endorsement, product-quality certification or guarantee of performance.

## 6. Out of scope until separately approved

- Public buyer/seller marketplace or public listings.
- Real participant onboarding or collection of identity documents.
- Order booking, contracts, payments, escrow, commissions or financial intermediation.
- Logistics booking or guaranteed service availability.
- Storage/facility certification or product-quality guarantees.
- Export brokerage, customs representation or legal advice.
- Live weather or market-price APIs and external AI inference.
- Changes to Farm Records, calculators, algorithms, classifier behaviour, authentication, payment systems, DNS, Cloudflare or production configuration.

## 7. Existing platform preservation

- Keep https://mukulagri.com/ and its independent repository boundary intact.
- Do not alter or delete existing Farm Records; preserve the current state.
- Do not modify calculators, algorithms, classifier behaviour, existing business logic or unrelated pages.
- Keep all Phase 3 work on this feature branch until reviewed.
- No merge to main, production deployment, DNS/Cloudflare change or public launch without separate explicit approval.

## 8. First deliverables

1. Bangladesh agricultural ecosystem stakeholder and service map.
2. User-segment and jobs-to-be-done matrix.
3. Opportunity and feasibility register across the five workstreams.
4. Verification, complaints and trust-control framework outline.
5. Recommended narrow prototype candidate, with evidence and rationale.
6. Phase 3 risk, dependency and cost register.

**Decision rule:** Phase 3 proceeds from discovery to design to prototype to controlled pilot through evidence-based gates. No partner, listing, price, service, certification or capability may be represented as operational or verified without evidence.
