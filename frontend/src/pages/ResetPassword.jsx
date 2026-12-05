
import { useState } from "react";
import { resetPassword } from "../services/authService";
import "./Login.css";

export default function ResetPassword({
  email,
  token,
  onBackToLogin,
  onRequestNewLink,
  onComplete,
}) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const hasResetDetails = Boolean(email && token);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!hasResetDetails) {
      setError("This reset link is not valid.");
      return;
    }

    if (
      password.length < 8 ||
      !/[a-zA-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(
        "Use at least 8 characters, including a letter and a number."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await resetPassword(email, token, password);
      onComplete();
    } catch (requestError) {
      const fieldErrors = Object.values(
        requestError.errors || {}
      );

      setError(
        fieldErrors.join(" ") ||
          requestError.message ||
          "Could not reset your password."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-intro">
        <div className="login-brand">
          <span className="brand-icon">K</span>
          <span>KFUPM Circle</span>
        </div>

        <div className="intro-content">
          <p className="intro-label">
            YOUR UNIVERSITY COMMUNITY
          </p>

          <h1>
            A fresh start.
            <br />
            Stay connected.
          </h1>

          <p className="intro-description">
            Set a new password to regain access to your account.
          </p>
        </div>

        <div className="intro-footer">
          <p>Built for the KFUPM student community</p>
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-form-content">
          <p className="welcome-label">
            ACCOUNT RECOVERY
          </p>

          <h2>Reset your password</h2>

          <p className="login-description">
            Choose a new password for your account.
          </p>

          {!hasResetDetails ? (
            <p className="login-error" role="alert">
              This reset link is incomplete or invalid.
            </p>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-field">
                <label htmlFor="reset-email">
                  University email
                </label>

                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  readOnly
                />
              </div>

              <div className="form-field">
                <label htmlFor="new-password">
                  New password
                </label>

                <input
                  id="new-password"
                  type="password"
                  placeholder="Enter a new password"
                  autoComplete="new-password"
                  value={password}
                  minLength={8}
                  maxLength={100}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="confirm-password">
                  Confirm password
                </label>

                <input
                  id="confirm-password"
                  type="password"
                  placeholder="Repeat your new password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  disabled={submitting}
                  required
                />
              </div>

              <p className="login-description">
                Use at least 8 characters, including a letter and a number.
              </p>

              {error && (
                <p className="login-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="sign-in-button"
                disabled={submitting}
              >
                {submitting
                  ? "Updating password..."
                  : "Reset password"}
              </button>
            </form>
          )}

          <div className="signup-prompt">
            <button
              type="button"
              className="text-button"
              onClick={onRequestNewLink}
              disabled={submitting}
            >
              Request a new reset link
            </button>
          </div>

          <div className="signup-prompt">
            <button
              type="button"
              className="text-button"
              onClick={onBackToLogin}
              disabled={submitting}
            >
              Back to sign in
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
