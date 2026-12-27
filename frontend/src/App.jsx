import { useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { X } from "lucide-react";
import { apiRequest } from "./config/api";
import { getCurrentFinancialYear } from "./utils/formatters";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import CreateInvoice from "./pages/CreateInvoice";
import InvoiceHistory from "./pages/InvoiceHistory";
import InvoicePreview from "./pages/InvoicePreview";
import NotFound from "./pages/NotFound";
import "./App.css";

function AppLayout({ backendStatus }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const financialYear = getCurrentFinancialYear();

  return (
    <div className="app-layout">
      {menuOpen && (
        <button
          type="button"
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label="Close menu"
        />
      )}

      <div className={menuOpen ? "sidebar-wrap menu-open" : "sidebar-wrap"}>
        <button
          type="button"
          className="close-menu"
          onClick={() => setMenuOpen(false)}
          aria-label="Close menu"
        >
          <X />
        </button>

        <Sidebar closeMenu={() => setMenuOpen(false)} />
      </div>

      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <Header
                  title="Dashboard"
                  subtitle="Overview of your GST invoices and collections"
                  openMenu={() => setMenuOpen(true)}
                  backendStatus={backendStatus}
                />
                <Dashboard />
              </>
            }
          />

          <Route
            path="/create-invoice"
            element={
              <>
                <Header
                  title="Create Invoice"
                  subtitle="Prepare a new GST-compliant invoice"
                  openMenu={() => setMenuOpen(true)}
                  backendStatus={backendStatus}
                />
                <CreateInvoice />
              </>
            }
          />

          <Route
            path="/edit-invoice/:id"
            element={
              <>
                <Header
                  title="Edit Invoice"
                  subtitle="Update an existing GST invoice (number remains locked)"
                  openMenu={() => setMenuOpen(true)}
                  backendStatus={backendStatus}
                />
                <CreateInvoice />
              </>
            }
          />

          <Route
            path="/invoice/:id"
            element={
              <>
                <Header
                  title="Invoice Preview"
                  subtitle="Review, print, or save as PDF using Chrome"
                  openMenu={() => setMenuOpen(true)}
                  backendStatus={backendStatus}
                />
                <InvoicePreview />
              </>
            }
          />

          <Route
            path="/invoice-history"
            element={
              <>
                <Header
                  title="Invoice History"
                  subtitle="Complete history of your saved business invoices"
                  openMenu={() => setMenuOpen(true)}
                  backendStatus={backendStatus}
                />
                <InvoiceHistory />
              </>
            }
          />

          <Route
            path="*"
            element={
              <>
                <Header
                  title="Not Found"
                  subtitle="QuickBill SaaS"
                  openMenu={() => setMenuOpen(true)}
                  backendStatus={backendStatus}
                />
                <NotFound />
              </>
            }
          />
        </Routes>

        <footer className="footer">
          © {new Date().getFullYear()} QuickBill SaaS. Built for Indian businesses.
          <span>INR ₹ · Financial Year {financialYear}</span>
        </footer>
      </main>
    </div>
  );
}

export default function App() {
  const [backendStatus, setBackendStatus] = useState("checking");
  const [backendMessage, setBackendMessage] = useState("Checking connection...");

  const checkBackend = useCallback(async () => {
    setBackendStatus("checking");
    setBackendMessage("Checking connection...");

    try {
      const data = await apiRequest("/api/health");
      setBackendStatus("connected");
      setBackendMessage(data.message || "Backend connected successfully.");
    } catch {
      setBackendStatus("disconnected");
      setBackendMessage("Backend connection failed. Start the backend server.");
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchBackendHealth() {
      try {
        const data = await apiRequest("/api/health");
        if (!active) return;
        setBackendStatus("connected");
        setBackendMessage(data.message || "Backend connected successfully.");
      } catch {
        if (!active) return;
        setBackendStatus("disconnected");
        setBackendMessage("Backend connection failed. Start the backend server.");
      }
    }

    fetchBackendHealth();

    return () => {
      active = false;
    };
  }, []);

  return (
    <BrowserRouter>
      <div className={`backend-test ${backendStatus}`}>
        <span className="backend-status-dot" />
        <span>API Status: {backendMessage}</span>

        {backendStatus === "disconnected" && (
          <button
            type="button"
            className="backend-retry"
            onClick={checkBackend}
          >
            Retry
          </button>
        )}
      </div>

      <AppLayout backendStatus={backendStatus} />
    </BrowserRouter>
  );
}
