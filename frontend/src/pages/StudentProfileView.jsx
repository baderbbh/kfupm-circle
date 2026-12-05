import { useEffect, useMemo, useState } from "react";
import Icon from "../components/StudentIcon";
import {
  getStudent,
  normalizeStudent,
} from "../services/studentService";
import {
  acceptConnection,
  getConnectionRequests,
  getConnections,
  sendConnectionRequest,
} from "../services/connectionService";
import "./StudentProfileView.css";

function ChipList({ values = [], shared = [] }) {
  if (values.length === 0) {
    return <p className="profile-view-bio">None listed.</p>;
  }

  return (
    <div className="student-chips">
      {values.map((value) =>
        shared.includes(value) ? (
          <span key={value} className="student-chip-shared">
            {value} · Shared
          </span>
        ) : (
          <span key={value}>{value}</span>
        )
      )}
    </div>
  );
}

function getFirstName(name = "") {
  return name.trim().split(/\s+/)[0] || "Student";
}

function getShared(profile, student) {
  const myCourses = profile?.courses || [];
  const myInterests = profile?.interests || [];

  return {
    courses: student.courses.filter((course) =>
      myCourses.includes(course)
    ),
    interests: student.interests.filter((interest) =>
      myInterests.includes(interest)
    ),
  };
}

export default function StudentProfileView({
  studentId,
  profile,
  onBack,
  onMessage,
  onReport,
}) {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("none");
  const [incomingConnectionId, setIncomingConnectionId] = useState(null);
  const [connectionBusy, setConnectionBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadStudent() {
      setLoading(true);
      setError("");

      try {
        const response = await getStudent(studentId);

        if (!active) {
          return;
        }

        const loadedStudent = normalizeStudent(response?.data);
        setStudent(loadedStudent);

        const [connectionsResponse, requestsResponse] = await Promise.all([
          getConnections(),
          getConnectionRequests(),
        ]);

        const accepted = (connectionsResponse?.data || []).find(
          (item) => String(item.student?.id) === String(loadedStudent.id)
        );
        const incoming = (requestsResponse?.data || []).find(
          (item) => String(item.student?.id) === String(loadedStudent.id)
        );

        if (accepted) {
          setConnectionStatus("connected");
        } else if (incoming) {
          setConnectionStatus("incoming");
          setIncomingConnectionId(incoming.id);
        } else {
          setConnectionStatus("none");
          setIncomingConnectionId(null);
        }
      } catch (requestError) {
        if (!active) {
          return;
        }

        setStudent(null);
        setError(
          requestError.message || "Could not load this student profile."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadStudent();

    return () => {
      active = false;
    };
  }, [studentId]);

  const shared = useMemo(() => {
    if (!student) {
      return { courses: [], interests: [] };
    }

    return getShared(profile, student);
  }, [profile, student]);

  if (loading) {
    return (
      <section>
        <button type="button" className="student-back" onClick={onBack}>
          ← Back to discovery
        </button>

        <div className="student-empty">
          <h3>Loading student profile...</h3>
        </div>
      </section>
    );
  }

  if (error || !student) {
    return (
      <section>
        <button type="button" className="student-back" onClick={onBack}>
          ← Back to discovery
        </button>

        <div className="student-empty student-empty-dashed" role="alert">
          <h3>Could not load this profile</h3>
          <p>{error || "Student not found."}</p>
        </div>
      </section>
    );
  }

  const sharedItems = [
    ...shared.courses.map((course) => ({
      title: course,
      note: "You are both enrolled in this course",
    })),
    ...shared.interests.map((interest) => ({
      title: interest,
      note: "Shared interest",
    })),
  ];

  const sharedCount = sharedItems.length;
  const status = connectionStatus;
  const firstName = getFirstName(student.name);

  let action = (
    <button
      type="button"
      className="student-button"
      disabled={connectionBusy}
      onClick={async () => {
        setConnectionBusy(true);
        setError("");
        try {
          await sendConnectionRequest(student.id);
          setConnectionStatus("outgoing");
        } catch (requestError) {
          setError(requestError.message || "Could not send this connection request.");
        } finally {
          setConnectionBusy(false);
        }
      }}
    >
      Connect
    </button>
  );

  if (status === "outgoing") {
    action = (
      <button type="button" className="student-button" disabled>
        Request pending
      </button>
    );
  } else if (status === "incoming") {
    action = (
      <button
        type="button"
        className="student-button"
        disabled={connectionBusy}
        onClick={async () => {
          if (!incomingConnectionId) return;
          setConnectionBusy(true);
          setError("");
          try {
            await acceptConnection(incomingConnectionId);
            setConnectionStatus("connected");
            setIncomingConnectionId(null);
          } catch (requestError) {
            setError(requestError.message || "Could not accept this connection request.");
          } finally {
            setConnectionBusy(false);
          }
        }}
      >
        Accept request
      </button>
    );
  } else if (status === "connected") {
    action = onMessage ? (
      <button
        type="button"
        className="student-button"
        onClick={() => onMessage(student)}
      >
        <Icon name="message" />
        Message
      </button>
    ) : (
      <button type="button" className="student-button" disabled>
        Connected
      </button>
    );
  }

  return (
    <section>
      <button type="button" className="student-back" onClick={onBack}>
        ← Back to discovery
      </button>

      <header className="profile-view-header">
        <span className="student-avatar student-avatar-large">
          {student.initials}
        </span>

        <div className="profile-view-title">
          <div className="profile-view-name">
            <h1>{student.name}</h1>
            <span className="student-badge student-badge-green">
              Verified Student
            </span>
          </div>

          <p>
            {student.major || "Major not listed"} · King Fahd University of
            Petroleum &amp; Minerals
          </p>

          <div className="student-chips">
            <span>
              {sharedCount} shared {sharedCount === 1 ? "attribute" : "attributes"}
            </span>
          </div>
        </div>

        <div className="profile-view-actions">
          <button
            type="button"
            className="student-button-outline"
            onClick={() =>
              onReport?.({
                targetType: "user",
                targetId: student.id,
                subject: student.name,
              })
            }
          >
            <Icon name="flag" />
            Report
          </button>

          {action}
        </div>
      </header>

      {status === "outgoing" && (
        <div className="student-notice" role="status">
          <Icon name="check" />

          <div>
            <strong>Connection request sent</strong>
            <small>
              {firstName} must accept before either of you can exchange messages.
            </small>
          </div>
        </div>
      )}

      <div className="profile-view-grid">
        <article className="student-panel student-panel-body">
          <h2 className="profile-view-card-title">About</h2>

          <p className="profile-view-bio">
            {student.bio || "This student has not added a biography yet."}
          </p>

          <dl className="profile-view-facts">
            <div>
              <dt>Major</dt>
              <dd>{student.major || "Not listed"}</dd>
            </div>

            <div>
              <dt>Preferred activities</dt>
              <dd>
                {student.preferredActivities.length > 0
                  ? student.preferredActivities.join(", ")
                  : "Not listed"}
              </dd>
            </div>
          </dl>
        </article>

        <article className="student-panel student-panel-body">
          <h2 className="profile-view-card-title">Shared with you</h2>

          {sharedItems.length === 0 ? (
            <p className="profile-view-bio">
              You do not currently share a course or interest.
            </p>
          ) : (
            <ul className="profile-view-shared">
              {sharedItems.map((item) => (
                <li key={`${item.note}-${item.title}`}>
                  <Icon name="check" size={14} />

                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.note}</small>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>

      <article className="student-panel student-panel-body profile-view-tags">
        <h2 className="profile-view-card-title">
          Courses, interests &amp; hobbies
        </h2>

        <div className="profile-view-columns">
          <div>
            <h3>Courses</h3>
            <ChipList values={student.courses} shared={shared.courses} />
          </div>

          <div>
            <h3>Interests</h3>
            <ChipList values={student.interests} shared={shared.interests} />
          </div>

          <div>
            <h3>Hobbies</h3>
            <ChipList values={student.hobbies} />
          </div>
        </div>
      </article>
    </section>
  );
}
