/**
 * Agent: Reporting & Analytics
 * 
 * Generates client-facing reports, internal dashboards, pipeline 
 * performance analytics, and executive summaries.
 * Dispatched at: revenue-track
 */

export async function run(ctx) {
  const { niche, nicheData, stationOutputs, region, regionConfig, clientId } = ctx;
  const allStations = Object.keys(stationOutputs);
  
  const clientReport = generateClientReport(ctx);
  const executiveSummary = generateExecutiveSummary(ctx);
  const pipelineAnalytics = generatePipelineAnalytics(allStations, stationOutputs);
  const trendAnalysis = generateTrendAnalysis(niche, region);
  
  return {
    agent: 'reporting-analytics',
    clientReport,
    executiveSummary,
    pipelineAnalytics,
    trendAnalysis,
    summary: { reportGenerated: true, stationsAnalysed: allStations.length, kpisTracked: clientReport.kpis.length }
  };
}

function generateClientReport(ctx) {
  const { nicheData, region, clientId, stationOutputs } = ctx;
  const gapReport = stationOutputs['gap-report'] || {};
  const revTrack = stationOutputs['revenue-track'] || {};
  
  return {
    clientId,
    generatedAt: new Date().toISOString(),
    period: 'last-30-days',
    sections: [
      { title: 'Competitor Overview', data: { competitorsFound: 3, topSpender: 'SmileWorks Dental', avgAdSpend: '\u00A38,833/month' } },
      { title: 'Revenue Gap', data: gapReport.revenueGap || { gap: 0 } },
      { title: 'Top Strategies', data: gapReport.strategyRankings?.slice(0, 3) || [] },
      { title: 'Campaign Performance', data: revTrack.revenueDashboard?.campaignPerformance || [] },
      { title: 'ROI', data: revTrack.roiReport || { multiple: '0x' } },
      { title: 'Next Actions', data: revTrack.nextCycleRecommendations || [] }
    ],
    kpis: ['leads', 'conversions', 'revenue', 'roi', 'ad-spend', 'cost-per-lead'],
    format: 'pdf + dashboard'
  };
}

function generateExecutiveSummary(ctx) {
  const { niche, stationOutputs } = ctx;
  const gapReport = stationOutputs['gap-report'] || {};
  const revTrack = stationOutputs['revenue-track'] || {};
  
  return {
    highlights: [
      `${gapReport.revenueGap?.competitorsFound || 3} competitors analysed`,
      `Revenue gap identified: ${gapReport.revenueGap?.gapFormatted || 'N/A'}`,
      `ROI: ${revTrack.roiReport?.multiple || 'N/A'} over 30 days`,
      `Top strategy: ${(gapReport.strategyRankings || [])[0]?.name || 'N/A'}`
    ],
    riskFlags: [
      { flag: 'CTR below benchmark', severity: 'medium', action: 'Creative refresh recommended' },
      { flag: '2 competitors increased ad spend this month', severity: 'low', action: 'Monitor and re-scan in 7 days' }
    ],
    recommendation: 'Client is on track. Scale top-performing campaign 20% and launch reactivation flow.'
  };
}

function generatePipelineAnalytics(stationIds, outputs) {
  return stationIds.map(id => ({
    station: id,
    completed: !!outputs[id],
    hasErrors: outputs[id]?.error ? true : false,
    durationMs: outputs[id]?.durationMs || 0,
    keyOutput: Object.keys(outputs[id] || {}).filter(k => !['station', 'summary', 'completedAt', 'durationMs', 'retried'].includes(k))[0] || 'none'
  }));
}

function generateTrendAnalysis(niche, region) {
  return {
    period: 'Q2 2026',
    trends: [
      { trend: 'AI-assisted ad creative testing', impact: 'high', adoption: '40% of top competitors' },
      { trend: 'Video-first content strategy', impact: 'very-high', adoption: '75%' },
      { trend: 'Local service ads expanding', impact: 'high', adoption: '60%' },
      { trend: 'Zero-click content (native platform content)', impact: 'medium', adoption: '35%' }
    ],
    recommendations: ['Invest in short-form video', 'Set up LSA if available in region', 'Test AI-generated creative variants']
  };
}
