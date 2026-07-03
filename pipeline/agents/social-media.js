/**
 * Agent: Social Media
 * 
 * Generates social content calendars, post copy, hashtag strategies,
 * engagement automation, and competitor social monitoring.
 * Dispatched at: campaign-launch, revenue-track
 */

export async function run(ctx) {
  const { niche, nicheData, stationOutputs, region } = ctx;
  const gapReport = stationOutputs['gap-report'] || {};
  const { strategyRankings = [] } = gapReport;
  
  const contentCalendar = generateContentCalendar(niche, region);
  const hashtagStrategy = generateHashtagStrategy(niche);
  const engagementScript = generateEngagementScript(niche);
  const competitorMonitoring = generateCompetitorMonitoring(nicheData);
  
  return {
    agent: 'social-media',
    contentCalendar,
    hashtagStrategy,
    engagementScript,
    competitorMonitoring,
    summary: { postsThisMonth: contentCalendar.length, platforms: [...new Set(contentCalendar.map(p => p.platform))] }
  };
}

function generateContentCalendar(niche, region) {
  const themes = {
    dental: ['Patient transformation', 'Behind the scenes', 'Treatment explainer', 'Team spotlight', 'Review highlight', 'FAQ', 'Before/After', 'Educational reel'],
    'real-estate': ['Just sold', 'Market update', 'Property tour', 'Area guide', 'Client testimonial', 'Valuation tips', 'Behind the scenes', 'Just listed'],
    'home-services': ['Job showcase', 'Tip of the week', 'Team on-site', 'Customer review', 'Before/After', 'Emergency advice', 'Pricing guide', 'Seasonal prep'],
    'medical-aesthetics': ['Before/After', 'Treatment explainer', 'Practitioner Q&A', 'Patient journey', 'Results reveal', 'Myth-busting', 'Clinic tour', 'Skincare routine']
  };
  const picks = themes[niche] || themes.dental;
  return picks.slice(0, 8).map((theme, i) => ({
    day: i + 1,
    theme,
    platform: i % 3 === 0 ? 'instagram' : i % 3 === 1 ? 'tiktok' : 'facebook',
    format: i % 2 === 0 ? 'reel' : 'carousel',
    captionTheme: theme.toLowerCase(),
    hashtags: niche + 'marketing'
  }));
}

function generateHashtagStrategy(niche) {
  const strategies = {
    dental: { broad: ['#dentist', '#dentalcare', '#smilemakeover'], niche: ['#ukdentist', '#cosmeticdentistry', '#dentalimplants'], local: ['#[city]dentist'], total: 15 },
    'real-estate': { broad: ['#realestate', '#property', '#dreamhome'], niche: ['#ukproperty', '#estateagent', '#househunting'], local: ['#[city]property'], total: 15 },
    'home-services': { broad: ['#tradesman', '#homeimprovement', '#renovation'], niche: ['#uktrades', '#plumber', '#electrician'], local: ['#[city]trades'], total: 12 },
    'medical-aesthetics': { broad: ['#aesthetics', '#skincare', '#beauty'], niche: ['#medicalaesthetics', '#botox', '#filler'], local: ['#[city]clinic'], total: 15 }
  };
  return strategies[niche] || strategies.dental;
}

function generateEngagementScript(niche) {
  return {
    dmAutoReply: 'Thanks for reaching out! Want to see what your competitors are doing? Grab your free market report here: [link]',
    commentReply: 'Great question! We break this down in our free report \u2014 link in bio.',
    competitorEngagement: 'Monitor top 3 competitors \u2014 engage on their posts within 2 hours to capture their audience',
    storyStrategy: 'Post 2-3 stories daily: 1 educational, 1 behind-the-scenes, 1 CTA'
  };
}

function generateCompetitorMonitoring(nicheData) {
  const { competitorDiscovery = {} } = nicheData;
  return {
    trackedProfiles: 3,
    metrics: ['follower growth', 'post frequency', 'engagement rate', 'top-performing content', 'ad activity'],
    frequency: 'weekly',
    alertThresholds: { followerSpike: '>10% in 7 days', newAd: 'New campaign detected', engagementDrop: '>30% vs 30-day avg' }
  };
}
