import { useEffect, useState } from "react";
import { managerRequest } from "./managerApi";
import "./ManagerTools.css";

const today = () => new Date().toISOString().slice(0, 10);
const shiftDay = (day, amount) => {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
};
const money = (value) => "₹" + Number(value || 0).toLocaleString("en-IN");
const dateLabel = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

function useResource(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");
    managerRequest(path)
      .then((result) => { if (mounted) setData(result); })
      .catch((err) => { if (mounted) setError(err.message); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [path, revision]);
  return { data, error, loading, reload: () => setRevision((value) => value + 1) };
}

function Feedback({ loading, error }) {
  if (error) return <p className="mt-error" role="alert">{error}</p>;
  if (loading) return <p className="mt-muted" role="status">Loading…</p>;
  return null;
}

function Heading({ title, description, children }) {
  return <div className="mt-heading"><div><span className="eyebrow">PROPERTY MANAGEMENT</span>
    <h2>{title}</h2><p>{description}</p></div><div className="mt-actions">{children}</div></div>;
}

function Notifications({ onUnreadCount }) {
  const resource = useResource("/api/manager/notifications");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const items = resource.data?.notifications || [];
  useEffect(() => {
    if (resource.data) onUnreadCount(resource.data.unreadCount || 0);
  }, [resource.data, onUnreadCount]);
  async function mark(keys) {
    if (!keys.length) return;
    setBusy(true); setError("");
    try {
      await managerRequest("/api/manager/notifications/read", { method: "POST", body: JSON.stringify({ keys }) });
      resource.reload();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <section className="mt-section">
    <Heading title="Notifications" description="Recent booking, payment, refund and review updates.">
      <button className="mt-button" disabled={busy || !items.some((item) => !item.read)}
        onClick={() => mark(items.filter((item) => !item.read).map((item) => item.key))}>Mark all as read</button>
    </Heading>
    <Feedback loading={resource.loading} error={resource.error || error} />
    {!resource.loading && !items.length && <p className="mt-muted">No recent notifications.</p>}
    <div className="mt-list">{items.map((item) => <article className={"mt-item " + (!item.read ? "mt-unread" : "")} key={item.key}>
      <div><h3>{item.title}</h3><p>{item.detail}</p><small>{dateLabel(item.date)}</small></div>
      {!item.read ? <button className="mt-button" disabled={busy} onClick={() => mark([item.key])}>Mark read</button> : <small>Read</small>}
    </article>)}</div>
  </section>;
}

function GuestReviews() {
  const resource = useResource("/api/manager/reviews");
  const [editing, setEditing] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await managerRequest("/api/manager/reviews/" + encodeURIComponent(editing) + "/reply",
        { method: "PATCH", body: JSON.stringify({ reply }) });
      setEditing(""); setReply(""); resource.reload();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  const reviews = resource.data?.reviews || [];
  return <section className="mt-section">
    <Heading title="Guest reviews" description="Read the latest reviews for your properties and reply to guests." />
    <Feedback loading={resource.loading} error={resource.error || error} />
    {!resource.loading && !reviews.length && <p className="mt-muted">No guest reviews for your properties yet.</p>}
    <div className="mt-list">{reviews.map((review) => <article className="mt-item mt-review" key={review._id}>
      <div><h3>{review.hotelName} · {Number(review.rating).toFixed(1)} ★</h3>
        <small>{review.user?.name || "Guest"} · {dateLabel(review.createdAt)}</small>
        <p>{review.comment}</p>
        {review.managerReply && <p className="mt-reply"><b>Your reply</b> {review.managerReply}</p>}
        {editing === review._id ? <form className="mt-form" onSubmit={save}>
          <label>Reply<textarea required maxLength={1000} value={reply} onChange={(e) => setReply(e.target.value)} /></label>
          <div className="mt-actions"><button className="mt-button" disabled={busy}>Save reply</button>
            <button type="button" className="mt-button" onClick={() => setEditing("")}>Cancel</button></div>
        </form> : <button className="mt-button" onClick={() => { setEditing(review._id); setReply(review.managerReply || ""); }}>
          {review.managerReply ? "Edit reply" : "Reply"}</button>}
      </div>
    </article>)}</div>
  </section>;
}

function RoomCalendar() {
  const [start, setStart] = useState(today);
  const resource = useResource("/api/manager/calendar?start=" + start);
  const days = resource.data?.days || [];
  return <section className="mt-section">
    <Heading title="Room calendar" description="Reserved rooms by property and category over 14 days.">
      <button className="mt-button" onClick={() => setStart(shiftDay(start, -14))}>Previous</button>
      <label className="mt-field">Start date<input type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} /></label>
      <button className="mt-button" onClick={() => setStart(shiftDay(start, 14))}>Next</button>
    </Heading>
    <Feedback loading={resource.loading} error={resource.error} />
    <div className="mt-table-wrap"><table className="mt-table"><thead><tr><th>Property / category</th>
      {days.map((day) => <th key={day}>{new Date(day + "T12:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}</th>)}
    </tr></thead><tbody>{(resource.data?.rows || []).map((row) => <tr key={row.hotel + row.type}>
      <th>{row.hotel} · {row.type}<small>{row.total} rooms in inventory</small></th>
      {row.reserved.map((count, index) => <td key={index} className={count ? "mt-reserved" : ""}>{count}/{row.total}</td>)}
    </tr>)}</tbody></table></div>
    <p className="mt-muted">Cells show reserved / inventory rooms. Pending payments are included. Maintenance and out of service rooms are excluded.</p>
  </section>;
}

function exportCsv(rows) {
  const csv = ["Date,Bookings,Confirmed,Paid revenue,Demo revenue", ...rows.map((row) =>
    [row.date, row.bookings, row.confirmed, row.revenue, row.demoRevenue || 0].join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url; link.download = "smartstay-report.csv"; link.click();
  URL.revokeObjectURL(url);
}

function Reports() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const resource = useResource("/api/manager/reports?" + new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString());
  const report = resource.data;
  return <section className="mt-section">
    <Heading title="Reports" description="Booking activity and paid revenue for your selected dates.">
      <label className="mt-field">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      <label className="mt-field">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      <button className="mt-button" onClick={() => { setFrom(""); setTo(""); }}>All time</button>
      <button className="mt-button" onClick={resource.reload}>Refresh</button>
      <button className="mt-button" disabled={!report || resource.loading || !!resource.error} onClick={() => exportCsv(report.rows)}>Export CSV</button>
      <button className="mt-button" disabled={!report || resource.loading || !!resource.error} onClick={() => window.print()}>Print / PDF</button>
    </Heading>
    <Feedback loading={resource.loading} error={resource.error} />
    {report && !resource.error && <div className="manager-report-print">
      <p>{report.from || "Beginning"} to {report.to || "Latest"}{!report.from && !report.to ? " · All time" : ""}</p>
      <div className="mt-stats">{[["Bookings", report.totals.bookings], ["Confirmed", report.totals.confirmed], ["Paid revenue", money(report.totals.revenue)], ["Demo revenue", money(report.totals.demoRevenue)]]
        .map(([label, value]) => <article className="mt-item" key={label}><div><small>{label}</small><h3>{value}</h3></div></article>)}</div>
      <div className="mt-table-wrap"><table className="mt-table"><thead><tr><th>Date</th><th>Bookings</th><th>Confirmed</th><th>Paid revenue</th><th>Demo revenue</th></tr></thead>
        <tbody>{report.rows.map((row) => <tr key={row.date}><td>{row.date}</td><td>{row.bookings}</td><td>{row.confirmed}</td><td>{money(row.revenue)}</td><td>{money(row.demoRevenue)}</td></tr>)}</tbody>
      </table></div>
      {!report.rows.length && <p className="mt-muted">No bookings found for this manager in the selected dates. Check that the bookings belong to your hotel.</p>}
    </div>}
  </section>;
}

const refundTransitions = {
  "Not requested": ["Requested"], Requested: ["Processing", "Refunded", "Failed"],
  Processing: ["Refunded", "Failed"], Failed: ["Requested"], Refunded: [],
};

function Payments() {
  const [page, setPage] = useState(1);
  const resource = useResource("/api/manager/payments?page=" + page);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = selected?.refund?.status || "Not requested";
  const next = refundTransitions[current] || [];
  function open(payment) {
    setSelected(payment); setStatus((refundTransitions[payment.refund?.status || "Not requested"] || [])[0] || "");
    setReason(payment.refund?.reason || ""); setReference(payment.refund?.reference || ""); setError("");
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await managerRequest("/api/manager/payments/" + encodeURIComponent(selected._id) + "/refund",
        { method: "PATCH", body: JSON.stringify({ status, reason, reference }) });
      setSelected(null); resource.reload();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <section className="mt-section">
    <Heading title="Payments" description="Review payment details and record refund progress." />
    <Feedback loading={resource.loading} error={resource.error} />
    <div className="mt-list">{(resource.data?.payments || []).map((payment) => <article className="mt-item" key={payment._id}>
      <div><h3>{payment.hotelName} · {money(payment.total)}</h3>
        <p>{payment.paymentStatus} · {payment.paymentMethod || "No method"} · {dateLabel(payment.paidAt || payment.createdAt)}</p>
        <small>Refund {payment.refund?.status || (payment.paymentStatus === "Refunded" ? "Refunded" : "Not requested")}</small></div>
      <button className="mt-button" onClick={() => open(payment)}>Details</button>
    </article>)}</div>
    {!resource.loading && !resource.data?.payments?.length && <p className="mt-muted">No payment records.</p>}
    <div className="mt-actions"><button className="mt-button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {resource.data?.totalPages || 1}</span>
      <button className="mt-button" disabled={page >= (resource.data?.totalPages || 1)} onClick={() => setPage(page + 1)}>Next</button></div>
    {selected && <article className="mt-item mt-review"><div>
      <h3>Payment details</h3><p>Booking {selected._id}</p><p>Payment ID {selected.paymentId || "—"}</p>
      <p>Order ID {selected.razorpayOrderId || "—"}</p><p>Refund status {current}</p>
      <p className="mt-muted">This records refund progress. Process the refund with your payment provider first.</p>
      {["Paid", "Refunded"].includes(selected.paymentStatus) && next.length > 0 && <form className="mt-form" onSubmit={save}>
        <label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}>{next.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Reason<input value={reason} maxLength={500} required={status === "Requested"} onChange={(e) => setReason(e.target.value)} /></label>
        <label>Provider reference<input value={reference} maxLength={100} required={status === "Refunded"} onChange={(e) => setReference(e.target.value)} /></label>
        <button className="mt-button" disabled={busy}>Save refund record</button>
      </form>}
      {error && <p className="mt-error">{error}</p>}
      <button className="mt-button" onClick={() => setSelected(null)}>Close details</button>
    </div></article>}
  </section>;
}


export default function ManagerTools({ page, onUnreadCount }) {
  if (page === "Notifications") return <Notifications onUnreadCount={onUnreadCount} />;
  if (page === "Guest Reviews") return <GuestReviews />;
  if (page === "Room Calendar") return <RoomCalendar />;
  if (page === "Reports") return <Reports />;
  if (page === "Payments") return <Payments />;
  return null;
}
