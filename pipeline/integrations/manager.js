/**
 * Integration Manager — Central registry for all live API integrations.
 * 
 * Each integration provider implements a standard interface:
 *   - connect(credentials) → status
 *   - disconnect() → status
 *   - status() → { connected, provider, lastChecked }
 *   - execute(action, params, ctx) → result
 *   - validateCredentials(credentials) → boolean
 * 
 * All providers fall back to mock data when not connected, so the pipeline
 * always runs — it just uses pre-loaded seed data instead of live APIs.
 * 
 * @package   ApexAutomationLab
 * @module    Integration Manager
 * @version   1.0.0-beta
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ──────────────────────────────────────────────
// Provider registry
// ──────────────────────────────────────────────

class IntegrationManager {
  constructor() {
    /** @type {Map<string, Object>} */
    this.providers = new Map();
    this.credentialsPath = resolve(__dirname, '..', '..', '.credentials.json');
  }

  /**
   * Register a provider.
   * @param {string} name — provider key (e.g. 'meta-ads', 'google-ads')
   * @param {Object} provider — provider module with standard interface
   */
  register(name, provider) {
    this.providers.set(name, provider);
  }

  /**
   * Get all registered provider names.
   * @returns {string[]}
   */
  list() {
    return [...this.providers.keys()];
  }

  /**
   * Check status of all registered providers.
   * @returns {Object}
   */
  async statusAll() {
    const results = {};
    for (const [name, provider] of this.providers) {
      try {
        results[name] = await provider.status();
      } catch (err) {
        results[name] = { connected: false, error: err.message };
      }
    }
    return results;
  }

  /**
   * Connect a provider with credentials.
   * @param {string} name — provider key
   * @param {Object} credentials — API keys, tokens, etc.
   * @returns {Promise<Object>}
   */
  async connect(name, credentials) {
    const provider = this.providers.get(name);
    if (!provider) throw new Error(`Unknown provider: ${name}. Available: ${this.list().join(', ')}`);

    // Validate
    try {
      await provider.validateCredentials(credentials);
    } catch (err) {
      throw new Error(`Credential validation failed for ${name}: ${err.message}`);
    }

    // Connect
    const result = await provider.connect(credentials);

    // Persist credentials (encrypted at rest in production)
    this._saveCredentials(name, credentials);

    return result;
  }

  /**
   * Disconnect a provider.
   * @param {string} name
   * @returns {Promise<Object>}
   */
  async disconnect(name) {
    const provider = this.providers.get(name);
    if (!provider) throw new Error(`Unknown provider: ${name}`);

    const result = await provider.disconnect();
    this._removeCredentials(name);
    return result;
  }

  /**
   * Execute an action on a provider. Falls back to mock if not connected.
   * @param {string} name — provider key
   * @param {string} action — e.g. 'scanAds', 'createCampaign', 'getReviews'
   * @param {Object} params — action-specific parameters
   * @param {Object} ctx — pipeline context
   * @returns {Promise<Object>}
   */
  async execute(name, action, params, ctx) {
    const provider = this.providers.get(name);
    if (!provider) throw new Error(`Unknown provider: ${name}`);

    const status = await provider.status();
    
    if (!status.connected) {
      // Fall back to mock data
      if (typeof provider.mock === 'function') {
        return await provider.mock(action, params, ctx);
      }
      throw new Error(`Provider ${name} is not connected and has no mock fallback.`);
    }

    return await provider.execute(action, params, ctx);
  }

  /**
   * Auto-connect all providers with stored credentials.
   * Called on pipeline startup.
   */
  async autoConnect() {
    const storedCredentials = this._loadCredentials();
    if (!storedCredentials || Object.keys(storedCredentials).length === 0) {
      return { connected: 0, message: 'No stored credentials found — running in mock mode.' };
    }

    let connected = 0;
    const results = {};

    for (const [name, credentials] of Object.entries(storedCredentials)) {
      if (this.providers.has(name)) {
        try {
          await this.connect(name, credentials);
          results[name] = 'connected';
          connected++;
        } catch (err) {
          results[name] = `failed: ${err.message}`;
        }
      }
    }

    return { connected, results };
  }

  // ────────────────────────────────────────
  // Credential storage (stub — encrypt in production)
  // ────────────────────────────────────────

  _loadCredentials() {
    try {
      if (existsSync(this.credentialsPath)) {
        return JSON.parse(readFileSync(this.credentialsPath, 'utf-8'));
      }
    } catch {
      // Silent — no credentials stored yet
    }
    return {};
  }

  _saveCredentials(provider, credentials) {
    const all = this._loadCredentials();
    all[provider] = credentials;
    const dir = dirname(this.credentialsPath);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(this.credentialsPath, JSON.stringify(all, null, 2));
  }

  _removeCredentials(provider) {
    const all = this._loadCredentials();
    delete all[provider];
    writeFileSync(this.credentialsPath, JSON.stringify(all, null, 2));
  }
}

// ──────────────────────────────────────────────
// Singleton
// ──────────────────────────────────────────────

const manager = new IntegrationManager();

// ──────────────────────────────────────────────
// Auto-register built-in providers
// ──────────────────────────────────────────────

async function autoRegister() {
  const providers = [
    'meta-ads',
    'google-ads',
    'google-maps',
    'cal-com',
    'email',
    'sms',
    'stripe'
  ];

  for (const name of providers) {
    try {
      const mod = await import(`./providers/${name}.js`);
      manager.register(name, mod);
    } catch (err) {
      console.warn(`[Integration Manager] Could not load provider "${name}": ${err.message}`);
    }
  }

  // Auto-connect on load
  const autoResult = await manager.autoConnect();
  if (autoResult.message) console.log(`[Integration Manager] ${autoResult.message}`);
}

// Register on import
autoRegister();

export default manager;
export { IntegrationManager };
