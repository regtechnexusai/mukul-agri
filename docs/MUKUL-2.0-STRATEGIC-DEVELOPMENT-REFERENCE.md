# MUKUL 2.0 Strategic Development Reference

**Status:** Development planning baseline  
**Date:** 7 December 2026  
**Platform:** MUKUL Agriculture Hub — https://mukulagri.com/  
**Repository:** regtechnexusai/mukul-agri  
**Branch:** docs/mukul-2.0-phase-1-reference

## 1. Strategic positioning

**MUKUL Agriculture Hub — A Responsible Digital Agriculture & Intelligence Platform.**

MUKUL is a Bangladesh-focused digital agriculture knowledge and farm-support platform. Product messaging must distinguish existing, tested capabilities from planned or experimental capabilities. Do not imply that live weather feeds, verified market prices, agronomic diagnosis, seller verification, or external integrations are operational unless independently evidenced.

## 2. Strategic opportunity assessment

| Opportunity | Baseline assessment | Development direction |
|---|---|---|
| AI Crop Advisory | Existing Crop Care Helper and experimental model work; model output is not a confirmed diagnosis | Improve evidence-based symptom guidance, uncertainty messaging, escalation and expert referral |
| Soil & Fertilizer Intelligence | Educational material and prior soil-review work; no validated end-to-end soil interpretation service established | Build a source-backed learning module and a quality-controlled interpretation framework |
| Weather-to-Farm | Guidance concept exists; live weather integration is not established by this reference | Publish season-aware guidance first; consider API integration only after source, coverage and reliability review |
| Agricultural Market Intelligence | Market concepts/sample structures exist; verified live prices and seller records are not established | Define provenance, date, geography, unit, commodity and verification requirements before publication |
| Responsible AI & Expert Referral | Responsible-use principles and limitations are part of the project baseline | Make limitations, model provenance, evidence, human review and referral pathways explicit |

## 3. Phased roadmap

### Phase 1 — Knowledge Enhancement

**Objective:** Improve the reliability, traceability and usability of agricultural knowledge before introducing new live integrations.

Workstreams:

1. Bangladesh Smart Agriculture Guide — organize crop, season and regional guidance with clear scope and source references.
2. Soil & Fertilizer Education — explain soil sampling, pH, EC, nutrient units, laboratory reports, organic matter and responsible fertilizer decision-making.
3. Weather-aware Farming Guide — provide educational guidance for Aman, Aus and Boro seasons without presenting it as a live forecast.
4. Responsible AI & Expert Referral — distinguish educational information, model-generated suggestions and professional agronomic advice.
5. Trusted Knowledge Register — record source institution, document/title, publication date, access/review date, geography, applicable crop/season, reviewer and verification status.

Phase 1 acceptance criteria:

- Every substantive agronomic recommendation has a traceable, relevant source.
- Publication date and review date are visible where applicable.
- Units, measurement methods, crop context and geographic applicability are explicit.
- No fertilizer or pesticide dose is prescribed from incomplete soil data or an unverified image/model output.
- Uncertainty, limitations and referral/escalation guidance are clear.
- Bengali and English terminology is consistent and reviewed.
- Existing routes, calculators, crop guidance, classifier behaviour and business logic remain unchanged unless separately authorised.
- Mobile and desktop presentation is checked before any release proposal.

### Phase 2 — Intelligence Development

**Objective:** Convert validated knowledge into decision support only after data quality and operational controls are defined.

Candidate capabilities:

- Weather API integration with source attribution, location coverage, timestamp, stale-data handling and service-failure behaviour.
- Verified market-price intelligence with commodity, market/location, unit, observation date, source and verification status.
- Crop-, district- and season-aware decision support with explicit uncertainty and escalation.
- Agricultural Knowledge Assistant grounded in the approved knowledge register.

Entry gates:

- Named data providers and documented permissions/terms.
- Data provenance, freshness and coverage controls.
- Defined fallback behaviour when data are unavailable or stale.
- Test cases, monitoring, privacy and security review.
- Human agronomy review for high-impact recommendations.

### Phase 3 — Agricultural Ecosystem

**Objective:** Explore ecosystem services only when there is demonstrated user demand and credible partners.

Candidate areas:

- Buyer–seller discovery and verification.
- Supply chain and logistics information.
- Storage and quality services.
- Export-readiness information.
- Institutional and research partnerships.

No marketplace participant, buyer, seller, price, service or partnership should be represented as verified without evidence and an accountable verification process.

## 4. Soil and fertilizer data-quality controls

Soil interpretation must not proceed from isolated or implausible values. At minimum, capture:

- Laboratory or testing provider and report identifier (where appropriate).
- Sample date, location and sampling depth.
- Sampling method and laboratory/test method.
- Soil texture/type where known.
- Parameter name, numeric value and unit.
- Reference range, crop context and source of the interpretation threshold.
- Report limitations and reviewer status.

Quality checks must flag missing units, impossible or suspicious values, inconsistent methods, missing sample context and unsupported nutrient interpretations. A soil report is not, by itself, authority to prescribe a fertilizer dose; recommendations require crop, growth stage, location, soil context and applicable official guidance.

## 5. Responsible AI and model governance

- Experimental ONNX classifier output must be labelled experimental and must not be represented as a confirmed diagnosis.
- Do not activate Gemini Vision or another external vision service without an approved server-side design, privacy/security assessment, cost review and explicit release approval.
- Preserve model provenance: model name/version, source, evaluation dataset context, limitations, test date and known failure modes.
- Show uncertainty and provide safe next steps; route severe, ambiguous or high-impact cases to qualified human support.
- Do not infer treatment or chemical dosage solely from a photograph or model score.

## 6. Market and weather data publication controls

For weather information, retain provider/source, location granularity, observation/forecast timestamp, forecast horizon, update status and outage/staleness behaviour.

For market information, retain commodity/variety, market and district, price type (e.g. wholesale/retail/farmgate), unit, currency, observation date/time, source and verification status. Clearly label indicative or user-submitted values. Do not publish sample data as live market intelligence.

## 7. Change control and production boundary

- This document is a planning reference, not a production release.
- Work on a feature branch is separate from the live site.
- Do not merge to `main`, trigger a production release, change DNS, alter Cloudflare or custom-domain settings, or modify production configuration without explicit approval.
- Keep the independent MUKUL domain and repository boundary intact.
- Do not expand, delete or alter Farm Records as part of this roadmap; preserve the existing state unless a separate instruction is given.
- Do not change existing calculators, algorithms, classifier behaviour, page architecture or business logic without a separately scoped and approved change.
- A successful GitHub Actions run is not proof of live-domain, DNS, TLS, browser or device-level correctness.

## 8. Delivery sequence and evidence

| Sequence | Deliverable | Evidence required |
|---|---|---|
| 1 | Phase 1 content inventory and gap register | Page/content inventory with owner, status and priority |
| 2 | Source and evidence register | Primary/authoritative source, dates, applicability and review status |
| 3 | Soil & Fertilizer knowledge package | Technical review, unit/method checks and safe-use review |
| 4 | Responsible Crop Advisory content | Scenario tests, uncertainty and expert-referral review |
| 5 | Weather-aware farming guide | Bangladesh crop/season applicability and source review |
| 6 | QA and release candidate | Link, language, mobile/desktop and regression evidence |
| 7 | Release decision | Explicit production approval recorded separately |

## 9. Out of scope for this baseline

- Enabling live weather or market integrations.
- Activating AI diagnosis or external vision inference.
- Publishing unverified seller/buyer listings.
- Prescribing crop-specific fertilizer or pesticide doses without adequate evidence and context.
- Modifying Farm Records.
- Production deployment, DNS, Cloudflare or custom-domain changes.

---
**Governance note:** This reference establishes strategic direction and quality gates. Individual content and technical changes require their own evidence, review and release approval.
