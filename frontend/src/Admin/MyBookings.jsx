import { SMARTSTAY_API_BASE } from "../apiBase.js";


import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  CalendarDays,
  MapPin,
  Users,
  BedDouble,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  LoaderCircle,
  Wallet,
} from "lucide-react";
import "./MyBookings.css";
import { BookingJourney } from "../pages/StayFeatures";

const API_URL = (SMARTSTAY_API_BASE + "/api/bookings");

const filters = [
  "All",
  "Pending Payment",
  "Confirmed",
  "Completed",
  "Cancelled",
];

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "—";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
};

const getStatusClass = (status) => {
  switch (status) {
    case "Confirmed":
      return "confirmed";
    case "Completed":
      return "completed";
    case "Cancelled":
      return "cancelled";
    case "Pending Payment":
      return "pending";
    default:
      return "pending";
  }
};

const getStatusIcon = (status) => {
  switch (status) {
    case "Confirmed":
    case "Completed":
      return <CheckCircle2 size={16} />;
    case "Cancelled":
      return <XCircle size={16} />;
    default:
      return <AlertCircle size={16} />;
  }
};

function MyBookings() {
  const location = useLocation();
  const [bookings, setBookings] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [error, setError] = useState("");

  // Fetch logged-in user's bookings from MongoDB through the backend.
  const fetchMyBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please log in to view your bookings.");
        return;
      }

      const response = await fetch(`${API_URL}/my`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load your bookings.");
      }

      const fetchedBookings = Array.isArray(data.bookings)
        ? data.bookings
        : [];

      setBookings(
        fetchedBookings.map((booking) => ({
          ...booking,
          id: booking._id || booking.id,
        }))
      );
    } catch (err) {
      console.error("My Bookings error:", err);
      setError(err.message || "Unable to load bookings. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyBookings();
  }, []);

  useEffect(() => {
    const bookingId = location.state?.bookingId;
    if (!bookingId || loading) return;
    document.getElementById(`booking-${bookingId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [bookings, loading, location.state]);

  const downloadInvoice = async (bookingId) => {
    setDownloadingId(bookingId); setError("");
    let url;
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please log in to download your invoice.");
      const response = await fetch(`${API_URL}/${bookingId}/invoice`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Unable to download invoice.");
      }
      const blob = await response.blob();
      url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "SmartStay-Invoice-" + bookingId + ".pdf";
      document.body.appendChild(link); link.click(); link.remove();
    } catch (err) {
      setError(err.message || "Unable to download invoice.");
    } finally {
      if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloadingId(null);
    }
  };

  // Cancel a booking using the backend API.
  const cancelBooking = async (bookingId) => {
    const shouldCancel = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!shouldCancel) return;

    try {
      setCancellingId(bookingId);
      setNotice("");
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please log in to cancel your booking.");
        return;
      }

      const response = await fetch(`${API_URL}/${bookingId}/cancel`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel this booking.");
      }

      // Update the booking returned by the backend.
      if (data.booking) {
        const updatedBooking = {
          ...data.booking,
          id: data.booking._id || data.booking.id || bookingId,
        };

        setBookings((currentBookings) =>
          currentBookings.map((booking) =>
            booking.id === bookingId ? updatedBooking : booking
          )
        );
      } else {
        // If the API doesn't return a booking object, refresh the list.
        await fetchMyBookings();
      }

      setNotice("Booking cancelled successfully.");
    } catch (err) {
      console.error("Cancel booking error:", err);
      setError(err.message || "Unable to cancel booking. Please try again.");
    } finally {
      setCancellingId(null);
    }
  };

  const filteredBookings =
    activeFilter === "All"
      ? bookings
      : bookings.filter((booking) => booking.status === activeFilter);

  const confirmedCount = bookings.filter(
    (booking) => booking.status === "Confirmed"
  ).length;

  const completedCount = bookings.filter(
    (booking) => booking.status === "Completed"
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.status === "Cancelled"
  ).length;

  const totalSpent = bookings
    .filter(
      (booking) =>
        booking.status === "Confirmed" ||
        booking.status === "Completed"
    )
    .reduce((total, booking) => total + (Number(booking.total) || 0), 0);

  return (
    <main className="my-bookings-page">
      <section className="my-bookings-header">
        <div>
          <h1>My Bookings</h1>
        
        </div>

        <Link to="/" className="browse-hotels-btn">
          Explore Hotels
        </Link>
      </section>

      {/* Booking statistics */}
      <section className="booking-stats">
        <div className="booking-stat-card">
          <div className="booking-stat-icon">
            <CalendarDays size={22} />
          </div>
          <div>
            <p>Total Bookings</p>
            <h3>{bookings.length}</h3>
          </div>
        </div>

        <div className="booking-stat-card">
          <div className="booking-stat-icon">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <p>Confirmed</p>
            <h3>{confirmedCount}</h3>
          </div>
        </div>

        <div className="booking-stat-card">
          <div className="booking-stat-icon">
            <Clock size={22} />
          </div>
          <div>
            <p>Completed</p>
            <h3>{completedCount}</h3>
          </div>
        </div>

        <div className="booking-stat-card">
          <div className="booking-stat-icon">
            <Wallet size={22} />
          </div>
          <div>
            <p>Stay Value</p>
            <h3>{formatCurrency(totalSpent)}</h3>
          </div>
        </div>
      </section>

      {/* Status filters */}
      <section className="booking-list-section">
        <div className="booking-list-header">
          <div>
            <h2>Your Reservations</h2>
            <p>View and manage your hotel bookings.</p>
          </div>

          <div className="booking-filter-list">
            {filters.map((filter) => (
              <button
                key={filter}
                type="button"
                className={`booking-filter ${
                  activeFilter === filter ? "active" : ""
                }`}
                onClick={() => {
                  setActiveFilter(filter);
                  setNotice("");
                }}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Success message */}
        {notice && (
          <div className="booking-notice success" role="status">
            <CheckCircle2 size={18} />
            <span>{notice}</span>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="booking-notice error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="booking-state">
            <LoaderCircle className="booking-loader" size={30} />
            <p>Loading your bookings...</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && filteredBookings.length === 0 && (
          <div className="booking-state empty">
            <CalendarDays size={42} />
            <h3>
              {bookings.length === 0
                ? "No bookings yet"
                : "No bookings found"}
            </h3>
            <p>
              {bookings.length === 0
                ? "Your hotel reservations will appear here after you book a stay."
                : `You don't have any ${activeFilter.toLowerCase()} bookings.`}
            </p>

            {bookings.length === 0 && (
              <Link to="/" className="browse-hotels-btn">
                Find a Hotel
              </Link>
            )}
          </div>
        )}

        {/* Booking cards */}
        {!loading && filteredBookings.length > 0 && (
          <div className="booking-cards">
            {filteredBookings.map((booking) => {
              const bookingId = booking.id || booking._id;
              const isCancellable = booking.status === "Pending Payment" || (booking.status === "Confirmed" && booking.paymentStatus === "Pending");

              return (
                <article
                  className="booking-card"
                  key={bookingId}
                  id={`booking-${bookingId}`}
                >
                  <div className="booking-card-image">
                    {booking.image ? (
                      <img
                        src={booking.image}
                        alt={booking.hotelName || "Hotel"}
                      />
                    ) : (
                      <div className="booking-image-placeholder">
                        <BedDouble size={36} />
                      </div>
                    )}
                  </div>

                  <div className="booking-card-content">
                    <div className="booking-card-top">
                      <div>
                        <h3>{booking.hotelName || "Hotel reservation"}</h3>

                        <p className="booking-location">
                          <MapPin size={15} />
                          {booking.city || "Location not available"}
                        </p>
                      </div>

                      <span
                        className={`booking-status ${getStatusClass(
                          booking.status
                        )}`}
                      >
                        {getStatusIcon(booking.status)}
                        {booking.status || "Pending Payment"}
                      </span>
                    </div>

                    <div className="booking-details-grid">
                      <div className="booking-detail">
                        <CalendarDays size={17} />
                        <div>
                          <span>Check-in</span>
                          <strong>{formatDate(booking.checkIn)}</strong>
                        </div>
                      </div>

                      <div className="booking-detail">
                        <CalendarDays size={17} />
                        <div>
                          <span>Check-out</span>
                          <strong>{formatDate(booking.checkOut)}</strong>
                        </div>
                      </div>

                      <div className="booking-detail">
                        <Users size={17} />
                        <div>
                          <span>Guests</span>
                          <strong>{booking.guests ?? "—"}</strong>
                        </div>
                      </div>

                      <div className="booking-detail">
                        <BedDouble size={17} />
                        <div>
                          <span>Room</span>
                          <strong>{booking.room || "Standard Room"}</strong>
                        </div>
                      </div>
                    </div>

                    <BookingJourney booking={booking} onUpdate={(updated) => setBookings((old) =>
                      old.map((item) => item.id === bookingId ? { ...updated, id: updated._id } : item))} />
                    <div className="booking-card-footer">
                      <div className="booking-extra-details">
                        <span>
                          {booking.rooms || 1} room
                          {(booking.rooms || 1) > 1 ? "s" : ""}
                        </span>
                        <span>•</span>
                        <span>
                          {booking.nights || 1} night
                          {(booking.nights || 1) > 1 ? "s" : ""}
                        </span>
                      </div>

                      <div className="booking-card-actions">
                        <div className="booking-total">
                          <span>Total amount</span>
                          <strong>{formatCurrency(booking.total)}</strong>
                        </div>

                        {["Paid", "Refunded"].includes(booking.paymentStatus) && (
                          <button type="button" className="browse-hotels-btn" disabled={downloadingId === bookingId}
                            onClick={() => downloadInvoice(bookingId)}>
                            {downloadingId === bookingId ? "Downloading…" : "Download Invoice PDF"}
                          </button>
                        )}
                        {isCancellable && (
                          <button
                            type="button"
                            className="cancel-booking-btn"
                            onClick={() => cancelBooking(bookingId)}
                            disabled={cancellingId === bookingId}
                          >
                            {cancellingId === bookingId ? (
                              <>
                                <LoaderCircle
                                  className="booking-loader"
                                  size={16}
                                />
                                Cancelling...
                              </>
                            ) : (
                              <>
                                <XCircle size={16} />
                                Cancel Booking
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default MyBookings;
