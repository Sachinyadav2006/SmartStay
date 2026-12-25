
import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./Contact.css";

const contactDetails = [
  {
    icon: "✉",
    title: "Email Us",
    value: "smartstay@gmail.com",
    description: "Questions or booking assistance?",
    href: "smartstay@gmail.com",
  },
  {
    icon: "☎",
    title: "Call Us",
    value: "+91 6398788380",
    description: "We're here to help you.",
    href: "tel:+919250701026",
  },
  {
    icon: "⌖",
    title: "Visit Us",
    value: "India, Uttar Pradesh",
    description: "India — making every stay special.",
    href: "https://maps.google.com/?q=Jhansi,Uttar+Pradesh",
  },
];

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "Booking enquiry",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
    setSubmitted(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    setFormData({
      name: "",
      email: "",
      subject: "Booking enquiry",
      message: "",
    });
  };

  return (
    <main className="contact-page">
      {/* Hero Section */}
      <section className="contact-hero">
        <div className="contact-hero-overlay" />

        <div className="contact-hero-content">
          <span className="contact-eyebrow">
            <span className="eyebrow-line" />
            WE'RE HERE FOR YOU.....
          </span>

          <h1>
            Let's make your
            <br />
            next stay <span>special.</span>
          </h1>
        </div>

        <div className="contact-hero-note">
          <span className="contact-status-dot" />
          Your journey matters to us
        </div>

        <span className="contact-hero-decoration">S</span>
      </section>

      {/* Contact Details */}
      <section className="contact-info-section">
        <div className="contact-section-heading">
          <span className="contact-kicker">CONNECT WITH US</span>
          <h2>We're just a message away.</h2>
          <p>Choose the easiest way to reach our team.</p>
        </div>

        <div className="contact-info-grid">
          {contactDetails.map((item, index) => (
            <a
              className="contact-info-card"
              href={item.href}
              key={item.title}
              target={item.title === "Visit Us" ? "_blank" : undefined}
              rel={item.title === "Visit Us" ? "noreferrer" : undefined}
              style={{ "--card-index": index }}
            >
              <div className="contact-info-icon">{item.icon}</div>

              <div>
                <h3>{item.title}</h3>
                <strong>{item.value}</strong>
                <p>{item.description}</p>
              </div>

              <span className="contact-card-arrow">↗</span>
            </a>
          ))}
        </div>
      </section>

      {/* Contact Form */}
      <section className="contact-form-section" id="contact-form">
        <div className="contact-form-layout">
          <div className="contact-form-intro">
            <h2>
              Tell us what's
              <br />
              <span>on your mind.</span>
            </h2>

            <p>
              From finding the perfect room to questions about your booking,
              send us a message and let us help you plan a better stay.
            </p>

            <div className="contact-promise">
              <span className="promise-check">✓</span>
              <div>
                <strong>Personal support</strong>
                <p>Every question deserves attention.</p>
              </div>
            </div>

            <div className="contact-promise">
              <span className="promise-check">✓</span>
              <div>
                <strong>Simple and stress-free</strong>
                <p>We're here to make things easier.</p>
              </div>
            </div>

            <div className="contact-quote">
              “Great journeys begin with great conversations.”
            </div>
          </div>

          <div className="contact-form-card">
            <div className="contact-form-heading">
              <span className="form-heading-icon">✳</span>
              <div>
                <h3>Send us a message</h3>
                <p>Fill in the details below.</p>
              </div>
            </div>

            {submitted && (
              <div className="contact-success" role="status">
                <span>✓</span>
                <div>
                  <strong>Thank you for reaching out!</strong>
                  <p>
                    Your message was validated in this demo. Connect a backend
                    to actually send and store enquiries.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="contact-form">
              <div className="contact-input-row">
                <div className="contact-field">
                  <label htmlFor="contact-name">Your name</label>
                  <input
                    id="contact-name"
                    type="text"
                    name="name"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={handleChange}
                    autoComplete="name"
                    required
                  />
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-email">Email address</label>
                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    placeholder="@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-subject">What can we help with</label>
                <select
                  id="contact-subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                >
                  <option>Booking enquiry</option>
                  <option>Existing reservation</option>
                  <option>Hotel partnership</option>
                  <option>Payment assistance</option>
                  <option>Feedback or suggestion</option>
                  <option>Other question</option>
                </select>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-message">Your message</label>
                <textarea
                  id="contact-message"
                  name="message"
                  placeholder="Tell us how we can help..."
                  rows="5"
                  value={formData.message}
                  onChange={handleChange}
                  required
                />
              </div>

              <button type="submit" className="contact-submit-btn">
                Send message <span>↗</span>
              </button>

              <p className="contact-privacy-note">
                By submitting, you agree to be contacted about your enquiry.
              </p>
            </form>
          </div>
        </div>
      </section>
     
    </main>
  );
};

export default Contact;
