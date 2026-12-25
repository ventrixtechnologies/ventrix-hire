// Special launch offer: every plan is Rs 0 until 1 January 2027 (IST).
// The backend decides who actually gets it; this only drives what the pages show.
export const LAUNCH_OFFER_ENDS_AT = new Date("2027-01-01T00:00:00+05:30");
export const LAUNCH_OFFER_END_LABEL = "1 Jan 2027";

export function isLaunchOfferActive(now = Date.now()) {
  return now < LAUNCH_OFFER_ENDS_AT.getTime();
}

// True when the backend says this plan is free right now.
export function planHasLaunchOffer(plan) {
  return Boolean(plan) && Number(plan.offer_price) === 0 && plan.offer_price !== null && plan.offer_price !== undefined;
}
