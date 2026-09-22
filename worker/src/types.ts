import type { Context } from 'hono';

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  GEMINI_API_KEY: string;
  STRIPE_SECRET_KEY: string;
  APP_URL: string;
  BETTER_AUTH_URL: string;
  ENVIRONMENT: string;
  // Comma-separated Stripe price IDs allowed for checkout. Empty = deny all
  // (fail closed until real prices are provisioned).
  STRIPE_PRICE_IDS?: string;
}

export type Variables = {
  user: { userId: number; email: string };
};

export type AppContext = Context<{ Bindings: Env; Variables: Variables }>;
