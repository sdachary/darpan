---
project: social-blueprint-ai
type: 
status: active
priority: medium
tags: [project/social-blueprint-ai]
---

# Social Blueprint AI

AI-powered social media audit and growth strategy tool built with React + Vite (frontend) and Cloudflare Workers + D1 (backend).

---

## MCP Integration

Connected to **MCP Hub** (`localhost:3000`):

```bash
curl -H "X-API-Key: $MCP_API_KEY" localhost:3000/api/health
```

**Task flow:**
- Social audits → social-blueprint-ai API
- Content generation → Claude Code via `/api/ai/execute`
- Fast analysis → Gemini via `/api/ai/execute` (strategy=fast)

---

## 🚀 Features

### Core Features
| Feature | Description |
|---------|-------------|
| **AI Audit** | Comprehensive analysis of social media profiles |
| **Growth Strategy** | AI-generated content plans and brand kits |
| **Profile Management** | Track multiple social media profiles |
| **JWT Auth** | Secure user registration and login with Google OAuth |
| **D1 Database** | Persistent storage for profiles and audits |

### Payment Integration
- **Stripe Checkout**: Subscription-based access
- **Tiered Access**: Free and paid tiers

### API Endpoints

#### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | User registration |
| POST | `/api/v1/auth/login` | User login |
| GET | `/api/v1/auth/google/url` | Google OAuth URL |
| GET | `/api/v1/auth/google/callback` | Google OAuth callback |

#### Profiles
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/profiles` | List profiles (paginated) |
| POST | `/api/v1/profiles` | Create profile |

#### Audits
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/audits/:profileId` | Get latest audit |
| POST | `/api/v1/audits` | Create new audit |

#### AI
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/ai/analyze` | AI-powered analysis using Gemini |

#### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/create-checkout-session` | Create Stripe checkout |

---

## Deployment

### Prerequisites
- Cloudflare account
- D1 database created
- KV namespace for rate limiting

### Environment Variables
| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | ✅ | Google Gemini API key |
| `JWT_SECRET` | ✅ | JWT signing secret |
| `APP_URL` | ✅ | Frontend URL for CORS |
| `GOOGLE_CLIENT_ID` | ✅ | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | Google OAuth client secret |
| `STRIPE_SECRET_KEY` | Optional | Stripe for payments |

### Deploy
```bash
# Frontend (Pages)
npm run build
npm run deploy

# Worker
cd worker
npm run deploy
```

---

## Tech Stack

- Frontend: React + Vite + Tailwind
- Backend: Cloudflare Workers (Hono)
- Database: D1 (SQLite)
- Cache: KV Namespace
- AI: Google Gemini
- Auth: JWT + Google OAuth
- Payments: Stripe
