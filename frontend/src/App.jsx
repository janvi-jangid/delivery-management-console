import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Login from "./pages/auth/Login";
import OrderDetailsDialog from "./components/OrderDetailsDialog";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const money = (value) => `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const statusLabel = (status) => status?.replaceAll("_", " ") || "—";
const riderIcon = new L.DivIcon({
  className: "rider-marker",
  html: "<span>🚴</span>",
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

function Console({ session, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [stores, setStores] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selectedRiderId, setSelectedRiderId] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    storeId: "",
    customerName: "",
    customerAddress: "",
    customerLat: "21.1458",
    customerLng: "79.0882",
    amount: "",
  });

  const client = useMemo(() => axios.create({
    baseURL: API,
    headers: { Authorization: `Bearer ${session.token}` },
  }), [session.token]);

  const refresh = useCallback(async () => {
    try {
      const params = {
        ...(status ? { status } : {}),
        ...(search ? { search } : {}),
        ...(selectedRiderId ? { riderId: selectedRiderId } : {}),
      };
      const [orderResult, storeResult, statsResult] = await Promise.all([
        client.get("/api/orders", { params }),
        client.get("/api/stores"),
        session.user.role === "ADMIN"
          ? client.get("/api/orders/stats")
          : Promise.resolve({ data: { data: null } }),
      ]);
      setOrders(orderResult.data.data);
      setStores(storeResult.data.data);
      setStats(statsResult.data.data);
      setForm((current) => ({
        ...current,
        storeId: current.storeId || storeResult.data.data[0]?.id || "",
      }));
    } catch (error) {
      if (error.response?.status === 401) onLogout();
      else setNotice(error.response?.data?.message || "Could not refresh delivery data.");
    }
  }, [client, onLogout, search, selectedRiderId, session.user.role, status]);

  useEffect(() => {
    const initial = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 2000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [refresh]);

  async function updateOrder(id, nextStatus) {
    setBusy(true);
    setNotice("");
    try {
      await client.patch(`/api/orders/${id}/status`, { status: nextStatus });
      await refresh();
      setNotice(nextStatus === "ACCEPTED"
        ? "Order accepted and nearest eligible rider assigned."
        : `Order ${statusLabel(nextStatus).toLowerCase()}.`);
    } catch (error) {
      setNotice(error.response?.data?.message || "Could not update this order.");
    } finally {
      setBusy(false);
    }
  }

  async function createOrder(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await client.post("/api/orders", {
        ...form,
        customerLat: Number(form.customerLat),
        customerLng: Number(form.customerLng),
        amount: Number(form.amount),
      });
      setShowCreate(false);
      setForm((current) => ({ ...current, customerName: "", customerAddress: "", amount: "" }));
      await refresh();
      setNotice("Order created.");
    } catch (error) {
      setNotice(error.response?.data?.message || "Could not create order.");
    } finally {
      setBusy(false);
    }
  }

  const counts = stats?.byStatus || {};
  const metrics = [
    ["Total orders", stats?.total ?? "—"],
    ["Pending", counts.PLACED ?? 0],
    ["Active deliveries", (counts.RIDER_ASSIGNED || 0) + (counts.PICKED_UP || 0)],
    ["Completed", counts.DELIVERED ?? 0],
    ["Cancelled", counts.CANCELLED ?? 0],
  ];
  const visibleRiders = stats?.riders || [...new Map(
    orders.map((order) => order.assignedRider).filter(Boolean).map((rider) => [rider.id, rider]),
  ).values()];

  return (
    <main className="console-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">B</span>
          <div><b>BERAM</b><small>DELIVERY OPERATIONS</small></div>
        </div>
        <div className="top-actions">
          <span className="live-dot">Live · 2 sec refresh</span>
          <span className="user-name">{session.user.name}<small>{session.user.role}</small></span>
          <button className="btn btn-light" onClick={onLogout}>Sign out</button>
        </div>
      </header>

      <div className="content">
        <div className="page-heading">
          <div>
            <p className="eyebrow">OPERATIONS OVERVIEW</p>
            <h1>Delivery console</h1>
            <p className="muted">Monitor orders, riders, and active deliveries across your stores.</p>
          </div>
          {session.user.role === "ADMIN" && (
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>＋ Create order</button>
          )}
        </div>

        {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")}>×</button></div>}
        {session.user.role === "ADMIN" && (
          <section className="metrics">
            {metrics.map(([title, value], index) => (
              <article className="metric" key={title}>
                <span className={`metric-mark mark-${index}`} />
                <p>{title}</p><strong>{value}</strong><small>Live database total</small>
              </article>
            ))}
          </section>
        )}

        <section className="workspace-grid">
          <article className="panel map-panel">
            <div className="panel-heading">
              <div><h2>Live rider map</h2><p className="muted">Active delivery locations · Nagpur</p></div>
              <span className="live-tag">● LIVE</span>
            </div>
            <MapContainer center={[21.1458, 79.0882]} zoom={12} scrollWheelZoom className="delivery-map">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {visibleRiders.map((rider) => {
                const riderOrders = orders.filter((order) => order.assignedRiderId === rider.id);
                return (
                  <Marker key={rider.id} position={[rider.currentLat, rider.currentLng]} icon={riderIcon}>
                    <Popup>
                      <b>{rider.user.name}</b><br />{rider._count?.assignedOrders ?? riderOrders.length} active orders
                      {riderOrders.length > 0 && <ul className="popup-orders">{riderOrders.map((order) => <li key={order.id}>{order.orderNumber} · {statusLabel(order.status)}</li>)}</ul>}
                    </Popup>
                  </Marker>
                );
              })}
              {stores.map((store) => (
                <Marker key={store.id} position={[store.latitude, store.longitude]}>
                  <Popup><b>{store.name}</b><br />Store</Popup>
                </Marker>
              ))}
              {orders.filter((order) => order.assignedRider && ["RIDER_ASSIGNED", "PICKED_UP"].includes(order.status)).map((order) => (
                <Fragment key={order.id}>
                  <Marker position={[order.customerLat, order.customerLng]}>
                    <Popup><b>{order.orderNumber}</b><br />{order.customerAddress}</Popup>
                  </Marker>
                  <Polyline
                    positions={order.status === "RIDER_ASSIGNED"
                      ? [[order.assignedRider.currentLat, order.assignedRider.currentLng], [order.store.latitude, order.store.longitude]]
                      : [[order.store.latitude, order.store.longitude], [order.customerLat, order.customerLng]]}
                    pathOptions={{ color: "#e99a24", weight: 3, dashArray: "6 8" }}
                  />
                </Fragment>
              ))}
            </MapContainer>
            <div className="map-legend"><span>🚴 Rider</span><span>📍 Store</span><span>Delivery locations refresh automatically</span></div>
          </article>

          {session.user.role === "ADMIN" && (
            <article className="panel rider-panel">
              <div className="panel-heading"><div><h2>Rider overview</h2><p className="muted">Select a rider to filter assigned orders</p></div></div>
              <div className="rider-list">
                {stats?.riders?.map((rider) => (
                  <button
                    className={`rider-row rider-select ${selectedRiderId === rider.id ? "selected" : ""}`}
                    key={rider.id}
                    onClick={() => setSelectedRiderId(selectedRiderId === rider.id ? "" : rider.id)}
                  >
                    <span className="avatar">{rider.user.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span>
                    <span className="rider-info"><b>{rider.user.name}</b><small>{rider._count.assignedOrders} / 2 active orders</small></span>
                    <span className={`availability ${!rider.user.isActive ? "offline" : rider._count.assignedOrders < 2 ? "available" : "busy"}`}>
                      {!rider.user.isActive ? "Inactive" : rider._count.assignedOrders < 2 ? "Available" : "At capacity"}
                    </span>
                  </button>
                ))}
              </div>
            </article>
          )}
        </section>

        <section className="panel orders-panel">
          <div className="panel-heading orders-head">
            <div>
              <h2>{session.user.role === "ADMIN" ? "Recent orders" : "My assigned deliveries"}</h2>
              <p className="muted">Search and track delivery status{selectedRiderId ? " · rider filter active" : ""}</p>
            </div>
            <div className="filters">
              <input aria-label="Search orders" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order or customer" />
              <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All statuses</option>
                {["PLACED", "ACCEPTED", "RIDER_ASSIGNED", "PICKED_UP", "DELIVERED", "CANCELLED"].map((item) => (
                  <option key={item} value={item}>{statusLabel(item)}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Customer</th><th>Store</th><th>Amount</th><th>Rider</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><button className="order-link" onClick={() => setSelectedOrderId(order.id)}>{order.orderNumber}</button><small>{new Date(order.createdAt).toLocaleString()}</small></td>
                    <td>{order.customerName}<small>{order.customerAddress}</small></td>
                    <td>{order.store.name}</td><td>{money(order.amount)}</td>
                    <td>{order.assignedRider?.user?.name || "—"}</td>
                    <td><span className={`status status-${order.status.toLowerCase()}`}>{statusLabel(order.status)}</span></td>
                    <td>
                      {session.user.role === "ADMIN" ? (
                        <div className="row-actions">
                          {order.status === "PLACED" && <button disabled={busy} className="text-btn" onClick={() => updateOrder(order.id, "ACCEPTED")}>Accept</button>}
                          {["PLACED", "ACCEPTED"].includes(order.status) && <button disabled={busy} className="text-btn danger" onClick={() => updateOrder(order.id, "CANCELLED")}>Cancel</button>}
                          {!['PLACED', 'ACCEPTED'].includes(order.status) && <span className="muted">Auto tracking</span>}
                        </div>
                      ) : ["ACCEPTED", "RIDER_ASSIGNED", "PICKED_UP"].includes(order.status) ? <span className="muted">Auto tracking</span> : "—"}
                    </td>
                  </tr>
                ))}
                {!orders.length && <tr><td colSpan="7" className="empty">No orders match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {selectedOrderId && <OrderDetailsDialog orderId={selectedOrderId} token={session.token} onClose={() => setSelectedOrderId("")} />}
      {showCreate && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setShowCreate(false)}>
          <form className="modal" onSubmit={createOrder}>
            <div className="panel-heading">
              <div><h2>Create delivery order</h2><p className="muted">Customer coordinates set the delivery destination.</p></div>
              <button type="button" className="close-btn" onClick={() => setShowCreate(false)}>×</button>
            </div>
            <label>Store<select required value={form.storeId} onChange={(event) => setForm({ ...form, storeId: event.target.value })}>{stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</select></label>
            <label>Customer name<input required value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} /></label>
            <label>Delivery address<input required value={form.customerAddress} onChange={(event) => setForm({ ...form, customerAddress: event.target.value })} /></label>
            <div className="form-row">
              <label>Latitude<input type="number" step="any" required value={form.customerLat} onChange={(event) => setForm({ ...form, customerLat: event.target.value })} /></label>
              <label>Longitude<input type="number" step="any" required value={form.customerLng} onChange={(event) => setForm({ ...form, customerLng: event.target.value })} /></label>
            </div>
            <label>Order amount (₹)<input type="number" min="1" step="0.01" required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
            <button disabled={busy} className="btn btn-primary modal-submit">{busy ? "Saving…" : "Create order"}</button>
          </form>
        </div>
      )}
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem("beram-session")); }
    catch { return null; }
  });
  function login(data) {
    setSession(data);
    localStorage.setItem("beram-session", JSON.stringify(data));
  }
  const logout = useCallback(() => {
    setSession(null);
    localStorage.removeItem("beram-session");
  }, []);
  return session?.token ? <Console session={session} onLogout={logout} /> : <Login onLogin={login} />;
}
