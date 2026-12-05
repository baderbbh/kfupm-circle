
import { useEffect, useState } from "react";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ProfileSetup from "./pages/ProfileSetup";
import Home from "./pages/Home";
import ClubManagerHome from "./pages/ClubManagerHome";
import AdminHome from "./pages/AdminHome";

import { clearToken, getToken } from "./services/api";
import {
  getCurrentUser,
  login,
  logout,
} from "./services/authService";

function buildStudentProfile(user, profile) {
  if (!profile) {
    return null;
  }

  return {
    fullName: user?.name || "",
    major: profile.major || "",
    biography: profile.bio || "",
    courses: profile.courses || [],
    interests: profile.interests || [],
    hobbies: (profile.hobbies || []).join(", "),
    activities: (profile.preferredActivities || []).join(", "),
    clubs: [],
  };
}

function getResetDetails() {
  const params = new URLSearchParams(window.location.search);
  const email = params.get("email");
  const token = params.get("token");

  if (email && token) {
    return { email, token };
  }

  return null;
}

export default function App() {
  const [page, setPage] = useState("loading");
  const [registration, setRegistration] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [resetDetails, setResetDetails] = useState(getResetDetails);
  const [loginNotice, setLoginNotice] = useState("");

  useEffect(() => {
    async function restoreSession() {
      if (getResetDetails()) {
        clearToken();
        window.history.replaceState(null, "", window.location.pathname);
        setPage("reset-password");
        return;
      }

      if (!getToken()) {
        setPage("login");
        return;
      }

      try {
        const response = await getCurrentUser();

        const currentUser = response?.data?.user;
        const currentProfile = response?.data?.profile;

        if (!currentUser) {
          throw new Error("Could not load your account.");
        }

        setUser(currentUser);

        if (currentUser.role === "student") {
          if (currentProfile) {
            setProfile(
              buildStudentProfile(currentUser, currentProfile)
            );
            setPage("home");
          } else {
            setProfile(null);
            setPage("profile-setup");
          }

          return;
        }

        if (currentUser.role === "manager") {
          setProfile(null);
          setPage("manager");
          return;
        }

        if (currentUser.role === "admin") {
          setProfile(null);
          setPage("admin");
          return;
        }

        throw new Error("This account has an unsupported role.");
      } catch {
        clearToken();
        setUser(null);
        setProfile(null);
        setPage("login");
      }
    }

    restoreSession();
  }, []);

  async function handleLogin(email, password) {
    setLoginNotice("");

    try {
      const response = await login(email, password);

      const currentUser = response?.data?.user;
      const hasProfile = response?.data?.hasProfile;

      if (!currentUser) {
        throw new Error("Could not load your account.");
      }

      setUser(currentUser);
      setRegistration(null);

      if (currentUser.role === "student") {
        if (!hasProfile) {
          setProfile(null);
          setPage("profile-setup");

          return { ok: true };
        }

        const currentResponse = await getCurrentUser();
        const currentProfile = currentResponse?.data?.profile;

        setProfile(
          buildStudentProfile(currentUser, currentProfile)
        );

        setPage("home");

        return { ok: true };
      }

      if (currentUser.role === "manager") {
        setProfile(null);
        setPage("manager");

        return { ok: true };
      }

      if (currentUser.role === "admin") {
        setProfile(null);
        setPage("admin");

        return { ok: true };
      }

      throw new Error("This account has an unsupported role.");
    } catch (error) {
      clearToken();
      setUser(null);
      setProfile(null);

      const needsVerification =
        error.status === 403 &&
        error.message === "Verify your email before signing in";

      if (
        needsVerification ||
        error.code === "EMAIL_NOT_VERIFIED"
      ) {
        setRegistration({
          email,
          fullName: "",
          devCode: null,
        });

        setPage("verify");

        return { ok: true };
      }

      const fieldErrors = Object.values(error.errors || {});

      return {
        ok: false,
        message:
          fieldErrors.join(" ") ||
          error.message ||
          "Could not sign in. Please try again.",
      };
    }
  }

  function handleCreateAccount(details) {
    setRegistration(details);
    setPage("verify");
  }

  function handleVerified(details) {
    const verifiedUser = details?.user;

    if (!verifiedUser) {
      setPage("login");
      return;
    }

    setUser(verifiedUser);
    setRegistration(null);

    if (verifiedUser.role === "student") {
      setProfile(null);
      setPage("profile-setup");
      return;
    }

    if (verifiedUser.role === "manager") {
      setPage("manager");
      return;
    }

    if (verifiedUser.role === "admin") {
      setPage("admin");
      return;
    }

    clearToken();
    setPage("login");
  }

  function handleProfileComplete(savedProfile) {
    setProfile(
      buildStudentProfile(user, savedProfile)
    );

    setPage("home");
  }

  function handlePasswordReset(details) {
    setResetDetails(details);
    setPage("reset-password");
  }

  function handlePasswordResetComplete() {
    clearToken();
    setResetDetails(null);
    setUser(null);
    setProfile(null);
    setRegistration(null);
    setLoginNotice(
      "Password updated successfully. Sign in with your new password."
    );
    setPage("login");
  }

  function backToLogin() {
    setResetDetails(null);
    setPage("login");
  }

  async function handleSignOut() {
    try {
      await logout();
    } catch {
      clearToken();
    } finally {
      setUser(null);
      setProfile(null);
      setRegistration(null);
      setPage("login");
    }
  }

  if (page === "loading") {
    return (
      <main className="login-page">
        <section className="login-form-panel">
          <div className="login-form-content">
            <p className="welcome-label">
              KFUPM CIRCLE
            </p>
            <h2>Loading your account...</h2>
          </div>
        </section>
      </main>
    );
  }

  if (page === "verify") {
    return (
      <VerifyEmail
        email={registration?.email || ""}
        initialDevCode={registration?.devCode || null}
        onVerified={handleVerified}
      />
    );
  }

  if (page === "forgot-password") {
    return (
      <ForgotPassword
        onBackToLogin={backToLogin}
        onResetPassword={handlePasswordReset}
      />
    );
  }

  if (page === "reset-password") {
    return (
      <ResetPassword
        email={resetDetails?.email || ""}
        token={resetDetails?.token || ""}
        onBackToLogin={backToLogin}
        onRequestNewLink={() => {
          setResetDetails(null);
          setPage("forgot-password");
        }}
        onComplete={handlePasswordResetComplete}
      />
    );
  }

  if (page === "profile-setup") {
    return (
      <ProfileSetup
        fullName={
          user?.name ||
          registration?.fullName ||
          ""
        }
        onComplete={handleProfileComplete}
      />
    );
  }

  if (page === "home") {
    return (
      <Home
        profile={profile}
        onAccountAccess={handleSignOut}
        onProfileChange={(details) =>
          setProfile((currentProfile) => ({
            ...currentProfile,
            ...details,
          }))
        }
      />
    );
  }

  if (page === "manager") {
    return (
      <ClubManagerHome
        onSignOut={handleSignOut}
      />
    );
  }

  if (page === "admin") {
    return (
      <AdminHome
        onSignOut={handleSignOut}
      />
    );
  }

  if (page === "signup") {
    return (
      <Signup
        onBackToLogin={backToLogin}
        onCreateAccount={handleCreateAccount}
      />
    );
  }

  return (
    <Login
      onLogin={handleLogin}
      notice={loginNotice}
      onCreateAccount={() => {
        setLoginNotice("");
        setPage("signup");
      }}
      onForgotPassword={() => {
        setLoginNotice("");
        setPage("forgot-password");
      }}
    />
  );
}
