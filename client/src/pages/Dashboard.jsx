import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { statsApi } from '../api/stats.js';
import { tasksApi } from '../api/tasks.js';
import ProgressBar from '../components/ProgressBar.jsx';
import TaskList from '../components/TaskList.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, pendingTasks] = await Promise.all([
        statsApi.get(),
        tasksApi.list({ status: 'pending' }),
      ]);
      setStats(statsData);
      setUpcoming(pendingTasks.slice(0, 6));
    } catch (err) {
      setError(err.message || 'Could not load the dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Dashboard · StudyTrack';
    load();
    return () => {
      document.title = 'StudyTrack';
    };
  }, [load]);

  async function handleToggle(task) {
    setActionError('');
    setBusyId(task.id);
    try {
      await tasksApi.setStatus(task.id, task.status === 'done' ? 'pending' : 'done');
      await load();
    } catch (err) {
      setActionError(err.message || 'Could not update the task');
    } finally {
      setBusyId(null);
    }
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Hi, {firstName}</h1>
          <p className="page-subtitle">This week at a glance</p>
        </div>
        <Link className="btn btn-primary" to="/tasks/new">
          Add task
        </Link>
      </header>

      {error && (
        <div className="alert alert-error alert-row" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={load}>
            Retry
          </button>
        </div>
      )}

      {loading && !stats ? (
        <p className="loading-text">Loading dashboard...</p>
      ) : stats ? (
        <>
          <section className="stat-grid" aria-label="Weekly summary">
            <div className="panel stat-card">
              <span className="stat-label">Due today</span>
              <span className="stat-value">{stats.dueToday}</span>
            </div>
            <div className="panel stat-card">
              <span className="stat-label">Next 7 days</span>
              <span className="stat-value">{stats.next7Days}</span>
            </div>
            <div className={`panel stat-card${stats.overdue > 0 ? ' tone-red' : ''}`}>
              <span className="stat-label">Overdue</span>
              <span className="stat-value">{stats.overdue}</span>
            </div>
            <div className="panel stat-card tone-green">
              <span className="stat-label">Completed this week</span>
              <span className="stat-value">{stats.completedThisWeek}</span>
            </div>
          </section>

          <div className="dashboard-grid">
            <section className="panel" aria-labelledby="upcoming-title">
              <div className="panel-header">
                <h2 className="panel-title" id="upcoming-title">
                  Upcoming assignments
                </h2>
                <Link to="/tasks" className="text-link">
                  View all
                </Link>
              </div>

              {actionError && (
                <p className="alert alert-error" role="alert">
                  {actionError}
                </p>
              )}

              {upcoming.length === 0 ? (
                <EmptyState
                  title="Nothing due soon"
                  action={
                    <Link className="btn btn-primary btn-small" to="/tasks/new">
                      Add a task
                    </Link>
                  }
                >
                  Your pending tasks will show up here.
                </EmptyState>
              ) : (
                <TaskList tasks={upcoming} onToggle={handleToggle} busyId={busyId} />
              )}
            </section>

            <section className="panel" aria-labelledby="progress-title">
              <div className="panel-header">
                <h2 className="panel-title" id="progress-title">
                  Overall progress
                </h2>
              </div>

              <p className="progress-big">{stats.completionRate}%</p>
              <p className="panel-note">
                {stats.completed} of {stats.total} tasks completed
              </p>
              <ProgressBar value={stats.completionRate} label="Overall completion" />

              <dl className="mini-stats">
                <div>
                  <dt>Pending</dt>
                  <dd>{stats.pending}</dd>
                </div>
                <div>
                  <dt>Completed</dt>
                  <dd>{stats.completed}</dd>
                </div>
                <div>
                  <dt>Overdue</dt>
                  <dd>{stats.overdue}</dd>
                </div>
              </dl>

              <div className="quick-links">
                <Link className="btn btn-secondary btn-small" to="/courses">
                  Manage courses
                </Link>
                <Link className="btn btn-secondary btn-small" to="/statistics">
                  View statistics
                </Link>
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
