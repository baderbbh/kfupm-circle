
import { useState } from "react";
import { forgotPassword } from "../services/authService";
import "./Login.css";

export default function ForgotPassword({
  onBackToLogin,
  onResetPassword,
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [devToken, setDevToken] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    setError("");
    setNotice("");
    setDevToken("");
    setSubmitting(true);

    try {
      const response = await forgotPassword(normalizedEmail);

      setSubmittedEmail(normalizedEmail);

      setNotice(
        response?.message ||
          "If an account exists, a reset link has been requested."
      );

      if (import.meta.env.DEV && response?.data?.devToken) {
        setDevToken(response.data.devToken);
      }
    } catch (requestError) {
      const fieldErrors = Object.values(
        requestError.errors || {}
      );

      setError(
        fieldErrors.join(" ") ||
          requestError.message ||
          "Could not request a password reset."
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
            Get back to
            <br />
            your community.
          </h1>

          <p className="intro-description">
            Recover access to your KFUPM Circle account.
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

          <h2>Forgot your password?</h2>

          <p className="login-description">
            Enter your university email to request a password reset.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="recovery-email">
                University email
              </label>

              <input
                id="recovery-email"
                type="email"
                placeholder="name@kfupm.edu.sa"
                autoComplete="email"
                pattern=".+@kfupm[.]edu[.]sa"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                disabled={submitting}
                required
              />
            </div>

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            {notice && (
              <p className="login-description" role="status">
                {notice}
              </p>
            )}

            <button
              type="submit"
              className="sign-in-button"
              disabled={submitting}
            >
              {submitting
                ? "Requesting..."
                : "Request password reset"}
            </button>
          </form>

          {import.meta.env.DEV && devToken && (
            <div className="signup-prompt">
              <span>Development testing only:</span>

              <button
                type="button"
                className="text-button"
                onClick={() =>
                  onResetPassword({
                    email: submittedEmail,
                    token: devToken,
                  })
                }
              >
                Open reset page
              </button>
            </div>
          )}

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
