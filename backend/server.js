
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Welcome route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to QuickBill SaaS API",
    status: "Backend is running successfully"
  });
});

// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "QuickBill backend is working!",
    application: "QuickBill SaaS"
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`QuickBill backend running at http://localhost:${PORT}`);
});
