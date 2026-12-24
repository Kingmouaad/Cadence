/** What a customer pays per month. The one source for prices: seed, edits and screens all read it. */
export const PLAN_PRICE_CENTS = { FREE: 0, PRO: 2900, ENTERPRISE: 49900 } as const;
export const ADDON_PRICE_CENTS = 900;

/** What a workspace itself pays for Cadence. Demo only: nothing is ever charged. */
export const WORKSPACE_PLANS = {
  FREE: { seats: 5, eventsPerMonth: 100_000, seatPriceCents: 0 },
  PRO: { seats: 15, eventsPerMonth: 5_000_000, seatPriceCents: 4900 },
  ENTERPRISE: { seats: 100, eventsPerMonth: 50_000_000, seatPriceCents: 9900 },
} as const;
