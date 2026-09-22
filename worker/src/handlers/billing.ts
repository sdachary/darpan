import { Hono } from 'hono';
import { z } from 'zod';
import type { AppContext } from '../types';

const checkoutSchema = z.object({
  priceId: z.string(),
});

const billingRoutes = new Hono<{ Bindings: AppContext['env']; Variables: { user: { userId: number; email: string } } }>();

billingRoutes.post('/create-checkout-session', async (c) => {
  if (!c.env.STRIPE_SECRET_KEY) {
    return c.json({ error: { code: 'CONFIG_ERROR', message: 'Stripe not configured' } }, 500);
  }

  const body = await c.req.json();
  const { priceId } = checkoutSchema.parse(body);

  // Allowlist: never mint a checkout for an arbitrary client-supplied price.
  // Provision via STRIPE_PRICE_IDS env (comma-separated); empty denies all.
  const allowed = (c.env.STRIPE_PRICE_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!allowed.includes(priceId)) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Unknown price. Billing is not configured yet.' } }, 403);
  }

  const appUrl = c.env.APP_URL || 'http://localhost:5173';

  const params = new URLSearchParams({
    'payment_method_types[]': 'card',
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': '1',
    mode: 'subscription',
    success_url: `${appUrl}/?success=true`,
    cancel_url: `${appUrl}/pricing?canceled=true`,
  });

  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${c.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const err = await response.json<{ error: { message: string } }>();
    return c.json({ error: { code: 'PAYMENT_ERROR', message: err.error.message } }, 500);
  }

  const session = await response.json<{ url: string }>();
  return c.json({ data: { url: session.url } });
});

export default billingRoutes;