import type { Context } from 'hono';

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  GEMINI_API_KEY: string;
  STRIPE_SECRET_KEY: string;
  APP_URL: string;
  APP_URL_LEGACY?: string; // transition only: remove when pages.dev is decommissioned
  BETTER_AUTH_URL: string;
  ENVIRONMENT: string;
}

export type Variables = {
  user: { userId: number; email: string };
};

export type AppContext = Context<{ Bindings: Env; Variables: Variables }>;
