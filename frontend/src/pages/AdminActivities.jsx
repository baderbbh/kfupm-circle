import { useEffect, useState } from "react";
import {
  getAdminActivities,
  updateAdminActivity,
  deleteAdminActivity,
} from "../services/adminService";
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

function toLocalDateTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 16);
}

function normalizeActivity(activity) {
  return {
    id: activity?.id || activity?._id || "",
    title: activity?.title || "Untitled activity",
    description: activity?.description || "",
    location: activity?.location || "",
    dateTime: activity?.dateTime || null,
    status: activity?.status || "active",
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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    dateTime: "",
  });

  async function loadActivities() {
    setLoading(true);
    setError("");

    try {
      const response = await getAdminActivities();

      const items = Array.isArray(response?.data)
        ? response.data
        : [];

      setActivities(items.map(normalizeActivity));
    } catch (requestError) {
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

  function beginEdit(activity) {
    setEditingId(activity.id);
    setError("");
    setNotice("");

    setForm({
      title: activity.title,
      description: activity.description,
      location: activity.location,
      dateTime: toLocalDateTime(activity.dateTime),
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setError("");
  }

  async function handleSave(event) {
    event.preventDefault();

    setError("");
    setNotice("");

    const original = activities.find(
      (activity) => activity.id === editingId
    );

    if (!original) {
      setError("Activity not found.");
      return;
    }

    const changes = {};

    const title = form.title.trim();
    const description = form.description.trim();
    const location = form.location.trim();

    if (!title || !description || !location) {
      setError("Please complete all required fields.");
      return;
    }

    if (title !== original.title) {
      changes.title = title;
    }

    if (description !== original.description) {
      changes.description = description;
    }

    if (location !== original.location) {
      changes.location = location;
    }

    if (
      form.dateTime !==
      toLocalDateTime(original.dateTime)
    ) {
      const date = new Date(form.dateTime);

      if (
        Number.isNaN(date.getTime()) ||
        date.getTime() <= Date.now()
      ) {
        setError("Please select a valid future date.");
        return;
      }

      changes.dateTime = date.toISOString();
    }

    if (Object.keys(changes).length === 0) {
      setEditingId(null);
      setNotice("No changes were needed.");
      return;
    }

    setSaving(true);

    try {
      await updateAdminActivity(editingId, changes);

      setEditingId(null);
      setNotice("Activity updated successfully.");

      await loadActivities();
    } catch (requestError) {
      const fieldErrors = Object.values(
        requestError.errors || {}
      );

      setError(
        fieldErrors.join(" ") ||
          requestError.message ||
          "Could not update the activity."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(activity) {
    const confirmed = window.confirm(
      `Remove "${activity.title}" from the platform?`
    );

    if (!confirmed) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      await deleteAdminActivity(activity.id);

      if (editingId === activity.id) {
        setEditingId(null);
      }

      setNotice("Activity removed successfully.");

      await loadActivities();
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not remove the activity."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="activities-page">
      <header className="activities-header">
        <div>
          <h1>Platform activities</h1>
          <p>
            Review, edit, and remove activities across
            the platform.
          </p>
        </div>

        <button
          type="button"
          className="student-button-outline"
          onClick={loadActivities}
          disabled={loading || saving}
        >
          <Icon name="refresh" />
          Refresh
        </button>
      </header>

      {error && (
        <div className="admin-empty" role="alert">
          <p>{error}</p>
        </div>
      )}

      {notice && (
        <div className="student-notice" role="status">
          <strong>{notice}</strong>
        </div>
      )}

      {loading && (
        <p className="admin-empty">
          Loading activities...
        </p>
      )}

      {!loading &&
        !error &&
        activities.length === 0 && (
          <section className="admin-empty" role="status">
            <strong>No activities available</strong>
            <p>
              Activities created by club managers will
              appear here.
            </p>
          </section>
        )}

      {!loading && activities.length > 0 && (
        <div className="activities-table-scroll">
          <table className="activities-table">
            <thead>
              <tr>
                <th scope="col">Activity</th>
                <th scope="col">Organizer</th>
                <th scope="col">Date &amp; time</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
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
                        activity.status === "active"
                          ? "activity-status-published"
                          : "activity-status-cancelled"
                      }`}
                    >
                      {activity.status === "active"
                        ? "Active"
                        : activity.status === "removed"
                          ? "Removed"
                          : "Cancelled"}
                    </span>
                  </td>

                  <td>
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <button
                        type="button"
                        className="student-button-outline"
                        disabled={
                          saving ||
                          activity.status !== "active"
                        }
                        onClick={() => beginEdit(activity)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="student-button-outline"
                        disabled={
                          saving ||
                          activity.status === "removed"
                        }
                        onClick={() =>
                          handleRemove(activity)
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingId && (
        <section className="student-panel student-panel-body">
          <h2>Edit activity</h2>

          <form
            className="activities__form"
            onSubmit={handleSave}
          >
            <div className="form-field">
              <label htmlFor="admin-activity-title">
                Title
              </label>

              <input
                id="admin-activity-title"
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                disabled={saving}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="admin-activity-description">
                Description
              </label>

              <textarea
                id="admin-activity-description"
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                disabled={saving}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="admin-activity-location">
                Location
              </label>

              <input
                id="admin-activity-location"
                value={form.location}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    location: event.target.value,
                  }))
                }
                disabled={saving}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="admin-activity-date">
                Date &amp; time
              </label>

              <input
                id="admin-activity-date"
                type="datetime-local"
                value={form.dateTime}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    dateTime: event.target.value,
                  }))
                }
                disabled={saving}
                required
              />
            </div>

            <div
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="submit"
                className="student-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>

              <button
                type="button"
                className="student-button-outline"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <aside className="activities-note">
        <Icon name="calendar" />

        <div>
          <strong>Activity moderation</strong>
          <p>
            Administrators can edit active activities
            and remove activities from student views.
            Cancelled activities cannot be edited.
          </p>
        </div>
      </aside>
    </main>
  );
}