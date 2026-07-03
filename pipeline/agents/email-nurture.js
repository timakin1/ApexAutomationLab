/**
 * Agent: Email & Nurture
 * 
 * Builds and optimises email sequences, SMS flows, lead scoring,
 * and nurture cadence for pipeline-generated leads.
 * Dispatched at: campaign-launch, revenue-track
 */

export async function run(ctx) {
  const { niche, nicheData, stationOutputs } = ctx;
  const offerBuild = stationOutputs['offer-build'] || {};
  const { offerArchitecture = { tiers: [] } } = offerBuild;
  
  const sequences = buildNurtureSequences(niche, offerArchitecture);
  const leadScoring = buildLeadScoring(niche);
  const smsFlows = buildSMSFlows(niche);
  const cadencePlan = buildCadencePlan();
  
  return {
    agent: 'email-nurture',
    emailSequences: sequences,
    leadScoring,
    smsFlows,
    cadence: cadencePlan,
    summary: { sequences: sequences.length, totalEmails: sequences.reduce((s, seq) => s + seq.emails, 0), smsFlows: smsFlows.length }
  };
}

function buildNurtureSequences(niche, offer) {
  const base = [
    { name: 'Lead Magnet Delivery', trigger: 'report-request', emails: 3, delay: 'instant, Day 2, Day 5', goal: 'Book discovery call', splitTest: true },
    { name: 'Discovery Call Follow-Up', trigger: 'call-completed', emails: 4, delay: '1h, Day 1, Day 3, Day 7', goal: 'Sign proposal', splitTest: false },
    { name: 'Onboarding Welcome', trigger: 'client-signed', emails: 5, delay: 'instant, Day 1, Day 3, Day 7, Day 14', goal: 'Reduce time-to-value', splitTest: false },
    { name: 'Reactivation', trigger: 'dormant-90-days', emails: 3, delay: 'Day 0, Day 7, Day 21', goal: 'Re-engage', splitTest: true }
  ];
  return base;
}

function buildLeadScoring(niche) {
  return {
    rules: [
      { behavior: 'Viewed pricing page', points: 10 },
      { behavior: 'Downloaded report', points: 25 },
      { behavior: 'Booked discovery call', points: 50 },
      { behavior: 'Opened 3+ emails', points: 15 },
      { behavior: 'Visited competitor comparison', points: 20 }
    ],
    thresholds: { cold: '0-24', warm: '25-49', hot: '50-74', salesReady: '75+' },
    autoActions: { hot: 'Alert sales team + send calendar link', salesReady: 'Auto-book call + send proposal' }
  };
}

function buildSMSFlows(niche) {
  return [
    { name: 'Report Delivery (SMS)', trigger: 'report-request', message: 'Your [Niche] market report is ready. Check your email \u2014 and book a call to walk through it: [link]', delay: '5 min after email' },
    { name: 'Call Reminder', trigger: 'call-24h', message: 'Reminder: Your discovery call is tomorrow at [time]. Any questions before we meet? Reply here.', delay: '24h before' },
    { name: 'Post-Call Follow-Up', trigger: 'call-no-show', message: 'Looks like we missed each other. Want to rebook? [link]', delay: '15 min after' }
  ];
}

function buildCadencePlan() {
  return {
    days: [
      { day: 0, channel: 'email', type: 'welcome + report' },
      { day: 0, channel: 'sms', type: 'report heads-up' },
      { day: 2, channel: 'email', type: 'competitor insight' },
      { day: 5, channel: 'email', type: 'case study + CTA' },
      { day: 7, channel: 'sms', type: 'final call-to-action' },
      { day: 10, channel: 'email', type: 'breakup email' }
    ],
    overarching: 'Move cold to booked in 10 days max'
  };
}
