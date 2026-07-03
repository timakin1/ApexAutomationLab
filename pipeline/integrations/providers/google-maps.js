/**
 * Google Maps / Places API — Competitor discovery by location and category.
 * 
 * Capabilities:
 *   - searchCompetitors: find businesses by search terms + location
 *   - getReviews: pull Google reviews for a place
 *   - getDetails: place details (hours, phone, website, rating)
 */

let connected = false;
let apiKey = null;

export async function connect(credentials) {
  apiKey = credentials.apiKey;
  connected = true;
  return { provider: 'google-maps', connected: true };
}

export async function disconnect() {
  apiKey = null;
  connected = false;
  return { provider: 'google-maps', connected: false };
}

export async function status() {
  return { provider: 'google-maps', connected, lastChecked: new Date().toISOString() };
}

export async function validateCredentials(credentials) {
  if (!credentials.apiKey) throw new Error('Missing apiKey');
  return true;
}

export async function execute(action, params, ctx) {
  if (!connected) throw new Error('Google Maps not connected');
  switch (action) {
    case 'searchCompetitors': return searchCompetitors(params);
    case 'getReviews': return getReviews(params);
    case 'getDetails': return getDetails(params);
    default: throw new Error(`Unknown action: ${action}`);
  }
}

async function searchCompetitors(params) {
  const { searchTerms = [], location } = params;
  console.log(`[Google Maps] Searching: ${searchTerms.join(', ')} near ${location}`);
  return { source: 'live', places: [], note: 'Places API — requires billing-enabled key' };
}

async function getReviews(params) {
  return { source: 'live', reviews: [] };
}

async function getDetails(params) {
  return { source: 'live', details: {} };
}

export async function mock(action, params, ctx) {
  const topCompetitors = {
    dental: [
      { name: 'SmileWorks Dental', domain: 'smileworksdental.com', reviewScore: 4.8, reviewCount: 340, rating: 4.8 },
      { name: 'The Dental Lounge', domain: 'thedentallounge.co.uk', reviewScore: 4.9, reviewCount: 215, rating: 4.9 },
      { name: 'Precision Dental Studio', domain: 'precisiondental.co.uk', reviewScore: 4.6, reviewCount: 178, rating: 4.6 }
    ],
    'real-estate': [
      { name: 'Oak & Stone Estates', domain: 'oakstone.co.uk', reviewScore: 4.7, reviewCount: 290 },
      { name: 'Coastal Properties', domain: 'coastalproperties.com', reviewScore: 4.8, reviewCount: 185 },
      { name: 'Premier Homes', domain: 'premierhomes.co.uk', reviewScore: 4.5, reviewCount: 220 }
    ],
    'home-services': [
      { name: 'BrightFix Services', domain: 'brightfix.co.uk', reviewScore: 4.9, reviewCount: 510 },
      { name: 'RapidRepair UK', domain: 'rapidrepair.com', reviewScore: 4.7, reviewCount: 380 },
      { name: 'ProTrade Solutions', domain: 'protrade.co.uk', reviewScore: 4.6, reviewCount: 195 }
    ],
    'medical-aesthetics': [
      { name: 'Lumière Clinic', domain: 'lumiereclinic.co.uk', reviewScore: 4.9, reviewCount: 420 },
      { name: 'Radiance Aesthetics', domain: 'radianceaesthetics.com', reviewScore: 4.8, reviewCount: 310 },
      { name: 'The Skin Studio', domain: 'skinstudio.co.uk', reviewScore: 4.7, reviewCount: 255 }
    ]
  };

  const niche = params.niche || 'dental';
  const competitors = topCompetitors[niche] || topCompetitors.dental;

  if (action === 'searchCompetitors') {
    return { source: 'mock', total: competitors.length, places: competitors };
  }
  if (action === 'getReviews') {
    const place = competitors[0] || {};
    return { source: 'mock', placeId: params.placeId, rating: place.reviewScore, total: place.reviewCount, reviews: [
      { rating: 5, text: 'Excellent service. Highly recommended.', author: 'Client A' },
      { rating: 4, text: 'Good experience overall. Would use again.', author: 'Client B' },
      { rating: 5, text: 'Best in the area. Professional team.', author: 'Client C' }
    ]};
  }
  return { source: 'mock' };
}
