import React from "react";
import { Link } from "react-router-dom";
import "./ManagerHelp.css";

const helpTopics = [
  ["Set up a property", "Open Hotels, add the property address and contact details, then save it to your manager account."],
  ["Add rooms and rates", "Choose the hotel, room type, beds, guest capacity, nightly rate and availability status."],
  ["Manage reservations", "Use Bookings to search reservations and update their status. A booking created by a manager remains Pending Payment until the guest pays."],
  ["Manage your team", "Use Staff to add team members, assign a property, edit their details or update their status."],
  ["Payments and reports", "Payments lists recorded payment details. Reports summarizes revenue and occupancy from your dashboard data."],
];

export default function ManagerHelp() {
  return (
    <main className="manager-help-page">
      <div className="manager-help-container">
        <Link className="manager-help-back" to="/Mdashboard">← Back to manager dashboard</Link>
        <header className="manager-help-heading">
          <span className="eyebrow">SMARTSTAY MANAGER</span>
          <h1>Help Center</h1>
          <p>Quick guidance for managing your properties, rooms, bookings and team.</p>
        </header>
        <section className="manager-help-topics" aria-label="Manager help topics">
          {helpTopics.map(([title, details], index) => (
            <article className="manager-help-topic" key={title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div><h2>{title}</h2><p>{details}</p></div>
            </article>
          ))}
        </section>
        <section className="manager-help-contact">
          <div><h2>Still need help?</h2><p>Send the support team a message and include the property or booking you need help with.</p></div>
          <Link className="button-primary" to="/contact">Contact support →</Link>
        </section>
      </div>
    </main>
  );
}
