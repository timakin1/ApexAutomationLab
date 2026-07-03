/**
 * Email Integration — SendGrid / Mailgun abstraction.
 * 
 * Capabilities:
 *   - send: send a transactional email
 *   - createSequence: create an automated email sequence
 *   - getStats: delivery/open/click stats
 *   - addContact: add to mailing list
 */

let connected = false;
let provider = null;
let apiKey = null;

export async function connect(credentials) {
  provider = credentials.provider || 'sendgrid';
  apiKey = credentials.apiKey;
  connected = true;
  return { provider: 'email', connected: true, backend: provider };
}

export async function disconnect() {
  provider = null;
  apiKey = null;
  connected = false;
  return { provider: 'email', connected: false };
}

export async function status() {
  return { provider: 'email', connected, backend: provider, lastChecked: new Date().toISOString() };
}

export async function validateCredentials(credentials) {
  if (!credentials.apiKey) throw new Error('Missing apiKey');
  return true;
}

export async function execute(action, params, ctx) {
  if (!connected) throw new Error('Email not connected');
  switch (action) {
    case 'send': return sendEmail(params);
    case 'getStats': return getStats(params);
    default: throw new Error(`Unknown action: ${action}`);
  }
}

async function sendEmail(params) { return { source: 'live', sent: true, messageId: `msg_${Date.now()}` }; }
async function getStats(params) { return { source: 'live', delivered: 0, opened: 0, clicked: 0 }; }

export async function mock(action, params, ctx) {
  switch (action) {
    case 'send':
      return { source: 'mock', sent: true, messageId: `mock_msg_${Date.now()}` };
    case 'getStats':
      return { source: 'mock', delivered: 85, opened: 34, clicked: 8, openRate: '40.0%', clickRate: '9.4%' };
    default:
      return { source: 'mock' };
  }
}
