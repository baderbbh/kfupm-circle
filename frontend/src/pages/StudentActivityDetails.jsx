import { useEffect, useState } from "react";
import Icon from "../components/StudentIcon";
import { getCurrentUser } from "../services/authService";
import {
  getActivity,
  getCompanions,
  getInterestedStudents,
  markInterest,
  inviteCompanion,
} from "../services/activityService";
import { normalizeStudent } from "../services/studentService";
import "./StudentActivities.css";

function sameId(left, right) {
  return Boolean(left && right) &&
    String(left) === String(right);
}

export default function StudentActivityDetails({
  activityId,
  onBack,
  onOpenProfile,
  onReport,
}) {
  const [activity, setActivity] = useState(null);
  const [isInterested, setIsInterested] = useState(false);
  const [companions, setCompanions] = useState([]);
  const [showCompanions, setShowCompanions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingCompanions, setLoadingCompanions] = useState(false);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState("");
  const [invitingId, setInvitingId] = useState(null);
  const [invitedIds, setInvitedIds] = useState([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadActivity() {
      setLoading(true);
      setError("");
      setNotice("");
      setActivity(null);
      setIsInterested(false);
      setCompanions([]);
      setShowCompanions(false);
      setInvitedIds([]);

      try {
        const response = await getActivity(activityId);

        if (cancelled) {
          return;
        }

        setActivity(response?.data || null);

        const [interestedResponse, meResponse] =
          await Promise.all([
            getInterestedStudents(activityId),
            getCurrentUser(),
          ]);

        if (cancelled) {
          return;
        }

        const currentUserId = meResponse?.data?.user?.id;

        const interestedStudents = Array.isArray(
          interestedResponse?.data
        )
          ? interestedResponse.data
          : [];

        setIsInterested(
          interestedStudents.some((student) =>
            sameId(student.id, currentUserId)
          )
        );
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError.message ||
              "Could not load this activity."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadActivity();

    return () => {
      cancelled = true;
    };
  }, [activityId]);

  async function handleMarkInterest() {
    setMarking(true);
    setError("");
    setNotice("");

    try {
      await markInterest(activityId);

      setIsInterested(true);
      setNotice("Activity marked as interested.");
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not mark interest."
      );
    } finally {
      setMarking(false);
    }
  }

  async function handleOpenCompanions() {
    setError("");
    setLoadingCompanions(true);

    try {
      const response = await getCompanions(activityId);

      const students = Array.isArray(response?.data)
        ? response.data
        : [];

      setCompanions(students.map(normalizeStudent));
      setShowCompanions(true);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not load companions."
      );
    } finally {
      setLoadingCompanions(false);
    }
  }

  async function handleInviteCompanion(student) {
    if (invitingId || invitedIds.includes(student.id)) {
      return;
    }

    setInvitingId(student.id);
    setError("");
    setNotice("");

    try {
      await inviteCompanion(
        activityId,
        student.id
      );

      setInvitedIds((current) => [
        ...current,
        student.id,
      ]);

      setNotice(
        `Invitation sent to ${student.name}.`
      );
    } catch (requestError) {
      const fieldErrors = Object.values(
        requestError.errors || {}
      );

      setError(
        fieldErrors.join(" ") ||
          requestError.message ||
          "Could not send the companion invitation."
      );
    } finally {
      setInvitingId(null);
    }
  }

  if (loading) {
    return <p>Loading activity...</p>;
  }

  if (error && !activity) {
    return (
      <section>
        <button
          type="button"
          className="student-back"
          onClick={onBack}
        >
          ← Back to activities
        </button>

        <div
          className="student-empty student-empty-dashed"
          role="alert"
        >
          <h3>Could not load activity</h3>
          <p>{error}</p>
        </div>
      </section>
    );
  }

  if (!activity) {
    return null;
  }

  const date = new Date(activity.dateTime);

  const isActive = activity.status === "active";

  return (
    <section>
      <button
        type="button"
        className="student-back"
        onClick={onBack}
      >
        ← Back to activities
      </button>

      <header className="activity-details-header">
        <span className="activity-details-date">
          <strong>
            {date.toLocaleDateString("en-GB", {
              day: "2-digit",
            })}
          </strong>

          <small>
            {date.toLocaleDateString("en-US", {
              month: "short",
              year: "numeric",
            })}
          </small>
        </span>

        <div className="activity-details-title">
          <span className="student-badge">
            Campus Activity
          </span>

          <h1>{activity.title}</h1>
          <p>{activity.description}</p>

          {!isActive && (
            <span className="student-badge">
              This activity is no longer active
            </span>
          )}
        </div>

        <div className="activity-details-actions">
          <button
            type="button"
            className="student-button-outline"
            onClick={() =>
              onReport?.({
                targetType: "activity",
                targetId: activity.id,
                subject: activity.title,
              })
            }
          >
            <Icon name="flag" />
            Report
          </button>

          <button
            type="button"
            className="student-button-outline"
            disabled={
              isInterested ||
              marking ||
              !isActive
            }
            onClick={handleMarkInterest}
          >
            {isInterested
              ? "Interested"
              : marking
                ? "Saving..."
                : "Mark interest"}
          </button>

          <button
            type="button"
            className="student-button"
            disabled={
              !isInterested ||
              !isActive ||
              loadingCompanions
            }
            onClick={handleOpenCompanions}
          >
            <Icon name="people" />

            {loadingCompanions
              ? "Loading..."
              : "Find a companion"}
          </button>
        </div>
      </header>

      {error && (
        <p className="profile-error" role="alert">
          {error}
        </p>
      )}

      {notice && (
        <div className="student-notice" role="status">
          <Icon name="check" />

          <div>
            <strong>{notice}</strong>
          </div>
        </div>
      )}

      <div className="activity-details-grid">
        <article className="student-panel student-panel-body">
          <h2 className="activity-details-card-title">
            About this activity
          </h2>

          <p className="activity-details-text">
            {activity.description}
          </p>
        </article>

        <article className="student-panel student-panel-body">
          <h2 className="activity-details-card-title">
            When &amp; where
          </h2>

          <dl className="activity-details-facts">
            <div>
              <dt>Date</dt>

              <dd>
                {date.toLocaleDateString("en-US", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </dd>
            </div>

            <div>
              <dt>Time</dt>

              <dd>
                {date.toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </dd>
            </div>

            <div>
              <dt>Location</dt>
              <dd>{activity.location}</dd>
            </div>
          </dl>
        </article>
      </div>

      <div className="student-info">
        <Icon name="people" />

        <div>
          <strong>Looking for company?</strong>

          <small>
            Mark interest first, then see other students
            who are interested in the same activity.
          </small>
        </div>
      </div>

      {showCompanions && (
        <div
          className="student-dialog-backdrop"
          onClick={() => setShowCompanions(false)}
        >
          <div
            className="student-dialog student-dialog-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="companion-title"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="student-dialog-top">
              <div>
                <span>{activity.title}</span>

                <h2 id="companion-title">
                  Find a companion
                </h2>

                <p>
                  Students shown here have also marked
                  interest in this activity.
                </p>
              </div>

              <button
                type="button"
                className="student-dialog-close"
                aria-label="Close companion list"
                onClick={() =>
                  setShowCompanions(false)
                }
              >
                ×
              </button>
            </div>

            {error && (
              <p className="profile-error" role="alert">
                {error}
              </p>
            )}

            {notice && (
              <p className="student-notice" role="status">
                {notice}
              </p>
            )}

            {companions.length === 0 ? (
              <p className="activity-details-text">
                No other students have marked interest yet.
              </p>
            ) : (
              <ul className="companion-list">
                {companions.map((student) => {
                  const alreadyInvited =
                    invitedIds.includes(student.id);

                  return (
                    <li
                      key={student.id}
                      className="companion-row"
                    >
                      <span className="student-avatar">
                        {student.initials}
                      </span>

                      <div>
                        <strong>{student.name}</strong>

                        <small>
                          {student.major || "Student"}
                        </small>

                        <div className="student-chips">
                          {student.interests
                            .slice(0, 3)
                            .map((tag) => (
                              <span key={tag}>
                                {tag}
                              </span>
                            ))}
                        </div>
                      </div>

                      <div className="companion-actions">
                        <button
                          type="button"
                          className="student-button-outline"
                          onClick={() =>
                            onOpenProfile(student.id)
                          }
                        >
                          View profile
                        </button>

                        <button
                          type="button"
                          className="student-button"
                          disabled={
                            Boolean(invitingId) ||
                            alreadyInvited ||
                            !isActive
                          }
                          onClick={() =>
                            handleInviteCompanion(student)
                          }
                        >
                          {alreadyInvited
                            ? "Invited"
                            : invitingId === student.id
                              ? "Sending..."
                              : "Invite companion"}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}