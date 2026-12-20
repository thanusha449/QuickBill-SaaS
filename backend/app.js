
const express = require("express");
const cors = require("cors");
const initializeDatabase = require("./database/db");
const invoiceRoutes = require("./routes/invoiceRoutes");

async function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const database = await initializeDatabase();

  // Connect the actual SQLite database
  app.locals.database = database.db;

  // Make the database save function available to invoice routes
  app.locals.database.saveDatabase = database.saveDatabase;

  app.get("/", (req, res) => {
    res.json({
      message: "Welcome to QuickBill SaaS API",
      status: "Backend is running successfully"
    });
  });

  app.get("/api/health", (req, res) => {
    res.json({
      success: true,
      message: "QuickBill backend is working!",
      application: "QuickBill SaaS"
    });
  });

  app.use("/api/invoices", invoiceRoutes);

  return app;
}

module.exports = createApp;
