import { Hono } from 'hono';
import { createAuth } from './auth.js';
import generateRoute from './routes/generate.js';
import checkoutRoute from './routes/checkout.js';
import musicapiWebhook from './routes/webhooks-musicapi.js';
import lemonsqueezyWebhook from './routes/webhooks-lemonsqueezy.js';

const app = new Hono();

// better-auth owns everything under /api/auth/* (sign-up, sign-in, session, etc.)
// Must be constructed per-request — see the comment in src/auth.ts.
app.on(['POST', 'GET'], '/api/auth/*', (c) => {
  const auth = createAuth(c.env);
  return auth.handler(c.req.raw);
});

app.route('/api/generate', generateRoute);
app.route('/api/checkout', checkoutRoute);
app.route('/api/webhooks/musicapi', musicapiWebhook);
app.route('/api/webhooks/lemonsqueezy', lemonsqueezyWebhook);

// Anything else (index.html, dashboard.html, styles.css, app.js, ...) is
// served directly from /public via the ASSETS binding configured in
// wrangler.jsonc — Hono doesn't need a route for that, it's handled by
// the runtime's asset fallback automatically when no route matches below.
app.notFound((c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
