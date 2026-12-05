import { useEffect, useState } from "react";
import Icon from "../components/StudentIcon";
import { getConnections } from "../services/connectionService";
import {
  acceptInvitation,
  createInvitation,
  declineInvitation,
  getInvitations,
} from "../services/invitationService";
import "./StudentInvitations.css";

const statusBadges = {
  pending: { text: "Pending", tone: "student-badge-amber" },
  accepted: { text: "Accepted", tone: "student-badge-green" },
  declined: { text: "Declined", tone: "student-badge-red" },
};

function currentDateTimeValue() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

function typeLabel(type) {
  const labels = {
    personal: "Personal Invitation",
    club: "Club Invitation",
    event: "Event Invitation",
    companion: "Event Companion",
  };
  return labels[type] || "Invitation";
}

function detailText(invitation) {
  const pieces = [];
  if (invitation.sender?.name) {
    pieces.push(`From ${invitation.sender.name}`);
  }
  if (invitation.dateTime) {
    pieces.push(new Date(invitation.dateTime).toLocaleString("en-GB"));
  }
  if (invitation.location) {
    pieces.push(invitation.location);
  }
  return pieces.join(" · ") || "Invitation details";
}

function InvitationRow({ invitation, children }) {
  const badge = statusBadges[invitation.status] || statusBadges.pending;

  return (
    <div className="student-row">
      <span className="invitations-icon">
        <Icon name={invitation.type === "club" ? "club" : "calendar"} size={16} />
      </span>
      <span className="student-row-text">
        <span className="student-badge invitations-type">{typeLabel(invitation.type)}</span>
        <strong>{invitation.title}</strong>
        <small>{detailText(invitation)}</small>
      </span>
      <span className="student-row-actions">
        {children || <span className={`student-badge ${badge.tone}`}>{badge.text}</span>}
      </span>
    </div>
  );
}

export default function StudentInvitations() {
  const [tab, setTab] = useState("incoming");
  const [invitations, setInvitations] = useState([]);
  const [sentInvitations, setSentInvitations] = useState([]);
  const [connections, setConnections] = useState([]);
  const [recipient, setRecipient] = useState("");
  const [title, setTitle] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [workingId, setWorkingId] = useState(null);

  async function loadPage() {
    setLoading(true);
    setError("");

    try {
      const [invitationsResponse, connectionsResponse] = await Promise.all([
        getInvitations(),
        getConnections(),
      ]);

      setInvitations(Array.isArray(invitationsResponse?.data) ? invitationsResponse.data : []);
      setConnections(Array.isArray(connectionsResponse?.data) ? connectionsResponse.data : []);
    } catch (requestError) {
      setError(requestError.message || "Could not load invitations.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPage();
  }, []);

  async function respond(invitation, accept) {
    setWorkingId(invitation.id);
    setError("");

    try {
      if (accept) {
        await acceptInvitation(invitation.id);
      } else {
        await declineInvitation(invitation.id);
      }
      await loadPage();
    } catch (requestError) {
      setError(requestError.message || "Could not update this invitation.");
    } finally {
      setWorkingId(null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!recipient || !title.trim() || !dateTime || !location.trim()) {
      setError("Choose a recipient and enter the title, date and time, and location.");
      return;
    }

    if (new Date(dateTime) <= new Date()) {
      setError("Choose a future date and time.");
      return;
    }

    setSending(true);
    setError("");

    try {
      const response = await createInvitation({
        receiverId: recipient,
        type: "personal",
        title: title.trim(),
        dateTime: new Date(dateTime).toISOString(),
        location: location.trim(),
      });

      if (response?.data) {
        setSentInvitations((current) => [response.data, ...current]);
      }

      setTitle("");
      setDateTime("");
      setLocation("");
      setTab("outgoing");
    } catch (requestError) {
      setError(requestError.message || "Could not send this invitation.");
    } finally {
      setSending(false);
    }
  }

  const incoming = invitations.filter((item) => item.status === "pending");
  const history = invitations.filter((item) => item.status !== "pending");

  const tabs = [
    { key: "incoming", label: "Incoming", count: incoming.length },
    { key: "outgoing", label: "Sent this session", count: sentInvitations.length },
    { key: "history", label: "History", count: history.length },
  ];

  return (
    <section>
      <header className="student-heading">
        <div>
          <h1>Invitations</h1>
          <p>Manage received invitations and send personal invitations to accepted connections.</p>
        </div>
      </header>

      <div className="student-tabs" role="tablist" aria-label="Invitation lists">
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

      <div className="invitations-layout">
        <div>
          {loading ? (
            <p>Loading invitations...</p>
          ) : tab === "incoming" ? (
            <section className="student-panel">
              <header className="student-panel-header"><h2>Incoming</h2></header>
              {incoming.length === 0 ? (
                <div className="student-empty"><h3>No incoming invitations</h3></div>
              ) : (
                incoming.map((invitation) => (
                  <InvitationRow key={invitation.id} invitation={invitation}>
                    <button
                      type="button"
                      className="student-button-quiet"
                      disabled={workingId === invitation.id}
                      onClick={() => respond(invitation, false)}
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      className="student-button"
                      disabled={workingId === invitation.id}
                      onClick={() => respond(invitation, true)}
                    >
                      Accept
                    </button>
                  </InvitationRow>
                ))
              )}
            </section>
          ) : tab === "outgoing" ? (
            <section className="student-panel">
              <header className="student-panel-header"><h2>Sent this session</h2></header>
              {sentInvitations.length === 0 ? (
                <div className="student-empty"><h3>No invitations sent in this session</h3></div>
              ) : (
                sentInvitations.map((invitation) => (
                  <InvitationRow key={invitation.id} invitation={invitation} />
                ))
              )}
              <div className="student-info">
                <Icon name="inbox" />
                <div>
                  <strong>Backend limitation</strong>
                  <small>The backend currently returns received invitations only, so previously sent invitations cannot be reloaded after refresh.</small>
                </div>
              </div>
            </section>
          ) : (
            <section className="student-panel">
              <header className="student-panel-header"><h2>History</h2></header>
              {history.length === 0 ? (
                <div className="student-empty"><h3>No past invitations</h3></div>
              ) : (
                history.map((invitation) => (
                  <InvitationRow key={invitation.id} invitation={invitation} />
                ))
              )}
            </section>
          )}
        </div>

        <form className="student-panel invitations-form" onSubmit={handleSubmit} noValidate>
          <h2>Arrange a study session</h2>
          <p>Invite one of your accepted connections to a personal activity.</p>

          <div className="profile-field">
            <label htmlFor="study-recipient">Recipient *</label>
            <select
              id="study-recipient"
              value={recipient}
              disabled={connections.length === 0 || sending}
              onChange={(event) => setRecipient(event.target.value)}
            >
              <option value="">{connections.length === 0 ? "No accepted connections" : "Select a connection"}</option>
              {connections.map((connection) => (
                <option key={connection.id} value={connection.student?.id}>
                  {connection.student?.name}
                </option>
              ))}
            </select>
          </div>

          <div className="profile-field">
            <label htmlFor="study-title">Session title *</label>
            <input
              id="study-title"
              value={title}
              placeholder="SWE 363 exam review"
              disabled={sending}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="invitations-pair">
            <div className="profile-field">
              <label htmlFor="study-date">Future date &amp; time *</label>
              <input
                id="study-date"
                type="datetime-local"
                value={dateTime}
                min={currentDateTimeValue()}
                disabled={sending}
                onChange={(event) => setDateTime(event.target.value)}
              />
            </div>
            <div className="profile-field">
              <label htmlFor="study-location">Location *</label>
              <input
                id="study-location"
                value={location}
                placeholder="Library, Room 3B"
                disabled={sending}
                onChange={(event) => setLocation(event.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="student-button" disabled={connections.length === 0 || sending}>
            {sending ? "Sending..." : "Send invitation"}
          </button>
          <small>Only accepted connections can be selected here.</small>
        </form>
      </div>
    </section>
  );
}
