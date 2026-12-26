
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  useNavigate,
  useParams
} from "react-router-dom";

import {
  LayoutDashboard,
  FilePlus2,
  ReceiptText,
  Bell,
  Search,
  ArrowUpRight,
  IndianRupee,
  FileText,
  CircleCheck,
  Menu,
  X,
  Plus,
  Trash2,
  ArrowLeft,
  Download,
  Pencil,
  RefreshCw
} from "lucide-react";

import { useState, useEffect, useCallback } from "react";
import "./App.css";

// COMMON HELPERS

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(amount) || 0);

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(
    value.includes("T") ? value : value.replace(" ", "T") + "Z"
  );

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

async function apiRequest(url, options = {}) {
  let response;

  try {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
response = await fetch(`${API_BASE_URL}${url}`, options);
    
  } catch {
    throw new Error(
      "Cannot connect to the server. Please check that the QuickBill backend is running and try again."
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      response.ok
        ? "The server returned an invalid response. Please try again."
        : "Server error. Please check the backend and try again."
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed with status ${response.status}.`
    );
  }

  return data;
}

function RetryButton({ onClick, loading = false }) {
  return (
    <button
      type="button"
      className="secondary-button retry-button"
      onClick={onClick}
      disabled={loading}
    >
      <RefreshCw size={16} className={loading ? "spin-icon" : ""} />
      {loading ? "Retrying..." : "Try Again"}
    </button>
  );
}

// SIDEBAR

function Sidebar({ closeMenu }) {
  const links = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/create-invoice", label: "Create Invoice", icon: FilePlus2 },
    { to: "/invoice-history", label: "Invoice History", icon: ReceiptText }
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <IndianRupee size={23} />
        </div>
        <span>
          Quick<span className="green-text">Bill</span>
        </span>
      </div>

      <div className="menu-label">WORKSPACE</div>

      <nav className="nav-menu">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={closeMenu}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-card">
          <div className="help-icon">?</div>
          <strong>Need help?</strong>
          <p>Manage your invoices with ease.</p>
        </div>

        <div className="profile">
          <div className="avatar">QB</div>
          <div>
            <strong>Business Owner</strong>
            <small>QuickBill Workspace</small>
          </div>
        </div>
      </div>
    </aside>
  );
}

// HEADER

function Header({ title, subtitle, openMenu }) {
  return (
    <header className="topbar">
      <button
        className="mobile-menu"
        onClick={openMenu}
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      <div className="page-heading">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="header-actions">
        <button className="icon-button" aria-label="Search">
          <Search size={19} />
        </button>

        <button
          className="icon-button notification"
          aria-label="Notifications"
        >
          <Bell size={19} />
          <span />
        </button>

        <div className="header-avatar">QB</div>
      </div>
    </header>
  );
}

// INVOICE TABLE

function InvoiceTable({ data, onDelete, onEdit, deleting = false }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>INVOICE ID</th>
            <th>CLIENT</th>
            <th>DATE</th>
            <th>TOTAL AMOUNT</th>
            {(onDelete || onEdit) && <th>ACTIONS</th>}
          </tr>
        </thead>

        <tbody>
          {data.map((invoice) => (
            <tr key={invoice.id || invoice.invoice_number}>
              <td className="invoice-id">
                <NavLink
                  to={`/invoice/${invoice.id}`}
                  className="invoice-table-link"
                >
                  {invoice.invoice_number || invoice.id}
                </NavLink>
              </td>

              <td>{invoice.client_name || invoice.client}</td>
              <td>{formatDate(invoice.created_at || invoice.date)}</td>

              <td className="amount">
                {money(invoice.total ?? invoice.amount)}
              </td>

              {(onDelete || onEdit) && (
                <td>
                  <div className="table-actions">
                    {onEdit && (
                      <button
                        type="button"
                        className="remove-item-button"
                        onClick={() => onEdit(invoice)}
                        title="Edit invoice"
                        aria-label="Edit invoice"
                      >
                        <Pencil size={18} />
                      </button>
                    )}

                    {onDelete && (
                      <button
                        type="button"
                        className="remove-item-button"
                        onClick={() => onDelete(invoice)}
                        disabled={deleting}
                        title="Delete invoice"
                        aria-label="Delete invoice"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// DASHBOARD

function Dashboard() {
  const [invoiceList, setInvoiceList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/invoices");
      setInvoiceList(data.invoices || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalAmount = invoiceList.reduce(
    (sum, invoice) => sum + Number(invoice.total || 0),
    0
  );

  const totalGST = invoiceList.reduce(
    (sum, invoice) =>
      sum +
      Number(invoice.cgst || 0) +
      Number(invoice.sgst || 0) +
      Number(invoice.igst || 0),
    0
  );

  const latestInvoice = invoiceList.length
    ? Number(invoiceList[0].total || 0)
    : 0;

  const stats = [
    {
      title: "Invoices Loaded",
      amount: invoiceList.length,
      icon: FileText,
      note: "Latest 20 invoices"
    },
    {
      title: "Total Invoiced Value",
      amount: money(totalAmount),
      icon: IndianRupee,
      note: "Latest 20 invoices"
    },
    {
      title: "Latest Invoice",
      amount: money(latestInvoice),
      icon: ReceiptText,
      note: "Most recent invoice"
    },
    {
      title: "GST Collected",
      amount: money(totalGST),
      icon: CircleCheck,
      note: "GST on latest 20 invoices"
    }
  ];

  return (
    <>
      <div className="welcome-row">
        <div>
          <h2>Welcome back! 👋</h2>
          <p>Here's what's happening with your business today.</p>
        </div>

        <NavLink to="/create-invoice" className="primary-button">
          <FilePlus2 size={18} />
          Create Invoice
        </NavLink>
      </div>

      {loading && (
        <div className="loading-panel">
          <RefreshCw size={20} className="spin-icon" />
          <p>Loading dashboard information...</p>
        </div>
      )}

      {error && (
        <div className="error-state">
          <div className="form-alert error-alert">{error}</div>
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
                <h3>Recent Invoices</h3>
                <p>Your latest saved invoices.</p>
              </div>

              <NavLink to="/invoice-history" className="view-link">
                View all <ArrowUpRight size={15} />
              </NavLink>
            </div>

            {invoiceList.length === 0 ? (
              <div className="empty-state">
                <FileText size={28} />
                <p>No invoices yet. Create your first invoice!</p>
              </div>
            ) : (
              <InvoiceTable data={invoiceList.slice(0, 4)} />
            )}
          </section>
        </>
      )}
    </>
  );
}

// CREATE AND EDIT INVOICE

function CreateInvoice() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);

  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [placeOfSupply, setPlaceOfSupply] = useState("Karnataka");

  const [gstRate, setGstRate] = useState(18);
  const [isInterstate, setIsInterstate] = useState(false);

  const [items, setItems] = useState([
    { description: "", quantity: 1, unitPrice: 0 }
  ]);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditing);
  const [error, setError] = useState("");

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

      const invoice = data.invoice;

      setClientName(invoice.client_name || "");
      setClientEmail(invoice.client_email || "");
      setClientAddress(invoice.client_address || "");
      setPlaceOfSupply(invoice.place_of_supply || "Karnataka");
      setGstRate(Number(invoice.gst_rate || 0));
      setIsInterstate(Number(invoice.igst || 0) > 0);

      setItems(
        Array.isArray(invoice.items) && invoice.items.length
          ? invoice.items.map((item) => ({
              description: item.description || "",
              quantity: Number(item.quantity),
              unitPrice: Number(item.unitPrice)
            }))
          : [{ description: "", quantity: 1, unitPrice: 0 }]
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setInitialLoading(false);
    }
  }, [id, isEditing]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const subtotal = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.quantity) || 0) *
      (Number(item.unitPrice) || 0),
    0
  );

  const totalGST = subtotal * Number(gstRate) / 100;

  const cgst = isInterstate ? 0 : totalGST / 2;
  const sgst = isInterstate ? 0 : totalGST / 2;
  const igst = isInterstate ? totalGST : 0;

  const total = subtotal + totalGST;

  const updateItem = (index, field, value) => {
    setItems((currentItems) =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const addItem = () => {
    setItems((currentItems) => [
      ...currentItems,
      { description: "", quantity: 1, unitPrice: 0 }
    ]);
  };

  const removeItem = (index) => {
    if (items.length === 1) return;

    setItems((currentItems) =>
      currentItems.filter((_, itemIndex) => itemIndex !== index)
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (initialLoading || loading) return;

    if (!clientName.trim()) {
      setError("Please enter the customer name.");
      return;
    }

    if (
      items.some(
        (item) =>
          !item.description.trim() ||
          !Number.isSafeInteger(Number(item.quantity)) ||
          Number(item.quantity) <= 0 ||
          !Number.isFinite(Number(item.unitPrice)) ||
          Number(item.unitPrice) <= 0
      )
    ) {
      setError(
        "Please check every item. Description, quantity and unit price are required."
      );
      return;
    }

    const invoiceData = {
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientAddress: clientAddress.trim(),
      placeOfSupply,
      items: items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice)
      })),
      gstRate: Number(gstRate),
      isInterstate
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
          body: JSON.stringify(invoiceData)
        }
      );

      if (!data.success || !data.invoice || !data.invoice.id) {
        throw new Error(data.message || "Invoice ID was not returned.");
      }

      navigate(`/invoice/${data.invoice.id}`);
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

  if (isEditing && error && !clientName) {
    return (
      <section className="content-card page-card">
        <div className="form-alert error-alert">{error}</div>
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
          <p>Enter customer details and add products or services.</p>
        </div>
      </div>

      {error && (
        <div className="form-alert error-alert" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <fieldset className="invoice-fieldset" disabled={loading}>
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
                  required
                />
              </label>

              <label className="form-field">
                Email Address
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="customer@example.com"
                />
              </label>

              <label className="form-field full-width">
                Customer Address
                <textarea
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  placeholder="Enter complete customer address"
                  rows="3"
                />
              </label>

              <label className="form-field">
                Place of Supply
                <input
                  type="text"
                  value={placeOfSupply}
                  onChange={(e) => setPlaceOfSupply(e.target.value)}
                  placeholder="Example: Karnataka"
                />
              </label>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-heading">
              <div>
                <h3>Invoice Items</h3>
                <p>Add the products or services for this invoice.</p>
              </div>

              <button
                type="button"
                className="secondary-button"
                onClick={addItem}
              >
                <Plus size={16} /> Add Item
              </button>
            </div>

            {items.map((item, index) => (
              <div className="invoice-item-row" key={index}>
                <label className="form-field item-description">
                  Description
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) =>
                      updateItem(index, "description", e.target.value)
                    }
                    placeholder="Product or service name"
                    required
                  />
                </label>

                <label className="form-field item-quantity">
                  Quantity
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, "quantity", e.target.value)
                    }
                    required
                  />
                </label>

                <label className="form-field item-price">
                  Unit Price (₹)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateItem(index, "unitPrice", e.target.value)
                    }
                    required
                  />
                </label>

                <button
                  type="button"
                  className="remove-item-button"
                  onClick={() => removeItem(index)}
                  disabled={items.length === 1}
                  aria-label="Remove item"
                  title="Remove item"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>

          <div className="form-section">
            <h3>GST Details</h3>

            <div className="form-grid">
              <label className="form-field">
                GST Rate
                <select
                  value={gstRate}
                  onChange={(e) => setGstRate(Number(e.target.value))}
                >
                  <option value="0">0%</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                  <option value="28">28%</option>
                </select>
              </label>

              <label className="form-field">
                Supply Type
                <select
                  value={isInterstate ? "interstate" : "local"}
                  onChange={(e) =>
                    setIsInterstate(e.target.value === "interstate")
                  }
                >
                  <option value="local">Within State (CGST + SGST)</option>
                  <option value="interstate">Outside State (IGST)</option>
                </select>
              </label>
            </div>
          </div>
        </fieldset>

        <div className="invoice-total-panel">
          <h3>Invoice Summary</h3>

          <div className="total-line">
            <span>Subtotal</span>
            <strong>{money(subtotal)}</strong>
          </div>

          {isInterstate ? (
            <div className="total-line">
              <span>IGST ({gstRate}%)</span>
              <strong>{money(igst)}</strong>
            </div>
          ) : (
            <>
              <div className="total-line">
                <span>CGST ({Number(gstRate) / 2}%)</span>
                <strong>{money(cgst)}</strong>
              </div>

              <div className="total-line">
                <span>SGST ({Number(gstRate) / 2}%)</span>
                <strong>{money(sgst)}</strong>
              </div>
            </>
          )}

          <div className="total-line grand-total">
            <span>Total Amount</span>
            <strong>{money(total)}</strong>
          </div>
        </div>

        <div className="form-actions">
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

// INVOICE PREVIEW AND PDF DOWNLOAD

function InvoicePreview() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
    loadInvoice();
  }, [loadInvoice]);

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
        <div className="form-alert error-alert">
          {error || "Invoice not found."}
        </div>

        <RetryButton onClick={loadInvoice} loading={loading} />

        <button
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

  const downloadPDF = () => {
    const previousTitle = document.title;
    document.title = `QuickBill-${invoice.invoice_number}`;
    window.print();
    document.title = previousTitle;
  };

  return (
    <section className="invoice-preview-page">
      <div className="preview-toolbar no-print">
        <button
          className="secondary-button"
          onClick={() => navigate("/invoice-history")}
        >
          <ArrowLeft size={16} />
          Invoice History
        </button>

        <button className="primary-button" onClick={downloadPDF}>
          <Download size={18} />
          Download PDF
        </button>
      </div>

      <article className="invoice-paper">
        <div className="invoice-paper-top">
          <div>
            <div className="invoice-brand">
              Quick<span>Bill</span>
            </div>
            <p className="invoice-tagline">
              Simple billing. Smarter business.
            </p>
          </div>

          <div className="invoice-heading">
            <h1>TAX INVOICE</h1>
            <p>Original for recipient</p>
          </div>
        </div>

        <div className="invoice-meta-grid">
          <div>
            <span className="invoice-label">Invoice Number</span>
            <strong>{invoice.invoice_number}</strong>
          </div>

          <div>
            <span className="invoice-label">Invoice Date</span>
            <strong>{formatDate(invoice.created_at)}</strong>
          </div>

          <div>
            <span className="invoice-label">Financial Year</span>
            <strong>{invoice.financial_year || "—"}</strong>
          </div>
        </div>

        <div className="invoice-parties">
          <div className="invoice-party">
            <span className="invoice-label">BILL TO</span>
            <h3>{invoice.client_name}</h3>

            {invoice.client_email && <p>{invoice.client_email}</p>}
            {invoice.client_address && <p>{invoice.client_address}</p>}
          </div>

          <div className="invoice-party">
            <span className="invoice-label">SUPPLY DETAILS</span>
            <h3>Place of Supply</h3>
            <p>{invoice.place_of_supply || "—"}</p>
          </div>
        </div>

        <div className="invoice-items-table">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Description</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Unit Price</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>

            <tbody>
              {items.map((item, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{item.description}</td>
                  <td className="text-right">{item.quantity}</td>
                  <td className="text-right">{money(item.unitPrice)}</td>
                  <td className="text-right">
                    {money(
                      Number(item.quantity) * Number(item.unitPrice)
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="invoice-summary">
          <div className="invoice-summary-line">
            <span>Subtotal</span>
            <strong>{money(subtotal)}</strong>
          </div>

          {igst > 0 ? (
            <div className="invoice-summary-line">
              <span>IGST ({gstRate}%)</span>
              <strong>{money(igst)}</strong>
            </div>
          ) : (
            <>
              <div className="invoice-summary-line">
                <span>CGST ({gstRate / 2}%)</span>
                <strong>{money(cgst)}</strong>
              </div>

              <div className="invoice-summary-line">
                <span>SGST ({gstRate / 2}%)</span>
                <strong>{money(sgst)}</strong>
              </div>
            </>
          )}

          <div className="invoice-summary-line invoice-grand-total">
            <span>Total Amount</span>
            <strong>{money(total)}</strong>
          </div>
        </div>

        <div className="invoice-note">
          <strong>Thank you for your business!</strong>
          <p>This is a computer-generated invoice.</p>
        </div>
      </article>
    </section>
  );
}

// INVOICE HISTORY WITH SEARCH, EDIT AND DELETE

function InvoiceHistory() {
  const navigate = useNavigate();

  const [invoiceList, setInvoiceList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/invoices");
      setInvoiceList(data.invoices || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const handleDelete = async (invoice) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete invoice ${invoice.invoice_number} for ${invoice.client_name}?\n\nThis action cannot be undone.`
    );

    if (!confirmed || deleting) return;

    try {
      setDeleting(true);
      setError("");

      const data = await apiRequest(`/api/invoices/${invoice.id}`, {
        method: "DELETE"
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to delete invoice.");
      }

      setInvoiceList((currentInvoices) =>
        currentInvoices.filter((item) => item.id !== invoice.id)
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const filteredInvoices = invoiceList.filter((invoice) => {
    const search = searchTerm.toLowerCase();

    return (
      String(invoice.invoice_number || invoice.id)
        .toLowerCase()
        .includes(search) ||
      String(invoice.client_name || invoice.client || "")
        .toLowerCase()
        .includes(search)
    );
  });

  return (
    <section className="content-card page-card">
      <div className="section-heading">
        <div>
          <h3>Invoice History</h3>
          <p>View, search and manage your saved business invoices.</p>
        </div>
      </div>

      <div className="history-search">
        <Search size={19} />

        <input
          type="text"
          placeholder="Search by invoice number or customer name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {error && (
        <div className="form-alert error-alert" role="alert">
          {error}
        </div>
      )}

      {loading && (
        <div className="loading-panel">
          <RefreshCw size={20} className="spin-icon" />
          <p>Loading invoices...</p>
        </div>
      )}

      {!loading && error && (
        <RetryButton onClick={loadInvoices} loading={loading} />
      )}

      {deleting && <p className="deleting-message">Deleting invoice...</p>}

      {!loading && !error && invoiceList.length === 0 && (
        <div className="empty-state">
          <FileText size={28} />
          <p>No invoices found. Create your first invoice!</p>
        </div>
      )}

      {!loading && invoiceList.length > 0 && (
        <>
          {filteredInvoices.length > 0 ? (
            <InvoiceTable
              data={filteredInvoices}
              deleting={deleting}
              onDelete={handleDelete}
              onEdit={(invoice) =>
                navigate(`/edit-invoice/${invoice.id}`)
              }
            />
          ) : (
            <div className="empty-state">
              <Search size={25} />
              <p>No matching invoices found.</p>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// MAIN APPLICATION LAYOUT

function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-layout">
      {menuOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label="Close menu"
        />
      )}

      <div className={menuOpen ? "sidebar-wrap menu-open" : "sidebar-wrap"}>
        <button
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
                  subtitle="Overview of your business"
                  openMenu={() => setMenuOpen(true)}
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
                  subtitle="Prepare a new GST invoice"
                  openMenu={() => setMenuOpen(true)}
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
                  subtitle="Update your existing GST invoice"
                  openMenu={() => setMenuOpen(true)}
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
                  subtitle="Review, print or download your invoice"
                  openMenu={() => setMenuOpen(true)}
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
                  subtitle="Your recent business transactions"
                  openMenu={() => setMenuOpen(true)}
                />
                <InvoiceHistory />
              </>
            }
          />
        </Routes>

        <footer className="footer">
          © 2026 QuickBill SaaS. Built for Indian businesses.
          <span>INR ₹ · Financial Year 2026–27</span>
        </footer>
      </main>
    </div>
  );
}

// MAIN APP AND BACKEND STATUS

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
    checkBackend();
  }, [checkBackend]);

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

      <AppLayout />
    </BrowserRouter>
  );
}
