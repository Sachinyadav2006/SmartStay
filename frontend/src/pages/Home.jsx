
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {

  MapPin,
  Star,
  Wifi,
  Coffee,
  ShieldCheck,
  Headphones,
  BadgeCheck,
  ArrowRight,
  ArrowUpRight,
  Heart,
  Sparkles,
  BedDouble,
} from "lucide-react";
import "./Home.css";

const hotels = [
  {
    id: 1,
    name: "The Grand Palace",
    location: "Jaipur, Rajasthan",
    price: 3499,
    rating: 4.9,
    reviews: 248,
    category: "Luxury Stay",
    image:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 2,
    name: "Serene Valley Resort",
    location: "Manali, Himachal Pradesh",
    price: 2799,
    rating: 4.8,
    reviews: 186,
    category: "Mountain Retreat",
    image:
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 3,
    name: "Coastal Paradise",
    location: "Goa, India",
    price: 4299,
    rating: 4.9,
    reviews: 312,
    category: "Beach Escape",
    image:
      "https://images.unsplash.com/photo-1575429198097-0414ec08e8cd?auto=format&fit=crop&w=900&q=85",
  },
];

const destinations = [
  {
    name: "Goa",
    subtitle: "Beaches & sunsets",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Manali",
    subtitle: "Mountains & nature",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Jaipur",
    subtitle: "Royal heritage",
    image:
      "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Kerala",
    subtitle: "Peaceful backwaters",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=700&q=85",
  },
];

const benefits = [
  {
    icon: BadgeCheck,
    title: "Handpicked Hotels",
    description:
      "Explore carefully selected stays for comfort, quality and memorable experiences.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Bookings",
    description:
      "A clear and convenient booking experience with your reservation details in one place.",
  },
  {
    icon: Headphones,
    title: "Guest Support",
    description:
      "Get help with your stay and booking questions through our support channels.",
  },
  {
    icon: Sparkles,
    title: "Easy Discovery",
    description:
      "Compare destinations, explore hotel features and find a stay that suits your plans.",
  },
];


function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="home-section-heading">
    
    </div>
  );
}

function HotelCard({ hotel }) {
  const [saved, setSaved] = useState(false);

  return (
    <article className="home-hotel-card">
      <div className="home-hotel-image-wrap">
        <img
          src={hotel.image}
          alt={hotel.name}
          className="home-hotel-image"
          loading="lazy"
        />

        <span className="home-hotel-category">{hotel.category}</span>

        <button
          type="button"
          className={`home-favorite ${saved ? "is-saved" : ""}`}
          onClick={() => setSaved(!saved)}
          aria-label={saved ? "Remove from saved hotels" : "Save hotel"}
          title={saved ? "Saved" : "Save hotel"}
        >
          <Heart size={19} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="home-hotel-info">
        <div className="home-hotel-location">
          <MapPin size={15} />
          <span>{hotel.location}</span>
        </div>

        <h3>{hotel.name}</h3>

        <div className="home-hotel-rating">
          <Star size={16} fill="currentColor" />
          <strong>{hotel.rating}</strong>
          <span>({hotel.reviews} reviews)</span>
        </div>

        <div className="home-hotel-divider" />

        <div className="home-hotel-bottom">
          <div className="home-hotel-price">
            <strong>₹{hotel.price.toLocaleString("en-IN")}</strong>
            <span>/ night</span>
          </div>

          <Link
            to={`/hotels/${hotel.id}`}
            className="home-hotel-arrow"
            aria-label={`Explore ${hotel.name}`}
          >
            <ArrowUpRight size={21} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function Home() {
  const navigate = useNavigate();

  const [location, setLocation] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");

  const today = new Date().toLocaleDateString("en-CA");

  function handleSearch(event) {
    event.preventDefault();

    const params = new URLSearchParams();

    if (location.trim()) params.set("location", location.trim());
    if (checkIn) params.set("checkIn", checkIn);
    if (checkOut) params.set("checkOut", checkOut);

    params.set("guests", guests);

    navigate(`/find-hotels?${params.toString()}`);
  }

  return (
    <main className="smart-home">
      {/* Hero */}
      <section className="home-hero">
        <div className="home-hero-image" />
        <div className="home-hero-content">
          <h1>
            Discover a Better Way 
            <br />
            <span>Stay Away .</span>
          </h1>
        </div>
        <div className="home-hero-caption">
          <MapPin size={17} />
          <span>Beautiful places. Better stays.</span>
        </div>
      </section>

      {/* Featured hotels */}
      <section className="home-section home-featured" id="featured-hotels">
        <SectionHeading
          eyebrow="HANDPICKED FOR YOU"
          title="Stays You'll Love"
          description="Explore inviting stays selected to make your next trip special."
        />

        <div className="home-hotel-grid">
          {hotels.map((hotel) => (
            <HotelCard key={hotel.id} hotel={hotel} />
          ))}
        </div>

        <div className="home-section-action">
          <Link to="/hotels" className="home-outline-btn">
            View All Hotels <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Why SmartStay */}
      <section className="home-benefits-section">
        <div className="home-section home-benefits-inner">
          <SectionHeading
            eyebrow="THE SMARTSTAY DIFFERENCE"
            title="A Better Way to Find Your Stay"
            description="Everything you need to explore your options and plan your stay with confidence."
          />

          <div className="home-benefits-grid">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;

              return (
                <article className="home-benefit-card" key={benefit.title}>
                  <div className="home-benefit-icon">
                    <Icon size={27} />
                  </div>

                  <span className="home-benefit-number">
                    0{index + 1}
                  </span>

                  <h3>{benefit.title}</h3>
                  <p>{benefit.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section className="home-section home-destinations">
        <SectionHeading
          eyebrow="GET INSPIRED"
          title="Explore Popular Destinations"
          description="From mountain escapes to sunny beaches, discover a place for every kind of traveller."
        />

        <div className="home-destination-grid">
          {destinations.map((destination) => (
            <Link
              to={`/find-hotels?location=${encodeURIComponent(destination.name)}`}
              className="home-destination-card"
              key={destination.name}
            >
              <img
                src={destination.image}
                alt={destination.name}
                loading="lazy"
              />

              <div className="home-destination-overlay">
                <span>{destination.subtitle}</span>
                <div>
                  <h3>{destination.name}</h3>
                  <span className="home-destination-arrow">
                    <ArrowUpRight size={20} />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Promotional CTA */}
      <section className="home-cta-section">
        <div className="home-cta-image" />

        <div className="home-cta-content">
          <h2>
            Great journeys begin
            <br />
            with the <span>right stay.</span>
          </h2>
        </div>
      </section>

     

     
      {/* Bottom features strip */}
      <section className="home-perks">
        <div>
          <ShieldCheck size={24} />
          <span>Booking details in one place</span>
        </div>
        <div>
          <BedDouble size={24} />
          <span>Explore room options</span>
        </div>
        <div>
          <Wifi size={24} />
          <span>Compare hotel facilities</span>
        </div>
        <div>
          <Coffee size={24} />
          <span>Find a stay that suits you</span>
        </div>
      </section>
    </main>
  );
}
