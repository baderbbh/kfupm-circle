import { useEffect, useState } from "react";
import { getActivities } from "../services/activityService";
import "./AdminActivities.css";

function Icon({ name }) {
  const paths = {
    calendar:
      "M5 3v4M19 3v4M3 10h18M3 5h18v16H3Z",
    refresh:
      "M20 6v6h-6M4 18v-6h6M18.5 9a7 7 0 0 0-12-2M5.5 15a7 7 0 0 0 12 2",
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function formatDate(value) {
  if (!value) {
    return "Date not available";
  }

  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function normalizeActivity(activity) {
  return {
    id: activity?.id || "",
    title: activity?.title || "Untitled activity",
    description: activity?.description || "",
    location: activity?.location || "Location not provided",
    dateTime: activity?.dateTime || null,
    status: activity?.status || (activity?.cancelled ? "cancelled" : "published"),
    clubName:
      activity?.club?.name ||
      activity?.clubName ||
      activity?.clubId?.name ||
      "Club",
  };
}

export default function AdminActivities() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadActivities() {
    setLoading(true);
    setError("");

    try {
      const response = await getActivities();
      setActivities((response?.data || []).map(normalizeActivity));
    } catch (requestError) {
      setActivities([]);
      setError(
        requestError.message ||
          "Could not load platform activities."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadActivities();
  }, []);

  return (
    <main className="activities-page">
      <header className="activities-header">
        <div>
          <h1>Platform activities</h1>
          <p>
            Review activities currently available through the platform.
          </p>
        </div>

        <button
          type="button"
          className="student-button-outline"
          onClick={loadActivities}
          disabled={loading}
        >
          <Icon name="refresh" />
          Refresh
        </button>
      </header>

      {error && (
        <div className="admin-empty" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="student-button-outline"
            onClick={loadActivities}
          >
            Try again
          </button>
        </div>
      )}

      {!error && loading && (
        <p className="admin-empty">Loading activities...</p>
      )}

      {!error && !loading && activities.length === 0 && (
        <section className="admin-empty" role="status">
          <strong>No activities available</strong>
          <p>
            Activities created by club managers will appear here.
          </p>
        </section>
      )}

      {!error && !loading && activities.length > 0 && (
        <div className="activities-table-scroll">
          <table className="activities-table">
            <thead>
              <tr>
                <th scope="col">Activity</th>
                <th scope="col">Organizer</th>
                <th scope="col">Date &amp; time</th>
                <th scope="col">Status</th>
              </tr>
            </thead>

            <tbody>
              {activities.map((activity) => (
                <tr key={activity.id}>
                  <td>
                    <strong className="activity-name">
                      {activity.title}
                    </strong>
                    <span className="activity-location">
                      {activity.location}
                    </span>
                  </td>

                  <td>{activity.clubName}</td>

                  <td>{formatDate(activity.dateTime)}</td>

                  <td>
                    <span
                      className={`activity-status ${
                        activity.status === "cancelled"
                          ? "activity-status-cancelled"
                          : "activity-status-published"
                      }`}
                    >
                      {activity.status === "cancelled"
                        ? "Cancelled"
                        : "Published"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <aside className="activities-note">
        <Icon name="calendar" />
        <div>
          <strong>Activity moderation</strong>
          <p>
            The current backend does not provide administrator edit or
            removal endpoints for activities. Club managers manage their
            own activities through the club workspace.
          </p>
        </div>
      </aside>
    </main>
  );
}
