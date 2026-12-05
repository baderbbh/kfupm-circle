import { useEffect, useState } from "react";
import {
  approveMembership,
  getClubMembers,
  getMembershipRequests,
  rejectMembership,
} from "../services/clubService";
import "./ClubMembers.css";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export default function ClubMembers({ club }) {
  const [requests, setRequests] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [workingId, setWorkingId] = useState("");

  async function loadData() {
    if (!club?.id) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [requestsResponse, membersResponse] = await Promise.all([
        getMembershipRequests(club.id),
        getClubMembers(club.id),
      ]);

      setRequests(requestsResponse?.data || []);
      setMembers(membersResponse?.data || []);
    } catch (requestError) {
      setError(requestError.message || "Could not load club members.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [club?.id]);

  async function decide(requestId, decision) {
    setWorkingId(requestId);
    setError("");

    try {
      if (decision === "approve") {
        await approveMembership(club.id, requestId);
      } else {
        await rejectMembership(club.id, requestId);
      }

      await loadData();
    } catch (requestError) {
      setError(requestError.message || "Could not update the membership request.");
    } finally {
      setWorkingId("");
    }
  }

  return (
    <section className="club-members">
      <header className="club-members-heading">
        <h1>Membership Requests and Members</h1>
        <p>Review requests and manage the current {club?.name || "club"} roster.</p>
      </header>

      {error && (
        <p className="profile-error" role="alert">
          {error}
        </p>
      )}

      <section
        className="membership-requests"
        aria-labelledby="membership-requests-title"
      >
        <header className="membership-requests-heading">
          <div>
            <h2 id="membership-requests-title">Pending requests</h2>
            <p>Students awaiting a decision.</p>
          </div>
          <span className="membership-pending-count">
            {requests.length} Pending
          </span>
        </header>

        {loading ? (
          <div className="membership-empty-state">
            <h3>Loading requests...</h3>
          </div>
        ) : requests.length === 0 ? (
          <div className="membership-empty-state">
            <span className="membership-search-icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="10.8" cy="10.8" r="6.3" />
                <path d="m16 16 4 4" />
              </svg>
            </span>
            <h3>No pending requests</h3>
            <p>New membership requests will appear here.</p>
          </div>
        ) : (
          <ul className="current-members-list">
            {requests.map((request) => (
              <li className="current-member" key={request.id}>
                <span className="current-member-avatar" aria-hidden="true">
                  {initials(request.user?.name)}
                </span>

                <span className="current-member-information">
                  <strong>{request.user?.name || "Student"}</strong>
                  <small>Membership request</small>
                </span>

                <div>
                  <button
                    type="button"
                    className="student-button-outline"
                    disabled={workingId === request.id}
                    onClick={() => decide(request.id, "reject")}
                  >
                    Reject
                  </button>{" "}
                  <button
                    type="button"
                    className="student-button"
                    disabled={workingId === request.id}
                    onClick={() => decide(request.id, "approve")}
                  >
                    {workingId === request.id ? "Working..." : "Approve"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="current-members" aria-labelledby="current-members-title">
        <header className="current-members-heading">
          <h2 id="current-members-title">Current members</h2>
          <span>{members.length} members</span>
        </header>

        {!loading && members.length === 0 ? (
          <div className="membership-empty-state">
            <h3>No approved members yet</h3>
          </div>
        ) : (
          <ul className="current-members-list">
            {members.map((membership) => (
              <li className="current-member" key={membership.id}>
                <span className="current-member-avatar" aria-hidden="true">
                  {initials(membership.user?.name)}
                </span>
                <span className="current-member-information">
                  <strong>{membership.user?.name || "Student"}</strong>
                  <small>Approved member</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
