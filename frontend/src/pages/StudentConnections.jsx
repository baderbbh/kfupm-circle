import { useEffect, useState } from "react";
import Icon from "../components/StudentIcon";
import {
  acceptConnection,
  getConnectionRequests,
  getConnections,
  rejectConnection,
} from "../services/connectionService";
import "./StudentConnections.css";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function EmptyState({ title, message }) {
  return (
    <div className="student-empty">
      <span className="student-empty-icon">
        <Icon name="search" />
      </span>
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}

export default function StudentConnections({
  onOpenProfile,
  onFindPeople,
  onMessage,
}) {
  const [tab, setTab] = useState("incoming");
  const [incoming, setIncoming] = useState([]);
  const [connected, setConnected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [workingId, setWorkingId] = useState(null);

  async function loadConnections() {
    setLoading(true);
    setError("");

    try {
      const [connectionsResponse, requestsResponse] = await Promise.all([
        getConnections(),
        getConnectionRequests(),
      ]);

      setConnected(Array.isArray(connectionsResponse?.data) ? connectionsResponse.data : []);
      setIncoming(Array.isArray(requestsResponse?.data) ? requestsResponse.data : []);
    } catch (requestError) {
      setError(requestError.message || "Could not load your connections.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadConnections();
  }, []);

  async function handleDecision(connectionId, accept) {
    setWorkingId(connectionId);
    setError("");

    try {
      if (accept) {
        await acceptConnection(connectionId);
      } else {
        await rejectConnection(connectionId);
      }

      await loadConnections();
    } catch (requestError) {
      setError(requestError.message || "Could not update this request.");
    } finally {
      setWorkingId(null);
    }
  }

  const tabs = [
    { key: "incoming", label: "Incoming", count: incoming.length },
    { key: "connected", label: "Connected", count: connected.length },
  ];

  return (
    <section>
      <header className="student-heading">
        <div>
          <h1>Connections</h1>
          <p>Manage incoming requests and people in your campus circle.</p>
        </div>
        <button type="button" className="student-button" onClick={onFindPeople}>
          <Icon name="plus" />
          Find people
        </button>
      </header>

      <div className="student-tabs" role="tablist" aria-label="Connection lists">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
          >
            {item.label}
            <span>{item.count}</span>
          </button>
        ))}
      </div>

      {error && (
        <p className="profile-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p>Loading connections...</p>
      ) : tab === "incoming" ? (
        <section className="student-panel">
          <header className="student-panel-header">
            <h2>Incoming requests</h2>
            <p>Accept or reject each request.</p>
          </header>

          {incoming.length === 0 ? (
            <EmptyState
              title="You’re all caught up"
              message="There are no pending incoming connection requests."
            />
          ) : (
            incoming.map((connection) => (
              <div className="student-row" key={connection.id}>
                <span className="student-avatar">
                  {initials(connection.student?.name)}
                </span>
                <span className="student-row-text">
                  <button
                    type="button"
                    className="connections-name"
                    onClick={() => onOpenProfile(connection.student?.id)}
                  >
                    {connection.student?.name || "Student"}
                  </button>
                  <small>Incoming connection request</small>
                </span>
                <span className="student-row-actions">
                  <button
                    type="button"
                    className="student-button-quiet"
                    disabled={workingId === connection.id}
                    onClick={() => handleDecision(connection.id, false)}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    className="student-button"
                    disabled={workingId === connection.id}
                    onClick={() => handleDecision(connection.id, true)}
                  >
                    {workingId === connection.id ? "Saving..." : "Accept"}
                  </button>
                </span>
              </div>
            ))
          )}
        </section>
      ) : (
        <section className="student-panel">
          <header className="student-panel-header">
            <h2>Accepted connections</h2>
            <p>You can message and invite these students.</p>
          </header>

          {connected.length === 0 ? (
            <EmptyState
              title="No connections yet"
              message="Find students who share your courses and interests to start your circle."
            />
          ) : (
            connected.map((connection) => (
              <div className="student-row" key={connection.id}>
                <span className="student-avatar">
                  {initials(connection.student?.name)}
                </span>
                <span className="student-row-text">
                  <button
                    type="button"
                    className="connections-name"
                    onClick={() => onOpenProfile(connection.student?.id)}
                  >
                    {connection.student?.name || "Student"}
                  </button>
                  <small>Accepted connection</small>
                </span>
                <span className="student-row-actions">
                  <button
                    type="button"
                    className="student-button-outline"
                    onClick={() => onMessage(connection.student?.id)}
                  >
                    <Icon name="message" />
                    Message
                  </button>
                </span>
              </div>
            ))
          )}
        </section>
      )}

      <div className="student-info">
        <Icon name="people" />
        <div>
          <strong>Outgoing requests</strong>
          <small>
            The current backend does not provide a route to list outgoing pending connection requests.
            New requests are still saved correctly in MongoDB.
          </small>
        </div>
      </div>
    </section>
  );
}
