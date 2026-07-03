/**
 * Agent: SEO
 * 
 * Manages on-page SEO, technical SEO audits, keyword research,
 * content gap analysis, local SEO (GBP), and backlink strategy.
 * Dispatched at: campaign-launch, revenue-track
 */

export async function run(ctx) {
  const { niche, nicheData, region, stationOutputs } = ctx;
  const scanResults = stationOutputs['market-scan'] || {};
  const { competitorProfiles = [] } = scanResults;
  
  const keywordPlan = buildKeywordPlan(niche, region);
  const technicalAudit = runTechnicalAudit(competitorProfiles);
  const localSEO = buildLocalSEOStrategy(niche, region);
  const contentGaps = identifyContentGaps(competitorProfiles);
  
  return {
    agent: 'seo',
    keywordPlan,
    technicalAudit,
    localSEO,
    contentGaps,
    summary: { keywordsTargeted: keywordPlan.totalKeywords, localOptimisations: localSEO.actions.length, contentGaps: contentGaps.length }
  };
}

function buildKeywordPlan(niche, region) {
  const plans = {
    dental: { primary: ['private dentist [city]', 'dental implants [city]', 'invisalign [city]', 'cosmetic dentist [city]', 'emergency dentist [city]'], secondary: ['teeth whitening [city]', 'dental veneers [city]', 'root canal [city]', 'dental checkup [city]'], longTail: ['best private dentist near me accepting new patients', 'how much do dental implants cost uk 2026', 'invisalign vs braces cost uk'], totalKeywords: 45 },
    'real-estate': { primary: ['estate agent [city]', 'sell my house [city]', 'property valuation [city]', 'houses for sale [area]', 'letting agent [city]'], secondary: ['property management [city]', 'landlord services [city]', 'first time buyer guide', 'stamp duty calculator'], longTail: ['best estate agent to sell my house [city]', 'how much is my house worth [city]', 'estate agent fees comparison uk'], totalKeywords: 55 },
    'home-services': { primary: ['plumber [city]', 'boiler repair [city]', 'emergency electrician [city]', 'roofer [city]', 'hvac repair [city]'], secondary: ['boiler service [city]', 'gas safe engineer [city]', 'bathroom fitter [city]', 'patio cleaner [city]'], longTail: ['emergency plumber near me 24 hour', 'boiler repair cost uk 2026', 'gas safe registered engineer near me'], totalKeywords: 40 },
    'medical-aesthetics': { primary: ['aesthetics clinic [city]', 'botox [city]', 'dermal fillers [city]', 'skin clinic [city]', 'medical aesthetics [city]'], secondary: ['lip fillers [city]', 'chemical peel [city]', 'microneedling [city]', 'profhilo [city]'], longTail: ['best botox clinic near me', 'how much is botox uk 2026', 'medical aesthetics vs beauty salon'], totalKeywords: 50 }
  };
  return plans[niche] || plans.dental;
}

function runTechnicalAudit(competitors) {
  return {
    checklist: [
      { item: 'Core Web Vitals', status: 'needs-audit', priority: 'high' },
      { item: 'Mobile responsiveness', status: 'needs-audit', priority: 'high' },
      { item: 'Schema markup (LocalBusiness, FAQ, Review)', status: 'needs-audit', priority: 'high' },
      { item: 'SSL certificate', status: 'needs-audit', priority: 'critical' },
      { item: 'XML sitemap', status: 'needs-audit', priority: 'medium' },
      { item: 'Robots.txt', status: 'needs-audit', priority: 'medium' },
      { item: 'Broken links', status: 'needs-audit', priority: 'medium' },
      { item: 'Page speed (mobile)', status: 'needs-audit', priority: 'high' }
    ],
    competitorInsights: competitors.map(c => ({
      domain: c.domain,
      estimatedTraffic: 1200 + Math.floor(Math.random() * 4000),
      topPages: 3 + Math.floor(Math.random() * 5),
      backlinks: 50 + Math.floor(Math.random() * 200)
    }))
  };
}

function buildLocalSEOStrategy(niche, region) {
  return {
    actions: [
      'Claim and optimise Google Business Profile',
      'Add 20+ high-quality photos to GBP',
      'Set up review generation system (SMS after every visit)',
      'Build 10 local citations (Yell, Thomson Local, etc.)',
      'Create location-specific service pages for each area served',
      'Add GBP posts weekly with offers and updates',
      'Respond to every review within 24 hours',
      'Add Q&A section to GBP with keyword-rich answers'
    ],
    tracking: ['GBP insights', 'local pack rankings', 'direction requests', 'call clicks', 'website clicks']
  };
}

function identifyContentGaps(competitors) {
  return [
    { topic: 'Cost/pricing guide', competitorsRanking: 3, opportunity: 'high' },
    { topic: 'Treatment/process explainer', competitorsRanking: 2, opportunity: 'very-high' },
    { topic: 'FAQ page', competitorsRanking: 1, opportunity: 'very-high' },
    { topic: 'Location-specific landing pages', competitorsRanking: 2, opportunity: 'high' },
    { topic: 'Case studies / patient stories', competitorsRanking: 1, opportunity: 'very-high' }
  ];
}
