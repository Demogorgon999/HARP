const BASE_URL = 'https://api.lemonsqueezy.com/v1';

export async function createCheckout(env, { variantId, userId, userEmail }) {
  const res = await fetch(`${BASE_URL}/checkouts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.LEMONSQUEEZY_API_KEY}`,
      Accept: 'application/vnd.api+json',
      'Content-Type': 'application/vnd.api+json',
    },
    body: JSON.stringify({
      data: {
        type: 'checkouts',
        attributes: {
          checkout_data: { email: userEmail, custom: { user_id: userId } },
          product_options: { redirect_url: `${env.SITE_URL}/dashboard.html?upgraded=1` },
        },
        relationships: {
          store: { data: { type: 'stores', id: env.LEMONSQUEEZY_STORE_ID } },
          variant: { data: { type: 'variants', id: String(variantId) } },
        },
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Lemon Squeezy checkout failed (${res.status}): ${body}`);
  }
  const json = await res.json();
  return json.data.attributes.url;
}

/** Verifies the X-Signature header using Web Crypto (available natively in Workers, no Node polyfill needed). */
export async function verifyWebhookSignature(env, rawBody, signatureHex) {
  if (!signatureHex) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env.LEMONSQUEEZY_WEBHOOK_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const digestHex = [...new Uint8Array(sigBuffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

  if (digestHex.length !== signatureHex.length) return false;
  let mismatch = 0;
  for (let i = 0; i < digestHex.length; i++) {
    mismatch |= digestHex.charCodeAt(i) ^ signatureHex.charCodeAt(i);
  }
  return mismatch === 0;
}
