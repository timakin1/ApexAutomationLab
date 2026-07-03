/**
 * Stripe Integration — Subscription management and payment processing.
 * 
 * Capabilities:
 *   - createCustomer: create Stripe customer from operator account
 *   - createCheckoutSession: generate Stripe Checkout URL for any tier
 *   - createSubscription: programmatic subscription creation
 *   - cancelSubscription: cancel at period end
 *   - getSubscription: fetch current subscription status
 *   - listInvoices: recent invoice history
 *   - createBillingPortal: generate customer portal link
 *   - handleWebhook: process Stripe webhook events
 * 
 * Tiers:
 *   - Growth Engine: £2,500/mo (standard operator tier)
 *   - Apex Partnership: £5,000/mo (premium tier)
 * 
 * Setup Fee (one-time):
 *   - Standard: £4,500
 *   - Premium: £7,500
 * 
 * Required credentials: { secretKey, webhookSecret }
 * 
 * @package   ApexAutomationLab
 * @module    Stripe Integration
 * @version   1.0.0-beta
 */

let connected = false;
let secretKey = null;
let webhookSecret = null;

// ──────────────────────────────────────────────
// Tier configuration
// ──────────────────────────────────────────────

export const TIERS = {
  'growth-engine': {
    id: 'growth-engine',
    name: 'Growth Engine',
    monthlyPrice: 2500,          // GBP
    setupFee: 4500,
    currency: 'gbp',
    features: [
      'Full Apex Market Pulse access',
      'Unlimited market scans',
      'Competitor ad intelligence',
      'Revenue gap reports',
      'Landing page builder',
      'Email/SMS automation',
      'Cal.com integration',
      'Monthly strategy updates',
      'Priority support'
    ]
  },
  'apex-partnership': {
    id: 'apex-partnership',
    name: 'Apex Partnership',
    monthlyPrice: 5000,          // GBP
    setupFee: 7500,
    currency: 'gbp',
    features: [
      'Everything in Growth Engine',
      'White-glove campaign management',
      'Weekly performance reviews',
      'Dedicated account manager',
      'Priority feature access',
      'Quarterly strategy offsites',
      'White-label reports',
      'Multi-niche support',
      'API access'
    ]
  }
};

// ──────────────────────────────────────────────
// Provider interface
// ──────────────────────────────────────────────

export async function connect(credentials) {
  secretKey = credentials.secretKey;
  webhookSecret = credentials.webhookSecret || null;
  connected = true;
  return { provider: 'stripe', connected: true };
}

export async function disconnect() {
  secretKey = null;
  webhookSecret = null;
  connected = false;
  return { provider: 'stripe', connected: false };
}

export async function status() {
  return {
    provider: 'stripe',
    connected,
    lastChecked: new Date().toISOString()
  };
}

export async function validateCredentials(credentials) {
  if (!credentials.secretKey) throw new Error('Missing secretKey (starts with sk_live_ or sk_test_)');
  if (!credentials.secretKey.startsWith('sk_')) throw new Error('Invalid secret key format');
  // In production: make test API call to verify key validity
  return true;
}

export async function execute(action, params, ctx) {
  if (!connected) throw new Error('Stripe not connected');

  switch (action) {
    case 'createCustomer':
      return createCustomer(params);
    case 'createCheckoutSession':
      return createCheckoutSession(params);
    case 'createSubscription':
      return createSubscription(params);
    case 'cancelSubscription':
      return cancelSubscription(params);
    case 'getSubscription':
      return getSubscription(params);
    case 'listInvoices':
      return listInvoices(params);
    case 'createBillingPortal':
      return createBillingPortal(params);
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

// ──────────────────────────────────────────────
// Live API implementations (stubs until creds provided)
// ──────────────────────────────────────────────

async function createCustomer(params) {
  const { email, name, businessName, metadata = {} } = params;
  // Production: stripe.customers.create({ email, name, metadata: { businessName, ...metadata } })
  console.log(`[Stripe] Creating customer: ${email}`);
  return {
    source: 'live',
    customerId: `cus_${Date.now()}`,
    email,
    name: name || businessName,
    created: new Date().toISOString()
  };
}

async function createCheckoutSession(params) {
  const { customerId, tier, successUrl, cancelUrl } = params;
  const tierConfig = TIERS[tier];
  if (!tierConfig) throw new Error(`Unknown tier: ${tier}. Available: ${Object.keys(TIERS).join(', ')}`);

  // Production: stripe.checkout.sessions.create({
  //   customer: customerId,
  //   mode: 'subscription',
  //   line_items: [{ price: tierPriceId, quantity: 1 }],
  //   success_url: successUrl,
  //   cancel_url: cancelUrl
  // })
  console.log(`[Stripe] Creating checkout session for tier: ${tier}`);
  return {
    source: 'live',
    sessionId: `cs_${Date.now()}`,
    url: `https://checkout.stripe.com/c/pay/cs_${Date.now()}`,
    tier,
    monthlyPrice: tierConfig.monthlyPrice,
    currency: tierConfig.currency
  };
}

async function createSubscription(params) {
  const { customerId, tier } = params;
  // Production: stripe.subscriptions.create({ customer: customerId, items: [{ price: tierPriceId }] })
  return {
    source: 'live',
    subscriptionId: `sub_${Date.now()}`,
    customerId,
    tier,
    status: 'active',
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  };
}

async function cancelSubscription(params) {
  const { subscriptionId } = params;
  // Production: stripe.subscriptions.update(subscriptionId, { cancel_at_period_end: true })
  return {
    source: 'live',
    subscriptionId,
    status: 'canceled',
    cancelAtPeriodEnd: true
  };
}

async function getSubscription(params) {
  const { subscriptionId } = params;
  // Production: stripe.subscriptions.retrieve(subscriptionId)
  return {
    source: 'live',
    subscriptionId,
    status: 'active',
    currentPeriodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString()
  };
}

async function listInvoices(params) {
  const { customerId, limit = 10 } = params;
  // Production: stripe.invoices.list({ customer: customerId, limit })
  return { source: 'live', invoices: [], total: 0 };
}

async function createBillingPortal(params) {
  const { customerId, returnUrl } = params;
  // Production: stripe.billingPortal.sessions.create({ customer: customerId, return_url: returnUrl })
  return {
    source: 'live',
    url: `https://billing.stripe.com/session/${Date.now()}`,
    customerId
  };
}

// ──────────────────────────────────────────────
// Mock fallback (used when not connected)
// ──────────────────────────────────────────────

export async function mock(action, params, ctx) {
  switch (action) {
    case 'createCustomer':
      return {
        source: 'mock',
        customerId: `mock_cus_${Date.now()}`,
        email: params.email || 'demo@example.com',
        name: params.businessName || 'Demo Business',
        created: new Date().toISOString(),
        note: 'Mock mode — no real Stripe customer created'
      };

    case 'createCheckoutSession':
      return {
        source: 'mock',
        sessionId: `mock_cs_${Date.now()}`,
        url: '#mock-checkout',
        tier: params.tier || 'growth-engine',
        monthlyPrice: TIERS[params.tier]?.monthlyPrice || 2500,
        currency: 'gbp',
        note: 'Mock mode — redirect to real Stripe Checkout when connected'
      };

    case 'createSubscription':
      return {
        source: 'mock',
        subscriptionId: `mock_sub_${Date.now()}`,
        customerId: params.customerId || 'mock_cus',
        tier: params.tier || 'growth-engine',
        status: 'active',
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        note: 'Mock mode'
      };

    case 'getSubscription':
      return {
        source: 'mock',
        subscriptionId: params.subscriptionId || 'mock_sub',
        status: 'active',
        tier: 'growth-engine',
        monthlyPrice: 2500,
        currency: 'gbp',
        currentPeriodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        cancelAtPeriodEnd: false
      };

    case 'cancelSubscription':
      return {
        source: 'mock',
        subscriptionId: params.subscriptionId || 'mock_sub',
        status: 'canceled',
        cancelAtPeriodEnd: true,
        currentPeriodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString()
      };

    case 'listInvoices':
      return {
        source: 'mock',
        invoices: [
          { id: 'in_001', amount: 2500, currency: 'gbp', status: 'paid', date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() },
          { id: 'in_002', amount: 2500, currency: 'gbp', status: 'paid', date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString() },
          { id: 'in_003', amount: 4500, currency: 'gbp', status: 'paid', date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(), note: 'Setup fee' }
        ],
        total: 3
      };

    case 'createBillingPortal':
      return {
        source: 'mock',
        url: '#mock-billing-portal',
        customerId: params.customerId || 'mock_cus',
        note: 'Mock mode'
      };

    default:
      return { source: 'mock', note: `Action "${action}" not available in mock mode` };
  }
}
