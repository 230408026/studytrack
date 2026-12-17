import { PRIORITY_LABELS } from '../utils/format.js';

export default function PriorityBadge({ priority }) {
  return (
    <span className={`priority priority-${priority}`}>
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}
