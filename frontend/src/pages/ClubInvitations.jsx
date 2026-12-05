import { useEffect, useMemo, useState } from "react";
import { getCurrentUser } from "../services/authService";
import { getActivities } from "../services/activityService";
import { getClubs } from "../services/clubService";
import { createInvitation } from "../services/invitationService";
import { getStudents } from "../services/studentService";
import "./ClubInvitations.css";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function ClubInvitations() {
  const [club, setClub] = useState(null);
  const [students, setStudents] = useState([]);
  const [activities, setActivities] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedType, setSelectedType] = useState("club");
  const [selectedActivity, setSelectedActivity] = useState("");
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    async function loadPage() {
      setLoading(true);
      setError("");

      try {
        const [meResponse, clubsResponse, studentsResponse, activitiesResponse] = await Promise.all([
          getCurrentUser(),
          getClubs(),
          getStudents(),
          getActivities(),
        ]);

        const managerId = meResponse?.data?.user?.id;
        const allClubs = Array.isArray(clubsResponse?.data) ? clubsResponse.data : [];
        const assignedClub = allClubs.find(
          (item) => String(item.managerId) === String(managerId)
        );

        setClub(assignedClub || null);
        setStudents(Array.isArray(studentsResponse?.data) ? studentsResponse.data : []);

        const allActivities = Array.isArray(activitiesResponse?.data) ? activitiesResponse.data : [];
        setActivities(
          assignedClub
            ? allActivities.filter((activity) => String(activity.clubId) === String(assignedClub.id))
            : []
        );
      } catch (requestError) {
        setError(requestError.message || "Could not load invitation options.");
      } finally {
        setLoading(false);
      }
    }

    loadPage();
  }, []);

  const selectedActivityData = useMemo(
    () => activities.find((activity) => activity.id === selectedActivity),
    [activities, selectedActivity]
  );

  async function handleSendInvitation() {
    if (!club || !selectedStudent) {
      setError("Choose a student first.");
      return;
    }

    if (selectedType === "event" && !selectedActivityData) {
      setError("Choose an activity first.");
      return;
    }

    setSending(true);
    setError("");

    try {
      const payload = selectedType === "club"
        ? {
            receiverId: selectedStudent,
            type: "club",
            clubId: club.id,
            title: `Invitation to join ${club.name}`,
          }
        : {
            receiverId: selectedStudent,
            type: "event",
            activityId: selectedActivityData.id,
            title: selectedActivityData.title,
            dateTime: selectedActivityData.dateTime,
            location: selectedActivityData.location,
          };

      const response = await createInvitation(payload);
      if (response?.data) {
        setRecent((current) => [response.data, ...current]);
      }
    } catch (requestError) {
      setError(requestError.message || "Could not send this invitation.");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return <p>Loading invitation options...</p>;
  }

  return (
    <section className="club-invitations">
      <header className="club-invitations-heading">
        <h1>Invite students</h1>
        <p>Invite students to your assigned club or one of its active activities.</p>
      </header>

      {error && <p className="profile-error" role="alert">{error}</p>}

      {!club ? (
        <div className="student-empty">
          <h3>No assigned club</h3>
          <p>This manager account is not assigned to an approved club.</p>
        </div>
      ) : (
        <div className="club-invitations-layout">
          <div className="club-invitations-fields">
            <div className="club-invitations-field">
              <label htmlFor="invitation-student">Student *</label>
              <select
                id="invitation-student"
                value={selectedStudent}
                disabled={sending}
                onChange={(event) => setSelectedStudent(event.target.value)}
              >
                <option value="">Select a student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="club-invitations-field">
              <label htmlFor="invitation-type">Invitation type *</label>
              <select
                id="invitation-type"
                value={selectedType}
                disabled={sending}
                onChange={(event) => {
                  setSelectedType(event.target.value);
                  setSelectedActivity("");
                }}
              >
                <option value="club">Club membership</option>
                <option value="event">Club activity</option>
              </select>
            </div>

            {selectedType === "event" && (
              <div className="club-invitations-field">
                <label htmlFor="invitation-activity">Activity *</label>
                <select
                  id="invitation-activity"
                  value={selectedActivity}
                  disabled={sending}
                  onChange={(event) => setSelectedActivity(event.target.value)}
                >
                  <option value="">Select an activity</option>
                  {activities.map((activity) => (
                    <option key={activity.id} value={activity.id}>
                      {activity.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <footer className="club-invitations-footer">
              <p>Duplicate pending invitations are blocked by the backend.</p>
              <button type="button" onClick={handleSendInvitation} disabled={sending || !selectedStudent}>
                {sending ? "Sending..." : "Send invitation"}
              </button>
            </footer>
          </div>

          <section className="club-invitations-recent" aria-labelledby="club-invitations-recent-title">
            <h2 id="club-invitations-recent-title">Sent this session</h2>
            <ul className="club-invitations-recent-list">
              {recent.map((invitation) => {
                const student = students.find((item) => item.id === invitation.receiverId);
                return (
                  <li className="club-invitations-recent-item" key={invitation.id}>
                    <span className="club-invitations-avatar" aria-hidden="true">
                      {initials(student?.name)}
                    </span>
                    <span className="club-invitations-recent-details">
                      <strong>{student?.name || "Student"}</strong>
                      <small>{invitation.title}</small>
                    </span>
                    <span className="club-invitations-status pending">Pending</span>
                  </li>
                );
              })}
            </ul>
            {recent.length === 0 && <p>No invitations sent in this session.</p>}
          </section>
        </div>
      )}
    </section>
  );
}
