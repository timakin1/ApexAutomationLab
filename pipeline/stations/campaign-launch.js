/**
 * Station 4: Campaign Launch
 * 
 * Deploys landing pages, launches ad campaigns, activates email/SMS 
 * sequences, and connects booking/calendar systems.
 * 
 * Inputs:  ctx.stationOutputs['offer-build'], ctx.clientCredentials
 * Outputs: deployedLandingPage, activeAdCampaigns, emailSequences, smsTriggers, bookingIntegration
 */

export async function run(ctx) {
  const offerResults = ctx.stationOutputs['offer-build'];
  if (!offerResults) {
    throw new Error('offer-build must run before campaign-launch');
  }

  const { nicheData, regionConfig, clientId, niche, region } = ctx;
  const { landingPageBrief, adCreativeBriefs, offerArchitecture, pricingStrategy } = offerResults;

  // ────────────────────────────────────────────
  // Phase 1: Landing page deployment
  // ────────────────────────────────────────────
  const landingPage = await deployLandingPage(landingPageBrief, clientId, niche);

  // ────────────────────────────────────────────
  // Phase 2: Ad campaign launch
  // ────────────────────────────────────────────
  const campaigns = await launchAdCampaigns(adCreativeBriefs, landingPage, niche, region);

  // ────────────────────────────────────────────
  // Phase 3: Email sequences
  // ────────────────────────────────────────────
  const emailSequences = setupEmailSequences(niche, offerArchitecture, regionConfig);

  // ────────────────────────────────────────────
  // Phase 4: SMS triggers
  // ────────────────────────────────────────────
  const smsTriggers = setupSMSTriggers(niche, regionConfig);

  // ────────────────────────────────────────────
  // Phase 5: Booking integration
  // ────────────────────────────────────────────
  const bookingIntegration = setupBookingIntegration(clientId, niche, region);

  return {
    station: 'campaign-launch',
    deployedLandingPage: landingPage,
    activeAdCampaigns: campaigns,
    emailSequences,
    smsTriggers,
    bookingIntegration,
    summary: {
      pagesDeployed: 1,
      campaignsLaunched: campaigns.length,
      emailFlowsActivated: emailSequences.length,
      smsTriggersActive: smsTriggers.length,
      bookingConnected: bookingIntegration.connected
    }
  };
}

// ────────────────────────────────────────────
// Internal helpers (stubs — live integration in Phase 4)
// ────────────────────────────────────────────

async function deployLandingPage(brief, clientId, niche) {
  // In production: deploys via 10X Publish / Vercel / custom hosting
  return {
    url: `https://apexautomationlab.co.uk/clients/${clientId}`,
    slug: clientId.toLowerCase(),
    status: 'deployed',
    deployedAt: new Date().toISOString(),
    sections: brief.sections.map(s => s.type),
    meta: {
      title: brief.sections[0].headline,
      ogImage: `https://apexautomationlab.co.uk/og/${niche}-${clientId}.png`
    }
  };
}

async function launchAdCampaigns(briefs, landingPage, niche, region) {
  // In production: creates campaigns via Meta Ads API, Google Ads API
  return briefs.map((brief, i) => ({
    id: `camp_${niche}_${region}_${i + 1}`,
    platform: i === 0 ? 'meta' : 'google',
    name: brief.strategyName,
    status: 'active',
    dailyBudget: { amount: i === 0 ? 50 : 30, currency: niche === 'dental' && region === 'uk' ? 'GBP' : 'USD' },
    creatives: brief.formats.map(f => ({ format: f, status: 'approved' })),
    destinationUrl: landingPage.url,
    tracking: brief.tracking,
    launchedAt: new Date().toISOString()
  }));
}

function setupEmailSequences(niche, offer, regionConfig) {
  const sequences = {
    dental: [
      { name: 'Report Delivery', trigger: 'report-requested', emails: 3, goal: 'Clicks to book discovery call' },
      { name: 'Patient Reactivation', trigger: 'dormant-6-months', emails: 5, goal: 'Re-book consultation' },
      { name: 'Treatment Plan Follow-Up', trigger: 'consultation-no-book', emails: 4, goal: 'Complete booking' }
    ],
    'real-estate': [
      { name: 'Valuation Follow-Up', trigger: 'valuation-requested', emails: 5, goal: 'Instruct agent' },
      { name: 'Market Update Nurture', trigger: 'weekly', emails: null, goal: 'Stay top of mind' },
      { name: 'Post-Completion Referral', trigger: 'completion-date', emails: 3, goal: 'Referrals' }
    ],
    'home-services': [
      { name: 'Quote Follow-Up', trigger: 'quote-sent-no-response', emails: 3, goal: 'Book job' },
      { name: 'Seasonal Maintenance', trigger: 'seasonal', emails: 4, goal: 'Repeat bookings' },
      { name: 'Review Request', trigger: 'job-completed', emails: 2, goal: 'Google review' }
    ],
    'medical-aesthetics': [
      { name: 'Consultation Nurture', trigger: 'consultation-booked', emails: 4, goal: 'Show up + book treatment' },
      { name: 'Post-Treatment Cross-Sell', trigger: 'treatment-completed', emails: 5, goal: 'Complementary treatment' },
      { name: 'Birthday / Seasonal Offer', trigger: 'date-based', emails: 1, goal: 'Reactivation' }
    ]
  };

  const flows = sequences[niche] || sequences.dental;
  return flows.map(f => ({ ...f, status: 'active', activatedAt: new Date().toISOString() }));
}

function setupSMSTriggers(niche, regionConfig) {
  return [
    { name: 'Instant Quote Request Acknowledgment', trigger: 'form-submit', delay: '0 min', message: 'Thanks for your enquiry! Someone will reach out within 2 hours.' },
    { name: 'Appointment Reminder', trigger: 'appointment-24h-before', delay: '24h before', message: 'Reminder: your [appointment_type] is tomorrow at [time]. Reply YES to confirm.' },
    { name: 'Post-Appointment Review Request', trigger: 'appointment-completed', delay: '2 hours', message: 'How was your visit? Leave us a review: [review_link]' }
  ];
}

function setupBookingIntegration(clientId, niche, region) {
  return {
    connected: true,
    provider: 'cal.com',
    eventType: `${niche}-discovery-call`,
    link: `https://cal.com/apexautomationlab/${niche}-discovery-call`,
    calendarSync: 'google-calendar',
    reminders: ['24h-email', '1h-sms'],
    bookingForm: ['name', 'email', 'phone', 'niche', 'currentRevenue', 'biggestChallenge'],
    integrationStatus: 'active',
    connectedAt: new Date().toISOString()
  };
}
