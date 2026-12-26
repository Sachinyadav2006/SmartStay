import { SMARTSTAY_API_BASE } from "../apiBase.js";

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CalendarDays, Users, BedDouble, MapPin, ShieldCheck } from "lucide-react";
import "./Booking.css";
import { PriceCalendar, useExperience, translate } from "../pages/StayFeatures";

const today = new Date();
const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

export default function Booking() {
  const [prefs] = useExperience();
  const t = (text) => translate(prefs.language, text);
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [hotels, setHotels] = useState([]);
  const [hotelsLoading, setHotelsLoading] = useState(true);
  const [hotelId, setHotelId] = useState(params.get("hotelId") || "");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("1");
  const [room, setRoom] = useState("Standard");
  const [rooms, setRooms] = useState("1");
  const [error, setError] = useState("");
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [availability, setAvailability] = useState(null);
  const [availabilityError, setAvailabilityError] = useState(null);
  const availabilityKey = hotelId && checkIn && checkOut && checkOut > checkIn
    ? [hotelId, checkIn, checkOut, rooms].join("|") : "";

  useEffect(() => {
    let mounted = true;
    fetch((SMARTSTAY_API_BASE + "/api/hotels"))
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load hotels.");
        return data;
      })
      .then((data) => {
        if (!mounted) return;
        const hotelList = data.hotels || [];
        setHotels(hotelList);
        const selectedHotel = hotelList.find((item) => String(item.id) === String(params.get("hotelId")))
          || hotelList.find((item) => item.bookable)
          || hotelList[0];
        if (selectedHotel) {
          setHotelId(String(selectedHotel.id));
          setRoom(Object.keys(selectedHotel.roomRates || {})[0] || "Standard");
        }
      })
      .catch((fetchError) => { if (mounted) setError(fetchError.message); })
      .finally(() => { if (mounted) setHotelsLoading(false); });
    return () => { mounted = false; };
  }, [params]);

  useEffect(() => {
    if (!availabilityKey) return undefined;
    const controller = new AbortController();
    setAvailability(null);
    setAvailabilityError(null);
    const query = new URLSearchParams({ checkIn, checkOut, rooms });
    fetch((SMARTSTAY_API_BASE + "/api/hotels/") + encodeURIComponent(hotelId) + "/availability?" + query, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to check availability.");
        return data;
      })
      .then((data) => {
        setAvailability({ key: availabilityKey, ...data });
        setAvailabilityError(null);
        setRoom((current) => data.options.some((option) => option.type === current && option.nightlyTotal !== null)
          ? current : data.options.find((option) => option.nightlyTotal !== null)?.type || "");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setAvailabilityError({ key: availabilityKey, message: error.message });
      });
    return () => controller.abort();
  }, [availabilityKey, hotelId, checkIn, checkOut, rooms]);

  const hotel = hotels.find((item) => String(item.id) === String(hotelId)) || hotels[0] || {
    id: "", name: "No active hotel available", city: "", price: 0, image: "", roomRates: {}, bookable: false,
  };
  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    return Math.round(
      (new Date(`${checkOut}T00:00:00`) -
        new Date(`${checkIn}T00:00:00`)) / 86400000
    );
  }, [checkIn, checkOut]);

  const liveAvailability = availability?.key === availabilityKey ? availability : null;
  const liveError = availabilityError?.key === availabilityKey ? availabilityError.message : "";
  const selectedOption = liveAvailability?.options.find((option) => option.type === room);
  const roomPrice = selectedOption?.nightlyTotal ?? (availabilityKey ? 0 : hotel.roomRates?.[room] || 0);
  const subtotal = availabilityKey ? roomPrice * nights : 0;
  const taxes = Math.round(subtotal * 0.12);
  const discount = appliedCoupon && subtotal + taxes >= 1000 ? Math.min(500, Math.round((subtotal + taxes) * 0.1)) : 0;
  const total = subtotal + taxes - discount;
  function applyCoupon() {
    const code = coupon.trim().toUpperCase();
    if (code !== "SMARTSTAY10" || subtotal + taxes < 1000) {
      setAppliedCoupon(""); setCouponMessage("Use SMARTSTAY10 on a total of ₹1,000 or more."); return;
    }
    setAppliedCoupon(code); setCouponMessage("Coupon applied.");
  }


async function confirmBooking(e) {
  e.preventDefault();
  setError("");

  if (!hotel.id || !hotel.bookable) {
    setError("This hotel has no available rooms yet.");
    return;
  }

  if (!checkIn || !checkOut || nights <= 0) {
    setError("Please select a valid check-in and check-out date.");
    return;
  }

  if (checkIn < localToday) {
    setError("Check-in date cannot be in the past.");
    return;
  }

  if (checkOut <= checkIn) {
    setError("Check-out must be after check-in.");
    return;
  }

  if (!liveAvailability || selectedOption?.nightlyTotal == null) {
    setError("Check room availability for your selected dates and room count.");
    return;
  }
  const token = localStorage.getItem("token");

  if (!token) {
    setError("Please login before making a booking.");
    navigate("/login");
    return;
  }

  try {
    const response = await fetch((SMARTSTAY_API_BASE + "/api/bookings"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        hotelId: hotel.id,
        checkIn,
        checkOut,
        guests: Number(guests),
        room,
        rooms: Number(rooms),
        couponCode: discount ? appliedCoupon : "",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not create booking.");
    }

    if (!data.booking?._id) {
      throw new Error("Booking was saved, but its ID was not returned.");
    }

    navigate("/payment", {
      state: {
        booking: {
          ...data.booking,
          id: data.booking._id,
        },
      },
    });
  } catch (error) {
    setError(error.message || "Unable to connect to the server.");
  }
}

   
  
 

  return (
    <main className="booking-page">
      <section className="booking-heading">
        <span className="booking-eyebrow">SMARTSTAY • YOUR NEXT STAY</span>
        <h1>Make yourself <span>at home.</span></h1>
        <p>Choose your dates, personalize your room, and review your stay.</p>
      </section>

      <div className="booking-layout">
        <form className="booking-form-card" onSubmit={confirmBooking}>
          <div className="booking-card-heading">
            <div>
              <span className="booking-step">STEP 01</span>
              <h2>Your reservation</h2>
            </div>
            <CalendarDays size={24} />
          </div>

          <PriceCalendar hotelId={hotelId} onSelect={(date) => {
            setCheckIn(date);
            if (!checkOut || checkOut <= date) setCheckOut(new Date(new Date(date + "T00:00:00Z").getTime() + 86400000).toISOString().slice(0, 10));
          }} />

          <label className="booking-field">
            {t("Choose hotel")}
            <select value={hotelId} onChange={(e) => {
              const selectedHotel = hotels.find((item) => String(item.id) === e.target.value);
              setHotelId(e.target.value);
              setRoom(Object.keys(selectedHotel?.roomRates || {})[0] || "Standard");
            }} disabled={hotelsLoading || !hotels.length}>
              {hotels.map((item) => (
                <option key={item.id} value={item.id} disabled={!item.bookable}>
                  {item.bookable ? item.name + " — from ₹" + item.price.toLocaleString("en-IN") + "/night" : item.name + " — no available rooms"}
                </option>
              ))}
              {!hotels.length && <option value="">{hotelsLoading ? "Loading hotels…" : "No active hotels available"}</option>}
            </select>
          </label>

          <div className="booking-date-grid">
            <label className="booking-field">
              {t("Check-in")}
              <input
                type="date"
                min={localToday}
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
              />
            </label>
            <label className="booking-field">
              {t("Check-out")}
              <input
                type="date"
                min={checkIn || localToday}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="booking-date-grid">
            <label className="booking-field">
              <span><Users size={16} /> {t("Guests")}</span>
              <select value={guests} onChange={(e) => setGuests(e.target.value)}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>{n} guest{n > 1 ? "s" : ""}</option>
                ))}
              </select>
            </label>
            <label className="booking-field">
              <span><BedDouble size={16} /> {t("Rooms")}</span>
              <select value={rooms} onChange={(e) => setRooms(e.target.value)}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>{n} room{n > 1 ? "s" : ""}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="booking-field">
            {t("Room category")}
            <select value={room} onChange={(e) => setRoom(e.target.value)} disabled={availabilityKey ? !liveAvailability : !Object.keys(hotel.roomRates || {}).length}>
              {availabilityKey && liveAvailability
                ? liveAvailability.options.map((option) => <option key={option.type} value={option.type} disabled={option.nightlyTotal === null}>
                    {option.type} room · {option.available} available
                  </option>)
                : Object.keys(hotel.roomRates || {}).map((type) => <option key={type} value={type}>{type} room</option>)}
              {!Object.keys(hotel.roomRates || {}).length && !liveAvailability && <option value="">No rooms available</option>}
            </select>
          </label>

          <div className="stay-coupon">
            <label className="booking-field">{t("Coupon code")}
              <input value={coupon} placeholder="SMARTSTAY10" onChange={(e) => {
                setCoupon(e.target.value); setAppliedCoupon(""); setCouponMessage("");
              }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }} />
            </label>
            <button type="button" className="stay-chip" onClick={applyCoupon}>{t("Apply")}</button>
            {couponMessage && <p role="status">{couponMessage}</p>}
          </div>
          {availabilityKey && !liveAvailability && !liveError && <p role="status">Checking room availability…</p>}
          {liveError && <p className="booking-error" role="alert">{liveError}</p>}
          {liveAvailability && !liveAvailability.options.some((option) => option.nightlyTotal !== null) &&
            <p className="booking-error" role="status">No rooms are available for these dates and room count.</p>}
          {error && <p className="booking-error" role="alert">{error}</p>}

          <button className="booking-confirm-btn" type="submit" disabled={hotelsLoading || !hotel.bookable || !liveAvailability || selectedOption?.nightlyTotal == null}>
            {t("Continue to payment")} <span>↗</span>
          </button>
          
         
        </form>

        <aside className="booking-summary-card">
          <div className="booking-image-wrap">
            <img src={hotel.image} alt={hotel.name} />
            <span className="booking-image-label">YOUR SELECTED STAY</span>
          </div>

          <div className="booking-summary-content">
            <span className="booking-eyebrow">THE SMARTSTAY COLLECTION</span>
            <h2>{hotel.name}</h2>
            <p className="booking-location"><MapPin size={16} /> {hotel.city}</p>

            <div className="booking-summary-row">
              <span>{availabilityKey ? "Rooms per night" : "Room rate"}</span>
              <strong>₹{roomPrice.toLocaleString("en-IN")} / night</strong>
            </div>
            <div className="booking-summary-row">
              <span>Duration</span>
              <strong>{nights} night{nights === 1 ? "" : "s"}</strong>
            </div>
            <div className="booking-summary-row">
              <span>Rooms</span>
              <strong>{rooms}</strong>
            </div>
            <div className="booking-summary-row">
              <span>Tax (12%)</span>
              <strong>₹{taxes.toLocaleString("en-IN")}</strong>
            </div>
            {discount > 0 && <div className="booking-summary-row"><span>Coupon discount</span><strong>−₹{discount.toLocaleString("en-IN")}</strong></div>}
            <div className="booking-total-row">
              <span>Total</span>
              <strong>₹{total.toLocaleString("en-IN")}</strong>
            </div>
             <p className="booking-secure-note"> 
              <ShieldCheck size={18} />
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}











