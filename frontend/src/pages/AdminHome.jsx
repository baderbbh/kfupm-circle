import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  deleteUser,
  getUsers,
  updateUserStatus,
} from "../services/adminService";
import {
  getCurrentUser,
} from "../services/authService";
import "./ProfileSetup.css";
import "./Home.css";
import "./AdminHome.css";
import AdminApprovals from "./AdminApprovals";
import AdminCategories from "./AdminCategories";
import AdminActivities from "./AdminActivities";
import AdminReports from "./AdminReports";

const navigation = [
  {
    label: "Student Accounts",
    icon: "people",
    section: "accounts",
  },
  {
    label: "Club Approvals",
    icon: "club",
    section: "approvals",
  },
  {
    label: "Categories",
    icon: "dots",
    section: "categories",
  },
  {
    label: "Activities",
    icon: "calendar",
    section: "activities",
  },
  {
    label: "Reports",
    icon: "flag",
    section: "reports",
  },
];

function Icon({ name }) {
  const paths = {
    people:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    club: "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
    dots: "M5 12h.01M12 12h.01M19 12h.01",
    calendar:
      "M5 3v4M19 3v4M3 10h18M3 5h18v16H3Z",
    flag: "M5 21V3h14l-3 5 3 5H5",
    bell:
      "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
    search:
      "M21 21l-5-5M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14",
    edit: "m16 3 5 5-12 12-6 1 1-6ZM14 5l5 5",
    delete:
      "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
    logout:
      "M9 4H4v16h5M14 8l4 4-4 4M8 12h10",
  };

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) =>
      part.charAt(0).toUpperCase()
    )
    .join("");
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  return new Date(value).toLocaleDateString(
    "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}

export default function AdminHome({
  onSignOut,
}) {
  const [accounts, setAccounts] =
    useState([]);

  const [currentUser, setCurrentUser] =
    useState(null);

  const [search, setSearch] =
    useState("");

  const [status, setStatus] =
    useState("all");

  const [
    activeSection,
    setActiveSection,
  ] = useState("accounts");

  const [
    openReportCount,
    setOpenReportCount,
  ] = useState(0);

  const [
    studentToDelete,
    setStudentToDelete,
  ] = useState(null);

  const [notification, setNotification] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [workingId, setWorkingId] =
    useState(null);

  const deleteTriggerRef =
    useRef(null);

  const loadAccounts =
    useCallback(async () => {
      setLoading(true);
      setError("");

      try {
        const [usersResponse, meResponse] =
          await Promise.all([
            getUsers(
              status === "all"
                ? {}
                : { status }
            ),
            getCurrentUser(),
          ]);

        setAccounts(
          usersResponse?.data || []
        );

        setCurrentUser(
          meResponse?.data?.user ||
            meResponse?.data ||
            null
        );
      } catch (requestError) {
        setAccounts([]);
        setError(
          requestError.message ||
            "Could not load administrator data."
        );
      } finally {
        setLoading(false);
      }
    }, [status]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    if (!notification) {
      return undefined;
    }

    const timeoutId =
      window.setTimeout(
        () =>
          setNotification(null),
        2500
      );

    return () =>
      window.clearTimeout(timeoutId);
  }, [notification]);

  const closeDeleteDialog =
    useCallback(() => {
      setStudentToDelete(null);
      deleteTriggerRef.current?.focus();
    }, []);

  useEffect(() => {
    if (!studentToDelete) {
      return undefined;
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        closeDeleteDialog();
      }
    }

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () =>
      document.removeEventListener(
        "keydown",
        handleEscape
      );
  }, [
    studentToDelete,
    closeDeleteDialog,
  ]);

  const searchText =
    search.trim().toLowerCase();

  const filteredAccounts =
    accounts.filter((account) => {
      if (!searchText) {
        return true;
      }

      return (
        account.name
          ?.toLowerCase()
          .includes(searchText) ||
        account.email
          ?.toLowerCase()
          .includes(searchText)
      );
    });

  async function toggleStatus(account) {
    if (
      !account ||
      account.id === currentUser?.id
    ) {
      return;
    }

    setWorkingId(account.id);
    setError("");

    try {
      const nextStatus =
        account.accountStatus ===
        "suspended"
          ? "active"
          : "suspended";

      const response =
        await updateUserStatus(
          account.id,
          nextStatus
        );

      const updated =
        response?.data;

      if (updated) {
        setAccounts((current) =>
          current.map((item) =>
            item.id === updated.id
              ? updated
              : item
          )
        );
      }

      setNotification({
        title:
          nextStatus === "suspended"
            ? "Account suspended"
            : "Account reactivated",
        message:
          `${account.name}'s account status was updated.`,
      });
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not update this account."
      );
    } finally {
      setWorkingId(null);
    }
  }

  async function confirmDeletion() {
    if (!studentToDelete) {
      return;
    }

    setWorkingId(
      studentToDelete.id
    );
    setError("");

    try {
      await deleteUser(
        studentToDelete.id
      );

      setAccounts((current) =>
        current.filter(
          (account) =>
            account.id !==
            studentToDelete.id
        )
      );

      setNotification({
        title: "Account removed",
        message:
          `${studentToDelete.name}'s account was deleted.`,
      });

      setStudentToDelete(null);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not delete this account."
      );
    } finally {
      setWorkingId(null);
    }
  }

  const sectionTitle =
    activeSection === "accounts"
      ? "Student Accounts"
      : activeSection === "approvals"
        ? "Club Proposals and Corrections"
        : activeSection ===
            "categories"
          ? "Category Management"
          : activeSection ===
              "activities"
            ? "Platform Activities"
            : "Reports and Moderation";

  return (
    <div className="home-wrapper">
      <main className="profile-page home-page admin-page">
        <aside className="profile-sidebar">
          <div className="profile-brand">
            <span className="profile-logo">
              K
            </span>

            <div>
              <strong>
                KFUPM Circle
              </strong>
              <p>
                Campus connections
              </p>
            </div>
          </div>

          <div className="admin-workspace">
            <span>
              ADMINISTRATION
            </span>
            <strong>
              Platform workspace
            </strong>
          </div>

          <nav
            className="profile-navigation admin-navigation"
            aria-label="Administrator navigation"
          >
            {navigation.map((item) => {
              const isActive =
                activeSection ===
                item.section;

              return (
                <button
                  key={item.section}
                  type="button"
                  className={
                    isActive
                      ? "home-nav-active"
                      : ""
                  }
                  aria-current={
                    isActive
                      ? "page"
                      : undefined
                  }
                  onClick={() => {
                    setActiveSection(
                      item.section
                    );
                    setStudentToDelete(
                      null
                    );
                    setNotification(
                      null
                    );
                  }}
                >
                  <Icon
                    name={item.icon}
                  />

                  {item.label}

                  {item.section ===
                    "reports" &&
                    openReportCount >
                      0 && (
                      <span className="admin-report-count">
                        {
                          openReportCount
                        }
                      </span>
                    )}
                </button>
              );
            })}
          </nav>

          <div className="profile-user">
            <span className="profile-avatar">
              {getInitials(
                currentUser?.name ||
                  "Admin"
              )}
            </span>

            <div>
              <strong>
                {currentUser?.name ||
                  "Administrator"}
              </strong>
              <p>Administrator</p>
            </div>

            <button
              type="button"
              className="home-logout"
              aria-label="Sign out"
              onClick={onSignOut}
            >
              <Icon name="logout" />
            </button>
          </div>
        </aside>

        <div className="profile-main">
          <header className="profile-header">
            <div>
              <span>
                Administration
              </span>
              {" / "}
              <strong>
                {sectionTitle}
              </strong>
            </div>

            <div className="home-account-status">
              <button
                type="button"
                className="home-icon-button"
                aria-label="Notifications"
                disabled
              >
                <Icon name="bell" />
              </button>

              <span className="verified-badge">
                ● Verified account
              </span>
            </div>
          </header>

          {activeSection ===
          "accounts" ? (
            <div className="home-content">
              <div className="home-welcome">
                <div>
                  <h1>
                    Student accounts
                  </h1>

                  <p className="home-description">
                    Review real platform
                    accounts and manage
                    account status.
                  </p>
                </div>
              </div>

              <div className="admin-filters">
                <div className="admin-search">
                  <Icon name="search" />

                  <input
                    type="search"
                    aria-label="Search by name or email"
                    placeholder="Search by name or email"
                    value={search}
                    onChange={(event) =>
                      setSearch(
                        event.target.value
                      )
                    }
                  />
                </div>

                <select
                  aria-label="Filter by account status"
                  value={status}
                  onChange={(event) =>
                    setStatus(
                      event.target.value
                    )
                  }
                >
                  <option value="all">
                    All statuses
                  </option>
                  <option value="active">
                    Active
                  </option>
                  <option value="suspended">
                    Suspended
                  </option>
                </select>
              </div>

              {error && (
                <div
                  className="admin-empty"
                  role="alert"
                >
                  <p>{error}</p>

                  <button
                    type="button"
                    className="student-button-outline"
                    onClick={
                      loadAccounts
                    }
                  >
                    Try again
                  </button>
                </div>
              )}

              {!error &&
                loading && (
                  <p className="admin-empty">
                    Loading accounts...
                  </p>
                )}

              {!error &&
                !loading && (
                  <div
                    className="admin-table-wrapper"
                    role="region"
                    aria-label="Platform accounts table"
                    tabIndex={0}
                  >
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th scope="col">
                            Account
                          </th>
                          <th scope="col">
                            Role
                          </th>
                          <th scope="col">
                            Verification
                          </th>
                          <th scope="col">
                            Status
                          </th>
                          <th scope="col">
                            Updated
                          </th>
                          <th scope="col">
                            <span className="admin-sr-only">
                              Actions
                            </span>
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredAccounts.map(
                          (account) => {
                            const isSelf =
                              account.id ===
                              currentUser?.id;

                            return (
                              <tr
                                key={
                                  account.id
                                }
                              >
                                <td>
                                  <div className="admin-student">
                                    <span className="profile-avatar">
                                      {getInitials(
                                        account.name
                                      )}
                                    </span>

                                    <div>
                                      <strong>
                                        {
                                          account.name
                                        }
                                      </strong>

                                      <span className="admin-student-email">
                                        {
                                          account.email
                                        }
                                      </span>
                                    </div>
                                  </div>
                                </td>

                                <td>
                                  {
                                    account.role
                                  }
                                </td>

                                <td>
                                  <span
                                    className={
                                      account.isVerified
                                        ? "admin-badge"
                                        : "admin-badge admin-unverified"
                                    }
                                  >
                                    {account.isVerified
                                      ? "Verified"
                                      : "Unverified"}
                                  </span>
                                </td>

                                <td>
                                  <span
                                    className={
                                      account.accountStatus ===
                                      "suspended"
                                        ? "admin-badge admin-unverified"
                                        : "admin-badge"
                                    }
                                  >
                                    {isSelf
                                      ? `${account.accountStatus} · You`
                                      : account.accountStatus}
                                  </span>
                                </td>

                                <td>
                                  {formatDate(
                                    account.updatedAt ||
                                      account.createdAt
                                  )}
                                </td>

                                <td>
                                  {isSelf ? (
                                    <span className="admin-self-note">
                                      Own account protected
                                    </span>
                                  ) : (
                                    <div className="admin-row-actions">
                                      <button
                                        type="button"
                                        className="home-icon-button"
                                        disabled={
                                          workingId ===
                                          account.id
                                        }
                                        aria-label={
                                          account.accountStatus ===
                                          "suspended"
                                            ? `Reactivate ${account.name}`
                                            : `Suspend ${account.name}`
                                        }
                                        title={
                                          account.accountStatus ===
                                          "suspended"
                                            ? "Reactivate account"
                                            : "Suspend account"
                                        }
                                        onClick={() =>
                                          toggleStatus(
                                            account
                                          )
                                        }
                                      >
                                        <Icon name="edit" />
                                      </button>

                                      <button
                                        type="button"
                                        className="home-icon-button"
                                        disabled={
                                          workingId ===
                                          account.id
                                        }
                                        aria-label={`Delete ${account.name}`}
                                        onClick={(
                                          event
                                        ) => {
                                          deleteTriggerRef.current =
                                            event.currentTarget;
                                          setNotification(
                                            null
                                          );
                                          setStudentToDelete(
                                            account
                                          );
                                        }}
                                      >
                                        <Icon name="delete" />
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          }
                        )}

                        {filteredAccounts.length ===
                          0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="admin-empty"
                            >
                              No accounts
                              match your
                              filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
            </div>
          ) : activeSection ===
            "approvals" ? (
            <AdminApprovals />
          ) : activeSection ===
            "categories" ? (
            <AdminCategories />
          ) : activeSection ===
            "activities" ? (
            <AdminActivities />
          ) : (
            <AdminReports
              onCountChange={
                setOpenReportCount
              }
            />
          )}
        </div>
      </main>

      {studentToDelete && (
        <div
          className="admin-dialog-backdrop"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              closeDeleteDialog();
            }
          }}
        >
          <section
            className="admin-delete-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-delete-title"
            aria-describedby="admin-delete-description"
          >
            <span className="admin-delete-icon">
              <Icon name="delete" />
            </span>

            <h2 id="admin-delete-title">
              Delete{" "}
              {studentToDelete.name}
              &rsquo;s account?
            </h2>

            <p id="admin-delete-description">
              This permanently removes
              the account from the
              backend.
            </p>

            <div className="admin-delete-actions">
              <button
                type="button"
                className="admin-delete-cancel"
                onClick={
                  closeDeleteDialog
                }
                disabled={
                  workingId ===
                  studentToDelete.id
                }
              >
                Cancel
              </button>

              <button
                type="button"
                className="admin-delete-confirm"
                onClick={
                  confirmDeletion
                }
                disabled={
                  workingId ===
                  studentToDelete.id
                }
              >
                {workingId ===
                studentToDelete.id
                  ? "Deleting..."
                  : "Confirm deletion"}
              </button>
            </div>
          </section>
        </div>
      )}

      {notification && (
        <div
          className="admin-delete-toast"
          role="status"
          aria-live="polite"
        >
          <span
            className="admin-delete-toast-check"
            aria-hidden="true"
          >
            ✓
          </span>

          <div className="admin-delete-toast-message">
            <strong>
              {notification.title}
            </strong>

            <p>
              {notification.message}
            </p>
          </div>

          <button
            type="button"
            className="admin-delete-toast-close"
            aria-label="Dismiss notification"
            onClick={() =>
              setNotification(null)
            }
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
