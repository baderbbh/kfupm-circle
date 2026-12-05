import { useState } from "react";
import { createReport } from "../services/reportService";

const reportReasons = [
  "Misleading or inappropriate content",
  "Harassment or abusive behavior",
  "Spam or unwanted content",
  "Incorrect or outdated information",
  "Other",
];

export default function ReportDialog({
  target,
  onCancel,
  onSubmitted,
}) {
  const [reason, setReason] = useState(reportReasons[0]);
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!target?.targetType || !target?.targetId) {
      setError(
        "This item cannot be reported because its target information is missing."
      );
      return;
    }

    if (!details.trim()) {
      setError(
        "Add details so an administrator can review the report."
      );
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await createReport({
        targetType: target.targetType,
        targetId: target.targetId,
        reason,
        details: details.trim(),
      });

      onSubmitted?.();
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not submit this report."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="student-dialog-backdrop"
      onClick={onCancel}
    >
      <div
        className="student-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="student-dialog-top">
          <div>
            <span>Private report</span>
            <h2 id="report-title">
              Report content
            </h2>
            <p>
              {target?.subject || "This item"}{" "}
              will not see your identity.
            </p>
          </div>

          <button
            type="button"
            className="student-dialog-close"
            aria-label="Close report"
            onClick={onCancel}
          >
            ×
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="profile-field">
            <label htmlFor="report-reason">
              Reason
            </label>

            <select
              id="report-reason"
              value={reason}
              disabled={submitting}
              onChange={(event) =>
                setReason(event.target.value)
              }
            >
              {reportReasons.map((item) => (
                <option
                  key={item}
                  value={item}
                >
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="profile-field">
            <label htmlFor="report-details">
              Details
            </label>

            <textarea
              id="report-details"
              value={details}
              maxLength={1000}
              rows={4}
              placeholder="Describe what should be reviewed"
              disabled={submitting}
              onChange={(event) => {
                setDetails(
                  event.target.value
                );
                setError("");
              }}
            />
          </div>

          {error && (
            <p
              className="student-form-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <div className="student-dialog-actions">
            <button
              type="button"
              className="student-button-outline"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="student-button"
              disabled={submitting}
            >
              {submitting
                ? "Submitting..."
                : "Submit report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
