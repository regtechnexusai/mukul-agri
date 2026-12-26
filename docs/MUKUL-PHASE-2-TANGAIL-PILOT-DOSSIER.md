# MUKUL Phase 2 — Tangail District Pilot Selection Dossier

**Status:** District selected; upazila, crop cohort and field partners remain subject to approval  
**Prepared:** 26 December 2026  
**Scope:** Stage C pilot design and source validation only  
**Repository:** regtechnexusai/mukul-agri

## 1. Decision recorded

Tangail is selected by the product owner as the first district for MUKUL Phase 2 pilot preparation.

This is not approval to activate a live pilot, collect farmer data, connect provider APIs, publish district-specific recommendations or deploy new application functionality. This document authorizes only district-specific source discovery, test planning and preparation of a controlled pilot proposal.

## 2. Evidence supporting Tangail

| Evidence | What it establishes | Limitation |
|---|---|---|
| BAMIS observed weather | Tangail appears in the station table with dated temperature, humidity, rainfall and wind fields. | Station observations are not representative of every farm or upazila. |
| BAMIS forecast products | Tangail is listed in district forecast/meteogram coverage. | Preserve forecast issue time, validity window and source. |
| BAMIS advisory service | DAE describes 64-district advisories twice weekly and national advisories weekly. | Confirm Tangail archive coverage and reuse permission before integration. |
| BARC crop zoning | Upazila/season crop-suitability information exists; a Boro suitability view is discoverable for Ghatail. | Suitability is a planning indicator, not a farm-level guarantee. |
| BBS crop-land statistics | Tangail row reports Aus, Aman, Boro, wheat, maize, jute, pulses, oilseeds, sugarcane and potato area. | Dataset period and original unit (acres) must accompany values. |
| BARI/NATP-II research | A report discusses crop diversification options in Bhuapur charland, including wheat, maize, groundnut, chilli and bottle gourd. | Review full report, cultivars and local applicability with an agronomist. |
| BRRI research | A workshop report describes Boro–Fallow–T. Aman as a dominant Dhanbari pattern and discusses short-duration mustard in the fallow transition. | Validate current land type, crop calendar, variety and irrigation context. |

## 3. Tangail source register

1. BAMIS observed weather: https://www.bamis.gov.bd/en/bmd/observed/table/
2. BAMIS weather forecast: https://www.bamis.gov.bd/en/bmd/wrf/table/
3. BAMIS district bulletin: https://www.bamis.gov.bd/en/bulletin/district/
4. BAMIS portal/about: https://www.bamis.gov.bd/en/page/about-bamis-portal/
5. BARC crop suitability: https://portal.cropzoning.gov.bd/cropSuitability
6. BARC Ghatail Boro suitability example: https://apps.barc.gov.bd/cropzoning/homes/upazila/3/279
7. BBS selected crop-land statistics, Table C/Tangail row: https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-bbs/2024/12/d58673d7550e48ce9c98b3b59b93163e.pdf
8. BARI/NATP-II charland research: https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-natpbarc/2024/12/1e4d0bf0d3724e218a019ac9d23d5c82.pdf
9. BRRI Annual Research Review Workshop: https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-brri/2026/0/c5a7e704-3f77-4c4f-b393-fb3ecced6ab3.pdf
10. BARC crop zoning methodology: https://apps.barc.gov.bd/cropzoning/homes/intro

These links are discovery evidence, not licence or permission to scrape, redistribute or republish.

## 4. Upazila shortlist — not final selection

| Candidate | Rationale | Validation required |
|---|---|---|
| **Bhuapur charland** | BARI/NATP research evidence for crop diversification under charland conditions. | Exact union/site, seasonal inundation, farmer participation, current calendar and DAE/BARI review. |
| **Dhanbari** | BRRI research on Boro–Fallow–T. Aman and a possible short-duration mustard window. | Current land type, variety duration, irrigation/drainage and local applicability. |
| **Ghatail** | BARC Boro suitability view is discoverable. | Current layer vintage, land-type distribution and local extension validation. |

**Desk-review recommendation: Dhanbari as the primary candidate for the first Boro–mustard source-validation cycle; Bhuapur as a separate secondary/contrast candidate for a later charland-specific cycle.** Keep Ghatail as a reserve comparison site. This is a research-prioritisation decision only, not a final field-site selection or agronomic recommendation. Dhanbari has the strongest directly matched evidence for the proposed Boro–mustard use case: the BRRI workshop report describes the Boro–Fallow–T. Aman pattern as covering 77% of cropped area in its Dhanbari study context and reports a 2024–25 on-farm validation trial involving 60 farmers and mustard between T. Aman and Boro. Bhuapur has a distinct charland rationale: the BARI/NATP-II report identifies substantial charland area and Rabi-season fallow land, with crop-diversification research. These are different production contexts and should not be combined into one generic recommendation. Before confirming Dhanbari, DAE must validate current local crop calendars, field access, farmer participation and whether the studied villages/land types are still representative.

## 5. Candidate crop cohort

**Primary Dhanbari source-validation priority:** Boro rice and mustard, with a focus on the documented Mustard–Boro–T. Aman sequence. The BRRI report describes a 2024–25 farmer-managed validation trial across 60 farmers' fields and names the tested varieties, including BARI Sarisha-14 and specified BRRI dhan varieties. These trial varieties are evidence of what was tested in that study, not a current blanket recommendation. A qualified local agronomist must check current seed availability, crop duration, planting windows, irrigation, soil and weather conditions before any advice is considered. This is a product-testing priority, not an agronomic ranking or recommendation.

Second-wave candidates: wheat, maize, jute and selected vegetables (tomato, chilli, bottle gourd), only after exact crop-specific documents and agronomy review.

Crop-stage, variety, season, land type and water regime must be matched. No cross-upazila transfer of recommendations without review.

## 6. Pilot use cases

### Weather/agrometeorology
- Compare observed weather and forecasts without blending them.
- Validate station-to-upazila coverage and representativeness.
- Review Tangail district bulletins only after reuse permission is confirmed.
- Test missing, delayed, expired and conflicting records.
- Display source, issue/retrieval time, validity and geography.

### Crop calendar and advisory evidence
- Match every document to crop, season, variety where material, growth stage and geography.
- Test Boro and mustard against relevant BAMIS calendars and approved BRRI/DAE material.
- Do not convert a national advisory into a Tangail-specific instruction unless the source supports that geography.

### Crop suitability
- Review BARC suitability for Tangail and shortlisted upazilas.
- Preserve crop, season, suitability class, method and dataset vintage.
- Never infer yield, profitability or input quantities from a suitability class alone.

### Market information — conditional
- DAM data may be assessed only after written confirmation of automated access/reuse, attribution, market coverage, price type and units.
- Never mix retail, wholesale and farm-gate prices or infer missing grades/units.
- Until permission is documented, use an official source-link/manual-review workflow only.

## 7. Governance and field validation

Before an operational pilot, record:
- Product owner and release approver;
- Tangail DAE district focal point and relevant upazila SAAO;
- Crop-specific DAE/BRRI/BARI agronomy reviewer;
- Data/source rights owner and security/privacy reviewer;
- Farmer-participation and feedback process; informed consent where personal data are collected;
- Support contact, escalation, incident owner and rollback owner.

No institution or individual is presumed to have agreed to participate.

## 8. Tangail-specific acceptance tests

| Test | Passing condition |
|---|---|
| Station coverage | Every weather record identifies its station; no farm-level precision is implied. |
| Forecast validity | Issue and validity times present; expired forecasts never appear current. |
| Bulletin coverage | Requested Tangail bulletin exists or UI clearly reports unavailable. |
| Geography | Upazila advice appears only if source supports that upazila. |
| Crop stage | Boro/mustard content requires matching season and stage. |
| Suitability | BARC class/method retained; no yield guarantee inferred. |
| Charland transfer | Bhuapur research is not applied to non-charland farms without review. |
| Dhanbari transfer | Mustard transition hypothesis is not generalized to other upazilas without review. |
| Market rights | No DAM scraping or republication without permission. |
| Provenance | Every fact carries source, review/retrieval date and validity. |
| Stale/conflict | Conflicts are exposed; stale records excluded from current advice. |
| Safety | No unsupported diagnosis, pesticide/fertiliser dosage or automatic action. |
| Privacy | No GPS, background location or farm data collection without separate approval. |
| Accessibility | Bangla/English and mobile accessibility pass. |

## 9. Current-source handling and observed limitations

As of 26 December 2026, BAMIS exposes a national advisory dated 23 December 2026, covering 23–27 December 2026, with a national five-day district forecast section. This is a national advisory page, not proof that every item is specific to Dhanbari or Bhuapur. Recheck the latest district-specific bulletin and its issue/validity period at each future pilot session; do not copy national instructions into a Tangail-specific interface without geographic support.

The BAMIS automatic rain-gauge pages inspected during this desk review returned a visible “Data not found” state in the rendered result. Therefore, **live rainfall-station availability for the proposed pilot sites is not yet verified**. Do not promise real-time rainfall monitoring until the station list, last observation timestamp, missing-data behaviour and historical completeness are checked directly with BAMIS/DAE. A portal's existence is not evidence of current station data availability.

## 10. Exit gates

- [ ] Tangail district selection recorded (this dossier records the selection; formal project-register sign-off remains required).
- [ ] Dhanbari accepted by Tangail DAE as the primary Boro–mustard source-validation candidate; otherwise document the alternative and rationale.
- [ ] Bhuapur retained as a separate charland secondary candidate, subject to distinct crop/site scope.
- [ ] Ghatail retained as a reserve comparison site; comparison validated with DAE.
- [ ] Boro and mustard documents reviewed by a named agronomy reviewer.
- [ ] BAMIS Tangail bulletin archive and station coverage checked over a representative historical period.
- [ ] BMD/BAMIS access and reuse terms confirmed in writing.
- [ ] BARC dataset vintage and reuse terms confirmed.
- [ ] DAM access/reuse terms confirmed before any automated market feed.
- [ ] Privacy, security, cost, consent, incident and rollback plans approved.
- [ ] Separate written approval for live pilot implementation and release.

## 11. Release decision

**District:** Tangail — selected for pilot preparation.  
**Primary upazila candidate:** Dhanbari for Boro–mustard source validation, pending DAE confirmation and field access.  
**Secondary/contrast candidate:** Bhuapur charland for a separate future Rabi crop-diversification test, not combined with the Dhanbari use case.  
**Reserve:** Ghatail.  
**Initial crop test cohort:** Boro rice and mustard in the Dhanbari research context, pending agronomy sign-off.  
**Live API/data integration:** not authorized.  
**Production code/deployment:** not part of this dossier.

Documentation and planning only. No data scraping, republication, API calls, external AI inference, farmer-data collection or farmer-facing agronomic recommendations are authorized.
