/**
 * Agent: Content Engine
 * 
 * Generates website copy, landing page content, ad copy variants,
 * blog outlines, email copy, and social captions based on pipeline data.
 * Dispatched at: offer-build station
 */

export async function run(ctx) {
  const { nicheData, stationOutputs } = ctx;
  const gapReport = stationOutputs['gap-report'] || {};
  const { strategyRankings = [] } = gapReport;
  
  const copyVariants = generateAdCopy(strategyRankings, niche);
  const landingPageCopy = generateLandingPageCopy(nicheData, gapReport);
  const emailTemplates = generateEmailTemplates(nicheData, gapReport);
  const socialCaptions = generateSocialCaptions(nicheData, gapReport);
  
  return {
    agent: 'content-engine',
    copyVariants,
    landingPageCopy,
    emailTemplates,
    socialCaptions,
    summary: { adVariants: copyVariants.length, emailTemplates: emailTemplates.length, socialPosts: socialCaptions.length }
  };
}

function generateAdCopy(strategies, niche) {
  const headlines = {
    dental: ['Your Competitors Are Getting These Patients. Here\'s How.', 'The Dental Marketing Playbook Your Competitors Hope You Never See', '\u00A3[gap]/month. That\'s What You\'re Leaving On The Table.'],
    'real-estate': ['Your Patch. Our Data. More Instructions.', 'The Agent Down The Road Is Running This Ad. Are You?', '[X] Valuations This Month. Here\'s How.'],
    'home-services': ['Stop Paying For Leads. Start Booking Jobs.', 'The Trades Marketing System That Fills Your Schedule', 'Your Phone Should Ring With Jobs. Not Tyre-Kickers.'],
    'medical-aesthetics': ['Instagram Followers Don\'t Pay Your Bills. Patients Do.', 'The Aesthetics Marketing System That Books Consultations', 'Your Competitor Just Booked Their 30th Consultation. Here\'s Their Funnel.']
  };
  const picks = headlines[niche] || headlines.dental;
  return picks.map((h, i) => ({ variant: i + 1, headline: h, body: strategies[i]?.description || '', cta: i === 0 ? 'Get My Free Report' : 'Book Discovery Call', platform: i === 0 ? 'meta' : 'google' }));
}

function generateLandingPageCopy(nicheData, gapReport) {
  return {
    hero: { headline: 'Most [niche] marketing sells you [vanity]. We sell you [results].', subhead: '' },
    sections: ['The Problem', 'How We Found Your Gap', 'Your Growth Plan', 'What You Get', 'FAQ', 'CTA']
  };
}

function generateEmailTemplates(nicheData, gapReport) {
  return [
    { name: 'Welcome / Report Delivery', subject: 'Your [Niche] Market Report Is Ready', goal: 'Drive to book call' },
    { name: 'Day 3 Follow-Up', subject: 'Here\'s what [Top Competitor] is doing that you\'re not', goal: 'Create urgency' },
    { name: 'Day 7 Case Study', subject: 'How we helped a [niche] practice close a \u00A3[x]/month gap', goal: 'Social proof' }
  ];
}

function generateSocialCaptions(nicheData, gapReport) {
  return [
    { platform: 'instagram', format: 'carousel', hook: 'Your competitors don\'t want you to see this.', cta: 'Link in bio for your free competitor report' },
    { platform: 'linkedin', format: 'text', hook: 'We analysed 50 [niche] businesses. Here\'s what separates the top 1%.', cta: 'Comment "REPORT" and I\'ll DM you' },
    { platform: 'tiktok', format: 'video', hook: 'POV: You just found out your competitor is running 3x more ads than you', cta: 'Full breakdown \u2014 free report at [link]' }
  ];
}
