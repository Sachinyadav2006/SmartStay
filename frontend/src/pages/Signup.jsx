import { SMARTSTAY_API_BASE } from "../apiBase.js";

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";

export default function Signup() {
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        (SMARTSTAY_API_BASE + "/api/auth/signup"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Signup failed");
      }

      setMessage("Account created successfully!");

      // Signup successful hone ke baad Login page par jao
      setTimeout(() => {
        navigate("/login");
      }, 1000);
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Server se connect nahi ho pa raha. Backend check karo."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page auth-signup">
      <div className="auth-card">
        <div className="auth-form">
          <Link to="/" className="auth-logo">
            <span className="auth-mark" aria-hidden="true">S</span>
            <span>SmartStay<small>HOTEL COLLECTION</small></span>
          </Link>

          <div className="auth-heading">
          <span className="auth-kicker">JOIN SMARTSTAY</span>
          <h1>Create your account.</h1>
          
          </div>

          <form onSubmit={handleSignup}>
            <label htmlFor="signup-name">Full name</label>
            <input
              id="signup-name"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <label htmlFor="signup-email">Email address</label>
            <input
              id="signup-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="signup-password">Password</label>
            <div className="password-box">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
               
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <label className="terms">
              <input type="checkbox" required />
              I agree to the Terms & Conditions
            </label>

            {error && (
              <p style={{ color: "red" }} role="alert">
                {error}
              </p>
            )}

            {message && (
              <p style={{ color: "green" }} role="status">
                {message}
              </p>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? "Creating account..." : "Create account"} <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>

        <div className="auth-image signup-image">
          <div className="auth-image-badge"><span aria-hidden="true">✦</span> Your next escape</div>
          <div className="image-overlay">
            <span>START YOUR JOURNEY</span>
            <h2>Your next great stay starts here.</h2>
            <p>Make every trip special with SmartStay.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
