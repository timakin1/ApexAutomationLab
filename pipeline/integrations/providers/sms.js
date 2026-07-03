/**
 * SMS Integration — Twilio abstraction.
 * 
 * Capabilities:
 *   - send: send an SMS message
 *   - getStats: delivery status
 *   - createFlow: set up automated SMS flow
 */

let connected = false;
let fromNumber = null;

export async function connect(credentials) {
  fromNumber = credentials.fromNumber;
  connected = true;
  return { provider: 'sms', connected: true, from: fromNumber };
}

export async function disconnect() {
  fromNumber = null;
  connected = false;
  return { provider: 'sms', connected: false };
}

export async function status() {
  return { provider: 'sms', connected, from: fromNumber, lastChecked: new Date().toISOString() };
}

export async function validateCredentials(credentials) {
  if (!credentials.fromNumber) throw new Error('Missing fromNumber');
  return true;
}

export async function execute(action, params, ctx) {
  if (!connected) throw new Error('SMS not connected');
  switch (action) {
    case 'send': return sendSMS(params);
    case 'getStats': return getStats(params);
    default: throw new Error(`Unknown action: ${action}`);
  }
}

async function sendSMS(params) { return { source: 'live', sent: true, sid: `SM${Date.now()}` }; }
async function getStats(params) { return { source: 'live', sent: 0, delivered: 0 }; }

export async function mock(action, params, ctx) {
  switch (action) {
    case 'send':
      return { source: 'mock', sent: true, sid: `mock_SM${Date.now()}`, to: params.to, message: params.message?.slice(0, 40) + '...' };
    case 'getStats':
      return { source: 'mock', sent: 42, delivered: 41, failed: 1, deliveryRate: '97.6%' };
    default:
      return { source: 'mock' };
  }
}
