# QuickBill SaaS – GST Invoice Generator

## Project Overview

QuickBill SaaS is a full-stack GST-compliant invoice generation web application designed to help business owners create, manage and track invoices.

Users can enter customer details, add invoice line items, select GST rates and generate professionally formatted invoices. Invoice records are stored in a SQLite database and displayed on the dashboard.

## Technologies Used

### Frontend
- React.js
- Vite
- React Router
- CSS
- Lucide React

### Backend
- Node.js
- Express.js
- SQLite (sql.js)

### Testing
- Node.js Test Runner
- Supertest

## Features

- Responsive dashboard displaying the latest 20 invoices.
- Create invoices with customer details and line items.
- Automatic subtotal and GST calculations.
- CGST and SGST for intra-state transactions.
- IGST for interstate transactions.
- Sequential invoice numbering with financial year prefix.
- Invoice preview.
- Download invoices as PDF using Chrome print.
- View invoice history.
- Search invoices.
- Edit existing invoices.
- Delete invoices.
- SQLite database storage.
- Backend REST API integration.
- Loading states and error handling.
- Backend connection and retry functionality.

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
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

Install the following before running the application:

- Node.js
- npm
- Visual Studio Code
- Google Chrome

### 1. Clone the repository

```bash
git clone https://github.com/thanusha449/QuickBill-SaaS.git
cd QuickBill-SaaS
```

### 2. Install and start the backend

Open a terminal:

```bash
cd backend
npm install
npm run dev
```

The backend runs at:

http://localhost:5000

### 3. Install and start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at:

http://localhost:5173

Keep both terminals running while using the application.

## How to Use QuickBill

1. Open http://localhost:5173 in Google Chrome.
2. View the dashboard and existing invoice records.
3. Select Create Invoice.
4. Enter customer details and invoice line items.
5. Select the applicable GST rate.
6. Save the invoice.
7. View the generated invoice number and calculated GST.
8. Open the invoice preview.
9. Use the PDF download option to print or save the invoice as PDF.
10. Use Invoice History to search, view, edit or delete invoices.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Backend welcome message |
| GET | /api/health | Backend health check |
| POST | /api/invoices | Create an invoice |
| GET | /api/invoices | Retrieve latest 20 invoices |
| GET | /api/invoices/:id | Retrieve a particular invoice |
| PUT | /api/invoices/:id | Update an invoice |
| DELETE | /api/invoices/:id | Delete an invoice |

## GST Calculation

QuickBill supports the following GST calculations:

- **Intra-state transactions:** CGST and SGST are calculated separately.
- **Interstate transactions:** IGST is calculated.
- Subtotal is calculated from invoice line items.
- The final invoice total includes the applicable GST.

## Invoice Numbering

Invoices are numbered sequentially using the financial year prefix.

Example:

- QB/2026-27/001
- QB/2026-27/002
- QB/2026-27/003

## Database

QuickBill uses SQLite through sql.js to store invoice records.

Stored information includes:

- Invoice number and financial year.
- Customer name, email and address.
- Place of supply.
- Invoice line items.
- GST rate and GST amounts.
- Subtotal and final total.
- Invoice creation date.

Invoice records remain stored when the frontend and backend servers are restarted.

## Automated Testing

Run backend tests from the backend directory:

```bash
npm test
```

Automated API tests cover the backend health-check and invoice-list endpoints.

## Local Application URLs

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Backend Health Check: http://localhost:5000/api/health
- Invoice API: http://localhost:5000/api/invoices

## Project Progress

- Week 1: Project setup, initial frontend interface and navigation – Approved.
- Week 2: Backend APIs, SQLite integration and automated tests – Approved.
- Week 3: Frontend integration, invoice functionality, error handling and responsive layout – Approved.
- Week 4: Final packaging, project presentation and reflection – In progress.

## Conclusion

QuickBill SaaS provides a functional web-based invoice management solution with GST calculations, sequential invoice numbering, PDF invoice generation and persistent SQLite storage.

The application is designed to run locally and can be reviewed through its browser-based interface.

## GitHub Repository

https://github.com/thanusha449/QuickBill-SaaS