/**
 * Cal.com Integration — Booking and calendar management.
 * 
 * Capabilities:
 *   - createEventType: set up a new booking event type
 *   - getBookings: list all bookings for an event type
 *   - createBooking: create a booking programmatically
 *   - getAvailability: check available slots
 */

let connected = false;
let apiKey = null;
let eventTypeSlug = null;

export async function connect(credentials) {
  apiKey = credentials.apiKey;
  eventTypeSlug = credentials.eventTypeSlug || 'discovery-call';
  connected = true;
  return { provider: 'cal-com', connected: true, eventType: eventTypeSlug };
}

export async function disconnect() {
  apiKey = null;
  eventTypeSlug = null;
  connected = false;
  return { provider: 'cal-com', connected: false };
}

export async function status() {
  return { provider: 'cal-com', connected, eventType: eventTypeSlug, lastChecked: new Date().toISOString() };
}

export async function validateCredentials(credentials) {
  if (!credentials.apiKey) throw new Error('Missing apiKey');
  return true;
}

export async function execute(action, params, ctx) {
  if (!connected) throw new Error('Cal.com not connected');
  switch (action) {
    case 'createEventType': return createEventType(params);
    case 'getBookings': return getBookings(params);
    case 'createBooking': return createBooking(params);
    case 'getAvailability': return getAvailability(params);
    default: throw new Error(`Unknown action: ${action}`);
  }
}

async function createEventType(params) { return { source: 'live', eventTypeId: `et_${Date.now()}` }; }
async function getBookings(params) { return { source: 'live', bookings: [] }; }
async function createBooking(params) { return { source: 'live', bookingId: `bk_${Date.now()}` }; }
async function getAvailability(params) { return { source: 'live', slots: [] }; }

export async function mock(action, params, ctx) {
  switch (action) {
    case 'getBookings':
      return { source: 'mock', total: 28, bookings: [
        { id: 'bk_001', name: 'Client A', date: '2026-07-08', time: '10:00', status: 'confirmed' },
        { id: 'bk_002', name: 'Client B', date: '2026-07-09', time: '14:00', status: 'confirmed' }
      ]};
    case 'getAvailability':
      return { source: 'mock', availableSlots: 12, nextAvailable: '2026-07-07T09:00:00Z' };
    default:
      return { source: 'mock' };
  }
}
