-- ============================================================================
-- Apex Market Pulse — Database Seed Data
-- 
-- Pre-loads the database with UK market data for all 4 launch niches.
-- This enables the pipeline to run in Phases A-C without live API connections.
-- 
-- Target: PostgreSQL 16+
-- Usage: psql -d apex_market_pulse -f seed.sql
-- ============================================================================

BEGIN;

-- ============================================================================
-- DRAWER 4: Engine config (must exist before pipeline runs)
-- ============================================================================

INSERT INTO engine_config (id, version, pipeline_mode, max_concurrent_pipelines, max_concurrent_stations, station_timeout_ms, features, updated_at)
VALUES (
  'engine-001',
  '1.0.0-beta',
  '5-station-sequential',
  10, 3, 300000,
  '{"dryRunEnabled": true, "agentDispatch": true, "liveIntegrations": false, "scheduledJobs": false}',
  NOW()
);

-- ============================================================================
-- DRAWER 3: Agency settings (single row)
-- ============================================================================

INSERT INTO agency_settings (id, agency_name, domain, support_email, default_region, default_contract_minimum, default_notice_period, white_label_enabled, updated_at)
VALUES (
  'agency-001',
  'Apex Automation Lab',
  'apexautomationlab.co.uk',
  'hello@apexautomationlab.co.uk',
  'uk',
  '3 months',
  '30 days',
  false,
  NOW()
);

-- ============================================================================
-- DRAWER 3: Playbooks — per-niche pipeline configurations
-- ============================================================================

INSERT INTO playbook (id, name, niche, region, version, stations, active, published_at, created_by)
VALUES
(
  'pb-dental-uk-v1',
  'UK Dental Growth Playbook v1',
  'dental', 'uk', '1.0.0',
  '[
    {"stationId":"market-scan","config":{"sources":["metaAds","googleAds","googleMaps"],"searchRadius":"25mi"},"prompts":["Find top 5 dental competitors in {city}","Scan their active Meta and Google ads","Audit Google reviews and NHS Choices ratings"]},
    {"stationId":"gap-report","config":{"revenueBaseline":45000,"multiplierRange":[1.3,3.5]},"prompts":["Calculate revenue gap vs top 3 competitors","Identify 5 proven strategies ranked by ROI","Surface the single highest-impact opportunity"]},
    {"stationId":"offer-build","config":{"compliance":"GDC","requiredDisclaimers":["gdcRegistrationNumber"]},"prompts":["Build value proposition around competitor gaps","Draft landing page with before/after social proof","Create ad briefs for Meta and Google"]},
    {"stationId":"campaign-launch","config":{"platforms":["metaAds","googleAds"],"emailProvider":"sendgrid","smsProvider":"twilio"},"prompts":["Deploy landing page","Launch 3 ad campaigns with £50 daily budget cap","Activate report delivery + follow-up email sequences"]},
    {"stationId":"revenue-track","config":{"metrics":["impressions","clicks","leads","consultations","treatments","revenue"],"alertThresholds":{"ctr":1.5,"cpa":75}},"prompts":["Build 30-day performance dashboard","Flag campaigns below benchmark","Recommend next-cycle optimisations"]}
  ]'::jsonb,
  true, NOW(), 'system'
),
(
  'pb-real-estate-uk-v1',
  'UK Estate Agent Growth Playbook v1',
  'real-estate', 'uk', '1.0.0',
  '[
    {"stationId":"market-scan","config":{"sources":["metaAds","googleAds","rightmove","googleMaps"],"searchRadius":"10mi"},"prompts":["Find top 5 estate agents in {postcode}","Map their Rightmove presence and Meta ad activity","Audit review scores across Google and AllAgents"]},
    {"stationId":"gap-report","config":{"revenueBaseline":38000,"multiplierRange":[1.2,3.0]},"prompts":["Calculate instruction gap vs top agents","Identify winning valuation-to-instruction funnels","Surface underperforming postcodes"]},
    {"stationId":"offer-build","config":{"compliance":"TPO","requiredDisclaimers":["redressScheme","clientMoneyProtection"]},"prompts":["Build value proposition around instruction volume","Draft vendor-focused landing page","Create ad briefs targeting sellers, not buyers"]},
    {"stationId":"campaign-launch","config":{"platforms":["metaAds","googleAds"],"emailProvider":"sendgrid"},"prompts":["Deploy valuation lead-gen landing page","Launch Meta lead-form ads","Activate 5-email vendor nurture sequence"]},
    {"stationId":"revenue-track","config":{"metrics":["valuationRequests","valuationsCompleted","instructionsWon","completions","feeRevenue"]},"prompts":["Build pipeline conversion dashboard","Flag valuation-to-instruction drop-off","Recommend retargeting for unconverted vendors"]}
  ]'::jsonb,
  true, NOW(), 'system'
),
(
  'pb-home-services-uk-v1',
  'UK Home Services Growth Playbook v1',
  'home-services', 'uk', '1.0.0',
  '[
    {"stationId":"market-scan","config":{"sources":["googleAds","googleLSA","metaAds","checkatrade","googleMaps"],"searchRadius":"15mi"},"prompts":["Find top 5 trade competitors in {area}","Audit Google LSA presence and review velocity","Map their Meta retargeting activity"]},
    {"stationId":"gap-report","config":{"revenueBaseline":25000,"multiplierRange":[1.1,2.5]},"prompts":["Calculate job volume gap vs top competitors","Identify under-optimised service categories","Surface highest-ROI emergency/urgent keywords"]},
    {"stationId":"offer-build","config":{"compliance":"CAP","requiredDisclaimers":["tradeAccreditations"]},"prompts":["Build trust-first value proposition","Draft service-specific landing pages","Create ad briefs for Google LSA and Meta"]},
    {"stationId":"campaign-launch","config":{"platforms":["googleAds","googleLSA","metaAds"],"smsProvider":"twilio"},"prompts":["Set up and optimise Google LSA profile","Launch emergency service ad campaigns","Activate SMS booking confirmation + review request flows"]},
    {"stationId":"revenue-track","config":{"metrics":["lsaCalls","formLeads","quotesSent","jobsBooked","jobsCompleted","revenue"]},"prompts":["Build job pipeline dashboard","Flag service categories with low close rate","Recommend seasonal campaign adjustments"]}
  ]'::jsonb,
  true, NOW(), 'system'
),
(
  'pb-medical-aesthetics-uk-v1',
  'UK Medical Aesthetics Growth Playbook v1',
  'medical-aesthetics', 'uk', '1.0.0',
  '[
    {"stationId":"market-scan","config":{"sources":["instagram","tiktok","metaAds","googleAds","googleMaps"],"searchRadius":"20mi"},"prompts":["Find top 5 aesthetics clinics in {city}","Audit Instagram/TikTok content strategy and engagement","Map their DM-to-consultation funnel signals"]},
    {"stationId":"gap-report","config":{"revenueBaseline":32000,"multiplierRange":[1.4,4.0]},"prompts":["Calculate consultation gap vs top clinics","Identify top-performing treatment categories","Surface patient LTV optimisation opportunities"]},
    {"stationId":"offer-build","config":{"compliance":"ASA/CAP","requiredDisclaimers":["cqcRegistration","gmcRegistration","prescriptionDisclaimer"]},"prompts":["Build trust-and-results value proposition","Draft Instagram-optimised landing page","Create ad briefs compliant with ASA healthcare rules"]},
    {"stationId":"campaign-launch","config":{"platforms":["metaAds","googleAds","instagram"],"emailProvider":"sendgrid","smsProvider":"twilio"},"prompts":["Deploy consultation booking landing page","Launch Instagram/Meta ad campaigns","Activate DM auto-reply + consultation nurture email sequence"]},
    {"stationId":"revenue-track","config":{"metrics":["profileVisits","dmConversations","consultationBookings","consultationsAttended","treatmentsBooked","revenue","patientLTV"]},"prompts":["Build patient journey dashboard","Flag treatment categories with low rebooking rate","Recommend cross-sell sequences for post-treatment patients"]}
  ]'::jsonb,
  true, NOW(), 'system'
);

-- ============================================================================
-- DRAWER 1: Sample Operator — UK Dental Practice
-- ============================================================================

INSERT INTO operator_account (
  id, created_at, updated_at,
  business_name, contact_name, email, phone,
  niche, region, tier, status,
  total_pipeline_runs,
  monthly_platform_cost, setup_fee
) VALUES (
  'op-dental-001',
  NOW() - INTERVAL '60 days', NOW(),
  'Brighton Dental Studio', 'Dr. Sarah Mitchell', 'sarah@brightondentalstudio.co.uk', '+441273555123',
  'dental', 'uk', 'growth-engine', 'active',
  3,
  2500, 4500
);

-- Competitor profiles for op-dental-001
INSERT INTO competitor_profile (
  id, operator_id, created_at, updated_at,
  name, domain, region,
  discovery_source, search_term_used,
  ads_active, estimated_monthly_ad_spend, platforms,
  review_score, review_count,
  scan_run_id, last_scanned_at
) VALUES
(
  'comp-001', 'op-dental-001', NOW() - INTERVAL '14 days', NOW(),
  'SmileWorks Dental', 'smileworksbrighton.com', 'uk',
  'googleMaps', 'best private dentist Brighton',
  true, 12000, '["metaAds","googleAds"]',
  4.8, 340,
  'run-001', NOW() - INTERVAL '14 days'
),
(
  'comp-002', 'op-dental-001', NOW() - INTERVAL '14 days', NOW(),
  'The Dental Lounge', 'thedentalloungebrighton.co.uk', 'uk',
  'googleMaps', 'dental implants Brighton',
  true, 8500, '["metaAds","tiktokAds"]',
  4.9, 215,
  'run-001', NOW() - INTERVAL '14 days'
),
(
  'comp-003', 'op-dental-001', NOW() - INTERVAL '14 days', NOW(),
  'Precision Dental Studio', 'precisiondentalbrighton.com', 'uk',
  'googleMaps', 'cosmetic dentist Brighton',
  true, 6000, '["googleAds"]',
  4.6, 178,
  'run-001', NOW() - INTERVAL '14 days'
);

-- Ad library entries for competitors
INSERT INTO ad_library_entry (
  id, operator_id, competitor_id, created_at,
  platform, type, headline, body, cta,
  ad_id, page_id, advertiser_name,
  estimated_impressions, run_duration, first_seen, last_seen,
  creative_url, landing_page_url, keywords,
  scan_run_id
) VALUES
(
  'ad-001', 'op-dental-001', 'comp-001', NOW(),
  'metaAds', 'video',
  'Transform Your Smile in 6 Months — Free Consultation',
  'Rated 4.8★ by 340 patients. Invisalign from £2,500. 0% finance available.',
  'Book Free Consultation',
  'ad_meta_001', 'page_smileworks', 'SmileWorks Dental',
  45000, '45 days',
  NOW() - INTERVAL '45 days', NOW(),
  'https://scontent.cdninstagram.com/v/...',
  'https://smileworksbrighton.com/invisalign',
  '["invisalign","cosmetic dentist","smile makeover"]',
  'run-001'
),
(
  'ad-002', 'op-dental-001', 'comp-001', NOW(),
  'googleAds', 'responsive',
  'Best Private Dentist Brighton — 4.8★ Rating',
  'Dental implants, Invisalign, and cosmetic dentistry. Book online today.',
  'Call Now',
  'ad_google_001', NULL, 'SmileWorks Dental',
  28000, '90 days',
  NOW() - INTERVAL '90 days', NOW(),
  NULL,
  'https://smileworksbrighton.com',
  '["private dentist Brighton","dental implants Brighton","cosmetic dentist near me"]',
  'run-001'
),
(
  'ad-003', 'op-dental-001', 'comp-002', NOW(),
  'metaAds', 'carousel',
  'Before & After: Dental Implants That Look Completely Natural',
  'See real patient transformations. Same-day consultations available.',
  'See More Results',
  'ad_meta_002', 'page_dentallounge', 'The Dental Lounge',
  32000, '30 days',
  NOW() - INTERVAL '30 days', NOW(),
  'https://scontent.cdninstagram.com/v/...',
  'https://thedentalloungebrighton.co.uk/implants',
  '["dental implants","before and after","same day consultation"]',
  'run-001'
),
(
  'ad-004', 'op-dental-001', 'comp-003', NOW(),
  'googleAds', 'responsive',
  'Precision Dental Studio — Specialist Care, Affordable Prices',
  'GDC-registered specialists. Implants from £1,995. Finance available.',
  'Call Now',
  'ad_google_002', NULL, 'Precision Dental Studio',
  15000, '60 days',
  NOW() - INTERVAL '60 days', NOW(),
  NULL,
  'https://precisiondentalbrighton.com',
  '["dental implants Brighton","affordable dentist","specialist dentist"]',
  'run-001'
);

-- Revenue gap for op-dental-001
INSERT INTO revenue_gap (
  id, operator_id,
  client_revenue, top_competitor_revenue, gap, gap_percentage, currency,
  run_id, calculated_at
) VALUES (
  'gap-001', 'op-dental-001',
  45000, 72000, 27000, 60, 'GBP',
  'run-001', NOW() - INTERVAL '14 days'
);

-- Active campaigns for op-dental-001
INSERT INTO campaign (
  id, operator_id, created_at, updated_at,
  platform, name, status,
  daily_budget, currency,
  creatives,
  destination_url, utm_source, utm_medium, utm_campaign,
  impressions, clicks, leads, conversions, spend, revenue, roi,
  platform_campaign_id, launched_at
) VALUES
(
  'camp-001', 'op-dental-001', NOW() - INTERVAL '30 days', NOW(),
  'meta', 'Brighton Dental — Invisalign Funnel', 'active',
  50, 'GBP',
  '[
    {"format":"video","headline":"Most dental marketing sells you ads. We sell you patients.","body":"","cta":"Get Your Free Report","url":"https://apexautomationlab.co.uk/clients/op-dental-001","status":"approved"},
    {"format":"static","headline":"£27,000/month gap. Here is how to close it.","body":"","cta":"Book Discovery Call","url":"https://apexautomationlab.co.uk/clients/op-dental-001","status":"approved"}
  ]'::jsonb,
  'https://apexautomationlab.co.uk/clients/op-dental-001',
  'apex', 'cpc', 'brighton_dental_invisalign',
  42000, 1680, 85, 28, 1500, 89600, 59.7,
  'meta_camp_001', NOW() - INTERVAL '30 days'
),
(
  'camp-002', 'op-dental-001', NOW() - INTERVAL '30 days', NOW(),
  'google', 'Brighton Dental — Implants Search', 'active',
  30, 'GBP',
  '[
    {"format":"responsive","headline":"Dental Implants Brighton — Free Consultation","body":"GDC-registered. 0% finance. 4.8★","cta":"Call Now","url":"https://apexautomationlab.co.uk/clients/op-dental-001","status":"approved"}
  ]'::jsonb,
  'https://apexautomationlab.co.uk/clients/op-dental-001',
  'apex', 'cpc', 'brighton_dental_implants',
  18500, 740, 42, 14, 900, 44800, 49.8,
  'google_camp_002', NOW() - INTERVAL '30 days'
);

-- Email sequences for op-dental-001
INSERT INTO email_sequence (
  id, operator_id,
  name, trigger, emails, goal, status, split_test,
  open_rate, click_rate, unsub_rate,
  activated_at
) VALUES
(
  'email-001', 'op-dental-001',
  'Report Delivery', 'report-requested', 3, 'Book discovery call', 'active', true,
  34.5, 8.2, 0.8,
  NOW() - INTERVAL '30 days'
),
(
  'email-002', 'op-dental-001',
  'Patient Reactivation', 'dormant-6-months', 5, 'Re-book consultation', 'active', false,
  28.1, 5.7, 1.2,
  NOW() - INTERVAL '14 days'
),
(
  'email-003', 'op-dental-001',
  'Treatment Plan Follow-Up', 'consultation-no-book', 4, 'Complete booking', 'active', false,
  41.2, 12.5, 0.5,
  NOW() - INTERVAL '7 days'
);

-- ============================================================================
-- DRAWER 4: Pipeline runs for op-dental-001
-- ============================================================================

INSERT INTO pipeline_run (
  id, operator_id, started_at, completed_at,
  niche, region, status, dry_run,
  stations, errors, total_duration_ms
) VALUES
(
  'run-001',
  'op-dental-001',
  NOW() - INTERVAL '14 days', NOW() - INTERVAL '14 days' + INTERVAL '8 minutes',
  'dental', 'uk', 'completed', false,
  '[
    {"stationId":"market-scan","status":"succeeded","startedAt":"2026-06-19T09:00:00Z","completedAt":"2026-06-19T09:01:42Z","durationMs":102000,"retryCount":0,"output":{"competitorsFound":3,"adsDiscovered":4,"funnelsMapped":3,"reviewsAnalyzed":733}},
    {"stationId":"gap-report","status":"succeeded","startedAt":"2026-06-19T09:01:42Z","completedAt":"2026-06-19T09:02:18Z","durationMs":36000,"retryCount":0,"output":{"revenueGap":{"gap":27000,"gapPercentage":60},"topStrategy":"High-Intent Google Ads + Landers"}},
    {"stationId":"offer-build","status":"succeeded","startedAt":"2026-06-19T09:02:18Z","completedAt":"2026-06-19T09:04:45Z","durationMs":147000,"retryCount":0,"output":{"adVariantsCreated":4,"recommendedPricing":"Growth Engine"}},
    {"stationId":"campaign-launch","status":"succeeded","startedAt":"2026-06-19T09:04:45Z","completedAt":"2026-06-19T09:07:55Z","durationMs":190000,"retryCount":0,"output":{"pagesDeployed":1,"campaignsLaunched":2,"emailFlowsActivated":3}},
    {"stationId":"revenue-track","status":"succeeded","startedAt":"2026-06-19T09:07:55Z","completedAt":"2026-06-19T09:08:22Z","durationMs":27000,"retryCount":0,"output":{"totalBookedRevenue":"£134,400","roi":"56.0x"}}
  ]'::jsonb,
  '[]'::jsonb,
  502000
);

-- ============================================================================
-- DRAWER 2: Niche benchmarks (UK)
-- ============================================================================

INSERT INTO niche_benchmark (
  id, niche, region,
  avg_revenue, top10_revenue, median_revenue,
  avg_ad_spend, avg_roi, avg_cost_per_lead, avg_conversion_rate,
  avg_competitor_ad_spend, avg_competitor_review_score, avg_revenue_gap,
  updated_at
) VALUES
(
  'bench-dental-uk', 'dental', 'uk',
  52000, 85000, 48000,
  8800, 4.2, 38, 22.5,
  9500, 4.7, 18500,
  NOW()
),
(
  'bench-real-estate-uk', 'real-estate', 'uk',
  45000, 72000, 41000,
  6200, 3.8, 45, 18.0,
  5500, 4.5, 15500,
  NOW()
),
(
  'bench-home-services-uk', 'home-services', 'uk',
  28000, 55000, 26000,
  4800, 5.5, 22, 35.0,
  4000, 4.4, 12000,
  NOW()
),
(
  'bench-medical-aesthetics-uk', 'medical-aesthetics', 'uk',
  38000, 75000, 35000,
  7200, 3.5, 52, 26.0,
  8200, 4.8, 22000,
  NOW()
);

-- ============================================================================
-- DRAWER 4: Prompt templates
-- ============================================================================

INSERT INTO prompt_template (
  id, name, station_id, version,
  system_prompt, user_prompt_template,
  active, created_at, updated_at
) VALUES
(
  'prompt-market-scan-v1',
  'Market Scan — Competitor Discovery',
  'market-scan',
  '1.0.0',
  'You are a market intelligence analyst for Apex Market Pulse. Your job is to discover and profile competitors in a given niche and region. Analyse their ad presence, review strategy, and content output. Be thorough, data-driven, and return structured JSON.',
  'Scan the {{niche}} market in {{region}}, centred on {{city}}. Find the top {{competitorCount}} competitors and return: 1) Name, domain, and estimated monthly ad spend; 2) Active ad platforms; 3) Review score and count; 4) Top 3 search terms they rank for. Use these search terms to begin: {{searchTerms}}.',
  true, NOW(), NOW()
),
(
  'prompt-gap-report-v1',
  'Gap Report — Revenue Calculation',
  'gap-report',
  '1.0.0',
  'You are a revenue analyst for Apex Market Pulse. Calculate the revenue gap between a client and their top competitors using the provided funnel data. Rank strategies by ROI potential (effort × impact). Return structured JSON.',
  'Given client revenue of £{{clientRevenue}}/month and {{competitorCount}} competitors with estimated revenues of {{competitorRevenues}}, calculate: 1) The total revenue gap; 2) Top 3-5 strategies ranked by ROI potential; 3) The single highest-impact opportunity with 30-day revenue projection. Format all currency in {{currencyCode}}.',
  true, NOW(), NOW()
),
(
  'prompt-offer-build-v1',
  'Offer Build — Value Proposition & Creative',
  'offer-build',
  '1.0.0',
  'You are a direct-response copywriter and offer strategist for Apex Market Pulse. Build compelling value propositions, landing page structures, and ad creative briefs. All messaging must be result-first, data-backed, and compliant with {{complianceBody}} regulations.',
  'For a {{niche}} business in {{region}} with a £{{revenueGap}}/month gap vs competitors: 1) Write a result-first value proposition headline and 3 supporting bullets; 2) Draft a 6-section landing page structure; 3) Create 3 ad creative briefs (Meta + Google) with headlines, body copy, and CTAs. Key competitors: {{competitorNames}}.',
  true, NOW(), NOW()
);

COMMIT;
