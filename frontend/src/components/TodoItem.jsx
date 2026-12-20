import { PRIORITIES, STATUSES } from "./TodoForm.jsx";

const labelOf = (list, value) => list.find((i) => i.value === value)?.label ?? value;

export default function TodoItem({ todo, onToggle, onEdit, onDelete }) {
  const done = todo.status === "COMPLETED";
  const overdue = todo.dueDate && !done && new Date(todo.dueDate) < new Date();

  return (
    <li className={`card todo ${done ? "done" : ""}`}>
      <input
        type="checkbox"
        className="check"
        checked={done}
        onChange={() => onToggle(todo)}
        aria-label={done ? "Mark as pending" : "Mark as completed"}
      />

      <div className="todo-body">
        <h3>{todo.title}</h3>
        {todo.description && <p className="muted">{todo.description}</p>}
        <div className="badges">
          <span className={`badge status-${todo.status}`}>{labelOf(STATUSES, todo.status)}</span>
          <span className={`badge priority-${todo.priority}`}>{labelOf(PRIORITIES, todo.priority)}</span>
          {todo.dueDate && (
            <span className={`badge ${overdue ? "overdue" : ""}`}>
              Due {new Date(todo.dueDate).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>

      <div className="todo-actions">
        <button className="btn small" onClick={() => onEdit(todo)}>Edit</button>
        <button className="btn small danger" onClick={() => onDelete(todo)}>Delete</button>
      </div>
    </li>
  );
}
