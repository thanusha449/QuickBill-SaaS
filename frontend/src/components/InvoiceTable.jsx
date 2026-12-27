import { NavLink } from "react-router-dom";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { formatINR, formatDate } from "../utils/formatters";

export default function InvoiceTable({
  data,
  onDelete,
  onEdit,
  deletingId = null
}) {
  const showActions = Boolean(onDelete || onEdit);

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>INVOICE NO.</th>
            <th>CUSTOMER</th>
            <th>DATE</th>
            <th>SUPPLY</th>
            <th className="text-right">TOTAL (INR)</th>
            <th>ACTIONS</th>
          </tr>
        </thead>

        <tbody>
          {data.map((invoice) => {
            const invoiceNumber = invoice.invoice_number || invoice.invoiceNumber || invoice.id;
            const clientName = invoice.client_name || invoice.clientName || "—";
            const isInterstate =
              invoice.supply_type === "inter_state" ||
              invoice.is_interstate === true ||
              Number(invoice.igst || 0) > 0;
            const isDeletingThis = deletingId === invoice.id;

            return (
              <tr key={invoice.id || invoiceNumber}>
                <td className="invoice-id">
                  <NavLink
                    to={`/invoice/${invoice.id}`}
                    className="invoice-table-link"
                  >
                    {invoiceNumber}
                  </NavLink>
                </td>

                <td>{clientName}</td>
                <td>{formatDate(invoice.created_at)}</td>

                <td>
                  <span className={`supply-pill ${isInterstate ? "inter" : "intra"}`}>
                    {isInterstate ? "IGST" : "CGST + SGST"}
                  </span>
                </td>

                <td className="amount text-right">
                  {formatINR(invoice.total)}
                </td>

                <td>
                  <div className="table-actions">
                    <NavLink
                      to={`/invoice/${invoice.id}`}
                      className="action-icon-button view-action-button"
                      title={`View ${invoiceNumber}`}
                      aria-label={`View invoice ${invoiceNumber}`}
                    >
                      <Eye size={16} />
                    </NavLink>

                    {showActions && onEdit && (
                      <button
                        type="button"
                        className="action-icon-button edit-action-button"
                        onClick={() => onEdit(invoice)}
                        disabled={deletingId !== null}
                        title={`Edit ${invoiceNumber}`}
                        aria-label={`Edit invoice ${invoiceNumber}`}
                      >
                        <Pencil size={16} />
                      </button>
                    )}

                    {showActions && onDelete && (
                      <button
                        type="button"
                        className="remove-item-button table-action-btn"
                        onClick={() => onDelete(invoice)}
                        disabled={deletingId !== null}
                        title={`Delete ${invoiceNumber}`}
                        aria-label={`Delete invoice ${invoiceNumber}`}
                      >
                        <Trash2 size={16} />
                        {isDeletingThis && <span className="sr-only">Deleting...</span>}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
