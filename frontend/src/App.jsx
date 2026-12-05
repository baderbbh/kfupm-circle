import { useEffect, useState } from "react";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import VerifyEmail from "./pages/VerifyEmail";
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

export default function App() {
  const [page, setPage] = useState("loading");
  const [registration, setRegistration] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    async function restoreSession() {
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
    try {
      const response = await login(email, password);

      const currentUser = response?.data?.user;
      const hasProfile = response?.data?.hasProfile;

      if (!currentUser) {
        return {
          ok: false,
          message: "Could not load your account.",
        };
      }

      setUser(currentUser);
      setRegistration(null);

      if (currentUser.role === "student") {
        if (!hasProfile) {
          setProfile(null);
          setPage("profile-setup");

          return {
            ok: true,
          };
        }

        const currentResponse = await getCurrentUser();
        const currentProfile = currentResponse?.data?.profile;

        setProfile(
          buildStudentProfile(currentUser, currentProfile)
        );

        setPage("home");

        return {
          ok: true,
        };
      }

      if (currentUser.role === "manager") {
        setProfile(null);
        setPage("manager");

        return {
          ok: true,
        };
      }

      if (currentUser.role === "admin") {
        setProfile(null);
        setPage("admin");

        return {
          ok: true,
        };
      }

      clearToken();

      return {
        ok: false,
        message: "This account has an unsupported role.",
      };
    } catch (error) {
      if (error.code === "EMAIL_NOT_VERIFIED") {
        setRegistration({
          email,
          fullName: "",
          devCode: null,
        });

        setPage("verify");

        return {
          ok: true,
        };
      }

      return {
        ok: false,
        message:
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
        onBackToLogin={() => setPage("login")}
        onCreateAccount={handleCreateAccount}
      />
    );
  }

  return (
    <Login
      onLogin={handleLogin}
      onCreateAccount={() => setPage("signup")}
    />
  );
}