
const express = require("express");
const cors = require("cors");

const initializeDatabase = require("./database/db");
const invoiceRoutes = require("./routes/invoiceRoutes");

async function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const database = await initializeDatabase();
  app.locals.database = database;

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
