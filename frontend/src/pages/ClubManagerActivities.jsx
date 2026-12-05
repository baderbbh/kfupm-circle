import { useCallback, useEffect, useState } from "react";
import {
  cancelActivity,
  createActivity,
  getActivities,
  updateActivity,
} from "../services/activityService";
import "./ClubManagerActivities.css";

function toLocalDateTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);

  return local.toISOString().slice(0, 16);
}

function blankForm() {
  return {
    title: "",
    description: "",
    dateTime: "",
    location: "",
  };
}

function activityToForm(activity) {
  return {
    title: activity.title || "",
    description: activity.description || "",
    dateTime: toLocalDateTime(activity.dateTime),
    location: activity.location || "",
  };
}

export default function ClubManagerActivities({ club }) {
  const [activities, setActivities] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [form, setForm] = useState(blankForm);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const clubId = club?.id;

  const loadActivities = useCallback(async (preferredId = "") => {
    if (!clubId) {
      setActivities([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await getActivities();

      const ownActivities = (response?.data || []).filter(
        (activity) =>
          String(activity.clubId?.id || activity.clubId) ===
          String(clubId)
      );

      setActivities(ownActivities);

      const next =
        ownActivities.find(
          (activity) => activity.id === preferredId
        ) || ownActivities[0];

      setCreating(false);

      if (next) {
        setSelectedId(next.id);
        setForm(activityToForm(next));
      } else {
        setSelectedId("");
        setForm(blankForm());
      }
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not load club activities."
      );
    } finally {
      setLoading(false);
    }
  }, [clubId]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  useEffect(() => {
    if (!saved) {
      return undefined;
    }

    const timer = window.setTimeout(
      () => setSaved(false),
      3000
    );

    return () => window.clearTimeout(timer);
  }, [saved]);

  function selectActivity(activity) {
    setCreating(false);
    setSelectedId(activity.id);
    setForm(activityToForm(activity));
    setSaved(false);
    setError("");
  }

  function beginCreate() {
    setCreating(true);
    setSelectedId("");
    setForm(blankForm());
    setSaved(false);
    setError("");
  }

  async function handleSave(event) {
    event.preventDefault();

    setError("");
    setSaved(false);

    const title = form.title.trim();
    const description = form.description.trim();
    const location = form.location.trim();
    const date = new Date(form.dateTime);

    if (!title || !description || !location) {
      setError("Please complete all required fields.");
      return;
    }

    if (Number.isNaN(date.getTime())) {
      setError("Please select a valid date and time.");
      return;
    }

    if (!clubId) {
      setError("Could not identify your club.");
      return;
    }

    const payload = {
      title,
      description,
      location,
      dateTime: date.toISOString(),
    };

    setSaving(true);

    try {
      let activityId = selectedId;

      if (creating) {
        if (date.getTime() <= Date.now()) {
          setError("Please select a future date and time.");
          return;
        }

        const response = await createActivity(
          clubId,
          payload
        );

        activityId = response?.data?.id || "";
      } else {
        const original = activities.find(
          (activity) => activity.id === selectedId
        );

        if (!original) {
          setError("Activity not found.");
          return;
        }

        const changes = {};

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
          if (date.getTime() <= Date.now()) {
            setError("Please select a future date and time.");
            return;
          }

          changes.dateTime = date.toISOString();
        }

        if (Object.keys(changes).length === 0) {
          return;
        }

        await updateActivity(selectedId, changes);
      }

      await loadActivities(activityId);
      setSaved(true);
    } catch (requestError) {
      const fieldErrors = Object.values(
        requestError.errors || {}
      );

      setError(
        fieldErrors.join(" ") ||
          requestError.message ||
          "Could not save the activity."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel() {
    if (!selectedId) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to cancel this activity?"
    );

    if (!confirmed) {
      return;
    }

    setSaving(true);
    setError("");
    setSaved(false);

    try {
      await cancelActivity(selectedId);
      await loadActivities();
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not cancel the activity."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="activities">
      <header className="activities__header">
        <div>
          <h1 className="activities__title">
            Manage club activities
          </h1>

          <p>
            Create and maintain upcoming{" "}
            {club?.name || "club"} activities.
          </p>
        </div>

        <button
          type="button"
          className="activities__create-button"
          onClick={beginCreate}
          disabled={saving || loading}
        >
          <span aria-hidden="true">+</span>
          Create activity
        </button>
      </header>

      {error && (
        <p className="profile-error" role="alert">
          {error}
        </p>
      )}

      <div className="activities__layout">
        <section
          className="activities__panel"
          aria-labelledby="activities-list-title"
        >
          <h2
            className="activities__panel-title"
            id="activities-list-title"
          >
            Club activities
          </h2>

          {loading ? (
            <p>Loading activities...</p>
          ) : activities.length === 0 ? (
            <p>No active activities yet.</p>
          ) : (
            <div className="activities__list">
              {activities.map((activity) => {
                const date = new Date(activity.dateTime);

                return (
                  <article
                    className={
                      activity.id === selectedId
                        ? "activity-card activity-card--selected"
                        : "activity-card"
                    }
                    key={activity.id}
                    role="button"
                    tabIndex={saving ? -1 : 0}
                    aria-disabled={saving}
                    onClick={() => {
                      if (!saving) {
                        selectActivity(activity);
                      }
                    }}
                    onKeyDown={(event) => {
                      if (
                        !saving &&
                        (event.key === "Enter" ||
                          event.key === " ")
                      ) {
                        event.preventDefault();
                        selectActivity(activity);
                      }
                    }}
                  >
                    <time
                      className="activity-card__date"
                      dateTime={activity.dateTime}
                    >
                      <strong>
                        {String(date.getDate()).padStart(
                          2,
                          "0"
                        )}
                      </strong>

                      <span>
                        {date
                          .toLocaleDateString("en-US", {
                            month: "short",
                          })
                          .toUpperCase()}
                      </span>
                    </time>

                    <div className="activity-card__details">
                      <h3 className="activity-card__title">
                        {activity.title}
                      </h3>

                      <p className="activity-card__meta">
                        {date.toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                        })}{" "}
                        · {activity.location}
                      </p>
                    </div>

                    <span className="activity-card__status activity-card__status--published">
                      Active
                    </span>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section
          className="activities__panel activities__editor"
          aria-labelledby="activity-editor-title"
        >
          <header className="activities__editor-header">
            <h2
              className="activities__editor-title"
              id="activity-editor-title"
            >
              {creating
                ? "Create activity"
                : "Edit activity"}
            </h2>

            {!creating && selectedId && (
              <button
                type="button"
                className="activities__cancel-button"
                onClick={handleCancel}
                disabled={saving || loading}
              >
                Cancel activity
              </button>
            )}
          </header>

          {creating || selectedId ? (
            <form
              className="activities__form"
              onSubmit={handleSave}
            >
              <div className="activities__field">
                <label htmlFor="activity-title">
                  Title *
                </label>

                <input
                  id="activity-title"
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  disabled={saving || loading}
                  required
                />
              </div>

              <div className="activities__field">
                <label htmlFor="activity-description">
                  Description *
                </label>

                <textarea
                  id="activity-description"
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  disabled={saving || loading}
                  required
                />
              </div>

              <div className="activities__field-row">
                <div className="activities__field">
                  <label htmlFor="activity-date-time">
                    Date &amp; time *
                  </label>

                  <input
                    id="activity-date-time"
                    type="datetime-local"
                    value={form.dateTime}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        dateTime: event.target.value,
                      }))
                    }
                    disabled={saving || loading}
                    required
                  />
                </div>

                <div className="activities__field">
                  <label htmlFor="activity-location">
                    Location *
                  </label>

                  <input
                    id="activity-location"
                    value={form.location}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        location: event.target.value,
                      }))
                    }
                    disabled={saving || loading}
                    required
                  />
                </div>
              </div>

              <footer className="activities__form-footer">
                <p>Changes appear in student views.</p>

                <button
                  type="submit"
                  className="activities__save-button"
                  disabled={saving || loading}
                >
                  {saving
                    ? "Saving..."
                    : creating
                      ? "Create activity"
                      : "Save changes"}
                </button>
              </footer>
            </form>
          ) : (
            <p>Select an activity or create a new one.</p>
          )}
        </section>
      </div>

      {saved && (
        <div
          className="activities__toast"
          role="status"
          aria-live="polite"
        >
          <span
            className="activities__toast-icon"
            aria-hidden="true"
          >
            ✓
          </span>

          <div className="activities__toast-message">
            <strong>Activity saved</strong>

            <span>
              The change is now visible in student activity views.
            </span>
          </div>
        </div>
      )}
    </section>
  );
}