# Lifecycle Execution Brief and QA Artifact

## Campaign Overview

- Campaign name:
- Lifecycle trigger:
- Goal:
- Owner:
- Send date or activation:
- Channel: Email / SMS / Push / CRM task / Other
- Readiness status: Planning / Evidence reviewed / Blocked / Ready for operator approval

## Evidence Inventory

| Evidence | Source or File | Required? | Status | Notes |
|----------|----------------|-----------|--------|-------|
| Lifecycle brief or campaign goal | | Yes | Missing / Reviewed | |
| Shopify customer/order context | Shopify | If available | Missing / Reviewed | |
| ESP/CRM campaign export | `data/imports` / provided | If send readiness is claimed | Missing / Reviewed | |
| Segment definition | `data/imports` / provided | Yes | Missing / Reviewed | |
| Exclusion and suppression rules | `data/imports` / provided | Yes | Missing / Reviewed | |
| Link map and UTM map | `data/imports` / provided | Yes for campaign sends | Missing / Reviewed | |
| Send checklist or approval proof | `data/imports` / provided | If send readiness is claimed | Missing / Reviewed | |

## Segment Definition

- Audience:
- Inclusion criteria:
- Exclusion criteria:
- Estimated size:
- Evidence source:
- Shopify support:
- ESP/CRM proof status:

## Message Plan

| Step | Timing | Subject / Hook | CTA | Product or Offer |
|------|--------|----------------|-----|------------------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

## Product and Offer Tie-In

- Featured product(s):
- Offer or incentive:
- Expiry:

## Suppression and Hygiene

| Check | Evidence Source | Status | Notes |
|-------|-----------------|--------|-------|
| Suppression list applied | | Provided / Missing / Not in scope | |
| Recent purchasers excluded | Shopify / ESP evidence | Provided / Missing / Not in scope | |
| Unsubscribes cleaned | ESP/CRM evidence | Provided / Missing / Cannot verify live from this project | |
| Duplicate contacts resolved | ESP/CRM evidence | Provided / Missing / Cannot verify live from this project | |
| Consent or compliance notes reviewed | ESP/CRM evidence | Provided / Missing / Not in scope | |

## Link and UTM QA

| Link or CTA | Destination | UTM Present? | Evidence | Status |
|-------------|-------------|--------------|----------|--------|
| | | Yes / No / Not checked | | Pass / Fail / Missing proof |

## Send-Readiness QA

| Gate | Shopify-Verifiable Check | ESP/CRM Evidence Needed | Result | Owner |
|------|--------------------------|--------------------------|--------|-------|
| Audience opportunity | Customer/order behavior | Segment export or screenshot | Pass / Fail / Missing proof | |
| Product and offer fit | Product, price, inventory, purchase context | Campaign setup or offer proof | Pass / Fail / Missing proof | |
| Exclusions and suppressions | Recent purchase exclusions where relevant | Suppression and exclusion proof | Pass / Fail / Missing proof | |
| Links and UTMs | Destination can be checked where accessible | Link map or QA checklist | Pass / Fail / Missing proof | |
| Send approval | Not verifiable in Shopify | ESP/CRM send checklist or approval proof | Pass / Fail / Missing proof |

## Measurement

- Primary metric:
- Secondary metric:
- Review date:
- Expected reporting source:
- Shopify downstream check:
- ESP/CRM reporting evidence needed:

## Confidence and Missing Data

- Confidence:
- Planning completeness:
- Verified send readiness:
- Missing proof:
- Cannot verify live from this project:
- Next action:
