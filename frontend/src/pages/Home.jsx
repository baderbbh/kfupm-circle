import {
  useEffect,
  useState,
} from "react";
import Icon from "../components/StudentIcon";
import {
  getConnectionRequests,
} from "../services/connectionService";
import {
  getInvitations,
} from "../services/invitationService";
import ReportDialog from "./ReportDialog";
import StudentActivities from "./StudentActivities";
import StudentActivityDetails from "./StudentActivityDetails";
import StudentClubDetails from "./StudentClubDetails";
import StudentClubs from "./StudentClubs";
import StudentCommunityProposal from "./StudentCommunityProposal";
import StudentConnections from "./StudentConnections";
import StudentDashboard from "./StudentDashboard";
import StudentDiscover from "./StudentDiscover";
import StudentInvitations from "./StudentInvitations";
import StudentMessages from "./StudentMessages";
import StudentMyProfile from "./StudentMyProfile";
import StudentProfileView from "./StudentProfileView";
import "./ProfileSetup.css";
import "./Home.css";
import "./StudentShared.css";

const navigation = [
  {
    label: "Home",
    icon: "home",
    view: "home",
    children: [],
  },
  {
    label: "Discover",
    icon: "search",
    view: "discover",
    children: ["profile"],
  },
  {
    label: "Connections",
    icon: "people",
    view: "connections",
    children: [],
  },
  {
    label: "Messages",
    icon: "message",
    view: "messages",
    children: [],
  },
  {
    label: "Clubs & Communities",
    icon: "club",
    view: "clubs",
    children: [
      "club",
      "proposal",
    ],
  },
  {
    label: "Activities",
    icon: "calendar",
    view: "activities",
    children: ["activity"],
  },
  {
    label: "Invitations",
    icon: "inbox",
    view: "invitations",
    children: [],
  },
  {
    label: "My Profile",
    icon: "person",
    view: "my-profile",
    children: [],
  },
];

const titles = {
  home: "Home",
  discover: "Discover Students",
  profile: "Student Profile",
  connections:
    "Connections and Requests",
  messages: "Messages",
  clubs: "Clubs and Communities",
  club: "Club Details",
  proposal: "Community Proposal",
  activities: "Campus Activities",
  activity:
    "Activity Details and Companion Discovery",
  invitations: "Invitations",
  "my-profile":
    "My Profile / Edit Profile",
};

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

export default function Home({
  profile,
  onAccountAccess,
  onProfileChange,
}) {
  const [view, setView] = useState({
    name: "home",
    id: null,
  });

  const [toast, setToast] =
    useState(null);

  const [
    reportTarget,
    setReportTarget,
  ] = useState(null);

  const [counts, setCounts] =
    useState({
      connections: 0,
      invitations: 0,
    });

  useEffect(() => {
    if (!toast) {
      return undefined;
    }

    const timeoutId =
      window.setTimeout(
        () => setToast(null),
        3500
      );

    return () =>
      window.clearTimeout(timeoutId);
  }, [toast]);

  useEffect(() => {
    async function loadCounts() {
      try {
        const [
          requestsResponse,
          invitationsResponse,
        ] = await Promise.all([
          getConnectionRequests(),
          getInvitations(),
        ]);

        const requests =
          requestsResponse?.data || [];

        const invitations =
          invitationsResponse?.data || [];

        setCounts({
          connections:
            requests.length,
          invitations:
            invitations.filter(
              (item) =>
                item.status ===
                "pending"
            ).length,
        });
      } catch {
        setCounts({
          connections: 0,
          invitations: 0,
        });
      }
    }

    loadCounts();
  }, [view.name]);

  function openView(
    name,
    id = null
  ) {
    setView({
      name,
      id,
    });

    window.scrollTo(0, 0);
  }

  function showToast(
    title,
    message
  ) {
    setToast({
      title,
      message,
    });
  }

  function saveProfile(details) {
    onProfileChange(details);

    showToast(
      "Profile saved",
      "Your profile information is up to date."
    );
  }

  function openClubReport(club) {
    if (!club?.id) {
      return;
    }

    setReportTarget({
      targetType: "club",
      targetId: club.id,
      subject: club.name,
    });
  }

  function renderView() {
    if (view.name === "discover") {
      return (
        <StudentDiscover
          onOpenProfile={(id) =>
            openView(
              "profile",
              id
            )
          }
        />
      );
    }

    if (
      view.name === "connections"
    ) {
      return (
        <StudentConnections
          onOpenProfile={(id) =>
            openView(
              "profile",
              id
            )
          }
          onFindPeople={() =>
            openView("discover")
          }
          onMessage={(id) =>
            openView(
              "messages",
              id
            )
          }
        />
      );
    }

    if (view.name === "messages") {
      return (
        <StudentMessages
          activeId={view.id}
          onSelect={(id) =>
            setView({
              name: "messages",
              id,
            })
          }
          onOpenProfile={(id) =>
            openView(
              "profile",
              id
            )
          }
          onViewRequests={() =>
            openView(
              "connections"
            )
          }
        />
      );
    }

    if (view.name === "clubs") {
      return (
        <StudentClubs
          onOpenClub={(id) =>
            openView(
              "club",
              id
            )
          }
          onPropose={() =>
            openView("proposal")
          }
        />
      );
    }

    if (view.name === "club") {
      return (
        <StudentClubDetails
          clubId={view.id}
          onBack={() =>
            openView("clubs")
          }
          onReport={
            openClubReport
          }
          onOpenActivity={(id) =>
            openView(
              "activity",
              id
            )
          }
        />
      );
    }

    if (
      view.name === "activities"
    ) {
      return (
        <StudentActivities
          onOpenActivity={(id) =>
            openView(
              "activity",
              id
            )
          }
          onArrange={() =>
            openView(
              "invitations"
            )
          }
        />
      );
    }

    if (view.name === "activity") {
      return (
        <StudentActivityDetails
          activityId={view.id}
          onBack={() =>
            openView(
              "activities"
            )
          }
          onOpenProfile={(id) =>
            openView(
              "profile",
              id
            )
          }
          onReport={
            setReportTarget
          }
        />
      );
    }

    if (
      view.name === "invitations"
    ) {
      return (
        <StudentInvitations />
      );
    }

    if (
      view.name === "my-profile"
    ) {
      return (
        <StudentMyProfile
          profile={profile}
          onSave={
            saveProfile
          }
        />
      );
    }

    if (view.name === "proposal") {
      return (
        <StudentCommunityProposal
          onBack={() =>
            openView("clubs")
          }
          onSubmitted={(club) => {
            showToast(
              "Proposal submitted",
              `${
                club?.name ||
                "Your community"
              } is awaiting administrator review.`
            );
          }}
        />
      );
    }

    if (view.name === "profile") {
      return (
        <StudentProfileView
          studentId={view.id}
          profile={profile}
          onBack={() =>
            openView(
              "discover"
            )
          }
          onMessage={(student) =>
            openView(
              "messages",
              student.id
            )
          }
          onReport={
            setReportTarget
          }
        />
      );
    }

    return (
      <StudentDashboard
        profile={profile}
        onOpen={openView}
      />
    );
  }

  const title =
    titles[view.name];

  return (
    <div className="home-wrapper">
      <main className="profile-page home-page student-page">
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

          <nav
            className="profile-navigation"
            aria-label="Student navigation"
          >
            {navigation.map(
              (item) => {
                const isActive =
                  view.name ===
                    item.view ||
                  item.children.includes(
                    view.name
                  );

                return (
                  <button
                    key={item.label}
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
                    onClick={() =>
                      openView(
                        item.view
                      )
                    }
                  >
                    <Icon
                      name={
                        item.icon
                      }
                    />

                    {item.label}

                    {counts[
                      item.view
                    ] > 0 && (
                      <span className="student-nav-count">
                        {
                          counts[
                            item.view
                          ]
                        }
                      </span>
                    )}
                  </button>
                );
              }
            )}
          </nav>

          <div className="profile-user">
            <span className="profile-avatar">
              {getInitials(
                profile.fullName
              )}
            </span>

            <div>
              <strong>
                {
                  profile.fullName
                }
              </strong>

              <p>
                {profile.major}
              </p>
            </div>

            <button
              type="button"
              className="home-logout"
              aria-label="Sign out"
              onClick={
                onAccountAccess
              }
            >
              <Icon name="logout" />
            </button>
          </div>
        </aside>

        <div className="profile-main">
          <header className="profile-header">
            <div>
              <span>
                Student portal
              </span>
              <span> / </span>
              <strong>
                {title}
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

          <div className="home-content">
            {renderView()}
          </div>
        </div>
      </main>

      {reportTarget && (
        <ReportDialog
          target={
            reportTarget
          }
          onCancel={() =>
            setReportTarget(
              null
            )
          }
          onSubmitted={() => {
            setReportTarget(
              null
            );

            showToast(
              "Report submitted",
              "An administrator will review it. No content was automatically removed."
            );
          }}
        />
      )}

      {toast && (
        <div
          className="student-toast"
          role="status"
        >
          <span className="student-toast-icon">
            <Icon name="check" />
          </span>

          <span className="student-toast-text">
            <strong>
              {toast.title}
            </strong>

            <small>
              {toast.message}
            </small>
          </span>

          <button
            type="button"
            aria-label="Dismiss confirmation"
            onClick={() =>
              setToast(null)
            }
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
