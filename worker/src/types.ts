import type { Context } from 'hono';

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  GEMINI_API_KEY: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  STRIPE_SECRET_KEY: string;
  APP_URL: string;
  JWT_SECRET: string;
  BETTER_AUTH_URL: string;
  ENVIRONMENT: string;
}

export type Variables = {
  user: { userId: number; email: string };
};

export type AppContext = Context<{ Bindings: Env; Variables: Variables }>;
