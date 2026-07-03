# Tracking QA Report

## Scope

- Campaign or page under review:
- Date range:
- Channels covered:
- Reviewer:
- Readiness status: Planning / Evidence reviewed / Blocked / Ready for operator approval

## Evidence Inventory

| Evidence | Source or File | System | Required? | Status | Notes |
|----------|----------------|--------|-----------|--------|-------|
| UTM map | `data/imports` / provided | Campaign / ads / email | Yes | Missing / Reviewed | |
| Landing-page URLs | `data/imports` / provided | Shopify / storefront | Yes | Missing / Reviewed | |
| Expected event checklist | `data/imports` / provided | GA4 / pixel / analytics | Yes | Missing / Reviewed | |
| GTM export notes | `data/imports` / provided | GTM | If GTM is in scope | Missing / Reviewed | |
| GA4 event export | `data/imports` / provided | GA4 | If GA4 is in scope | Missing / Reviewed | |
| Pixel test screenshot | `data/imports` / provided | Meta / TikTok / other pixel | If pixels are in scope | Missing / Reviewed | |
| Platform diagnostics | `data/imports` / provided | Ads / ESP / analytics | If platform readiness is claimed | Missing / Reviewed | |
| Shopify order source data | Shopify | Shopify | If post-launch traffic exists | Missing / Reviewed | |

## UTM Coverage

| Channel | Orders with UTM | Orders missing UTM | Coverage % |
|---------|-----------------|-------------------|------------|
| | | | |

## Shopify-Verifiable Checks

| Check | Evidence | Result | Notes |
|-------|----------|--------|-------|
| Order source and landing-site fields reviewed | Shopify orders | Pass / Fail / Not checked | |
| UTM fields present on tracked orders | Shopify orders | Pass / Fail / Not checked | |
| Conversion and revenue data available for scope | Shopify orders | Pass / Fail / Not checked | |
| Product or page destination supports campaign | Shopify product/page context | Pass / Fail / Not checked | |

## External Evidence Checks

| Check | Evidence Source | Result | Cannot-Verify Note |
|-------|-----------------|--------|--------------------|
| GTM container or tag evidence | | Provided / Missing / Contradictory / Not in scope | |
| GA4 event evidence | | Provided / Missing / Contradictory / Not in scope | |
| Pixel or Events Manager evidence | | Provided / Missing / Contradictory / Not in scope | |
| UTM map matches channel setup | | Provided / Missing / Contradictory / Not in scope | |
| Landing page URL and event checklist match | | Provided / Missing / Contradictory / Not in scope | |

## Event and Source Issue Log

| Issue | Severity | Channel | Evidence | Missing Proof | Impact | Next Step | Owner |
|-------|----------|---------|----------|---------------|--------|-----------|-------|
| | Critical / High / Medium / Low | | Shopify / Import / Missing | | | | |

Severity: Critical / High / Medium / Low

## Source Attribution Check

- Top Shopify order sources confirmed:
- Sources with zero tracked orders:
- Duplicate source signals:
- Contradictory evidence:
- Cannot verify live from this project:

## Tracking Confidence by Channel

| Channel | Confidence | Evidence Basis | Missing Proof | Notes |
|---------|------------|----------------|---------------|-------|
| | High / Medium / Low / Blocked | Shopify / Import / Both / None | | |

## Missing Proofs

| Missing Proof | Required For | Severity | Owner | Due |
|---------------|--------------|----------|-------|-----|
| | | Critical / High / Medium / Low | | |

## Recommended Actions

- Fix before campaign scales:
- Fix before next reporting period:
- Monitor only:
- External owner validation needed:

## Confidence and Caveats

- Overall tracking confidence:
- Verified inside Shopify:
- Verified from imported external evidence:
- Planned but not verified:
- What could not be checked:
- Cannot verify live from this project:
- Next validation step:
