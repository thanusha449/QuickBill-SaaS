
const express = require("express");
const router = express.Router();

function getRows(database, query) {
  const result = database.exec(query);

  if (!result.length) return [];

  const columns = result[0].columns;

  return result[0].values.map(row => {
    const obj = {};

    columns.forEach((column, index) => {
      obj[column] = row[index];
    });

    return obj;
  });
}

function getFinancialYear() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();

  const startYear = month >= 3 ? year : year - 1;
  const endYear = startYear + 1;

  return `${startYear}-${String(endYear).slice(-2)}`;
}

function validateInvoice(body) {
  const {
    clientName,
    items,
    gstRate
  } = body;

  if (!clientName || !clientName.trim()) {
    return "Customer name is required.";
  }

  if (!Array.isArray(items) || items.length === 0) {
    return "Please add at least one invoice item.";
  }

  const rate = Number(gstRate);

  if (![0, 5, 12, 18, 28].includes(rate)) {
    return "Invalid GST rate.";
  }

  for (const item of items) {
    if (
      !item.description ||
      !item.description.trim() ||
      !Number.isInteger(Number(item.quantity)) ||
      Number(item.quantity) <= 0 ||
      !Number.isFinite(Number(item.unitPrice)) ||
      Number(item.unitPrice) <= 0
    ) {
      return "Please enter a valid description, quantity and unit price.";
    }
  }

  return null;
}

function calculateInvoice(body) {
  const {
    items,
    gstRate,
    isInterstate
  } = body;

  const rate = Number(gstRate);

  const subtotal = items.reduce((sum, item) => {
    return sum + Number(item.quantity) * Number(item.unitPrice);
  }, 0);

  const totalGST = subtotal * rate / 100;

  const cgst = isInterstate ? 0 : totalGST / 2;
  const sgst = isInterstate ? 0 : totalGST / 2;
  const igst = isInterstate ? totalGST : 0;

  const total = subtotal + totalGST;

  return {
    subtotal,
    rate,
    cgst,
    sgst,
    igst,
    total
  };
}

// CREATE INVOICE
router.post("/", async (req, res) => {
  try {
    const database = req.app.locals.database;

    const validationError = validateInvoice(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const {
      clientName,
      clientEmail,
      clientAddress,
      placeOfSupply,
      items
    } = req.body;

    const financialYear = getFinancialYear();

    const existing = getRows(
      database,
      `SELECT invoice_number
       FROM invoices
       WHERE financial_year = '${financialYear}'`
    );

    const highestNumber = existing.reduce((max, invoice) => {
      const match = invoice.invoice_number.match(/\/(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);

    const nextNumber = highestNumber + 1;

    const invoiceNumber =
      `QB/${financialYear}/${String(nextNumber).padStart(3, "0")}`;

    const calculations = calculateInvoice(req.body);

    database.run(
      `INSERT INTO invoices (
        invoice_number,
        financial_year,
        client_name,
        client_email,
        client_address,
        place_of_supply,
        items,
        subtotal,
        gst_rate,
        cgst,
        sgst,
        igst,
        total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        invoiceNumber,
        financialYear,
        clientName.trim(),
        clientEmail || "",
        clientAddress || "",
        placeOfSupply || "",
        JSON.stringify(items),
        calculations.subtotal,
        calculations.rate,
        calculations.cgst,
        calculations.sgst,
        calculations.igst,
        calculations.total
      ]
    );

    const inserted = getRows(
      database,
      "SELECT last_insert_rowid() AS id"
    );

    database.saveDatabase();

    console.log("Invoice created:", invoiceNumber);

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully!",
      invoice: {
        id: inserted[0].id,
        invoiceNumber,
        clientName,
        ...calculations
      }
    });

  } catch (error) {
    console.error("CREATE invoice error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create invoice.",
      error: error.message
    });
  }
});

// GET ALL INVOICES
router.get("/", async (req, res) => {
  try {
    const database = req.app.locals.database;

    const invoices = getRows(
      database,
      "SELECT * FROM invoices ORDER BY id DESC LIMIT 20"
    );

    res.json({
      success: true,
      invoices
    });

  } catch (error) {
    console.error("GET invoices error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve invoices.",
      error: error.message
    });
  }
});

// GET INVOICE BY ID
router.get("/:id", async (req, res) => {
  try {
    const database = req.app.locals.database;
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID."
      });
    }

    const invoices = getRows(
      database,
      `SELECT * FROM invoices WHERE id = ${id}`
    );

    if (!invoices.length) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found."
      });
    }

    const invoice = invoices[0];
    invoice.items = JSON.parse(invoice.items);

    res.json({
      success: true,
      invoice
    });

  } catch (error) {
    console.error("GET invoice by ID error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve invoice.",
      error: error.message
    });
  }
});

// UPDATE INVOICE
router.put("/:id", async (req, res) => {
  try {
    const database = req.app.locals.database;
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID."
      });
    }

    const existing = getRows(
      database,
      `SELECT * FROM invoices WHERE id = ${id}`
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found."
      });
    }

    const validationError = validateInvoice(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const {
      clientName,
      clientEmail,
      clientAddress,
      placeOfSupply,
      items
    } = req.body;

    const calculations = calculateInvoice(req.body);

    database.run(
      `UPDATE invoices SET
        client_name = ?,
        client_email = ?,
        client_address = ?,
        place_of_supply = ?,
        items = ?,
        subtotal = ?,
        gst_rate = ?,
        cgst = ?,
        sgst = ?,
        igst = ?,
        total = ?
       WHERE id = ?`,
      [
        clientName.trim(),
        clientEmail || "",
        clientAddress || "",
        placeOfSupply || "",
        JSON.stringify(items),
        calculations.subtotal,
        calculations.rate,
        calculations.cgst,
        calculations.sgst,
        calculations.igst,
        calculations.total,
        id
      ]
    );

    database.saveDatabase();

    console.log("Invoice updated:", existing[0].invoice_number);

    return res.json({
      success: true,
      message: "Invoice updated successfully!",
      invoice: {
        id,
        invoiceNumber: existing[0].invoice_number,
        clientName,
        ...calculations
      }
    });

  } catch (error) {
    console.error("UPDATE invoice error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update invoice.",
      error: error.message
    });
  }
});

// DELETE INVOICE
router.delete("/:id", async (req, res) => {
  try {
    const database = req.app.locals.database;
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID."
      });
    }

    const existing = getRows(
      database,
      `SELECT id, invoice_number FROM invoices WHERE id = ${id}`
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found."
      });
    }

    database.run(
      "DELETE FROM invoices WHERE id = ?",
      [id]
    );

    database.saveDatabase();

    console.log("Invoice deleted:", existing[0].invoice_number);

    return res.json({
      success: true,
      message: "Invoice deleted successfully!"
    });

  } catch (error) {
    console.error("DELETE invoice error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete invoice.",
      error: error.message
    });
  }
});

module.exports = router;
