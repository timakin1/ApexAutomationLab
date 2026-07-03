/**
 * Apex Market Pulse — Database Schema
 * 
 * 4-Drawer Architecture:
 *   Drawer 1: Operator — single client's pipeline data, results, and operational state  
 *   Drawer 2: Client   — aggregated client data across operators  
 *   Drawer 3: Agency   — agency-level data, cross-client analytics, playbook versions  
 *   Drawer 4: Engine   — engine state, template versions, AI prompt history, pipeline runs
 * 
 * Target: PostgreSQL 16+ (primary), SQLite 3.x (local dev)
 * ORM: Drizzle ORM or Prisma (TBD)
 * 
 * @package   ApexAutomationLab
 * @module    Database Schema
 * @version   1.0.0-beta
 */

// ────────────────────────────────────────────────────────────
// Shared Enums
// ────────────────────────────────────────────────────────────

export enum Region {
  UK = 'uk',
  US = 'us',
  AU = 'au',
  CA = 'ca',
}

export enum Niche {
  DENTAL = 'dental',
  REAL_ESTATE = 'real-estate',
  HOME_SERVICES = 'home-services',
  MEDICAL_AESTHETICS = 'medical-aesthetics',
}

export enum PipelineStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  PAUSED = 'paused',
}

export enum StationStatus {
  QUEUED = 'queued',
  IN_PROGRESS = 'in-progress',
  SUCCEEDED = 'succeeded',
  FAILED = 'failed',
  SKIPPED = 'skipped',
  RETRYING = 'retrying',
}

export enum ClientStatus {
  PROSPECT = 'prospect',
  ONBOARDING = 'onboarding',
  ACTIVE = 'active',
  PAUSED = 'paused',
  CHURNED = 'churned',
}

export enum CampaignStatus {
  DRAFT = 'draft',
  REVIEW = 'review',
  ACTIVE = 'active',
  PAUSED = 'paused',
  ARCHIVED = 'archived',
}

export enum Tier {
  FREE = 'free',
  GROWTH_ENGINE = 'growth-engine',
  APEX_PARTNERSHIP = 'apex-partnership',
}

// ────────────────────────────────────────────────────────────
// DRAWER 1: Operator — Single client's operational state
// ────────────────────────────────────────────────────────────

export interface OperatorAccount {
  id: string;                    // UUID, PK
  createdAt: Date;
  updatedAt: Date;

  // Identity
  businessName: string;
  contactName: string;
  email: string;
  phone?: string;
  
  // Segmentation
  niche: Niche;
  region: Region;
  tier: Tier;
  status: ClientStatus;
  
  // Pipeline state
  currentPipelineRunId?: string;
  lastPipelineCompletedAt?: Date;
  totalPipelineRuns: number;
  
  // Billing (Phase F)
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  monthlyPlatformCost: number;
  setupFee: number;
  
  // Integration credentials (encrypted at rest)
  integrationTokens?: {
    metaAds?: string;
    googleAds?: string;
    calDotCom?: string;
    emailProvider?: string;
    smsProvider?: string;
  };
}

export interface CompetitorProfile {
  id: string;                    // UUID, PK
  operatorId: string;            // FK → OperatorAccount
  createdAt: Date;
  updatedAt: Date;

  name: string;
  domain: string;
  region: Region;
  
  // Discovery
  discoverySource: string;       // 'googleMaps', 'metaLibrary', etc.
  searchTermUsed: string;
  
  // Metrics
  adsActive: boolean;
  estimatedMonthlyAdSpend: number;
  platforms: string[];           // ['metaAds', 'googleAds', 'tiktokAds']
  reviewScore: number;
  reviewCount: number;
  
  // Pipeline data
  scanRunId: string;
  lastScannedAt: Date;
}

export interface AdLibraryEntry {
  id: string;                    // UUID, PK
  operatorId: string;            // FK → OperatorAccount
  competitorId: string;          // FK → CompetitorProfile
  createdAt: Date;

  platform: string;              // 'metaAds', 'googleAds', 'tiktokAds'
  type: string;                  // 'video', 'image', 'carousel', 'responsive'
  headline: string;
  body?: string;
  cta: string;
  
  // Platform-specific
  adId?: string;                 // Platform ad ID
  pageId?: string;               // Meta page ID
  advertiserName?: string;
  
  // Performance estimates
  estimatedImpressions?: number;
  runDuration: string;
  firstSeen: Date;
  lastSeen: Date;
  
  // Creative
  creativeUrl?: string;
  landingPageUrl?: string;
  keywords?: string[];
  
  scanRunId: string;
}

export interface FunnelMap {
  id: string;                    // UUID, PK
  operatorId: string;            // FK → OperatorAccount
  competitorId: string;          // FK → CompetitorProfile
  
  stages: Array<{
    stage: string;               // 'ad', 'landing-page', 'lead-capture', 'booking', 'treatment-plan'
    channels: string[];
    estimatedVolume: number;
    landingPageUrl?: string;
    estimatedConversion?: string;
    fields?: string[];
    offer?: string;
    system?: string;
    avgValue?: string;
    conversionRate?: string;
  }>;
  
  scanRunId: string;
  mappedAt: Date;
}

export interface RevenueGap {
  id: string;                    // UUID, PK
  operatorId: string;            // FK → OperatorAccount
  
  clientRevenue: number;
  topCompetitorRevenue: number;
  gap: number;
  gapPercentage: number;
  currency: string;
  
  runId: string;
  calculatedAt: Date;
}

export interface Campaign {
  id: string;                    // UUID, PK
  operatorId: string;            // FK → OperatorAccount
  createdAt: Date;
  updatedAt: Date;

  platform: string;              // 'meta', 'google', 'tiktok'
  name: string;
  status: CampaignStatus;
  
  // Budget
  dailyBudget: number;
  currency: string;
  lifetimeBudget?: number;
  
  // Creatives
  creatives: Array<{
    format: string;
    headline: string;
    body?: string;
    cta: string;
    url: string;
    status: string;
  }>;
  
  // Tracking
  destinationUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  
  // Performance (populated by revenue-track)
  impressions?: number;
  clicks?: number;
  leads?: number;
  conversions?: number;
  spend?: number;
  revenue?: number;
  roi?: number;
  
  // External IDs
  platformCampaignId?: string;
  
  launchedAt?: Date;
}

export interface EmailSequence {
  id: string;                    // UUID, PK
  operatorId: string;            // FK → OperatorAccount
  
  name: string;
  trigger: string;
  emails: number;
  goal: string;
  status: string;
  splitTest: boolean;
  
  // Performance
  openRate?: number;
  clickRate?: number;
  unsubRate?: number;
  
  activatedAt: Date;
}

// ────────────────────────────────────────────────────────────
// DRAWER 2: Client — Aggregated client data (cross-operator)
// ────────────────────────────────────────────────────────────

export interface ClientAggregate {
  id: string;                    // UUID, PK

  // Aggregation filters
  niche?: Niche;
  region?: Region;
  tier?: Tier;
  
  // Metrics
  totalOperators: number;
  activeOperators: number;
  totalRevenue: number;
  avgRevenuePerOperator: number;
  avgROI: number;
  
  // Pipeline stats
  avgPipelineCompletionTimeMs: number;
  pipelineSuccessRate: number;
  
  // Trends
  monthOverMonthGrowth: number;
  avgTimeToFirstRevenue: number;   // days
  
  updatedAt: Date;
}

export interface NicheBenchmark {
  id: string;                    // UUID, PK
  
  niche: Niche;
  region: Region;
  
  // Benchmarks
  avgRevenue: number;
  top10Revenue: number;
  medianRevenue: number;
  avgAdSpend: number;
  avgROI: number;
  avgCostPerLead: number;
  avgConversionRate: number;
  
  // Competitor averages
  avgCompetitorAdSpend: number;
  avgCompetitorReviewScore: number;
  avgRevenueGap: number;
  
  updatedAt: Date;
}

// ────────────────────────────────────────────────────────────
// DRAWER 3: Agency — Agency-level data, cross-client analytics
// ────────────────────────────────────────────────────────────

export interface AgencySettings {
  id: string;                    // UUID, PK (single row — agency)
  
  // Branding
  agencyName: string;
  domain: string;
  supportEmail: string;
  
  // Defaults
  defaultRegion: Region;
  defaultContractMinimum: string;
  defaultNoticePeriod: string;
  
  // White-label
  whiteLabelEnabled: boolean;
  whiteLabelDomain?: string;
  
  updatedAt: Date;
}

export interface Playbook {
  id: string;                    // UUID, PK
  
  name: string;
  niche: Niche;
  region: Region;
  version: string;
  
  // Content
  stations: Array<{
    stationId: string;
    config: Record<string, unknown>;
    prompts: string[];
  }>;
  
  active: boolean;
  publishedAt: Date;
  createdBy: string;
}

export interface AgencyReport {
  id: string;                    // UUID, PK
  
  type: string;                  // 'weekly', 'monthly', 'quarterly'
  period: string;                // '2026-W27'
  
  metrics: {
    totalClients: number;
    activeClients: number;
    newClients: number;
    churnedClients: number;
    mrr: number;
    arr: number;
    avgClientRoi: number;
    pipelineRuns: number;
    pipelineSuccessRate: number;
  };
  
  nicheBreakdown: Array<{
    niche: Niche;
    clients: number;
    revenue: number;
    avgRoi: number;
  }>;
  
  generatedAt: Date;
}

// ────────────────────────────────────────────────────────────
// DRAWER 4: Engine — Engine state, templates, AI history
// ────────────────────────────────────────────────────────────

export interface PipelineRun {
  id: string;                    // UUID, PK (runId)
  operatorId: string;            // FK → OperatorAccount
  startedAt: Date;
  completedAt?: Date;

  niche: Niche;
  region: Region;
  status: PipelineStatus;
  dryRun: boolean;
  
  // Station results
  stations: Array<{
    stationId: string;
    status: StationStatus;
    startedAt: Date;
    completedAt?: Date;
    durationMs?: number;
    error?: string;
    retryCount: number;
    output: Record<string, unknown>;
  }>;
  
  // Errors
  errors: Array<{
    station: string;
    error: string;
    timestamp: Date;
  }>;
  
  // Performance
  totalDurationMs?: number;
}

export interface EngineConfig {
  id: string;                    // UUID, PK (single row — engine)
  
  version: string;
  pipelineMode: string;
  maxConcurrentPipelines: number;
  maxConcurrentStations: number;
  stationTimeoutMs: number;
  
  // Feature flags
  features: {
    dryRunEnabled: boolean;
    agentDispatch: boolean;
    liveIntegrations: boolean;
    scheduledJobs: boolean;
  };
  
  updatedAt: Date;
}

export interface PromptTemplate {
  id: string;                    // UUID, PK
  
  name: string;
  stationId: string;
  agentId?: string;
  version: string;
  
  systemPrompt: string;
  userPromptTemplate: string;    // With {{placeholders}}
  
  active: boolean;
  successRate?: number;
  avgResponseTimeMs?: number;
  
  createdAt: Date;
  updatedAt: Date;
}

export interface AILog {
  id: string;                    // UUID, PK
  
  runId: string;
  stationId: string;
  agentId?: string;
  promptTemplateId?: string;
  
  prompt: string;
  response: string;
  tokensUsed: number;
  latencyMs: number;
  
  success: boolean;
  error?: string;
  
  loggedAt: Date;
}

// ────────────────────────────────────────────────────────────
// Database setup type
// ────────────────────────────────────────────────────────────

export interface DatabaseConfig {
  type: 'postgresql' | 'sqlite';
  host?: string;
  port?: number;
  database: string;
  username?: string;
  password?: string;
  ssl?: boolean;
  // SQLite-specific
  filePath?: string;             // Path to SQLite file for local dev
}

/**
 * Schema summary:
 * 
 * Drawer 1 (17 tables): OperatorAccount, CompetitorProfile, AdLibraryEntry, 
 *   FunnelMap, RevenueGap, Campaign, EmailSequence, SMSFlow, LandingPage,
 *   BookingIntegration, Strategy, ReviewAudit, ContentAudit, OfferVariant,
 *   ClientActivity, IntegrationLog, PerformanceSnapshot
 * 
 * Drawer 2 (4 tables): ClientAggregate, NicheBenchmark, CrossClientInsight,
 *   MarketTrend
 * 
 * Drawer 3 (5 tables): AgencySettings, Playbook, AgencyReport, WhiteLabelConfig,
 *   SupportTicket
 * 
 * Drawer 4 (6 tables): PipelineRun, EngineConfig, PromptTemplate, AILog,
 *   TemplateVersion, ScheduleJob
 * 
 * Total: 32+ tables across 4 drawers
 */
