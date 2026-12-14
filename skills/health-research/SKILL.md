---
name: health-research
description: Prices medical trips, finds clinical trials and US providers, and scans medical device markets from official registries. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone asks about surgery costs abroad, clinical trials, FDA device clearances or finding a US doctor or clinic.
---

# Health research

Prices medical trips, finds clinical trials and US providers, and scans medical device markets from official registries. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `estimate_medical_trip`, `search_clinical_trials`, `search_fda_device_clearances`, `search_recalls`, `search_healthcare_providers`.

## Price a surgery abroad, whole trip included

Cost of a procedure in several countries next to the price at home, with flights, hotel, recovery days and waiting times.

Inputs to get from the user:
- `procedure`: Procedure, e.g. "knee-replacement", "hip-replacement", "dental-implants", "ivf".
- `home`: Home country and city, e.g. "US, New York".
- `countries` (optional): Countries to compare, e.g. "IN, TR, TH, MX". Default: the usual destinations.

Steps:
1. Call estimate_medical_trip with procedure: <procedure>, home_country and home_city from "<home>", countries: <countries>, include_trip: true, companions: 1.
2. Compare the total trip cost per country with the home price; keep each row's calculation line so the user can check it.

Rule: This is a cost estimate, not medical advice; the user should decide with their doctor.

Answer: The saving per country first, then a table: country, procedure price, flights, hotel and stay, total, against home, waiting time. Then what the estimate leaves out (complications, follow-up care, insurance, accreditation) and questions to ask a clinic.

Also available as the MCP prompt `surgery-abroad-plan`.

## Find clinical trials

Recruiting clinical trials for a condition or drug, by place, phase and sponsor, with sites and contacts.

Inputs to get from the user:
- `condition`: Condition or disease, e.g. "type 2 diabetes".
- `location` (optional): City, state or country, e.g. "Texas".
- `intervention` (optional): Drug or device, if any.

Steps:
1. Call search_clinical_trials with condition: <condition>, location: <location>, intervention: <intervention>, statuses: RECRUITING.
2. Group by phase and sponsor; for each trial keep the sites near the user, the main eligibility points and the contact.

Answer: A table: trial (NCT link), phase, sponsor, what is tested, nearest site, contact. Then a note to discuss eligibility with a doctor.

Also available as the MCP prompt `clinical-trial-finder`.

## Scan a medical device market

Recent FDA clearances and approvals for a device type, who got them, related trials and recalls: a quick competitive picture for medtech.

Inputs to get from the user:
- `device`: Device or product code, e.g. "continuous glucose monitor".

Steps:
1. Call search_fda_device_clearances with device_name: <device>, decided_within_days: 730.
2. Call search_clinical_trials with intervention: <device>.
3. Call search_recalls with keywords: <device>, categories: device.

Answer: Who cleared what and when (table), active trials by sponsor, recalls with their reasons, and what this says about the market (crowded, early, safety issues).

Also available as the MCP prompt `medtech-market-scan`.

## Find doctors or clinics in the US

US doctors, dentists, therapists and clinics by specialty and place from the official NPI Registry, with phone and address.

Inputs to get from the user:
- `specialty`: Specialty, e.g. "pediatric dentistry".
- `place`: City and state, or ZIP code.

Steps:
1. Call search_healthcare_providers with specialties: <specialty>, and cities, states or postal_codes from "<place>", with_phone_only: true.

Answer: A table: name, specialty, practice address, phone, NPI. Note that the registry does not say whether a provider takes new patients or an insurance plan.

Also available as the MCP prompt `find-a-provider`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `estimate_medical_trip` | `tacps126/medical-procedure-costs` |
| `search_clinical_trials` | `tacps126/clinical-trials` |
| `search_fda_device_clearances` | `tacps126/fda-device-clearances` |
| `search_recalls` | `tacps126/recalls-radar` |
| `search_healthcare_providers` | `tacps126/npi-providers` |
