import { useEffect, useMemo, useState } from "react";
import Icon from "../components/StudentIcon";
import { getConnections } from "../services/connectionService";
import { getConversation, sendMessage } from "../services/messageService";
import "./StudentMessages.css";

const maxLength = 2000;

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function firstName(name = "") {
  return name.trim().split(/\s+/)[0] || "Student";
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function StudentMessages({
  activeId,
  onSelect,
  onOpenProfile,
  onViewRequests,
}) {
  const [connections, setConnections] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedId, setSelectedId] = useState(activeId || null);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    async function loadConnections() {
      setLoading(true);
      setError("");

      try {
        const response = await getConnections();
        const items = Array.isArray(response?.data) ? response.data : [];
        setConnections(items);

        const firstId = activeId || items[0]?.student?.id || null;
        setSelectedId(firstId);
      } catch (requestError) {
        setError(requestError.message || "Could not load your connections.");
      } finally {
        setLoading(false);
      }
    }

    loadConnections();
  }, [activeId]);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }

    async function loadMessages() {
      setError("");
      try {
        const response = await getConversation(selectedId);
        setMessages(Array.isArray(response?.data) ? response.data : []);
      } catch (requestError) {
        setMessages([]);
        setError(requestError.message || "Could not load this conversation.");
      }
    }

    loadMessages();
  }, [selectedId]);

  const active = connections.find(
    (connection) => connection.student?.id === selectedId
  );

  const visibleConnections = useMemo(() => {
    const text = search.trim().toLowerCase();
    if (!text) {
      return connections;
    }

    return connections.filter((connection) =>
      connection.student?.name?.toLowerCase().includes(text)
    );
  }, [connections, search]);

  function chooseConversation(id) {
    setSelectedId(id);
    setDraft("");
    setError("");
    onSelect?.(id);
  }

  async function handleSend(event) {
    event.preventDefault();

    const content = draft.trim();
    if (!content || !selectedId) {
      setError("Write a message before sending.");
      return;
    }

    setSending(true);
    setError("");

    try {
      const response = await sendMessage(selectedId, content);
      if (response?.data) {
        setMessages((current) => [...current, response.data]);
      }
      setDraft("");
    } catch (requestError) {
      setError(requestError.message || "Could not send this message.");
    } finally {
      setSending(false);
    }
  }

  if (!loading && connections.length === 0) {
    return (
      <section>
        <header className="student-heading">
          <div>
            <h1>Messages</h1>
            <p>Private conversations with your accepted connections.</p>
          </div>
        </header>

        <div className="student-empty student-empty-dashed messages-empty">
          <span className="student-empty-icon">
            <Icon name="search" />
          </span>
          <h3>Connect before you message</h3>
          <p>Messaging is available only after a connection request has been accepted.</p>
          <button type="button" className="student-button" onClick={onViewRequests}>
            View connection requests
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="messages-layout">
      <aside className="messages-list">
        <div className="messages-list-top">
          <h1>Messages</h1>
          <Icon name="search" size={17} />
        </div>

        <label className="student-search">
          <Icon name="search" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search connections"
            aria-label="Search connections"
          />
        </label>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <ul>
            {visibleConnections.map((connection) => {
              const student = connection.student;
              const isActive = student?.id === selectedId;

              return (
                <li key={connection.id}>
                  <button
                    type="button"
                    className={isActive ? "messages-thread is-active" : "messages-thread"}
                    aria-current={isActive ? "true" : undefined}
                    onClick={() => chooseConversation(student?.id)}
                  >
                    <span className="student-avatar">{initials(student?.name)}</span>
                    <span className="messages-thread-text">
                      <strong>{student?.name || "Student"}</strong>
                      <small>Accepted connection</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      {active && (
        <div className="messages-chat">
          <header className="messages-chat-header">
            <span className="student-avatar">{initials(active.student?.name)}</span>
            <div>
              <strong>{active.student?.name}</strong>
              <small>● Accepted connection</small>
            </div>
            <button
              type="button"
              className="home-icon-button"
              aria-label={`View ${active.student?.name}'s profile`}
              onClick={() => onOpenProfile(active.student?.id)}
            >
              <Icon name="person" />
            </button>
          </header>

          <ol className="messages-thread-body" aria-label={`Conversation with ${active.student?.name}`}>
            {messages.length === 0 && (
              <li className="messages-start">
                No messages yet. Say hello to {firstName(active.student?.name)}.
              </li>
            )}

            {messages.map((message) => (
              <li key={message.id} className={message.fromMe ? "message-out" : "message-in"}>
                <div className="message-line">
                  {!message.fromMe && (
                    <span className="student-avatar">{initials(active.student?.name)}</span>
                  )}
                  <div>
                    <p className="message-bubble">{message.content}</p>
                    <small>
                      {message.fromMe ? "You" : firstName(active.student?.name)} · {formatTime(message.createdAt)}
                    </small>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <form className="messages-composer" onSubmit={handleSend} noValidate>
            <textarea
              value={draft}
              maxLength={maxLength}
              rows={3}
              placeholder="Write a message…"
              aria-label={`Message ${active.student?.name}`}
              disabled={sending}
              onChange={(event) => {
                setDraft(event.target.value);
                setError("");
              }}
            />
            <div className="messages-composer-footer">
              {error ? (
                <p className="student-form-error" role="alert">
                  {error}
                </p>
              ) : (
                <small>{draft.length} / {maxLength.toLocaleString("en-US")}</small>
              )}
              <button type="submit" className="student-button" disabled={sending}>
                {sending ? "Sending..." : "Send"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
