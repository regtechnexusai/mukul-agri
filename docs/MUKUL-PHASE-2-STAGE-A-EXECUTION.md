# MUKUL Phase 2 — Stage A and Offline Prototype Execution

**Status:** Staging-only proposal and offline demonstration  
**Date:** 7 December 2026  
**Repository:** regtechnexusai/mukul-agri  
**Production impact:** None intended by this branch

## 1. Objective

Move from the Phase 1 knowledge library toward source-grounded agricultural information without introducing unverified live feeds or changing existing platform behaviour.

This branch contains an isolated offline demonstration at `/phase-2-lab/`. Every displayed value, provider ID, location and timestamp is synthetic. The page is deliberately not added to the production navigation or sitemap.

## 2. Work completed in this stage

- Defined a visible weather/agrometeorology record shape: provider, source type, issue time, validity, geography, variable, value, unit and status.
- Defined a visible market observation shape: commodity, market, location, price, currency, unit, observation date, price type and verification state.
- Demonstrated explicit synthetic-data and non-operational warnings.
- Listed Bangladesh government institutions as **candidate sources only**; no endpoint, API, licence, reuse permission or data feed is represented as verified.
- Kept the demonstration static: no network calls, credentials, external AI, location collection, database, cookies or local farm data; the language selector stores only the user's display-language preference locally.

## 3. Candidate source register — discovery only

| Candidate institution | Potential relevance | Required verification before use |
|---|---|---|
| Bangladesh Meteorological Department (BMD) | Weather observations, forecasts and warnings | Official endpoint, access terms, attribution, coverage, timestamps and reuse permission |
| Bangladesh Agro-Meteorological Information Service (BAMIS) | Agro-meteorological bulletins and crop-weather information | Bulletin authority, issue/validity dates, geography, archive access and reuse permission |
| Department of Agricultural Marketing (DAM) | Agricultural market observations | Market coverage, price type, grade, unit, update cadence, methodology and reuse permission |
| Department of Agricultural Extension (DAE) | Official extension publications | Exact document, version, crop/area applicability, reviewer and current status |
| Bangladesh Rice Research Institute (BRRI) | Rice research and technical publications | Document version, variety/season applicability, technical approval and reuse terms |
| Bangladesh Agricultural Research Council (BARC) | Research references and technical guidance | Exact publication, methodology, applicable geography and technical approval |
| Soil Resource Development Institute (SRDI) | Soil survey and soil-test references | Dataset/document version, spatial scale, units, access and reuse conditions |

The institution's existence or homepage listing is not equivalent to approval of an individual dataset or publication.

### Source discovery evidence reviewed on 7 December 2026

| Source | Evidence observed | Integration status |
|---|---|---|
| BMD — https://www.bmd.gov.bd/web/en/ | Official portal lists forecast, warnings and an online data-purchase service. | Candidate confirmed; access, price, reuse and attribution terms still require written verification. |
| BAMIS — https://www.bamis.gov.bd/en/bulletin/ | Official BAMIS portal identifies itself as a Department of Agricultural Extension service and provides national and district agrometeorological bulletins. Its national archive showed 25 November 2026 as the latest visible bulletin in the search snapshot reviewed on 7 December 2026. | Candidate confirmed; bulletin freshness, update cadence, archive completeness and reuse terms require verification. |
| DAM — https://market.dam.gov.bd/market_daily_price_report/ | Official daily market-price portal exposes division, district, upazila, market, wholesale/retail and date filters. | Candidate confirmed; methodology, units/quality basis, data export/API availability and reuse terms require verification. |
| Ministry of Agriculture directory — https://moa.gov.bd/pages/static-pages/694032a535ce18e1c055fe07 | Lists DAE, BARC, BARI, BRRI, DAM and SRDI as Ministry-related offices/institutions. | Institutional relationship cross-check only; not dataset approval. |

No API endpoint, machine-readable feed, commercial reuse licence or permission to republish was established by this discovery review. Treat all three operational data sources as human-accessed reference portals until the owner confirms permitted technical access in writing.

## 4. Mandatory data rules

### Weather / agro-meteorology
- Distinguish observation, forecast, warning and agro-meteorological bulletin.
- Preserve provider issue time, MUKUL retrieval time and validity interval, including timezone.
- Preserve original geography and spatial resolution; do not imply unsupported upazila-level precision.
- Preserve original value and unit. Any conversion must be explicit and reproducible.
- Define freshness thresholds by data type. Stale, delayed, withdrawn, disputed or unavailable data must never appear current.
- Do not derive crop actions from a generic weather value without crop, growth-stage and local context.

### Agricultural market observations
- Display commodity, market, location, observation date, price type, grade/quality basis, currency and unit together.
- Preserve original provider value and unit.
- Never interpolate missing prices or present a single observation as a guaranteed transaction price.
- Do not claim a trader, buyer or seller is verified without a separate due-diligence process.

### Approved knowledge
- A homepage link is not an approved technical source.
- Record the exact document title, issuing institution, canonical URL, version, publication/access/review dates, crop, variety, geography, season, growth stage, units, methodology, limitations, reviewer and approval state.
- Only technically approved documents may support prescriptive decision-support content.

## 5. Responsible AI and human review

- No public diagnosis or treatment recommendation is introduced in this stage.
- No fertilizer/pesticide dose, seed rate or irrigation quantity is generated from incomplete context or image scores.
- High-impact advice requires qualified agronomy review and escalation.
- No user image, precise farm location or personal farm data is sent to an external model.
- Any future assistant must retrieve only from the technically approved knowledge register and expose source/date/geography context.

## 6. Security, privacy and cost gates

Before any live connection:
- Confirm provider authority, contract/terms, permitted reuse and attribution.
- Keep secrets server-side; never put keys in static HTML or public JavaScript.
- Separate development, staging and production credentials and datasets.
- Complete privacy purpose, consent, retention, deletion and access-control review.
- Define rate limits, quotas, cost ceiling, outage handling, monitoring and incident response.
- Review provider data residency, subprocessors and onward transfer where relevant.

## 7. Layout audit findings from main branch

A code-level audit of all 14 HTML pages identified inconsistent legacy shells:
- `knowledge/bangladesh-smart-agriculture.html` uses a minimal legacy footer instead of the global MUKUL footer.
- `institutional-finance/index.html` uses a standalone header and compact footer.
- `farm-records/privacy.html`, `knowledge/crop-quizzes.html` and `knowledge/quiz.html` use different header markup conventions, although their logo asset paths are consistent.
- The homepage, Knowledge Hub, most learning guides, Farm Records index/source register and International page use the MUKUL logo in the shared header/footer pattern.

This was a source-code audit, not a live visual/browser test. Any shell normalization should be isolated, tested across desktop/mobile and kept separate from the Phase 2 data work.

## 8. Phase 2 delivery gates

| Gate | Deliverable | Release condition |
|---|---|---|
| A — Source governance | Verified source/document register, terms, ownership and reviewers | Every selected source has evidence and an accountable reviewer |
| B — Offline prototype | Synthetic sample records, provenance UI, freshness and failure-state tests | No live calls; test cases pass; demo clearly labelled |
| C — Controlled pilot proposal | Narrow crop/district scope, consent, human review, rollback and monitoring plan | Separate explicit approval for exact providers and pilot |
| D — Live integration | Server-side connector, secrets, quotas, monitoring and tested data pipeline | Security/privacy/cost review plus separate written implementation and release approval |

## 9. Explicit exclusions

No live weather API, live market feed, external AI inference, Gemini Vision change, database, Farm Records, calculators, classifier, algorithm, authentication, payment, DNS, Cloudflare configuration or production workflow change is included or authorized by this branch.

**Release rule:** The offline lab is a design/UX prototype only. No displayed sample value may be used as agricultural or market advice.


## 10. Phase 2 completion status — offline/readiness scope

**Status as of 7 December 2026:** Phase 2 offline prototype and source-governance/readiness package completed for controlled review. This is not a live agricultural intelligence service and does not complete the separately gated live-provider integration stage.

### Completed prototype improvements
- Homepage-aligned MUKUL header and footer, including responsive mobile menu, homepage navigation, bilingual selector and original logo.
- Bilingual presentation retained for English and Bangla.
- Visible synthetic weather and market observation records retain provider, source type, geography, timestamp, validity, units and verification status.
- Added explicit offline failure-state examples for stale data, unavailable providers, conflicting source values and withdrawn/superseded bulletins.
- Failure-state examples instruct the interface to suppress current-condition claims, preserve source values and avoid fabricated substitutions or silent averaging.
- Source candidates link to official portals; candidate status and permission limitations remain visible.
- Page remains noindex/nofollow and is not included in production navigation or sitemap.

### Acceptance test matrix

| Test | Expected result | Status |
|---|---|---|
| Desktop header/footer shell | Same structure and brand assets as MUKUL homepage | Implemented; staging visual review required |
| Mobile navigation | Menu opens/closes, ARIA state and labels update | Implemented; viewport review required |
| English/Bangla selector | All labelled content changes without destroying nested markup | Implemented; manual browser test required |
| Synthetic data disclosure | Warning visible; values marked synthetic/not live | Implemented |
| Stale observation | Stale status; no current-action recommendation | Demonstrated |
| Provider unavailable | Unavailable status; no substitution with invented/current-looking data | Demonstrated |
| Conflicting observations | Conflict/review state; original records retained | Demonstrated |
| Withdrawn bulletin | Withdrawn status and audit-trail requirement | Demonstrated |
| External calls and secrets | No fetch/XHR/WebSocket, credentials or provider calls in static lab | Static source check passed |
| Search indexing | noindex/nofollow and no production sitemap entry | Preserved |
| Farm Records/calculators/models | No changes | Preserved by scope |
| Live data rights | Provider access/reuse approval required | Not approved; intentionally blocked |

### Pilot-readiness package
A controlled pilot may proceed only after an accountable owner verifies exact provider datasets, terms/reuse permission, freshness thresholds, geographical granularity, units, technical access, privacy/security/cost controls and named agronomy reviewer. The pilot proposal must specify crop(s), geography, user group, success measures, human escalation, rollback and incident handling.

### Remaining release gate — live integration
The language selector persists only the selected display language in browser local storage; no farm, location or personal data is stored by the lab. No live provider integration is included. The public BMD/BAMIS/DAM portals do not, by themselves, prove a supported API, licence or permission to republish. Stage D remains blocked until provider-specific evidence and explicit release approval exist. Do not add API keys to this static page, and do not connect live services based solely on a general Phase 2 completion request.

**Release classification:** Offline Phase 2 prototype/readiness deliverables complete for staging review; live integration is not authorised or represented as complete.
