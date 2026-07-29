import { Hono } from 'hono';
import { verifyWebhookSignature } from '../lib/lemonsqueezy.js';
import { TIERS, tierForVariantId } from '../lib/tiers.js';

const app = new Hono();

app.post('/', async (c) => {
  const rawBody = await c.req.text();
  const signature = c.req.header('x-signature');

  const valid = await verifyWebhookSignature(c.env, rawBody, signature);
  if (!valid) return c.json({ error: 'invalid signature' }, 401);

  const event = JSON.parse(rawBody);
  const eventName = event.meta?.event_name;
  const userId = event.meta?.custom_data?.user_id;
  const attrs = event.data?.attributes;

  if (!userId) return c.json({ ok: true, skipped: 'no user_id in custom_data' });

  const db = c.env.DB;

  if (eventName === 'subscription_created' || eventName === 'subscription_updated') {
    const tierKey = tierForVariantId(attrs.variant_id, c.env) || 'free';
    const isActive = ['active', 'on_trial'].includes(attrs.status);
    const finalTier = isActive ? tierKey : 'free';

    await db
      .prepare(
        `UPDATE user SET tier = ?, credits_remaining = ?, credits_reset_at = datetime('now'),
         lemonsqueezy_customer_id = ?, lemonsqueezy_subscription_id = ? WHERE id = ?`
      )
      .bind(
        finalTier,
        TIERS[finalTier].monthlyCredits,
        String(attrs.customer_id),
        String(event.data.id),
        userId
      )
      .run();
  }

  if (eventName === 'subscription_cancelled' || eventName === 'subscription_expired') {
    await db
      .prepare(`UPDATE user SET tier = 'free', credits_remaining = ? WHERE id = ?`)
      .bind(TIERS.free.monthlyCredits, userId)
      .run();
  }

  return c.json({ ok: true });
});

export default app;
