import { Hono } from 'hono';
import { createAuth } from '../auth.js';
import { createCheckout } from '../lib/lemonsqueezy.js';

const app = new Hono();

app.post('/', async (c) => {
  const auth = createAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: 'Not signed in' }, 401);

  const { tierKey } = await c.req.json();
  const variantId =
    tierKey === 'creator' ? c.env.LEMONSQUEEZY_VARIANT_CREATOR
    : tierKey === 'pro' ? c.env.LEMONSQUEEZY_VARIANT_PRO
    : null;

  if (!variantId) return c.json({ error: 'Unknown or free tier' }, 400);

  try {
    const url = await createCheckout(c.env, {
      variantId,
      userId: session.user.id,
      userEmail: session.user.email,
    });
    return c.json({ url });
  } catch (err) {
    return c.json({ error: String(err.message || err) }, 502);
  }
});

export default app;
