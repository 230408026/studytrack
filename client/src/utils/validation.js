import { TASK_PRIORITIES, TASK_TYPES } from './format.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateLoginForm({ email, password }) {
  const errors = {};

  if (!email || !email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address';

  if (!password) errors.password = 'Password is required';
  else if (new TextEncoder().encode(password).length > 72) {
    errors.password = 'Password must be at most 72 bytes';
  }

  return errors;
}

export function validateRegisterForm({ name, email, password }) {
  const errors = {};

  if (!name || !name.trim()) errors.name = 'Name is required';
  else if (name.trim().length < 2 || name.trim().length > 80) {
    errors.name = 'Name must be between 2 and 80 characters';
  }

  if (!email || !email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address';

  if (!password) errors.password = 'Password is required';
  else if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (new TextEncoder().encode(password).length > 72) {
    errors.password = 'Password must be at most 72 bytes';
  }

  return errors;
}

export function validateCourseForm({ code, name, color }) {
  const errors = {};

  if (!code || !code.trim()) errors.code = 'Course code is required';
  else if (code.trim().length < 2 || code.trim().length > 16) {
    errors.code = 'Course code must be between 2 and 16 characters';
  }

  if (!name || !name.trim()) errors.name = 'Course name is required';
  else if (name.trim().length < 2 || name.trim().length > 100) {
    errors.name = 'Course name must be between 2 and 100 characters';
  }

  if (!color || !HEX_RE.test(color.trim())) {
    errors.color = 'Pick a color';
  }

  return errors;
}

export function validateTaskForm(values) {
  const errors = {};

  if (!values.title || !values.title.trim()) errors.title = 'Title is required';
  else if (values.title.trim().length < 2 || values.title.trim().length > 120) {
    errors.title = 'Title must be between 2 and 120 characters';
  }

  if (!values.course_id) errors.course_id = 'Course is required';
  if (!TASK_TYPES.includes(values.type)) errors.type = 'Pick a task type';
  if (!isValidDateString(values.due_date)) errors.due_date = 'Pick a due date';
  if (!TASK_PRIORITIES.includes(values.priority)) errors.priority = 'Pick a priority';

  if (values.notes && values.notes.length > 1000) {
    errors.notes = 'Notes must be 1000 characters or fewer';
  }

  return errors;
}
