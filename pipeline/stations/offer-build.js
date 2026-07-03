/**
 * Station 3: Offer Build
 * 
 * Constructs the value proposition, builds landing page structure,
 * drafts ad creative briefs, and sets up offer architecture.
 * 
 * Inputs:  ctx.stationOutputs['gap-report'], ctx.nicheData
 * Outputs: valueProposition, landingPageBrief, adCreativeBriefs, offerArchitecture, pricingStrategy
 */

export async function run(ctx) {
  const gapResults = ctx.stationOutputs['gap-report'];
  if (!gapResults) {
    throw new Error('gap-report must run before offer-build');
  }

  const { nicheData, regionConfig, niche, region } = ctx;
  const { strategyRankings, revenueGap } = gapResults;

  // Pick the top 2 strategies to build offers around
  const topStrategies = strategyRankings.slice(0, 2);

  // ────────────────────────────────────────────
  // Phase 1: Value proposition
  // ────────────────────────────────────────────
  const valueProposition = buildValueProposition(niche, topStrategies, revenueGap);

  // ────────────────────────────────────────────
  // Phase 2: Landing page brief
  // ────────────────────────────────────────────
  const landingPageBrief = buildLandingPageBrief(valueProposition, niche, region);

  // ────────────────────────────────────────────
  // Phase 3: Ad creative briefs
  // ────────────────────────────────────────────
  const adCreativeBriefs = buildAdCreativeBriefs(topStrategies, valueProposition, niche, region);

  // ────────────────────────────────────────────
  // Phase 4: Offer architecture
  // ────────────────────────────────────────────
  const offerArchitecture = buildOfferArchitecture(niche, regionConfig);

  // ────────────────────────────────────────────
  // Phase 5: Pricing strategy
  // ────────────────────────────────────────────
  const pricingStrategy = buildPricingStrategy(niche, revenueGap, regionConfig);

  return {
    station: 'offer-build',
    valueProposition,
    landingPageBrief,
    adCreativeBriefs,
    offerArchitecture,
    pricingStrategy,
    summary: {
      coreOffer: valueProposition.headline,
      primaryCTA: landingPageBrief.cta.text,
      adVariantsCreated: adCreativeBriefs.length,
      recommendedPricing: pricingStrategy.recommended
    }
  };
}

// ────────────────────────────────────────────
// Internal helpers
// ────────────────────────────────────────────

function buildValueProposition(niche, strategies, revenueGap) {
  const props = {
    dental: {
      headline: 'Most dental marketing sells you ads. We sell you patients in the chair.',
      subhead: `Based on live competitor data, we've identified a £${revenueGap.gap.toLocaleString()}/month gap — and exactly how to close it.`,
      bullets: [
        'See every ad your top 3 competitors are running right now',
        'Get the exact funnel that\'s converting patients in your area',
        'Launch in 2 weeks with ads, landing pages, and booking system deployed'
      ],
      differentiation: 'Not another dental marketing agency. An AI engine that finds what\'s winning and builds it for you.'
    },
    'real-estate': {
      headline: 'Most estate agent marketing sells you listings. We sell you valuations that convert.',
      subhead: `Live market data shows a £${revenueGap.gap.toLocaleString()}/month gap between you and the top agents in your area.`,
      bullets: [
        'Map every ad your competitors are running on Meta and Rightmove',
        'Get the valuation-to-instruction funnel that\'s winning in your patch',
        'SMS + email nurture deployed, capturing the 70% who don\'t instruct immediately'
      ],
      differentiation: 'We don\'t sell marketing hours. We build the infrastructure that wins instructions.'
    },
    'home-services': {
      headline: 'Most trade marketing sells you clicks. We sell you jobs on the board.',
      subhead: `We found a £${revenueGap.gap.toLocaleString()}/month gap — your competitors are capturing leads you should be getting.`,
      bullets: [
        'See what\'s working on Google LSA, Checkatrade, and Meta in your area',
        'Get the quote-to-booking system that converts 40%+ of enquiries',
        'Automated review requests fill your Google profile while you work'
      ],
      differentiation: 'Stop paying for leads that don\'t convert. We build the system that books real jobs.'
    },
    'medical-aesthetics': {
      headline: 'Most clinic marketing sells you followers. We sell you patients in the treatment room.',
      subhead: `Competitor analysis reveals a £${revenueGap.gap.toLocaleString()}/month gap in your local aesthetics market.`,
      bullets: [
        'See every ad and every piece of content your top competitors are running',
        'Get the Instagram-to-consultation funnel that\'s booking 25+ consultations/month',
        'Patient LTV maximiser keeps them returning — doubling your revenue per patient'
      ],
      differentiation: 'Instagram followers don\'t pay the bills. We build what converts browsers into patients.'
    }
  };
  return props[niche] || props.dental;
}

function buildLandingPageBrief(vp, niche, region) {
  return {
    sections: [
      { type: 'hero', headline: vp.headline, subhead: vp.subhead, visual: vp.headline.toLowerCase().includes('dental') ? 'before-after-smile' : 'before-after' },
      { type: 'problem', headline: 'Why Your Current Approach Isn\'t Working', content: 'Unlike traditional agencies, we don\'t guess. Every strategy comes from live competitor intelligence.' },
      { type: 'solution', headline: 'Introducing Apex Market Pulse', content: 'The AI engine that scans your market, reverse-engineers the winners, and builds your revenue infrastructure.' },
      { type: 'proof', headline: 'What We Found In Your Market', dataSource: 'gap-report-results' },
      { type: 'offer', headline: 'Your [Niche] Growth Plan', content: 'Landing pages, ad campaigns, email/SMS sequences, and booking system — deployed in 2 weeks.' },
      { type: 'cta', headline: 'Ready for results?', content: 'Book a 15-min call to see your competitor data live.' }
    ],
    cta: {
      text: 'See My Competitor Data',
      url: 'https://cal.com/apexautomationlab/discovery-call',
      urgency: 'Only 3 discovery slots available this week for [Region] [Niche]'
    },
    toneOfVoice: 'Direct, data-backed, result-first. No fluff. No 'growth hacking' buzzwords.',
    compliance: region.includes('uk') ? 'GDC-compliant, ASA-compliant, no prescription medicine advertising' : 'FTC-compliant, no false claims'
  };
}

function buildAdCreativeBriefs(strategies, vp, niche, region) {
  const formats = ['Video: 15s', 'Video: 30s', 'Static: 1:1', 'Static: 9:16', 'Carousel: 1-5 slides'];
  
  return strategies.map((strat, i) => ({
    strategyId: i + 1,
    strategyName: strat.name,
    headline: vp.headline,
    body: vp.subhead.slice(0, 125),
    cta: i === 0 ? 'Get My Free Report' : 'Book a Call',
    formats: formats.slice(0, 2 + i),
    targetAudience: [
      { platform: 'meta', interests: strat.name.toLowerCase().includes('social') ? ['aesthetics', 'skincare', 'beauty'] : [] },
      { platform: 'google', keywords: strat.name.toLowerCase().includes('google') ? ['best', 'near me', 'top rated'] : [] }
    ],
    tracking: { pixel: 'meta-capi', utm: `utm_source=apex&utm_medium=cpc&utm_campaign=${niche}_${region}_strat${i+1}` }
  }));
}

function buildOfferArchitecture(niche, regionConfig) {
  return {
    tiers: [
      {
        name: 'Market Pulse Report',
        price: 0,
        currency: regionConfig.currency.code,
        description: 'Free competitor intelligence report — normally £499',
        includes: ['Top 3 competitor profiles', 'Ad library snapshot', 'Revenue gap calculation', 'Top 3 growth strategies']
      },
      {
        name: 'Growth Engine',
        price: niche === 'dental' ? 2500 : niche === 'real-estate' ? 3000 : niche === 'home-services' ? 2000 : 2800,
        currency: regionConfig.currency.code,
        billing: 'monthly',
        includes: ['Everything in Market Pulse', 'Live ad monitoring', 'Monthly strategy updates', 'Full pipeline access', 'Dedicated support']
      },
      {
        name: 'Apex Partnership',
        price: niche === 'dental' ? 5000 : niche === 'real-estate' ? 6000 : niche === 'home-services' ? 4000 : 5500,
        currency: regionConfig.currency.code,
        billing: 'monthly',
        includes: ['Everything in Growth Engine', 'White-glove campaign management', 'Weekly performance reviews', 'Priority feature access', 'Quarterly strategy offsite']
      }
    ],
    riskReversal: 'If our scan can\'t find a proven path in your market, the report is free.',
    guarantee: '30-day results guarantee or your second month is on us.'
  };
}

function buildPricingStrategy(niche, revenueGap, regionConfig) {
  const roiPosition = `For £${2500}/month, we close a £${revenueGap.gap.toLocaleString()}/month gap. That's a ${Math.round(revenueGap.gap / 2500)}x ROI before you factor in lifetime value.`;
  
  return {
    recommended: 'Growth Engine',
    positioning: roiPosition,
    anchoring: 'Compare to £2,000-5,000/month for a traditional agency — with no competitor intelligence and no performance guarantee.',
    paymentTerms: 'Monthly, 3-month minimum, 30-day notice',
    setupCost: niche === 'dental' ? 4500 : niche === 'real-estate' ? 5000 : niche === 'home-services' ? 3500 : 4800
  };
}
