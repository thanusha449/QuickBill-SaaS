
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FilePlus2,
  ReceiptText,
  Bell,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  IndianRupee,
  FileText,
  Clock3,
  CircleCheck,
  Menu,
  X
} from "lucide-react";
import { useState, useEffect } from "react";
import "./App.css";

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);

const invoices = [
  { id: "INV/26-27/001", client: "ABC Technologies", date: "03 Dec 2026", amount: 25000, status: "Paid" },
  { id: "INV/26-27/002", client: "Bright Solutions", date: "02 Dec 2026", amount: 18500, status: "Pending" },
  { id: "INV/26-27/003", client: "Sharma Enterprises", date: "01 Dec 2026", amount: 32000, status: "Paid" },
  { id: "INV/26-27/004", client: "Green Leaf Stores", date: "30 Nov 2026", amount: 12000, status: "Overdue" }
];

function Sidebar({ closeMenu }) {
  const links = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/create-invoice", label: "Create Invoice", icon: FilePlus2 },
    { to: "/invoice-history", label: "Invoice History", icon: ReceiptText }
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><IndianRupee size={23} /></div>
        <span>Quick<span className="green-text">Bill</span></span>
      </div>

      <div className="menu-label">WORKSPACE</div>

      <nav className="nav-menu">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={closeMenu}
            className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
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

function Header({ title, subtitle, openMenu }) {
  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={openMenu} aria-label="Open menu">
        <Menu size={22} />
      </button>
      <div className="page-heading">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="header-actions">
        <button className="icon-button" aria-label="Search"><Search size={19} /></button>
        <button className="icon-button notification" aria-label="Notifications">
          <Bell size={19} />
          <span />
        </button>
        <div className="header-avatar">QB</div>
      </div>
    </header>
  );
}

function Dashboard() {
  const stats = [
    { title: "Total Revenue", amount: money(245000), change: "+12.5%", icon: IndianRupee, trend: "up", note: "vs last month" },
    { title: "Total Invoices", amount: "48", change: "+8.2%", icon: FileText, trend: "up", note: "vs last month" },
    { title: "Paid Amount", amount: money(180000), change: "+10.4%", icon: CircleCheck, trend: "up", note: "vs last month" },
    { title: "Pending Amount", amount: money(65000), change: "Needs attention", icon: Clock3, trend: "down", note: "outstanding payments" }
  ];

  return (
    <>
      <div className="welcome-row">
        <div>
          <h2>Welcome back! 👋</h2>
          <p>Here's what's happening with your business today.</p>
        </div>
        <NavLink to="/create-invoice" className="primary-button">
          <FilePlus2 size={18} /> Create Invoice
        </NavLink>
      </div>

      <section className="stats-grid">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div className="stat-card" key={item.title}>
              <div className="stat-top">
                <span>{item.title}</span>
                <div className="stat-icon"><Icon size={20} /></div>
              </div>
              <h2>{item.amount}</h2>
              <div className="stat-footer">
                <span className={item.trend === "up" ? "trend up" : "trend neutral"}>
                  {item.trend === "up" ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                  {item.change}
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
            <p>A quick look at your latest transactions.</p>
          </div>
          <NavLink to="/invoice-history" className="view-link">View all <ArrowUpRight size={15} /></NavLink>
        </div>
        <InvoiceTable data={invoices.slice(0, 4)} />
      </section>
    </>
  );
}

function InvoiceTable({ data }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>INVOICE ID</th>
            <th>CLIENT</th>
            <th>DATE</th>
            <th>AMOUNT</th>
            <th>STATUS</th>
          </tr>
        </thead>
        <tbody>
          {data.map((invoice) => (
            <tr key={invoice.id}>
              <td className="invoice-id">{invoice.id}</td>
              <td>{invoice.client}</td>
              <td>{invoice.date}</td>
              <td className="amount">{money(invoice.amount)}</td>
              <td><span className={`status ${invoice.status.toLowerCase()}`}>{invoice.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CreateInvoice() {
  return (
    <section className="content-card page-card">
      <div className="section-heading">
        <div>
          <h3>Create New Invoice</h3>
          <p>Enter your invoice details. Full functionality will be added in a later milestone.</p>
        </div>
      </div>
      <div className="placeholder-panel">
        <div className="large-placeholder-icon"><FilePlus2 size={30} /></div>
        <h2>Invoice Creation</h2>
        <p>This page is ready for the customer details, line items and GST invoice form.</p>
        <span className="coming-soon">UI SKELETON – WEEK 1</span>
      </div>
    </section>
  );
}

function InvoiceHistory() {
  return (
    <section className="content-card page-card">
      <div className="section-heading">
        <div>
          <h3>Invoice History</h3>
          <p>View and manage your business invoices.</p>
        </div>
      </div>
      <InvoiceTable data={invoices} />
    </section>
  );
}

function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-layout">
      {menuOpen && <button className="mobile-overlay" onClick={() => setMenuOpen(false)} aria-label="Close menu" />}
      <div className={menuOpen ? "sidebar-wrap menu-open" : "sidebar-wrap"}>
        <button className="close-menu" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X /></button>
        <Sidebar closeMenu={() => setMenuOpen(false)} />
      </div>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<><Header title="Dashboard" subtitle="Overview of your business" openMenu={() => setMenuOpen(true)} /><Dashboard /></>} />
          <Route path="/create-invoice" element={<><Header title="Create Invoice" subtitle="Prepare a new GST invoice" openMenu={() => setMenuOpen(true)} /><CreateInvoice /></>} />
          <Route path="/invoice-history" element={<><Header title="Invoice History" subtitle="Your recent business transactions" openMenu={() => setMenuOpen(true)} /><InvoiceHistory /></>} />
        </Routes>
        <footer className="footer">© 2026 QuickBill SaaS. Built for Indian businesses. <span>INR ₹ · Financial Year 2026–27</span></footer>
      </main>
    </div>
  );
}

export default function App() {
  const [backendStatus, setBackendStatus] = useState("Checking...");

  useEffect(() => {
    fetch("/api/health")
      .then((response) => response.json())
      .then((data) => {
        setBackendStatus(data.message);
      })
      .catch(() => {
        setBackendStatus("Backend connection failed");
      });
  }, []);

  return (
    <BrowserRouter>
      <div className="backend-test">
        API Status: {backendStatus}
      </div>
      <AppLayout />
    </BrowserRouter>
  );
}

