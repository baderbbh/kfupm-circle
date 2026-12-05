import { useEffect, useState } from "react";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "../services/categoryService";
import "./AdminCategories.css";

const categoryGroups = [
  { type: "major", label: "Majors" },
  { type: "course", label: "Courses" },
  { type: "interest", label: "Interests" },
];

function Icon({ name }) {
  const paths = {
    add: "M12 5v14M5 12h14",
    edit: "m16 3 5 5-12 12-6 1 1-6ZM14 5l5 5",
    delete:
      "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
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

export default function AdminCategories() {
  const [categories, setCategories] = useState({
    major: [],
    course: [],
    interest: [],
  });
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [value, setValue] = useState("");

  async function loadCategories() {
    setLoading(true);
    setError("");

    try {
      const responses = await Promise.all(
        categoryGroups.map((group) => getCategories(group.type))
      );

      const next = {
        major: [],
        course: [],
        interest: [],
      };

      responses.forEach((response, index) => {
        const type = categoryGroups[index].type;
        next[type] = response?.data || [];
      });

      setCategories(next);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not load categories."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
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

  function openAdd(type) {
    setValue("");
    setError("");
    setDialog({
      mode: "add",
      type,
      item: null,
    });
  }

  function openEdit(type, item) {
    setValue(item.name);
    setError("");
    setDialog({
      mode: "edit",
      type,
      item,
    });
  }

  function openDelete(type, item) {
    setValue("");
    setError("");
    setDialog({
      mode: "delete",
      type,
      item,
    });
  }

  function closeDialog() {
    if (working) {
      return;
    }

    setDialog(null);
    setValue("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!dialog) {
      return;
    }

    if (
      dialog.mode !== "delete" &&
      !value.trim()
    ) {
      setError("Enter a category value.");
      return;
    }

    setWorking(true);
    setError("");

    try {
      if (dialog.mode === "add") {
        await createCategory({
          type: dialog.type,
          name: value.trim(),
        });

        setNotification({
          title: "Category added",
          message: `${value.trim()} was added successfully.`,
        });
      } else if (dialog.mode === "edit") {
        await updateCategory(
          dialog.item.id,
          value.trim()
        );

        setNotification({
          title: "Category updated",
          message: `${value.trim()} was saved successfully.`,
        });
      } else {
        await deleteCategory(dialog.item.id);

        setNotification({
          title: "Category removed",
          message: `${dialog.item.name} was removed successfully.`,
        });
      }

      setDialog(null);
      setValue("");
      await loadCategories();
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not save this category change."
      );
    } finally {
      setWorking(false);
    }
  }

  return (
    <main className="categories-page">
      <header className="categories-heading">
        <div>
          <h1>Category management</h1>
          <p>
            Maintain the real values students use in profiles and discovery.
          </p>
        </div>
      </header>

      {error && !dialog && (
        <div className="removal-warning" role="alert">
          <strong>Could not load categories</strong>
          <span>{error}</span>
          <button
            type="button"
            aria-label="Retry loading categories"
            onClick={loadCategories}
          >
            Retry
          </button>
        </div>
      )}

      {!error && loading && (
        <p className="admin-empty">Loading categories...</p>
      )}

      {!error && !loading && (
        <div className="category-cards">
          {categoryGroups.map((group) => {
            const values = categories[group.type] || [];

            return (
              <section
                className="category-card"
                key={group.type}
                aria-labelledby={`category-${group.type}`}
              >
                <header className="category-card-heading">
                  <h2 id={`category-${group.type}`}>
                    {group.label}
                  </h2>

                  <span>
                    {values.length}{" "}
                    {values.length === 1 ? "value" : "values"}
                  </span>
                </header>

                <button
                  type="button"
                  className="add-category-button"
                  onClick={() => openAdd(group.type)}
                >
                  <Icon name="add" />
                  Add value
                </button>

                {values.length === 0 ? (
                  <p className="admin-empty">
                    No values in this category yet.
                  </p>
                ) : (
                  <ul className="category-value-list">
                    {values.map((item) => (
                      <li
                        className="category-value"
                        key={item.id}
                      >
                        <span>{item.name}</span>

                        <div className="category-value-actions">
                          <button
                            type="button"
                            aria-label={`Edit ${item.name}`}
                            title={`Edit ${item.name}`}
                            onClick={() =>
                              openEdit(group.type, item)
                            }
                          >
                            <Icon name="edit" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            title={`Delete ${item.name}`}
                            onClick={() =>
                              openDelete(group.type, item)
                            }
                          >
                            <Icon name="delete" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {dialog && (
        <div
          className="admin-dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDialog();
            }
          }}
        >
          <section
            className="admin-delete-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-dialog-title"
          >
            <h2 id="category-dialog-title">
              {dialog.mode === "add"
                ? "Add category value"
                : dialog.mode === "edit"
                  ? "Edit category value"
                  : `Delete ${dialog.item.name}?`}
            </h2>

            <form onSubmit={handleSubmit}>
              {dialog.mode !== "delete" && (
                <div className="profile-field">
                  <label htmlFor="category-value">
                    Value
                  </label>

                  <input
                    id="category-value"
                    autoFocus
                    value={value}
                    maxLength={100}
                    disabled={working}
                    onChange={(event) => {
                      setValue(event.target.value);
                      setError("");
                    }}
                  />
                </div>
              )}

              {dialog.mode === "delete" && (
                <p>
                  This asks the backend to remove the category value.
                  If the server blocks the deletion because the value is
                  still referenced, the reason will appear below.
                </p>
              )}

              {error && (
                <p
                  className="student-form-error"
                  role="alert"
                >
                  {error}
                </p>
              )}

              <div className="admin-delete-actions">
                <button
                  type="button"
                  className="admin-delete-cancel"
                  onClick={closeDialog}
                  disabled={working}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={
                    dialog.mode === "delete"
                      ? "admin-delete-confirm"
                      : "student-button"
                  }
                  disabled={working}
                >
                  {working
                    ? "Saving..."
                    : dialog.mode === "add"
                      ? "Add value"
                      : dialog.mode === "edit"
                        ? "Save changes"
                        : "Delete value"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {notification && (
        <div
          className="category-notification"
          role="status"
          aria-live="polite"
        >
          <span
            className="category-notification-check"
            aria-hidden="true"
          >
            ✓
          </span>

          <div className="category-notification-message">
            <strong>{notification.title}</strong>
            <p>{notification.message}</p>
          </div>

          <button
            type="button"
            className="category-notification-close"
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
