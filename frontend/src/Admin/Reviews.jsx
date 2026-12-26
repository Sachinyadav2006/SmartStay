import { SMARTSTAY_API_BASE } from "../apiBase.js";

// import React, { useMemo, useState } from "react";
// import { Link } from "react-router-dom";
// import "./Reviews.css";

// const initialReviews = [
//   {
//     id: 1,
//     name: "Aarav Sharma",
//     hotel: "The Grand Palace",
//     location: "Jaipur, Rajasthan",
//     rating: 5,
//     category: "Service",
//     date: "Oct 12, 2026",
//     status: "Published",
//     comment:
//       "Wonderful stay! The room was spotless, the staff was welcoming, and the overall experience was excellent.",
//     avatar: "A",
//   },
//   {
//     id: 2,
//     name: "Priya Verma",
//     hotel: "Royal Orchid Suites",
//     location: "Lucknow, Uttar Pradesh",
//     rating: 4,
//     category: "Cleanliness",
//     date: "Oct 10, 2026",
//     status: "Published",
//     comment:
//       "Comfortable rooms and a great location. Breakfast was good, and check-in was quick and easy.",
//     avatar: "P",
//   },
//   {
//     id: 3,
//     name: "Rahul Singh",
//     hotel: "The Grand Palace",
//     location: "Jaipur, Rajasthan",
//     rating: 3,
//     category: "Comfort",
//     date: "Oct 08, 2026",
//     status: "Reported",
//     comment:
//       "The hotel was nice overall, but the room service could be faster during busy hours.",
//     avatar: "R",
//   },
// ];

// const categories = ["Service", "Cleanliness", "Comfort", "Location", "Value"];

// export default function Reviews() {
//   const [activeTab, setActiveTab] = useState("Incoming");
//   const [search, setSearch] = useState("");
//   const [selectedRating, setSelectedRating] = useState("All");
//   const [showForm, setShowForm] = useState(false);
//   const [notice, setNotice] = useState("");

//   const [reviews, setReviews] = useState(() => {
//     try {
//       const saved = JSON.parse(localStorage.getItem("smartstayReviews"));
//       return Array.isArray(saved) ? saved : initialReviews;
//     } catch {
//       return initialReviews;
//     }
//   });

//   const [form, setForm] = useState({
//     hotel: "",
//     rating: 5,
//     category: "Service",
//     comment: "",
//   });

//   const saveReviews = (updated) => {
//     setReviews(updated);
//     localStorage.setItem("smartstayReviews", JSON.stringify(updated));
//   };

//   const published = reviews.filter(
//     (review) => review.status !== "Reported"
//   );

//   const averageRating = published.length
//     ? (
//         published.reduce(
//           (sum, review) => sum + Number(review.rating || 0),
//           0
//         ) / published.length
//       ).toFixed(1)
//     : "—";

//   const filteredReviews = useMemo(() => {
//     return reviews.filter((review) => {
//       const matchesTab =
//         activeTab === "Incoming"
//           ? review.status !== "Reported"
//           : activeTab === "Published"
//             ? review.status === "Published"
//             : review.status === "Reported";

//       const query = search.toLowerCase();

//       const matchesSearch =
//         (review.name || "").toLowerCase().includes(query) ||
//         (review.hotel || "").toLowerCase().includes(query) ||
//         (review.comment || "").toLowerCase().includes(query);

//       const matchesRating =
//         selectedRating === "All" ||
//         Number(review.rating) === Number(selectedRating);

//       return matchesTab && matchesSearch && matchesRating;
//     });
//   }, [reviews, activeTab, search, selectedRating]);

//   const submitReview = (e) => {
//     e.preventDefault();

//     const newReview = {
//       id: Date.now(),
//       name: "You",
//       hotel: form.hotel.trim(),
//       location: "Hotel guest",
//       rating: Number(form.rating),
//       category: form.category,
//       date: new Date().toLocaleDateString("en-IN", {
//         day: "numeric",
//         month: "short",
//         year: "numeric",
//       }),
//       status: "Published",
//       comment: form.comment.trim(),
//       avatar: "Y",
//     };

//     saveReviews([newReview, ...reviews]);
//     setForm({
//       hotel: "",
//       rating: 5,
//       category: "Service",
//       comment: "",
//     });
//     setShowForm(false);
//     setActiveTab("Published");
//     setNotice("Your review has been saved.");
//   };

//   const updateStatus = (id, status) => {
//     saveReviews(
//       reviews.map((review) =>
//         review.id === id ? { ...review, status } : review
//       )
//     );
//     setNotice(`Review marked as ${status.toLowerCase()}.`);
//   };

//   return (
//     <div className="sr-page">
//       <aside className="sr-sidebar">
//         <Link to="/dashboard" className="sr-brand">
//           <span className="sr-brand-icon">S</span>
//           <span>Smart<span>Stay</span></span>
//         </Link>


//         <nav className="sr-nav">
//           <Link to="/dashboard" className="sr-nav-item">
//             <span>⌂</span> Dashboard
//           </Link>
//           <Link to="/my-bookings" className="sr-nav-item">
//             <span>▤</span> My Bookings
//           </Link>
//           <Link to="/reviews" className="sr-nav-item sr-nav-active">
//             <span>☆</span> Reviews
//           </Link>
//           <Link to="/messages" className="sr-nav-item">
//             <span>✉</span> Messages
//           </Link>
//           <Link to="/profile" className="sr-nav-item">
//             <span>♙</span> Profile
//           </Link>
//           <Link to="/settings" className="sr-nav-item">
//             <span>⚙</span> Settings
//           </Link>
//         </nav>

//         <div className="sr-sidebar-help">
//           <span>✦</span>
//           <Link to="/contact">Contact support ↗</Link>
//         </div>
//       </aside>

//       <main className="sr-main">
//         <header className="sr-topbar">
//           <div>
//             <h1>Reviews & Feedback</h1>
//           </div>
//           <button
//             className="sr-primary-btn"
//             onClick={() => {
//               setShowForm(!showForm);
//               setNotice("");
//             }}
//           >
//             + Write a Review
//           </button>
//         </header>

//         {notice && (
//           <div className="sr-notice" role="status">
//             <span>✓</span> {notice}
//             <button onClick={() => setNotice("")} aria-label="Dismiss">
//               ×
//             </button>
//           </div>
//         )}

//         <section className="sr-overview">
//           <article className="sr-summary-card sr-rating-card">
//             <div>
//               <span className="sr-card-label">AVERAGE RATING</span>
//               <div className="sr-rating-number">
//                 {averageRating} <span>★</span>
//               </div>
//               <p>Across your published reviews</p>
//             </div>
//             <div className="sr-summary-icon">★</div>
//           </article>

//           <article className="sr-summary-card">
//             <div>
//               <span className="sr-card-label">TOTAL REVIEWS</span>
//               <div className="sr-stat-number">{reviews.length}</div>
//               <p>All saved reviews</p>
//             </div>
//             <div className="sr-summary-icon">▤</div>
//           </article>

//           <article className="sr-summary-card">
//             <div>
//               <span className="sr-card-label">PUBLISHED</span>
//               <div className="sr-stat-number">
//                 {reviews.filter((r) => r.status === "Published").length}
//               </div>
//               <p>Visible in your review history</p>
//             </div>
//             <div className="sr-summary-icon">✓</div>
//           </article>
//         </section>

//         {showForm && (
//           <section className="sr-panel sr-write-panel">
//             <div className="sr-panel-heading">
//               <div>
//                 <h2>SHARE YOUR EXPERIENCE</h2>
//               </div>
//               <button
//                 className="sr-close-btn"
//                 onClick={() => setShowForm(false)}
//                 aria-label="Close form"
//               >
//                 ×
//               </button>
//             </div>

         
// <form className="sr-form" onSubmit={submitReview}>
//   <label>
//     Hotel Name
//     <input
//       type="text"
//       value={form.hotel}
//       onChange={(e) =>
//         setForm({ ...form, hotel: e.target.value })
//       }
//       placeholder="Enter the hotel name"
//       required
//     />
//   </label>

//   <label>
//     Your Rating
//     <select
//       value={form.rating}
//       onChange={(e) =>
//         setForm({ ...form, rating: Number(e.target.value) })
//       }
//       required
//     >
//       <option value={5}>★★★★★ — Excellent</option>
//       <option value={4}>★★★★ — Very Good</option>
//       <option value={3}>★★★ — Good</option>
//       <option value={2}>★★ — Fair</option>
//       <option value={1}>★ — Poor</option>
//     </select>
//   </label>

//   <label>
//     Review Category
//     <select
//       value={form.category}
//       onChange={(e) =>
//         setForm({ ...form, category: e.target.value })
//       }
//       required
//     >
//       {categories.map((category) => (
//         <option key={category} value={category}>
//           {category}
//         </option>
//       ))}
//     </select>
//   </label>

//   <label className="sr-full-width">
//     Your Feedback
//     <textarea
//       rows={4}
//       value={form.comment}
//       onChange={(e) =>
//         setForm({ ...form, comment: e.target.value })
//       }
    
//     />
//   </label>

//   <button className="sr-primary-btn" type="submit">
//     Submit Review <span aria-hidden="true">↗</span>
//   </button>
// </form>

//           </section>
//         )}

//         <section className="sr-panel sr-reviews-panel">
//           <div className="sr-panel-heading">
//             <div>
//               <h2> YOUR FEEDBACK</h2>
//             </div>
//             <span className="sr-count-pill">{reviews.length} total</span>
//           </div>

//           <div className="sr-tabs">
//             {["Incoming", "Published", "Reported"].map((tab) => (
//               <button
//                 key={tab}
//                 className={activeTab === tab ? "sr-tab sr-tab-active" : "sr-tab"}
//                 onClick={() => setActiveTab(tab)}
//               >
//                 {tab}
//                 <span>
//                   {tab === "Incoming"
//                     ? reviews.filter((r) => r.status !== "Reported").length
//                     : reviews.filter((r) => r.status === tab).length}
//                 </span>
//               </button>
//             ))}
//           </div>

//           <div className="sr-toolbar">
//             <div className="sr-search">
//               <span>⌕</span>
//               <input
//                 value={search}
//                 onChange={(e) => setSearch(e.target.value)}
//                 placeholder="Search hotel or review..."
//                 aria-label="Search reviews"
//               />
//             </div>

//             <select
//               value={selectedRating}
//               onChange={(e) => setSelectedRating(e.target.value)}
//               aria-label="Filter by rating"
//               className="sr-filter"
//             >
//               <option value="All">All ratings</option>
//               {[5, 4, 3, 2, 1].map((rating) => (
//                 <option value={rating} key={rating}>
//                   {rating} stars
//                 </option>
//               ))}
//             </select>
//           </div>

//           <div className="sr-review-list">
//             {filteredReviews.length === 0 ? (
//               <div className="sr-empty">
//                 <span>☆</span>
//                 <h3>No reviews found</h3>
//                 <p>Try another filter or write your first review.</p>
//               </div>
//             ) : (
//               filteredReviews.map((review) => (
//                 <article className="sr-review-item" key={review.id}>
//                   <div className="sr-review-avatar">
//                     {review.avatar || (review.name || "G").charAt(0)}
//                   </div>

//                   <div className="sr-review-content">
//                     <div className="sr-review-head">
//                       <div>
//                         <h3>{review.name || "Guest"}</h3>
//                         <p className="sr-hotel-line">
//                           {review.hotel}
//                           {review.location ? ` · ${review.location}` : ""}
//                         </p>
//                       </div>
//                       <span className="sr-review-date">{review.date}</span>
//                     </div>

//                     <div className="sr-review-meta">
//                       <span className="sr-stars">
//                         {"★".repeat(Number(review.rating || 0))}
//                         {"☆".repeat(5 - Number(review.rating || 0))}
//                       </span>
//                       <span className="sr-category">
//                         {review.category || "Hotel stay"}
//                       </span>
//                       <span
//                         className={`sr-status sr-status-${(
//                           review.status || "Published"
//                         ).toLowerCase()}`}
//                       >
//                         {review.status || "Published"}
//                       </span>
//                     </div>

//                     <p className="sr-review-comment">{review.comment}</p>

//                     <div className="sr-review-actions">
//                       {review.status === "Reported" ? (
//                         <button
//                           onClick={() => updateStatus(review.id, "Published")}
//                         >
//                           Restore review
//                         </button>
//                       ) : (
//                         <button
//                           onClick={() => updateStatus(review.id, "Reported")}
//                         >
//                           Report
//                         </button>
//                       )}
//                       <button
//                         className="sr-delete-btn"
//                         onClick={() =>
//                           saveReviews(
//                             reviews.filter((item) => item.id !== review.id)
//                           )
//                         }
//                       >
//                         Delete
//                       </button>
//                     </div>
//                   </div>
//                 </article>
//               ))
//             )}
//           </div>
//         </section>

      
//       </main>
//     </div>
//   );
// }







import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./Reviews.css";

// Backend configuration
const API_URL = (SMARTSTAY_API_BASE + "/api/reviews");

// Token storage: apne login code ke actual key se match karna.
// Common token keys automatically check hongi.
const getToken = () => {
  const keys = ["token", "authToken", "accessToken", "jwt", "userToken"];
  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }

  try {
    const auth = JSON.parse(localStorage.getItem("auth"));
    if (auth?.token) return auth.token;
    const user = JSON.parse(localStorage.getItem("user"));
    if (user?.token) return user.token;
  } catch {
    // Ignore invalid stored JSON
  }

  return null;
};

const formatDate = (date) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getHotelName = (hotel) => {
  if (!hotel) return "Hotel";
  if (typeof hotel === "string") return hotel;
  return hotel.name || hotel.hotelName || "Hotel";
};

const getUserName = (user) => {
  if (!user) return "Guest";
  if (typeof user === "string") return "Guest";
  return user.name || user.fullName || "Guest";
};

export default function Reviews() {
  const [activeTab, setActiveTab] = useState("Incoming");
  const [search, setSearch] = useState("");
  const [selectedRating, setSelectedRating] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [reviews, setReviews] = useState([]);
  const [hotelOptions, setHotelOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    hotel: "",
    hotelId: "",
    rating: 5,
    comment: "",
  });

  const [editingId, setEditingId] = useState(null);

  const request = useCallback(async (url, options = {}) => {
    const token = getToken();

    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      throw new Error(data.message || `Request failed (${response.status})`);
    }

    return data;
  }, []);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await request(`${API_URL}/my-reviews`);
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    } catch (err) {
      setError(err.message || "Reviews load nahi ho paaye.");
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    let mounted = true;
    request((SMARTSTAY_API_BASE + "/api/hotels"))
      .then((data) => {
        if (mounted) setHotelOptions((data.hotels || []).filter((hotel) => hotel.id && hotel.name));
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, [request]);

  const resetForm = () => {
    setForm({ hotel: "", hotelId: "", rating: 5, comment: "" });
    setEditingId(null);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice("");
    setError("");

    try {
      const payload = {
        rating: Number(form.rating),
        comment: form.comment.trim(),
      };

      if (editingId) {
        const data = await request(`${API_URL}/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        setNotice(data.message || "Review updated successfully.");
      } else {
        if (!form.hotel.trim()) {
          throw new Error("Hotel name enter karo.");
        }

        const data = await request(API_URL, {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            hotelName: form.hotel.trim(),
            hotelId: form.hotelId || undefined,
          }),
        });

        setNotice(data.message || "Review submitted successfully.");
      }

      resetForm();
      setShowForm(false);
      await fetchReviews();
    } catch (err) {
      setError(err.message || "Review save nahi ho paaya.");
    } finally {
      setSubmitting(false);
    }
  };

  const editReview = (review) => {
    setEditingId(review._id);
    setForm({
      hotel: "",
      hotelId: "",
      rating: Number(review.rating),
      comment: review.comment || "",
    });
    setShowForm(true);
    setNotice("");
    setError("");
  };

  const deleteReview = async (reviewId) => {
    if (!window.confirm("Kya tum ye review delete karna chahte ho?")) {
      return;
    }

    setError("");
    setNotice("");

    try {
      const data = await request(`${API_URL}/${reviewId}`, {
        method: "DELETE",
      });

      setNotice(data.message || "Review deleted successfully.");
      await fetchReviews();
    } catch (err) {
      setError(err.message || "Review delete nahi ho paaya.");
    }
  };

  const averageRating = reviews.length
    ? (
        reviews.reduce(
          (sum, review) => sum + Number(review.rating || 0),
          0
        ) / reviews.length
      ).toFixed(1)
    : "—";

  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
     const hotelName = review.hotelName || getHotelName(review.hotel);
      // const hotelName = getHotelName(review.hotel);
      const userName = getUserName(review.user);
      const query = search.toLowerCase();

      const matchesSearch =
        userName.toLowerCase().includes(query) ||
        hotelName.toLowerCase().includes(query) ||
        (review.comment || "").toLowerCase().includes(query);

      const matchesRating =
        selectedRating === "All" ||
        Number(review.rating) === Number(selectedRating);

      return matchesSearch && matchesRating;
    });
  }, [reviews, search, selectedRating]);

  return (
    <div className="sr-page">
      <aside className="sr-sidebar">
        <Link to="/dashboard" className="sr-brand">
          <span className="sr-brand-icon">S</span>
          <span>Smart<span>Stay</span></span>
        </Link>

        <nav className="sr-nav">
          <Link to="/dashboard" className="sr-nav-item">
            <span>⌂</span> Dashboard
          </Link>
          <Link to="/my-bookings" className="sr-nav-item">
            <span>▤</span> My Bookings
          </Link>
          <Link to="/reviews" className="sr-nav-item sr-nav-active">
            <span>☆</span> Reviews
          </Link>
          <Link to="/messages" className="sr-nav-item">
            <span>✉</span> Messages
          </Link>
          <Link to="/profile" className="sr-nav-item">
            <span>♙</span> Profile
          </Link>
          <Link to="/settings" className="sr-nav-item">
            <span>⚙</span> Settings
          </Link>
        </nav>

        <div className="sr-sidebar-help">
          <span>✦</span>
          <Link to="/contact">Contact support ↗</Link>
        </div>
      </aside>

      <main className="sr-main">
        <header className="sr-topbar">
          <div>
            <h1>Reviews & Feedback</h1>
          </div>

          <button
            className="sr-primary-btn"
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
              setNotice("");
              setError("");
            }}
          >
            + Write a Review
          </button>
        </header>

        {notice && (
          <div className="sr-notice" role="status">
            <span>✓</span> {notice}
            <button onClick={() => setNotice("")} aria-label="Dismiss">
              ×
            </button>
          </div>
        )}

        {error && (
          <div className="sr-notice" role="alert">
            {error}
            <button onClick={() => setError("")} aria-label="Dismiss">
              ×
            </button>
          </div>
        )}

        <section className="sr-overview">
          <article className="sr-summary-card sr-rating-card">
            <div>
              <span className="sr-card-label">AVERAGE RATING</span>
              <div className="sr-rating-number">
                {averageRating} <span>★</span>
              </div>
              <p>Across your reviews</p>
            </div>
            <div className="sr-summary-icon">★</div>
          </article>

          <article className="sr-summary-card">
            <div>
              <span className="sr-card-label">TOTAL REVIEWS</span>
              <div className="sr-stat-number">{reviews.length}</div>
              <p>Reviews from database</p>
            </div>
            <div className="sr-summary-icon">▤</div>
          </article>

          <article className="sr-summary-card">
            <div>
              <span className="sr-card-label">FIVE STAR REVIEWS</span>
              <div className="sr-stat-number">
                {reviews.filter((r) => Number(r.rating) === 5).length}
              </div>
              <p>Rated five stars</p>
            </div>
            <div className="sr-summary-icon">✓</div>
          </article>
        </section>

        {showForm && (
          <section className="sr-panel sr-write-panel">
            <div className="sr-panel-heading">
              <div>
                <h2>{editingId ? "UPDATE YOUR REVIEW" : "SHARE YOUR EXPERIENCE"}</h2>
              </div>
              <button
                className="sr-close-btn"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form className="sr-form" onSubmit={submitReview}>
              {!editingId && (
                <label>
                  Hotel Name
                  {hotelOptions.length ? (
                    <select value={form.hotelId} required onChange={(e) => {
                      const hotel = hotelOptions.find((item) => item.id === e.target.value);
                      setForm({ ...form, hotelId: e.target.value, hotel: hotel?.name || "" });
                    }}>
                      <option value="">Select a hotel</option>
                      {hotelOptions.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name}{hotel.city ? " — " + hotel.city : ""}</option>)}
                    </select>
                  ) : (
                    <input type="text" value={form.hotel}
                      onChange={(e) => setForm({ ...form, hotel: e.target.value, hotelId: "" })}
                      placeholder="Enter hotel name" required />
                  )}
                </label>
              )}

              <label>
                Your Rating
                <select
                  value={form.rating}
                  onChange={(e) =>
                    setForm({ ...form, rating: Number(e.target.value) })
                  }
                  required
                >
                  <option value={5}>★★★★★ — Excellent</option>
                  <option value={4}>★★★★ — Very Good</option>
                  <option value={3}>★★★ — Good</option>
                  <option value={2}>★★ — Fair</option>
                  <option value={1}>★ — Poor</option>
                </select>
              </label>

              <label className="sr-full-width">
                Your Feedback
                <textarea
                  rows={4}
                  value={form.comment}
                  onChange={(e) =>
                    setForm({ ...form, comment: e.target.value })
                  }
                  placeholder="Write your experience..."
                  minLength={3}
                  maxLength={1000}
                  required
                />
              </label>

              <button
                className="sr-primary-btn"
                type="submit"
                disabled={submitting}
              >
                {submitting
                  ? "Please wait..."
                  : editingId
                    ? "Update Review"
                    : "Submit Review"}
                <span aria-hidden="true"> ↗</span>
              </button>
            </form>
          </section>
        )}

        <section className="sr-panel sr-reviews-panel">
          <div className="sr-panel-heading">
            <div>
              <h2>YOUR FEEDBACK</h2>
            </div>
            <span className="sr-count-pill">{reviews.length} total</span>
          </div>

          <div className="sr-tabs">
            <button className="sr-tab sr-tab-active" type="button">
              My Reviews <span>{reviews.length}</span>
            </button>
          </div>

          <div className="sr-toolbar">
            <div className="sr-search">
              <span>⌕</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search hotel or review..."
                aria-label="Search reviews"
              />
            </div>

            <select
              value={selectedRating}
              onChange={(e) => setSelectedRating(e.target.value)}
              aria-label="Filter by rating"
              className="sr-filter"
            >
              <option value="All">All ratings</option>
              {[5, 4, 3, 2, 1].map((rating) => (
                <option value={rating} key={rating}>
                  {rating} stars
                </option>
              ))}
            </select>
          </div>

          <div className="sr-review-list">
            {loading ? (
              <div className="sr-empty">
                <h3>Loading reviews...</h3>
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="sr-empty">
                <span>☆</span>
                <h3>No reviews found</h3>
                <p>
                  {reviews.length === 0
                    ? "You have not submitted any reviews yet."
                    : "Try another search or rating filter."}
                </p>
              </div>
            ) : (
              filteredReviews.map((review) => {
                const userName = getUserName(review.user);
                const hotelName = review.hotelName || getHotelName(review.hotel);

                return (
                  <article className="sr-review-item" key={review._id}>
                    <div className="sr-review-avatar">
                      {userName.charAt(0).toUpperCase()}
                    </div>

                    <div className="sr-review-content">
                      <div className="sr-review-head">
                        <div>
                          <h3>{userName}</h3>
                          <p className="sr-hotel-line">{hotelName}</p>
                        </div>
                        <span className="sr-review-date">
                          {formatDate(review.createdAt)}
                        </span>
                      </div>

                      <div className="sr-review-meta">
                        <span className="sr-stars">
                          {"★".repeat(Number(review.rating || 0))}
                          {"☆".repeat(5 - Number(review.rating || 0))}
                        </span>
                        <span className="sr-category">Hotel Review</span>
                      </div>

                      <p className="sr-review-comment">{review.comment}</p>
                      {review.managerReply && (
                        <div className="sr-manager-reply">
                          <strong>Manager reply</strong>
                          <p>{review.managerReply}</p>
                        </div>
                      )}

                      <div className="sr-review-actions">
                        <button
                          type="button"
                          onClick={() => editReview(review)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="sr-delete-btn"
                          onClick={() => deleteReview(review._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
