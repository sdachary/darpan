import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import Database from 'better-sqlite3';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database('social_blueprint.db');

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    google_id TEXT UNIQUE,
    subscription_plan TEXT DEFAULT 'free',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    platform TEXT,
    handle TEXT,
    profile_url TEXT,
    followers INTEGER,
    following INTEGER,
    total_posts INTEGER,
    engagement_rate REAL,
    last_analysis_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS audits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_id INTEGER,
    user_id INTEGER,
    data JSON,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(profile_id) REFERENCES profiles(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

import Stripe from 'stripe';

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Stripe Checkout
  app.post('/api/create-checkout-session', async (req, res) => {
    if (!stripe) {
      return res.status(500).json({ error: 'Stripe not configured' });
    }
    const { priceId } = req.body;
    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{ price: priceId, quantity: 1 }],
        mode: 'subscription',
        success_url: `${process.env.APP_URL}/?success=true`,
        cancel_url: `${process.env.APP_URL}/pricing?canceled=true`,
      });
      res.json({ url: session.url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Mock Auth Middleware (For demo purposes, in real app use sessions/JWT)
  app.use((req, res, next) => {
    // For now, assume a default user if not provided
    (req as any).user = { id: 1, email: 'demo@example.com' };
    next();
  });

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/profiles', (req, res) => {
    const user = (req as any).user;
    const profiles = db.prepare('SELECT * FROM profiles WHERE user_id = ?').all(user.id);
    res.json(profiles);
  });

  app.post('/api/profiles', (req, res) => {
    const user = (req as any).user;
    const { platform, handle, profile_url, followers, following, total_posts, engagement_rate } = req.body;
    const result = db.prepare(`
      INSERT INTO profiles (user_id, platform, handle, profile_url, followers, following, total_posts, engagement_rate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(user.id, platform, handle, profile_url, followers, following, total_posts, engagement_rate);
    res.json({ id: result.lastInsertRowid });
  });

  app.get('/api/audits/:profileId', (req, res) => {
    const { profileId } = req.params;
    const audit = db.prepare('SELECT * FROM audits WHERE profile_id = ? ORDER BY created_at DESC LIMIT 1').get(profileId);
    res.json(audit);
  });

  app.post('/api/audits', (req, res) => {
    const user = (req as any).user;
    const { profileId, data } = req.body;
    const result = db.prepare(`
      INSERT INTO audits (profile_id, user_id, data)
      VALUES (?, ?, ?)
    `).run(profileId, user.id, JSON.stringify(data));
    
    db.prepare('UPDATE profiles SET last_analysis_id = ? WHERE id = ?').run(result.lastInsertRowid, profileId);
    
    res.json({ id: result.lastInsertRowid });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
