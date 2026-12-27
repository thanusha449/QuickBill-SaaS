import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FilePlus2,
  ReceiptText,
  IndianRupee
} from "lucide-react";

const NAV_LINKS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/create-invoice", label: "Create Invoice", icon: FilePlus2 },
  { to: "/invoice-history", label: "Invoice History", icon: ReceiptText }
];

export default function Sidebar({ closeMenu }) {
  return (
    <aside className="sidebar">
      <NavLink to="/" className="brand" onClick={closeMenu}>
        <div className="brand-icon">
          <IndianRupee size={23} />
        </div>
        <span>
          Quick<span className="green-text">Bill</span>
        </span>
      </NavLink>

      <div className="menu-label">WORKSPACE</div>

      <nav className="nav-menu" aria-label="Main navigation">
        {NAV_LINKS.map(({ to, label, icon: Icon, end }) => (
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
          <p>Manage GST invoices and save A4 PDF copies via Chrome print.</p>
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
