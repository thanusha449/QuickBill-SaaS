import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FilePlus2, Plus, Trash2, ArrowLeft, RefreshCw, Lock } from "lucide-react";
import { apiRequest } from "../config/api";
import { VALID_GST_RATES, calculateLineItemAmount, calculateGstTotals } from "../utils/gst";
import { formatINR, INDIAN_STATES } from "../utils/formatters";
import RetryButton from "../components/RetryButton";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

function createEmptyItem() {
  return { description: "", quantity: 1, unitPrice: "" };
}

export default function CreateInvoice() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);

  // Locked invoice number shown when editing
  const [originalInvoiceNumber, setOriginalInvoiceNumber] = useState("");

  // Optional editable seller / business details (no hardcoded real business data)
  const [sellerName, setSellerName] = useState("");
  const [sellerGstin, setSellerGstin] = useState("");
  const [sellerAddress, setSellerAddress] = useState("");
  const [sellerEmail, setSellerEmail] = useState("");
  const [sellerPhone, setSellerPhone] = useState("");

  // Customer details
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [placeOfSupply, setPlaceOfSupply] = useState("Karnataka");

  // GST settings
  const [gstRate, setGstRate] = useState(18);
  const [isInterstate, setIsInterstate] = useState(false);

  // Line items
  const [items, setItems] = useState([createEmptyItem()]);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditing);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const applyInvoice = useCallback((invoice) => {
    setOriginalInvoiceNumber(invoice.invoice_number || "");
    setSellerName(invoice.seller_name || "");
    setSellerGstin(invoice.seller_gstin || "");
    setSellerAddress(invoice.seller_address || "");
    setSellerEmail(invoice.seller_email || "");
    setSellerPhone(invoice.seller_phone || "");

    setClientName(invoice.client_name || "");
    setClientEmail(invoice.client_email || "");
    setClientAddress(invoice.client_address || "");
    setPlaceOfSupply(invoice.place_of_supply || "Karnataka");
    setGstRate(Number(invoice.gst_rate ?? 0));

    // Prefer stored supply_type so inter-state 0% GST invoices stay accurate
    const resolvedInterstate =
      invoice.supply_type === "inter_state" ||
      invoice.is_interstate === true ||
      (invoice.supply_type !== "intra_state" && Number(invoice.igst || 0) > 0);
    setIsInterstate(resolvedInterstate);

    setItems(
      Array.isArray(invoice.items) && invoice.items.length
        ? invoice.items.map((item) => ({
            description: item.description || "",
            quantity: Number(item.quantity),
            unitPrice: String(item.unitPrice ?? "")
          }))
        : [createEmptyItem()]
    );
  }, []);

  const loadInvoice = useCallback(async () => {
    if (!isEditing) {
      setInitialLoading(false);
      return;
    }

    setInitialLoading(true);
    setError("");

    try {
      const data = await apiRequest(`/api/invoices/${id}`);

      if (!data.success || !data.invoice) {
        throw new Error(data.message || "Invoice not found.");
      }

      applyInvoice(data.invoice);
    } catch (err) {
      setError(err.message);
    } finally {
      setInitialLoading(false);
    }
  }, [id, isEditing, applyInvoice]);

  useEffect(() => {
    if (!isEditing) return undefined;

    let active = true;

    async function fetchInvoice() {
      try {
        const data = await apiRequest(`/api/invoices/${id}`);

        if (!active) return;

        if (!data.success || !data.invoice) {
          throw new Error(data.message || "Invoice not found.");
        }

        applyInvoice(data.invoice);
        setError("");
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setInitialLoading(false);
        }
      }
    }

    fetchInvoice();

    return () => {
      active = false;
    };
  }, [id, isEditing, applyInvoice]);

  const totals = calculateGstTotals({ items, gstRate, isInterstate });

  const updateItem = (index, field, value) => {
    setItems((currentItems) =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addItem = () => {
    setItems((currentItems) => [...currentItems, createEmptyItem()]);
  };

  const removeItem = (index) => {
    if (items.length === 1) return;
    setItems((currentItems) =>
      currentItems.filter((_, itemIndex) => itemIndex !== index)
    );
  };

  const validateForm = () => {
    const errors = {};

    if (!clientName.trim()) {
      errors.clientName = "Customer name is required.";
    }

    if (clientEmail.trim() && !EMAIL_PATTERN.test(clientEmail.trim())) {
      errors.clientEmail = "Please enter a valid customer email address.";
    }

    if (sellerEmail.trim() && !EMAIL_PATTERN.test(sellerEmail.trim())) {
      errors.sellerEmail = "Please enter a valid business email address.";
    }

    const cleanGstin = sellerGstin.trim().toUpperCase();
    if (cleanGstin && !GSTIN_PATTERN.test(cleanGstin)) {
      errors.sellerGstin = "GSTIN must be a valid 15-character alphanumeric ID.";
    }

    if (!VALID_GST_RATES.includes(Number(gstRate))) {
      errors.gstRate = "Please select a valid GST rate.";
    }

    const itemErrors = items.map((item) => {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);

      if (!item.description.trim()) {
        return "Description is required.";
      }
      if (!item.quantity || !Number.isSafeInteger(qty) || qty <= 0) {
        return "Quantity must be a positive whole number.";
      }
      if (item.unitPrice === "" || !Number.isFinite(price) || price <= 0) {
        return "Unit price must be greater than ₹0.";
      }
      return "";
    });

    if (itemErrors.some(Boolean)) {
      errors.items = itemErrors;
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setFieldErrors({});

    if (initialLoading || loading) return;

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError("Please fix the highlighted fields before saving the invoice.");
      return;
    }

    const invoicePayload = {
      sellerName: sellerName.trim(),
      sellerGstin: sellerGstin.trim().toUpperCase(),
      sellerAddress: sellerAddress.trim(),
      sellerEmail: sellerEmail.trim(),
      sellerPhone: sellerPhone.trim(),
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientAddress: clientAddress.trim(),
      placeOfSupply: placeOfSupply.trim(),
      items: items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice)
      })),
      gstRate: Number(gstRate),
      isInterstate,
      supplyType: isInterstate ? "inter_state" : "intra_state"
    };

    setLoading(true);

    try {
      const data = await apiRequest(
        isEditing ? `/api/invoices/${id}` : "/api/invoices",
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(invoicePayload)
        }
      );

      if (!data.success || !data.invoice || !data.invoice.id) {
        throw new Error(data.message || "Invoice ID was not returned.");
      }

      navigate(`/invoice/${data.invoice.id}`, {
        state: {
          successMessage:
            data.message ||
            (isEditing
              ? "Invoice updated successfully!"
              : "Invoice created successfully!")
        }
      });
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <section className="content-card page-card loading-panel">
        <RefreshCw size={22} className="spin-icon" />
        <p>Loading existing invoice details...</p>
      </section>
    );
  }

  if (isEditing && error && !clientName && !originalInvoiceNumber) {
    return (
      <section className="content-card page-card">
        <div className="form-alert error-alert" role="alert">
          {error}
        </div>
        <RetryButton onClick={loadInvoice} loading={initialLoading} />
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

  return (
    <section className="content-card page-card invoice-form-card">
      <div className="section-heading">
        <div>
          <h3>{isEditing ? "Edit Invoice" : "Create New Invoice"}</h3>
          <p>
            Enter customer details, add products or services, and let QuickBill calculate GST automatically.
          </p>
        </div>

        {isEditing && originalInvoiceNumber && (
          <div className="locked-badge" title="Invoice numbers cannot be changed after creation">
            <Lock size={14} />
            <span>{originalInvoiceNumber}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="form-alert error-alert" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="invoice-fieldset" disabled={loading}>
          {/* Customer Details */}
          <div className="form-section">
            <h3>Customer Details</h3>

            <div className="form-grid">
              <label className="form-field">
                Customer Name *
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Enter customer or business name"
                  aria-invalid={Boolean(fieldErrors.clientName)}
                />
                {fieldErrors.clientName && (
                  <span className="field-error">{fieldErrors.clientName}</span>
                )}
              </label>

              <label className="form-field">
                Email Address
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="customer@example.com"
                  aria-invalid={Boolean(fieldErrors.clientEmail)}
                />
                {fieldErrors.clientEmail && (
                  <span className="field-error">{fieldErrors.clientEmail}</span>
                )}
              </label>

              <label className="form-field full-width">
                Customer Address
                <textarea
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  placeholder="Enter complete customer billing address"
                  rows="3"
                />
              </label>

              <label className="form-field">
                Place of Supply
                <input
                  type="text"
                  list="indian-states-list"
                  value={placeOfSupply}
                  onChange={(e) => setPlaceOfSupply(e.target.value)}
                  placeholder="Select or type state (e.g., Karnataka)"
                />
                <datalist id="indian-states-list">
                  {INDIAN_STATES.map((state) => (
                    <option key={state} value={state} />
                  ))}
                </datalist>
              </label>
            </div>
          </div>

          {/* Optional Editable Seller / Business Information */}
          <div className="form-section">
            <div className="form-section-heading">
              <div>
                <h3>
                  Your Business Details <span className="optional-tag">Optional</span>
                </h3>
                <p>Shown as the seller on the printed A4 invoice. Leave blank if not required.</p>
              </div>
            </div>

            <div className="form-grid">
              <label className="form-field">
                Business / Seller Name
                <input
                  type="text"
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder="Enter your business name"
                />
              </label>

              <label className="form-field">
                Seller GSTIN
                <input
                  type="text"
                  value={sellerGstin}
                  onChange={(e) => setSellerGstin(e.target.value.toUpperCase())}
                  placeholder="15-character GSTIN (e.g., 29ABCDE1234F1Z5)"
                  maxLength={15}
                  aria-invalid={Boolean(fieldErrors.sellerGstin)}
                />
                {fieldErrors.sellerGstin && (
                  <span className="field-error">{fieldErrors.sellerGstin}</span>
                )}
              </label>

              <label className="form-field">
                Business Email
                <input
                  type="email"
                  value={sellerEmail}
                  onChange={(e) => setSellerEmail(e.target.value)}
                  placeholder="billing@yourbusiness.com"
                  aria-invalid={Boolean(fieldErrors.sellerEmail)}
                />
                {fieldErrors.sellerEmail && (
                  <span className="field-error">{fieldErrors.sellerEmail}</span>
                )}
              </label>

              <label className="form-field">
                Business Phone
                <input
                  type="tel"
                  value={sellerPhone}
                  onChange={(e) => setSellerPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </label>

              <label className="form-field full-width">
                Business Address
                <textarea
                  value={sellerAddress}
                  onChange={(e) => setSellerAddress(e.target.value)}
                  placeholder="Enter your registered business address"
                  rows="2"
                />
              </label>
            </div>
          </div>

          {/* Line Items */}
          <div className="form-section">
            <div className="form-section-heading">
              <div>
                <h3>Invoice Items</h3>
                <p>Add one or more products or services billed in Indian Rupees (₹).</p>
              </div>

              <button
                type="button"
                className="secondary-button"
                onClick={addItem}
              >
                <Plus size={16} /> Add Item
              </button>
            </div>

            {items.map((item, index) => {
              const rowAmount = calculateLineItemAmount(item.quantity, item.unitPrice);
              const rowError = fieldErrors.items?.[index];

              return (
                <div className="invoice-item-card" key={index}>
                  <div className="invoice-item-row">
                    <label className="form-field item-description">
                      Description *
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          updateItem(index, "description", e.target.value)
                        }
                        placeholder="Product or service name"
                      />
                    </label>

                    <label className="form-field item-quantity">
                      Qty *
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(index, "quantity", e.target.value)
                        }
                      />
                    </label>

                    <label className="form-field item-price">
                      Unit Price (₹) *
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(index, "unitPrice", e.target.value)
                        }
                        placeholder="0.00"
                      />
                    </label>

                    <div className="line-total-cell">
                      <span>Amount</span>
                      <strong>{formatINR(rowAmount)}</strong>
                    </div>

                    <button
                      type="button"
                      className="remove-item-button"
                      onClick={() => removeItem(index)}
                      disabled={items.length === 1}
                      aria-label={`Remove item ${index + 1}`}
                      title="Remove item"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {rowError && (
                    <span className="field-error item-row-error">{rowError}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* GST Details */}
          <div className="form-section">
            <h3>GST Details</h3>

            <div className="form-grid">
              <label className="form-field">
                GST Rate
                <select
                  value={gstRate}
                  onChange={(e) => setGstRate(Number(e.target.value))}
                >
                  {VALID_GST_RATES.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate}%
                    </option>
                  ))}
                </select>
                {fieldErrors.gstRate && (
                  <span className="field-error">{fieldErrors.gstRate}</span>
                )}
              </label>

              <label className="form-field">
                Supply Type
                <select
                  value={isInterstate ? "inter_state" : "intra_state"}
                  onChange={(e) => setIsInterstate(e.target.value === "inter_state")}
                >
                  <option value="intra_state">Intra-State (CGST + SGST)</option>
                  <option value="inter_state">Inter-State (IGST)</option>
                </select>
              </label>
            </div>
          </div>
        </fieldset>

        {/* Live GST Breakdown */}
        <div className="invoice-total-panel">
          <h3>Invoice Summary</h3>

          <div className="total-line">
            <span>Subtotal</span>
            <strong>{formatINR(totals.subtotal)}</strong>
          </div>

          {isInterstate ? (
            <>
              <div className="total-line">
                <span>CGST (0%)</span>
                <strong>{formatINR(0)}</strong>
              </div>
              <div className="total-line">
                <span>SGST (0%)</span>
                <strong>{formatINR(0)}</strong>
              </div>
              <div className="total-line">
                <span>IGST ({gstRate}%)</span>
                <strong>{formatINR(totals.igst)}</strong>
              </div>
            </>
          ) : (
            <>
              <div className="total-line">
                <span>CGST ({Number(gstRate) / 2}%)</span>
                <strong>{formatINR(totals.cgst)}</strong>
              </div>
              <div className="total-line">
                <span>SGST ({Number(gstRate) / 2}%)</span>
                <strong>{formatINR(totals.sgst)}</strong>
              </div>
              <div className="total-line">
                <span>IGST (0%)</span>
                <strong>{formatINR(0)}</strong>
              </div>
            </>
          )}

          <div className="total-line grand-total">
            <span>Final Payable</span>
            <strong>{formatINR(totals.total)}</strong>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate(isEditing ? `/invoice/${id}` : "/")}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            {loading
              ? "Saving Invoice..."
              : isEditing
                ? "Save Changes"
                : "Create Invoice"}
            {!loading && <FilePlus2 size={18} />}
          </button>
        </div>
      </form>
    </section>
  );
}
