import { HttpError } from './errors.js';

export const TASK_TYPES = ['homework', 'lab', 'quiz', 'project'];
export const TASK_PRIORITIES = ['low', 'medium', 'high'];
export const TASK_STATUSES = ['pending', 'done'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function fail(message) {
  throw new HttpError(400, message);
}

function bodyObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    fail('Request body must be a JSON object');
  }
  return body;
}

function requiredString(value, label, { min = 1, max = 255 } = {}) {
  if (typeof value !== 'string' || value.trim().length === 0) fail(`${label} is required`);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    fail(`${label} must be between ${min} and ${max} characters`);
  }
  return trimmed;
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseId(value, label = 'id') {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) fail(`Invalid ${label}`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) fail(`Invalid ${label}`);
  return parsed;
}

export function validateRegister(body) {
  const data = bodyObject(body);
  const name = requiredString(data.name, 'Name', { min: 2, max: 80 });

  if (typeof data.email !== 'string' || data.email.trim() === '') fail('Email is required');
  const email = data.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 120) fail('Enter a valid email address');

  if (typeof data.password !== 'string' || data.password.length === 0) fail('Password is required');
  const bytes = Buffer.byteLength(data.password, 'utf8');
  if (data.password.length < 8 || bytes > 72) {
    fail('Password must be at least 8 characters and at most 72 bytes');
  }

  return { name, email, password: data.password };
}

export function validateLogin(body) {
  const data = bodyObject(body);

  if (typeof data.email !== 'string' || data.email.trim() === '') fail('Email is required');
  const email = data.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 120) fail('Enter a valid email address');

  if (typeof data.password !== 'string' || data.password.length === 0) fail('Password is required');
  if (Buffer.byteLength(data.password, 'utf8') > 72) fail('Password must be at most 72 bytes');

  return { email, password: data.password };
}

export function validateCourse(body) {
  const data = bodyObject(body);
  const code = requiredString(data.code, 'Course code', { min: 2, max: 16 }).toUpperCase();
  const name = requiredString(data.name, 'Course name', { min: 2, max: 100 });

  if (typeof data.color !== 'string' || !COLOR_RE.test(data.color.trim())) {
    fail('Color must be a hex value like #2563eb');
  }

  return { code, name, color: data.color.trim().toLowerCase() };
}

export function validateTask(body, existing = null) {
  const data = bodyObject(body);

  const title = requiredString(data.title, 'Title', { min: 2, max: 120 });

  const rawCourseId =
    typeof data.course_id === 'string' && /^\d+$/.test(data.course_id)
      ? Number(data.course_id)
      : data.course_id;
  if (!Number.isInteger(rawCourseId) || rawCourseId <= 0) fail('Course is required');

  if (!TASK_TYPES.includes(data.type)) fail('Type must be one of: homework, lab, quiz, project');
  if (!isValidDateString(data.due_date)) fail('Due date must be a valid date in YYYY-MM-DD format');
  if (!TASK_PRIORITIES.includes(data.priority)) fail('Priority must be one of: low, medium, high');

  let notes = existing?.notes ?? '';
  if (data.notes !== undefined && data.notes !== null) {
    if (typeof data.notes !== 'string') fail('Notes must be text');
    notes = data.notes.trim();
    if (notes.length > 1000) fail('Notes must be 1000 characters or fewer');
  }

  let status = existing?.status ?? 'pending';
  if (data.status !== undefined && data.status !== null) {
    if (!TASK_STATUSES.includes(data.status)) fail('Status must be pending or done');
    status = data.status;
  }

  return {
    title,
    course_id: rawCourseId,
    type: data.type,
    due_date: data.due_date,
    priority: data.priority,
    notes,
    status,
  };
}
