
import React, { useEffect, useState } from "react";
import "./Settings.css";

const DEFAULT_SETTINGS = {
  name: "Sachin Yadav",
  email: "sachin@example.com",
  phone: "",
  theme: "light",
  language: "English",
  currency: "INR",
  bookingNotifications: true,
  promotionalEmails: false,
  emailNotifications: true,
  smsNotifications: false,
  profileVisibility: true,
};

const Settings = () => {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("smartstaySettings");
      return saved
        ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) }
        : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [notice, setNotice] = useState("");
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });

  useEffect(() => {
    document.documentElement.dataset.smartstayTheme = settings.theme;
  }, [settings.theme]);

  const updateSetting = (key, value) => {
    setSettings((previous) => ({ ...previous, [key]: value }));
  };

  const saveSettings = (event) => {
    event.preventDefault();

    try {
      localStorage.setItem("smartstaySettings", JSON.stringify(settings));
      setNotice("Your settings have been saved successfully.");
    } catch {
      setNotice("Could not save settings in this browser.");
    }
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem(
      "smartstaySettings",
      JSON.stringify(DEFAULT_SETTINGS)
    );
    setNotice("Settings restored to their defaults.");
  };

  const updatePassword = (event) => {
    event.preventDefault();

    if (passwords.next.length < 8) {
      setNotice("New password must contain at least 8 characters.");
      return;
    }

    if (passwords.next !== passwords.confirm) {
      setNotice("New password and confirmation do not match.");
      return;
    }

    setPasswords({ current: "", next: "", confirm: "" });
    setShowPasswordForm(false);
    setNotice(
      "Demo only: connect your backend to securely change your password."
    );
  };

  const Toggle = ({ label, description, checked, onChange }) => (
    <div className="ss-toggle-row">
      <div className="ss-toggle-copy">
        <strong>{label}</strong>
        <p>{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`ss-switch ${checked ? "ss-switch-on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );

  return (
    <div className={`ss-page ${settings.theme === "dark" ? "ss-dark" : ""}`}>
      <header className="ss-header">
       
        <div className="ss-header-icon">⚙</div>
      </header>

      {notice && (
        <div className="ss-notice" role="status">
          {notice}
          <button type="button" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}

      <form onSubmit={saveSettings}>
        <div className="ss-layout">
          <aside className="ss-navigation">
            <a href="#account" className="ss-nav-active">♙ Account</a>
            <a href="#appearance">◐ Appearance</a>
            <a href="#notifications">♧ Notifications</a>
            <a href="#preferences">◎ Preferences</a>
            <a href="#security">♢ Security</a>
            <a href="#privacy">◇ Privacy</a>
          </aside>

          <main className="ss-content">
            <section className="ss-card" id="account">
              <div className="ss-card-heading">
                <div className="ss-section-icon">♙</div>
                <div>
                  <h2>Account Information</h2>
                  <p>Manage your personal account details.</p>
                </div>
              </div>

              <div className="ss-fields">
                <label>
                  Full Name
                  <input
                    value={settings.name}
                    onChange={(e) => updateSetting("name", e.target.value)}
                    maxLength={80}
                    placeholder="Your full name"
                  />
                </label>

                <label>
                  Email Address
                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) => updateSetting("email", e.target.value)}
                    required
                    placeholder="you@example.com"
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    type="tel"
                    value={settings.phone}
                    onChange={(e) => updateSetting("phone", e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </label>
              </div>
            </section>

            <section className="ss-card" id="appearance">
              <div className="ss-card-heading">
                <div className="ss-section-icon">◐</div>
                <div>
                  <h2>Appearance</h2>
                  <p>Choose how SmartStay looks to you.</p>
                </div>
              </div>

              <div className="ss-theme-options">
                <button
                  type="button"
                  className={`ss-theme-choice ${
                    settings.theme === "light" ? "ss-theme-selected" : ""
                  }`}
                  onClick={() => updateSetting("theme", "light")}
                >
                  <span className="ss-theme-preview ss-light-preview">☀</span>
                  <strong>Light</strong>
                  <small>Fresh and bright</small>
                </button>

                <button
                  type="button"
                  className={`ss-theme-choice ${
                    settings.theme === "dark" ? "ss-theme-selected" : ""
                  }`}
                  onClick={() => updateSetting("theme", "dark")}
                >
                  <span className="ss-theme-preview ss-dark-preview">☾</span>
                  <strong>Dark</strong>
                  <small>Easy on the eyes</small>
                </button>
              </div>
            </section>

            <section className="ss-card" id="notifications">
              <div className="ss-card-heading">
                <div className="ss-section-icon">♧</div>
                <div>
                  <h2>Notifications</h2>
                  <p>Choose which updates you want to receive.</p>
                </div>
              </div>

              <Toggle
                label="Booking Updates"
                description="Confirmation, cancellations and reservation changes."
                checked={settings.bookingNotifications}
                onChange={(v) => updateSetting("bookingNotifications", v)}
              />
              <Toggle
                label="Email Notifications"
                description="Important account and booking information by email."
                checked={settings.emailNotifications}
                onChange={(v) => updateSetting("emailNotifications", v)}
              />
              <Toggle
                label="SMS Notifications"
                description="Receive supported updates through text messages."
                checked={settings.smsNotifications}
                onChange={(v) => updateSetting("smsNotifications", v)}
              />
              <Toggle
                label="Offers and Promotions"
                description="Special offers, travel ideas and deals."
                checked={settings.promotionalEmails}
                onChange={(v) => updateSetting("promotionalEmails", v)}
              />
            </section>

            <section className="ss-card" id="preferences">
              <div className="ss-card-heading">
                <div className="ss-section-icon">◎</div>
                <div>
                  <h2>Regional Preferences</h2>
                  <p>Select your preferred language and currency.</p>
                </div>
              </div>

              <div className="ss-fields">
                <label>
                  Language
                  <select
                    value={settings.language}
                    onChange={(e) => updateSetting("language", e.target.value)}
                  >
                    <option>English</option>
                    <option>Hindi</option>
                  </select>
                </label>

                <label>
                  Currency
                  <select
                    value={settings.currency}
                    onChange={(e) => updateSetting("currency", e.target.value)}
                  >
                    <option value="INR">INR — Indian Rupee (₹)</option>
                    <option value="USD">USD — US Dollar ($)</option>
                    <option value="EUR">EUR — Euro (€)</option>
                  </select>
                </label>
              </div>
            </section>

            <section className="ss-card" id="security">
              <div className="ss-card-heading">
                <div className="ss-section-icon">♢</div>
                <div>
                  <h2>Security</h2>
                  <p>Keep your account secure.</p>
                </div>
              </div>

              <div className="ss-security-row">
                <div>
                  <strong>Password</strong>
                  <p>Use a strong password for your account.</p>
                </div>
                <button
                  type="button"
                  className="ss-outline-btn"
                  onClick={() => setShowPasswordForm((v) => !v)}
                >
                  {showPasswordForm ? "Cancel" : "Change Password"}
                </button>
              </div>

              {showPasswordForm && (
                <div className="ss-password-form">
                  <label>
                    Current Password
                    <input
                      type="password"
                      value={passwords.current}
                      onChange={(e) =>
                        setPasswords((p) => ({
                          ...p,
                          current: e.target.value,
                        }))
                      }
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  <label>
                    New Password
                    <input
                      type="password"
                      value={passwords.next}
                      onChange={(e) =>
                        setPasswords((p) => ({
                          ...p,
                          next: e.target.value,
                        }))
                      }
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </label>
                  <label>
                    Confirm New Password
                    <input
                      type="password"
                      value={passwords.confirm}
                      onChange={(e) =>
                        setPasswords((p) => ({
                          ...p,
                          confirm: e.target.value,
                        }))
                      }
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </label>
                  <button
                    type="button"
                    className="ss-primary-btn"
                    onClick={() =>
                      setNotice(
                        "Demo only: submit the password form to validate the fields."
                      )
                    }
                  >
                    Check Form
                  </button>
                  <button
                    type="button"
                    className="ss-primary-btn"
                    onClick={() => {
                      if (
                        passwords.current &&
                        passwords.next &&
                        passwords.confirm
                      ) {
                        if (passwords.next.length < 8) {
                          setNotice("New password must be at least 8 characters.");
                        } else if (passwords.next !== passwords.confirm) {
                          setNotice("New passwords do not match.");
                        } else {
                          setNotice(
                            "Demo only: connect the backend to verify the current password and save a new one."
                          );
                        }
                      } else {
                        setNotice("Please complete all password fields.");
                      }
                    }}
                  >
                    Validate Password
                  </button>
                </div>
              )}
            </section>

            <section className="ss-card" id="privacy">
              <div className="ss-card-heading">
                <div className="ss-section-icon">◇</div>
                <div>
                  <h2>Privacy</h2>
                  <p>Manage your profile visibility preference.</p>
                </div>
              </div>

              <Toggle
                label="Profile Visibility"
                description="Allow your profile details to appear in supported guest experiences."
                checked={settings.profileVisibility}
                onChange={(v) => updateSetting("profileVisibility", v)}
              />
            </section>

            <div className="ss-actions">
              <button
                type="button"
                className="ss-reset-btn"
                onClick={resetSettings}
              >
                Reset Defaults
              </button>
              <button type="submit" className="ss-save-btn">
                Save Settings <span>✓</span>
              </button>
            </div>
          </main>
        </div>
      </form>
    </div>
  );
};

export default Settings;
