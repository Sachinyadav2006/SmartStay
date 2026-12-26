import { SMARTSTAY_API_BASE } from "../apiBase.js";

import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  MapPin,
  Star,
  SlidersHorizontal,
  Wifi,
  Waves,
  Coffee,
  CarFront,
  Heart,
  ArrowUpRight,
  BedDouble,
  X,
} from "lucide-react";
import "./Hotels.css";
import { useExperience, useSavedHotels, translate, HotelMap, CompareHotels } from "./StayFeatures";

export const hotelData = [
  {
    id: 1,
    name: "The Grand Palace",
    location: "Jaipur, Rajasthan",
    city: "Jaipur",
    price: 1299,
    rating: 4.9,
    reviews: 248,
    type: "Luxury",
    facilities: ["Wi-Fi", "Pool", "Restaurant", "Parking"],
    image:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85",
    description: "An elegant retreat with refined rooms and beautiful surroundings.",
  },
  {
    id: 2,
    name: "Serene Valley Resort",
    location: "Manali, Himachal Pradesh",
    city: "Manali",
    price: 1350,
    rating: 4.8,
    reviews: 186,
    type: "Resort",
    facilities: ["Wi-Fi", "Restaurant", "Parking"],
    image:
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=85",
    description: "A peaceful mountain escape surrounded by natural beauty.",
  },
  {
    id: 3,
    name: "Coastal Paradise",
    location: "North Goa, Goa",
    city: "Goa",
    price: 1599,
    rating: 4.9,
    reviews: 312,
    type: "Resort",
    facilities: ["Wi-Fi", "Pool", "Restaurant", "Parking"],
    image:
      "https://images.unsplash.com/photo-1575429198097-0414ec08e8cd?auto=format&fit=crop&w=900&q=85",
    description: "A relaxing stay for beach lovers and weekend travellers.",
  },
  {
    id: 4,
    name: "Green Haven Retreat",
    location: "Munnar, Kerala",
    city: "Munnar",
    price: 1799,
    rating: 4.6,
    reviews: 154,
    type: "Resort",
    facilities: ["Wi-Fi", "Restaurant", "Parking"],
    image:
      "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=900&q=85",
    description: "A comfortable hideaway among lush green landscapes.",
  },
  {
    id: 5,
    name: "Urban Nest Hotel",
    location: "Civil Lines, Jhansi",
    city: "Jhansi",
    price: 1099,
    rating: 4.5,
    reviews: 97,
    type: "Budget",
    facilities: ["Wi-Fi", "Restaurant", "Parking"],
    image:
      "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=900&q=85",
    description: "A practical and comfortable option for city travellers.",
  },
  {
    id: 6,
    name: "Royal Heritage Stay",
    location: "Udaipur, Rajasthan",
    city: "Udaipur",
    price: 3199,
    rating: 4.7,
    reviews: 205,
    type: "Luxury",
    facilities: ["Wi-Fi", "Pool", "Restaurant"],
    image:
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=85",
    description: "A heritage-inspired escape for a special getaway.",
  },


  {
    id: 7,
    name: "Royal  Stay",
    location: "Kota, Rajasthan",
    city: "Kota",
    price: 2299,
    rating: 4.7,
    reviews: 205,
    type: "Maintains",
    facilities: ["Wi-Fi", "Pool", "Restaurant"],
    image:
     "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=900&q=80",
    description: "A heritage-inspired escape for a special getaway.",
  },

   {
    id: 8,
    name: "Heritage Stay",
    location: "Kota, Rajasthan",
    city: "Kanpur",
    price: 2990,
    rating: 4.7,
    reviews: 205,
    type: "Maintains",
    facilities: ["Wi-Fi", "Pool", "Restaurant"],
    image:
    "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80",
    description: "A heritage-inspired escape for a special getaway.",
  },
];

const facilityIcons = {
  "Wi-Fi": Wifi,
  Pool: Waves,
  Restaurant: Coffee,
  Parking: CarFront,
};

function HotelImage({ hotel }) {
  const [imageIndex, setImageIndex] = useState(0);
  const images = [...new Set([
    hotel.image,
    ...(Array.isArray(hotel.images) ? hotel.images : []),
  ].filter((value) => typeof value === "string" && value.trim()).map((value) => value.trim()))];
  const image = images[imageIndex];

  if (!image) {
    return <div className="hotels-image-placeholder"><BedDouble size={30} /><span>Hotel image unavailable</span></div>;
  }

  return (
    <img
      src={image}
      alt={hotel.name}
      loading="lazy"
      onError={() => setImageIndex((index) => index + 1)}
    />
  );
}

function HotelCard({ hotel, saved, toggleSaved, selected, toggleCompare, openMap, language, compareFull }) {

  return (
    <article className="hotels-card">
      <div className="hotels-card-image">
        <HotelImage hotel={hotel} />

        <span className="hotels-type-badge">{hotel.type} Stay</span>

        <button
          className={`hotels-favorite ${saved ? "saved" : ""}`}
          type="button"
          aria-label={saved ? "Remove saved hotel" : "Save hotel"}
          onClick={() => toggleSaved(hotel.id)}
        >
          <Heart size={19} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="hotels-card-content">
        <div className="hotels-location">
          <MapPin size={15} />
          <span>{hotel.location}</span>
        </div>
        <div className="stay-card-tools">
          <button type="button" aria-pressed={selected} disabled={compareFull && !selected} onClick={() => toggleCompare(hotel.id)}>{translate(language, "Compare")}</button>
          <button type="button" onClick={() => openMap(hotel)}>{translate(language, "Map")}</button>
        </div>

        <h2>{hotel.name}</h2>
        <p className="hotels-description">{hotel.description}</p>

        <div className="hotels-rating">
          <Star size={16} fill="currentColor" />
          {hotel.reviews > 0 ? (
            <><strong>{Number(hotel.rating).toFixed(1)}</strong><span>({hotel.reviews} reviews)</span></>
          ) : <span>No reviews yet</span>}
        </div>
        <div className="hotels-facilities">
          {hotel.facilities.map((facility) => {
            const Icon = facilityIcons[facility];
            return (
              <span key={facility} title={facility}>
                {Icon && <Icon size={15} />}
                {facility}
              </span>
            );
          })}
        </div>

        <div className="hotels-card-bottom">
          <div className="hotels-price">
            <strong>₹{hotel.price.toLocaleString("en-IN")}</strong>
            <span>/ night</span>
          </div>
          {hotel.bookable ? (
            <Link to={`/booking?hotelId=${hotel.id}`} className="hotels-view-btn">
              {translate(language, "Book Now")} ↗
            </Link>
          ) : (
            <span className="hotels-view-btn" aria-disabled="true">No rooms available</span>
          )}

        </div>
      </div>
    </article>
  );
}

export default function Hotels() {
  const [searchParams] = useSearchParams();
  const [prefs, updatePrefs] = useExperience();
  const [savedIds, toggleSaved] = useSavedHotels();
  const [savedOnly, setSavedOnly] = useState(() => searchParams.get("saved") === "1");
  const [recommended, setRecommended] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [modal, setModal] = useState(null);
  const t = (text) => translate(prefs.language, text);
  const [hotels, setHotels] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [city, setCity] = useState("All");
  const [type, setType] = useState("All");
  const [maxPrice, setMaxPrice] = useState(10000);
  const [minRating, setMinRating] = useState("0");
  const [sort, setSort] = useState("recommended");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch((SMARTSTAY_API_BASE + "/api/hotels"))
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load hotels.");
        return data;
      })
      .then((data) => { if (mounted) setHotels(data.hotels || []); })
      .catch((error) => { if (mounted) setLoadError(error.message); });
    return () => { mounted = false; };
  }, []);

  const cities = [...new Set(hotels.map((hotel) => hotel.city))];

  const filteredHotels = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = hotels.filter((hotel) => {
      const matchesSearch =
        !query ||
        hotel.name.toLowerCase().includes(query) ||
        hotel.location.toLowerCase().includes(query) ||
        hotel.city.toLowerCase().includes(query);

      return (
        matchesSearch &&
        (!savedOnly || savedIds.includes(String(hotel.id))) &&
        (!recommended || (hotel.bookable && hotel.price <= Number(prefs.budget) &&
          (!prefs.preferredCity || hotel.city === prefs.preferredCity))) &&
        (city === "All" || hotel.city === city) &&
        (type === "All" || hotel.type === type) &&
        hotel.price <= maxPrice &&
        hotel.rating >= Number(minRating)
      );
    });

    if (sort === "price-low") result.sort((a, b) => a.price - b.price);
    if (sort === "price-high") result.sort((a, b) => b.price - a.price);
    if (sort === "rating" || recommended) result.sort((a, b) => b.rating - a.rating || a.price - b.price);

    return result;
  }, [hotels, search, city, type, maxPrice, minRating, sort, savedOnly, savedIds, recommended, prefs.budget, prefs.preferredCity]);

  function toggleCompare(id) {
    const key = String(id);
    setCompareIds((old) => old.includes(key) ? old.filter((x) => x !== key) : old.length < 3 ? [...old, key] : old);
  }

  function resetFilters() {
    setSearch("");
    setCity("All");
    setType("All");
    setMaxPrice(10000);
    setMinRating("0");
    setSort("recommended");
    setSavedOnly(false);
    setRecommended(false);
  }

  return (
    <main className="hotels-page">
      <section className="hotels-hero">
        <div className="hotels-hero-inner">
          
         
          <div className="hotels-hero-stats">
            
          </div>
        </div>
      </section>

      <section className="hotels-main">
        <div className="hotels-search-row">
          <div className="hotels-search-input">
            <Search size={20} />
            <input
              type="search"
              placeholder={t("Search hotel, city or destination...")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search hotels"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <X size={17} />
              </button>
            )}
          </div>

          <button
            className="hotels-filter-toggle"
            type="button"
            onClick={() => setShowFilters((value) => !value)}
          >
            <SlidersHorizontal size={18} />
            {t("Filters")}
          </button>

          <div className="hotels-sort">
            <label htmlFor="hotels-sort">{t("Sort by")}</label>
            <select
              id="hotels-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="recommended">{t("Recommended")}</option>
              <option value="price-low">{t("Price: Low to High")}</option>
              <option value="price-high">{t("Price: High to Low")}</option>
              <option value="rating">{t("Top Rated")}</option>
            </select>
          </div>
        </div>

        <div className="hotels-results-heading">
          <div>
            <h2>{t("Explore Hotels")}</h2>
          </div>
        </div>

        <div className="hotels-layout">
          <aside className={`hotels-sidebar ${showFilters ? "open" : ""}`}>
            <div className="hotels-sidebar-title">
              <h3>Refine Your Search</h3>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setShowFilters(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="hotels-filter-group">
              <label htmlFor="hotels-city">Destination</label>
              <select
                id="hotels-city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
              >
                <option value="All">All destinations</option>
                {cities.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div className="hotels-filter-group">
              <label htmlFor="hotels-type">Stay Type</label>
              <select
                id="hotels-type"
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                <option value="All">All types</option>
                <option value="Hotel">Hotel</option>
                <option value="Resort">Resort</option>
                <option value="Guest house">Guest house</option>
                <option value="Serviced apartment">Serviced apartment</option>
                <option value="Hostel">Hostel</option>
              </select>
            </div>

            <div className="hotels-filter-group">
              <label htmlFor="hotels-price">
                Maximum Price <strong>₹{maxPrice.toLocaleString("en-IN")}</strong>
              </label>
              <input
                id="hotels-price"
                type="range"
                min="500"
                max="10000"
                step="500"
                value={maxPrice}
                onChange={(event) => setMaxPrice(Number(event.target.value))}
              />
              <div className="hotels-range-labels">
                <span>₹500</span>
                <span>₹10,000+</span>
              </div>
            </div>

            <div className="hotels-filter-group">
              <label htmlFor="hotels-rating">Minimum Rating</label>
              <select
                id="hotels-rating"
                value={minRating}
                onChange={(event) => setMinRating(event.target.value)}
              >
                <option value="0">Any rating</option>
                <option value="4">4.0+ stars</option>
                <option value="4.5">4.5+ stars</option>
                <option value="4.8">4.8+ stars</option>
              </select>
            </div>

            <button
              className="hotels-apply-btn"
              type="button"
              onClick={() => setShowFilters(false)}
            >
              Show Hotels
            </button>
          </aside>

          <div className="hotels-results">
            <div className="stay-tools">
              <button className="stay-chip" onClick={() => setSavedOnly(!savedOnly)}>{t(savedOnly ? "All hotels" : "Saved hotels")} ({savedIds.length})</button>
              <button className="stay-chip" onClick={() => setRecommended(!recommended)}>{t("Recommended for you")}{recommended ? " ✓" : ""}</button>
              <label>{t("Nightly budget")} ₹<input type="number" min="500" max="1000000" step="500" value={prefs.budget}
                onChange={(e) => updatePrefs({ budget: Math.max(0, Number(e.target.value)) })} /></label>
              <label>{t("Preferred city")}<select value={prefs.preferredCity} onChange={(e) => updatePrefs({ preferredCity: e.target.value })}>
                <option value="">{t("Any city")}</option>{cities.map((c) => <option key={c}>{c}</option>)}
              </select></label>
              <button className="stay-chip" disabled={compareIds.length < 2} onClick={() => setModal("compare")}>
                {t("Compare")} ({compareIds.length}/3)</button>
            </div>
            {loadError ? (
              <div className="hotels-empty"><h3>Hotels could not be loaded</h3><p>{loadError}</p></div>
            ) : filteredHotels.length > 0 ? (
              <div className="hotels-grid">
                {filteredHotels.map((hotel) => (
                  <HotelCard key={hotel.id} hotel={hotel} saved={savedIds.includes(String(hotel.id))}
                    toggleSaved={toggleSaved} selected={compareIds.includes(String(hotel.id))}
                    toggleCompare={toggleCompare} openMap={setModal} language={prefs.language} compareFull={compareIds.length >= 3} />
                ))}
              </div>
            ) : (
              <div className="hotels-empty">
                <div className="hotels-empty-icon">
                  <BedDouble size={35} />
                </div>
                <h3>{hotels.length ? "No hotels found" : "No active hotels yet"}</h3>
                <p>{hotels.length ? "Try a different destination or adjust your filters." : "Active hotels added by managers will appear here."}</p>
                <button
                  type="button"
                  className="hotels-apply-btn"
                  onClick={resetFilters}
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </div>

      </section>
      {modal === "compare" ? <CompareHotels hotels={hotels.filter((h) => compareIds.includes(String(h.id)))} close={() => setModal(null)} /> :
        modal && <HotelMap hotel={modal} close={() => setModal(null)} />}
    </main>
  );
}
