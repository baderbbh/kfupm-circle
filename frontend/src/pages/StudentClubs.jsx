import { useEffect, useState } from "react";
import Icon from "../components/StudentIcon";
import { getClubs } from "../services/clubService";
import "./StudentClubs.css";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export default function StudentClubs({ onOpenClub, onPropose }) {
  const [search, setSearch] = useState("");
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getClubs(search.trim());
        setClubs(Array.isArray(response?.data) ? response.data : []);
      } catch (requestError) {
        setClubs([]);
        setError(requestError.message || "Could not load clubs.");
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [search]);

  return (
    <section>
      <header className="student-heading">
        <div>
          <h1>Clubs &amp; communities</h1>
          <p>Explore approved student communities around your interests.</p>
        </div>
        <button type="button" className="student-button" onClick={onPropose}>
          <Icon name="plus" />
          Submit community proposal
        </button>
      </header>

      <label className="student-search clubs-search">
        <Icon name="search" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search approved clubs and communities"
          aria-label="Search approved clubs and communities"
        />
      </label>

      {error && (
        <div className="student-empty student-empty-dashed" role="alert">
          <h3>Could not load communities</h3>
          <p>{error}</p>
        </div>
      )}

      {!error && loading && <p>Loading communities...</p>}

      {!error && !loading && clubs.length === 0 ? (
        <div className="student-empty student-empty-dashed">
          <span className="student-empty-icon">
            <Icon name="search" />
          </span>
          <h3>No communities match your search</h3>
          <p>Try a different name or interest, or propose a new community.</p>
        </div>
      ) : null}

      {!error && !loading && clubs.length > 0 && (
        <ul className="clubs-grid">
          {clubs.map((club) => (
            <li key={club.id} className="clubs-card">
              <span className="clubs-logo">{initials(club.name)}</span>
              <div className="clubs-badges">
                <span className="student-badge student-badge-green">
                  Approved Community
                </span>
              </div>
              <h2>{club.name}</h2>
              <p>{club.description}</p>
              <small>{(club.interests || []).join(" · ")}</small>
              <button
                type="button"
                className="student-button-outline"
                onClick={() => onOpenClub(club.id)}
              >
                View club
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
