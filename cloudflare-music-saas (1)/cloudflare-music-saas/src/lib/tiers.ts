// Same cost math as before: MusicAPI's Growth plan (~$83/mo, ~580
// generations) puts each generation around $0.14 at cost. Revisit these
// prices once you have real usage data.

export const TIERS = {
  free: { name: 'Free', monthlyCredits: 3, priceUsd: 0 },
  creator: { name: 'Creator', monthlyCredits: 50, priceUsd: 12 },
  pro: { name: 'Pro', monthlyCredits: 200, priceUsd: 39 },
};

export function tierForVariantId(variantId, env) {
  if (String(variantId) === String(env.LEMONSQUEEZY_VARIANT_CREATOR)) return 'creator';
  if (String(variantId) === String(env.LEMONSQUEEZY_VARIANT_PRO)) return 'pro';
  return null;
}
