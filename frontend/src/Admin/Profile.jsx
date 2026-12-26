import { SMARTSTAY_API_BASE } from "../apiBase.js";
import React, { useEffect, useRef, useState } from "react";
import "./Profile.css";

const PROFILE_API = (SMARTSTAY_API_BASE + "/api/auth/profile");

const emptyProfile = {
  name: "",
  email: "",
  phone: "",
};

const preferenceOptions = [
  "Luxury Hotels",
  "Beach Resorts",
  "Mountain Stays",
  "Budget Stays",
  "Family Hotels",
  "Business Hotels",
];

const Profile = () => {
  const [profile, setProfile] = useState(emptyProfile);
  const [photo, setPhoto] = useState("");
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [preferences, setPreferences] = useState([
    "Luxury Hotels",
    "Beach Resorts",
    "Mountain Stays",
  ]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setNotice("Please log in to view your profile.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(PROFILE_API, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to load your profile.");
        }

        const user = result.user || result.profile || result;
        setProfile({
          name: user.name || "",
          email: user.email || "",
          phone: user.phone || "",
        });
        setPhoto(user.profileImage || "");
      } catch (error) {
        if (error.name !== "AbortError") {
          setNotice(error.message || "Unable to load your profile.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadProfile();
    return () => controller.abort();
  }, []);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setNotice("Please select an image file.");
      event.target.value = "";
      return;
    }

    //     if (typeof reader.result === "string") {
    //   setPhoto(reader.result);
    //   setEditing(true);
    //   setNotice("Photo selected. Click Save Changes to save it.");
    // }

    if (file.size > 2 * 1024 * 1024) {
      setNotice("Please choose an image smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhoto(reader.result);
        setNotice("Photo selected. Click Save Changes to save it.");
      }
    };
    reader.onerror = () => setNotice("Unable to read the selected photo.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setNotice("");

    const token = localStorage.getItem("token");
    if (!token) {
      setNotice("Please log in to save your profile.");
      return;
    }

    if (!profile.name.trim()) {
      setNotice("Name cannot be empty.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(PROFILE_API, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: profile.name.trim(),
          phone: profile.phone.trim(),
          profileImage: photo,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Unable to save your profile.");
      }

      const user = result.user || result.profile || result;
      setProfile((current) => ({
        ...current,
        name: user.name ?? current.name,
        email: user.email ?? current.email,
        phone: user.phone ?? current.phone,
      }));
      setPhoto(user.profileImage ?? photo);
      setEditing(false);
      setNotice(result.message || "Profile details saved successfully.");
    } catch (error) {
      setNotice(error.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const togglePreference = (preference) => {
    setPreferences((current) =>
      current.includes(preference)
        ? current.filter((item) => item !== preference)
        : [...current, preference],
    );
  };

  return (
    <div className="sp-page">
      <main className="sp-main">
        <div className="sp-topbar">
          <div>
            <h1>My Profile</h1>
          </div>
          <div className="sp-top-avatar">
            {photo ? (
              <img src={photo} alt="Your profile" />
            ) : (
              <span>{(profile.name || "U").charAt(0).toUpperCase()}</span>
            )}
          </div>
        </div>

        {notice && (
          <div className="sp-notice" role="status">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        <section className="sp-hero">
          <div className="sp-cover">
            <div className="sp-cover-shade" />
            <div className="sp-cover-copy">
              <span>YOUR NEXT CHAPTER STARTS HERE</span>
              <h2>Good Vibes. Great Stays.</h2>
              <p>Your journey.</p>
            </div>
            <span className="sp-cover-signature">SmartStay ♡</span>
            <div className="sp-cover-wave" />
          </div>

          <div className="sp-hero-content">
            <div className="sp-avatar-wrap">
              <div className="sp-avatar">
                {photo ? (
                  <img
                    src={photo || "/default-avatar.png"}
                    alt="Profile"
                    className="sp-avatar"
                  />
                ) : (
                  <div className="sp-avatar-placeholder">
                    {(profile.name || "U").charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <button
                className="sp-camera-btn"
                type="button"
                title="Change profile photo"
                aria-label="Upload profile photo"
                onClick={() => fileInputRef.current?.click()}
                disabled={saving}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </button>

              <input
                ref={fileInputRef}
                className="sp-file-input"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                aria-label="Choose profile photo"
              />
            </div>

            <h2 className="sp-profile-name">
              {profile.name || (loading ? "Loading profile…" : "Your Name")}
            </h2>

            <div className="sp-hero-meta">
              <span>✉ {profile.email || "Email not available"}</span>
              <span className="sp-member-badge">♛ SmartStay Member</span>
            </div>

            <div className="sp-hero-actions">
              <button
                className="sp-btn sp-btn-outline"
                type="button"
                disabled={loading || saving}
                onClick={() => setEditing((current) => !current)}
              >
                ✎ {editing ? "Cancel Editing" : "Edit Profile"}
              </button>
              {/* <button
                className="sp-btn sp-btn-soft"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading || saving}
              >
                Change Photo
              </button> */}

              <button
                className="sp-btn sp-btn-soft"
                type="button"
                onClick={handleSave}
                disabled={loading || saving}
              >
                {saving ? "Saving..." : "Save Photo"}
              </button>
            </div>
          </div>
        </section>

        {editing && (
          <section className="sp-card sp-edit-card">
            <div className="sp-card-heading">
              <div>
                <span className="sp-section-kicker">ACCOUNT SETTINGS</span>
                <h2>Edit Your Profile</h2>
              </div>
            </div>

            <form className="sp-form" onSubmit={handleSave}>
              <label>
                Full Name
                <input
                  name="name"
                  value={profile.name}
                  onChange={handleChange}
                  required
                  maxLength={80}
                  placeholder="Enter your full name"
                  autoComplete="name"
                />
              </label>

              <label>
                Phone Number
                <input
                  name="phone"
                  type="tel"
                  value={profile.phone}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  autoComplete="tel"
                />
              </label>

              <div className="sp-form-actions">
                <button
                  type="button"
                  className="sp-btn sp-btn-soft"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sp-btn sp-btn-primary"
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </section>
        )}

        <div className="sp-content-grid">
          <section className="sp-card sp-personal-card">
            <div className="sp-card-heading">
              <div className="sp-heading-title">
                <span className="sp-heading-icon">♟</span>
                <h2>Personal Information</h2>
              </div>
              <button
                className="sp-small-btn"
                type="button"
                disabled={loading || saving}
                onClick={() => setEditing(true)}
              >
                ✎ Edit
              </button>
            </div>

            <div className="sp-info-list">
              <div className="sp-info-row">
                <span>Full Name</span>
                <strong>{profile.name || (loading ? "Loading…" : "—")}</strong>
              </div>
              <div className="sp-info-row">
                <span>Email Address</span>
                <strong>{profile.email || "—"}</strong>
              </div>
              <div className="sp-info-row">
                <span>Phone Number</span>
                <strong>{profile.phone || "Not added"}</strong>
              </div>
            </div>
          </section>

          <div className="sp-right-column">
            <section className="sp-card sp-stats-card">
              <div className="sp-card-heading">
                <div className="sp-heading-title">
                  <span className="sp-heading-icon">▥</span>
                  <h2>Profile Stats</h2>
                </div>
              </div>

              <div className="sp-stats">
                <div className="sp-stat">
                  <span className="sp-stat-icon">▰</span>
                  <strong>12</strong>
                  <span>Total Bookings</span>
                </div>
                <div className="sp-stat">
                  <span className="sp-stat-icon sp-gold">★</span>
                  <strong>48</strong>
                  <span>Reviews</span>
                </div>
                <div className="sp-stat">
                  <span className="sp-stat-icon sp-red">♥</span>
                  <strong>98%</strong>
                  <span>Satisfaction</span>
                </div>
              </div>
              <p className="sp-demo-note">
                Demo statistics — connect your backend for real data.
              </p>
            </section>

            <section className="sp-card sp-preferences-card">
              <div className="sp-card-heading">
                <div className="sp-heading-title">
                  <span className="sp-heading-icon">♥</span>
                  <h2>My Preferences</h2>
                </div>
                <button
                  className="sp-small-btn"
                  type="button"
                  onClick={() =>
                    setNotice("Select or unselect your preferences below.")
                  }
                >
                  ✎ Edit
                </button>
              </div>

              <div className="sp-preferences">
                {preferenceOptions.map((preference) => (
                  <button
                    key={preference}
                    type="button"
                    className={`sp-preference-chip ${
                      preferences.includes(preference)
                        ? "sp-preference-selected"
                        : ""
                    }`}
                    onClick={() => togglePreference(preference)}
                    aria-pressed={preferences.includes(preference)}
                  >
                    {preferences.includes(preference) ? "✓ " : "+ "}
                    {preference}
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;
