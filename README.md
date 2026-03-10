<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Social Blueprint AI

AI-powered social media audit and growth strategy tool built with React + Vite (frontend) and Cloudflare Workers + D1 (backend).

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   ```
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your keys:
   ```
   GEMINI_API_KEY=...
   APP_URL=http://localhost:3000
   ```
3. Run the app (Express dev server with Vite middleware):
   ```
   npm run dev
   ```

## Deploy to Cloudflare (Pages + Workers + D1)

See [GUIDE.md](./GUIDE.md) for the full step-by-step deployment guide.

**Quick overview:**

| Layer    | Service             |
|----------|---------------------|
| Frontend | Cloudflare Pages    |
| Backend  | Cloudflare Workers  |
| Database | Cloudflare D1       |

### Required GitHub Secrets

| Secret                  | Description                                           |
|-------------------------|-------------------------------------------------------|
| `CLOUDFLARE_API_TOKEN`  | API token with Pages + Workers + D1 edit permissions  |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID                            |
| `CLOUDFLARE_WORKER_URL` | Deployed Worker URL (set after first Worker deploy)   |

### Required Worker Secrets (via `wrangler secret put`)

| Secret             | Description                        |
|--------------------|------------------------------------|
| `GEMINI_API_KEY`   | Google Gemini API key              |
| `APP_URL`          | Frontend URL for CORS              |
| `STRIPE_SECRET_KEY`| Stripe secret key (optional)       |
