export default function CourseTag({ course }) {
  if (!course) return null;
  const color = /^#[0-9a-fA-F]{6}$/.test(course.color || '') ? course.color : '#2563eb';

  return (
    <span className="course-tag" style={{ backgroundColor: `${color}1f` }} title={course.name}>
      <span className="course-dot" style={{ backgroundColor: color }} />
      {course.code}
    </span>
  );
}
