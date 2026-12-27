const VALID_GST_RATES = Object.freeze([0, 5, 12, 18, 28]);

/**
 * Round a numeric value to 2 decimal places for INR currency precision.
 * Uses Number.EPSILON to reduce binary floating-point rounding drift.
 */
function roundCurrency(value) {
  const numeric = Number(value);

  if (!Number.isFinite(numeric)) {
    return 0;
  }

  const rounded = Math.round((numeric + Math.sign(numeric) * Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Calculate the line item subtotal (quantity * unitPrice) rounded to 2 decimals.
 */
function calculateLineItemAmount(quantity, unitPrice) {
  return roundCurrency(Number(quantity) * Number(unitPrice));
}

/**
 * Calculate Indian GST breakdown strictly on the server.
 *
 * - Intra-state supply: CGST = GST / 2, SGST = GST - CGST, IGST = 0
 *   (ensures CGST + SGST always equals rounded total GST even on odd paise).
 * - Inter-state supply: IGST = full GST, CGST = 0, SGST = 0.
 */
function calculateGstTotals({ items, gstRate, isInterstate }) {
  const rate = Number(gstRate);
  const interstate = Boolean(isInterstate);

  const normalizedItems = items.map((item) => {
    const quantity = Number(item.quantity);
    const unitPrice = roundCurrency(item.unitPrice);
    const amount = calculateLineItemAmount(quantity, unitPrice);

    return {
      description: String(item.description).trim(),
      quantity,
      unitPrice,
      amount
    };
  });

  const subtotal = roundCurrency(
    normalizedItems.reduce((sum, item) => sum + item.amount, 0)
  );

  const totalGst = roundCurrency((subtotal * rate) / 100);

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (interstate) {
    igst = totalGst;
  } else {
    cgst = roundCurrency(totalGst / 2);
    sgst = roundCurrency(totalGst - cgst);
  }

  const total = roundCurrency(subtotal + totalGst);

  return {
    items: normalizedItems,
    subtotal,
    gstRate: rate,
    totalGst,
    cgst,
    sgst,
    igst,
    total,
    supplyType: interstate ? "inter_state" : "intra_state",
    isInterstate: interstate
  };
}

module.exports = {
  VALID_GST_RATES,
  roundCurrency,
  calculateLineItemAmount,
  calculateGstTotals
};
