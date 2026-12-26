# MUKUL Phase 2 — Dhanbari Evidence Validation Pack

**Status:** Desk review completed; institutional and field validation pending  
**Prepared:** 26 December 2026  
**Parent dossier:** `docs/MUKUL-PHASE-2-TANGAIL-PILOT-DOSSIER.md`  
**Scope:** Documentation, source verification and controlled pilot preparation only  
**Repository:** `regtechnexusai/mukul-agri`

## 1. Purpose and decision boundary

This pack converts the Tangail pilot dossier into a source-by-source validation plan for the Dhanbari Boro–Mustard research use case.

It does not approve a field pilot, identify participating farmers, collect personal or farm data, publish agronomic advice, scrape third-party data, connect APIs, or change the MUKUL application. Dhanbari remains a **primary source-validation candidate**, not an approved operational site.

The evidence question is: what can MUKUL accurately and safely say about the documented Mustard–Boro–T. Aman research in the three BRRI study villages, and what additional local evidence is required before any current, field-specific content is considered?

## 2. BRRI primary-source extraction

### 2.1 Exact study context

The BRRI Annual Research Review Workshop 2024–25 report (workshop held 15–22 January 2026) contains Experiment 5.2, “Intensification of Boro-Fallow-T. Aman cropping pattern through the inclusion of mustard in irrigated ecosystem of Madhupur Tract” (printed pages 59–62).

The report identifies:
- **Study villages:** Bilaspur, Soidorpara and Khamarpara, Dhanbari Upazila, Tangail.
- **Agro-ecological context:** Madhupur Tract AEZ; Pleistocene Terrace soil.
- **Trial:** farmer-managed validation in 60 farmers’ fields during 2024–25.
- **Farmer engagement:** FGDs with 50 farmers are separately described.
- **Institutional execution:** BRRI states that the activity was executed in collaboration with the Department of Agricultural Extension (DAE).
- **Field description:** the experimental site was described as plain, medium-high land, with irrigation widely practised.
- **Existing pattern:** Boro–Fallow–T. Aman covered about 86% of net cropped area at the three-village study site. Separately, the report states that the pattern covered 77% of cropped area in Dhanbari Upazila. These are different denominators and must not be interchanged.

### 2.2 Tested pattern and varieties

The improved sequence was Mustard–Boro–T. Aman. The report lists:
- T. Aman: BRRI dhan75 and BRRI dhan103.
- Transition-period mustard: BARI Sarisha-14.
- Boro: BRRI dhan102, BRRI dhan104, BRRI dhan105 and BRRI dhan108.
- Check pattern: BRRI dhan49–Fallow–BRRI dhan28.

These are **varieties tested in this particular 2024–25 trial**, not current blanket recommendations. Current seed availability, official recommendations, duration, sowing/harvest windows, field suitability and water availability must be confirmed independently by qualified local agronomists.

### 2.3 Results and interpretation controls

The report records trial yields and rice-equivalent yields for the tested combinations. It reports the highest REY for CP4 (BRRI dhan75–Mustard–BRRI dhan108) at 19.67 t/ha, and gross margin of Tk 215,400/ha with MBCR 1.64. The comparison pattern (BRRI dhan49–Fallow–BRRI dhan28) is shown with REY 11.85 t/ha and gross margin Tk 139,100/ha.

The report’s economics use its stated study-period prices (mustard Tk 80/kg and rice Tk 25/kg). These are historical trial assumptions, not current market prices or a current farm-income forecast. Do not reuse these amounts in a current calculator, farmer-facing estimate or commercial claim.

The report states that approximately 6.6 ha were under the improved pattern trial within a study site of about 750 ha. It explicitly cautions that environmental and socio-economic barriers mean not all land under the existing pattern can be converted. Its 70% potential-area statement and projected mustard/gross-margin totals are scenario estimates from the report, not observed outcomes over all Dhanbari farms.

### 2.4 Permitted product wording

> BRRI documented a farmer-managed 2024–25 Mustard–Boro–T. Aman validation trial in Bilaspur, Soidorpara and Khamarpara, Dhanbari. The report describes the site as medium-high land in the Madhupur Tract and records 60 participating farmers’ fields. Results are specific to that trial and its management, varieties, locations and price assumptions; they do not establish suitability or expected returns for every Dhanbari farm.

Do not turn trial results into guaranteed yield or income; generalise the three-village study to every union or land parcel; merge the 77% and 86% statistics; imply current DAE endorsement; or infer farm-level irrigation, drainage or soil conditions from upazila-level data.

## 3. BAMIS/BMD weather and rainfall validation

### 3.1 What was visible in the review

On 26 December 2026, the BAMIS automatic rain-gauge search result displayed a Tangail record for **Tangail Sadar Upazila, Karatia Union**, with an observation timestamp of 00:00 UTC on 26 December 2026 and rainfall value 0.00 for that displayed observation.

This establishes that a Tangail-labelled station record was visible in the rendered result. It does **not** establish a Dhanbari station, a complete Tangail station inventory, a historical rainfall series, or representative rainfall for the BRRI study villages. The visible 0.00 value must not be interpreted as proof of no rainfall across Dhanbari.

The BAMIS observed-data table is sourced to BMD and exposes station, location, date, temperature, humidity, rainfall and wind fields. Blank or incomplete location rows must be treated as unusable until station identity and coordinates are resolved.

### 3.2 Required BAMIS/DAE verification

Request or verify:
1. Full list of active BMD/BAMIS rain-gauge and weather stations serving Tangail District.
2. Station name, station code, coordinates, administrative location and operator.
3. Whether any station is located in Dhanbari; if not, nearest candidate stations and distances from the three BRRI villages.
4. Observation cadence, timestamp timezone, publication delay and update schedule.
5. Historical data availability and completeness for a representative period, including missing-data flags and quality-control notes.
6. Whether rainfall is interval rainfall, daily total or another accumulation period.
7. Data access, reuse, storage, redistribution and attribution conditions, in writing.
8. Known outages, sensor maintenance, station relocation and instrumentation changes.

### 3.3 Weather-data acceptance rules

- Store station identifier, coordinates, parameter, unit, observation timestamp, retrieval timestamp, source and quality/missing flag.
- Preserve UTC and local-time interpretation explicitly; do not silently shift timestamps.
- Never convert a missing/null observation to zero.
- Do not label a Tangail Sadar/Karatia observation as a Dhanbari observation.
- Do not interpolate or spatially extrapolate rainfall to a farm without an approved methodology and uncertainty disclosure.
- Separate observations from forecasts. Forecasts must retain issue time, valid-from and valid-to.
- Expired, delayed or incomplete records must be marked and excluded from “current” conditions.

## 4. BARC crop-zoning validation

### 4.1 What the sources establish

BARC’s Agri-Advisory Portal describes its crop-zoning system as a web-GIS tool using upazila land and soil resources at 1:50,000 scale and combining edaphic, agro-climatic, inundation and economic factors. Its crop-suitability portal presents Very Suitable, Suitable, Moderately Suitable, Marginally Suitable and Not Suitable classes.

BARC describes these classes as percentages of maximum attainable yield: Very Suitable above 80%; Suitable 60–80%; Moderately Suitable 40–60%; Marginally Suitable 20–40%; Not Suitable below 20%. These are modelled suitability classes, not farm-level yield promises.

### 4.2 Current Dhanbari result status

The current web portal exposes district and upazila selectors and crop/season suitability fields, but this desk review did not obtain a verifiable selected Dhanbari result for both Boro and Mustard. An interactive dashboard and downloadable map/data catalogue are discoverable, but discovery of a portal or map catalogue is not confirmation of a Dhanbari crop result.

**Status: Dhanbari-specific Boro and Mustard suitability classes are not verified in this pack.**

### 4.3 Required extraction record

For each crop and season, record exact district/upazila selection; crop and season; variety/situation field if provided; area in each suitability class and denominator; map/data publication or dataset vintage; map scale and methodology; source URL and access date; reuse conditions; and whether the result is an upazila aggregate, raster/polygon layer or field-level result.

Do not infer that an upazila class applies to a specific farm. Do not infer yield, profitability, fertiliser dose or irrigation requirement from a suitability class alone.

## 5. DAE local verification checklist

This checklist is for a future authorised consultation. No DAE officer has been contacted and no institutional agreement is implied.

| Ref | Question / evidence request | Required record | Acceptance condition |
|---|---|---|---|
| DAE-01 | Are Bilaspur, Soidorpara and Khamarpara still suitable reference villages? | Attributable confirmation, date and officer role | Exact geographic scope confirmed; no implied endorsement |
| DAE-02 | Does the 2024–25 BRRI trial reflect current local crop calendars? | Current season calendar and source | Season/year and source documented |
| DAE-03 | Which land types and field conditions constrain mustard inclusion? | Land type, drainage, elevation and waterlogging observations | Exceptions recorded; no blanket generalisation |
| DAE-04 | What are current T. Aman harvest and Boro establishment windows? | Local crop calendar and date ranges | Reviewed by named agronomy reviewer |
| DAE-05 | What irrigation access and constraints exist for Boro? | Irrigation source, access, reliability and timing | No assumption of universal irrigation |
| DAE-06 | Are the trial varieties currently available and officially appropriate? | Current official variety/seed availability evidence | Verified for intended season |
| DAE-07 | Have newer local trials or advisories qualified the 2024–25 evidence? | Newer BRRI/BARI/DAE documents | Chronology and conflicts recorded |
| DAE-08 | Which BAMIS/BMD stations can reasonably represent the villages? | Station codes, coordinates, period and quality notes | Representativeness not assumed |
| DAE-09 | What current input and output prices are locally relevant? | Dated source, market level, unit, grade and geography | Historical trial prices not reused |
| DAE-10 | What are main farmer adoption constraints? | Attributable consultation notes; consent where applicable | No personal data retained without approved basis |
| DAE-11 | Is there approved extension material that can be linked or quoted? | Title, issuer, date and reuse permission | Content remains within source scope |
| DAE-12 | Who is the technical reviewer and who approves public-facing content? | Role, institution, review date and approval record | Technical review and product release approval separate |

## 6. Source register and access notes

| Source | Use | Access / limitation |
|---|---|---|
| BRRI Annual Research Review Workshop 2024–25, Experiment 5.2, printed pp. 59–62 | Direct Dhanbari trial context, methods, varieties and results | Primary research source; historical trial |
| BAMIS automatic rain gauge | Visible Tangail Sadar/Karatia record | Does not establish Dhanbari coverage or complete archive |
| BAMIS observed-data table | Station-based observed weather fields; source attributed to BMD | Verify metadata, timestamps, missingness and reuse |
| BARC Agri-Advisory Portal | Crop-zoning method and services | Dynamic selectors; selected Dhanbari result not captured |
| BARC Crop Suitability page | Upazila/crop/season fields and classes | Exact Dhanbari Boro/Mustard result remains pending |
| BARC crop-zoning map/data catalogue | Potential map/data extraction route | Dataset vintage and terms must be confirmed |

### Primary URLs

- BRRI Annual Research Review Workshop 2024–25 PDF: https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-brri/2026/0/c5a7e704-3f77-4c4f-b393-fb3ecced6ab3.pdf
- BAMIS automatic rain gauge: https://www.bamis.gov.bd/raingauge/rainfall/
- BAMIS observed-data table: https://www.bamis.gov.bd/en/bmd/observed/table/
- BAMIS observed-data map: https://www.bamis.gov.bd/en/bmd/observed/map/
- BARC Agri-Advisory Portal: https://portal.cropzoning.gov.bd/
- BARC crop suitability: https://portal.cropzoning.gov.bd/cropSuitability
- BARC crop-zoning methodology: https://apps.barc.gov.bd/cropzoning/homes/intro
- BARC map/data catalogue: https://apps.barc.gov.bd/cropzoning/homes/downloads/2

These are evidence-discovery references, not permission to scrape, bulk-download, store, redistribute or republish. Obtain and record written terms before automated or public reuse.

## 7. MUKUL evidence-card schema

Every future evidence card should carry: evidence_id; subject; geography; season/crop stage; source_owner; exact source_title; source_date; observation_period where relevant; retrieval_date; dataset_version or “not disclosed”; evidence_type; values and units; methodology as described by source; limitations; rights_status; reviewer and review date; validity_status; approval_status.

## 8. Acceptance tests

| Test | Pass condition |
|---|---|
| BRRI location | All three villages and Dhanbari correctly named |
| Denominator integrity | 77% upazila and 86% study-site statistics remain distinct |
| Trial population | 60 farmers’ fields and 50-farmer FGDs described as separate activities |
| Variety provenance | Varieties labelled as 2024–25 trial varieties |
| Economics | Historical prices, GM and MBCR not presented as current estimates |
| Projection control | 70% potential conversion and projected totals remain scenario statements |
| Rainfall coverage | Karatia/Tangail Sadar not mislabelled as Dhanbari |
| Missingness | Missing weather values never become zero |
| Time integrity | UTC/local time and observation period explicit |
| BARC status | No Dhanbari Boro/Mustard class claimed until extracted and verified |
| Source rights | No automated ingestion or republication before written permission |
| Governance | DAE/agronomy review and release approval are separate gates |
| Privacy | No farmer identity, GPS, farm records or contact data collected in this phase |
| Product boundary | No application code, API, database, Worker, production or live integration changes |

## 9. Exit gates and recommended sequence

1. Archive the exact BRRI pages and record report title, year and printed page range.
2. Obtain selected Dhanbari Boro and Mustard crop/season outputs from BARC and record dataset vintage; if unavailable, retain “not verified”.
3. Obtain the Tangail station inventory and historical completeness; identify whether any station can reasonably represent Dhanbari.
4. After authorised contact, complete DAE-01 to DAE-12 and retain an attributable review record.
5. Obtain a named qualified agronomy review of current crop calendar, varieties, land/water constraints and newer research.
6. Confirm source rights, privacy, security, cost, consent, incident and rollback arrangements.
7. Obtain separate written approval before any operational pilot, farmer data collection, external integration or public-facing agronomic guidance.

## 10. Current decision

- Dhanbari remains the primary **desk-validation candidate**.
- BRRI’s 2024–25 study is directly relevant and sufficiently specific to anchor the evidence review.
- BAMIS shows a Tangail Sadar/Karatia rain-gauge record in the inspected result; Dhanbari station coverage and historical completeness remain unverified.
- Dhanbari-specific BARC Boro and Mustard classes remain unverified.
- DAE confirmation, current agronomy review, source-use permissions and field access remain pending.
- **No live pilot, farmer-data collection, API integration, scraping, public agronomic advice or production change is authorised.**

**Release classification:** Internal planning / documentation only.
