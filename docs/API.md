---
project: social-blueprint-ai
type: 
status: active
priority: medium
tags: [project/social-blueprint-ai]
---

# Social Blueprint AI API Documentation

## Base URL
`https://social-blueprint-worker.your-subdomain.workers.dev/api/v1`

## Authentication
All protected endpoints require a Bearer token in the `Authorization` header.
`Authorization: Bearer <your_jwt_token>`

## Public Endpoints

### 1. Health Check
`GET /health`
Returns system status.

### 2. Google OAuth URL
`GET /auth/google/url`
Returns the Google OAuth consent URL.

### 3. Google OAuth Callback
`GET /auth/google/callback`
Handles the code exchange and redirects back to the app.

### 4. Login
`POST /auth/login`
**Rate Limited:** 5 attempts per 15 mins.
**Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```

### 5. Register
`POST /auth/register`
**Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```

## Protected Endpoints

### 1. Profiles
`GET /profiles?page=1&limit=20`
Returns a paginated list of social media profiles.

`POST /profiles`
Create a new profile.
**Body:**
```json
{
  "platform": "Instagram",
  "handle": "username",
  "followers": 1500,
  "engagement_rate": 4.5
}
```

### 2. Audits
`GET /audits/:profileId`
Returns the latest audit results for a profile.

`POST /audits`
Save a new audit result.

### 3. AI Analysis
`POST /ai/analyze`
Invoke Gemini AI for custom analysis.

### 4. Payments
`POST /create-checkout-session`
Create a Stripe Checkout session.
