import { NavLink } from "react-router-dom";
import { FileQuestion, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <section className="content-card page-card empty-state">
      <FileQuestion size={36} />
      <h3>Page not found</h3>
      <p>The page you requested does not exist in QuickBill SaaS.</p>
      <NavLink to="/" className="primary-button">
        <ArrowLeft size={16} />
        Back to Dashboard
      </NavLink>
    </section>
  );
}
