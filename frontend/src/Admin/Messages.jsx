import React, { useEffect, useRef, useState } from "react";
import "./Messages.css";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
const formatTime = (value) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Just now";

export default function Messages() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadConversation = async (showError = false) => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(`${API_BASE}/api/messages/me`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load messages.");
        if (active) {
          setMessages(data.conversation?.messages || []);
          setError("");
        }
      } catch (loadError) {
        if (active && showError) setError(loadError.message || "Unable to load messages.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadConversation(true);
    const poll = window.setInterval(() => loadConversation(false), 12000);
    return () => { active = false; window.clearInterval(poll); };
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const text = message.trim();
    if (!text || sending) return;
    setSending(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/api/messages/me`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to send your message.");
      setMessages(data.conversation?.messages || []);
      setMessage("");
    } catch (sendError) {
      setError(sendError.message || "Unable to send your message.");
    } finally {
      setSending(false);
    }
  };

  const lastMessage = messages[messages.length - 1];

  return (
    <div className="messages-page">
      <div className="messages-container">
        <header className="messages-heading">
          <span>STAY CONNECTED</span>
          <h1>Messages</h1>
          <p>Your conversation with SmartStay Support.</p>
        </header>

        <section className="messages-card">
          <aside className="messages-sidebar">
            <div className="messages-sidebar-heading"><h2>Inbox</h2><span>{messages.length}</span></div>
            <div className="messages-contact active">
              <div className="messages-contact-avatar">S</div>
              <div className="messages-contact-info">
                <strong>SmartStay Support</strong>
                <p>{lastMessage?.text || "Start a conversation"}</p>
              </div>
            </div>
            <div className="messages-support-note">
              <strong>Need assistance?</strong>
              <p>Send your question here. Our support team can reply in this conversation.</p>
            </div>
          </aside>

          <div className="messages-chat">
            <div className="messages-chat-header">
              <div className="messages-contact-avatar">S</div>
              <div><strong>SmartStay Support</strong><p>Customer support</p></div>
            </div>

            <div className="messages-chat-body" aria-live="polite">
              <div className="messages-date-label">YOUR CONVERSATION</div>
              {loading && <p className="messages-state">Loading messages…</p>}
              {!loading && !messages.length && (
                <div className="messages-welcome">
                  <div className="messages-welcome-icon">✦</div>
                  <h3>How can we help?</h3>
                  <p>Ask us about your booking, payment or stay.</p>
                </div>
              )}
              {messages.map((item) => (
                <div className={`messages-row ${item.senderType === "support" ? "from-support" : "from-customer"}`} key={item._id || `${item.createdAt}-${item.text}`}>
                  {item.senderType === "support" && <span className="messages-inline-avatar">S</span>}
                  <div className="messages-bubble">
                    <p>{item.text}</p>
                    <small>{item.senderType === "support" ? "SmartStay Support · " : "You · "}{formatTime(item.createdAt)}</small>
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>

            {error && <p className="messages-error" role="alert">{error}</p>}
            <form className="messages-compose" onSubmit={sendMessage}>
              <input type="text" maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write your message…" aria-label="Write your message" />
              <button type="submit" disabled={!message.trim() || sending}>{sending ? "Sending…" : "Send ↗"}</button>
            </form>
          </div>
        </section>
        <p className="messages-disclaimer">Messages are saved to your account and will still be here when you sign in again.</p>
      </div>
    </div>
  );
}
