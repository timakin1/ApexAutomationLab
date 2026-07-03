export const SHOPIFY_DEFAULT_API_VERSION = "2026-04"

const DEFAULT_REFRESH_SKEW_MS = 5 * 60 * 1000

type CredentialInput = {
  shopDomain: string
  apiVersion: string
  accessToken: string
  clientId: string
  clientSecret: string
}

export type ShopifyCreds = {
  shopDomain: string
  accessToken: string
  apiVersion: string
  tokenLast4: string
}

type CachedToken = ShopifyCreds & {
  expiresAt: number
  scope: string
}

type ResolverInput = { __credentials?: Record<string, string> }

type ShopifyFetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>

type ResolverOptions = {
  fetchImpl?: ShopifyFetch
  now?: () => number
  refreshSkewMs?: number
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "")
const numberValue = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : Number(value))
const tokenLast4 = (value: string) => value.slice(-4) || "set"

function parseJsonRecord(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export function normalizeShopifyCredentialDomain(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/^admin\./, "")
}

function credentialInput(input: ResolverInput): CredentialInput | undefined {
  const credentials = input.__credentials ?? {}
  const shopDomain = normalizeShopifyCredentialDomain(text(credentials.shopDomain))
  if (!shopDomain) return undefined
  return {
    shopDomain,
    apiVersion: text(credentials.apiVersion) || SHOPIFY_DEFAULT_API_VERSION,
    accessToken: text(credentials.accessToken),
    clientId: text(credentials.clientId ?? credentials.clientID),
    clientSecret: text(credentials.clientSecret),
  }
}

export function shopifyCredentialStatus(input: ResolverInput) {
  const credentials = credentialInput(input)
  if (!credentials) return { connected: false, shopDomain: "", apiVersion: SHOPIFY_DEFAULT_API_VERSION, mode: "missing" }
  const mode = credentials.accessToken ? "admin_token" : credentials.clientId && credentials.clientSecret ? "client_credentials" : "missing"
  return {
    connected: mode !== "missing",
    shopDomain: credentials.shopDomain,
    apiVersion: credentials.apiVersion,
    mode,
  }
}

function cacheKey(input: CredentialInput) {
  return `${input.shopDomain}:${input.apiVersion}:${input.clientId}`
}

function publicCreds(input: CachedToken): ShopifyCreds {
  return {
    shopDomain: input.shopDomain,
    accessToken: input.accessToken,
    apiVersion: input.apiVersion,
    tokenLast4: input.tokenLast4,
  }
}

async function mintClientCredentialsToken(input: CredentialInput, options: Required<ResolverOptions>) {
  const response = await options.fetchImpl(`https://${input.shopDomain}/admin/oauth/access_token`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: input.clientId,
      client_secret: input.clientSecret,
    }),
  })
  const body = await response.text()
  const payload = parseJsonRecord(body)
  if (!response.ok) throw new Error(text(payload.error_description) || text(payload.error) || body || `Shopify token endpoint returned ${response.status}.`)
  const accessToken = text(payload.access_token)
  if (!accessToken) throw new Error("Shopify token endpoint did not return an access token.")
  const expiresIn = numberValue(payload.expires_in)
  return {
    shopDomain: input.shopDomain,
    accessToken,
    apiVersion: input.apiVersion,
    tokenLast4: tokenLast4(accessToken),
    expiresAt: options.now() + Math.max(1, Number.isFinite(expiresIn) ? expiresIn : 86_399) * 1000,
    scope: text(payload.scope),
  }
}

export function createShopifyTokenResolver(options: ResolverOptions = {}) {
  const tokenCache = new Map<string, CachedToken>()
  const resolved = {
    fetchImpl: options.fetchImpl ?? fetch,
    now: options.now ?? (() => Date.now()),
    refreshSkewMs: options.refreshSkewMs ?? DEFAULT_REFRESH_SKEW_MS,
  }
  return async (input: ResolverInput): Promise<ShopifyCreds | undefined> => {
    const credentials = credentialInput(input)
    if (!credentials) return undefined
    if (credentials.accessToken) {
      return {
        shopDomain: credentials.shopDomain,
        accessToken: credentials.accessToken,
        apiVersion: credentials.apiVersion,
        tokenLast4: tokenLast4(credentials.accessToken),
      }
    }
    if (!credentials.clientId || !credentials.clientSecret) return undefined
    const cached = tokenCache.get(cacheKey(credentials))
    if (cached && cached.expiresAt - resolved.now() > resolved.refreshSkewMs) return publicCreds(cached)
    const minted = await mintClientCredentialsToken(credentials, resolved)
    tokenCache.set(cacheKey(credentials), minted)
    return publicCreds(minted)
  }
}

export const resolveShopifyCreds = createShopifyTokenResolver()
