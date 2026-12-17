export const TASK_TYPES = ['homework', 'lab', 'quiz', 'project'];
export const TASK_PRIORITIES = ['low', 'medium', 'high'];
export const TASK_STATUSES = ['pending', 'done'];

export const TYPE_LABELS = {
  homework: 'Homework',
  lab: 'Lab',
  quiz: 'Quiz',
  project: 'Project',
};

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDate(value) {
  if (!value) return '';
  const [year, month, day] = String(value).split('-').map(Number);
  if (!year || !month || !day) return value;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(date);
}

export function formatDateLong(value) {
  if (!value) return '';
  const [year, month, day] = String(value).split('-').map(Number);
  if (!year || !month || !day) return value;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function dueInfo(task) {
  const display = formatDate(task.due_date);
  if (task.status === 'done') {
    return { text: display, tone: 'normal' };
  }

  const today = localDateString();
  if (task.due_date < today) return { text: `${display} · Overdue`, tone: 'overdue' };
  if (task.due_date === today) return { text: `${display} · Today`, tone: 'today' };
  return { text: display, tone: 'normal' };
}
