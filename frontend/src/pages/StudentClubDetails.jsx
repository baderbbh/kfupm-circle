import { useEffect, useState } from "react";
import Icon from "../components/StudentIcon";
import { getCurrentUser } from "../services/authService";
import {
  getAnnouncements,
  getClub,
  getClubMembers,
  requestMembership,
} from "../services/clubService";
import { getActivities } from "../services/activityService";
import "./StudentClubs.css";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function sameId(left, right) {
  return String(left || "") === String(right || "");
}

export default function StudentClubDetails({
  clubId,
  onBack,
  onReport,
  onOpenActivity,
}) {
  const [club, setClub] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [clubActivities, setClubActivities] = useState([]);
  const [membership, setMembership] = useState("none");
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadClub() {
      setLoading(true);
      setError("");

      try {
        const [clubResponse, announcementResponse, activityResponse, memberResponse, meResponse] =
          await Promise.all([
            getClub(clubId),
            getAnnouncements(clubId),
            getActivities(),
            getClubMembers(clubId),
            getCurrentUser(),
          ]);

        const currentClub = clubResponse?.data;
        const currentUserId = meResponse?.data?.user?.id;
        const members = Array.isArray(memberResponse?.data) ? memberResponse.data : [];

        setClub(currentClub || null);
        setAnnouncements(
          Array.isArray(announcementResponse?.data) ? announcementResponse.data : []
        );
        setClubActivities(
          (Array.isArray(activityResponse?.data) ? activityResponse.data : []).filter((activity) =>
            sameId(activity.clubId, clubId)
          )
        );

        const isMember = members.some((item) => sameId(item?.user?.id, currentUserId));
        setMembership(isMember ? "member" : "none");
      } catch (requestError) {
        setError(requestError.message || "Could not load this club.");
      } finally {
        setLoading(false);
      }
    }

    loadClub();
  }, [clubId]);

  async function handleMembershipRequest() {
    setRequesting(true);
    setError("");

    try {
      await requestMembership(clubId);
      setMembership("pending");
    } catch (requestError) {
      if (requestError.code === "CONFLICT") {
        setMembership("pending");
      } else {
        setError(requestError.message || "Could not send the membership request.");
      }
    } finally {
      setRequesting(false);
    }
  }

  if (loading) {
    return <p>Loading club...</p>;
  }

  if (error && !club) {
    return (
      <section>
        <button type="button" className="student-back" onClick={onBack}>
          ← Back to communities
        </button>
        <div className="student-empty student-empty-dashed" role="alert">
          <h3>Could not load club</h3>
          <p>{error}</p>
        </div>
      </section>
    );
  }

  if (!club) {
    return null;
  }

  const membershipText = {
    none: "Open to verified students",
    pending: "Manager review pending",
    member: "You are a member",
  };

  const nextActivity = clubActivities[0];

  return (
    <section>
      <button type="button" className="student-back" onClick={onBack}>
        ← Back to communities
      </button>

      <header className="club-details-header">
        <span className="clubs-logo clubs-logo-large">{initials(club.name)}</span>
        <div className="club-details-title">
          <span className="student-badge student-badge-green">Approved Community</span>
          <h1>{club.name}</h1>
          <p>{club.description}</p>
          <div className="student-chips">
            {(club.interests || []).map((interest) => (
              <span key={interest}>{interest}</span>
            ))}
          </div>
        </div>
        <div className="club-details-actions">
          <button type="button" className="student-button-outline" onClick={() => onReport(club)}>
            <Icon name="flag" />
            Report
          </button>

          {membership === "none" && (
            <button
              type="button"
              className="student-button"
              onClick={handleMembershipRequest}
              disabled={requesting}
            >
              {requesting ? "Sending..." : "Request membership"}
            </button>
          )}

          {membership === "pending" && (
            <button type="button" className="student-button" disabled>
              Request pending
            </button>
          )}

          {membership === "member" && (
            <button type="button" className="student-button-outline" disabled>
              Member
            </button>
          )}
        </div>
      </header>

      {error && (
        <p className="profile-error" role="alert">
          {error}
        </p>
      )}

      <div className="club-details-grid">
        <article className="student-panel student-panel-body">
          <h2 className="club-details-card-title">About this club</h2>
          <p className="club-details-text">{club.description}</p>
          <dl className="club-details-facts">
            <div>
              <dt>Contact</dt>
              <dd>{club.contactEmail}</dd>
            </div>
            <div>
              <dt>Membership</dt>
              <dd>{membershipText[membership]}</dd>
            </div>
          </dl>
        </article>

        <article className="student-panel student-panel-body">
          <h2 className="club-details-card-title">Upcoming activity</h2>
          {nextActivity ? (
            <div className="club-details-activity">
              <span className="club-details-date">
                <strong>
                  {new Date(nextActivity.dateTime).toLocaleDateString("en-GB", { day: "2-digit" })}
                </strong>
                <small>
                  {new Date(nextActivity.dateTime)
                    .toLocaleDateString("en-US", { month: "short" })
                    .toUpperCase()}
                </small>
              </span>
              <div>
                <strong>{nextActivity.title}</strong>
                <small>
                  {new Date(nextActivity.dateTime).toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}{" "}
                  · {nextActivity.location}
                </small>
                <button
                  type="button"
                  className="club-details-link"
                  onClick={() => onOpenActivity(nextActivity.id)}
                >
                  View activity →
                </button>
              </div>
            </div>
          ) : (
            <p className="club-details-text">No upcoming activities yet.</p>
          )}
        </article>
      </div>

      <article className="student-panel">
        <header className="student-panel-header">
          <h2>Announcements</h2>
        </header>

        {announcements.length === 0 ? (
          <p className="club-details-text student-panel-body">No announcements yet.</p>
        ) : (
          announcements.map((announcement) => (
            <div className="club-details-announcement" key={announcement.id}>
              <strong>{announcement.title}</strong>
              <p>{announcement.message}</p>
              <small>
                Published {new Date(announcement.createdAt).toLocaleDateString("en-GB")}
                {announcement.author?.name ? ` by ${announcement.author.name}` : ""}
              </small>
            </div>
          ))
        )}
      </article>
    </section>
  );
}
