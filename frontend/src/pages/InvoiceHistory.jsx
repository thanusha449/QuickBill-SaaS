import { useState, useEffect, useCallback } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Search, RefreshCw, FileText, FilePlus2 } from "lucide-react";
import { apiRequest } from "../config/api";
import InvoiceTable from "../components/InvoiceTable";
import RetryButton from "../components/RetryButton";
import ConfirmDialog from "../components/ConfirmDialog";

export default function InvoiceHistory() {
  const navigate = useNavigate();

  const [invoiceList, setInvoiceList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/invoices?limit=all");
      setInvoiceList(data.invoices || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchInvoices() {
      try {
        const data = await apiRequest("/api/invoices?limit=all");
        if (!active) return;
        setInvoiceList(data.invoices || []);
        setError("");
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchInvoices();

    return () => {
      active = false;
    };
  }, []);

  const confirmDelete = async () => {
    if (!pendingDelete || deletingId !== null) return;

    setDeletingId(pendingDelete.id);
    setError("");
    setSuccessMessage("");

    try {
      const data = await apiRequest(`/api/invoices/${pendingDelete.id}`, {
        method: "DELETE"
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to delete invoice.");
      }

      setSuccessMessage(
        data.message || `Invoice ${pendingDelete.invoice_number} deleted.`
      );
      setPendingDelete(null);
      await loadInvoices();
    } catch (err) {
      setError(err.message);
      setPendingDelete(null);
    } finally {
      setDeletingId(null);
    }
  };

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredInvoices = invoiceList.filter((invoice) => {
    if (!normalizedSearch) return true;

    return (
      String(invoice.invoice_number || "").toLowerCase().includes(normalizedSearch) ||
      String(invoice.client_name || "").toLowerCase().includes(normalizedSearch) ||
      String(invoice.client_email || "").toLowerCase().includes(normalizedSearch) ||
      String(invoice.place_of_supply || "").toLowerCase().includes(normalizedSearch)
    );
  });

  return (
    <section className="content-card page-card">
      <div className="section-heading">
        <div>
          <h3>Complete Invoice History</h3>
          <p>
            {invoiceList.length} total saved invoice{invoiceList.length === 1 ? "" : "s"} in SQLite. Search, view, edit, or delete records.
          </p>
        </div>

        <NavLink to="/create-invoice" className="primary-button">
          <FilePlus2 size={16} />
          New Invoice
        </NavLink>
      </div>

      <div className="history-search">
        <Search size={19} />
        <input
          type="text"
          placeholder="Search by invoice number, customer name, email, or state..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {successMessage && (
        <div className="form-alert success-alert" role="status">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="form-alert error-alert" role="alert">
          {error}
        </div>
      )}

      {loading && (
        <div className="loading-panel">
          <RefreshCw size={20} className="spin-icon" />
          <p>Loading complete invoice history...</p>
        </div>
      )}

      {!loading && error && (
        <RetryButton onClick={loadInvoices} loading={loading} />
      )}

      {!loading && !error && invoiceList.length === 0 && (
        <div className="empty-state">
          <FileText size={28} />
          <p>No invoices found. Create your first invoice!</p>
        </div>
      )}

      {!loading && invoiceList.length > 0 && (
        filteredInvoices.length > 0 ? (
          <InvoiceTable
            data={filteredInvoices}
            deletingId={deletingId}
            onEdit={(invoice) => navigate(`/edit-invoice/${invoice.id}`)}
            onDelete={(invoice) => setPendingDelete(invoice)}
          />
        ) : (
          <div className="empty-state">
            <Search size={25} />
            <p>No invoices match "{searchTerm}".</p>
          </div>
        )
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Invoice?"
        message={
          pendingDelete
            ? `Are you sure you want to delete invoice ${pendingDelete.invoice_number} for ${pendingDelete.client_name}? This action cannot be undone, and this invoice number will not be reused.`
            : ""
        }
        busy={deletingId !== null}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </section>
  );
}
