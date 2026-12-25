
import { Link } from "react-router-dom";
import { FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa";
import {
  MapPin,
  Mail,
  Phone,
   Instagram,
   Linkedin,
  ArrowRight,
  Hotel,
} from "lucide-react";
import "./Footer.css";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="smart-footer">
      <div className="footer-container">

        {/* Newsletter banner */}
         

        {/* Main footer */}
        <div className="footer-grid">

          <div className="footer-about">
            <Link to="/" className="footer-brand">
              <span className="footer-brand-icon">
                <Hotel size={27} />
              </span>
              <span>
                Smart<span className="footer-gold">Stay</span>
              </span>
            </Link>

            <p className="footer-description">
              Your trusted companion for finding comfortable stays.
              Explore hotels, compare rooms and make every journey
              memorable.
            </p>

            <div className="footer-socials">
              <a
                href="https://www.facebook.com/share/1CVxzWfPYU/"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
              >
                <FaFacebookF size={19} />
              </a>

              <a
                href="https://www.instagram.com/yaduvanshi_sachin.84?lqvp=dWpqc3RhMHJ0YnN5"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
              >
                <FaInstagram size={21} />
              </a>

              <a
                href="https://www.linkedin.com/in/sachin-yadav-b97598349/"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
              >
                <FaLinkedinIn size={19} />
              </a>
            </div>
          </div>

          <div className="footer-column">
            <h3>Explore</h3>
            <Link to="/">Home</Link>
            <Link to="/hotels">All Hotels</Link>
            <Link to="/find-hotels">Find Hotels</Link>
            <Link to="/about">About SmartStay</Link>
            <Link to="/contact">Contact Us</Link>
          </div>

          <div className="footer-column">
            <h3>Guest Services</h3>
            <Link to="/login">My Account</Link>
            <Link to="/signup">Create Account</Link>
            <Link to="/login">My Bookings</Link>
            <Link to="/contact">Help & Support</Link>
            <Link to="/contact">FAQs</Link>
          </div>

          <div className="footer-column footer-contact">
            <h3>Get In Touch</h3>

            <p>
              <MapPin size={19} />
              <span>Mainpuri, Uttar Pradesh, India</span>
            </p>

            <p>
              <Mail size={19} />
              <span>SmartStay@gmail.com</span>
            </p>

            <p>
              <Phone size={19} />
              <span>Contact number coming soon</span>
            </p>

            <div className="footer-status">
              <span className="status-dot" />
              Here to help you plan your stay
            </div>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="footer-bottom">
          <p>
            © {year} <strong>SmartStay</strong>. All rights reserved.
          </p>

          <p className="footer-made">
            Crafted for better stays <span>♥</span>
          </p>
        </div>

      </div>
    </footer>
  );
}
