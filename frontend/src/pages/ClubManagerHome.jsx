import { useEffect, useState } from "react";
import ClubAnnouncements from "./ClubAnnouncements";
import ClubManagerActivities from "./ClubManagerActivities";
import ClubMembers from "./ClubMembers";
import ClubInvitations from "./ClubInvitations";
import { getCurrentUser } from "../services/authService";
import { getClubs, updateClub } from "../services/clubService";
import "./ProfileSetup.css";
import "./Home.css";
import "./ClubManagerHome.css";

const navigation = [
  { label: "Club Overview", icon: "club", key: "overview" },
  { label: "Announcements", icon: "message", key: "announcements" },
  { label: "Activities", icon: "calendar", key: "activities" },
  { label: "Members", icon: "people", key: "members" },
  { label: "Invitations", icon: "inbox", key: "invitations" },
];

const shortcuts = [
  { label: "Announcements", description: "Publish club updates", icon: "message" },
  { label: "Activities", description: "Create, edit, or cancel", icon: "calendar" },
  { label: "Members", description: "Review membership requests", icon: "people" },
  { label: "Invitations", description: "Invite verified students", icon: "inbox" },
];

function Icon({ name }) {
  const paths = {
    club: "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
    message: "M4 4h16v12H9l-5 4Z",
    calendar: "M5 3v4M19 3v4M3 10h18M3 5h18v16H3Z",
    people:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    inbox: "M4 4h16v16H4ZM4 13h5l1 3h4l1-3h5",
    bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
    arrow: "m9 5 7 7-7 7",
    logout: "M9 4H4v16h5M14 8l4 4-4 4M8 12h10",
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

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export default function ClubManagerHome({ onSignOut }) {
  const [activeView, setActiveView] = useState("overview");
  const [user, setUser] = useState(null);
  const [club, setClub] = useState(null);
  const [clubName, setClubName] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [interests, setInterests] = useState([]);
  const [newInterest, setNewInterest] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function loadWorkspace() {
      setLoading(true);
      setError("");

      try {
        const [userResponse, clubsResponse] = await Promise.all([
          getCurrentUser(),
          getClubs(),
        ]);

        const currentUser = userResponse?.data?.user;
        const assignedClub = (clubsResponse?.data || []).find(
          (item) => String(item.managerId) === String(currentUser?.id)
        );

        setUser(currentUser || null);

        if (!assignedClub) {
          setError("No approved club is assigned to this manager account.");
          return;
        }

        setClub(assignedClub);
        setClubName(assignedClub.name || "");
        setDescription(assignedClub.description || "");
        setContactEmail(assignedClub.contactEmail || "");
        setInterests(assignedClub.interests || []);
      } catch (requestError) {
        setError(requestError.message || "Could not load the manager workspace.");
      } finally {
        setLoading(false);
      }
    }

    loadWorkspace();
  }, []);

  useEffect(() => {
    if (!saved) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => setSaved(false), 2500);
    return () => window.clearTimeout(timeoutId);
  }, [saved]);

  function addInterest() {
    const value = newInterest.trim();

    if (!value) {
      return;
    }

    const alreadyAdded = interests.some(
      (interest) => interest.toLowerCase() === value.toLowerCase()
    );

    if (!alreadyAdded) {
      setInterests((current) => [...current, value]);
    }

    setNewInterest("");
  }

  function removeInterest(value) {
    setInterests((current) => current.filter((interest) => interest !== value));
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!club?.id) {
      return;
    }

    setError("");
    setSaved(false);

    if (!clubName.trim() || !description.trim() || !contactEmail.trim()) {
      setError("Enter the club name, description, and contact email.");
      return;
    }

    if (interests.length === 0) {
      setError("Add at least one interest.");
      return;
    }

    setSaving(true);

    try {
      const response = await updateClub(club.id, {
        name: clubName.trim(),
        description: description.trim(),
        contactEmail: contactEmail.trim(),
        interests,
      });

      setClub(response?.data || club);
      setSaved(true);
    } catch (requestError) {
      setError(requestError.message || "Could not save club information.");
    } finally {
      setSaving(false);
    }
  }

  const heading =
    activeView === "members"
      ? "Membership Requests and Members"
      : activeView === "invitations"
        ? "Invite Students"
        : activeView === "announcements"
          ? "Announcements"
          : activeView === "activities"
            ? "Activities"
            : "Manage Club Information";

  if (loading) {
    return (
      <main className="login-page">
        <section className="login-form-panel">
          <div className="login-form-content">
            <h2>Loading club workspace...</h2>
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className="home-wrapper">
      <main className="profile-page home-page manager-page">
        <aside className="profile-sidebar">
          <div className="profile-brand">
            <span className="profile-logo">K</span>
            <div>
              <strong>KFUPM Circle</strong>
              <p>Campus connections</p>
            </div>
          </div>

          <div className="manager-workspace">
            <span>CLUB WORKSPACE</span>
            <strong>{club?.name || "No assigned club"}</strong>
          </div>

          <nav className="profile-navigation manager-navigation" aria-label="Club navigation">
            {navigation.map((item) => (
              <button
                key={item.key}
                type="button"
                className={activeView === item.key ? "home-nav-active" : ""}
                aria-current={activeView === item.key ? "page" : undefined}
                onClick={() => setActiveView(item.key)}
                disabled={!club}
              >
                <Icon name={item.icon} />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="profile-user">
            <span className="profile-avatar">{initials(user?.name) || "CM"}</span>
            <div>
              <strong>{user?.name || "Club manager"}</strong>
              <p>Club manager</p>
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
              <span>{club?.name || "Club workspace"}</span>
              {" / "}
              <strong>{heading}</strong>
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
              <span className="verified-badge">● Verified account</span>
            </div>
          </header>

          <div className="home-content">
            {error && (
              <p className="profile-error" role="alert">
                {error}
              </p>
            )}

            {!club ? (
              <div className="student-empty">
                <h2>No assigned club</h2>
                <p>An admin must assign this manager account to an approved club.</p>
              </div>
            ) : activeView === "members" ? (
              <ClubMembers club={club} />
            ) : activeView === "invitations" ? (
              <ClubInvitations />
            ) : activeView === "activities" ? (
              <ClubManagerActivities club={club} />
            ) : activeView === "announcements" ? (
              <ClubAnnouncements club={club} />
            ) : (
              <>
                <div className="home-welcome">
                  <div>
                    <p className="home-date">ASSIGNED CLUB ONLY</p>
                    <h1>{club.name}</h1>
                    <p className="home-description">
                      Manage approved information for your assigned club.
                    </p>
                  </div>
                </div>

                <div className="manager-shortcuts">
                  {shortcuts.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      className="home-shortcut"
                      onClick={() => setActiveView(item.label.toLowerCase())}
                    >
                      <span className="manager-shortcut-icon">
                        <Icon name={item.icon} />
                      </span>
                      <span>
                        <strong>{item.label}</strong>
                        <small>{item.description}</small>
                      </span>
                      <Icon name="arrow" />
                    </button>
                  ))}
                </div>

                <form className="profile-form" onSubmit={handleSave}>
                  <section className="profile-section">
                    <div className="profile-section-description">
                      <h2>Club information</h2>
                      <p>Update the information shown to students.</p>
                    </div>

                    <div className="profile-fields">
                      <div className="profile-field-pair">
                        <div className="profile-field">
                          <label htmlFor="club-name">Club name *</label>
                          <input
                            id="club-name"
                            value={clubName}
                            onChange={(event) => setClubName(event.target.value)}
                            disabled={saving}
                            required
                          />
                        </div>

                        <div className="profile-field">
                          <label htmlFor="club-contact">Contact email *</label>
                          <input
                            id="club-contact"
                            type="email"
                            value={contactEmail}
                            onChange={(event) => setContactEmail(event.target.value)}
                            disabled={saving}
                            required
                          />
                        </div>
                      </div>

                      <div className="profile-field">
                        <label htmlFor="club-description">Description *</label>
                        <textarea
                          id="club-description"
                          value={description}
                          onChange={(event) => setDescription(event.target.value)}
                          disabled={saving}
                          required
                        />
                      </div>

                      <div className="profile-field">
                        <label htmlFor="club-interest">Interests *</label>

                        <div className="profile-tag-editor">
                          {interests.map((interest) => (
                            <span className="profile-tag" key={interest}>
                              {interest}
                              <button
                                type="button"
                                aria-label={`Remove ${interest}`}
                                onClick={() => removeInterest(interest)}
                              >
                                ×
                              </button>
                            </span>
                          ))}

                          <input
                            id="club-interest"
                            value={newInterest}
                            placeholder="Add an interest..."
                            onChange={(event) => setNewInterest(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                addInterest();
                              }
                            }}
                          />

                          {newInterest.trim() && (
                            <button type="button" className="profile-add" onClick={addInterest}>
                              Add
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </section>

                  <div className="profile-form-footer">
                    <p>You can modify only your assigned club.</p>
                    <button type="submit" disabled={saving}>
                      {saving ? "Saving..." : "Save changes"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>

        {saved && (
          <div className="manager-save-toast" role="status">
            Club information saved.
          </div>
        )}
      </main>
    </div>
  );
}
