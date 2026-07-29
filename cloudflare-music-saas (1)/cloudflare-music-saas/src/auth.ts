import { betterAuth } from 'better-auth';
import { Kysely } from 'kysely';
import { D1Dialect } from 'kysely-d1';

// IMPORTANT (Workers gotcha): don't make this a module-level singleton.
// Workers reuse isolates across requests but env.DB can differ per
// invocation, so betterAuth must be constructed fresh inside each request
// handler. See src/index.ts for how this is called.
export function createAuth(env) {
  const db = new Kysely({ dialect: new D1Dialect({ database: env.DB }) });

  return betterAuth({
    database: { db, type: 'sqlite' },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.SITE_URL,
    emailAndPassword: {
      enabled: true,
    },
    user: {
      additionalFields: {
        tier: { type: 'string', defaultValue: 'free', input: false },
        creditsRemaining: {
          type: 'number',
          defaultValue: 3,
          fieldName: 'credits_remaining',
          input: false,
        },
        creditsResetAt: {
          type: 'date',
          fieldName: 'credits_reset_at',
          input: false,
        },
        lemonsqueezyCustomerId: {
          type: 'string',
          fieldName: 'lemonsqueezy_customer_id',
          required: false,
          input: false,
        },
        lemonsqueezySubscriptionId: {
          type: 'string',
          fieldName: 'lemonsqueezy_subscription_id',
          required: false,
          input: false,
        },
      },
    },
  });
}
