# QuickBill SaaS – GST Invoice Generator

QuickBill SaaS is a full-stack, GST-compliant invoice generation and management web application designed for Indian businesses. It lets business owners enter customer and optional seller details, add multiple line items in INR (`₹`), calculate CGST/SGST or IGST accurately, generate sequential financial-year invoice numbers, store records in SQLite, review live metrics on a dashboard, manage complete invoice history, and print or save professional A4 invoices as PDF using Chrome.

---

## Project Objectives

- Generate GST-compliant invoices with automatic intra-state (**CGST + SGST**) and inter-state (**IGST**) tax calculations.
- Maintain sequential, non-duplicate, non-reused invoice numbers with Indian financial-year prefixes (`QB/YYYY-YY/NNN`).
- Validate and recalculate all totals securely on the backend (never trusting frontend-submitted totals).
- Persist invoices in SQLite (`sql.js`) using safe parameterized SQL queries.
- Provide a clean, responsive dark-themed dashboard showing live totals and the **latest 20 invoices**, plus a complete invoice history with search, edit, and delete.
- Produce a clean A4 print-to-PDF tax invoice layout with Chrome's Print / Save as PDF workflow.

---

## Evaluator Quick Guide (Feature-to-File Map)

| Requirement | Backend Source | Frontend Source | Automated Test |
|---|---|---|---|
| **Invoice creation & editing** | [invoiceController.js](backend/controllers/invoiceController.js) (`createInvoice`, `updateInvoice`) | [CreateInvoice.jsx](frontend/src/pages/CreateInvoice.jsx) | [invoice.test.js](backend/tests/invoice.test.js) |
| **GST calculation (CGST/SGST/IGST & rounding)** | [gstCalculator.js](backend/utils/gstCalculator.js) | [gst.js](frontend/src/utils/gst.js) | [gstAndNumbering.test.js](backend/tests/gstAndNumbering.test.js) |
| **Input validation** | [validators.js](backend/utils/validators.js) | [CreateInvoice.jsx](frontend/src/pages/CreateInvoice.jsx) | [invoice.test.js](backend/tests/invoice.test.js) |
| **Sequential FY invoice numbering** | [invoiceNumber.js](backend/utils/invoiceNumber.js) | [formatters.js](frontend/src/utils/formatters.js) | [gstAndNumbering.test.js](backend/tests/gstAndNumbering.test.js), [invoice.test.js](backend/tests/invoice.test.js) |
| **SQLite database & migrations** | [db.js](backend/database/db.js) | — | [invoice.test.js](backend/tests/invoice.test.js) |
| **REST API routes & error handling** | [invoiceRoutes.js](backend/routes/invoiceRoutes.js), [app.js](backend/app.js) | [api.js](frontend/src/config/api.js) | [invoice.test.js](backend/tests/invoice.test.js) |
| **Dashboard (KPIs + latest 20 invoices)** | [invoiceController.js](backend/controllers/invoiceController.js) (`listInvoices`, `getSummaryStats`) | [Dashboard.jsx](frontend/src/pages/Dashboard.jsx) | [invoice.test.js](backend/tests/invoice.test.js) |
| **Complete invoice history & CRUD** | [invoiceController.js](backend/controllers/invoiceController.js) (`?limit=all`) | [InvoiceHistory.jsx](frontend/src/pages/InvoiceHistory.jsx), [InvoiceTable.jsx](frontend/src/components/InvoiceTable.jsx), [ConfirmDialog.jsx](frontend/src/components/ConfirmDialog.jsx) | [invoice.test.js](backend/tests/invoice.test.js) |
| **A4 Print / Save as PDF invoice** | — | [InvoicePreview.jsx](frontend/src/pages/InvoicePreview.jsx), [App.css](frontend/src/App.css) (`@media print`) | Manual browser verification |

---

## Features

- **Dashboard (Live Data):** Displays Total Invoices, Total Invoiced Value, Latest Invoice, GST Collected (computed across all saved SQLite records), and a table of the **latest 20 invoices** with View, Edit, and Delete actions.
- **Create & Edit Invoice:** Customer details, optional editable Seller / Business details (no hardcoded real business data), Indian states list for Place of Supply, multiple line items with live row totals, GST rate selection (`0%`, `5%`, `12%`, `18%`, `28%`), intra-state/inter-state toggle, inline validation, and live rounded GST summary.
- **Locked Invoice Numbers on Edit:** Editing an existing invoice preserves its original `invoice_number` and `financial_year`.
- **Non-Reused Sequential Numbering:** Deleting an invoice does **not** release its sequence number (tracked in the `invoice_sequences` table).
- **Complete Invoice History:** Loads all saved invoices (`GET /api/invoices?limit=all`), supports search by invoice number, customer name, email, or state, and provides a confirmation dialog before deleting.
- **A4 Print / Save as PDF:** Clean white A4 invoice layout with QuickBill branding, invoice metadata, seller and buyer details, itemized table, GST breakdown, and final payable amount in `₹`. Sidebar, toolbar, alerts, and navigation are hidden when printing.
- **Responsive UI & States:** Preserves the dark emerald theme with desktop, tablet, and mobile layouts plus loading indicators, empty states, error messages, retry buttons, and success alerts.

---

## Technologies Used

### Frontend
- **React 19**
- **Vite 8**
- **React Router DOM 7**
- **CSS3** (responsive layout + `@media print` A4 styles)
- **Lucide React** (icons)

### Backend
- **Node.js**
- **Express.js 4**
- **CORS** & **dotenv**
- **SQLite** via **sql.js**

### Testing
- **Node.js built-in test runner** (`node --test`)
- **Supertest**

---

## Project Folder Structure

```text
QuickBill-SaaS/
├── backend/
│   ├── controllers/
│   │   └── invoiceController.js    # CRUD logic, write lock, summary stats
│   ├── database/
│   │   ├── db.js                   # sql.js init, safe migrations, auto-backup
│   │   └── quickbill.sqlite        # Local SQLite database (gitignored)
│   ├── routes/
│   │   └── invoiceRoutes.js        # /api/invoices route definitions
│   ├── tests/
│   │   ├── gstAndNumbering.test.js # Unit tests: GST math & FY boundaries
│   │   └── invoice.test.js         # API integration & temp-file persistence tests
│   ├── utils/
│   │   ├── gstCalculator.js        # Rounded CGST/SGST/IGST calculations
│   │   ├── invoiceNumber.js        # IST financial year & sequence allocation
│   │   └── validators.js           # Strict request payload validation
│   ├── .env.example                # Backend environment variable template
│   ├── app.js                      # Express app factory, CORS, health, errors
│   ├── server.js                   # HTTP server entry point
│   ├── package.json
│   └── package-lock.json
├── frontend/
│   ├── public/
│   │   └── favicon.svg             # QuickBill ₹ icon
│   ├── src/
│   │   ├── components/
│   │   │   ├── ConfirmDialog.jsx   # Accessible delete confirmation modal
│   │   │   ├── Header.jsx          # Page header, search shortcut, status popover
│   │   │   ├── InvoiceTable.jsx    # Reusable table with View/Edit/Delete
│   │   │   ├── RetryButton.jsx     # Retry action for failed API requests
│   │   │   └── Sidebar.jsx         # Left navigation sidebar
│   │   ├── config/
│   │   │   └── api.js              # VITE_API_BASE_URL & apiRequest helper
│   │   ├── pages/
│   │   │   ├── CreateInvoice.jsx   # Create & Edit invoice form
│   │   │   ├── Dashboard.jsx       # Live KPIs + latest 20 invoices
│   │   │   ├── InvoiceHistory.jsx  # Full invoice history + search
│   │   │   ├── InvoicePreview.jsx  # A4 invoice preview & print trigger
│   │   │   └── NotFound.jsx        # 404 fallback page
│   │   ├── utils/
│   │   │   ├── formatters.js       # INR format, date, FY helper, states list
│   │   │   └── gst.js              # Frontend live GST preview calculation
│   │   ├── App.css                 # Dark theme + responsive + print CSS
│   │   ├── App.jsx                 # Router, layout, backend health banner
│   │   ├── index.css               # Base resets
│   │   └── main.jsx                # React entry point
│   ├── .env.example                # Frontend environment variable template
│   ├── eslint.config.js
│   ├── index.html
│   ├── vite.config.js              # Dev proxy (/api -> http://localhost:5000)
│   ├── package.json
│   └── package-lock.json
├── .gitignore
├── DEMO_SCRIPT.md                  # 15-step presentation & narration script
└── README.md
```

---

## Prerequisites

- **Node.js** (v18+ recommended; v20+ recommended for `node --test`)
- **npm** (included with Node.js)
- **Google Chrome** (recommended for Print / Save as PDF)

---

## Local Setup & Installation

### 1. Clone the repository

```bash
git clone https://github.com/thanusha449/QuickBill-SaaS.git
cd QuickBill-SaaS
```

### 2. Configure environment variables (optional for local dev)

**Backend:** Copy `backend/.env.example` to `backend/.env`:

```env
PORT=5000
NODE_ENV=development
# Optional: DB_PATH=./database/quickbill.sqlite
# Optional: CORS_ORIGIN=http://localhost:5173,https://quickbill-saas-uenv.onrender.com
```

**Frontend:** Copy `frontend/.env.example` to `frontend/.env`:

```env
# Leave empty locally so Vite proxies /api to http://localhost:5000
# For production pointing at a separate backend URL:
# VITE_API_BASE_URL=https://quickbill-backend-g3qf.onrender.com
VITE_API_BASE_URL=
```

### 3. Install dependencies and start the backend

Open **Terminal 1**:

```bash
cd backend
npm install
npm run dev
```

For production-style start (without `nodemon`):

```bash
npm start
```

Backend URL: `http://localhost:5000`
Health check: `http://localhost:5000/api/health`

### 4. Install dependencies and start the frontend

Open **Terminal 2**:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

Keep both terminals running while using QuickBill locally.

---

## SQLite Database Setup & Data Safety

QuickBill uses **SQLite** via **`sql.js`** — no separate database server installation is needed.

- On startup, `backend/database/db.js` automatically loads `backend/database/quickbill.sqlite` (or creates it if it does not exist).
- Custom database locations can be set via `DB_PATH` (including `:memory:` for tests).
- Two tables are maintained:
  - `invoices` — stores invoice numbers, financial year, customer details, optional seller details, supply type (`intra_state` / `inter_state`), line items JSON, subtotal, GST rate, CGST, SGST, IGST, total, `created_at`, and `updated_at`.
  - `invoice_sequences` — stores `last_number` per `financial_year` so deleted invoice numbers are never reused.
- **Automatic backup on migration:** If an existing `.sqlite` file needs new columns or the `invoice_sequences` table, `db.js` creates a timestamped backup copy (`quickbill.backup-<timestamp>.sqlite`) before altering the schema.
- **Atomic writes:** Updates are written to a `.tmp` file and renamed into place to reduce corruption risk.
- All SQL queries use **bound parameters** (`?`).

---

## API Endpoints

| Method | Endpoint | Description | Status Codes |
|---|---|---|---|
| `GET` | `/` | Welcome message & API links | `200` |
| `GET` | `/api/health` | Health status, DB status, current Indian FY | `200` |
| `GET` | `/api/invoices` | Latest 20 invoices (default) + all-time `summary` stats | `200`, `400`, `500` |
| `GET` | `/api/invoices?limit=all` | Complete invoice history + `summary` stats | `200`, `500` |
| `GET` | `/api/invoices/:id` | Retrieve single invoice with parsed `items` | `200`, `400`, `404`, `500` |
| `POST` | `/api/invoices` | Validate input, compute GST server-side, assign FY number, save | `201`, `400`, `409`, `500` |
| `PUT` | `/api/invoices/:id` | Update invoice & recalculate GST (keeps invoice number locked) | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/invoices/:id` | Delete invoice without reusing its sequence number | `200`, `400`, `404`, `500` |

Example `GET /api/invoices` response shape:

```json
{
  "success": true,
  "invoices": [],
  "count": 0,
  "totalCount": 0,
  "limit": 20,
  "summary": {
    "totalInvoices": 0,
    "totalInvoicedValue": 0,
    "totalGstCollected": 0,
    "latestInvoice": null
  }
}
```

---

## GST Calculation Explanation

All GST math is implemented in [gstCalculator.js](backend/utils/gstCalculator.js) (authoritative server-side calculation) and mirrored in [gst.js](frontend/src/utils/gst.js) (live form preview). Values are rounded to 2 decimal places for INR accuracy.

- Supported GST rates: **0%, 5%, 12%, 18%, 28%**.
- **Intra-state supply:** `CGST = round(totalGST / 2)`, `SGST = round(totalGST - CGST)`, `IGST = 0`.
- **Inter-state supply:** `IGST = totalGST`, `CGST = 0`, `SGST = 0`.

### Worked Example 1 (Intra-State)
- Subtotal: `₹2,000.00`
- GST Rate: `18%` → Total GST: `₹360.00`
- CGST (9%): **`₹180.00`**
- SGST (9%): **`₹180.00`**
- IGST (0%): **`₹0.00`**
- Final Payable: **`₹2,360.00`**

### Worked Example 2 (Inter-State)
- Subtotal: `₹1,000.00`
- GST Rate: `18%` → Total GST: `₹180.00`
- CGST (0%): **`₹0.00`**
- SGST (0%): **`₹0.00`**
- IGST (18%): **`₹180.00`**
- Final Payable: **`₹1,180.00`**

---

## Financial-Year Sequential Invoice Numbering

Implemented in [invoiceNumber.js](backend/utils/invoiceNumber.js):

- Indian financial year runs from **April 1 to March 31** (evaluated in `Asia/Kolkata` IST timezone).
  - Example: `31 Mar 2026 IST` → `2025-26`
  - Example: `01 Apr 2026 IST` → `2026-27`
- Format: **`QB/<financial-year>/<sequence>`** (e.g., `QB/2026-27/001`, `QB/2026-27/002`, `QB/2026-27/003`).
- Automatically resets to `001` when a new financial year starts.
- Serialized write queue + SQLite transaction prevents duplicate invoice numbers during concurrent creation.
- Editing an invoice **never** changes its original invoice number.
- Deleting an invoice **never** reuses its invoice number (tracked in `invoice_sequences`).

---

## Printing or Saving Invoices as PDF

QuickBill uses **Chrome's built-in Print / Save as PDF** workflow (it does **not** use a server-side PDF generator library).

1. Open an invoice preview from the Dashboard or Invoice History.
2. Click **Print / Save as PDF**.
3. In Google Chrome's print dialog:
   - **Destination:** `Save as PDF`
   - **Paper size:** `A4`
   - **Margins:** `Default` (CSS also configures `@page { size: A4; margin: 12mm; }`)
   - Enable **Background graphics** if you want the soft green header/total shading.
4. Click **Save**. The suggested filename is automatically formatted as `QuickBill-QB-2026-27-001.pdf`.

---

## Automated Testing

Run backend tests (uses isolated in-memory SQLite and a temporary file — does **not** touch your real `quickbill.sqlite`):

```bash
cd backend
npm test
```

Test suites cover:
1. Backend health endpoint (`GET /api/health`)
2. Invoice creation & server-side GST calculation (ignoring spoofed client totals)
3. Invoice retrieval by ID (including 400 and 404 cases)
4. Invoice update (preserving original invoice number & inter-state 0% GST)
5. Invoice deletion (verifying deleted number is not reused)
6. Intra-state GST calculation (`₹2,000 @ 18%` → `₹180` + `₹180` = `₹2,360`, plus decimal/odd-paisa rounding)
7. Inter-state GST calculation (`₹1,000 @ 18%` → `₹180` IGST = `₹1,180`)
8. Financial-year boundary (`March 31` vs `April 1` IST) & sequence reset
9. Concurrent invoice creation uniqueness
10. Invalid invoice payload rejection (empty name, bad email, invalid GST rates, string booleans, conflicting supply flags, bad GSTIN)
11. Latest 20 listing vs `?limit=all` complete history & accurate summary totals
12. JSON 404 & malformed JSON error responses
13. Temp-file SQLite disk persistence across restarts

### Frontend build and lint

```bash
cd frontend
npm run lint
npm run build
```

---

## Deployment Information (Render)

- **Live Frontend:** https://quickbill-saas-uenv.onrender.com
- **Live Backend:** https://quickbill-backend-g3qf.onrender.com
- **Health Endpoint:** https://quickbill-backend-g3qf.onrender.com/api/health

Required environment variables when deploying separately on Render:
- **Frontend Static Site:** Set `VITE_API_BASE_URL=https://quickbill-backend-g3qf.onrender.com` before running `npm run build`.
- **Backend Web Service:** Default CORS already allows `https://quickbill-saas-uenv.onrender.com`. Additional origins can be added via `CORS_ORIGIN`.

---

## Known Limitations

1. **Ephemeral cloud SQLite storage on Render Free Tier:** Render's free web service filesystem is ephemeral. When the free backend restarts, redeploys, or spins down, newly created SQLite records stored on local disk may be lost. For permanent local records, run QuickBill locally; for permanent cloud storage, a persistent disk or managed database would be required (not added here to avoid paid services).
2. **Browser Print-to-PDF:** PDF export relies on Chrome's native print-to-PDF dialog (`window.print()`) rather than a server-side PDF generation library.
3. **Single-user workspace (no authentication):** The app is designed as a single-business-owner workspace without user login/roles or multi-tenant accounts.
4. **No payment status/tracking or HSN/SAC codes yet:** Invoices focus on line items, GST splits, numbering, CRUD, and print/PDF output.
5. **Cold-start delay on Render Free Tier:** The live backend may take 30–60 seconds to wake up on the first request after inactivity.

---

## GitHub Repository

https://github.com/thanusha449/QuickBill-SaaS
