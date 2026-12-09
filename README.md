# QuickBill SaaS – GST Invoice Generator

QuickBill SaaS is a full-stack GST invoice generator web application designed to help businesses create and manage invoices.

## Technologies Used

- React.js
- Vite
- Node.js
- Express.js
- SQLite (sql.js)
- CSS
- React Router
- Supertest
- Node.js Test Runner

## Features

- Dashboard
- Create Invoice page
- Invoice History page
- Backend REST APIs
- SQLite database storage
- Automatic sequential invoice numbering
- Financial year-based invoice numbers
- GST calculation (CGST, SGST and IGST)
- Retrieve latest 20 invoices
- Individual invoice retrieval
- Automated API tests

## Project Structure

```text
QuickBill-SaaS/
├── backend/
│   ├── database/
│   │   └── db.js
│   ├── routes/
│   │   └── invoiceRoutes.js
│   ├── tests/
│   │   └── invoice.test.js
│   ├── app.js
│   ├── server.js
│   └── package.json
├── frontend/
│   └── src/
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd QuickBill-SaaS
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173

### 3. Install backend dependencies

Open another terminal:

```bash
cd backend
npm install
npm run dev
```

Backend URL: http://localhost:5000

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Welcome message |
| GET | /api/health | Backend health check |
| POST | /api/invoices | Create an invoice |
| GET | /api/invoices | Retrieve latest 20 invoices |
| GET | /api/invoices/:id | Retrieve a particular invoice |

## GST Calculation

The application supports:

- CGST and SGST for intra-state transactions.
- IGST for interstate transactions.
- Automatic calculation of subtotal and final invoice total.

## Database

SQLite is used to store invoice information, including:

- Invoice number
- Client details
- Invoice items
- GST details
- Subtotal and total
- Creation date

Invoice numbering follows the financial year format:

`QB/YYYY-YY/001`

## Automated Testing

Run the backend tests:

```bash
cd backend
npm test
```

The automated tests cover the backend health-check endpoint and invoice-list endpoint.

## Local URLs

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health Check: http://localhost:5000/api/health
- Invoice API: http://localhost:5000/api/invoices

## Project Progress

- Week 1: Project setup, UI skeleton, navigation and initial backend setup – Approved.
- Week 2: Backend APIs, SQLite database, GST calculations and automated tests – Implementation completed; milestone submission pending.
- Week 4: Full integration and deployment – Pending.
