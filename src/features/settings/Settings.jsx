import { useState } from "react";
import { Save } from "lucide-react";
import { useWorkspace } from "../../app/WorkspaceProvider";
export function Settings() {
  const { profile, mutate, busy } = useWorkspace();
  const [form, setForm] = useState(profile);
  const [saved, setSaved] = useState(false);
  const field = (name) => ({
    value: form[name],
    onChange: (e) => {
      setSaved(false);
      setForm({ ...form, [name]: e.target.value });
    },
  });
  async function submit(e) {
    e.preventDefault();
    setSaved(
      await mutate("profile", "PATCH", {
        ...form,
        weeklyGoal: Number(form.weeklyGoal),
      }),
    );
  }
  return (
    <>
      <div className="section-intro">
        <div>
          <h1>Profile & settings</h1>
          <p>Researcher profile and personal planning target.</p>
        </div>
      </div>
      <div className="panel settings-panel">
        <div className="profile-heading">
          <div className="avatar large">
            {profile.name
              .split(" ")
              .map((x) => x[0])
              .slice(0, 2)
              .join("")}
          </div>
          <div>
            <h2>{profile.name}</h2>
            <p>Local researcher profile</p>
          </div>
        </div>
        <form className="form" onSubmit={submit}>
          <div className="form-row">
            <label>
              Full name
              <input required maxLength={60} {...field("name")} />
            </label>
            <label>
              Email address
              <input
                required
                type="email"
                maxLength={120}
                {...field("email")}
              />
            </label>
          </div>
          <label>
            Role
            <input maxLength={80} {...field("role")} />
          </label>
          <label>
            Completion target
            <input
              required
              type="number"
              min="1"
              max="100"
              {...field("weeklyGoal")}
            />
          </label>
          <p className="muted">
            This learning prototype stores a single local profile. It does not
            provide authentication or access control.
          </p>
          <div className="form-actions">
            {saved && (
              <span role="status" className="success-text">
                Profile saved.
              </span>
            )}
            <button className="button" disabled={busy}>
              <Save size={16} />
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
