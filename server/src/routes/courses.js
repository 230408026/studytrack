import { Router } from 'express';
import db from '../db.js';
import { HttpError } from '../errors.js';
import { rateLimit, userKey } from '../rateLimit.js';
import { parseId, validateCourse } from '../validate.js';

const router = Router();
const coursesLimiter = rateLimit({ scope: 'courses', max: 120 });
const coursesAccountLimiter = rateLimit({
  scope: 'courses:account',
  max: 120,
  keyGenerator: userKey,
});

router.use(coursesLimiter, coursesAccountLimiter);

const selectCourse = db.prepare(`
  SELECT c.id, c.code, c.name, c.color, c.created_at,
         COUNT(t.id) AS total_tasks,
         COALESCE(SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END), 0) AS open_tasks
  FROM courses c
  LEFT JOIN tasks t ON t.course_id = c.id AND t.user_id = c.user_id
  WHERE c.user_id = ? AND c.id = ?
  GROUP BY c.id
`);

const selectCourses = db.prepare(`
  SELECT c.id, c.code, c.name, c.color, c.created_at,
         COUNT(t.id) AS total_tasks,
         COALESCE(SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END), 0) AS open_tasks
  FROM courses c
  LEFT JOIN tasks t ON t.course_id = c.id AND t.user_id = c.user_id
  WHERE c.user_id = ?
  GROUP BY c.id
  ORDER BY c.code COLLATE NOCASE, c.id
`);

function getCourse(userId, id) {
  return selectCourse.get(userId, id) || null;
}

router.get('/', (req, res) => {
  res.json({ courses: selectCourses.all(req.user.id) });
});

router.post('/', (req, res) => {
  const { code, name, color } = validateCourse(req.body);

  const info = db
    .prepare('INSERT INTO courses (user_id, code, name, color) VALUES (?, ?, ?, ?)')
    .run(req.user.id, code, name, color);

  res.status(201).json({ course: getCourse(req.user.id, Number(info.lastInsertRowid)) });
});

router.put('/:id', (req, res) => {
  const id = parseId(req.params.id, 'course id');
  const { code, name, color } = validateCourse(req.body);

  const info = db
    .prepare('UPDATE courses SET code = ?, name = ?, color = ? WHERE id = ? AND user_id = ?')
    .run(code, name, color, id, req.user.id);

  if (info.changes === 0) {
    throw new HttpError(404, 'Course not found');
  }

  res.json({ course: getCourse(req.user.id, id) });
});

router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id, 'course id');

  const info = db.prepare('DELETE FROM courses WHERE id = ? AND user_id = ?').run(id, req.user.id);
  if (info.changes === 0) {
    throw new HttpError(404, 'Course not found');
  }

  res.json({ message: 'Course deleted' });
});

export default router;
