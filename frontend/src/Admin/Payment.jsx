import { SMARTSTAY_API_BASE } from "../apiBase.js";

import { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { CreditCard, ShieldCheck, ArrowLeft } from "lucide-react";
import "./Payment.css";

const API_URL = (SMARTSTAY_API_BASE + "/api/bookings");

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Payment() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const booking = state?.booking;

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now);
  const expires = booking?.holdExpiresAt ? new Date(booking.holdExpiresAt).getTime()
    : booking?.createdAt ? new Date(booking.createdAt).getTime() + 15 * 60 * 1000 : null;
  const seconds = expires ? Math.max(0, Math.ceil((expires - now) / 1000)) : null;
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!booking) {
    return (
      <main className="payment-page">
        <h2>No booking details found</h2>
        <Link to="/booking">Start a booking</Link>
      </main>
    );
  }

  const bookingId = booking._id || booking.id;
  const total = Number(booking.total);

  async function payNow() {
    if (processing) return;

    setError("");

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Please login before making a payment.");
      navigate("/login");
      return;
    }

    if (!bookingId || !Number.isFinite(total) || total <= 0) {
      setError("Invalid booking details. Please create your booking again.");
      return;
    }

    setProcessing(true);

    try {
      // 1. Load Razorpay Checkout
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error("Razorpay could not load. Check your internet connection.");
      }

      // 2. Create an order on the backend
      const orderResponse = await fetch(
        `${API_URL}/${bookingId}/create-payment-order`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(orderData.message || "Could not create payment order.");
      }

      if (!orderData.orderId || !orderData.keyId) {
        throw new Error("Payment order details are incomplete.");
      }

      // 3. Open Razorpay Checkout
      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "SmartStay",
        description: `Hotel booking: ${booking.hotelName}`,
        order_id: orderData.orderId,
        prefill: {},
        theme: {
          color: "#c9a227",
        },

        // 4. Verify payment on the backend
        handler: async function (response) {
          try {
            const verifyResponse = await fetch(
              `${API_URL}/${bookingId}/verify-payment`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok) {
              throw new Error(
                verifyData.message || "Payment verification failed."
              );
            }

            navigate("/booking-success", {
              state: {
                booking: {
                  ...booking,
                  ...(verifyData.booking || {}),
                  id: verifyData.booking?._id || bookingId,
                  status: "Confirmed",
                  paymentStatus: "Paid",
                },
              },
              replace: true,
            });
          } catch (err) {
            setError(
              err.message ||
                "Payment verification failed. Please check My Bookings before retrying."
            );
            setProcessing(false);
          }
        },

        modal: {
          ondismiss: function () {
            setProcessing(false);
          },
        },
      };

      const checkout = new window.Razorpay(options);

      checkout.on("payment.failed", function (response) {
        setError(
          response.error?.description ||
            "Payment failed. Please try again."
        );
        setProcessing(false);
      });

      checkout.open();
    } catch (err) {
      setError(err.message || "Unable to start payment.");
      setProcessing(false);
    }
  }

  return (
    <main className="payment-page">
      <div className="payment-container">
        <Link to="/booking" className="payment-back">
        </Link>

        <header className="payment-heading">
          <h1>Complete your payment</h1>
        </header>

        <div className="payment-grid">
          <section className="payment-card">
            <h2>
              <CreditCard size={22} /> Payment method
            </h2>

            <div className="payment-method">
              <ShieldCheck size={19} />
              UPI, Cards and other methods available in Razorpay Checkout
            </div>

            {seconds !== null && <p role="status">{seconds > 0
              ? "Room hold expires in " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
              : "Room hold expired. Please start a new booking."}</p>}
            {error && (
              <p className="payment-warning" role="alert">
                {error}
              </p>
            )}

           
            <button
              type="button"
              className="payment-pay-btn"
              onClick={payNow}
              disabled={processing || seconds === 0}
            >
              {processing
                ? "Opening payment..."
                : `Pay ₹${total.toLocaleString("en-IN")}`}
            </button>
          </section>

          <aside className="payment-card payment-order">
            <img src={booking.image} alt={booking.hotelName} />
            <h2>{booking.hotelName}</h2>
            <p>{booking.city}</p>

            <div>
              <span>Check-in</span>
              <strong>{booking.checkIn}</strong>
            </div>
            <div>
              <span>Check-out</span>
              <strong>{booking.checkOut}</strong>
            </div>
            <div>
              <span>Guests</span>
              <strong>{booking.guests}</strong>
            </div>
            <div>
              <span>Room</span>
              <strong>
                {booking.room} × {booking.rooms}
              </strong>
            </div>
            <div>
              <span>Nights</span>
              <strong>{booking.nights}</strong>
            </div>

            <div className="payment-total">
              <span>Total</span>
              <strong>₹{total.toLocaleString("en-IN")}</strong>
            </div>

            <p className="payment-safe">
              <ShieldCheck size={17} /> Razorpay checkout
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
