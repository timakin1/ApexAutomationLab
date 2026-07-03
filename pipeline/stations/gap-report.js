/**
 * Station 2: Gap Report
 * 
 * Calculates the revenue gap vs top competitors, identifies 3-5 proven 
 * strategies being used, ranks them by ROI potential, and surfaces the 
 * single highest-ROI opportunity.
 * 
 * Inputs:  ctx.stationOutputs['market-scan'], ctx.nicheData, ctx.regionConfig
 * Outputs: revenueGap, strategyRankings, opportunityScore, recommendedNextStation
 */

export async function run(ctx) {
  const scanResults = ctx.stationOutputs['market-scan'];
  if (!scanResults || !scanResults.competitorProfiles) {
    throw new Error('market-scan must run before gap-report');
  }

  const { nicheData, regionConfig, niche, region } = ctx;
  const { competitorProfiles, funnelMaps, reviewAnalysis } = scanResults;

  // ────────────────────────────────────────────
  // Phase 1: Revenue gap calculation
  // ────────────────────────────────────────────
  const clientRevenue = estimateClientRevenue(niche, region);
  const competitorRevenues = competitorProfiles.map(c => estimateCompetitorRevenue(c, niche));
  const topRevenue = Math.max(...competitorRevenues, clientRevenue);
  const revenueGap = topRevenue - clientRevenue;

  // ────────────────────────────────────────────
  // Phase 2: Strategy identification
  // ────────────────────────────────────────────
  const strategies = identifyStrategies(competitorProfiles, funnelMaps, reviewAnalysis, niche);

  // ────────────────────────────────────────────
  // Phase 3: ROI ranking
  // ────────────────────────────────────────────
  const strategyRankings = rankStrategies(strategies, clientRevenue, revenueGap);

  // ────────────────────────────────────────────
  // Phase 4: Opportunity scoring
  // ────────────────────────────────────────────
  const opportunityScore = calculateOpportunityScore(strategyRankings, revenueGap, nicheData);

  return {
    station: 'gap-report',
    revenueGap: {
      clientRevenue,
      topCompetitorRevenue: topRevenue,
      gap: revenueGap,
      gapPercentage: Math.round((revenueGap / clientRevenue) * 100),
      currency: regionConfig.currency.code,
      formula: 'topCompetitorRevenue - clientRevenue'
    },
    strategyRankings,
    opportunityScore,
    recommendedNextStation: 'offer-build',
    summary: {
      gapFormatted: `${regionConfig.currency.symbol}${revenueGap.toLocaleString()}`,
      topStrategy: strategyRankings[0]?.name || 'Unknown',
      opportunity: opportunityScore.label
    }
  };
}

// ────────────────────────────────────────────
// Internal helpers
// ────────────────────────────────────────────

function estimateClientRevenue(niche, region) {
  // In production: pulled from client onboarding data
  // Mock: reasonable baseline for a mid-market UK dental practice
  const baselines = {
    dental: 45000,
    'real-estate': 38000,
    'home-services': 25000,
    'medical-aesthetics': 32000
  };
  return baselines[niche] || 30000;
}

function estimateCompetitorRevenue(competitor, niche) {
  const multipliers = {
    dental: { min: 1.3, max: 3.5 },
    'real-estate': { min: 1.2, max: 3.0 },
    'home-services': { min: 1.1, max: 2.5 },
    'medical-aesthetics': { min: 1.4, max: 4.0 }
  };
  const range = multipliers[niche] || { min: 1.2, max: 3.0 };
  const multiplier = range.min + Math.random() * (range.max - range.min);
  const base = estimateClientRevenue(niche);
  return Math.round(base * multiplier);
}

function identifyStrategies(competitors, funnels, reviews, niche) {
  const baseStrategies = {
    dental: [
      { name: 'High-Intent Google Ads + Landers', type: 'paid-acquisition', effort: 'medium', roiPotential: 'high', description: 'Target "dental implants near me" and "invisalign provider" with conversion-optimised landing pages' },
      { name: 'Before/After Social Proof Funnel', type: 'content', effort: 'medium', roiPotential: 'very-high', description: 'Instagram/TikTok transformation content → DM automation → consultation booking' },
      { name: 'Treatment Plan Financing', type: 'pricing', effort: 'low', roiPotential: 'high', description: 'Offer 0% finance on treatment plans over £2k — removes the #1 objection' },
      { name: 'Patient Reactivation Email Flow', type: 'retention', effort: 'low', roiPotential: 'very-high', description: 'Automated emails to lapsed patients and unconverted consultations' },
      { name: 'Google Review Acceleration', type: 'reputation', effort: 'low', roiPotential: 'medium', description: 'Automated review request system via SMS after each appointment' }
    ],
    'real-estate': [
      { name: 'Valuation Lead Gen Ads', type: 'paid-acquisition', effort: 'medium', roiPotential: 'very-high', description: 'Meta lead form ads offering instant online valuations' },
      { name: 'Local Market Report Content', type: 'content', effort: 'medium', roiPotential: 'high', description: 'Monthly video market reports establishing authority on social + YouTube' },
      { name: 'Just-Sold Social Proof', type: 'content', effort: 'low', roiPotential: 'high', description: 'Every completion becomes a social post + email to the local database' },
      { name: 'Vendor Nurture Sequence', type: 'retention', effort: 'medium', roiPotential: 'high', description: '14-day email/SMS nurture for valuation leads who haven\'t instructed' }
    ],
    'home-services': [
      { name: 'Google LSA Optimisation', type: 'paid-acquisition', effort: 'medium', roiPotential: 'very-high', description: 'Optimise Google Local Services Ads — the #1 lead source for trades' },
      { name: 'Emergency Response Automation', type: 'operations', effort: 'medium', roiPotential: 'high', description: 'AI triage for emergency calls → auto-schedule first available engineer' },
      { name: 'Review Generation System', type: 'reputation', effort: 'low', roiPotential: 'high', description: 'SMS review request after every completed job with one-tap Google review link' }
    ],
    'medical-aesthetics': [
      { name: 'Instagram-to-Consultation Funnel', type: 'social', effort: 'medium', roiPotential: 'very-high', description: 'Before/after content → DM automation → consultation booking + nurture' },
      { name: 'Treatment Membership Model', type: 'retention', effort: 'medium', roiPotential: 'very-high', description: 'Monthly membership program for recurring treatments at a discount' },
      { name: 'Influencer Practitioner Program', type: 'content', effort: 'high', roiPotential: 'high', description: 'Turn your practitioners into micro-influencers with professional content support' },
      { name: 'Patient LTV Maximiser', type: 'retention', effort: 'low', roiPotential: 'high', description: 'Post-treatment follow-up sequence recommending complementary treatments at Day 7, 21, and 60' }
    ]
  };
  return baseStrategies[niche] || baseStrategies.dental;
}

function rankStrategies(strategies, clientRevenue, revenueGap) {
  const roiWeights = { 'very-high': 5, 'high': 3, 'medium': 2, 'low': 1 };
  const effortWeights = { 'low': 5, 'medium': 3, 'high': 1 };

  return strategies
    .map(s => ({
      ...s,
      score: (roiWeights[s.roiPotential] || 1) * (effortWeights[s.effort] || 1),
      estimatedRevenueImpact: Math.round(revenueGap * (0.1 + Math.random() * 0.3)),
      implementationDays: s.effort === 'low' ? '3-7' : s.effort === 'medium' ? '7-14' : '14-30'
    }))
    .sort((a, b) => b.score - a.score);
}

function calculateOpportunityScore(strategies, revenueGap, nicheData) {
  const score = Math.min(100, Math.round((strategies[0]?.score || 1) * 10 + (revenueGap / 5000)));
  const labels = score >= 80 ? 'Exceptional — clear path to 2-5x revenue'
    : score >= 60 ? 'Strong — multiple proven strategies to execute'
    : score >= 40 ? 'Moderate — opportunity exists but requires testing'
    : 'Developing — market is competitive; niche positioning is key';

  return { score, label: labels, maxScore: 100 };
}
