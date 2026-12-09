# MUKUL 2.0 — Phase 2 Data and Integration Readiness Blueprint

**Status:** Design baseline only — not an implementation approval  
**Date:** 7 December 2026  
**Platform:** MUKUL Agriculture Hub — https://mukulagri.com/  
**Repository:** regtechnexusai/mukul-agri

## 1. Purpose and scope

Phase 2 may convert validated agricultural knowledge into limited, source-grounded decision support. This blueprint defines the minimum data, governance, security, reliability and release controls that must exist before any live integration is considered.

This document does **not** authorize API procurement, credentials, code integration, database changes, external AI inference, production deployment, DNS/Cloudflare changes or changes to existing product behaviour.

Candidate capabilities:
1. Weather and agro-meteorological information.
2. Agricultural market-price observations.
3. Crop-, district- and season-aware knowledge retrieval.
4. A constrained agricultural knowledge assistant grounded only in approved sources.

## 2. Design principles

- Bangladesh-first, but never assume a single national recommendation applies to every district or agro-ecological zone.
- Evidence before inference: every user-facing fact or recommendation must be traceable to a source and a review state.
- Separate observed data, forecasts, official recommendations, model-generated suggestions and editorial explanation.
- Show the data timestamp, validity period, geography, unit and source wherever they materially affect interpretation.
- Fail safely: stale, missing, malformed or conflicting data must not silently appear current.
- Minimize personal data. Farm location should be collected only when needed, with clear purpose and user control.
- Human agronomy review is mandatory for high-impact advice and any treatment/input recommendation.
- Preserve existing pages, Farm Records, calculators, classifier behaviour and business logic unless separately approved.

## 3. Data contract — weather and agro-meteorology

Every weather observation or forecast record should contain:

| Field | Requirement |
|---|---|
| provider_id | Approved provider identity |
| source_url | Direct source or documented provider endpoint |
| source_type | Observation, forecast, warning or agro-meteorological bulletin |
| issued_at | Provider publication/issue timestamp with timezone |
| retrieved_at | MUKUL retrieval timestamp with timezone |
| valid_from / valid_to | Forecast or advisory validity interval |
| geography | District/upazila/station or provider-defined geometry |
| variable | Rainfall, temperature, wind, humidity, warning, etc. |
| value / unit | Original value and explicit unit |
| method / resolution | Provider method or spatial/temporal resolution, if available |
| status | Current, stale, delayed, unavailable, withdrawn or disputed |
| attribution | Required provider attribution and usage conditions |

### Weather acceptance gates

- Provider authority, access method, terms and permitted reuse documented.
- Coverage and forecast horizon documented by location.
- Timezone normalized and displayed unambiguously.
- Stale-data threshold defined per data type; stale values visibly labelled.
- Provider outage, timeout, malformed response and missing geography tested.
- Conflicting forecasts are not silently combined into a false single certainty.
- No crop action is generated solely from a generic weather value without crop stage and local context.
- User-facing output links back to the source and identifies forecast versus observation.

## 4. Data contract — agricultural market prices

A price observation is not a verified national market price. Each record must identify its market and observation context.

Required fields:
- commodity_id and commodity_name;
- market_id, market_name and market_location;
- observed_price and currency;
- unit and packaging/quality basis (for example, per kg or per maund only where the source defines it);
- observation_date and retrieval_date;
- source institution/provider and direct source URL;
- grade, variety or quality attributes where supplied;
- wholesale/retail/farmgate classification;
- verification_status and reviewer;
- methodology, sample coverage and known limitations.

### Market acceptance gates

- Source identity and permission to reuse data documented.
- Commodity naming, quality grade, unit and currency normalized without losing the original source value.
- Market, date and price type displayed together.
- No interpolation or extrapolation presented as observed fact.
- Missing or stale prices clearly marked unavailable/stale.
- No seller, buyer or trader is called verified without a separate documented due-diligence process.
- No user is led to treat a single observation as a guaranteed transaction price.

## 5. Approved knowledge and retrieval

The Trusted Agricultural Knowledge Register is the control point for knowledge retrieval. A source is not approved merely because its homepage is listed.

Minimum source/document metadata:
- unique source/document identifier;
- issuing institution and document title;
- canonical URL and document version;
- publication date, access date and last-reviewed date;
- jurisdiction, geography, crop, variety, season and growth-stage applicability;
- units, methodology and limitations;
- reviewer and technical approver;
- status: Discovered, Source checked, Document reviewed, Technically approved, Superseded/Withdrawn or Insufficient evidence;
- permissions/copyright and permitted excerpt/reuse rules.

Only technically approved documents may support prescriptive decision-support content. Discovered or source-checked material may be used for discovery links, not as a basis for agronomic recommendations.

## 6. Agricultural assistant — safety and quality controls

Before any assistant pilot:
- Retrieval must be restricted to the approved knowledge register.
- Every material answer must show source title, institution, version/date and applicable geography/crop.
- The assistant must identify missing context instead of guessing.
- No fertilizer/pesticide dose, seed rate, irrigation quantity or disease treatment from an image score or incomplete inputs.
- Disease uncertainty, severe/spreading symptoms, suspected contamination and high-impact decisions trigger qualified local expert referral.
- Model/provider, model version, prompt/configuration, retrieval set and evaluation results must be versioned.
- Prompt-injection and untrusted-source tests must be included.
- No user-uploaded farm image or personal farm data may be sent to an external model until privacy, security, retention, provider terms, cost and consent are approved.

## 7. Security, privacy and operational controls

- Secrets remain server-side in an approved secret store; never embed provider keys in static JavaScript or public repositories.
- Separate development, staging and production credentials and datasets.
- Apply least privilege, access logging, key rotation and documented incident response.
- Define purpose limitation, retention, deletion and access controls for any location or user-submitted data.
- Use rate limits, quotas, abuse protection and cost ceilings for external services.
- Define monitoring for uptime, freshness, error rate, provider quota and unexpected cost.
- No sensitive data in application logs or analytics events.
- Document provider terms, data residency, subprocessors and onward transfer where relevant.

## 8. Minimum test matrix

| Test area | Minimum cases | Expected behaviour |
|---|---|---|
| Provenance | Missing source, unknown provider, expired document | Block from approved decision support |
| Freshness | Current, delayed, stale, future timestamp | Label correctly; reject invalid timestamps |
| Geography | Exact match, broader area, missing location | Never imply unsupported local precision |
| Units | kg, maund, litre, mm, °C, malformed unit | Preserve source unit; convert only with explicit formula |
| Completeness | Missing commodity, crop stage, valid interval | Ask for context or show unavailable |
| Conflicts | Conflicting providers or documents | Surface conflict and source dates |
| Security | Exposed key, unauthorized access, prompt injection | Deny; log safely; no secret disclosure |
| Resilience | Timeout, rate limit, malformed payload, provider outage | Graceful fallback; no fabricated value |
| Privacy | Location not required, consent withdrawn, deletion request | Minimize collection and respect approved lifecycle |
| Cost | Quota threshold, runaway request pattern | Throttle or disable safely; alert operator |

## 9. Proposed staged delivery

### Stage A — Data governance first
- Approve provider shortlist and usage terms.
- Complete source/document register for selected crops and districts.
- Define weather and market data schemas.
- Agree freshness thresholds, unit conventions and escalation ownership.

### Stage B — Offline prototype
- Use clearly labelled synthetic or historical sample data only.
- Test normalization, provenance display, stale-data handling and failure behaviour.
- No live provider credentials or public decision outputs.

### Stage C — Controlled pilot proposal
- Select one or two districts and a small set of crops only after evidence review.
- Define participant consent, human review, monitoring and rollback.
- Obtain separate written approval before any live integration or deployment.

## 10. Explicit exclusions until separately approved

- Live weather API integration.
- Live market-price feeds or marketplace/seller verification.
- Public AI agricultural diagnosis or treatment prescriptions.
- Gemini Vision or other external image inference.
- Collection of precise farm location or personal farm records for new features.
- Changes to Farm Records, calculators, classifier, algorithms or existing business logic.
- Production, DNS, Cloudflare, custom-domain, payment or authentication changes.

## 11. Go/no-go checklist

Phase 2 implementation must not start until all are true:

- [ ] Named accountable product owner and agronomy reviewer.
- [ ] Provider authority, license/terms and permitted use confirmed.
- [ ] Source register contains technically approved documents for the pilot scope.
- [ ] Data contracts and units signed off.
- [ ] Freshness, geography and outage behaviour tested.
- [ ] Security, privacy, retention and cost review completed.
- [ ] Human escalation and incident response documented.
- [ ] Offline test evidence reviewed and accepted.
- [ ] Separate explicit approval for the exact integration and release scope.

**Release rule:** This blueprint is a design reference only. No implementation, external connection or production change is authorized by its publication.
