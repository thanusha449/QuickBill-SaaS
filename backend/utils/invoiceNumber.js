/**
 * Extract calendar year and 1-based month in Indian Standard Time (Asia/Kolkata).
 * Ensures accurate April 1 / March 31 financial-year boundaries even on UTC servers.
 */
function getIndiaDateParts(date = new Date()) {
  const parsed = date instanceof Date ? date : new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid date provided for financial year calculation.");
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  const parts = formatter.formatToParts(parsed);
  const year = Number(parts.find((p) => p.type === "year").value);
  const month = Number(parts.find((p) => p.type === "month").value); // 1..12

  return { year, month };
}

/**
 * Compute Indian financial year string (April 1 to March 31).
 * Examples:
 * - 2026-03-31 IST -> "2025-26"
 * - 2026-04-01 IST -> "2026-27"
 */
function getFinancialYear(date = new Date()) {
  const { year, month } = getIndiaDateParts(date);
  const startYear = month >= 4 ? year : year - 1;
  const endYear = startYear + 1;

  return `${startYear}-${String(endYear).slice(-2)}`;
}

/**
 * Format invoice number with QuickBill prefix and financial year.
 * Example: QB/2026-27/001
 */
function formatInvoiceNumber(financialYear, sequenceNumber) {
  return `QB/${financialYear}/${String(sequenceNumber).padStart(3, "0")}`;
}

/**
 * Extract numeric sequence suffix from an invoice number such as "QB/2026-27/014".
 */
function extractSequenceNumber(invoiceNumber) {
  if (typeof invoiceNumber !== "string") {
    return 0;
  }

  const match = invoiceNumber.match(/\/(\d+)$/);
  return match ? Number(match[1]) : 0;
}

/**
 * Atomically allocate the next sequential invoice number for a financial year.
 * Uses the dedicated invoice_sequences table so deleting invoices never causes
 * previously issued invoice numbers to be reused.
 *
 * Caller should execute this inside a transaction / write lock.
 */
function allocateNextInvoiceNumber(database, queryAll, queryOne, financialYear) {
  const sequenceRow = queryOne(
    database,
    "SELECT last_number FROM invoice_sequences WHERE financial_year = ?",
    [financialYear]
  );

  const existingInvoices = queryAll(
    database,
    "SELECT invoice_number FROM invoices WHERE financial_year = ?",
    [financialYear]
  );

  const maxExistingNumber = existingInvoices.reduce(
    (max, row) => Math.max(max, extractSequenceNumber(row.invoice_number)),
    0
  );

  const storedSequence = sequenceRow ? Number(sequenceRow.last_number) || 0 : 0;
  const nextNumber = Math.max(storedSequence, maxExistingNumber) + 1;

  if (sequenceRow) {
    database.run(
      "UPDATE invoice_sequences SET last_number = ? WHERE financial_year = ?",
      [nextNumber, financialYear]
    );
  } else {
    database.run(
      "INSERT INTO invoice_sequences (financial_year, last_number) VALUES (?, ?)",
      [financialYear, nextNumber]
    );
  }

  return {
    sequenceNumber: nextNumber,
    invoiceNumber: formatInvoiceNumber(financialYear, nextNumber)
  };
}

module.exports = {
  getFinancialYear,
  formatInvoiceNumber,
  extractSequenceNumber,
  allocateNextInvoiceNumber
};
