export const VALID_GST_RATES = [0, 5, 12, 18, 28];

/**
 * Round to 2 decimal places for INR display parity with backend calculations.
 */
export function roundCurrency(value) {
  const numeric = Number(value);

  if (!Number.isFinite(numeric)) {
    return 0;
  }

  const rounded = Math.round((numeric + Math.sign(numeric) * Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function calculateLineItemAmount(quantity, unitPrice) {
  return roundCurrency((Number(quantity) || 0) * (Number(unitPrice) || 0));
}

/**
 * Calculate live GST preview on the frontend.
 * Final authoritative calculation is always performed again on the backend.
 */
export function calculateGstTotals({ items, gstRate, isInterstate }) {
  const rate = Number(gstRate) || 0;

  const subtotal = roundCurrency(
    items.reduce(
      (sum, item) => sum + calculateLineItemAmount(item.quantity, item.unitPrice),
      0
    )
  );

  const totalGst = roundCurrency((subtotal * rate) / 100);

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (isInterstate) {
    igst = totalGst;
  } else {
    cgst = roundCurrency(totalGst / 2);
    sgst = roundCurrency(totalGst - cgst);
  }

  const total = roundCurrency(subtotal + totalGst);

  return {
    subtotal,
    totalGst,
    cgst,
    sgst,
    igst,
    total
  };
}
