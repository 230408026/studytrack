import { Link } from 'react-router-dom';
import CourseTag from './CourseTag.jsx';
import PriorityBadge from './PriorityBadge.jsx';
import { TYPE_LABELS, dueInfo } from '../utils/format.js';

export default function TaskList({ tasks, onToggle, onDelete, busyId = null }) {
  return (
    <ul className="task-list">
      {tasks.map((task) => {
        const done = task.status === 'done';
        const busy = busyId === task.id;
        const due = dueInfo(task);

        return (
          <li key={task.id} className={`task-row${done ? ' is-done' : ''}`}>
            {onToggle && (
              <button
                type="button"
                className={`check-btn${done ? ' checked' : ''}`}
                onClick={() => onToggle(task)}
                disabled={busy}
                aria-label={done ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as done`}
                title={done ? 'Mark as pending' : 'Mark as done'}
              >
                {done ? '✓' : ''}
              </button>
            )}

            <div className="task-main">
              <div className="task-title-line">
                <span className="task-title">{task.title}</span>
                <PriorityBadge priority={task.priority} />
                {done && <span className="badge badge-done">Done</span>}
              </div>
              <div className="task-meta">
                <CourseTag course={task.course} />
                <span>{TYPE_LABELS[task.type] || task.type}</span>
                <span className={`due-text tone-${due.tone}`}>{due.text}</span>
              </div>
              {task.notes && <p className="task-notes">{task.notes}</p>}
            </div>

            {onDelete && (
              <div className="task-actions">
                <Link className="btn btn-secondary btn-small" to={`/tasks/${task.id}/edit`}>
                  Edit
                </Link>
                <button
                  type="button"
                  className="btn btn-danger btn-small"
                  onClick={() => onDelete(task)}
                  disabled={busy}
                >
                  Delete
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
