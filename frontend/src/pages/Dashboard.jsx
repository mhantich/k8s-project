import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import TodoForm, { PRIORITIES, STATUSES } from "../components/TodoForm.jsx";
import TodoItem from "../components/TodoItem.jsx";

const PAGE_SIZE = 5;

export default function Dashboard() {
  const { user, logout } = useAuth();

  const [todos, setTodos] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({ status: "", priority: "", search: "", page: 1 });
  const [searchInput, setSearchInput] = useState("");

  // "new" = create form, a todo object = edit form, null = closed
  const [formState, setFormState] = useState(null);

  // Debounce the search box so we don't call the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.search === searchInput ? f : { ...f, search: searchInput, page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadTodos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.getTodos({ ...filters, limit: PAGE_SIZE });
      setTodos(data.todos);
      setPagination(data.pagination);
      // If the last item of a page was deleted, step back one page.
      if (data.todos.length === 0 && filters.page > 1) {
        setFilters((f) => ({ ...f, page: f.page - 1 }));
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  const setFilter = (name, value) => setFilters((f) => ({ ...f, [name]: value, page: 1 }));

  const handleSave = async (payload) => {
    if (formState === "new") {
      await api.createTodo(payload);
    } else {
      await api.updateTodo(formState.id, payload);
    }
    setFormState(null);
    await loadTodos();
  };

  const handleToggle = async (todo) => {
    try {
      const status = todo.status === "COMPLETED" ? "PENDING" : "COMPLETED";
      await api.updateTodo(todo.id, { status });
      await loadTodos();
    } catch (err) {
      setError(err);
    }
  };

  const handleDelete = async (todo) => {
    if (!window.confirm(`Delete "${todo.title}"?`)) return;
    try {
      await api.deleteTodo(todo.id);
      await loadTodos();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="container">
      <header className="topbar">
        <h1>My todos</h1>
        <div className="topbar-user">
          <span className="muted">{user.username}</span>
          <button className="btn small" onClick={logout}>Log out</button>
        </div>
      </header>

      <section className="toolbar">
        <input
          type="search"
          placeholder="Search by title…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select value={filters.status} onChange={(e) => setFilter("status", e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={filters.priority} onChange={(e) => setFilter("priority", e.target.value)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <button className="btn primary" onClick={() => setFormState("new")}>+ New todo</button>
      </section>

      <ErrorMessage error={error} />

      {formState && (
        <TodoForm
          key={formState === "new" ? "new" : formState.id}
          todo={formState === "new" ? undefined : formState}
          onSubmit={handleSave}
          onCancel={() => setFormState(null)}
        />
      )}

      {loading && todos.length === 0 ? (
        <p className="muted center">Loading…</p>
      ) : todos.length === 0 ? (
        <div className="card empty">
          <p>No todos found.</p>
          <p className="muted">Create your first one with “New todo”.</p>
        </div>
      ) : (
        <ul className={`todo-list ${loading ? "loading" : ""}`}>
          {todos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggle={handleToggle}
              onEdit={setFormState}
              onDelete={handleDelete}
            />
          ))}
        </ul>
      )}

      {pagination.totalPages > 1 && (
        <nav className="pagination">
          <button
            className="btn small"
            disabled={filters.page <= 1}
            onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
          >
            ← Previous
          </button>
          <span className="muted">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} todos)
          </span>
          <button
            className="btn small"
            disabled={filters.page >= pagination.totalPages}
            onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
          >
            Next →
          </button>
        </nav>
      )}
    </div>
  );
}
