
const express = require("express");

const router = express.Router();

// Financial year calculation (April to March)
function getFinancialYear(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth();

  const startYear = month >= 3 ? year : year - 1;
  const endYear = startYear + 1;

  return `${startYear}-${String(endYear).slice(-2)}`;
}

// Round amount to 2 decimal places
function round(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Create invoice
router.post("/", (req, res) => {
  try {
    const {
      clientName,
      clientEmail,
      clientAddress,
      placeOfSupply,
      items,
      gstRate,
      isInterstate
    } = req.body;

    // Validate required fields
    if (
      !clientName ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !Number.isFinite(gstRate) ||
      gstRate < 0 ||
      gstRate > 100 ||
      typeof isInterstate !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid client, items, GST rate and supply type."
      });
    }

    // Validate invoice items
    for (const item of items) {
      if (
        typeof item.description !== "string" ||
        !item.description.trim() ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity <= 0 ||
        !Number.isFinite(item.unitPrice) ||
        item.unitPrice < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Each item needs a description, positive quantity and valid unit price."
        });
      }
    }

    const { db, saveDatabase } = req.app.locals.database;

    const financialYear = getFinancialYear();

    // Generate sequential invoice number
    const countResult = db.exec(
      "SELECT COUNT(*) AS total FROM invoices WHERE financial_year = ?",
      [financialYear]
    );

    const count = countResult[0].values[0][0];
    const invoiceNumber =
      `QB/${financialYear}/${String(count + 1).padStart(3, "0")}`;

    // Calculate subtotal
    const subtotal = round(
      items.reduce(
        (sum, item) => sum + item.quantity * item.unitPrice,
        0
      )
    );

    // Calculate GST
    const totalGST = round(subtotal * gstRate / 100);

    const cgst = isInterstate ? 0 : round(totalGST / 2);
    const sgst = isInterstate ? 0 : round(totalGST - cgst);
    const igst = isInterstate ? totalGST : 0;

    const total = round(subtotal + totalGST);

    // Store invoice in SQLite
    db.run(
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
        subtotal,
        gstRate,
        cgst,
        sgst,
        igst,
        total
      ]
    );

    saveDatabase();

    res.status(201).json({
      success: true,
      message: "Invoice created successfully!",
      invoice: {
        invoiceNumber,
        financialYear,
        clientName,
        items,
        subtotal,
        gstRate,
        cgst,
        sgst,
        igst,
        total
      }
    });

  } catch (error) {
    console.error("Invoice creation error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create invoice."
    });
  }
});

// Get latest 20 invoices
router.get("/", (req, res) => {
  try {
    const { db } = req.app.locals.database;

    const result = db.exec(
      `SELECT * FROM invoices ORDER BY id DESC LIMIT 20`
    );

    const invoices = result.length
      ? result[0].values.map(row => {
          const keys = result[0].columns;
          const invoice = {};

          keys.forEach((key, index) => {
            invoice[key] = row[index];
          });

          invoice.items = JSON.parse(invoice.items);
          return invoice;
        })
      : [];

    res.json({
      success: true,
      count: invoices.length,
      invoices
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve invoices."
    });
  }
});

// Get a single invoice by ID
router.get("/:id", (req, res) => {
  try {
    const { db } = req.app.locals.database;

    const result = db.exec(
      "SELECT * FROM invoices WHERE id = ?",
      [Number(req.params.id)]
    );

    if (!result.length || !result[0].values.length) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found."
      });
    }

    const keys = result[0].columns;
    const row = result[0].values[0];

    const invoice = {};

    keys.forEach((key, index) => {
      invoice[key] = row[index];
    });

    invoice.items = JSON.parse(invoice.items);

    res.json({
      success: true,
      invoice
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve invoice."
    });
  }
});

module.exports = router;
