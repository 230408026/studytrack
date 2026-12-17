import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { coursesApi } from '../api/courses.js';
import { tasksApi } from '../api/tasks.js';
import EmptyState from '../components/EmptyState.jsx';
import TaskList from '../components/TaskList.jsx';

const EMPTY_FILTERS = {
  q: '',
  courseId: '',
  type: '',
  status: '',
  priority: '',
};

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [courses, setCourses] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    document.title = 'Tasks · StudyTrack';
    return () => {
      document.title = 'StudyTrack';
    };
  }, []);

  useEffect(() => {
    let active = true;
    coursesApi
      .list()
      .then((data) => {
        if (active) setCourses(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await tasksApi.list(filters);
        if (active) setTasks(data);
      } catch (err) {
        if (active) setError(err.message || 'Could not load tasks');
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters]);

  function setFilter(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
  }

  const hasFilters = Object.values(filters).some((value) => value !== '');

  async function handleToggle(task) {
    setActionError('');
    setBusyId(task.id);
    try {
      const nextStatus = task.status === 'done' ? 'pending' : 'done';
      const updated = await tasksApi.setStatus(task.id, nextStatus);
      if (filters.status && updated.status !== filters.status) {
        setTasks((prev) => prev.filter((item) => item.id !== task.id));
      } else {
        setTasks((prev) => prev.map((item) => (item.id === task.id ? updated : item)));
      }
    } catch (err) {
      setActionError(err.message || 'Could not update the task');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(task) {
    const confirmed = window.confirm(`Delete "${task.title}"?`);
    if (!confirmed) return;

    setActionError('');
    setBusyId(task.id);
    try {
      await tasksApi.remove(task.id);
      setTasks((prev) => prev.filter((item) => item.id !== task.id));
    } catch (err) {
      setActionError(err.message || 'Could not delete the task');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Tasks</h1>
          <p className="page-subtitle">Everything you need to finish, sorted by due date.</p>
        </div>
        <Link className="btn btn-primary" to="/tasks/new">
          Add task
        </Link>
      </header>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      {actionError && (
        <p className="alert alert-error" role="alert">
          {actionError}
        </p>
      )}

      <section className="panel filters-panel" aria-label="Task filters">
        <div className="filters">
          <div className="field">
            <label htmlFor="task-search">Search</label>
            <input
              id="task-search"
              type="search"
              className="input"
              placeholder="Search by title"
              value={filters.q}
              onChange={(event) => setFilter('q', event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-course">Course</label>
            <select
              id="filter-course"
              className="select"
              value={filters.courseId}
              onChange={(event) => setFilter('courseId', event.target.value)}
            >
              <option value="">All courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-type">Type</label>
            <select
              id="filter-type"
              className="select"
              value={filters.type}
              onChange={(event) => setFilter('type', event.target.value)}
            >
              <option value="">All types</option>
              <option value="homework">Homework</option>
              <option value="lab">Lab</option>
              <option value="quiz">Quiz</option>
              <option value="project">Project</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              className="select"
              value={filters.status}
              onChange={(event) => setFilter('status', event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-priority">Priority</label>
            <select
              id="filter-priority"
              className="select"
              value={filters.priority}
              onChange={(event) => setFilter('priority', event.target.value)}
            >
              <option value="">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-small clear-filters"
            onClick={clearFilters}
            disabled={!hasFilters}
          >
            Clear filters
          </button>
        </div>
      </section>

      <section className="panel" aria-labelledby="task-list-title">
        <div className="panel-header">
          <h2 className="panel-title" id="task-list-title">
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
          </h2>
          {loading && tasks.length > 0 && <span className="panel-note">Updating...</span>}
        </div>

        {loading && tasks.length === 0 ? <p className="loading-text">Loading tasks...</p> : null}

        {!loading && tasks.length === 0 ? (
          hasFilters ? (
            <EmptyState
              title="No tasks match these filters"
              action={
                <button type="button" className="btn btn-secondary btn-small" onClick={clearFilters}>
                  Clear filters
                </button>
              }
            >
              Try a different search or remove a filter.
            </EmptyState>
          ) : (
            <EmptyState
              title="No tasks yet"
              action={
                <Link className="btn btn-primary btn-small" to="/tasks/new">
                  Add your first task
                </Link>
              }
            >
              Add assignments, labs, quizzes and projects so they show up on your dashboard.
            </EmptyState>
          )
        ) : null}

        {tasks.length > 0 && (
          <TaskList tasks={tasks} onToggle={handleToggle} onDelete={handleDelete} busyId={busyId} />
        )}
      </section>
    </div>
  );
}
