import { SMARTSTAY_API_BASE } from "../apiBase.js";

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        (SMARTSTAY_API_BASE + "/api/auth/login"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      // Token aur user details save karo
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      const role = String(data.user?.role || "customer").toLowerCase();
      navigate(role === "admin" ? "/" : role === "manager" ? "/Mdashboard" : "/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Backend se connect nahi ho pa raha. Server check karo."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page auth-login">
      <div className="auth-card">
        <div className="auth-form">
          <Link to="/" className="auth-logo">
            <span className="auth-mark" aria-hidden="true">S</span>
            <span>SmartStay<small>HOTEL COLLECTION</small></span>
          </Link>

          <div className="auth-heading">
          <h1>Welcome back.</h1>
         
          </div>

          <form onSubmit={handleLogin}>
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="login-password">Password</label>
            <div className="password-box">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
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

            <div className="auth-options">
              <label className="remember">
                <input type="checkbox" />
                Remember me
              </label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            {error && (
              <p style={{ color: "red" }} role="alert">
                {error}
              </p>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Log in to SmartStay"} <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account? <Link to="/signup">Sign Up</Link>
          </p>
        </div>

        <div className="auth-image login-image">
          <div className="auth-image-badge"><span aria-hidden="true">✦</span> Curated stays</div>
          <div className="image-overlay">
            <span>YOUR COMFORT, OUR PRIORITY</span>
            <h2>Feel at home, wherever you go.</h2>
            <p>
              Discover comfortable stays and unforgettable experiences.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
