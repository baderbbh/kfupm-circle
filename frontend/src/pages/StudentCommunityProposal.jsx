import { useEffect, useState } from "react";
import Icon from "../components/StudentIcon";
import TagField from "../components/TagField";
import { getCategories } from "../services/categoryService";
import { createClub } from "../services/clubService";
import "./StudentClubs.css";

export default function StudentCommunityProposal({ onBack, onSubmitted }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [interests, setInterests] = useState([]);
  const [interestOptions, setInterestOptions] = useState([]);
  const [submittedClub, setSubmittedClub] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadInterests() {
      try {
        const response = await getCategories("interest");
        setInterestOptions(
          Array.isArray(response?.data)
            ? response.data.map((item) => item.name).filter(Boolean).sort()
            : []
        );
      } catch {
        setInterestOptions([]);
      }
    }

    loadInterests();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedDescription = description.trim();

    setError("");

    if (!trimmedName || !trimmedEmail || !trimmedDescription || interests.length === 0) {
      setError(
        "Enter the community name, contact email, description, and at least one interest."
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid contact email.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await createClub({
        name: trimmedName,
        description: trimmedDescription,
        contactEmail: trimmedEmail,
        interests,
      });

      setSubmittedClub(response?.data || null);
      onSubmitted?.(response?.data);
    } catch (requestError) {
      setError(requestError.message || "Could not submit the community proposal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <button type="button" className="student-back" onClick={onBack}>
        ← Back to communities
      </button>

      <header className="student-heading">
        <div>
          <h1>Submit a community proposal</h1>
          <p>Propose a new student community for administrator review.</p>
        </div>
      </header>

      {submittedClub && (
        <div className="proposal-pending" role="status">
          <span className="student-badge student-badge-amber">Pending Approval</span>
          <strong>{submittedClub.name}</strong>
          <small>
            Your proposal was saved in the database and is awaiting administrator review.
          </small>
        </div>
      )}

      <form className="profile-form proposal-form" onSubmit={handleSubmit} noValidate>
        <fieldset disabled={Boolean(submittedClub) || submitting}>
          <div className="profile-field-pair">
            <div className="profile-field">
              <label htmlFor="proposal-name">Community name *</label>
              <input
                id="proposal-name"
                value={name}
                placeholder="AI & Robotics Community"
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="profile-field">
              <label htmlFor="proposal-email">Contact email *</label>
              <input
                id="proposal-email"
                type="email"
                value={email}
                placeholder="name@kfupm.edu.sa"
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </div>

          <div className="profile-field">
            <label htmlFor="proposal-description">Description *</label>
            <textarea
              id="proposal-description"
              value={description}
              maxLength={1000}
              rows={3}
              placeholder="What will members do together?"
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <TagField
            id="proposal-interests"
            label="Interests *"
            values={interests}
            options={interestOptions}
            onChange={setInterests}
            placeholder="Add interest…"
          />

          <div className="student-info">
            <Icon name="check" />
            <div>
              <strong>What happens next?</strong>
              <small>
                Pending proposals stay out of the approved directory until an administrator approves them.
              </small>
            </div>
          </div>
        </fieldset>

        {error && (
          <p className="profile-error" role="alert">
            {error}
          </p>
        )}

        <footer className="profile-form-footer">
          <p>All fields are required.</p>
          <button type="submit" disabled={Boolean(submittedClub) || submitting}>
            {submittedClub
              ? "Awaiting review"
              : submitting
                ? "Submitting..."
                : "Submit for approval"}
          </button>
        </footer>
      </form>
    </section>
  );
}
