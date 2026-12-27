process.env.NODE_ENV = "test";

const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const initSqlJs = require("sql.js");
const {
  roundCurrency,
  calculateGstTotals
} = require("../utils/gstCalculator");
const {
  getFinancialYear,
  formatInvoiceNumber,
  allocateNextInvoiceNumber
} = require("../utils/invoiceNumber");
const { queryAll, queryOne } = require("../database/db");

describe("GST Calculation Unit Tests", () => {
  test("Intra-state GST example: Rs. 2,000 at 18% splits into CGST Rs. 180 + SGST Rs. 180", () => {
    const result = calculateGstTotals({
      items: [{ description: "Web Design Services", quantity: 1, unitPrice: 2000 }],
      gstRate: 18,
      isInterstate: false
    });

    assert.equal(result.subtotal, 2000);
    assert.equal(result.totalGst, 360);
    assert.equal(result.cgst, 180);
    assert.equal(result.sgst, 180);
    assert.equal(result.igst, 0);
    assert.equal(result.total, 2360);
    assert.equal(result.supplyType, "intra_state");
  });

  test("Inter-state GST example: Rs. 1,000 at 18% applies IGST Rs. 180 only", () => {
    const result = calculateGstTotals({
      items: [{ description: "Cloud Hosting", quantity: 2, unitPrice: 500 }],
      gstRate: 18,
      isInterstate: true
    });

    assert.equal(result.subtotal, 1000);
    assert.equal(result.totalGst, 180);
    assert.equal(result.cgst, 0);
    assert.equal(result.sgst, 0);
    assert.equal(result.igst, 180);
    assert.equal(result.total, 1180);
    assert.equal(result.supplyType, "inter_state");
  });

  test("Multiple items and decimal rounding stay accurate (no floating-point drift)", () => {
    const result = calculateGstTotals({
      items: [
        { description: "Consulting Hours", quantity: 3, unitPrice: 33.33 },
        { description: "Support Fee", quantity: 1, unitPrice: 0.11 }
      ],
      gstRate: 18,
      isInterstate: false
    });

    assert.equal(result.subtotal, 100.1);
    assert.equal(result.totalGst, 18.02);
    assert.equal(roundCurrency(result.cgst + result.sgst), result.totalGst);
    assert.equal(result.igst, 0);
    assert.equal(result.total, 118.12);
  });

  test("Odd paisa intra-state GST keeps CGST + SGST equal to total GST", () => {
    const result = calculateGstTotals({
      items: [{ description: "Sample Item", quantity: 1, unitPrice: 1.01 }],
      gstRate: 5,
      isInterstate: false
    });

    assert.equal(result.totalGst, 0.05);
    assert.equal(roundCurrency(result.cgst + result.sgst), 0.05);
    assert.equal(result.total, 1.06);
  });

  test("Zero percent GST works for both intra-state and inter-state supply", () => {
    const intra = calculateGstTotals({
      items: [{ description: "Exempt Book", quantity: 2, unitPrice: 250 }],
      gstRate: 0,
      isInterstate: false
    });
    const inter = calculateGstTotals({
      items: [{ description: "Exempt Book", quantity: 2, unitPrice: 250 }],
      gstRate: 0,
      isInterstate: true
    });

    assert.equal(intra.total, 500);
    assert.equal(intra.supplyType, "intra_state");
    assert.equal(inter.total, 500);
    assert.equal(inter.supplyType, "inter_state");
    assert.equal(inter.igst, 0);
  });
});

describe("Indian Financial Year & Sequential Numbering Tests", () => {
  test("getFinancialYear handles March 31 and April 1 boundaries in IST", () => {
    assert.equal(getFinancialYear(new Date("2026-03-31T23:59:59+05:30")), "2025-26");
    assert.equal(getFinancialYear(new Date("2026-04-01T00:00:00+05:30")), "2026-27");
    assert.equal(getFinancialYear(new Date("2026-12-26T10:00:00+05:30")), "2026-27");
    assert.equal(getFinancialYear(new Date("2027-01-15T12:00:00+05:30")), "2026-27");
    assert.equal(getFinancialYear(new Date("2027-03-31T23:59:59+05:30")), "2026-27");
    assert.equal(getFinancialYear(new Date("2027-04-01T00:00:00+05:30")), "2027-28");
  });

  test("formatInvoiceNumber formats with zero-padded sequence", () => {
    assert.equal(formatInvoiceNumber("2026-27", 1), "QB/2026-27/001");
    assert.equal(formatInvoiceNumber("2026-27", 42), "QB/2026-27/042");
    assert.equal(formatInvoiceNumber("2026-27", 1005), "QB/2026-27/1005");
  });

  test("Sequence resets to 001 when a new financial year starts", async () => {
    const SQL = await initSqlJs();
    const db = new SQL.Database();

    db.run(`
      CREATE TABLE invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT UNIQUE NOT NULL,
        financial_year TEXT NOT NULL
      );
      CREATE TABLE invoice_sequences (
        financial_year TEXT PRIMARY KEY,
        last_number INTEGER NOT NULL DEFAULT 0
      );
    `);

    const fy1a = allocateNextInvoiceNumber(db, queryAll, queryOne, "2025-26");
    const fy1b = allocateNextInvoiceNumber(db, queryAll, queryOne, "2025-26");
    const fy2a = allocateNextInvoiceNumber(db, queryAll, queryOne, "2026-27");
    const fy2b = allocateNextInvoiceNumber(db, queryAll, queryOne, "2026-27");

    assert.equal(fy1a.invoiceNumber, "QB/2025-26/001");
    assert.equal(fy1b.invoiceNumber, "QB/2025-26/002");
    assert.equal(fy2a.invoiceNumber, "QB/2026-27/001");
    assert.equal(fy2b.invoiceNumber, "QB/2026-27/002");

    db.close();
  });
});
