import { useState, useEffect, useCallback } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FilePlus2,
  ArrowUpRight,
  IndianRupee,
  FileText,
  ReceiptText,
  CircleCheck,
  RefreshCw
} from "lucide-react";
import { apiRequest } from "../config/api";
import { formatINR } from "../utils/formatters";
import InvoiceTable from "../components/InvoiceTable";
import RetryButton from "../components/RetryButton";
import ConfirmDialog from "../components/ConfirmDialog";

export default function Dashboard() {
  const navigate = useNavigate();

  const [invoiceList, setInvoiceList] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/invoices?limit=20");
      setInvoiceList(data.invoices || []);
      setSummary(data.summary || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchDashboard() {
      try {
        const data = await apiRequest("/api/invoices?limit=20");
        if (!active) return;
        setInvoiceList(data.invoices || []);
        setSummary(data.summary || null);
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

    fetchDashboard();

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
      await loadDashboard();
    } catch (err) {
      setError(err.message);
      setPendingDelete(null);
    } finally {
      setDeletingId(null);
    }
  };

  const totalInvoices = summary?.totalInvoices ?? invoiceList.length;
  const totalInvoicedValue =
    summary?.totalInvoicedValue ??
    invoiceList.reduce((sum, inv) => sum + Number(inv.total || 0), 0);
  const totalGstCollected =
    summary?.totalGstCollected ??
    invoiceList.reduce(
      (sum, inv) =>
        sum +
        Number(inv.cgst || 0) +
        Number(inv.sgst || 0) +
        Number(inv.igst || 0),
      0
    );
  const latestInvoiceAmount = summary?.latestInvoice
    ? Number(summary.latestInvoice.total || 0)
    : invoiceList.length
      ? Number(invoiceList[0].total || 0)
      : 0;
  const latestInvoiceNumber = summary?.latestInvoice?.invoice_number ||
    invoiceList[0]?.invoice_number ||
    "No invoices yet";

  const stats = [
    {
      title: "Total Invoices",
      amount: totalInvoices,
      icon: FileText,
      note: "All saved SQLite records"
    },
    {
      title: "Total Invoiced Value",
      amount: formatINR(totalInvoicedValue),
      icon: IndianRupee,
      note: "Inclusive of GST"
    },
    {
      title: "Latest Invoice",
      amount: formatINR(latestInvoiceAmount),
      icon: ReceiptText,
      note: latestInvoiceNumber
    },
    {
      title: "GST Collected",
      amount: formatINR(totalGstCollected),
      icon: CircleCheck,
      note: "CGST + SGST + IGST"
    }
  ];

  return (
    <>
      <div className="welcome-row">
        <div>
          <h2>Welcome back!</h2>
          <p>Live overview of your GST invoices and revenue.</p>
        </div>

        <NavLink to="/create-invoice" className="primary-button">
          <FilePlus2 size={18} />
          Create Invoice
        </NavLink>
      </div>

      {successMessage && (
        <div className="form-alert success-alert" role="status">
          {successMessage}
        </div>
      )}

      {loading && (
        <div className="loading-panel">
          <RefreshCw size={20} className="spin-icon" />
          <p>Loading dashboard information...</p>
        </div>
      )}

      {error && (
        <div className="error-state">
          <div className="form-alert error-alert" role="alert">
            {error}
          </div>
          <RetryButton onClick={loadDashboard} loading={loading} />
        </div>
      )}

      {!loading && !error && (
        <>
          <section className="stats-grid">
            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <div className="stat-card" key={item.title}>
                  <div className="stat-top">
                    <span>{item.title}</span>
                    <div className="stat-icon">
                      <Icon size={20} />
                    </div>
                  </div>

                  <h2>{item.amount}</h2>

                  <div className="stat-footer">
                    <span className="trend up">
                      <ArrowUpRight size={15} />
                      Live data
                    </span>
                    <span>{item.note}</span>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="content-card">
            <div className="section-heading">
              <div>
                <h3>Latest Invoices</h3>
                <p>
                  Showing {invoiceList.length} of {totalInvoices} saved invoice
                  {totalInvoices === 1 ? "" : "s"} (latest 20).
                </p>
              </div>

              <NavLink to="/invoice-history" className="view-link">
                View complete history <ArrowUpRight size={15} />
              </NavLink>
            </div>

            {invoiceList.length === 0 ? (
              <div className="empty-state">
                <FileText size={28} />
                <p>No invoices yet. Create your first GST invoice!</p>
                <NavLink to="/create-invoice" className="primary-button">
                  <FilePlus2 size={16} />
                  Create First Invoice
                </NavLink>
              </div>
            ) : (
              <InvoiceTable
                data={invoiceList}
                deletingId={deletingId}
                onEdit={(invoice) => navigate(`/edit-invoice/${invoice.id}`)}
                onDelete={(invoice) => setPendingDelete(invoice)}
              />
            )}
          </section>
        </>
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
    </>
  );
}
