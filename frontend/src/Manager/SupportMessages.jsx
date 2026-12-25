import React, { useEffect, useMemo, useRef, useState } from "react";
import { getManagerSupportMessages, replyToCustomerSupportMessage } from "./managerApi";
import "./SupportMessages.css";

const timestamp = (value) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Just now";

export default function SupportMessages() {
  const [conversations, setConversations] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);
  const selected = useMemo(() => conversations.find((item) => String(item.customer?._id) === String(selectedCustomerId)), [conversations, selectedCustomerId]);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const result = await getManagerSupportMessages();
        if (!active) return;
        const rows = result.conversations || [];
        setConversations(rows);
        setSelectedCustomerId((current) => current || String(rows[0]?.customer?._id || ""));
        setError("");
      } catch (loadError) {
        if (active) setError(loadError.message || "Unable to load support inbox.");
      } finally {
        if (active) setLoading(false);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [selected?.messages?.length]);

  const sendReply = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!selectedCustomerId || !text || sending) return;
    setSending(true);
    setError("");
    try {
      const result = await replyToCustomerSupportMessage(selectedCustomerId, text);
      setConversations((current) => [result.conversation, ...current.filter((item) => String(item.customer?._id) !== String(selectedCustomerId))]);
      setDraft("");
    } catch (sendError) {
      setError(sendError.message || "Unable to send reply.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="support-inbox">
      <header className="support-inbox-heading"><div><span>GUEST CARE</span><h2>Support messages</h2><p>Reply to customer questions from their SmartStay inbox.</p></div><b>{conversations.length} conversation{conversations.length === 1 ? "" : "s"}</b></header>
      {error && <p className="support-inbox-error" role="alert">{error}</p>}
      <div className="support-inbox-card">
        <aside className="support-inbox-list">
          {!loading && !conversations.length && <p className="support-empty">No customer messages yet.</p>}
          {conversations.map((conversation) => {
            const customerId = String(conversation.customer?._id || "");
            const lastMessage = conversation.messages?.[conversation.messages.length - 1];
            return <button type="button" className={`support-conversation ${selectedCustomerId === customerId ? "active" : ""}`} key={customerId} onClick={() => setSelectedCustomerId(customerId)}>
              <span className="support-avatar">{(conversation.customer?.name || "G").charAt(0).toUpperCase()}</span>
              <span className="support-conversation-copy"><b>{conversation.customer?.name || "Guest"}</b><small>{conversation.customer?.email || ""}</small><small>{lastMessage?.text || "No message"}</small></span>
              <time>{lastMessage?.createdAt ? new Date(lastMessage.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : ""}</time>
            </button>;
          })}
          {loading && <p className="support-empty">Loading inbox…</p>}
        </aside>
        <div className="support-thread">
          {selected ? <>
            <header className="support-thread-header"><span className="support-avatar">{(selected.customer?.name || "G").charAt(0).toUpperCase()}</span><div><b>{selected.customer?.name || "Guest"}</b><small>{selected.customer?.email || ""}</small></div></header>
            <div className="support-thread-body">
              {(selected.messages || []).map((message) => <div className={`support-message-row ${message.senderType === "support" ? "from-team" : "from-guest"}`} key={message._id || `${message.createdAt}-${message.text}`}>
                <div className="support-message-bubble"><p>{message.text}</p><small>{message.senderType === "support" ? "Support team" : "Customer"} · {timestamp(message.createdAt)}</small></div>
              </div>)}
              <div ref={endRef} />
            </div>
            <form className="support-reply-form" onSubmit={sendReply}><textarea maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={`Reply to ${selected.customer?.name || "customer"}…`} aria-label="Write a reply" /><button type="submit" disabled={!draft.trim() || sending}>{sending ? "Sending…" : "Send reply"}</button></form>
          </> : <div className="support-thread-empty">Select a conversation to read and reply.</div>}
        </div>
      </div>
    </section>
  );
}
