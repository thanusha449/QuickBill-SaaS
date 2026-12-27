process.env.NODE_ENV = "test";

const { test, describe, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const request = require("supertest");
const createApp = require("../app");
const { getFinancialYear } = require("../utils/invoiceNumber");

function samplePayload(overrides = {}) {
  return {
    clientName: "Acme India Pvt Ltd",
    clientEmail: "accounts@acme.in",
    clientAddress: "MG Road, Bengaluru, Karnataka",
    placeOfSupply: "Karnataka",
    items: [{ description: "SaaS Subscription", quantity: 1, unitPrice: 2000 }],
    gstRate: 18,
    isInterstate: false,
    ...overrides
  };
}

describe("QuickBill API Integration Tests (Isolated In-Memory SQLite)", () => {
  let app;

  beforeEach(async () => {
    app = await createApp({ dbPath: ":memory:" });
  });

  afterEach(() => {
    if (app?.locals?.database) {
      app.locals.database.close();
    }
  });

  test("1. GET /api/health returns healthy status and current financial year", async () => {
    const res = await request(app).get("/api/health");

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, "connected");
    assert.equal(res.body.financialYear, getFinancialYear());
  });

  test("2. POST /api/invoices creates an intra-state invoice and calculates GST server-side", async () => {
    // Include spoofed client totals to verify server ignores them
    const res = await request(app)
      .post("/api/invoices")
      .send(samplePayload({ subtotal: 1, cgst: 0, sgst: 0, total: 1 }));

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);

    const inv = res.body.invoice;
    const fy = getFinancialYear();

    assert.equal(inv.invoice_number, `QB/${fy}/001`);
    assert.equal(inv.financial_year, fy);
    assert.equal(inv.subtotal, 2000);
    assert.equal(inv.cgst, 180);
    assert.equal(inv.sgst, 180);
    assert.equal(inv.igst, 0);
    assert.equal(inv.total, 2360);
    assert.equal(inv.supply_type, "intra_state");
    assert.ok(Array.isArray(inv.items));
  });

  test("3. POST /api/invoices calculates inter-state IGST correctly", async () => {
    const res = await request(app)
      .post("/api/invoices")
      .send(
        samplePayload({
          placeOfSupply: "Maharashtra",
          items: [{ description: "API Integration", quantity: 1, unitPrice: 1000 }],
          gstRate: 18,
          isInterstate: true
        })
      );

    assert.equal(res.status, 201);
    const inv = res.body.invoice;

    assert.equal(inv.subtotal, 1000);
    assert.equal(inv.cgst, 0);
    assert.equal(inv.sgst, 0);
    assert.equal(inv.igst, 180);
    assert.equal(inv.total, 1180);
    assert.equal(inv.supply_type, "inter_state");
  });

  test("4. GET /api/invoices/:id retrieves saved invoice and validates bad/missing IDs", async () => {
    const created = await request(app).post("/api/invoices").send(samplePayload());
    const id = created.body.invoice.id;

    const fetched = await request(app).get(`/api/invoices/${id}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.invoice.invoice_number, created.body.invoice.invoice_number);
    assert.equal(fetched.body.invoice.client_name, "Acme India Pvt Ltd");

    const invalid = await request(app).get("/api/invoices/abc");
    assert.equal(invalid.status, 400);

    const missing = await request(app).get("/api/invoices/99999");
    assert.equal(missing.status, 404);
  });

  test("5. PUT /api/invoices/:id updates record, recalculates GST, and keeps invoice number unchanged", async () => {
    const created = await request(app).post("/api/invoices").send(samplePayload());
    const originalNumber = created.body.invoice.invoice_number;
    const id = created.body.invoice.id;

    const updated = await request(app)
      .put(`/api/invoices/${id}`)
      .send(
        samplePayload({
          clientName: "Updated Client LLP",
          placeOfSupply: "Delhi",
          items: [{ description: "Exempt Consulting", quantity: 2, unitPrice: 1500 }],
          gstRate: 0,
          isInterstate: true,
          sellerName: "Test Seller Co",
          sellerGstin: "29ABCDE1234F1Z5"
        })
      );

    assert.equal(updated.status, 200);
    assert.equal(updated.body.invoice.invoice_number, originalNumber);
    assert.equal(updated.body.invoice.client_name, "Updated Client LLP");
    assert.equal(updated.body.invoice.subtotal, 3000);
    assert.equal(updated.body.invoice.igst, 0);
    assert.equal(updated.body.invoice.total, 3000);
    assert.equal(updated.body.invoice.supply_type, "inter_state");
    assert.equal(updated.body.invoice.is_interstate, true);
    assert.equal(updated.body.invoice.seller_name, "Test Seller Co");
    assert.equal(updated.body.invoice.seller_gstin, "29ABCDE1234F1Z5");
  });

  test("6. DELETE /api/invoices/:id removes invoice and never reuses deleted invoice number", async () => {
    const first = await request(app).post("/api/invoices").send(samplePayload());
    const second = await request(app).post("/api/invoices").send(samplePayload());

    const fy = getFinancialYear();
    assert.equal(first.body.invoice.invoice_number, `QB/${fy}/001`);
    assert.equal(second.body.invoice.invoice_number, `QB/${fy}/002`);

    const del = await request(app).delete(`/api/invoices/${second.body.invoice.id}`);
    assert.equal(del.status, 200);
    assert.equal(del.body.success, true);

    const checkDeleted = await request(app).get(`/api/invoices/${second.body.invoice.id}`);
    assert.equal(checkDeleted.status, 404);

    // Next created invoice must get 003, NOT reuse deleted 002
    const third = await request(app).post("/api/invoices").send(samplePayload());
    assert.equal(third.status, 201);
    assert.equal(third.body.invoice.invoice_number, `QB/${fy}/003`);
  });

  test("7. Concurrent POST /api/invoices requests generate unique sequential numbers", async () => {
    const requests = Array.from({ length: 6 }, (_, index) =>
      request(app)
        .post("/api/invoices")
        .send(samplePayload({ clientName: `Concurrent Client ${index + 1}` }))
    );

    const responses = await Promise.all(requests);
    const numbers = responses.map((res) => {
      assert.equal(res.status, 201);
      return res.body.invoice.invoice_number;
    });

    const uniqueNumbers = new Set(numbers);
    assert.equal(uniqueNumbers.size, 6);

    const fy = getFinancialYear();
    const expected = [1, 2, 3, 4, 5, 6].map(
      (n) => `QB/${fy}/${String(n).padStart(3, "0")}`
    );
    assert.deepEqual([...numbers].sort(), expected);
  });

  test("8. Invalid invoice inputs are rejected with 400", async () => {
    const invalidCases = [
      { label: "empty customer name", body: samplePayload({ clientName: "   " }) },
      { label: "non-string customer name", body: samplePayload({ clientName: 12345 }) },
      { label: "invalid email", body: samplePayload({ clientEmail: "not-an-email" }) },
      { label: "empty items array", body: samplePayload({ items: [] }) },
      { label: "missing item description", body: samplePayload({ items: [{ description: "", quantity: 1, unitPrice: 100 }] }) },
      { label: "zero quantity", body: samplePayload({ items: [{ description: "A", quantity: 0, unitPrice: 100 }] }) },
      { label: "fractional quantity", body: samplePayload({ items: [{ description: "A", quantity: 1.5, unitPrice: 100 }] }) },
      { label: "negative price", body: samplePayload({ items: [{ description: "A", quantity: 1, unitPrice: -50 }] }) },
      { label: "unsupported GST rate", body: samplePayload({ gstRate: 15 }) },
      { label: "empty string GST rate", body: samplePayload({ gstRate: "" }) },
      { label: "null GST rate", body: samplePayload({ gstRate: null }) },
      { label: "string boolean isInterstate", body: samplePayload({ isInterstate: "false" }) },
      { label: "conflicting supplyType and isInterstate", body: samplePayload({ isInterstate: true, supplyType: "intra_state" }) },
      { label: "invalid seller GSTIN", body: samplePayload({ sellerGstin: "INVALID" }) }
    ];

    for (const testCase of invalidCases) {
      const res = await request(app).post("/api/invoices").send(testCase.body);
      assert.equal(res.status, 400, `Expected 400 for ${testCase.label}`);
      assert.equal(res.body.success, false);
    }
  });

  test("9. GET /api/invoices returns latest 20 by default, accurate all-time summary, and all with ?limit=all", async () => {
    for (let i = 1; i <= 25; i += 1) {
      const res = await request(app)
        .post("/api/invoices")
        .send(
          samplePayload({
            clientName: `Customer ${i}`,
            items: [{ description: "Item", quantity: 1, unitPrice: 100 }],
            gstRate: 18
          })
        );
      assert.equal(res.status, 201);
    }

    // Default latest 20 for Dashboard
    const latestRes = await request(app).get("/api/invoices");
    assert.equal(latestRes.status, 200);
    assert.equal(latestRes.body.invoices.length, 20);
    assert.equal(latestRes.body.totalCount, 25);
    assert.equal(latestRes.body.invoices[0].client_name, "Customer 25");
    assert.equal(latestRes.body.invoices[19].client_name, "Customer 6");
    assert.equal(latestRes.body.summary.totalInvoices, 25);
    assert.equal(latestRes.body.summary.totalInvoicedValue, 25 * 118);
    assert.equal(latestRes.body.summary.totalGstCollected, 25 * 18);

    // Complete invoice history
    const allRes = await request(app).get("/api/invoices?limit=all");
    assert.equal(allRes.status, 200);
    assert.equal(allRes.body.invoices.length, 25);
    assert.equal(allRes.body.invoices[24].client_name, "Customer 1");

    // Invalid limit rejected
    const badLimit = await request(app).get("/api/invoices?limit=0");
    assert.equal(badLimit.status, 400);
  });

  test("10. Unknown API routes and malformed JSON return structured JSON errors", async () => {
    const notFound = await request(app).get("/api/does-not-exist");
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.success, false);

    const badJson = await request(app)
      .post("/api/invoices")
      .set("Content-Type", "application/json")
      .send("{invalid-json");
    assert.equal(badJson.status, 400);
    assert.equal(badJson.body.success, false);
  });
});

describe("SQLite Disk Persistence Verification (Temp File)", () => {
  test("Invoices and non-reused sequence numbers persist across app restarts", async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "quickbill-test-"));
    const tempDbPath = path.join(tempDir, "persistence.sqlite");

    try {
      // Session 1: create two invoices, delete the second
      let app = await createApp({ dbPath: tempDbPath });
      const first = await request(app).post("/api/invoices").send(samplePayload());
      const second = await request(app).post("/api/invoices").send(samplePayload());
      await request(app).delete(`/api/invoices/${second.body.invoice.id}`);
      app.locals.database.close();

      // Session 2: reopen from disk and verify record + sequence persisted
      app = await createApp({ dbPath: tempDbPath });
      const listRes = await request(app).get("/api/invoices?limit=all");
      assert.equal(listRes.body.invoices.length, 1);
      assert.equal(listRes.body.invoices[0].invoice_number, first.body.invoice.invoice_number);

      const third = await request(app).post("/api/invoices").send(samplePayload());
      const fy = getFinancialYear();
      assert.equal(third.body.invoice.invoice_number, `QB/${fy}/003`);
      app.locals.database.close();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
