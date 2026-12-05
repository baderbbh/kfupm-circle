import {
  useEffect,
  useState,
} from "react";
import Icon from "../components/StudentIcon";
import TagField from "../components/TagField";
import {
  availableCourses,
  majors,
  suggestedInterests,
} from "../data/profileOptions";
import {
  getCategories,
} from "../services/categoryService";
import {
  updateProfile,
} from "../services/profileService";

function splitList(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function categoryNames(response, fallback) {
  if (
    !Array.isArray(response?.data) ||
    response.data.length === 0
  ) {
    return fallback;
  }

  return response.data
    .map((item) => item.name)
    .filter(Boolean)
    .sort();
}

function toUiProfile(fullName, data) {
  return {
    fullName,
    major: data?.major || "",
    biography: data?.bio || "",
    courses: data?.courses || [],
    interests: data?.interests || [],
    hobbies: (
      data?.hobbies || []
    ).join(", "),
    activities: (
      data?.preferredActivities || []
    ).join(", "),
    clubs: [],
  };
}

export default function StudentMyProfile({
  profile,
  onSave,
}) {
  const [major, setMajor] = useState(
    profile.major || ""
  );

  const [
    biography,
    setBiography,
  ] = useState(
    profile.biography || ""
  );

  const [courses, setCourses] =
    useState(profile.courses || []);

  const [
    interests,
    setInterests,
  ] = useState(
    profile.interests || []
  );

  const [hobbies, setHobbies] =
    useState(profile.hobbies || "");

  const [activities, setActivities] =
    useState(profile.activities || "");

  const [majorOptions, setMajorOptions] =
    useState(majors);

  const [courseOptions, setCourseOptions] =
    useState(availableCourses);

  const [
    interestOptions,
    setInterestOptions,
  ] = useState(suggestedInterests);

  const [error, setError] = useState("");
  const [saved, setSaved] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  useEffect(() => {
    async function loadCategories() {
      try {
        const [
          majorResponse,
          courseResponse,
          interestResponse,
        ] = await Promise.all([
          getCategories("major"),
          getCategories("course"),
          getCategories("interest"),
        ]);

        setMajorOptions(
          categoryNames(
            majorResponse,
            majors
          )
        );

        setCourseOptions(
          categoryNames(
            courseResponse,
            availableCourses
          )
        );

        setInterestOptions(
          categoryNames(
            interestResponse,
            suggestedInterests
          )
        );
      } catch {
        // Keep fallback options.
      }
    }

    loadCategories();
  }, []);

  async function handleSave(event) {
    event.preventDefault();

    setSaved(false);
    setError("");

    if (
      !major ||
      courses.length === 0 ||
      interests.length === 0
    ) {
      setError(
        "Select a major and add at least one course and one interest."
      );
      return;
    }

    setSaving(true);

    try {
      const response =
        await updateProfile({
          major,
          courses,
          interests,
          hobbies: splitList(hobbies),
          preferredActivities:
            splitList(activities),
          bio: biography.trim(),
        });

      const updated = toUiProfile(
        profile.fullName,
        response?.data
      );

      onSave(updated);
      setSaved(true);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not save your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <header className="student-heading">
        <div>
          <h1>My profile</h1>

          <p>
            Keep your academic and social
            preferences up to date.
          </p>
        </div>
      </header>

      {saved && (
        <div
          className="student-notice"
          role="status"
        >
          <Icon name="check" />

          <div>
            <strong>
              Profile saved
            </strong>

            <small>
              Your changes are now visible
              to other students.
            </small>
          </div>
        </div>
      )}

      <form
        className="profile-form"
        onSubmit={handleSave}
        onChange={() =>
          setSaved(false)
        }
        noValidate
      >
        <section className="profile-section">
          <div className="profile-section-description">
            <h2>
              Basic information
            </h2>

            <p>
              Your major helps us find
              academically relevant
              matches.
            </p>
          </div>

          <div className="profile-fields">
            <div className="profile-field-pair">
              <div className="profile-field">
                <label htmlFor="my-name">
                  Full name
                </label>

                <input
                  id="my-name"
                  value={
                    profile.fullName || ""
                  }
                  readOnly
                />
              </div>

              <div className="profile-field">
                <label htmlFor="my-major">
                  Major *
                </label>

                <select
                  id="my-major"
                  value={major}
                  onChange={(event) =>
                    setMajor(
                      event.target.value
                    )
                  }
                  disabled={saving}
                >
                  <option value="">
                    Select your major
                  </option>

                  {majorOptions.map(
                    (item) => (
                      <option
                        key={item}
                        value={item}
                      >
                        {item}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="profile-field">
              <div className="biography-label">
                <label htmlFor="my-biography">
                  Short biography
                </label>

                <span>
                  {biography.length} / 500
                </span>
              </div>

              <textarea
                id="my-biography"
                value={biography}
                maxLength={500}
                rows={4}
                placeholder="Tell others a little about yourself"
                disabled={saving}
                onChange={(event) =>
                  setBiography(
                    event.target.value
                  )
                }
              />
            </div>
          </div>
        </section>

        <section className="profile-section">
          <div className="profile-section-description">
            <h2>
              Academic profile
            </h2>

            <p>
              Select at least one current
              course.
            </p>
          </div>

          <TagField
            id="my-courses"
            label="Current courses *"
            values={courses}
            options={courseOptions}
            onChange={(values) => {
              setCourses(values);
              setSaved(false);
            }}
            placeholder="Search courses..."
          />
        </section>

        <section className="profile-section">
          <div className="profile-section-description">
            <h2>
              Interests &amp; activities
            </h2>

            <p>
              Choose what you would like
              to share with potential
              connections.
            </p>
          </div>

          <div className="profile-fields">
            <TagField
              id="my-interests"
              label="Interests *"
              values={interests}
              options={interestOptions}
              onChange={(values) => {
                setInterests(values);
                setSaved(false);
              }}
              placeholder="Add an interest..."
            />

            <div className="profile-field-pair">
              <div className="profile-field">
                <label htmlFor="my-hobbies">
                  Hobbies
                </label>

                <input
                  id="my-hobbies"
                  value={hobbies}
                  placeholder="Football, board games, hiking"
                  disabled={saving}
                  onChange={(event) =>
                    setHobbies(
                      event.target.value
                    )
                  }
                />
              </div>

              <div className="profile-field">
                <label htmlFor="my-activities">
                  Preferred activities
                </label>

                <input
                  id="my-activities"
                  value={activities}
                  placeholder="Workshops, study sessions, hackathons"
                  disabled={saving}
                  onChange={(event) =>
                    setActivities(
                      event.target.value
                    )
                  }
                />
              </div>
            </div>
          </div>
        </section>

        {error && (
          <p
            className="profile-error"
            role="alert"
          >
            {error}
          </p>
        )}

        <footer className="profile-form-footer">
          <p>
            Required: major, one course,
            and one interest.
          </p>

          <button
            type="submit"
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : "Save changes"}
          </button>
        </footer>
      </form>
    </section>
  );
}