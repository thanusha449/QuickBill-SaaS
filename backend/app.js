const express = require("express");
const cors = require("cors");
const initializeDatabase = require("./database/db");
const invoiceRoutes = require("./routes/invoiceRoutes");
const { getFinancialYear } = require("./utils/invoiceNumber");

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "https://quickbill-saas-uenv.onrender.com"
];

function buildCorsOptions(customOrigins) {
  const envOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean)
    : [];

  const allowAll = envOrigins.includes("*");
  const allowedOrigins = new Set([
    ...DEFAULT_ALLOWED_ORIGINS,
    ...envOrigins,
    ...(Array.isArray(customOrigins) ? customOrigins : [])
  ]);

  return {
    origin(origin, callback) {
      // Allow requests with no Origin header (Supertest, curl, server-to-server)
      if (!origin || allowAll || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  };
}

async function createApp(options = {}) {
  const app = express();

  app.use(cors(buildCorsOptions(options.corsOrigins)));
  app.use(express.json({ limit: "1mb" }));

  const database = await initializeDatabase({ dbPath: options.dbPath });

  // Attach SQLite database instance and persistence helper
  app.locals.database = database.db;
  app.locals.database.saveDatabase = database.saveDatabase;
  app.locals.dbPath = database.dbPath;

  app.get("/", (req, res) => {
    res.json({
      message: "Welcome to QuickBill SaaS API",
      status: "Backend is running successfully",
      endpoints: {
        health: "/api/health",
        invoices: "/api/invoices",
        allInvoices: "/api/invoices?limit=all"
      }
    });
  });

  app.get("/api/health", (req, res) => {
    res.json({
      success: true,
      message: "QuickBill backend is working!",
      application: "QuickBill SaaS",
      database: "connected",
      financialYear: getFinancialYear(),
      timestamp: new Date().toISOString()
    });
  });

  app.use("/api/invoices", invoiceRoutes);

  // Return JSON 404 for unknown API routes
  app.use("/api", (req, res) => {
    res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`
    });
  });

  // Global error handler (including malformed JSON bodies and CORS rejections)
  app.use((err, req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({
        success: false,
        message: "Invalid JSON payload in request body."
      });
    }

    if (err && typeof err.message === "string" && err.message.startsWith("CORS policy blocked")) {
      return res.status(403).json({
        success: false,
        message: err.message
      });
    }

    console.error("Unhandled server error:", err);

    return res.status(500).json({
      success: false,
      message: "Internal server error."
    });
  });

  return app;
}

module.exports = createApp;
