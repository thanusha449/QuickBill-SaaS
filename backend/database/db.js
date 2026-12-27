const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");
const { extractSequenceNumber } = require("../utils/invoiceNumber");

const DEFAULT_DB_PATH = path.join(__dirname, "quickbill.sqlite");

const OPTIONAL_COLUMNS = [
  { name: "supply_type", definition: "TEXT DEFAULT 'intra_state'" },
  { name: "seller_name", definition: "TEXT DEFAULT ''" },
  { name: "seller_gstin", definition: "TEXT DEFAULT ''" },
  { name: "seller_address", definition: "TEXT DEFAULT ''" },
  { name: "seller_email", definition: "TEXT DEFAULT ''" },
  { name: "seller_phone", definition: "TEXT DEFAULT ''" },
  { name: "updated_at", definition: "TEXT" }
];

/**
 * Execute a parameterized SELECT query and return all rows as plain objects.
 */
function queryAll(db, sql, params = []) {
  const statement = db.prepare(sql);
  const rows = [];

  try {
    if (params.length > 0) {
      statement.bind(params);
    }

    while (statement.step()) {
      rows.push(statement.getAsObject());
    }
  } finally {
    statement.free();
  }

  return rows;
}

/**
 * Execute a parameterized SELECT query and return the first matching row or null.
 */
function queryOne(db, sql, params = []) {
  const rows = queryAll(db, sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Create a timestamped backup of an existing SQLite file before applying
 * schema migrations. Never deletes or modifies existing records.
 */
function backupDatabaseFile(filePath) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const parsed = path.parse(filePath);
  const backupPath = path.join(parsed.dir, `${parsed.name}.backup-${timestamp}${parsed.ext || ".sqlite"}`);

  fs.copyFileSync(filePath, backupPath);
  console.log(`Database backup created: ${backupPath}`);
  return backupPath;
}

/**
 * Ensure the invoices table has optional new columns and invoice_sequences exists.
 * Preserves all existing invoice rows.
 */
function runMigrations(db, dbPath, isExistingFile) {
  let schemaChanged = false;
  let backupCreated = false;

  const backupOnce = () => {
    if (isExistingFile && !backupCreated && fs.existsSync(dbPath)) {
      backupDatabaseFile(dbPath);
      backupCreated = true;
    }
  };

  // Base invoices table (preserved schema)
  db.run(`
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      financial_year TEXT NOT NULL,
      client_name TEXT NOT NULL,
      client_email TEXT,
      client_address TEXT,
      place_of_supply TEXT,
      items TEXT NOT NULL,
      subtotal REAL NOT NULL,
      gst_rate REAL NOT NULL,
      cgst REAL DEFAULT 0,
      sgst REAL DEFAULT 0,
      igst REAL DEFAULT 0,
      total REAL NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Check existing columns and safely add missing optional columns
  const columnRows = queryAll(db, "PRAGMA table_info(invoices)");
  const existingColumns = new Set(columnRows.map((col) => col.name));

  for (const column of OPTIONAL_COLUMNS) {
    if (!existingColumns.has(column.name)) {
      backupOnce();
      db.run(`ALTER TABLE invoices ADD COLUMN ${column.name} ${column.definition}`);
      schemaChanged = true;

      if (column.name === "supply_type") {
        // Backfill supply_type for pre-existing records without altering amounts
        db.run("UPDATE invoices SET supply_type = 'inter_state' WHERE igst > 0");
        db.run("UPDATE invoices SET supply_type = 'intra_state' WHERE igst IS NULL OR igst <= 0");
      }
    }
  }

  // Dedicated sequence tracker so deleted invoice numbers are never reused
  const sequenceTableExists = queryOne(
    db,
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'invoice_sequences'"
  );

  if (!sequenceTableExists) {
    backupOnce();
    db.run(`
      CREATE TABLE IF NOT EXISTS invoice_sequences (
        financial_year TEXT PRIMARY KEY,
        last_number INTEGER NOT NULL DEFAULT 0
      )
    `);
    schemaChanged = true;
  }

  // Seed invoice_sequences from existing invoices (only increases, never decreases)
  const existingInvoices = queryAll(db, "SELECT financial_year, invoice_number FROM invoices");
  const maxByYear = new Map();

  for (const row of existingInvoices) {
    const fy = row.financial_year;
    const seq = extractSequenceNumber(row.invoice_number);
    const current = maxByYear.get(fy) || 0;
    if (seq > current) {
      maxByYear.set(fy, seq);
    }
  }

  for (const [fy, maxSeq] of maxByYear.entries()) {
    const existingSeq = queryOne(
      db,
      "SELECT last_number FROM invoice_sequences WHERE financial_year = ?",
      [fy]
    );

    if (!existingSeq) {
      db.run(
        "INSERT INTO invoice_sequences (financial_year, last_number) VALUES (?, ?)",
        [fy, maxSeq]
      );
      schemaChanged = true;
    } else if (maxSeq > Number(existingSeq.last_number || 0)) {
      db.run(
        "UPDATE invoice_sequences SET last_number = ? WHERE financial_year = ?",
        [maxSeq, fy]
      );
      schemaChanged = true;
    }
  }

  return schemaChanged;
}

/**
 * Initialize SQLite (sql.js) database.
 * Supports DB_PATH env var or options.dbPath (including ":memory:" for tests).
 */
async function initializeDatabase(options = {}) {
  const configuredPath = options.dbPath || process.env.DB_PATH || DEFAULT_DB_PATH;
  const isInMemory = configuredPath === ":memory:";
  const dbPath = isInMemory ? ":memory:" : path.resolve(configuredPath);

  if (!isInMemory) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const SQL = await initSqlJs();
  const isExistingFile = !isInMemory && fs.existsSync(dbPath);

  let db;
  if (isExistingFile) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  const schemaChanged = runMigrations(db, dbPath, isExistingFile);

  // Atomically persist database to disk (tmp file + rename)
  function saveDatabase() {
    if (isInMemory) {
      return;
    }

    const data = db.export();
    const buffer = Buffer.from(data);
    const tempPath = `${dbPath}.tmp`;

    fs.writeFileSync(tempPath, buffer);
    fs.renameSync(tempPath, dbPath);
  }

  if (!isExistingFile || schemaChanged) {
    saveDatabase();
  }

  if (process.env.NODE_ENV !== "test") {
    console.log(`SQLite database initialized (${isInMemory ? "in-memory" : dbPath})`);
  }

  return { db, dbPath, saveDatabase, queryAll, queryOne };
}

module.exports = initializeDatabase;
module.exports.queryAll = queryAll;
module.exports.queryOne = queryOne;
