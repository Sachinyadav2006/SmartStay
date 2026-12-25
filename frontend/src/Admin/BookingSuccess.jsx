
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, CalendarCheck, MapPin } from "lucide-react";
import "./BookingSuccess.css";

export default function BookingSuccess() {
  const { state } = useLocation();
  const booking = state?.booking;

  if (!booking) {
    return (
      <main className="success-page">
        <h2>Booking details unavailable</h2>
        <Link to="/my-bookings">View My Bookings</Link>
      </main>
    );
  }

  return (
    <main className="success-page">
      <section className="success-card">
        <CheckCircle2 className="success-icon" size={65} />
        <span className="success-eyebrow">SMARTSTAY CONFIRMATION</span>
        <h1>Booking confirmed</h1>

        <div className="success-hotel">
          <img src={booking.image} alt={booking.hotelName} />
          <div>
            <h2>{booking.hotelName}</h2>
            <p><MapPin size={15} /> {booking.city}</p>
          </div>
        </div>

        <div className="success-detail">
          <span>Booking ID</span>
          <strong>{booking.id}</strong>
        </div>
        <div className="success-detail">
          <span>Check-in</span>
          <strong>{booking.checkIn}</strong>
        </div>
        <div className="success-detail">
          <span>Check-out</span>
          <strong>{booking.checkOut}</strong>
        </div>
        <div className="success-detail">
          <span>Payment</span>
          <strong>{booking.paymentStatus}</strong>
        </div>
        <div className="success-detail success-amount">
          <span>Total paid (demo)</span>
          <strong>₹{booking.total.toLocaleString("en-IN")}</strong>
        </div>

        <Link className="success-primary-btn" to="/my-bookings">
          <CalendarCheck size={18} /> View My Bookings
        </Link>
        <Link className="success-secondary-link" to="/hotels">
          Explore more hotels
        </Link>
      </section>
    </main>
  );
}
