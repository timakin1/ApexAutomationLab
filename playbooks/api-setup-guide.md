# Apex Market Pulse — API Setup Guide

Quick-start for connecting each integration. Do them in order of importance to your launch.

---

## 1. Meta Ads (Facebook/Instagram) — HIGH PRIORITY

**What it unlocks:** Real-time competitor ad scanning, campaign creation, performance insights.

### Step-by-step

1. Go to https://developers.facebook.com
2. Click **"My Apps"** → **"Create App"**
3. Choose **"Business"** type → name it "Apex Market Pulse"
4. Skip the quickstart — go to **App Settings > Basic**
5. Add your privacy policy URL and app icon (can be placeholder for dev)
6. Go to **Add Product** → select **"Marketing API"**
7. Go to **Tools > Graph API Explorer**
8. Select your app, then click **"Generate Access Token"**
9. Request these permissions: `ads_read`, `ads_management`, `pages_read_engagement`
10. Copy the token — this is a **short-lived** token (1 hour)

**To get a long-lived token (60 days):**
```powershell
# Replace with your values
$APP_ID = "your_app_id"
$APP_SECRET = "your_app_secret"
$SHORT_TOKEN = "your_short_token"

$url = "https://graph.facebook.com/v19.0/oauth/access_token?grant_type=fb_exchange_token&client_id=$APP_ID&client_secret=$APP_SECRET&fb_exchange_token=$SHORT_TOKEN"
Invoke-RestMethod -Uri $url
```

11. Copy the new long-lived token
12. Find your Ad Account ID: go to https://business.facebook.com/settings → **Ad Accounts** → copy the number (format: `act_123456789`)

**Store in pipeline:**
```json
{
  "accessToken": "EAA...",
  "adAccountId": "act_123456789",
  "appId": "123456789",
  "appSecret": "abc123..."
}
```

**Cost:** Free (API access), you pay for actual ad spend when running campaigns.

---

## 2. Google Ads — HIGH PRIORITY

**What it unlocks:** Search ad intelligence, competitor keyword data, campaign management.

### Step-by-step

1. Go to https://ads.google.com and sign in
2. Create a Google Ads account if you don't have one (you'll need to enter billing info but can set a $1 daily cap for testing)
3. Get your **Customer ID**: top-right corner in Google Ads dashboard → 10-digit number (format: `123-456-7890`)
4. Go to https://console.cloud.google.com
5. Create a new project called "Apex Market Pulse"
6. Enable the **Google Ads API**: APIs & Services → Library → search "Google Ads API" → Enable
7. Go to **APIs & Services > Credentials**
8. Click **"Create Credentials"** → **"OAuth client ID"**
9. Configure consent screen first (External, add your email as test user)
10. Create OAuth client ID → choose **"Desktop app"**
11. Copy the **Client ID** and **Client Secret**
12. Go to Google Ads → Tools & Settings → Setup → **API Center**
13. Fill in your developer details and get a **Developer Token** (takes 1-2 business days for approval, but test access is immediate)

**Generate refresh token:**
```powershell
$CLIENT_ID = "your_client_id.apps.googleusercontent.com"
$CLIENT_SECRET = "GOCSPX-..."
$AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth?client_id=$CLIENT_ID&redirect_uri=http://localhost&response_type=code&scope=https://www.googleapis.com/auth/adwords&access_type=offline&prompt=consent"
Write-Output "Open this in browser: $AUTH_URL"
```

14. After authorizing, you'll be redirected to `http://localhost/?code=...` — copy the `code` value
15. Exchange code for refresh token:
```powershell
$CODE = "paste_code_here"
$body = @{code=$CODE; client_id=$CLIENT_ID; client_secret=$CLIENT_SECRET; redirect_uri="http://localhost"; grant_type="authorization_code"}
$tokens = Invoke-RestMethod -Uri "https://oauth2.googleapis.com/token" -Method Post -Body $body
$tokens.refresh_token  # This is what you need
```

**Store in pipeline:**
```json
{
  "clientId": "123456.apps.googleusercontent.com",
  "clientSecret": "GOCSPX-...",
  "developerToken": "abc123...",
  "customerId": "1234567890",
  "refreshToken": "1//..."
}
```

**Cost:** Free API access. You pay for ad spend when running live campaigns.

---

## 3. Google Maps (Places API) — MEDIUM PRIORITY

**What it unlocks:** Competitor discovery by location, review data, business details.

### Step-by-step

1. Go to https://console.cloud.google.com (use same project from Google Ads)
2. Enable **Places API**: Library → search "Places API" → Enable
3. Also enable **Places API (New)** for richer data
4. Go to **Credentials** → **Create Credentials** → **API Key**
5. **Restrict the key**: choose "Places API" and "Places API (New)" under API restrictions
6. Copy the key

**Store in pipeline:**
```json
{
  "apiKey": "AIza..."
}
```

**Cost:** $0-$200/month credit available. Each place search costs ~$0.017. Basic scanning uses < 100 requests/month.

---

## 4. Cal.com — MEDIUM PRIORITY

**What it unlocks:** Programmatic booking management, availability checks, event type creation.

### Step-by-step

1. Go to https://app.cal.com/settings/developer/api-keys
2. If you don't have an account, create one at https://cal.com (free tier)
3. Create your event types first (e.g., "discovery-call", "strategy-session")
4. Click **"New API Key"** → name it "Apex Pipeline"
5. Copy the key
6. Note your event type slug (the part after `/` in your booking URL, e.g., `apexautomationlab/discovery-call`)

**Store in pipeline:**
```json
{
  "apiKey": "cal_live_...",
  "eventTypeSlug": "discovery-call"
}
```

**Cost:** Free tier includes unlimited event types and 1 calendar connection.

---

## 5. SendGrid (Email) — MEDIUM PRIORITY

**What it unlocks:** Automated email sequences, transactional emails, delivery stats.

### Step-by-step

1. Go to https://signup.sendgrid.com
2. Create account (free tier: 100 emails/day)
3. Go to **Settings > API Keys**
4. Click **"Create API Key"** → name it "Apex Pipeline" → **"Full Access"**
5. Copy the key (only shown once)
6. Go to **Settings > Sender Authentication**
7. Verify a sender identity (either single sender or domain authentication)
8. Domain authentication recommended: add the DNS records SendGrid provides to your domain

**Store in pipeline:**
```json
{
  "provider": "sendgrid",
  "apiKey": "SG....",
  "fromEmail": "hello@apexautomationlab.co.uk",
  "fromName": "Apex Automation Lab"
}
```

**Cost:** Free up to 100 emails/day. Paid plans start at $19.95/month for 50K emails.

---

## 6. Twilio (SMS) — LOW PRIORITY

**What it unlocks:** SMS reminders, booking confirmations, instant lead follow-up.

### Step-by-step

1. Go to https://console.twilio.com
2. Create account (free trial gives you $15 credit)
3. Go to **Phone Numbers > Manage > Buy a Number**
4. Search for a UK mobile number (cost: ~£1-2/month)
5. Buy the number
6. Go to **Account > API Keys & Tokens**
7. Copy your **Account SID** and **Auth Token**

**Store in pipeline:**
```json
{
  "accountSid": "AC...",
  "authToken": "...",
  "fromNumber": "+447..."
}
```

**Cost:** ~£0.04 per SMS in the UK. £15 free credit on trial gets you ~375 messages.

---

## 7. Stripe (Billing) — LOW PRIORITY (pre-launch)

**What it unlocks:** Subscription management, checkout, invoicing.

### Step-by-step

1. Go to https://dashboard.stripe.com/register
2. Create account (test mode is free, no verification needed)
3. Go to **Developers > API Keys**
4. Copy **Publishable key** (`pk_test_...`) and **Secret key** (`sk_test_...`)
5. In test mode, use Stripe's test card: `4242 4242 4242 4242`, any future date, any CVC
6. Create your products and prices:
   - Go to **Products > Add Product**
   - Create "Growth Engine" — £2,500/month recurring
   - Create "Apex Partnership" — £5,000/month recurring
   - Create "Infrastructure Build" — £4,500 one-time
7. Go to **Developers > Webhooks** → create webhook for `checkout.session.completed` and `customer.subscription.updated`
8. Note the **Webhook Signing Secret** (`whsec_...`)

**To go live:** Complete Stripe verification (business details, bank account, ID). Switch to `sk_live_...` keys.

**Store in pipeline:**
```json
{
  "secretKey": "sk_test_...",
  "webhookSecret": "whsec_...",
  "publishableKey": "pk_test_..."
}
```

**Cost:** 1.5% + £0.20 per transaction (UK cards). No monthly fee.

---

## Quick Start Order

| Order | Integration | Time to setup | Immediately useful? |
|-------|------------|--------------|-------------------|
| 1 | **Meta Ads** | 30 min | YES — competitor ad scanning |
| 2 | **Google Maps** | 10 min | YES — competitor discovery by location |
| 3 | **Google Ads** | 1-2 hours | YES — search ad intelligence |
| 4 | **Cal.com** | 5 min | YES — booking integration |
| 5 | **SendGrid** | 20 min | Later — when sending live emails |
| 6 | **Twilio** | 15 min | Later — when sending live SMS |
| 7 | **Stripe** | 45 min | Pre-launch — when charging clients |

---

## How to Feed Keys Into the Pipeline

Create a credentials file (gitignored):

**`C:\Users\Winner\Downloads\ApexAutomationLab\.credentials.json`**
```json
{
  "meta-ads": {
    "accessToken": "EAA...",
    "adAccountId": "act_123456789",
    "appId": "123",
    "appSecret": "abc"
  },
  "google-ads": {
    "clientId": "...",
    "clientSecret": "...",
    "developerToken": "...",
    "customerId": "1234567890",
    "refreshToken": "1//..."
  },
  "google-maps": {
    "apiKey": "AIza..."
  },
  "cal-com": {
    "apiKey": "cal_live_...",
    "eventTypeSlug": "discovery-call"
  },
  "email": {
    "provider": "sendgrid",
    "apiKey": "SG....",
    "fromEmail": "hello@apexautomationlab.co.uk",
    "fromName": "Apex Automation Lab"
  },
  "sms": {
    "accountSid": "AC...",
    "authToken": "...",
    "fromNumber": "+447..."
  },
  "stripe": {
    "secretKey": "sk_test_...",
    "webhookSecret": "whsec_...",
    "publishableKey": "pk_test_..."
  }
}
```

The integration manager auto-loads this file on startup:
```powershell
node pipeline/integrations/manager.js
```

✅ `.gitignore` already excludes `.credentials.json` — it will never be committed.
