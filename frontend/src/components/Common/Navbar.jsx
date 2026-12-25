
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Menu,
  X,
  UserRound,
  UserRoundPlus,
  LogOutIcon
} from "lucide-react";
import "./Navbar.css";
import { PreferenceControls, useExperience, translate } from "../../pages/StayFeatures";

const token=localStorage.getItem("token");
console.log("this is nav toke ",token);

const links = [
  { label: "Home", path: "/" },
  { label: "Hotels", path: "/hotels" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" },
];

export default function Navbar() {
  const [preferences] = useExperience();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  const logout= () => {
    localStorage.removeItem("token");
  localStorage.removeItem("user");

  navigate("/login", { replace: true });

  };
  return (
    <header className="smart-navbar">
      <div className="smart-nav-inner">

        {/* Brand */}
        <Link to="/" className="smart-brand" onClick={closeMenu}>
          <img
            src="/hotel-logo.png"
            alt="SmartStay hotel logo"
            className="smart-brand-logo"
          />

          <span className="smart-brand-name">
            Smart<span>Stay</span>
          </span>
        </Link>

        {/* Mobile menu button */}
        <button
          type="button"
          className="smart-menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>

        {/* Navigation */}
        <nav
          className={`smart-nav-content ${
            menuOpen ? "smart-nav-open" : ""
          }`}
        >
          <div className="smart-nav-links">
            {links.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `smart-nav-link ${isActive ? "active" : ""}`
                }
              >
                {translate(preferences.language, link.label)}
              </NavLink>
            ))}
          </div>
          <PreferenceControls />

          {/* Auth buttons */}
          {
            !token &&(
          <div className="smart-nav-actions">
            
            <Link
              to="/signup"
              className="smart-signup-btn"
              onClick={closeMenu}
            >
              <UserRoundPlus size={19} />
              <span>Sign Up</span>
            </Link>
          </div>)
          }
          {
            token &&(
          <div className="smart-nav-actions">
            
            <Link
              to="/signup"
              className="smart-logout-btn"
              onClick={logout}
            >
              <LogOutIcon size={19} />
              <span>LogOut</span>
            </Link>
          </div>)
          }
        </nav>
      </div>
    </header>
  );
}
