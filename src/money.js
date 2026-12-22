// Single source of truth for money rounding and formatting.

// Round a bill amount UP to the next multiple of 10 (232 -> 240, 240 -> 240).
// The tiny tolerance stops floating-point noise (240.00000000000003)
// from pushing an exact multiple up to the next ten.
export const roundUpToTen = (amount) =>
  Math.ceil(amount / 10 - 1e-9) * 10 || 0;

// Round UP to a whole rupee, for values that are not bill amounts
// (per-unit rate, typed input).
export const toWholeRupees = (amount) =>
  Math.ceil(amount - 1e-9) || 0;

export const formatRs = (amount) => `Rs. ${amount}`;
