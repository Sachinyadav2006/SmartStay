import { SMARTSTAY_API_BASE } from "../apiBase.js";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./StayFeatures.css";

const prefKey = "smartstay-experience";
const savedKey = "smartstay-saved-hotels";
const defaults = { theme: "light", language: "en", budget: 5000, preferredCity: "" };
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("smartstay-preferences"));
}
function useStored(key, fallback) {
  const [value, setValue] = useState(() => read(key, fallback));
  useEffect(() => {
    const sync = () => setValue(read(key, fallback));
    window.addEventListener("smartstay-preferences", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("smartstay-preferences", sync); window.removeEventListener("storage", sync); };
  }, [key]);
  return [value, (next) => write(key, next)];
}
export function useExperience() {
  const [prefs, setPrefs] = useStored(prefKey, defaults);
  const value = { ...defaults, ...prefs };
  useEffect(() => { document.documentElement.dataset.stayTheme = value.theme; }, [value.theme]);
  return [value, (updates) => setPrefs({ ...value, ...updates })];
}
export function useSavedHotels() {
  const [ids, setIds] = useStored(savedKey, []);
  return [Array.isArray(ids) ? ids : [], (id) => {
    const list = Array.isArray(ids) ? ids : [];
    const key = String(id);
    setIds(list.includes(key) ? list.filter((item) => item !== key) : [...list, key]);
  }];
}
export function PreferenceControls() {
  const [prefs, update] = useExperience();
  return <div className="stay-preferences">
    <button type="button" onClick={() => update({ theme: prefs.theme === "dark" ? "light" : "dark" })}
      aria-label={prefs.theme === "dark" ? "Light mode" : "Dark mode"}>{prefs.theme === "dark" ? "☀" : "☾"}</button>
    <select aria-label="Language" value={prefs.language} onChange={(e) => update({ language: e.target.value })}>
      <option value="en">EN</option><option value="hi">हिं</option>
    </select>
  </div>;
}
const hindi = {
  "Home": "होम", "Hotels": "होटल", "About": "हमारे बारे में", "Contact": "संपर्क",
  "Explore Hotels": "होटल खोजें", "Search hotel, city or destination...": "होटल, शहर या गंतव्य खोजें...",
  "Filters": "फ़िल्टर", "Sort by": "क्रमबद्ध करें", "Recommended": "सुझाए गए",
  "Price: Low to High": "कम से अधिक कीमत", "Price: High to Low": "अधिक से कम कीमत", "Top Rated": "शीर्ष रेटिंग",
  "Saved hotels": "सेव किए होटल", "Compare": "तुलना", "Map": "नक्शा", "Recommended for you": "आपके लिए सुझाव",
  "All hotels": "सभी होटल", "Nightly budget": "प्रति रात बजट", "Book Now": "अभी बुक करें",
  "Price calendar": "कीमत कैलेंडर", "Booking timeline": "बुकिंग समयरेखा",
  "Digital check-in": "डिजिटल चेक-इन", "Edit arrival details": "आगमन विवरण बदलें",
  "Expected arrival time": "आगमन का अनुमानित समय", "Special requests": "विशेष अनुरोध",
  "Save arrival details": "आगमन विवरण सहेजें", "Coupon code": "कूपन कोड", "Apply": "लागू करें",
  "Choose hotel": "होटल चुनें", "Check-in": "चेक-इन", "Check-out": "चेक-आउट",
  "Guests": "अतिथि", "Rooms": "कमरे", "Room category": "कमरे की श्रेणी",
  "Continue to payment": "भुगतान पर जाएँ", "Preferred city": "पसंदीदा शहर", "Any city": "कोई भी शहर",
};
export function translate(language, text) { return language === "hi" ? (hindi[text] || text) : text; }
export function HotelMap({ hotel, close }) {
  const [showMap, setShowMap] = useState(false);
  const query = encodeURIComponent([hotel.name, hotel.location || hotel.city].filter(Boolean).join(", "));
  const nearby = encodeURIComponent("restaurants near " + (hotel.location || hotel.city || hotel.name));
  return <div className="stay-modal-backdrop" onMouseDown={close}>
    <section className="stay-modal" role="dialog" aria-modal="true" aria-label="Hotel map" onMouseDown={(e) => e.stopPropagation()}>
      <div className="stay-modal-head"><h2>{hotel.name} · Map</h2><button onClick={close} aria-label="Close map">×</button></div>
      <p>{hotel.location || hotel.city}</p>
      {showMap ? <iframe title="Interactive hotel map" className="stay-map-frame"
        src={"https://maps.google.com/maps?q=" + query + "&output=embed"} loading="lazy" /> :
        <button className="stay-chip" onClick={() => setShowMap(true)}>Load interactive map</button>}
      <p><a href={"https://www.google.com/maps/search/?api=1&query=" + nearby} target="_blank" rel="noreferrer">Explore nearby restaurants ↗</a></p>
    </section>
  </div>;
}
export function CompareHotels({ hotels, close }) {
  return <div className="stay-modal-backdrop" onMouseDown={close}>
    <section className="stay-modal" role="dialog" aria-modal="true" aria-label="Compare hotels" onMouseDown={(e) => e.stopPropagation()}>
      <div className="stay-modal-head"><h2>Compare hotels</h2><button onClick={close} aria-label="Close comparison">×</button></div>
      <div className="stay-compare-grid">{hotels.map((h) => <article className="stay-compare-card" key={h.id}>
        <h3>{h.name}</h3><p>{h.location}</p><p>₹{Number(h.price || 0).toLocaleString("en-IN")} / night</p>
        <p>{h.reviews ? h.rating + " ★" : "No reviews yet"}</p><p>{(h.facilities || []).join(" · ") || "No amenities listed"}</p>
        {h.bookable && <Link to={"/booking?hotelId=" + h.id}>Book Now ↗</Link>}
      </article>)}</div>
    </section>
  </div>;
}
export function PriceCalendar({ hotelId, onSelect }) {
  const [prefs] = useExperience();
  const t = (text) => translate(prefs.language, text);
  const [days, setDays] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!hotelId) return;
    let active = true;
    setDays([]); setError("");
    fetch((SMARTSTAY_API_BASE + "/api/hotels/") + encodeURIComponent(hotelId) + "/calendar")
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.message); return d; })
      .then((d) => { if (active) setDays(d.days || []); })
      .catch((e) => { if (active) setError(e.message || "Calendar unavailable."); });
    return () => { active = false; };
  }, [hotelId]);
  if (!hotelId) return null;
  return <section className="stay-calendar">
    <h3>{t("Price calendar")}</h3><p>{prefs.language === "hi" ? "अगले 14 दिनों की अनुमानित न्यूनतम प्रति रात कीमत।" : "Estimated lowest nightly rate for the next 14 days."}</p>
    {error && <p role="alert">{error}</p>}
    {!days.length && !error && <p>Loading dates…</p>}
    <div className="stay-calendar-grid">{days.map((d) => <button key={d.date} type="button" disabled={d.price == null}
      onClick={() => onSelect(d.date)}>
      <span>{new Date(d.date + "T12:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}</span>
      <strong>{d.price == null ? "Full" : "₹" + Number(d.price).toLocaleString("en-IN")}</strong>
    </button>)}</div>
  </section>;
}
export function BookingJourney({ booking, onUpdate }) {
  const [prefs] = useExperience();
  const t = (text) => translate(prefs.language, text);
  const [arrivalTime, setArrivalTime] = useState(booking.digitalCheckIn?.arrivalTime || "14:00");
  const [requests, setRequests] = useState(booking.digitalCheckIn?.requests || "");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const steps = ["Pending Payment", "Confirmed", "Completed"];
  const current = steps.indexOf(booking.status);
  async function save(e) {
    e.preventDefault(); setBusy(true); setNotice("");
    try {
      const token = localStorage.getItem("token");
      const r = await fetch((SMARTSTAY_API_BASE + "/api/bookings/") + booking._id + "/digital-check-in", {
        method: "PATCH", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ arrivalTime, requests }),
      });
      const data = await r.json(); if (!r.ok) throw new Error(data.message);
      onUpdate(data.booking); setNotice("Arrival details saved."); setOpen(false);
    } catch (err) { setNotice(err.message || "Unable to save arrival details."); }
    finally { setBusy(false); }
  }
  return <div className="stay-journey">
    <strong>{t("Booking timeline")}</strong>
    {booking.status === "Cancelled" ? <p>Cancelled</p> : <div className="stay-steps">
      {steps.map((step, i) => <span className={i <= current ? "done" : ""} key={step}>{step}</span>)}
    </div>}
    {booking.status === "Confirmed" && <button type="button" className="stay-chip" onClick={() => setOpen(!open)}>
      {t(booking.digitalCheckIn?.submittedAt ? "Edit arrival details" : "Digital check-in")}</button>}
    {open && booking.status === "Confirmed" && <form onSubmit={save} className="stay-checkin-form">
      <label>{t("Expected arrival time")}<input type="time" required value={arrivalTime} onChange={(e) => setArrivalTime(e.target.value)} /></label>
      <label>{t("Special requests")}<textarea maxLength={300} value={requests} onChange={(e) => setRequests(e.target.value)} /></label>
      <button className="stay-chip" disabled={busy}>{t("Save arrival details")}</button>
    </form>}
    {notice && <p role="status">{notice}</p>}
  </div>;
}
