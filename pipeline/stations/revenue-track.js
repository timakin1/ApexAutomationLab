/**
 * Station 5: Revenue Track
 * 
 * Monitors conversion metrics, tracks booked revenue, calculates ROI,
 * flags underperforming campaigns, and suggests optimisations.
 * 
 * Triggers:  onSchedule:daily, onSchedule:weekly, onMetricThreshold
 * Inputs:    ctx.stationOutputs['campaign-launch']
 * Outputs:   revenueDashboard, roiReport, optimisationFlags, nextCycleRecommendations
 */

export async function run(ctx) {
  const launchResults = ctx.stationOutputs['campaign-launch'];
  if (!launchResults) {
    throw new Error('campaign-launch must run before revenue-track');
  }

  const { nicheData, regionConfig, clientId, niche, region } = ctx;
  const { activeAdCampaigns, emailSequences, smsTriggers } = launchResults;

  // ────────────────────────────────────────────
  // Phase 1: Revenue dashboard
  // ────────────────────────────────────────────
  const revenueDashboard = buildRevenueDashboard(activeAdCampaigns, emailSequences, niche, regionConfig);

  // ────────────────────────────────────────────
  // Phase 2: ROI report
  // ────────────────────────────────────────────
  const roiReport = calculateROI(revenueDashboard, activeAdCampaigns, regionConfig);

  // ────────────────────────────────────────────
  // Phase 3: Optimisation flags
  // ────────────────────────────────────────────
  const optimisationFlags = flagOptimisations(activeAdCampaigns, emailSequences, revenueDashboard);

  // ────────────────────────────────────────────
  // Phase 4: Next-cycle recommendations
  // ────────────────────────────────────────────
  const nextCycleRecommendations = recommendNextCycle(revenueDashboard, optimisationFlags, niche);

  return {
    station: 'revenue-track',
    revenueDashboard,
    roiReport,
    optimisationFlags,
    nextCycleRecommendations,
    summary: {
      totalBookedRevenue: revenueDashboard.totalBookedRevenue,
      roi: roiReport.multiple,
      activeOptimisations: optimisationFlags.length,
      nextAction: nextCycleRecommendations[0]?.action || 'Continue monitoring'
    }
  };
}

// ────────────────────────────────────────────
// Internal helpers
// ────────────────────────────────────────────

function buildRevenueDashboard(campaigns, emails, niche, regionConfig) {
  // In production: pulls from Meta Ads API, Google Ads API, CRM
  const symbol = regionConfig.currency.symbol;
  
  const conversions = {
    dental: { leads: 85, consultations: 42, treatments: 28, avgValue: 3200 },
    'real-estate': { leads: 120, valuations: 45, instructions: 18, avgFee: 4500 },
    'home-services': { leads: 200, quotes: 95, jobs: 52, avgValue: 480 },
    'medical-aesthetics': { leads: 65, consultations: 35, treatments: 22, avgValue: 1800 }
  };

  const data = conversions[niche] || conversions.dental;
  const revenue = data.treatments * data.avgValue;
  const adSpend = campaigns.reduce((sum, c) => sum + c.dailyBudget.amount * 30, 0);

  return {
    period: 'last-30-days',
    metrics: {
      impressions: 85000 + Math.floor(Math.random() * 30000),
      clicks: 3400 + Math.floor(Math.random() * 1000),
      leads: data.leads,
      costPerLead: symbol + Math.round(adSpend / data.leads),
      conversionRate: `${Math.round((data.treatments / data.leads) * 100)}%`,
      totalBookedRevenue: symbol + revenue.toLocaleString(),
      adSpend: symbol + adSpend.toLocaleString('en-GB')
    },
    campaignPerformance: campaigns.map(c => ({
      id: c.id,
      name: c.name,
      spend: symbol + Math.round(c.dailyBudget.amount * 30),
      leads: Math.round(data.leads / campaigns.length),
      revenue: symbol + Math.round(revenue / campaigns.length)
    })),
    emailPerformance: emails.map(e => ({
      name: e.name,
      status: e.status,
      openRate: `${22 + Math.floor(Math.random() * 20)}%`,
      clickRate: `${4 + Math.floor(Math.random() * 8)}%`
    }))
  };
}

function calculateROI(dashboard, campaigns, regionConfig) {
  const symbol = regionConfig.currency.symbol;
  const rawRevenue = parseInt(dashboard.metrics.totalBookedRevenue.replace(/[^0-9]/g, ''));
  const rawSpend = parseInt(dashboard.metrics.adSpend.replace(/[^0-9]/g, ''));
  const platformCost = regionConfig.defaultOfferTerms?.monthlyPlatform?.standard || 2800;
  const totalCost = rawSpend + platformCost;
  const roiMultiple = rawRevenue / totalCost;
  const roiPercent = ((rawRevenue - totalCost) / totalCost) * 100;

  return {
    period: 'last-30-days',
    revenue: symbol + rawRevenue.toLocaleString(),
    adSpend: symbol + rawSpend.toLocaleString(),
    platformCost: symbol + platformCost.toLocaleString(),
    totalCost: symbol + totalCost.toLocaleString(),
    netProfit: symbol + (rawRevenue - totalCost).toLocaleString(),
    multiple: `${roiMultiple.toFixed(1)}x`,
    roiPercent: `${Math.round(roiPercent)}%`,
    assessment: roiMultiple > 3 ? 'Excellent — 3x+ ROI' : roiMultiple > 1.5 ? 'Good — positive ROI' : 'Needs optimisation'
  };
}

function flagOptimisations(campaigns, emails, dashboard) {
  const flags = [];

  // Campaign-level flags
  campaigns.forEach(c => {
    if (c.dailyBudget.amount > 40) {
      flags.push({
        severity: 'medium',
        asset: c.id,
        issue: 'Daily budget above £40 — consider A/B testing before scaling',
        recommendation: 'Split budget across 2 ad sets with different creative to find winner',
        impact: 'Could save 20-30% of ad spend'
      });
    }
  });

  // Email performance flags
  emails.forEach(e => {
    if (e.status === 'active') {
      flags.push({
        severity: 'low',
        asset: e.name,
        issue: 'Email flow active but needs first 7-day performance check',
        recommendation: 'Review open rates after Day 7 — adjust subject lines if below 25%',
        impact: 'Typical uplift of 15-30% with subject line optimisation'
      });
    }
  });

  // Dashboard flags
  if (dashboard.metrics.impressions > 100000 && dashboard.metrics.clicks < 5000) {
    flags.push({
      severity: 'high',
      asset: 'all-campaigns',
      issue: 'High impressions but low CTR — creative may not be resonating',
      recommendation: 'Replace lowest-performing creative with competitor-inspired variant',
      impact: 'Could 2-3x click-through rate'
    });
  }

  return flags;
}

function recommendNextCycle(dashboard, flags, niche) {
  const recommendations = [];

  if (flags.some(f => f.severity === 'high')) {
    recommendations.push({
      action: 'Fix high-severity flags before scaling',
      detail: 'Address CTR and conversion issues before increasing ad spend',
      priority: 'high'
    });
  }

  recommendations.push({
    action: 'Run competitor re-scan',
    detail: 'Refresh market scan to catch new competitor activity and strategy changes',
    priority: 'medium'
  });

  const nicheReqs = {
    dental: { action: 'Launch patient reactivation flow', detail: 'Target lapsed patients who haven\'t visited in 12+ months', priority: 'high' },
    'real-estate': { action: 'Push vendor nurture sequence', detail: 'Re-engage sellers who valued but didn\'t instruct', priority: 'high' },
    'home-services': { action: 'Activate seasonal campaign', detail: 'Prepare summer/winter maintenance campaign for repeat bookings', priority: 'medium' },
    'medical-aesthetics': { action: 'Launch membership upsell', detail: 'Convert one-time patients to monthly membership plan', priority: 'high' }
  };

  if (nicheReqs[niche]) recommendations.push(nicheReqs[niche]);

  return recommendations;
}
