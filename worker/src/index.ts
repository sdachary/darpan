import { Hono } from 'hono';
import { swaggerUI } from '@hono/swagger-ui';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { z } from 'zod';
import { generalRateLimit, authMiddleware, originGuard, proxyBetterAuth } from './middleware';
import { handleWorkerAuth } from './worker-auth-handler.mjs';
import type { Env, Variables } from './types';
import profilesRoutes from './handlers/profiles';
import auditsRoutes from './handlers/audits';
import aiRoutes from './handlers/ai';
import consentRoutes from './handlers/consent';
import accountRoutes from './handlers/account';
import billingRoutes from './handlers/billing';
import scansRoutes from './handlers/scans';
import miscRoutes, { scheduled } from './handlers/misc';

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

// Logger
app.use('*', logger());

// CORS middleware
app.use('*', async (c, next) => {
  const appUrl = c.env.APP_URL;
  if (!appUrl) {
    console.error('APP_URL not configured. Rejecting request for security.');
    return c.json({ error: 'Server not configured properly' }, 500);
  }
  return cors({
    origin: appUrl,
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })(c, next);
});

// CSRF: reject state-changing requests that come from another origin
app.use('*', originGuard);

// Remove X-Powered-By header
app.use('*', async (c, next) => {
  await next();
  c.header('X-Powered-By', '');
});

// General rate limit middleware (100 req/min per IP)
app.use('*', generalRateLimit);

// Mount Better-Auth proxy BEFORE /api/v1 so it's not gated by authMiddleware
app.all('/auth/v2/*', proxyBetterAuth);

const v1 = new Hono<{ Bindings: Env; Variables: Variables }>();
v1.use('*', authMiddleware);

// Error handling
app.onError((err, c) => {
  const isDev = c.env.ENVIRONMENT === 'development';
  console.error(`[${c.req.method}] ${c.req.url} - Error:`, err);
  
  if (err instanceof z.ZodError) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Input validation failed', details: err.issues } }, 400);
  }
  
  // Only show detailed error in dev
  const message = isDev ? err.message : 'Internal server error';
  return c.json({ error: { code: 'INTERNAL_ERROR', message } }, 500);
});

// Swagger UI
app.get('/api/docs', swaggerUI({ url: '/api/v1/openapi.json' }));

// Route handlers
v1.route('/', miscRoutes);
v1.route('/', profilesRoutes);
v1.route('/', auditsRoutes);
v1.route('/', aiRoutes);
v1.route('/', consentRoutes);
v1.route('/', accountRoutes);
v1.route('/', billingRoutes);
v1.route('/', scansRoutes);

// Mount /api/v1 sub-app AFTER all v1 routes so Hono registers them (Hono captures sub-app routes at mount time)
app.route('/api/v1', v1);

// Feature-flagged cutover: AUTH_MODE=worker serves /auth/v2/* from the shared
// D1-backed module; unset keeps the Better-Auth proxy (instant rollback).
const worker = {
  ...app,
  scheduled,
  async fetch(request: Request, env: Env & { AUTH_MODE?: string }, ctx: ExecutionContext) {
    if (env.AUTH_MODE === 'worker' && new URL(request.url).pathname.startsWith('/auth/v2/')) {
      return handleWorkerAuth(request, env);
    }
    return app.fetch(request, env, ctx);
  },
};

export default worker;