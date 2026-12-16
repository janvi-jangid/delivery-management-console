import { useEffect, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const display = (value) => value == null ? "—" : value;

export default function OrderDetailsDialog({ orderId, token, onClose }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${API}/api/orders/${orderId}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(({ data }) => setOrder(data.data))
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause.response?.data?.message || "Could not load order details.");
      });
    return () => controller.abort();
  }, [orderId, token]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
        <div className="panel-heading">
          <div><p className="eyebrow">DELIVERY DETAILS</p><h2 id="order-detail-title">{order?.orderNumber || "Order details"}</h2></div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close details">×</button>
        </div>
        {!order && !error && <p className="muted">Loading order…</p>}
        {error && <p className="detail-error" role="alert">{error}</p>}
        {order && <dl className="detail-list">
          <div><dt>Status</dt><dd><span className={`status status-${order.status.toLowerCase()}`}>{order.status.replaceAll("_", " ")}</span></dd></div>
          <div><dt>Customer</dt><dd>{display(order.customerName)}</dd></div>
          <div><dt>Delivery address</dt><dd>{display(order.customerAddress)}</dd></div>
          <div><dt>Customer coordinates</dt><dd>{order.customerLat}, {order.customerLng}</dd></div>
          <div><dt>Store</dt><dd>{order.store.name} · {order.store.address}</dd></div>
          <div><dt>Amount</dt><dd>₹{Number(order.amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</dd></div>
          <div><dt>Assigned rider</dt><dd>{order.assignedRider?.user?.name || "Not assigned"}</dd></div>
          <div><dt>Order created</dt><dd>{new Date(order.createdAt).toLocaleString()}</dd></div>
          {order.cancellationReason && <div><dt>Cancellation reason</dt><dd>{order.cancellationReason}</dd></div>}
        </dl>}
      </section>
    </div>
  );
}
