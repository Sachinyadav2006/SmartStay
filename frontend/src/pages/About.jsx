
import React from "react";
import "./About.css";

const features = [
  {
    icon: "⌂",
    title: "Handpicked Stays",
    text: "Explore comfortable hotels and stays for every kind of trip.",
  },
  {
    icon: "♡",
    title: "Guest First",
    text: "We focus on a smooth, simple and welcoming booking experience.",
  },
  {
    icon: "✓",
    title: "Easy Booking",
    text: "Find your stay and manage your booking in just a few steps.",
  },
];

function About() {
  return (
    <main className="about-page">
      <section className="about-hero">
        <div className="about-hero-content">
         
          
          
        </div>
      </section>

      <section className="about-intro">
        <div className="about-intro-image">
          <img
            src="https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=85"
            alt="Comfortable modern hotel bedroom"
          />
         
        </div>

        <div className="about-intro-content">
          
         <h2>
            Every great journey
            <br />
            <span>needs a place to begin.</span>
          </h2>

          <p>
           ** SmartStay was created around a simple idea: finding
            a place to stay should feel exciting, not complicated.....
          </p>

          <p>
           *** Whether it is a spontaneous weekend away, a family
            holiday, or an important work trip, we want to make
            discovering and managing your stay a smoother experience....
          </p>

          <p>
           **** We bring hotel discovery and thoughtful design together
            to help you spend less time planning and more time
            looking forward to the journey....
          </p>
          <div className="about-check">
            <span>✓</span> Simple and convenient hotel discovery.
          </div>
          <div className="about-check">
            <span>✓</span> Options for different travel needs.
          </div>
          <div className="about-check">
            <span>✓</span> A guest-focused booking experience.
          </div>
        </div>
      </section>

      <section className="about-features">
        <div className="about-section-heading">
          <h2>Why Choose SmartStay</h2>
          <p>Everything you need for a smoother stay experience.</p>
        </div>

        <div className="about-feature-grid">
          {features.map((feature) => (
            <article className="about-feature-card" key={feature.title}>
              <div className="about-feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-mission">
        <span className="about-label">OUR MISSION</span>
        <h2>Making Every Journey Feel Like Home</h2>
        <p>
          We aim to create a transparent, convenient and technology-driven hotel booking experience where customers can make confident decision and hotel managers can efficiently manage their properties  .......
        </p>
        <a href="/hotels" className="about-btn">
          Find Your Stay <span>→</span>
        </a>
      </section>
    </main>
  );
}

export default About;
