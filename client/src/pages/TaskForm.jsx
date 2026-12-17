import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { coursesApi } from '../api/courses.js';
import { tasksApi } from '../api/tasks.js';
import EmptyState from '../components/EmptyState.jsx';
import { PRIORITY_LABELS, TASK_PRIORITIES, TASK_TYPES, TYPE_LABELS } from '../utils/format.js';
import { validateTaskForm } from '../utils/validation.js';

const EMPTY_FORM = {
  title: '',
  course_id: '',
  type: 'homework',
  due_date: '',
  priority: 'medium',
  notes: '',
};

export default function TaskForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [values, setValues] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = isEdit ? 'Edit task · StudyTrack' : 'Add task · StudyTrack';
    return () => {
      document.title = 'StudyTrack';
    };
  }, [isEdit]);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setLoadError('');
      setNotFound(false);
      try {
        const [courseList, task] = await Promise.all([
          coursesApi.list(),
          isEdit ? tasksApi.get(id) : Promise.resolve(null),
        ]);
        if (!active) return;

        setCourses(courseList);
        if (task) {
          setValues({
            title: task.title,
            course_id: String(task.course_id),
            type: task.type,
            due_date: task.due_date,
            priority: task.priority,
            notes: task.notes || '',
          });
        } else {
          setValues({
            ...EMPTY_FORM,
            course_id: courseList.length > 0 ? String(courseList[0].id) : '',
          });
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 404) setNotFound(true);
        else setLoadError(err.message || 'Could not load the task');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateTaskForm(values);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        title: values.title.trim(),
        course_id: Number(values.course_id),
        type: values.type,
        due_date: values.due_date,
        priority: values.priority,
        notes: values.notes.trim(),
      };
      if (isEdit) await tasksApi.update(id, payload);
      else await tasksApi.create(payload);
      navigate('/tasks');
    } catch (err) {
      setFormError(err.message || 'Could not save the task');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="page">
        <p className="loading-text">Loading...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="page">
        <header className="page-header">
          <div>
            <h1>Task not found</h1>
            <p className="page-subtitle">It may have been deleted already.</p>
          </div>
        </header>
        <Link className="btn btn-secondary" to="/tasks">
          Back to tasks
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="page">
        <p className="alert alert-error" role="alert">
          {loadError}
        </p>
        <Link className="btn btn-secondary" to="/tasks">
          Back to tasks
        </Link>
      </div>
    );
  }

  if (!isEdit && courses.length === 0) {
    return (
      <div className="page">
        <header className="page-header">
          <div>
            <h1>Add assignment</h1>
            <p className="page-subtitle">Keep it short. You can edit it later.</p>
          </div>
        </header>
        <div className="panel">
          <EmptyState
            title="Add a course first"
            action={
              <Link className="btn btn-primary btn-small" to="/courses">
                Go to courses
              </Link>
            }
          >
            Tasks belong to a course, so create one before adding your first task.
          </EmptyState>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{isEdit ? 'Edit assignment' : 'Add assignment'}</h1>
          <p className="page-subtitle">Keep it short. You can edit it later.</p>
        </div>
      </header>

      <section className="panel form-panel">
        {formError && (
          <p className="alert alert-error" role="alert">
            {formError}
          </p>
        )}

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="task-title">Title</label>
            <input
              id="task-title"
              name="title"
              type="text"
              className={`input${fieldErrors.title ? ' has-error' : ''}`}
              placeholder="e.g. Lab 9 – REST API"
              maxLength={120}
              value={values.title}
              onChange={handleChange}
              autoFocus
              aria-invalid={Boolean(fieldErrors.title)}
            />
            {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="task-course">Course</label>
              <select
                id="task-course"
                name="course_id"
                className={`select${fieldErrors.course_id ? ' has-error' : ''}`}
                value={values.course_id}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.course_id)}
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code} – {course.name}
                  </option>
                ))}
              </select>
              {fieldErrors.course_id && <p className="field-error">{fieldErrors.course_id}</p>}
            </div>

            <div className="field">
              <label htmlFor="task-type">Type</label>
              <select
                id="task-type"
                name="type"
                className="select"
                value={values.type}
                onChange={handleChange}
              >
                {TASK_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
              {fieldErrors.type && <p className="field-error">{fieldErrors.type}</p>}
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="task-due">Due date</label>
              <input
                id="task-due"
                name="due_date"
                type="date"
                className={`input${fieldErrors.due_date ? ' has-error' : ''}`}
                value={values.due_date}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.due_date)}
              />
              {fieldErrors.due_date && <p className="field-error">{fieldErrors.due_date}</p>}
            </div>

            <div className="field">
              <label htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                name="priority"
                className="select"
                value={values.priority}
                onChange={handleChange}
              >
                {TASK_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {PRIORITY_LABELS[priority]}
                  </option>
                ))}
              </select>
              {fieldErrors.priority && <p className="field-error">{fieldErrors.priority}</p>}
            </div>
          </div>

          <div className="field">
            <label htmlFor="task-notes">
              Notes <span className="label-optional">(optional)</span>
            </label>
            <textarea
              id="task-notes"
              name="notes"
              className={`textarea${fieldErrors.notes ? ' has-error' : ''}`}
              placeholder="Anything worth remembering: submission format, room number, links."
              maxLength={1000}
              value={values.notes}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.notes)}
            />
            <div className="field-foot">
              <span className="field-hint">{values.notes.length}/1000</span>
              {fieldErrors.notes && <p className="field-error">{fieldErrors.notes}</p>}
            </div>
          </div>

          <div className="form-actions">
            <Link className="btn btn-secondary" to="/tasks">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Save task'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
