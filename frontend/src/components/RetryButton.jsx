import { RefreshCw } from "lucide-react";

export default function RetryButton({ onClick, loading = false, label = "Try Again" }) {
  return (
    <button
      type="button"
      className="secondary-button retry-button"
      onClick={onClick}
      disabled={loading}
    >
      <RefreshCw size={16} className={loading ? "spin-icon" : ""} />
      {loading ? "Retrying..." : label}
    </button>
  );
}
