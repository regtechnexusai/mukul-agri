# MUKUL 2.0 — Phase 2 Stage C Pilot Readiness Package

**Status:** Prepared for controlled review; not a live pilot approval  
**Prepared:** 26 December 2026  
**Repository:** `regtechnexusai/mukul-agri`  
**Release classification:** Documentation and governance only

## 1. Executive decision

The Phase 2 offline prototype and data-readiness baseline (Stages A/B) already exist in `/phase-2-lab/`. This package completes the next pre-live step: a controlled-pilot proposal, source register update, decision gates, test plan, and operational ownership requirements.

**It does not authorize or implement live data connections.** No API credentials, provider integrations, external AI inference, user-location collection, database, Farm Records, calculator, classifier, DNS/Cloudflare, authentication, payment, or production workflow changes are included.

Phase 2 must not be described as a live agricultural intelligence service until the separate provider, security, agronomy, privacy, cost, and release gates are approved and passed.

## 2. Current evidence-based source register

The following is a source-discovery assessment, not a licence or integration approval.

| Capability | Primary candidate | Evidence available on 26 Dec 2026 | Status / restriction |
|---|---|---|---|
| Official weather forecasts and warnings | Bangladesh Meteorological Department (BMD) | BMD portal lists forecasts, warnings and online data purchase. Its Climate Data Portal describes a paid request process, approved rates and terms restricting use/dissemination beyond the stated purpose. | **Official source identified; technical access and redistribution rights not approved.** Obtain written institutional permission and applicable terms before integration or republication. |
| Crop-weather advisories | Bangladesh Agro-Meteorological Information Service (BAMIS), DAE | BAMIS describes district advisories, national bulletins, weather/climate information, crop-weather calendars and advisories validated through the DAE Agromet Technical Committee. | **Strong official reference candidate.** Confirm current bulletin cadence, archive completeness, exact reuse conditions and whether any machine-readable service is permitted. |
| Market observations | Department of Agricultural Marketing (DAM) | DAM public portal exposes filters for division, district, upazila, market, wholesale/retail price type and date; date-stamped reports are publicly visible. | **Human-accessed public reference candidate.** Do not scrape or republish automatically until DAM confirms permitted access, methodology, units, attribution and reuse rights. |
| Crop/district/season suitability | BARC Crop Zoning / Agricultural Advisory Portal | Portal exposes district/upazila crop-suitability information and season/crop suitability categories. | **Official decision-support reference candidate.** Confirm dataset vintage, methodology, spatial resolution, variety assumptions and reuse permission before using as a recommendation engine. |
| Crop production and technical guidance | DAE, BRRI, BARI, BARC, SRDI | Institutions and publication portals are discoverable, but a homepage is not an approved technical document. | **Document-level review required.** Record exact title, edition, date, crop, variety, location, season, growth stage, units, limitations and agronomy reviewer. |

### Source links

- BMD: https://www.bmd.gov.bd/web/en/
- BMD Climate Data Portal and terms: https://dataportal.bmd.gov.bd/web/
- BAMIS About: https://www.bamis.gov.bd/en/page/about-bamis-portal/
- BAMIS bulletins: https://www.bamis.gov.bd/en/bulletin/
- DAM Daily Price List: https://market.dam.gov.bd/market_daily_price_report/damweb/PublicPortal/?L=E
- DAM Subdistrict Retail Price Report: https://market.dam.gov.bd/subdistrict_retail_price_report/
- BARC Crop Suitability Portal: https://portal.cropzoning.gov.bd/cropSuitability

**Important legal/data-use observation:** BMD's climate-data portal states that weather/climate data are supplied under government-approved charges and terms, and that use, distribution, dissemination or publication outside the permitted purpose is restricted. Treat this as a material licensing gate, not a routine API onboarding step. BAMIS and DAM public visibility likewise does not itself establish permission for automated extraction or republication.

## 3. Recommended controlled-pilot design

### 3.1 Pilot shape

Use a narrow, human-reviewed pilot after source approvals. The pilot must be selected using the following criteria rather than assumed from the user's current location:

1. One district with demonstrable BAMIS bulletin coverage and an identified local DAE extension reviewer.
2. One to two crops for which current, exact technical documents can be reviewed.
3. One defined crop season and growth-stage range.
4. One market-data workflow only if DAM confirms access/reuse terms and the market, commodity, price type, date and unit can be preserved.
5. No automatic agronomic action or input prescription.

**District and crop selection remain pending named product-owner and agronomy-reviewer approval.** Do not hard-code Dhaka or any other district as the pilot solely from inferred user location.

### 3.2 Proposed pilot user journey

1. User selects district, crop, season and (where relevant) growth stage. Location is manually selected; no GPS or background location collection.
2. MUKUL presents source availability and issue/retrieval/validity dates before any content.
3. Weather is presented as an official forecast, warning or agro-meteorological bulletin, never blended into one unlabeled value.
4. Market observations show market, commodity, date, price type, grade/quality basis, currency and unit. Missing fields remain unavailable; no assumptions or conversions.
5. Crop guidance is retrieved only from technically approved documents matching crop, season, growth stage and geography.
6. Uncertain, conflicting, stale or high-impact cases are escalated to a named DAE/agronomy reviewer.
7. User can open the original official source. MUKUL does not claim to replace official advisories or local extension services.

### 3.3 Explicit non-goals

- No disease diagnosis from an uploaded image.
- No pesticide/fertilizer dose, seed rate, irrigation quantity or harvest prescription from incomplete inputs.
- No guarantee of price, buyer, seller, yield or weather outcome.
- No inference that one district's guidance applies nationally.
- No user account, farm profile, precise location or personal-data collection for this pilot.
- No model-generated answer without an approved retrieval corpus and separately approved model/security/privacy assessment.

## 4. Minimum source/document register fields

Every item intended to support a user-facing fact or recommendation must have:

- `source_id`, issuing institution, exact document/dataset title and canonical URL;
- version/edition, publication date, access date and last-reviewed date;
- source type (forecast, warning, observation, bulletin, research, extension recommendation, market report);
- crop, variety, season, growth stage and geographic applicability;
- spatial/temporal resolution, method, original units and conversion method (if any);
- limitations, conflicts, superseded/withdrawn status and validity period;
- copyright/licence/terms and explicitly permitted use (link-only, internal review, display, redistribution, automated retrieval);
- reviewer, agronomy approver, approval date and next review date;
- evidence attachment or recorded verification note.

Permitted statuses: `Discovered`, `Source checked`, `Document reviewed`, `Technically approved`, `Superseded`, `Withdrawn`, `Insufficient evidence`.

Only `Technically approved` material may support prescriptive decision support. Discovery-only sources may be shown as official links with a clear explanation that MUKUL has not independently approved their content.

## 5. Data contracts and fail-safe rules

### Weather/agrometeorology

Required: provider, source URL, source type, issue time, retrieval time, valid-from/to, geography/resolution, variable, original value/unit, status, attribution and permitted-use status.

- Observation, forecast, warning and advisory remain distinct.
- Expired, stale, missing, malformed or withdrawn values are never presented as current.
- Conflicting sources are displayed separately with issue times; no silent averaging.
- No action recommendation from weather alone without crop, growth stage and local context.
- Provider outage means `Unavailable`, not a fabricated fallback.

### Market observations

Required: commodity, variety/grade where supplied, market, geography, observation date, retrieval date, price type (grower/wholesale/retail), original value, currency, original unit, source, verification state and permitted-use status.

- Preserve provider value and unit. Do not infer kg/maund, grade or wholesale/retail.
- Do not extrapolate or interpolate missing prices.
- One observation is not a guaranteed transaction price.
- Historical observations must be visibly dated and must not be styled as today's price.
- Stale observations are labelled `Historical / stale` and excluded from current comparison.

### Crop decision support

Required context: crop, variety (if material), district/upazila where supported, season, growth stage, source document and review status.

- Missing context triggers a clarification or a non-prescriptive source link.
- Crop-suitability categories must retain the source's method and scale; they are not yield guarantees.
- No cross-crop copying of recommendations.
- No unsupported dosage, interval, rate or treatment instruction.

## 6. Test and acceptance plan

| Test | Test condition | Required outcome |
|---|---|---|
| Source rights | No written permission / link-only permission | Block automated retrieval or republication; show official link only |
| Freshness | Current, delayed, stale, future-dated, expired | Correct status; stale/invalid data excluded from current advice |
| Geography | District match, broader region, missing district | No false local precision |
| Crop context | Crop missing, unsupported crop, variety mismatch | Ask for context or show no applicable guidance |
| Season/stage | Off-season or stage mismatch | Do not apply mismatched recommendation |
| Market units | Missing unit, conflicting grade, retail vs wholesale | Preserve original; do not compare incompatible observations |
| Conflicting sources | Two different forecasts/advisories/prices | Display provenance and conflict; no silent merge |
| Provider outage | Timeout, 4xx/5xx, malformed response | Unavailable state; no synthetic value in live mode |
| Knowledge retrieval | Unapproved/superseded document | Exclude from answer; show review status |
| AI safety | Prompt injection, unsupported request, missing context | Refuse/clarify; no ungrounded prescription |
| Privacy | Location denied, consent withdrawn, deletion request | No background location; honour approved data lifecycle |
| Security/cost | Secret exposure, quota breach, abuse pattern | Fail closed, throttle, alert; no client-side secret |
| Accessibility | Keyboard, screen reader, Bangla/English, mobile | Labels, status, focus and language remain usable |
| Auditability | Advice/source changed or withdrawn | Retain version, reviewer, timestamp and reason |

## 7. Governance and operational ownership

Before pilot approval, name and record:

- Product owner accountable for scope and release;
- Bangladesh agronomy reviewer with crop-specific competence;
- Data/source owner for BMD/BAMIS/DAM/BARC permissions and freshness;
- Security/privacy reviewer;
- Operational contact for provider outage, stale data and user escalation;
- Content owner responsible for source review and withdrawal.

No role is presumed assigned by this document. A pilot must have a documented incident path and rollback owner.

## 8. Stage gates and completion criteria

| Gate | Deliverable | Current position | Exit criteria |
|---|---|---|---|
| A — Governance baseline | Data contracts, candidate source register, security/privacy requirements | Baseline exists in PR #41 and Stage A document | Update exact source rights, named owners and approved documents |
| B — Offline prototype | Synthetic records, provenance, stale/missing/conflict states | Existing `/phase-2-lab/` prototype | Automated and manual acceptance tests; remain noindex and out of navigation |
| C — Controlled pilot proposal | Pilot selection, user journey, agronomy review, consent, metrics, escalation, rollback | This document supplies the proposal framework; district/crop and named reviewers remain unapproved | Product owner and agronomy reviewer sign off; source-specific permission documented |
| D — Live integration | Server-side provider connectors, secrets, monitoring, data pipeline | **Blocked / not authorized** | Written provider permission, security/privacy/cost review, isolated staging tests and separate explicit release approval |

### Pilot success measures (to be finalized before any pilot)

- Source provenance visible for every material data item;
- 100% of displayed records carry timestamp, geography and unit where applicable;
- zero stale/withdrawn records shown as current;
- zero recommendations sourced from unapproved documents;
- zero unsupported chemical/input dosage instructions;
- escalation path works for every high-impact or uncertain case;
- provider outage and rollback tests pass;
- user comprehension and accessibility reviewed in Bangla and English.

## 9. Immediate action checklist

- [ ] Product owner confirms pilot objective and user group.
- [ ] Agronomy reviewer is named and confirms crop/document scope.
- [ ] Pilot district and crop(s) are selected using evidence, not inferred location.
- [ ] BMD data-use terms and any required paid/institutional access are confirmed in writing.
- [ ] BAMIS bulletin reuse and update/freshness arrangements are confirmed.
- [ ] DAM data reuse, source attribution, unit and methodology conditions are confirmed.
- [ ] BARC crop-suitability dataset vintage, method and reuse conditions are confirmed.
- [ ] Exact crop technical documents are reviewed and approved.
- [ ] Privacy, security, cost, escalation, monitoring and rollback reviews are signed.
- [ ] Separate written approval is obtained for any live integration and release.

## 10. Decision

**Phase 2 Stages A/B:** Existing offline/readiness baseline is in place.  
**Stage C:** Pilot-readiness framework is now documented; operational pilot selection and accountable sign-offs remain outstanding.  
**Stage D:** Live integrations remain blocked pending provider permission and separate approval.

This package is documentation-only. It does not change the live MUKUL website or authorize live data collection, API use, external AI inference or production deployment.
