import { useCallback, useEffect, useState } from 'react';
import { coursesApi } from '../api/courses.js';
import EmptyState from '../components/EmptyState.jsx';
import { validateCourseForm } from '../utils/validation.js';

const COLORS = [
  '#2563eb',
  '#7c3aed',
  '#0891b2',
  '#059669',
  '#d97706',
  '#dc2626',
  '#db2777',
  '#475569',
];

const EMPTY_FORM = { code: '', name: '', color: COLORS[0] };

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [values, setValues] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setCourses(await coursesApi.list());
    } catch (err) {
      setError(err.message || 'Could not load courses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Courses · StudyTrack';
    load();
    return () => {
      document.title = 'StudyTrack';
    };
  }, [load]);

  function openCreate() {
    setEditingId(null);
    setValues(EMPTY_FORM);
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(course) {
    setEditingId(course.id);
    setValues({ code: course.code, name: course.name, color: course.color });
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setValues(EMPTY_FORM);
    setFieldErrors({});
    setFormError('');
  }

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
    const nextErrors = validateCourseForm(values);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        color: values.color,
      };
      if (editingId) await coursesApi.update(editingId, payload);
      else await coursesApi.create(payload);
      closeForm();
      await load();
    } catch (err) {
      setFormError(err.message || 'Could not save the course');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(course) {
    const taskNote =
      course.total_tasks > 0
        ? `\n\nThis also deletes its ${course.total_tasks} task${course.total_tasks === 1 ? '' : 's'}.`
        : '';
    const confirmed = window.confirm(`Delete ${course.code} — ${course.name}?${taskNote}`);
    if (!confirmed) return;

    setDeletingId(course.id);
    setActionError('');
    try {
      await coursesApi.remove(course.id);
      if (editingId === course.id) closeForm();
      await load();
    } catch (err) {
      setActionError(err.message || 'Could not delete the course');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Courses</h1>
          <p className="page-subtitle">The courses you are tracking this term.</p>
        </div>
        {!formOpen && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Add course
          </button>
        )}
      </header>

      {error && (
        <div className="alert alert-error alert-row" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={load}>
            Retry
          </button>
        </div>
      )}
      {actionError && (
        <p className="alert alert-error" role="alert">
          {actionError}
        </p>
      )}

      {formOpen && (
        <section className="panel form-panel" aria-labelledby="course-form-title">
          <div className="panel-header">
            <h2 className="panel-title" id="course-form-title">
              {editingId ? 'Edit course' : 'Add course'}
            </h2>
          </div>

          {formError && (
            <p className="alert alert-error" role="alert">
              {formError}
            </p>
          )}

          <form className="form-grid" onSubmit={handleSubmit} noValidate>
            <div className="form-row">
              <div className="field">
                <label htmlFor="course-code">Course code</label>
                <input
                  id="course-code"
                  name="code"
                  type="text"
                  className={`input${fieldErrors.code ? ' has-error' : ''}`}
                  placeholder="CMP309"
                  maxLength={16}
                  value={values.code}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.code)}
                />
                {fieldErrors.code && <p className="field-error">{fieldErrors.code}</p>}
              </div>

              <div className="field">
                <label htmlFor="course-name">Course name</label>
                <input
                  id="course-name"
                  name="name"
                  type="text"
                  className={`input${fieldErrors.name ? ' has-error' : ''}`}
                  placeholder="Web Programming"
                  maxLength={100}
                  value={values.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.name)}
                />
                {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
              </div>
            </div>

            <div className="field">
              <label htmlFor="course-color">Color</label>
              <div className="color-row">
                <input
                  id="course-color"
                  name="color"
                  type="color"
                  className="color-input"
                  value={values.color}
                  onChange={handleChange}
                />
                {COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`swatch${values.color.toLowerCase() === color ? ' selected' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setValues((prev) => ({ ...prev, color }))}
                    aria-label={`Use color ${color}`}
                    title={color}
                  />
                ))}
                <span className="color-value">{values.color}</span>
              </div>
              {fieldErrors.color && <p className="field-error">{fieldErrors.color}</p>}
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add course'}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading && courses.length === 0 ? <p className="loading-text">Loading courses...</p> : null}

      {!loading && !error && courses.length === 0 && !formOpen ? (
        <EmptyState
          title="No courses yet"
          action={
            <button type="button" className="btn btn-primary btn-small" onClick={openCreate}>
              Add your first course
            </button>
          }
        >
          Add the courses you take this term, then attach tasks to them.
        </EmptyState>
      ) : null}

      {courses.length > 0 && (
        <div className="course-grid">
          {courses.map((course) => (
            <article
              key={course.id}
              className="panel course-card"
              style={{ borderTopColor: course.color }}
            >
              <div className="course-card-head">
                <span className="course-code">{course.code}</span>
                <span className="course-counts">
                  {course.open_tasks} open · {course.total_tasks} total
                </span>
              </div>
              <h2 className="course-name">{course.name}</h2>
              <div className="task-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-small"
                  onClick={() => openEdit(course)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-small"
                  onClick={() => handleDelete(course)}
                  disabled={deletingId === course.id}
                >
                  {deletingId === course.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
