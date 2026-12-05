import { useEffect, useState } from "react";
import {
  approveClub,
  getPendingClubs,
  rejectClub,
} from "../services/adminService";
import { getClubs } from "../services/clubService";
import "./AdminApprovals.css";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function AdminApprovals() {
  const [pendingClubs, setPendingClubs] = useState([]);
  const [publishedClubs, setPublishedClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState(null);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState(null);

  async function loadClubs() {
    setLoading(true);
    setError("");

    try {
      const [pendingResponse, clubsResponse] = await Promise.all([
        getPendingClubs(),
        getClubs(),
      ]);

      setPendingClubs(pendingResponse?.data || []);
      setPublishedClubs(clubsResponse?.data || []);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not load club approvals."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClubs();
  }, []);

  useEffect(() => {
    if (!notification) {
      return undefined;
    }

    const timeoutId = window.setTimeout(
      () => setNotification(null),
      2500
    );

    return () => window.clearTimeout(timeoutId);
  }, [notification]);

  async function decide(club, approved) {
    setWorkingId(club.id);
    setError("");

    try {
      if (approved) {
        await approveClub(club.id);
      } else {
        await rejectClub(club.id);
      }

      setPendingClubs((current) =>
        current.filter((item) => item.id !== club.id)
      );

      if (approved) {
        setPublishedClubs((current) => [
          ...current,
          { ...club, status: "approved" },
        ]);
      }

      setNotification({
        title: approved
          ? "Club approved"
          : "Club rejected",
        message: `${club.name} was ${approved ? "approved" : "rejected"}.`,
      });
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not save this club decision."
      );
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <main className="approvals-page">
      <header className="approvals-header">
        <h1 className="approvals-title">
          Club proposals &amp; approvals
        </h1>

        <p className="approvals-description">
          Review real pending club proposals and published communities.
        </p>
      </header>

      {error && (
        <div className="empty-state" role="alert">
          <strong>Could not load club approvals</strong>
          <p>{error}</p>
          <button
            type="button"
            className="student-button-outline"
            onClick={loadClubs}
          >
            Try again
          </button>
        </div>
      )}

      {!error && loading && (
        <section className="empty-state" role="status">
          <strong>Loading proposals...</strong>
        </section>
      )}

      {!error && !loading && (
        <>
          <section
            className="proposals-card"
            aria-labelledby="pending-proposals"
          >
            <div className="proposals-tab-row">
              <h2
                className="proposals-tab"
                id="pending-proposals"
              >
                Pending proposals{" "}
                <span className="proposal-count">
                  {pendingClubs.length}
                </span>
              </h2>

              <button
                type="button"
                className="proposals-tab-inactive"
                onClick={() =>
                  document
                    .getElementById("published-clubs")
                    ?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    })
                }
              >
                Published clubs
              </button>
            </div>
          </section>

          {pendingClubs.length === 0 ? (
            <section className="empty-state" role="status">
              <strong>No proposals awaiting review</strong>
              <p>
                All submitted club proposals have received a decision.
              </p>
            </section>
          ) : (
            <section className="published-clubs">
              {pendingClubs.map((club) => (
                <div
                  className="published-club-row"
                  key={club.id}
                >
                  <span
                    className="published-club-avatar"
                    aria-hidden="true"
                  >
                    {initials(club.name)}
                  </span>

                  <div className="published-club-details">
                    <strong>{club.name}</strong>
                    <p>
                      {club.description ||
                        "No description provided."}
                    </p>
                  </div>

                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="student-button-quiet"
                      disabled={workingId === club.id}
                      onClick={() => decide(club, false)}
                    >
                      Reject
                    </button>

                    <button
                      type="button"
                      className="student-button"
                      disabled={workingId === club.id}
                      onClick={() => decide(club, true)}
                    >
                      {workingId === club.id
                        ? "Saving..."
                        : "Approve"}
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}

          <section
            className="published-clubs"
            id="published-clubs"
            aria-labelledby="published-clubs-title"
          >
            <header className="published-clubs-header">
              <h2 id="published-clubs-title">
                Published clubs
              </h2>
              <p>
                Approved clubs currently visible to students.
              </p>
            </header>

            {publishedClubs.length === 0 ? (
              <section className="empty-state" role="status">
                <strong>No published clubs</strong>
                <p>
                  Approved clubs will appear here.
                </p>
              </section>
            ) : (
              publishedClubs.map((club) => (
                <div
                  className="published-club-row"
                  key={club.id}
                >
                  <span
                    className="published-club-avatar"
                    aria-hidden="true"
                  >
                    {initials(club.name)}
                  </span>

                  <div className="published-club-details">
                    <strong>{club.name}</strong>
                    <p>
                      {club.description ||
                        club.contactEmail ||
                        "Published community"}
                    </p>
                  </div>
                </div>
              ))
            )}
          </section>
        </>
      )}

      {notification && (
        <div
          className="correction-toast"
          role="status"
          aria-live="polite"
        >
          <span
            className="correction-toast-check"
            aria-hidden="true"
          >
            ✓
          </span>

          <div className="correction-toast-message">
            <strong>{notification.title}</strong>
            <p>{notification.message}</p>
          </div>

          <button
            type="button"
            className="correction-toast-close"
            aria-label="Dismiss notification"
            onClick={() => setNotification(null)}
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}
