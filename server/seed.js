import bcrypt from 'bcrypt';
import db from './src/db.js';
import { DB_FILE } from './src/config.js';

const DEMO_NAME = 'Demo Student';
const DEMO_EMAIL = 'demo@studytrack.app';
const DEMO_PASSWORD = 'demo1234';

function localDate(offsetDays = 0) {
  const base = new Date();
  const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const now = new Date().toISOString();
const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

const reset = db.transaction(() => {
  db.exec('DELETE FROM tasks; DELETE FROM courses; DELETE FROM users;');
  db.exec("DELETE FROM sqlite_sequence WHERE name IN ('users', 'courses', 'tasks');");
});
reset();

const insertUser = db.prepare(
  'INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)'
);
const userId = Number(
  insertUser.run(DEMO_NAME, DEMO_EMAIL, passwordHash, now).lastInsertRowid
);

const courseRows = [
  ['CMP301', 'Operating Systems', '#2563eb'],
  ['CMP305', 'Software Engineering', '#7c3aed'],
  ['CMP307', 'Database Management Systems', '#0891b2'],
  ['CMP309', 'Web Programming', '#059669'],
  ['CMP446', 'Management Information Systems', '#d97706'],
];

const courseIds = {};
const insertCourse = db.prepare(
  'INSERT INTO courses (user_id, code, name, color, created_at) VALUES (?, ?, ?, ?, ?)'
);
for (const [code, name, color] of courseRows) {
  courseIds[code] = Number(insertCourse.run(userId, code, name, color, now).lastInsertRowid);
}

const taskRows = [
  ['CMP301', 'OS Lab Report', 'lab', -2, 'high', 'pending', 'Finish the scheduling section before the lab hour.'],
  ['CMP307', 'ER Diagram Assignment', 'homework', -4, 'medium', 'done', ''],
  ['CMP309', 'REST API Lab', 'lab', -3, 'medium', 'done', ''],
  ['CMP305', 'Use Case Diagram', 'homework', -1, 'low', 'done', ''],
  ['CMP309', 'StudyTrack Final Project', 'project', 0, 'high', 'pending', 'README, seed data, and the demo flow.'],
  ['CMP307', 'Normalization Worksheet', 'homework', 0, 'medium', 'pending', '3NF examples.'],
  ['CMP309', 'Auth with JWT Quiz', 'quiz', 2, 'high', 'pending', 'Review middleware order.'],
  ['CMP301', 'Process Scheduling Exercises', 'homework', 3, 'medium', 'pending', ''],
  ['CMP446', 'Case Study Analysis', 'homework', 5, 'low', 'pending', 'Prepare 5 slides for the discussion.'],
  ['CMP305', 'Requirements Specification Draft', 'project', 6, 'high', 'pending', ''],
  ['CMP307', 'Indexing Notes Review', 'quiz', 9, 'low', 'pending', ''],
  ['CMP301', 'Final Exam Study Plan', 'quiz', 12, 'medium', 'pending', ''],
];

const insertTask = db.prepare(
  `INSERT INTO tasks
     (user_id, course_id, title, type, due_date, priority, status, notes, completed_at, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
for (const [code, title, type, offset, priority, status, notes] of taskRows) {
  insertTask.run(
    userId,
    courseIds[code],
    title,
    type,
    localDate(offset),
    priority,
    status,
    notes,
    status === 'done' ? now : null,
    now,
    now
  );
}

console.log(`Database seeded: ${DB_FILE}`);
console.log(`Demo account: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
console.log(`Inserted ${courseRows.length} courses and ${taskRows.length} tasks.`);
