import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, Search, Bell } from "lucide-react";

export default function Header({ title, subtitle, openMenu, backendStatus }) {
  const navigate = useNavigate();
  const [showStatusTip, setShowStatusTip] = useState(false);

  const statusText =
    backendStatus === "connected"
      ? "Backend API and SQLite database are connected."
      : backendStatus === "checking"
        ? "Checking backend connection status..."
        : "Backend is disconnected. Ensure the Node server is running.";

  return (
    <header className="topbar">
      <button
        type="button"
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
        <button
          type="button"
          className="icon-button"
          aria-label="Search invoices"
          title="Search invoices"
          onClick={() => navigate("/invoice-history")}
        >
          <Search size={19} />
        </button>

        <div className="popover-anchor">
          <button
            type="button"
            className="icon-button notification"
            aria-label="System status notifications"
            aria-expanded={showStatusTip}
            onClick={() => setShowStatusTip((open) => !open)}
          >
            <Bell size={19} />
            <span />
          </button>

          {showStatusTip && (
            <div className="header-popover" role="status">
              <strong>Workspace Status</strong>
              <p>{statusText}</p>
              <button
                type="button"
                className="popover-close"
                onClick={() => setShowStatusTip(false)}
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        <div className="header-avatar" aria-hidden="true">QB</div>
      </div>
    </header>
  );
}
