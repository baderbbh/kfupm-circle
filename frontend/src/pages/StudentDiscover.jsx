import {
  useEffect,
  useState,
} from "react";
import Icon from "../components/StudentIcon";
import {
  getCategories,
} from "../services/categoryService";
import {
  getStudents,
  normalizeStudent,
} from "../services/studentService";
import "./StudentDiscover.css";

const emptyFilters = {
  major: "",
  course: "",
  interest: "",
};

function namesFromResponse(response) {
  if (!Array.isArray(response?.data)) {
    return [];
  }

  return response.data
    .map((item) => item.name)
    .filter(Boolean)
    .sort();
}

export default function StudentDiscover({
  onOpenProfile,
}) {
  const [search, setSearch] =
    useState("");

  const [filters, setFilters] =
    useState(emptyFilters);

  const [students, setStudents] =
    useState([]);

  const [majorOptions, setMajorOptions] =
    useState([]);

  const [courseOptions, setCourseOptions] =
    useState([]);

  const [
    interestOptions,
    setInterestOptions,
  ] = useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  async function loadStudents(
    nextSearch = "",
    nextFilters = emptyFilters
  ) {
    setLoading(true);
    setError("");

    try {
      const response = await getStudents({
        search: nextSearch.trim(),
        major: nextFilters.major,
        course: nextFilters.course,
        interest: nextFilters.interest,
      });

      setStudents(
        (response?.data || []).map(
          normalizeStudent
        )
      );
    } catch (requestError) {
      setStudents([]);

      setError(
        requestError.message ||
          "Could not load students."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function loadPage() {
      try {
        const [
          majorsResponse,
          coursesResponse,
          interestsResponse,
        ] = await Promise.all([
          getCategories("major"),
          getCategories("course"),
          getCategories("interest"),
        ]);

        setMajorOptions(
          namesFromResponse(
            majorsResponse
          )
        );

        setCourseOptions(
          namesFromResponse(
            coursesResponse
          )
        );

        setInterestOptions(
          namesFromResponse(
            interestsResponse
          )
        );
      } catch {
        // Search still works if category
        // options fail to load.
      }

      await loadStudents();
    }

    loadPage();
  }, []);

  function handleApply(event) {
    event.preventDefault();

    loadStudents(
      search,
      filters
    );
  }

  function clearFilters() {
    setSearch("");
    setFilters(emptyFilters);
    loadStudents("", emptyFilters);
  }

  const filterFields = [
    {
      key: "major",
      label: "Major",
      any: "Any major",
      options: majorOptions,
    },
    {
      key: "course",
      label: "Course",
      any: "Any course",
      options: courseOptions,
    },
    {
      key: "interest",
      label: "Interest",
      any: "Any interest",
      options: interestOptions,
    },
  ];

  const selected =
    Object.values(filters).filter(Boolean);

  if (search.trim()) {
    selected.unshift(
      `“${search.trim()}”`
    );
  }

  return (
    <section>
      <header className="student-heading">
        <div>
          <h1>
            Discover students
          </h1>

          <p>
            Find people through the
            courses and interests you
            share.
          </p>
        </div>
      </header>

      <form
        className="discover-filters"
        onSubmit={handleApply}
      >
        <label className="student-search">
          <Icon name="search" />

          <input
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
            placeholder="Search by student name"
            aria-label="Search students by name"
          />
        </label>

        <div className="discover-filter-grid">
          {filterFields.map((field) => (
            <label
              key={field.key}
              className="discover-filter"
            >
              <span>
                {field.label}
              </span>

              <select
                value={
                  filters[field.key]
                }
                onChange={(event) =>
                  setFilters({
                    ...filters,
                    [field.key]:
                      event.target.value,
                  })
                }
              >
                <option value="">
                  {field.any}
                </option>

                {field.options.map(
                  (option) => (
                    <option
                      key={option}
                      value={option}
                    >
                      {option}
                    </option>
                  )
                )}
              </select>
            </label>
          ))}
        </div>

        <div className="discover-filter-footer">
          <p>
            <strong>
              AND matching
            </strong>{" "}
            · Results must match every
            selected filter
          </p>

          <div>
            <button
              type="button"
              className="student-button-quiet"
              onClick={clearFilters}
              disabled={loading}
            >
              Clear filters
            </button>

            <button
              type="submit"
              className="student-button"
              disabled={loading}
            >
              {loading
                ? "Loading..."
                : "Apply filters"}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          className="student-empty student-empty-dashed discover-empty"
          role="alert"
        >
          <h3>
            Could not load students
          </h3>

          <p>{error}</p>

          <button
            type="button"
            className="student-button-outline"
            onClick={() =>
              loadStudents(
                search,
                filters
              )
            }
          >
            Try again
          </button>
        </div>
      )}

      {!error &&
        !loading &&
        students.length === 0 && (
          <div className="student-empty student-empty-dashed discover-empty">
            <span className="student-empty-icon">
              <Icon name="search" />
            </span>

            <h3>
              No students match these
              filters
            </h3>

            <p>
              Try removing one of the
              filters or searching for
              another student.
            </p>

            <button
              type="button"
              className="student-button-outline"
              onClick={clearFilters}
            >
              Clear all filters
            </button>
          </div>
        )}

      {!error &&
        !loading &&
        students.length > 0 && (
          <>
            <p className="discover-count">
              <strong>
                {students.length}{" "}
                {students.length === 1
                  ? "student"
                  : "students"}
              </strong>

              <span>
                {selected.length > 0
                  ? `matching ${selected.join(
                      " + "
                    )}`
                  : "showing available students"}
              </span>
            </p>

            <ul className="discover-results">
              {students.map(
                (student) => {
                  const highlights = [
                    ...student.courses,
                    ...student.interests,
                  ].slice(0, 3);

                  return (
                    <li
                      key={student.id}
                      className="discover-result"
                    >
                      <span className="student-avatar student-avatar-large">
                        {
                          student.initials
                        }
                      </span>

                      <div className="discover-result-text">
                        <h2>
                          {student.name}
                        </h2>

                        <p>
                          {student.major ||
                            "Profile not completed"}
                        </p>

                        <p className="discover-shared">
                          <Icon
                            name="check"
                            size={13}
                          />

                          <span>
                            {highlights.length >
                            0
                              ? highlights.join(
                                  " · "
                                )
                              : "No profile details available"}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        className="student-button-outline"
                        onClick={() =>
                          onOpenProfile(
                            student.id
                          )
                        }
                      >
                        View profile
                      </button>
                    </li>
                  );
                }
              )}
            </ul>
          </>
        )}
    </section>
  );
}