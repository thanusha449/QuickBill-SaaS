import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Printer, Pencil, RefreshCw } from "lucide-react";
import { apiRequest } from "../config/api";
import { formatINR, formatDate, formatSafeFilename } from "../utils/formatters";
import RetryButton from "../components/RetryButton";

export default function InvoicePreview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const successMessage = location.state?.successMessage || "";

  const loadInvoice = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(`/api/invoices/${id}`);

      if (!data.success || !data.invoice) {
        throw new Error(data.message || "Invoice not found.");
      }

      setInvoice(data.invoice);
    } catch (err) {
      setInvoice(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;

    async function fetchInvoice() {
      try {
        const data = await apiRequest(`/api/invoices/${id}`);

        if (!active) return;

        if (!data.success || !data.invoice) {
          throw new Error(data.message || "Invoice not found.");
        }

        setInvoice(data.invoice);
        setError("");
      } catch (err) {
        if (active) {
          setInvoice(null);
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchInvoice();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <section className="content-card page-card loading-panel">
        <RefreshCw size={22} className="spin-icon" />
        <p>Loading invoice preview...</p>
      </section>
    );
  }

  if (error || !invoice) {
    return (
      <section className="content-card page-card">
        <div className="form-alert error-alert" role="alert">
          {error || "Invoice not found."}
        </div>

        <RetryButton onClick={loadInvoice} loading={loading} />

        <button
          type="button"
          className="secondary-button back-button"
          onClick={() => navigate("/invoice-history")}
        >
          <ArrowLeft size={16} />
          Back to Invoice History
        </button>
      </section>
    );
  }

  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const subtotal = Number(invoice.subtotal || 0);
  const cgst = Number(invoice.cgst || 0);
  const sgst = Number(invoice.sgst || 0);
  const igst = Number(invoice.igst || 0);
  const total = Number(invoice.total || 0);
  const gstRate = Number(invoice.gst_rate || 0);

  const isInterstate =
    invoice.supply_type === "inter_state" ||
    invoice.is_interstate === true ||
    igst > 0;

  const hasSellerDetails = Boolean(
    invoice.seller_name ||
    invoice.seller_gstin ||
    invoice.seller_address ||
    invoice.seller_email ||
    invoice.seller_phone
  );

  const handlePrintPdf = () => {
    const previousTitle = document.title;
    document.title = formatSafeFilename(invoice.invoice_number);

    const restoreTitle = () => {
      document.title = previousTitle;
      window.removeEventListener("afterprint", restoreTitle);
    };

    window.addEventListener("afterprint", restoreTitle);
    window.print();
    setTimeout(restoreTitle, 1500);
  };

  return (
    <section className="invoice-preview-page">
      {successMessage && (
        <div className="form-alert success-alert no-print" role="status">
          {successMessage}
        </div>
      )}

      <div className="preview-toolbar no-print">
        <div className="toolbar-group">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate("/invoice-history")}
          >
            <ArrowLeft size={16} />
            Invoice History
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate(`/edit-invoice/${invoice.id}`)}
          >
            <Pencil size={16} />
            Edit Invoice
          </button>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={handlePrintPdf}
        >
          <Printer size={18} />
          Print / Save as PDF
        </button>
      </div>

      <p className="print-hint no-print">
        Uses your browser&apos;s print dialog (in Chrome, select Destination: &ldquo;Save as PDF&rdquo; with A4 paper size).
      </p>

      <article className="invoice-paper">
        <div className="invoice-paper-top">
          <div>
            <div className="invoice-brand">
              Quick<span>Bill</span>
            </div>
            <p className="invoice-tagline">
              GST-compliant billing for Indian businesses
            </p>
          </div>

          <div className="invoice-heading">
            <h1>TAX INVOICE</h1>
            <p>Original for Recipient</p>
            <span className="supply-badge">
              {isInterstate ? "Inter-State Supply (IGST)" : "Intra-State Supply (CGST + SGST)"}
            </span>
          </div>
        </div>

        <div className="invoice-meta-grid">
          <div>
            <span className="invoice-label">INVOICE NUMBER</span>
            <strong>{invoice.invoice_number}</strong>
          </div>

          <div>
            <span className="invoice-label">INVOICE DATE</span>
            <strong>{formatDate(invoice.created_at)}</strong>
          </div>

          <div>
            <span className="invoice-label">FINANCIAL YEAR</span>
            <strong>{invoice.financial_year || "—"}</strong>
          </div>

          <div>
            <span className="invoice-label">PLACE OF SUPPLY</span>
            <strong>{invoice.place_of_supply || "—"}</strong>
          </div>
        </div>

        <div className="invoice-parties">
          <div className="invoice-party">
            <span className="invoice-label">FROM (SELLER)</span>
            {hasSellerDetails ? (
              <>
                <h3>{invoice.seller_name || "Seller"}</h3>
                {invoice.seller_address && <p>{invoice.seller_address}</p>}
                {invoice.seller_email && <p>{invoice.seller_email}</p>}
                {invoice.seller_phone && <p>{invoice.seller_phone}</p>}
                {invoice.seller_gstin && (
                  <p>
                    <strong>GSTIN:</strong> {invoice.seller_gstin}
                  </p>
                )}
              </>
            ) : (
              <p className="seller-placeholder">
                Seller business details not provided. You can add them using Edit Invoice.
              </p>
            )}
          </div>

          <div className="invoice-party">
            <span className="invoice-label">BILL TO (CUSTOMER)</span>
            <h3>{invoice.client_name}</h3>
            {invoice.client_email && <p>{invoice.client_email}</p>}
            {invoice.client_address && <p>{invoice.client_address}</p>}
          </div>
        </div>

        <div className="invoice-items-table">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Description</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Unit Price (INR)</th>
                <th className="text-right">Amount (INR)</th>
              </tr>
            </thead>

            <tbody>
              {items.map((item, index) => {
                const lineAmount =
                  item.amount !== undefined
                    ? Number(item.amount)
                    : Number(item.quantity) * Number(item.unitPrice);

                return (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td>{item.description}</td>
                    <td className="text-right">{item.quantity}</td>
                    <td className="text-right">{formatINR(item.unitPrice)}</td>
                    <td className="text-right">{formatINR(lineAmount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="invoice-summary">
          <div className="invoice-summary-line">
            <span>Subtotal</span>
            <strong>{formatINR(subtotal)}</strong>
          </div>

          <div className="invoice-summary-line">
            <span>GST Rate</span>
            <strong>{gstRate}%</strong>
          </div>

          {isInterstate ? (
            <div className="invoice-summary-line">
              <span>IGST ({gstRate}%)</span>
              <strong>{formatINR(igst)}</strong>
            </div>
          ) : (
            <>
              <div className="invoice-summary-line">
                <span>CGST ({gstRate / 2}%)</span>
                <strong>{formatINR(cgst)}</strong>
              </div>

              <div className="invoice-summary-line">
                <span>SGST ({gstRate / 2}%)</span>
                <strong>{formatINR(sgst)}</strong>
              </div>
            </>
          )}

          <div className="invoice-summary-line invoice-grand-total">
            <span>Final Payable Amount</span>
            <strong>{formatINR(total)}</strong>
          </div>
        </div>

        <div className="invoice-note">
          <strong>Thank you for your business!</strong>
          <p>
            This is a computer-generated tax invoice created using QuickBill SaaS.
          </p>
        </div>
      </article>
    </section>
  );
}
