const { calculateGstTotals, roundCurrency } = require("../utils/gstCalculator");
const {
  getFinancialYear,
  allocateNextInvoiceNumber
} = require("../utils/invoiceNumber");
const { validateInvoicePayload, parseInvoiceId } = require("../utils/validators");
const { queryAll, queryOne } = require("../database/db");

// Serialize write operations per database instance to avoid race conditions
// during concurrent invoice creation and numbering.
const writeQueues = new WeakMap();

function withWriteLock(database, task) {
  const previous = writeQueues.get(database) || Promise.resolve();
  const next = previous.catch(() => {}).then(task);
  writeQueues.set(database, next);
  return next;
}

function safeParseItems(rawItems) {
  if (Array.isArray(rawItems)) {
    return rawItems;
  }

  try {
    const parsed = JSON.parse(rawItems || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Normalize a raw SQLite invoice row into a clean API response object.
 * Preserves existing snake_case columns and adds helpful derived flags.
 */
function formatInvoiceRow(row) {
  if (!row) return null;

  const supplyType =
    row.supply_type === "inter_state" || row.supply_type === "intra_state"
      ? row.supply_type
      : Number(row.igst || 0) > 0
        ? "inter_state"
        : "intra_state";

  return {
    id: row.id,
    invoice_number: row.invoice_number,
    invoiceNumber: row.invoice_number,
    financial_year: row.financial_year,
    client_name: row.client_name,
    clientName: row.client_name,
    client_email: row.client_email || "",
    client_address: row.client_address || "",
    place_of_supply: row.place_of_supply || "",
    seller_name: row.seller_name || "",
    seller_gstin: row.seller_gstin || "",
    seller_address: row.seller_address || "",
    seller_email: row.seller_email || "",
    seller_phone: row.seller_phone || "",
    supply_type: supplyType,
    is_interstate: supplyType === "inter_state",
    items: safeParseItems(row.items),
    subtotal: roundCurrency(row.subtotal),
    gst_rate: Number(row.gst_rate || 0),
    cgst: roundCurrency(row.cgst),
    sgst: roundCurrency(row.sgst),
    igst: roundCurrency(row.igst),
    total: roundCurrency(row.total),
    created_at: row.created_at,
    updated_at: row.updated_at || null
  };
}

function getSummaryStats(database) {
  const aggregate = queryOne(
    database,
    `SELECT
       COUNT(*) AS total_invoices,
       COALESCE(SUM(total), 0) AS total_invoiced_value,
       COALESCE(SUM(cgst + sgst + igst), 0) AS total_gst_collected
     FROM invoices`
  );

  const latestRow = queryOne(
    database,
    "SELECT * FROM invoices ORDER BY id DESC LIMIT 1"
  );

  return {
    totalInvoices: Number(aggregate?.total_invoices || 0),
    totalInvoicedValue: roundCurrency(aggregate?.total_invoiced_value || 0),
    totalGstCollected: roundCurrency(aggregate?.total_gst_collected || 0),
    latestInvoice: formatInvoiceRow(latestRow)
  };
}

function handleDatabaseError(res, error, fallbackMessage) {
  if (error && typeof error.message === "string" && error.message.includes("UNIQUE constraint failed")) {
    return res.status(409).json({
      success: false,
      message: "An invoice with this invoice number already exists. Please retry."
    });
  }

  console.error(fallbackMessage, error);

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
    error: process.env.NODE_ENV === "production" ? undefined : error.message
  });
}

// POST /api/invoices — Create a new invoice with server-side GST & FY numbering
async function createInvoice(req, res) {
  const validation = validateInvoicePayload(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error
    });
  }

  const database = req.app.locals.database;
  const payload = validation.value;

  try {
    const createdRow = await withWriteLock(database, async () => {
      const financialYear = getFinancialYear();
      const calculations = calculateGstTotals({
        items: payload.items,
        gstRate: payload.gstRate,
        isInterstate: payload.isInterstate
      });

      database.run("BEGIN TRANSACTION");

      try {
        const { invoiceNumber } = allocateNextInvoiceNumber(
          database,
          queryAll,
          queryOne,
          financialYear
        );

        database.run(
          `INSERT INTO invoices (
            invoice_number,
            financial_year,
            client_name,
            client_email,
            client_address,
            place_of_supply,
            seller_name,
            seller_gstin,
            seller_address,
            seller_email,
            seller_phone,
            supply_type,
            items,
            subtotal,
            gst_rate,
            cgst,
            sgst,
            igst,
            total
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            invoiceNumber,
            financialYear,
            payload.clientName,
            payload.clientEmail,
            payload.clientAddress,
            payload.placeOfSupply,
            payload.sellerName,
            payload.sellerGstin,
            payload.sellerAddress,
            payload.sellerEmail,
            payload.sellerPhone,
            calculations.supplyType,
            JSON.stringify(calculations.items),
            calculations.subtotal,
            calculations.gstRate,
            calculations.cgst,
            calculations.sgst,
            calculations.igst,
            calculations.total
          ]
        );

        const inserted = queryOne(database, "SELECT last_insert_rowid() AS id");
        database.run("COMMIT");

        database.saveDatabase();

        return queryOne(database, "SELECT * FROM invoices WHERE id = ?", [inserted.id]);
      } catch (innerError) {
        try {
          database.run("ROLLBACK");
        } catch {
          // Ignore rollback failure if transaction was already closed
        }
        throw innerError;
      }
    });

    if (process.env.NODE_ENV !== "test") {
      console.log("Invoice created:", createdRow.invoice_number);
    }

    return res.status(201).json({
      success: true,
      message: `Invoice ${createdRow.invoice_number} created successfully!`,
      invoice: formatInvoiceRow(createdRow)
    });
  } catch (error) {
    return handleDatabaseError(res, error, "Unable to create invoice.");
  }
}

// GET /api/invoices — List latest 20 invoices by default, or all with ?limit=all
async function listInvoices(req, res) {
  try {
    const database = req.app.locals.database;
    const rawLimit = String(req.query.limit ?? "20").trim().toLowerCase();

    let rows;
    let appliedLimit;

    if (rawLimit === "all") {
      rows = queryAll(database, "SELECT * FROM invoices ORDER BY id DESC");
      appliedLimit = "all";
    } else {
      const parsedLimit = Number(rawLimit);
      const isValidLimit =
        /^\d+$/.test(rawLimit) && Number.isSafeInteger(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 1000;

      if (!isValidLimit) {
        return res.status(400).json({
          success: false,
          message: "Invalid limit parameter. Use a number between 1 and 1000, or 'all'."
        });
      }

      appliedLimit = parsedLimit;
      rows = queryAll(
        database,
        "SELECT * FROM invoices ORDER BY id DESC LIMIT ?",
        [appliedLimit]
      );
    }

    const summary = getSummaryStats(database);

    return res.json({
      success: true,
      invoices: rows.map(formatInvoiceRow),
      count: rows.length,
      totalCount: summary.totalInvoices,
      limit: appliedLimit,
      summary
    });
  } catch (error) {
    return handleDatabaseError(res, error, "Unable to retrieve invoices.");
  }
}

// GET /api/invoices/:id — Retrieve a single invoice by ID
async function getInvoiceById(req, res) {
  try {
    const id = parseInvoiceId(req.params.id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID."
      });
    }

    const database = req.app.locals.database;
    const row = queryOne(database, "SELECT * FROM invoices WHERE id = ?", [id]);

    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found."
      });
    }

    return res.json({
      success: true,
      invoice: formatInvoiceRow(row)
    });
  } catch (error) {
    return handleDatabaseError(res, error, "Unable to retrieve invoice.");
  }
}

// PUT /api/invoices/:id — Update an invoice without changing its invoice number
async function updateInvoice(req, res) {
  const id = parseInvoiceId(req.params.id);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid invoice ID."
    });
  }

  const validation = validateInvoicePayload(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error
    });
  }

  const database = req.app.locals.database;
  const payload = validation.value;

  try {
    const result = await withWriteLock(database, async () => {
      const existing = queryOne(database, "SELECT * FROM invoices WHERE id = ?", [id]);

      if (!existing) {
        return null;
      }

      const calculations = calculateGstTotals({
        items: payload.items,
        gstRate: payload.gstRate,
        isInterstate: payload.isInterstate
      });

      const updatedAt = new Date().toISOString();

      // Notice invoice_number and financial_year are intentionally never overwritten
      database.run(
        `UPDATE invoices SET
          client_name = ?,
          client_email = ?,
          client_address = ?,
          place_of_supply = ?,
          seller_name = ?,
          seller_gstin = ?,
          seller_address = ?,
          seller_email = ?,
          seller_phone = ?,
          supply_type = ?,
          items = ?,
          subtotal = ?,
          gst_rate = ?,
          cgst = ?,
          sgst = ?,
          igst = ?,
          total = ?,
          updated_at = ?
         WHERE id = ?`,
        [
          payload.clientName,
          payload.clientEmail,
          payload.clientAddress,
          payload.placeOfSupply,
          payload.sellerName,
          payload.sellerGstin,
          payload.sellerAddress,
          payload.sellerEmail,
          payload.sellerPhone,
          calculations.supplyType,
          JSON.stringify(calculations.items),
          calculations.subtotal,
          calculations.gstRate,
          calculations.cgst,
          calculations.sgst,
          calculations.igst,
          calculations.total,
          updatedAt,
          id
        ]
      );

      database.saveDatabase();

      return queryOne(database, "SELECT * FROM invoices WHERE id = ?", [id]);
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found."
      });
    }

    if (process.env.NODE_ENV !== "test") {
      console.log("Invoice updated:", result.invoice_number);
    }

    return res.json({
      success: true,
      message: `Invoice ${result.invoice_number} updated successfully!`,
      invoice: formatInvoiceRow(result)
    });
  } catch (error) {
    return handleDatabaseError(res, error, "Unable to update invoice.");
  }
}

// DELETE /api/invoices/:id — Delete an invoice without releasing its sequence number
async function deleteInvoice(req, res) {
  const id = parseInvoiceId(req.params.id);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid invoice ID."
    });
  }

  const database = req.app.locals.database;

  try {
    const deleted = await withWriteLock(database, async () => {
      const existing = queryOne(
        database,
        "SELECT id, invoice_number FROM invoices WHERE id = ?",
        [id]
      );

      if (!existing) {
        return null;
      }

      database.run("DELETE FROM invoices WHERE id = ?", [id]);
      database.saveDatabase();

      return existing;
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found."
      });
    }

    if (process.env.NODE_ENV !== "test") {
      console.log("Invoice deleted:", deleted.invoice_number);
    }

    return res.json({
      success: true,
      message: `Invoice ${deleted.invoice_number} deleted successfully!`,
      deletedInvoiceNumber: deleted.invoice_number
    });
  } catch (error) {
    return handleDatabaseError(res, error, "Unable to delete invoice.");
  }
}

module.exports = {
  createInvoice,
  listInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
  formatInvoiceRow
};
