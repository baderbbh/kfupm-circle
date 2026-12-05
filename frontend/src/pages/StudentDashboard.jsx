import {
  useEffect,
  useState,
} from "react";
import Icon from "../components/StudentIcon";
import {
  getRecommendations,
  normalizeStudent,
} from "../services/studentService";

function getFirstName(name = "") {
  return (
    name.trim().split(/\s+/)[0] ||
    "Student"
  );
}

function findShared(profile, student) {
  const sharedCourses =
    student.courses.filter((course) =>
      (profile.courses || []).includes(
        course
      )
    );

  const sharedInterests =
    student.interests.filter(
      (interest) =>
        (
          profile.interests || []
        ).includes(interest)
    );

  return [
    ...sharedCourses,
    ...sharedInterests,
  ];
}

export default function StudentDashboard({
  profile,
  onOpen,
}) {
  const [
    recommendations,
    setRecommendations,
  ] = useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    async function loadRecommendations() {
      setLoading(true);
      setError("");

      try {
        const response =
          await getRecommendations();

        setRecommendations(
          (response?.data || [])
            .map(normalizeStudent)
            .slice(0, 3)
        );
      } catch (requestError) {
        setError(
          requestError.message ||
            "Could not load recommendations."
        );
      } finally {
        setLoading(false);
      }
    }

    loadRecommendations();
  }, []);

  const today = new Date();
  const hour = today.getHours();

  let greeting = "Good evening";

  if (hour < 12) {
    greeting = "Good morning";
  } else if (hour < 18) {
    greeting = "Good afternoon";
  }

  const date =
    today.toLocaleDateString(
      "en-GB",
      {
        weekday: "long",
        day: "numeric",
        month: "long",
      }
    );

  return (
    <>
      <div className="home-welcome">
        <div>
          <p className="home-date">
            {date}
          </p>

          <h1>
            {greeting},{" "}
            {getFirstName(
              profile.fullName
            )}
          </h1>

          <p className="home-description">
            Here are people and
            activities that match your
            campus life.
          </p>
        </div>

        <button
          type="button"
          className="home-primary-button"
          onClick={() =>
            onOpen("discover")
          }
        >
          <Icon name="search" />
          Discover students
        </button>
      </div>

      <div className="home-shortcuts">
        <button
          type="button"
          className="home-shortcut"
          onClick={() =>
            onOpen("connections")
          }
        >
          <span className="home-shortcut-icon">
            <Icon name="people" />
          </span>

          <span>
            <strong>
              Connections
            </strong>

            <small>
              Review and grow your circle
            </small>
          </span>

          <Icon name="arrow" />
        </button>

        <button
          type="button"
          className="home-shortcut"
          onClick={() =>
            onOpen("messages")
          }
        >
          <span className="home-shortcut-icon">
            <Icon name="message" />
          </span>

          <span>
            <strong>Messages</strong>

            <small>
              Connect to start chatting
            </small>
          </span>

          <Icon name="arrow" />
        </button>

        <button
          type="button"
          className="home-shortcut"
          onClick={() =>
            onOpen("invitations")
          }
        >
          <span className="home-shortcut-icon">
            <Icon name="inbox" />
          </span>

          <span>
            <strong>
              Invitations
            </strong>

            <small>
              Activity and club requests
            </small>
          </span>

          <Icon name="arrow" />
        </button>
      </div>

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <h2>
              Recommended for you
            </h2>

            <p>
              Based on your major,
              courses, and interests.
            </p>
          </div>

          <button
            type="button"
            className="home-text-button"
            onClick={() =>
              onOpen("discover")
            }
          >
            View all{" "}
            <Icon name="arrow" />
          </button>
        </div>

        {loading && (
          <p>
            Loading recommendations...
          </p>
        )}

        {error && (
          <p
            className="profile-error"
            role="alert"
          >
            {error}
          </p>
        )}

        {!loading &&
          !error &&
          recommendations.length ===
            0 && (
            <div className="student-empty">
              <h3>
                No recommendations yet
              </h3>

              <p>
                Add more courses and
                interests to your profile
                to improve your matches.
              </p>
            </div>
          )}

        {!loading &&
          !error &&
          recommendations.length >
            0 && (
            <div className="home-recommendations">
              {recommendations.map(
                (student) => {
                  const shared =
                    findShared(
                      profile,
                      student
                    );

                  return (
                    <article
                      className="student-card"
                      key={student.id}
                    >
                      <div className="student-card-top">
                        <span className="student-card-avatar">
                          {
                            student.initials
                          }
                        </span>

                        <span className="student-badge">
                          Score{" "}
                          {student.score}
                        </span>
                      </div>

                      <h3>
                        {student.name}
                      </h3>

                      <p className="student-major">
                        {student.major}
                      </p>

                      <p className="student-reason">
                        You share{" "}
                        {student.score}{" "}
                        profile{" "}
                        {student.score ===
                        1
                          ? "match"
                          : "matches"}.
                      </p>

                      <div className="student-tags">
                        {shared
                          .slice(0, 3)
                          .map((tag) => (
                            <span
                              key={tag}
                            >
                              {tag}
                            </span>
                          ))}
                      </div>

                      <button
                        type="button"
                        className="home-outline-button"
                        onClick={() =>
                          onOpen(
                            "profile",
                            student.id
                          )
                        }
                      >
                        View profile
                      </button>
                    </article>
                  );
                }
              )}
            </div>
          )}
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <h2>
              Coming up on campus
            </h2>

            <p>
              Explore upcoming campus
              activities.
            </p>
          </div>

          <button
            type="button"
            className="home-text-button"
            onClick={() =>
              onOpen("activities")
            }
          >
            All activities{" "}
            <Icon name="arrow" />
          </button>
        </div>

        <p>
          Activity recommendations will
          appear here once activities are
          connected to the backend.
        </p>
      </section>
    </>
  );
}