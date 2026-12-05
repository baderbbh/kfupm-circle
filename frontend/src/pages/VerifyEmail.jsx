import { useState } from "react";
import {
  resendCode,
  verifyEmail,
} from "../services/authService";
import "./VerifyEmail.css";

export default function VerifyEmail({
  email,
  initialDevCode = null,
  onVerified,
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [devCode, setDevCode] =
    useState(initialDevCode);

  const [verifying, setVerifying] =
    useState(false);

  const [resending, setResending] =
    useState(false);

  async function handleVerify(event) {
    event.preventDefault();

    setError("");
    setNotice("");

    if (!/^[0-9]{6}$/.test(code)) {
      setError(
        "Enter the six-digit verification code."
      );
      return;
    }

    setVerifying(true);

    try {
      const response = await verifyEmail(
        email,
        code
      );

      onVerified(response?.data);
    } catch (requestError) {
      if (
        requestError.code === "CODE_EXPIRED"
      ) {
        setError(
          "This code has expired. Request another code."
        );
      } else if (
        requestError.code === "INVALID_CODE"
      ) {
        setError(
          "Incorrect verification code. Please try again."
        );
      } else {
        setError(
          requestError.message ||
            "Could not verify your email."
        );
      }
    } finally {
      setVerifying(false);
    }
  }

  async function handleResend() {
    setError("");
    setNotice("");
    setResending(true);

    try {
      const response =
        await resendCode(email);

      const nextDevCode =
        response?.data?.verification?.devCode;

      if (nextDevCode) {
        setDevCode(nextDevCode);
      }

      setNotice(
        response?.message ||
          "A new verification code has been generated."
      );
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not request another code."
      );
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="verification-page">
      <div className="verification-brand">
        <span className="verification-logo">
          K
        </span>

        <span>KFUPM Circle</span>
      </div>

      <section className="verification-card">
        <div
          className="verification-icon"
          aria-hidden="true"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M5 5h14v11H9l-4 4V5Z" />
          </svg>
        </div>

        <p className="verification-label">
          VERIFY YOUR UNIVERSITY EMAIL
        </p>

        <h1>Verify your account</h1>

        <p className="verification-description">
          Enter the six-digit verification code for{" "}
          <strong>{email}</strong> to continue.
        </p>

        <form
          onSubmit={handleVerify}
          noValidate
        >
          <label htmlFor="verificationCode">
            Verification code
          </label>

          <input
            id="verificationCode"
            name="verificationCode"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            maxLength={6}
            value={code}
            disabled={verifying}
            onChange={(event) => {
              setCode(
                event.target.value.replace(
                  /\D/g,
                  ""
                )
              );

              setError("");
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error
                ? "verification-error"
                : undefined
            }
            required
          />

          {error && (
            <p
              id="verification-error"
              className="verification-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="verify-button"
            disabled={verifying}
          >
            {verifying
              ? "Verifying..."
              : "Verify email"}
          </button>
        </form>

        <p className="resend-prompt">
          Need another code?{" "}

          <button
            type="button"
            onClick={handleResend}
            disabled={
              resending || verifying
            }
          >
            {resending
              ? "Sending..."
              : "Resend code"}
          </button>
        </p>

        {notice && (
          <p
            className="verification-notice"
            role="status"
          >
            {notice}
          </p>
        )}

        {devCode && (
          <p className="demo-code">
            Development verification code:{" "}
            <strong>{devCode}</strong>
            <br />
            Email delivery is not enabled yet.
          </p>
        )}
      </section>
    </main>
  );
}