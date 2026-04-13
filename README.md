# Social Blueprint AI

AI-powered social media audit and growth strategy tool built with React + Vite (frontend) and Cloudflare Workers + D1 (backend).

## Features
- **AI Audit**: Comprehensive analysis of social media profiles.
- **JWT Auth**: Secure user registration and login.
- **D1 Database**: Persistent storage for profiles and audits.
- **Growth Strategy**: AI-generated content plans and brand kits.

## Run Locally (Frontend)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the dev server:
   ```bash
   npm run dev
   ```

## Run Locally (Worker)

1. Install worker dependencies:
   ```bash
   cd worker && npm install
   ```
2. Run wrangler dev:
   ```bash
   npm run dev
   ```

## Deploy to Cloudflare (Pages + Workers + D1)

### Required Environment Variables
Set these in the Cloudflare Dashboard (Pages & Workers):

| Variable            | Description                        |
|---------------------|------------------------------------|
| `GEMINI_API_KEY`    | Google Gemini API key              |
| `JWT_SECRET`        | Secure secret for JWT signing      |
| `APP_URL`           | Frontend URL for CORS              |
| `STRIPE_SECRET_KEY` | Stripe secret key (optional)       |

### Required Resource IDs (wrangler.toml)
Update these in `worker/wrangler.toml`:

| Variable         | Description                      |
|------------------|----------------------------------|
| `database_id`    | D1 database ID from `wrangler d1 list` |
| `namespace_id`  | KV namespace ID from `wrangler kv:namespace list` |

### Deployment Steps
1. Push to `main` branch to trigger Cloudflare Pages build.
2. Deploy the Worker from the `worker/` directory:
   ```bash
   cd worker && npm run deploy
   ```
