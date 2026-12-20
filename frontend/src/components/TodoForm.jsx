import { useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";

export const STATUSES = [
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
];

export const PRIORITIES = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

// "2026-12-31T12:00:00.000Z" -> "2026-12-31" (for <input type="date">)
const toDateInput = (iso) => (iso ? iso.slice(0, 10) : "");

// Used for both creating (no `todo` prop) and editing (`todo` prop).
export default function TodoForm({ todo, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    title: todo?.title ?? "",
    description: todo?.description ?? "",
    status: todo?.status ?? "PENDING",
    priority: todo?.priority ?? "MEDIUM",
    dueDate: toDateInput(todo?.dueDate),
  });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title,
        description: form.description.trim() ? form.description : null,
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
      });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  };

  return (
    <form className="card todo-form" onSubmit={handleSubmit}>
      <h2>{todo ? "Edit todo" : "New todo"}</h2>
      <ErrorMessage error={error} />

      <label>
        Title
        <input name="title" value={form.title} onChange={onChange} required maxLength={200} autoFocus />
      </label>

      <label>
        Description
        <textarea name="description" value={form.description} onChange={onChange} rows={3} maxLength={2000} />
      </label>

      <div className="row">
        <label>
          Status
          <select name="status" value={form.status} onChange={onChange}>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
        <label>
          Priority
          <select name="priority" value={form.priority} onChange={onChange}>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </label>
        <label>
          Due date
          <input type="date" name="dueDate" value={form.dueDate} onChange={onChange} />
        </label>
      </div>

      <div className="actions">
        <button type="button" className="btn" onClick={onCancel} disabled={submitting}>Cancel</button>
        <button className="btn primary" disabled={submitting}>
          {submitting ? "Saving…" : todo ? "Save changes" : "Add todo"}
        </button>
      </div>
    </form>
  );
}
