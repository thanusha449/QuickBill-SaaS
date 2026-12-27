const { VALID_GST_RATES } = require("./gstCalculator");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

function isBlankOrNonNumeric(value) {
  return (
    value === undefined ||
    value === null ||
    typeof value === "boolean" ||
    typeof value === "object" ||
    (typeof value === "string" && value.trim() === "")
  );
}

function parseStrictNumber(value) {
  if (isBlankOrNonNumeric(value)) {
    return NaN;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function validateOptionalString(value, fieldLabel, maxLength = 500) {
  if (value === undefined || value === null || value === "") {
    return { value: "" };
  }

  if (typeof value !== "string") {
    return { error: `${fieldLabel} must be text.` };
  }

  const trimmed = value.trim();

  if (trimmed.length > maxLength) {
    return { error: `${fieldLabel} must be ${maxLength} characters or fewer.` };
  }

  return { value: trimmed };
}

/**
 * Validate and sanitize incoming invoice create/update payloads.
 * Returns { error } on invalid input, or { value } with clean normalized data.
 */
function validateInvoicePayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a valid JSON object." };
  }

  const {
    clientName,
    clientEmail,
    clientAddress,
    placeOfSupply,
    sellerName,
    sellerGstin,
    sellerAddress,
    sellerEmail,
    sellerPhone,
    items,
    gstRate,
    isInterstate,
    supplyType
  } = body;

  // Customer name
  if (typeof clientName !== "string" || !clientName.trim()) {
    return { error: "Customer name is required." };
  }

  if (clientName.trim().length > 200) {
    return { error: "Customer name must be 200 characters or fewer." };
  }

  // Optional customer email
  const emailCheck = validateOptionalString(clientEmail, "Customer email", 200);
  if (emailCheck.error) return { error: emailCheck.error };
  if (emailCheck.value && !EMAIL_PATTERN.test(emailCheck.value)) {
    return { error: "Please enter a valid customer email address." };
  }

  // Optional customer address & place of supply
  const addressCheck = validateOptionalString(clientAddress, "Customer address", 500);
  if (addressCheck.error) return { error: addressCheck.error };

  const placeCheck = validateOptionalString(placeOfSupply, "Place of supply", 100);
  if (placeCheck.error) return { error: placeCheck.error };

  // Optional editable seller / business information
  const sellerNameCheck = validateOptionalString(sellerName, "Business name", 200);
  if (sellerNameCheck.error) return { error: sellerNameCheck.error };

  const sellerGstinRaw = validateOptionalString(sellerGstin, "Seller GSTIN", 20);
  if (sellerGstinRaw.error) return { error: sellerGstinRaw.error };
  const normalizedSellerGstin = sellerGstinRaw.value.toUpperCase();
  if (normalizedSellerGstin && !GSTIN_PATTERN.test(normalizedSellerGstin)) {
    return { error: "Seller GSTIN must be a valid 15-character GSTIN." };
  }

  const sellerAddressCheck = validateOptionalString(sellerAddress, "Seller address", 500);
  if (sellerAddressCheck.error) return { error: sellerAddressCheck.error };

  const sellerEmailCheck = validateOptionalString(sellerEmail, "Seller email", 200);
  if (sellerEmailCheck.error) return { error: sellerEmailCheck.error };
  if (sellerEmailCheck.value && !EMAIL_PATTERN.test(sellerEmailCheck.value)) {
    return { error: "Please enter a valid seller email address." };
  }

  const sellerPhoneCheck = validateOptionalString(sellerPhone, "Seller phone", 30);
  if (sellerPhoneCheck.error) return { error: sellerPhoneCheck.error };

  // GST rate (reject "", null, false, etc.)
  const rate = parseStrictNumber(gstRate);
  if (!VALID_GST_RATES.includes(rate)) {
    return {
      error: `Invalid GST rate. Allowed values are: ${VALID_GST_RATES.join("%, ")}%.`
    };
  }

  // Supply type / inter-state flag (prevent ambiguous combinations)
  let resolvedInterstate = false;
  const hasInterstate = isInterstate !== undefined;
  const hasSupplyType = supplyType !== undefined && supplyType !== null && supplyType !== "";

  if (hasInterstate && typeof isInterstate !== "boolean") {
    return { error: "isInterstate must be a boolean value (true or false)." };
  }

  if (hasSupplyType && supplyType !== "intra_state" && supplyType !== "inter_state") {
    return { error: "supplyType must be either 'intra_state' or 'inter_state'." };
  }

  if (hasInterstate && hasSupplyType) {
    const supplyFlag = supplyType === "inter_state";
    if (supplyFlag !== isInterstate) {
      return { error: "Conflicting supplyType and isInterstate values provided." };
    }
    resolvedInterstate = supplyFlag;
  } else if (hasInterstate) {
    resolvedInterstate = isInterstate;
  } else if (hasSupplyType) {
    resolvedInterstate = supplyType === "inter_state";
  }

  // Line items
  if (!Array.isArray(items) || items.length === 0) {
    return { error: "Please add at least one invoice item." };
  }

  const sanitizedItems = [];

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const rowLabel = `Item #${index + 1}`;

    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { error: `${rowLabel} is invalid.` };
    }

    if (typeof item.description !== "string" || !item.description.trim()) {
      return { error: `${rowLabel}: Description is required.` };
    }

    if (item.description.trim().length > 300) {
      return { error: `${rowLabel}: Description must be 300 characters or fewer.` };
    }

    const quantity = parseStrictNumber(item.quantity);
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      return { error: `${rowLabel}: Quantity must be a positive whole number.` };
    }

    const unitPrice = parseStrictNumber(item.unitPrice);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return { error: `${rowLabel}: Unit price must be greater than 0.` };
    }

    sanitizedItems.push({
      description: item.description.trim(),
      quantity,
      unitPrice
    });
  }

  return {
    value: {
      clientName: clientName.trim(),
      clientEmail: emailCheck.value,
      clientAddress: addressCheck.value,
      placeOfSupply: placeCheck.value,
      sellerName: sellerNameCheck.value,
      sellerGstin: normalizedSellerGstin,
      sellerAddress: sellerAddressCheck.value,
      sellerEmail: sellerEmailCheck.value,
      sellerPhone: sellerPhoneCheck.value,
      items: sanitizedItems,
      gstRate: rate,
      isInterstate: resolvedInterstate,
      supplyType: resolvedInterstate ? "inter_state" : "intra_state"
    }
  };
}

/**
 * Validate positive integer route parameter (:id).
 */
function parseInvoiceId(rawId) {
  if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
    return null;
  }

  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

module.exports = {
  validateInvoicePayload,
  parseInvoiceId
};
