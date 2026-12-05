import { useEffect, useState } from "react";
import Icon from "../components/StudentIcon";
import { getCurrentUser } from "../services/authService";
import { getActivities, getInterestedStudents } from "../services/activityService";
import "./StudentActivities.css";

function sameId(left, right) {
  return String(left || "") === String(right || "");
}

export default function StudentActivities({ onOpenActivity, onArrange }) {
  const [tab, setTab] = useState("upcoming");
  const [activities, setActivities] = useState([]);
  const [interestedIds, setInterestedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadActivities() {
      setLoading(true);
      setError("");

      try {
        const [activityResponse, meResponse] = await Promise.all([
          getActivities(),
          getCurrentUser(),
        ]);

        const items = Array.isArray(activityResponse?.data) ? activityResponse.data : [];
        const currentUserId = meResponse?.data?.user?.id;

        setActivities(items);

        const interestedChecks = await Promise.all(
          items.map(async (activity) => {
            try {
              const response = await getInterestedStudents(activity.id);
              const students = Array.isArray(response?.data) ? response.data : [];
              return students.some((student) => sameId(student.id, currentUserId))
                ? activity.id
                : null;
            } catch {
              return null;
            }
          })
        );

        setInterestedIds(interestedChecks.filter(Boolean));
      } catch (requestError) {
        setError(requestError.message || "Could not load activities.");
      } finally {
        setLoading(false);
      }
    }

    loadActivities();
  }, []);

  const visible =
    tab === "interested"
      ? activities.filter((activity) => interestedIds.includes(activity.id))
      : activities;

  const tabs = [
    { key: "upcoming", label: "Upcoming" },
    { key: "interested", label: "Interested" },
  ];

  return (
    <section>
      <header className="student-heading">
        <div>
          <h1>Campus activities</h1>
          <p>Find workshops, meetups, and sessions across KFUPM.</p>
        </div>
        {onArrange && (
          <button type="button" className="student-button-outline" onClick={onArrange}>
            <Icon name="plus" />
            Arrange a study session
          </button>
        )}
      </header>

      <div className="student-tabs" role="tablist" aria-label="Activity lists">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
          >
            {item.label}
            {item.key === "interested" && <span>{interestedIds.length}</span>}
          </button>
        ))}
      </div>

      {error && (
        <div className="student-empty student-empty-dashed" role="alert">
          <h3>Could not load activities</h3>
          <p>{error}</p>
        </div>
      )}

      {!error && loading && <p>Loading activities...</p>}

      {!error && !loading && visible.length === 0 ? (
        <div className="student-empty student-empty-dashed">
          <span className="student-empty-icon">
            <Icon name="calendar" />
          </span>
          <h3>{tab === "interested" ? "No interested activities yet" : "No upcoming activities"}</h3>
          <p>
            {tab === "interested"
              ? "Open an activity and select Mark interest to keep it here."
              : "New activities will appear here when club managers publish them."}
          </p>
        </div>
      ) : null}

      {!error && !loading && visible.length > 0 && (
        <ul className="student-panel activities-list">
          {visible.map((activity) => {
            const date = new Date(activity.dateTime);
            const isInterested = interestedIds.includes(activity.id);

            return (
              <li key={activity.id} className="activities-row">
                <span className="activities-date">
                  <strong>{date.toLocaleDateString("en-GB", { day: "2-digit" })}</strong>
                  <small>
                    {date.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
                  </small>
                </span>

                <div className="activities-text">
                  <h2>
                    {activity.title}
                    {isInterested && (
                      <span className="student-badge student-badge-green">Interested</span>
                    )}
                  </h2>
                  <p>{activity.description}</p>
                  <p className="activities-meta">
                    <Icon name="calendar" size={14} />
                    <span>
                      {date.toLocaleDateString("en-US", { weekday: "long" })} ·{" "}
                      {date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                    </span>
                    <span>{activity.location}</span>
                  </p>
                </div>

                <button
                  type="button"
                  className="student-button-outline"
                  onClick={() => onOpenActivity(activity.id)}
                >
                  View activity
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
