import { useEffect, useState } from "react";
import {
  dismissReport,
  getReports,
  resolveReport,
} from "../services/reportService";
import "./AdminReports.css";

const reportTabs = [
  {
    key: "pending",
    label: "Open",
  },
  {
    key: "resolved",
    label: "Resolved",
  },
  {
    key: "dismissed",
    label: "Dismissed",
  },
];

function formatDate(value) {
  if (!value) {
    return "Unknown date";
  }

  return new Date(value).toLocaleString(
    "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }
  );
}

function targetLabel(report) {
  const labels = {
    user: "Student profile",
    club: "Club",
    activity: "Activity",
  };

  const label =
    labels[report.targetType] ||
    "Reported content";

  const shortId = report.targetId
    ? report.targetId.slice(-6)
    : "";

  return shortId
    ? `${label} · ${shortId}`
    : label;
}

function statusLabel(status) {
  if (status === "pending") {
    return "Open";
  }

  if (status === "resolved") {
    return "Resolved";
  }

  return "Dismissed";
}

export default function AdminReports({
  onCountChange,
}) {
  const [reports, setReports] =
    useState([]);

  const [activeTab, setActiveTab] =
    useState("pending");

  const [
    selectedReportId,
    setSelectedReportId,
  ] = useState(null);

  const [
    decisionNote,
    setDecisionNote,
  ] = useState("");

  const [notification, setNotification] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [working, setWorking] =
    useState(false);

  async function loadReports() {
    setLoading(true);
    setError("");

    try {
      const response =
        await getReports();

      const items =
        response?.data || [];

      setReports(items);

      const currentExists =
        items.some(
          (report) =>
            report.id ===
            selectedReportId
        );

      if (!currentExists) {
        const first =
          items.find(
            (report) =>
              report.status ===
              activeTab
          ) || null;

        setSelectedReportId(
          first?.id || null
        );
      }

      onCountChange?.(
        items.filter(
          (report) =>
            report.status === "pending"
        ).length
      );
    } catch (requestError) {
      setReports([]);
      setSelectedReportId(null);
      setError(
        requestError.message ||
          "Could not load reports."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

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

  const visibleReports =
    reports.filter(
      (report) =>
        report.status === activeTab
    );

  const selectedReport =
    reports.find(
      (report) =>
        report.id ===
        selectedReportId
    ) || null;

  function selectTab(tab) {
    setActiveTab(tab);
    setDecisionNote("");

    const first =
      reports.find(
        (report) =>
          report.status === tab
      );

    setSelectedReportId(
      first?.id || null
    );
  }

  async function decideReport(decision) {
    if (
      !selectedReport ||
      selectedReport.status !==
        "pending" ||
      !decisionNote.trim()
    ) {
      return;
    }

    setWorking(true);
    setError("");

    try {
      const response =
        decision === "resolve"
          ? await resolveReport(
              selectedReport.id,
              decisionNote.trim()
            )
          : await dismissReport(
              selectedReport.id,
              decisionNote.trim()
            );

      const updated =
        response?.data;

      if (updated) {
        setReports((current) =>
          current.map((report) =>
            report.id === updated.id
              ? updated
              : report
          )
        );

        onCountChange?.(
          reports.filter(
            (report) =>
              report.status ===
                "pending" &&
              report.id !==
                updated.id
          ).length
        );
      }

      setDecisionNote("");

      setNotification({
        title:
          decision === "resolve"
            ? "Report resolved"
            : "Report dismissed",
        message:
          "The decision was saved to the backend.",
      });

      const next =
        reports.find(
          (report) =>
            report.status ===
              "pending" &&
            report.id !==
              selectedReport.id
        );

      setSelectedReportId(
        next?.id || null
      );
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not update this report."
      );
    } finally {
      setWorking(false);
    }
  }

  return (
    <main className="reports-page">
      <header className="reports-heading">
        <h1>
          Reports &amp; moderation
        </h1>

        <p>
          Privately review submitted
          reports. A report never removes
          content automatically.
        </p>
      </header>

      <div
        className="reports-tabs"
        role="tablist"
        aria-label="Report status"
      >
        {reportTabs.map((tab) => {
          const count =
            reports.filter(
              (report) =>
                report.status ===
                tab.key
            ).length;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={
                activeTab === tab.key
              }
              className={
                activeTab === tab.key
                  ? "reports-tab reports-tab-active"
                  : "reports-tab"
              }
              onClick={() =>
                selectTab(tab.key)
              }
            >
              {tab.label}

              {tab.key ===
                "pending" && (
                <span className="reports-tab-count">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          className="reports-empty"
          role="alert"
        >
          <p>{error}</p>
          <button
            type="button"
            className="student-button-outline"
            onClick={loadReports}
          >
            Try again
          </button>
        </div>
      )}

      {!error && loading && (
        <p className="reports-empty">
          Loading reports...
        </p>
      )}

      {!error && !loading && (
        <div className="reports-layout">
          <section
            className="reports-list"
            aria-label={`${statusLabel(
              activeTab
            )} reports`}
          >
            {visibleReports.map(
              (report) => (
                <button
                  key={report.id}
                  type="button"
                  className={`report-list-item ${
                    report.id ===
                    selectedReportId
                      ? "report-list-item-selected"
                      : ""
                  }`}
                  onClick={() => {
                    setSelectedReportId(
                      report.id
                    );
                    setDecisionNote("");
                  }}
                >
                  <span
                    className={`report-status report-status-${statusLabel(
                      report.status
                    ).toLowerCase()}`}
                  >
                    {statusLabel(
                      report.status
                    )}
                  </span>

                  <strong>
                    {report.reporter?.name ||
                      "Deleted user"}{" "}
                    ·{" "}
                    {targetLabel(report)}
                  </strong>

                  <span>
                    {report.reason}
                  </span>

                  <small>
                    {formatDate(
                      report.createdAt
                    )}{" "}
                    · Admin only
                  </small>
                </button>
              )
            )}

            {visibleReports.length ===
              0 && (
              <p className="reports-empty">
                No{" "}
                {statusLabel(
                  activeTab
                ).toLowerCase()}{" "}
                reports.
              </p>
            )}
          </section>

          <section
            className="report-review"
            aria-label="Report review"
          >
            {selectedReport ? (
              <>
                <div className="report-review-heading">
                  <div>
                    <span className="report-review-label">
                      Report review
                    </span>

                    <h2>
                      {selectedReport
                        .reporter?.name ||
                        "Deleted user"}
                    </h2>
                  </div>

                  <span
                    className={`report-status report-status-${statusLabel(
                      selectedReport.status
                    ).toLowerCase()}`}
                  >
                    {statusLabel(
                      selectedReport.status
                    )}
                  </span>
                </div>

                <dl className="report-details">
                  <div>
                    <dt>Target</dt>
                    <dd>
                      {targetLabel(
                        selectedReport
                      )}
                    </dd>
                  </div>

                  <div>
                    <dt>Reason</dt>
                    <dd>
                      {
                        selectedReport.reason
                      }
                    </dd>
                  </div>

                  <div>
                    <dt>Submitted</dt>
                    <dd>
                      {formatDate(
                        selectedReport.createdAt
                      )}
                    </dd>
                  </div>
                </dl>

                <div className="reported-content">
                  <span>
                    Reported details
                  </span>

                  <p>
                    “
                    {selectedReport.details ||
                      "No additional details were provided."}
                    ”
                  </p>
                </div>

                {selectedReport.status ===
                "pending" ? (
                  <>
                    <label htmlFor="report-decision-note">
                      Decision note *
                    </label>

                    <textarea
                      id="report-decision-note"
                      value={decisionNote}
                      maxLength={500}
                      disabled={working}
                      onChange={(event) =>
                        setDecisionNote(
                          event.target.value
                        )
                      }
                      placeholder="Required before resolving or dismissing"
                    />

                    <p className="report-privacy-note">
                      The reporter's
                      identity is visible
                      only to administrators.
                      Resolving a report does
                      not automatically
                      delete the target.
                    </p>

                    <div className="report-actions">
                      <button
                        type="button"
                        className="report-dismiss-button"
                        disabled={
                          working ||
                          !decisionNote.trim()
                        }
                        onClick={() =>
                          decideReport(
                            "dismiss"
                          )
                        }
                      >
                        {working
                          ? "Saving..."
                          : "Dismiss report"}
                      </button>

                      <button
                        type="button"
                        className="report-resolve-button"
                        disabled={
                          working ||
                          !decisionNote.trim()
                        }
                        onClick={() =>
                          decideReport(
                            "resolve"
                          )
                        }
                      >
                        {working
                          ? "Saving..."
                          : "Resolve report"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="report-privacy-note">
                    <p>
                      This report has been{" "}
                      {statusLabel(
                        selectedReport.status
                      ).toLowerCase()}.
                    </p>

                    {selectedReport.decisionNote && (
                      <p>
                        <strong>
                          Decision note:
                        </strong>{" "}
                        {
                          selectedReport.decisionNote
                        }
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="report-review-empty">
                <strong>
                  Select a report to review
                </strong>

                <p>
                  Choose a report from the
                  list to view its details.
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {notification && (
        <div
          className="reports-toast"
          role="status"
          aria-live="polite"
        >
          <span
            className="reports-toast-check"
            aria-hidden="true"
          >
            ✓
          </span>

          <div className="reports-toast-message">
            <strong>
              {notification.title}
            </strong>

            <p>
              {notification.message}
            </p>
          </div>

          <button
            type="button"
            className="reports-toast-close"
            aria-label="Dismiss notification"
            onClick={() =>
              setNotification(null)
            }
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}
