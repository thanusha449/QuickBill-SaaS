# QuickBill SaaS — Final Project Demo Video Script

Target duration: **5 to 7 minutes**  
Before recording:
- Keep Google Chrome open at `http://localhost:5173` (or the live URL once updated and warmed up).
- Close unrelated browser tabs and hide bookmarks for a clean recording.
- Have VS Code open in the background with `QuickBill-SaaS/` ready for the final walkthrough.
- Note: Wait for the backend status bar at the top to turn green (`API Status: QuickBill backend is working!`).

---

## Step-by-Step Recording Plan & Spoken Narration

### 1. Opening the Application (0:00 – 0:25)
- **Action:** Show the browser opening QuickBill SaaS and highlight the green backend connection bar.
- **Speak:**  
  *"Hello everyone. I am presenting QuickBill SaaS, my full-stack GST-compliant invoice generation and management web application built for Indian businesses during the Cynaris Full Stack Development Internship."*

### 2. Dashboard Overview (0:25 – 0:55)
- **Action:** Point to the 4 KPI cards (`Total Invoices`, `Total Invoiced Value`, `Latest Invoice`, `GST Collected`) and scroll the `Latest Invoices` table showing up to the latest 20 invoices.
- **Speak:**  
  *"Here is the live Dashboard. All four summary cards and the latest 20 invoices table are fetched directly from the SQLite database through our Express REST API—nothing is hardcoded. From here I can quickly view, edit, or delete any invoice."*

### 3. Creating an Invoice (0:55 – 1:15)
- **Action:** Click **Create Invoice** in the sidebar or top button.
- **Speak:**  
  *"Let's create a new invoice. Notice the form includes customer details, optional seller business details without any fake hardcoded company data, multiple line items, and automatic GST calculation."*

### 4. Entering Customer & Optional Seller Details (1:15 – 1:40)
- **Action:** Enter:
  - Customer Name: `Arjun Tech Solutions`
  - Email: `billing@arjuntech.in`
  - Address: `Indiranagar, Bengaluru`
  - Place of Supply: `Karnataka`
  - Optionally fill Business / Seller Name if demonstrating seller details on the PDF.
- **Speak:**  
  *"I'm entering the customer's name, email, billing address, and selecting Karnataka as the place of supply. Email and GSTIN formats are validated both on the frontend and on the backend."*

### 5. Adding Multiple Products (1:40 – 2:05)
- **Action:**
  - Item 1: `Website Development`, Qty `1`, Unit Price `1500`
  - Click **Add Item**
  - Item 2: `Domain & Setup`, Qty `1`, Unit Price `500`
  - Point to the live Subtotal: `₹2,000.00`.
- **Speak:**  
  *"Users can add or remove multiple line items. Here I have two items totaling a subtotal of ₹2,000."*

### 6–7. Selecting GST & Verifying Intra-State vs Inter-State Calculations (2:05 – 2:45)
- **Action:**
  - Select GST Rate `18%` and Supply Type `Intra-State (CGST + SGST)`. Pause on Summary: Subtotal `₹2,000.00`, CGST (9%) `₹180.00`, SGST (9%) `₹180.00`, IGST `₹0.00`, Final Payable `₹2,360.00`.
  - Briefly switch Supply Type to `Inter-State (IGST)`. Show CGST `₹0.00`, SGST `₹0.00`, IGST (18%) `₹360.00`, Final Payable `₹2,360.00`.
  - Switch back to `Intra-State (CGST + SGST)` and click **Create Invoice**.
- **Speak:**  
  *"With 18% GST on an intra-state supply of ₹2,000, QuickBill automatically splits the tax into ₹180 CGST and ₹180 SGST with ₹0 IGST, giving a final total of ₹2,360. If I switch to inter-state supply, it applies ₹360 IGST with ₹0 CGST and SGST. Importantly, the backend recalculates these totals independently before saving to SQLite."*

### 8–9. Saved Invoice & Sequential Financial-Year Numbering (2:45 – 3:15)
- **Action:** On the redirected Invoice Preview page, highlight the generated invoice number (e.g., `QB/2026-27/001`), Financial Year, green confirmation banner, and tax breakdown.
- **Speak:**  
  *"The invoice is now saved in SQLite with an automatically generated financial-year invoice number such as QB/2026-27/001. QuickBill follows the Indian April 1 to March 31 financial year, prevents duplicates during concurrent creation, resets to 001 in a new financial year, and never reuses deleted invoice numbers."*

### 10. Viewing Complete Invoice History (3:15 – 3:40)
- **Action:** Click **Invoice History**. Type the customer name or invoice number in the search bar, then clear it.
- **Speak:**  
  *"While the Dashboard shows the latest 20 invoices, Invoice History fetches all saved records from the backend using `?limit=all`. I can search by invoice number, customer name, email, or state."*

### 11. Editing an Invoice (3:40 – 4:10)
- **Action:** Click the **Edit** pencil icon on the invoice you created. Point to the locked invoice number badge at the top right. Change quantity or GST rate (or switch to Inter-State) and click **Save Changes**.
- **Speak:**  
  *"When editing an invoice, notice the original invoice number is locked and cannot be changed. I'll update the details and save—the backend updates the existing SQLite record and recalculates the GST."*

### 12. Deleting an Invoice (4:10 – 4:35)
- **Action:** Go to Invoice History, click the **Delete** trash icon on a test invoice, show the custom confirmation modal, click **Delete**, and show the success message and updated list.
- **Speak:**  
  *"Deleting an invoice prompts for confirmation first so accidental deletions are avoided. Once confirmed, the record is removed from SQLite, the list refreshes from the server, and that invoice number remains retired so it is never reused."*

### 13. Printing / Saving an Invoice as PDF (4:35 – 5:10)
- **Action:** Open an invoice preview and click **Print / Save as PDF**. In Chrome's print preview, show **Destination: Save as PDF**, **Paper size: A4**, clean layout with no sidebar or buttons, and `₹` formatting.
- **Speak:**  
  *"Finally, clicking Print / Save as PDF opens Chrome's print dialog with a dedicated A4 print layout. Notice the sidebar, top banner, and action buttons are automatically hidden, leaving a clean GST tax invoice ready to save as PDF or print."*

### 14. Explaining the Technology Stack (5:10 – 5:35)
- **Action:** Switch to VS Code showing `README.md` or folder structure.
- **Speak:**  
  *"QuickBill SaaS uses React, Vite, React Router, CSS, and Lucide React on the frontend; Node.js and Express.js for the REST API backend; and SQLite via sql.js for storage. Automated tests use the built-in Node.js test runner and Supertest."*

### 15. Folder Structure, Database & Tests (5:35 – 6:15)
- **Action:** Expand `backend/` (`controllers/`, `routes/`, `utils/`, `database/`, `tests/`) and `frontend/src/` (`pages/`, `components/`, `config/`, `utils/`). Run `npm test` inside `backend/` in the terminal to show real passing tests.
- **Speak:**  
  *"The codebase is organized cleanly by responsibility: GST calculation in `gstCalculator.js`, financial-year numbering in `invoiceNumber.js`, validation in `validators.js`, parameterized SQLite queries in `db.js` and `invoiceController.js`, and modular React pages on the frontend. Here are the automated backend tests verifying health, CRUD, GST splits, financial-year boundaries, non-reused numbers, concurrent creation, invalid inputs, and the latest 20 vs full history listing. Also note that on the free Render deployment tier, SQLite uses ephemeral disk storage, which is documented transparently in the README. Thank you for watching!"*
