import { Router } from 'express';
import db from '../db.js';
import { HttpError } from '../errors.js';
import { rateLimit, userKey } from '../rateLimit.js';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_TYPES,
  parseId,
  validateTask,
} from '../validate.js';

const router = Router();
const tasksLimiter = rateLimit({ scope: 'tasks', max: 180 });
const tasksAccountLimiter = rateLimit({
  scope: 'tasks:account',
  max: 180,
  keyGenerator: userKey,
});

router.use(tasksLimiter, tasksAccountLimiter);

const TASK_SELECT = `
  SELECT t.id, t.title, t.type, t.due_date, t.priority, t.status, t.notes,
         t.completed_at, t.created_at, t.updated_at,
         c.id AS course_id, c.code AS course_code, c.name AS course_name, c.color AS course_color
  FROM tasks t
  JOIN courses c ON c.id = t.course_id AND c.user_id = t.user_id
`;

const selectTask = db.prepare(`${TASK_SELECT} WHERE t.user_id = ? AND t.id = ?`);

function formatTask(row) {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    due_date: row.due_date,
    priority: row.priority,
    status: row.status,
    notes: row.notes,
    completed_at: row.completed_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    course_id: row.course_id,
    course: {
      id: row.course_id,
      code: row.course_code,
      name: row.course_name,
      color: row.course_color,
    },
  };
}

function getTask(userId, id) {
  const row = selectTask.get(userId, id);
  return row ? formatTask(row) : null;
}

function ensureOwnedCourse(userId, courseId) {
  const row = db.prepare('SELECT id FROM courses WHERE id = ? AND user_id = ?').get(courseId, userId);
  if (!row) {
    throw new HttpError(400, 'Course not found');
  }
}

function singleQueryValue(req, name) {
  const raw = req.query[name];
  if (raw === undefined) return undefined;
  if (typeof raw !== 'string') throw new HttpError(400, `Invalid ${name} filter`);
  return raw;
}

router.get('/', (req, res) => {
  const where = ['t.user_id = ?'];
  const params = [req.user.id];

  const q = singleQueryValue(req, 'q');
  if (q !== undefined && q.trim() !== '') {
    const escaped = q.trim().replace(/[\\%_]/g, (ch) => `\\${ch}`);
    where.push("t.title LIKE ? ESCAPE '\\' COLLATE NOCASE");
    params.push(`%${escaped}%`);
  }

  const courseId = singleQueryValue(req, 'courseId');
  if (courseId !== undefined && courseId !== '') {
    if (!/^\d+$/.test(courseId) || Number(courseId) <= 0) {
      throw new HttpError(400, 'courseId must be a positive integer');
    }
    where.push('t.course_id = ?');
    params.push(Number(courseId));
  }

  const type = singleQueryValue(req, 'type');
  if (type !== undefined && type !== '') {
    if (!TASK_TYPES.includes(type)) {
      throw new HttpError(400, 'type must be one of: homework, lab, quiz, project');
    }
    where.push('t.type = ?');
    params.push(type);
  }

  const status = singleQueryValue(req, 'status');
  if (status !== undefined && status !== '') {
    if (!TASK_STATUSES.includes(status)) {
      throw new HttpError(400, 'status must be pending or done');
    }
    where.push('t.status = ?');
    params.push(status);
  }

  const priority = singleQueryValue(req, 'priority');
  if (priority !== undefined && priority !== '') {
    if (!TASK_PRIORITIES.includes(priority)) {
      throw new HttpError(400, 'priority must be one of: low, medium, high');
    }
    where.push('t.priority = ?');
    params.push(priority);
  }

  const rows = db
    .prepare(`${TASK_SELECT} WHERE ${where.join(' AND ')} ORDER BY t.due_date ASC, t.id ASC`)
    .all(...params);

  res.json({ tasks: rows.map(formatTask) });
});

router.get('/:id', (req, res) => {
  const id = parseId(req.params.id, 'task id');
  const task = getTask(req.user.id, id);
  if (!task) throw new HttpError(404, 'Task not found');
  res.json({ task });
});

router.post('/', (req, res) => {
  const data = validateTask(req.body);
  ensureOwnedCourse(req.user.id, data.course_id);

  const now = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO tasks
         (user_id, course_id, title, type, due_date, priority, status, notes, completed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      data.course_id,
      data.title,
      data.type,
      data.due_date,
      data.priority,
      data.status,
      data.notes,
      data.status === 'done' ? now : null,
      now,
      now
    );

  res.status(201).json({ task: getTask(req.user.id, Number(info.lastInsertRowid)) });
});

router.put('/:id', (req, res) => {
  const id = parseId(req.params.id, 'task id');
  const existing = getTask(req.user.id, id);
  if (!existing) throw new HttpError(404, 'Task not found');

  const data = validateTask(req.body, existing);
  ensureOwnedCourse(req.user.id, data.course_id);

  const now = new Date().toISOString();
  let completedAt = null;
  if (data.status === 'done') {
    completedAt = existing.status === 'done' ? existing.completed_at ?? now : now;
  }

  db.prepare(
    `UPDATE tasks
     SET course_id = ?, title = ?, type = ?, due_date = ?, priority = ?,
         status = ?, notes = ?, completed_at = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    data.course_id,
    data.title,
    data.type,
    data.due_date,
    data.priority,
    data.status,
    data.notes,
    completedAt,
    now,
    id,
    req.user.id
  );

  res.json({ task: getTask(req.user.id, id) });
});

router.patch('/:id/status', (req, res) => {
  const id = parseId(req.params.id, 'task id');
  const existing = getTask(req.user.id, id);
  if (!existing) throw new HttpError(404, 'Task not found');

  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
  if (!TASK_STATUSES.includes(body.status)) {
    throw new HttpError(400, 'Status must be pending or done');
  }

  const now = new Date().toISOString();
  let completedAt = null;
  if (body.status === 'done') {
    completedAt = existing.status === 'done' ? existing.completed_at ?? now : now;
  }

  db.prepare(
    'UPDATE tasks SET status = ?, completed_at = ?, updated_at = ? WHERE id = ? AND user_id = ?'
  ).run(body.status, completedAt, now, id, req.user.id);

  res.json({ task: getTask(req.user.id, id) });
});

router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id, 'task id');
  const info = db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(id, req.user.id);
  if (info.changes === 0) throw new HttpError(404, 'Task not found');
  res.json({ message: 'Task deleted' });
});

export default router;
