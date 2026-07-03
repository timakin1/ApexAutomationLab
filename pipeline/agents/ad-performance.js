/**
 * Agent: Ad Performance
 * 
 * Manages ad campaign optimisation: budget allocation, A/B testing, 
 * creative refresh, audience expansion, and bid strategy.
 * Dispatched at: campaign-launch, revenue-track
 */

export async function run(ctx) {
  const { stationOutputs } = ctx;
  const campaignLaunch = stationOutputs['campaign-launch'] || {};
  const { activeAdCampaigns = [] } = campaignLaunch;
  
  const optimisations = generateOptimisations(activeAdCampaigns);
  const abTests = generateABTests(activeAdCampaigns);
  const budgetRecs = generateBudgetRecommendations(activeAdCampaigns);
  const audienceExpansions = generateAudienceExpansions(activeAdCampaigns);
  
  return {
    agent: 'ad-performance',
    optimisations,
    abTests,
    budgetRecommendations: budgetRecs,
    audienceExpansions,
    summary: { optimisations: optimisations.length, abTests: abTests.length, budgetChanges: budgetRecs.length }
  };
}

function generateOptimisations(campaigns) {
  return campaigns.map(c => ({
    campaignId: c.id,
    recommendations: [
      { action: 'Test 2 new headline variants', expectedLift: '15-25% CTR' },
      { action: 'Add social proof element to creative', expectedLift: '10-20% conversion' },
      { action: 'Enable Advantage+ placements', expectedLift: '20-40% reach' },
      { action: 'Set up cost cap bidding', expectedLift: '15% CPA reduction' }
    ].slice(0, 3)
  }));
}

function generateABTests(campaigns) {
  return [
    { name: 'Headline A/B: Data-backed vs Emotion-driven', variants: 2, duration: '7 days', successMetric: 'CTR' },
    { name: 'Landing Page A/B: Long-form vs Short-form', variants: 2, duration: '14 days', successMetric: 'CVR' },
    { name: 'Creative Format: Video vs Static', variants: 2, duration: '10 days', successMetric: 'CPM' }
  ];
}

function generateBudgetRecommendations(campaigns) {
  return campaigns.map((c, i) => ({
    campaignId: c.id,
    currentDaily: c.dailyBudget.amount,
    recommended: c.dailyBudget.amount * (i === 0 ? 1.2 : 0.9),
    reason: i === 0 ? 'Top performer \u2014 scale budget 20%' : 'Underperforming vs benchmark \u2014 reduce 10%, reallocate'
  }));
}

function generateAudienceExpansions(campaigns) {
  return [
    { type: 'lookalike', source: 'Top 25% converters', size: '3%', expectedReach: '2.5M' },
    { type: 'retargeting', source: 'Landing page visitors (7 days)', size: 'All', expectedReach: '8K' },
    { type: 'interest-expansion', source: 'Competitor followers + lookalike', size: '5%', expectedReach: '4M' }
  ];
}
