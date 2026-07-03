/**
 * Station 1: Market Scan
 * 
 * Discovers competitors, scans their live ads across platforms,
 * maps their conversion funnels, and audits content + review strategy.
 * 
 * Inputs:  ctx.nicheData, ctx.regionConfig, ctx.clientId
 * Outputs: competitorProfiles, adLibrary, funnelMaps, contentAudit, reviewAnalysis
 */

export async function run(ctx) {
  const { nicheData, regionConfig, clientId, region, niche } = ctx;

  // ────────────────────────────────────────────
  // Phase 1: Competitor discovery
  // ────────────────────────────────────────────
  const { competitorDiscovery } = nicheData;
  
  // Identify top competitors using search terms + review platforms
  const competitors = discoverCompetitors(competitorDiscovery, region, clientId);

  // ────────────────────────────────────────────
  // Phase 2: Ad intelligence
  // ────────────────────────────────────────────
  const adLibrary = await scanAds(competitors, competitorDiscovery.sources, region);

  // ────────────────────────────────────────────
  // Phase 3: Funnel mapping
  // ────────────────────────────────────────────
  const funnelMaps = mapFunnels(competitors);

  // ────────────────────────────────────────────
  // Phase 4: Content + review audit
  // ────────────────────────────────────────────
  const contentAudit = auditContent(competitors);
  const reviewAnalysis = analyzeReviews(competitors, competitorDiscovery.reviewPlatforms);

  return {
    station: 'market-scan',
    competitorProfiles: competitors,
    adLibrary,
    funnelMaps,
    contentAudit,
    reviewAnalysis,
    summary: {
      competitorsFound: competitors.length,
      adsDiscovered: adLibrary.total,
      funnelsMapped: funnelMaps.length,
      reviewsAnalyzed: reviewAnalysis.totalReviews
    }
  };
}

// ────────────────────────────────────────────
// Internal helpers (stubs — live integration in Phase 4)
// ────────────────────────────────────────────

function discoverCompetitors(config, region) {
  // In production: queries Google Maps, Meta Ad Library, Google Ads Transparency Center
  const { searchTerms } = config;
  
  // Return mock profiles for pipeline validation
  return [
    {
      id: 'comp-001',
      name: 'SmileWorks Dental',
      domain: 'smileworksdental.com',
      region,
      adsActive: true,
      estimatedMonthlyAdSpend: { gbp: 12000 },
      platforms: ['googleAds', 'metaAds'],
      reviewScore: 4.8,
      reviewCount: 340
    },
    {
      id: 'comp-002',
      name: 'The Dental Lounge',
      domain: 'thedentallounge.co.uk',
      region,
      adsActive: true,
      estimatedMonthlyAdSpend: { gbp: 8500 },
      platforms: ['metaAds', 'tiktokAds'],
      reviewScore: 4.9,
      reviewCount: 215
    },
    {
      id: 'comp-003',
      name: 'Precision Dental Studio',
      domain: 'precisiondental.co.uk',
      region,
      adsActive: true,
      estimatedMonthlyAdSpend: { gbp: 6000 },
      platforms: ['googleAds'],
      reviewScore: 4.6,
      reviewCount: 178
    }
  ];
}

async function scanAds(competitors, sources, region) {
  // In production: queries Meta Graph API, Google Ads API, TikTok Ads API
  // For now: return mock ad library
  const ads = competitors.flatMap(c => [
    {
      competitorId: c.id,
      platform: 'metaAds',
      type: 'video',
      headline: 'Transform Your Smile in 6 Months',
      cta: 'Book Free Consultation',
      runDuration: '45 days',
      estimatedImpressions: 45000,
      landingPageUrl: `${c.domain}/invisalign`
    },
    {
      competitorId: c.id,
      platform: 'googleAds',
      type: 'responsive',
      headline: 'Best Private Dentist — 4.8 ★ Rating',
      cta: 'Call Now',
      keywords: ['private dentist', 'dental implants', 'cosmetic dentist'],
      runDuration: '90 days'
    }
  ]);

  return { total: ads.length, items: ads.slice(0, 20), sources };
}

function mapFunnels(competitors) {
  return competitors.map(c => ({
    competitorId: c.id,
    stages: [
      { stage: 'ad', channels: ['meta', 'google', 'tiktok'], estimatedVolume: 5000 },
      { stage: 'landing-page', estimatedConversion: '12-18%', landingPageUrl: `${c.domain}/lp` },
      { stage: 'lead-capture', fields: ['name', 'phone', 'concern'], offer: 'Free Consultation' },
      { stage: 'booking', system: 'phone + online', averageTimeToBook: '4-8 hours' },
      { stage: 'treatment-plan', avgValue: '£2,400', conversionRate: '35-45%' }
    ]
  }));
}

function auditContent(competitors) {
  return competitors.map(c => ({
    competitorId: c.id,
    blogPosts: 12 + Math.floor(Math.random() * 30),
    videoContent: 5 + Math.floor(Math.random() * 20),
    contentThemes: ['patient transformations', 'treatment explainers', 'practice tours', 'FAQ'],
    postingFrequency: '2-3 posts/week',
    highestEngaging: 'patient transformations (avg 320 likes)'
  }));
}

function analyzeReviews(competitors, platforms) {
  const reviews = competitors.map(c => ({
    competitorId: c.id,
    totalReviews: c.reviewCount,
    avgScore: c.reviewScore,
    topPraises: ['friendly staff', 'modern equipment', 'clear pricing', 'pain-free treatment'],
    topComplaints: ['wait times', 'parking', 'NHS-to-private price shock'],
    responseRate: '85%',
    avgResponseTime: '6 hours'
  }));

  return {
    totalReviews: reviews.reduce((sum, r) => sum + r.totalReviews, 0),
    reviews
  };
}
