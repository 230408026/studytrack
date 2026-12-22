import { Router } from 'express';
import db from '../db.js';
import { rateLimit, userKey } from '../rateLimit.js';

const router = Router();
const statsLimiter = rateLimit({ scope: 'stats', max: 120 });
const statsAccountLimiter = rateLimit({
  scope: 'stats:account',
  max: 120,
  keyGenerator: userKey,
});

router.use(statsLimiter, statsAccountLimiter);

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(base, days) {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
}

function startOfLocalWeek(date) {
  const offset = (date.getDay() + 6) % 7; // Monday = 0
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset, 0, 0, 0, 0);
}

router.get('/', (req, res) => {
  const userId = req.user.id;

  const courses = db
    .prepare('SELECT id, code, name, color FROM courses WHERE user_id = ? ORDER BY code COLLATE NOCASE, id')
    .all(userId);
  const tasks = db
    .prepare('SELECT id, course_id, status, due_date, completed_at FROM tasks WHERE user_id = ?')
    .all(userId);

  const now = new Date();
  const today = localDateString(now);
  const inSevenDays = localDateString(addDays(now, 7));
  const weekStartIso = startOfLocalWeek(now).toISOString();

  let completed = 0;
  let pending = 0;
  let overdue = 0;
  let dueToday = 0;
  let next7Days = 0;
  let completedThisWeek = 0;

  const courseMap = new Map(
    courses.map((course) => [
      course.id,
      { ...course, total: 0, completed: 0, pending: 0, completionRate: 0 },
    ])
  );

  for (const task of tasks) {
    const bucket = courseMap.get(task.course_id);
    if (bucket) bucket.total += 1;

    if (task.status === 'done') {
      completed += 1;
      if (bucket) bucket.completed += 1;
      if (task.completed_at && task.completed_at >= weekStartIso) completedThisWeek += 1;
    } else {
      pending += 1;
      if (bucket) bucket.pending += 1;
      if (task.due_date < today) overdue += 1;
      else if (task.due_date === today) dueToday += 1;
      else if (task.due_date <= inSevenDays) next7Days += 1;
    }
  }

  const byCourse = [...courseMap.values()].map((course) => ({
    ...course,
    completionRate:
      course.total > 0 ? Math.round((course.completed / course.total) * 100) : 0,
  }));

  res.json({
    total: tasks.length,
    completed,
    pending,
    overdue,
    dueToday,
    next7Days,
    completedThisWeek,
    completionRate: tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0,
    byCourse,
  });
});

export default router;
