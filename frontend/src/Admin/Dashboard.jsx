import { SMARTSTAY_API_BASE } from "../apiBase.js";

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

const formatBookingDate = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const dateKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const formatClock = (value, fallback) => {
  if (!/^\d{2}:\d{2}$/.test(value || "")) return fallback;
  const [hour, minute] = value.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${String(hour % 12 || 12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${suffix}`;
};

const menuItems = [
  { icon: "⌂", label: "Dashboard", action: "dashboard" },
  { icon: "▦", label: "My Bookings", action: "bookings" },
  { icon: "☆", label: "Reviews", action: "reviews" },
  { icon: "♡", label: "Saved Hotels", action: "saved" },
  { icon: "▤", label: "Messages", action: "messages" },
  { icon: "♙", label: "Profile", action: "profile" },
  { icon: "⚙", label: "Settings", action: "settings" },
];

const Dashboard = () => {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [showNotifications, setShowNotifications] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [featuredHotels, setFeaturedHotels] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [cancellingBookingId, setCancellingBookingId] = useState("");
  const [bookingNotice, setBookingNotice] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem("token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const loadJson = async (url) => {
      const response = await fetch(url, { headers, signal: controller.signal });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to load dashboard data.");
      return data;
    };

    Promise.allSettled([
      loadJson((SMARTSTAY_API_BASE + "/api/bookings/my")),
      loadJson((SMARTSTAY_API_BASE + "/api/hotels")),
      loadJson((SMARTSTAY_API_BASE + "/api/reviews/my-reviews")),
    ]).then(([bookingResult, hotelResult, reviewResult]) => {
      if (controller.signal.aborted) return;
      const loadErrors = [];
      if (bookingResult.status === "fulfilled") {
        setBookings((bookingResult.value.bookings || []).map((booking) => ({
          id: booking._id,
          hotel: booking.hotelName || "Hotel",
          location: booking.city || "",
          room: booking.room || "Room",
          checkIn: formatBookingDate(booking.checkIn),
          checkOut: formatBookingDate(booking.checkOut),
          checkInRaw: booking.checkIn,
          checkOutRaw: booking.checkOut,
          status: booking.status || "Pending Payment",
          image: booking.image || "",
          createdAt: booking.createdAt,
          updatedAt: booking.updatedAt || booking.createdAt,
          total: Number(booking.total) || 0,
          paymentStatus: booking.paymentStatus || "Pending",
          hotelCheckInTime: booking.hotelCheckInTime || "14:00",
          hotelCheckOutTime: booking.hotelCheckOutTime || "11:00",
          raw: booking,
        })));
      } else {
        loadErrors.push(bookingResult.reason?.message || "Unable to load your bookings.");
      }
      if (hotelResult.status === "fulfilled") {
        setFeaturedHotels((hotelResult.value.hotels || []).slice(0, 1).map((hotel) => ({
          id: hotel.id || hotel._id,
          name: hotel.name || hotel.hotelName,
          location: hotel.location || [hotel.city, hotel.state].filter(Boolean).join(", "),
          price: Number(hotel.price) || 0,
          bookable: Boolean(hotel.bookable),
          image: hotel.image || hotel.images?.[0] || "",
        })));
      } else {
        loadErrors.push(hotelResult.reason?.message || "Unable to load hotel suggestions.");
      }
      if (reviewResult.status === "fulfilled") setReviewCount((reviewResult.value.reviews || []).length);
      else loadErrors.push(reviewResult.reason?.message || "Unable to load review count.");
      setDashboardError(loadErrors.join(" "));
      setDashboardLoading(false);
    });
    return () => controller.abort();
  }, []);

  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  const name = user?.name || "Guest";
  const firstName = name.split(" ")[0];

  const filteredBookings = useMemo(() => bookings.filter((booking) =>
    `${booking.hotel} ${booking.location} ${booking.room}`
      .toLowerCase()
      .includes(search.toLowerCase())
  ), [bookings, search]);

  const goTo = (action) => {
    if (action === "dashboard") {
      navigate("/dashboard");
      return;
    }

   
    if (action === "bookings") {
      navigate("/my-bookings");
      document.getElementById("my-bookings")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }

    if (action === "hotels") {
      navigate("/hotels");
      return;
    }
    if (action === "saved") {
      navigate("/hotels?saved=1");
      return;
    }

    if (action === "profile") {
      navigate("/profile");
      return;
    }

    if (action === "reviews") {
      navigate("/reviews");
      return;
    }

    if (action === "messages") {
      navigate("/messages");
      return;
    }

    if (action === "settings") {
      navigate("/settings");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleSearch = (event) => {
    event.preventDefault();

    navigate(
      `/hotels${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`
    );
  };

  const activeBookings = bookings.filter((booking) => ["Confirmed", "Pending Payment"].includes(booking.status));
  const todayKey = dateKey(new Date());
  const upcomingBookings = activeBookings
    .filter((booking) => dateKey(booking.checkOutRaw) >= todayKey)
    .sort((a, b) => new Date(a.checkInRaw) - new Date(b.checkInRaw));
  const schedule = activeBookings.flatMap((booking) => [
    dateKey(booking.checkInRaw) >= todayKey ? { type: "Check-in", hotel: booking.hotel, dateRaw: booking.checkInRaw, time: formatClock(booking.hotelCheckInTime, "02:00 PM"), icon: "▣", id: `${booking.id}-in` } : null,
    dateKey(booking.checkOutRaw) >= todayKey ? { type: "Check-out", hotel: booking.hotel, dateRaw: booking.checkOutRaw, time: formatClock(booking.hotelCheckOutTime, "11:00 AM"), icon: "▦", id: `${booking.id}-out` } : null,
  ].filter(Boolean)).sort((a, b) => new Date(a.dateRaw) - new Date(b.dateRaw)).slice(0, 4);
  const now = new Date();
  const calendarStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const calendarCells = Array.from({ length: Math.ceil((calendarStart.getDay() + daysInMonth) / 7) * 7 }, (_, index) => new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index - calendarStart.getDay() + 1));
  const analyticsMonths = Array.from({ length: 7 }, (_, index) => new Date(now.getFullYear(), now.getMonth() - 6 + index, 1));
  const analyticsValues = analyticsMonths.map((month) => bookings.filter((booking) => {
    const created = new Date(booking.createdAt);
    return !Number.isNaN(created.getTime()) && created.getFullYear() === month.getFullYear() && created.getMonth() === month.getMonth();
  }).length);
  const analyticsMax = Math.max(1, ...analyticsValues);
  const customerNotifications = bookings.flatMap((booking) => {
    const createdAt = new Date(booking.status === "Cancelled" ? booking.updatedAt || booking.createdAt || 0 : booking.createdAt || 0);
    if (booking.status === "Cancelled" && now - createdAt < 7 * 24 * 60 * 60 * 1000) return [{ id: `${booking.id}-cancel`, title: "Booking cancelled", detail: booking.hotel, date: booking.createdAt }];
    if (booking.paymentStatus === "Pending" && booking.status === "Pending Payment") return [{ id: `${booking.id}-payment`, title: "Payment pending", detail: `${booking.hotel} · ${booking.checkIn}`, date: booking.createdAt }];
    if (dateKey(booking.checkInRaw) === todayKey && booking.status === "Confirmed") return [{ id: `${booking.id}-checkin`, title: "Check-in today", detail: booking.hotel, date: booking.checkInRaw }];
    return [];
  }).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 5);
  const stats = [
    {
      title: "Total Bookings",
      value: String(bookings.length).padStart(2, "0"),
      icon: "▣",
      type: "blue",
      note: "All reservations",
    },
    {
      title: "Active Bookings",
      value: String(upcomingBookings.length).padStart(2, "0"),
      icon: "✓",
      type: "green",
      note: "Upcoming stays",
    },
    {
      title: "Completed Stays",
      value: String(bookings.filter((booking) => booking.status === "Completed").length).padStart(2, "0"),
      icon: "▦",
      type: "purple",
      note: "Past reservations",
    },
    {
      title: "Reviews",
      value: String(reviewCount).padStart(2, "0"),
      icon: "☆",
      type: "orange",
      note: "Your feedback",
    },
  ];

  const cancelBooking = async (booking) => {
    if (booking.status === "Confirmed" && booking.paymentStatus !== "Pending") {
      setBookingNotice("Paid bookings need a refund workflow before they can be cancelled here.");
      return;
    }
    if (!window.confirm(`Cancel your booking at ${booking.hotel}?`)) return;
    setCancellingBookingId(booking.id);
    setBookingNotice("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${SMARTSTAY_API_BASE}/api/bookings/${booking.id}/cancel`, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to cancel this booking.");
      const updated = data.booking || { ...booking.raw, status: "Cancelled" };
      setBookings((current) => current.map((item) => item.id === booking.id ? {
        ...item, status: updated.status || "Cancelled", raw: updated,
      } : item));
      setBookingNotice("Booking cancelled successfully.");
    } catch (error) {
      setBookingNotice(error.message || "Unable to cancel this booking.");
    } finally {
      setCancellingBookingId("");
    }
  };

  return (
    <div className="smart-dashboard">
      {/* Sidebar */}
      <aside className="sd-sidebar">
        <button className="sd-logo" onClick={() => navigate("/")}>
          <span className="sd-logo-icon">⌂</span>

          <span className="sd-logo-text">
            Smart<span className="sd-gold">Stay</span>
            <small>Hotel Booking &amp; Management</small>
          </span>
        </button>

        <nav className="sd-nav">
          {menuItems.map((item) => (
            <button
              key={item.action}
              className={`sd-nav-link ${
                activeMenu === item.label ? "selected" : ""
              }`}
              onClick={() => {
                setActiveMenu(item.label);
                goTo(item.action);
              }}
            >
              <span className="sd-nav-icon">{item.icon}</span>
              {item.label}

              {item.action === "messages" && (
                <span className="sd-message-count">0</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sd-sidebar-bottom">
          <div className="sd-sidebar-art">
            <span className="sd-art-icon">⌂</span>
            <h3>Better Stays</h3>
            <p>Brighter Futures</p>
          </div>

          <button className="sd-nav-link" onClick={logout}>
            <span className="sd-nav-icon">↪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="sd-main">
        {/* Header */}
        <header className="sd-topbar">
          <form className="sd-search" onSubmit={handleSearch}>
            <span>⌕</span>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search hotels, locations..."
              aria-label="Search hotels and locations"
            />

            <button type="submit" aria-label="Search">
              Search
            </button>
          </form>

          <div className="sd-top-user">
            <div className="sd-notification-wrap">
              <button
                className="sd-bell"
                aria-label="Notifications"
                onClick={() => setShowNotifications((value) => !value)}
              >
                ♧{customerNotifications.length > 0 && <i>{customerNotifications.length}</i>}
              </button>

              {showNotifications && (
                <div className="sd-notification-popover">
                  <strong>Booking updates</strong>
                  {customerNotifications.map((item) => <p key={item.id}><b>{item.title}</b><br />{item.detail}</p>)}
                  {!customerNotifications.length && <p>No new booking updates.</p>}
                </div>
              )}
            </div>

            <div className="sd-user-avatar">
              {firstName.charAt(0).toUpperCase()}
            </div>

            <div className="sd-user-text">
              <strong>{name}</strong>
              <span>Customer</span>
            </div>

            <button
              className="sd-dropdown"
              aria-label="Logout"
              title="Logout"
              onClick={logout}
            >
              ⌄
            </button>
          </div>
        </header>

        <div className="sd-content">
          {dashboardError && <div className="sd-dashboard-message" role="status">{dashboardError}</div>}
          {bookingNotice && <div className="sd-dashboard-message" role="status">{bookingNotice}</div>}
          <div className="sd-layout">
            {/* Main dashboard content */}
            <section className="sd-center">
              {/* Hero */}
              <section className="sd-hero">
                <div className="sd-hero-copy">
                 

                  <h1>
                    Good Morning, <span>{firstName}!</span>
                  </h1>


                  <p className="sd-hero-sub">
                    Discover comfortable hotels, manage your bookings
                    and make your stay more memorable.
                  </p>

                 
                </div>

                <div className="sd-hero-trust">
                  <span>✓ Safe &amp; Secure</span>
                  <span>✓ Verified Stays</span>
                  <span>24/7 Support</span>
                </div>
              </section>

              {/* Statistics */}
              <section className="sd-stats">
                {stats.map((stat) => (
                  <article
                    className={`sd-stat sd-stat-${stat.type}`}
                    key={stat.title}
                  >
                    <div className="sd-stat-icon">{stat.icon}</div>

                    <div>
                      <p>{stat.title}</p>
                      <h2>{stat.value}</h2>
                      <small>{stat.note}</small>
                    </div>
                  </article>
                ))}
              </section>

              {/* Bookings */}
              <section className="sd-panel sd-bookings" id="my-bookings">
                <div className="sd-panel-heading">
                  <div>
                    <span className="sd-heading-icon">▦</span>
                    <h2>Recent Bookings</h2>
                  </div>

                  <button onClick={() => goTo("bookings")}>
                    View All →
                  </button>
                </div>

                <p className="sd-recent-caption">Showing your latest {Math.min(5, filteredBookings.length)} booking(s).</p>

                <div className="sd-table-wrap">
                  <table className="sd-table">
                    <thead>
                      <tr>
                        <th>Hotel Name</th>
                        <th>Room Type</th>
                        <th>Check In</th>
                        <th>Check Out</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredBookings.slice(0, 5).map((booking) => (
                        <tr key={booking.id}>
                          <td>
                            <div className="sd-hotel-cell">
                              {booking.image ? <img src={booking.image} alt={booking.hotel} /> : <span className="sd-hotel-placeholder">⌂</span>}

                              <div>
                                <strong>{booking.hotel}</strong>
                                <small>{booking.location}</small>
                              </div>
                            </div>
                          </td>

                          <td>{booking.room}</td>
                          <td>{booking.checkIn}</td>
                          <td>{booking.checkOut}</td>

                          <td>
                            <span
                                className={`sd-status is-${booking.status.toLowerCase().replaceAll(" ", "-")}`}
                            >
                              {booking.status}
                            </span>
                          </td>

                          <td><div className="sd-row-actions">
                            <button className="sd-view-btn" onClick={() => navigate("/my-bookings", { state: { bookingId: booking.id } })}>Details</button>
                            {booking.status === "Pending Payment" && <button className="sd-pay-btn" onClick={() => navigate("/payment", { state: { booking: booking.raw } })}>Pay</button>}
                            {(booking.status === "Pending Payment" || (booking.status === "Confirmed" && booking.paymentStatus === "Pending")) && <button className="sd-cancel-btn" onClick={() => cancelBooking(booking)} disabled={cancellingBookingId === booking.id}>{cancellingBookingId === booking.id ? "Cancelling…" : "Cancel"}</button>}
                          </div></td>
                        </tr>
                      ))}

                      {filteredBookings.length === 0 && (
                        <tr>
                          <td colSpan="6" className="sd-empty">
                            {dashboardLoading ? "Loading your bookings…" : "No matching bookings found."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Analytics and helpful links */}
              <section className="sd-bottom-grid">
                <div className="sd-panel sd-analytics">
                  <div className="sd-panel-heading">
                    <div>
                      <span className="sd-heading-icon">▥</span>
                      <h2>Booking Analytics</h2>
                    </div>
                  </div>

                <div className="sd-overview">
                    <div className="sd-overview-bar">
                      {analyticsMonths.map((month, index) => (
                        <span key={index}>
                          <i title={`${analyticsValues[index]} booking(s)`} style={{ height: `${analyticsValues[index] ? Math.max(8, (analyticsValues[index] / analyticsMax) * 100) : 4}%` }} />
                          <small>{month.toLocaleDateString("en-IN", { month: "short" })}</small>
                        </span>
                      ))}
                    </div>

                    <div className="sd-overview-note">
                      <span>✦</span>
                      <strong>{bookings.length} bookings</strong>
                      <small>Monthly bookings from the last 7 months.</small>

                     
                    </div>
                  </div>
                </div>

                <div className="sd-panel sd-messages" id="messages">
                  <div className="sd-panel-heading">
                    <div>
                      <span className="sd-heading-icon">☏</span>
                      <h2>Helpful Links</h2>
                    </div>
                  </div>

                  <button
                    className="sd-message-row"
                    onClick={() => navigate("/contact")}
                  >
                    <span className="sd-message-icon">?</span>
                    <span>
                      <strong>Contact Support</strong>
                      <small>Get help with your stay.</small>
                    </span>
                    <b>→</b>
                  </button>

                  <button
                    className="sd-message-row"
                    onClick={() => navigate("/about")}
                  >
                    <span className="sd-message-icon">✦</span>
                    <span>
                      <strong>About SmartStay</strong>
                      <small>Learn more about us.</small>
                    </span>
                    <b>→</b>
                  </button>

                  <button
                    className="sd-message-row"
                    onClick={() => goTo("hotels")}
                  >
                    <span className="sd-message-icon">⌕</span>
                    <span>
                      <strong>Discover hotels</strong>
                      <small>Find your next destination.</small>
                    </span>
                    <b>→</b>
                  </button>
                </div>
              </section>
            </section>

            {/* Right column */}
            <aside className="sd-right">
              {/* Quick actions */}
              <section className="sd-panel sd-quick">
                <div className="sd-panel-heading">
                  <h2>Quick Actions</h2>
                </div>

                <div className="sd-quick-grid">
                  <button
                    className="sd-quick-action"
                    onClick={() => navigate("/hotels")}
                  >
                    <span>⌕</span>
                    <strong>Hotels</strong>
                    <b>›</b>
                  </button>

                  <button
                    className="sd-quick-action"
                    onClick={() => goTo("bookings")}
                  >
                    <span>▦</span>
                    <strong>My Bookings</strong>
                    
                    <b>›</b>
                  </button>

                  <button
                    className="sd-quick-action"
                    onClick={() => goTo("profile")}
                  >
                    <span>♙</span>
                    <strong>My Profile</strong>
                    <b>›</b>
                  </button>

                  <button
                    className="sd-quick-action"
                    onClick={() => navigate("/contact")}
                  >
                    <span>☏</span>
                    <strong>Get Support</strong>
                    <b>›</b>
                  </button>
                </div>
              </section>

              {/* Schedule */}
              <section className="sd-panel sd-calendar">
                <div className="sd-panel-heading">
                  <div>
                    <span className="sd-heading-icon">▦</span>
                    <h2>Your Schedule</h2>
                  </div>
                </div>

                <div className="sd-month-row"><button type="button" aria-label="Previous month" onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button><div className="sd-month">{calendarMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</div><button type="button" aria-label="Next month" onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button></div>

                <div className="sd-calendar-grid">
                  {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
                    <span key={`${day}-${index}`} className="sd-day-name">
                      {day}
                    </span>
                  ))}

                  {calendarCells.map((date) => {
                    const isCurrentMonth = date.getMonth() === calendarMonth.getMonth() && date.getFullYear() === calendarMonth.getFullYear();
                    const key = dateKey(date);
                    const checkIn = activeBookings.some((booking) => dateKey(booking.checkInRaw) === key);
                    const checkOut = activeBookings.some((booking) => dateKey(booking.checkOutRaw) === key);
                    return (
                      <span
                        key={key}
                        className={[
                          !isCurrentMonth ? "sd-muted-day" : "",
                          key === todayKey ? "sd-today-day" : "",
                          checkIn ? "sd-selected-day" : "",
                          checkOut ? "sd-checkout-day" : "",
                        ].join(" ")}
                        title={checkIn && checkOut ? "Check-in and check-out" : checkIn ? "Check-in" : checkOut ? "Check-out" : undefined}
                      >
                        {date.getDate()}
                      </span>
                    );
                  })}
                </div>
                <div className="sd-calendar-legend"><span><i className="sd-checkin-dot" /> Check-in</span><span><i className="sd-checkout-dot" /> Check-out</span></div>

                <div className="sd-schedule-list">
                  {schedule.map((item) => (
                    <div className="sd-next-stay" key={item.id}>
                      <span>{item.icon}</span>

                      <div>
                        <strong>{item.type}</strong>
                        <small>{item.hotel}</small>
                        <small>
                          {formatBookingDate(item.dateRaw)} · {item.time}
                        </small>
                      </div>
                    </div>
                  ))}
                  {!schedule.length && <p className="sd-schedule-empty">No upcoming stays yet.</p>}
                </div>
              </section>

              {/* Featured hotels */}
              <section className="sd-panel sd-featured">
                <div className="sd-panel-heading">
                  <div>
                    <span className="sd-heading-icon">☆</span>
          <h2>Hotels to explore</h2>
                  </div>

                  <button onClick={() => goTo("hotels")}>View All →</button>
                </div>

                {featuredHotels.map((hotel) => (
                  <article className="sd-featured-card" key={hotel.id}>
                    {hotel.image ? <img src={hotel.image} alt={hotel.name} /> : <div className="sd-hotel-placeholder sd-featured-placeholder">⌂</div>}

                    <div className="sd-featured-info">
                      <strong>{hotel.name}</strong>
                      <small>⌖ {hotel.location}</small>

                      <div className="sd-featured-bottom">
                        <span>{hotel.bookable ? "Available to book" : "View details"}</span>

                        <strong>
                          {hotel.price ? `₹${hotel.price.toLocaleString("en-IN")}` : "Check rates"}
                          {hotel.price > 0 && <small> /night</small>}
                        </strong>
                      </div>

                      <button onClick={() => goTo("hotels")}>
                        View hotels →
                      </button>
                    </div>
                  </article>
                ))}
                {!featuredHotels.length && <p className="sd-schedule-empty">{dashboardLoading ? "Loading hotel suggestions…" : "No hotels are available right now."}</p>}
              </section>
            </aside>
          </div>
        </div>

       
      </main>
    </div>
  );
};

export default Dashboard;
