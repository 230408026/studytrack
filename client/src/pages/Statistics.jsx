import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { statsApi } from '../api/stats.js';
import CourseTag from '../components/CourseTag.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ProgressBar from '../components/ProgressBar.jsx';

export default function Statistics() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStats(await statsApi.get());
    } catch (err) {
      setError(err.message || 'Could not load statistics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Statistics · StudyTrack';
    load();
    return () => {
      document.title = 'StudyTrack';
    };
  }, [load]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Statistics</h1>
          <p className="page-subtitle">How much is done, and where the work is piling up.</p>
        </div>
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
        <p className="loading-text">Loading statistics...</p>
      ) : stats && stats.total === 0 ? (
        <div className="panel">
          <EmptyState
            title="No data yet"
            action={
              <Link className="btn btn-primary btn-small" to="/tasks/new">
                Add a task
              </Link>
            }
          >
            Add a few courses and tasks, then come back here for the numbers.
          </EmptyState>
        </div>
      ) : stats ? (
        <>
          <section className="stat-grid" aria-label="Task totals">
            <div className="panel stat-card">
              <span className="stat-label">Total tasks</span>
              <span className="stat-value">{stats.total}</span>
            </div>
            <div className="panel stat-card tone-green">
              <span className="stat-label">Completed</span>
              <span className="stat-value">{stats.completed}</span>
            </div>
            <div className="panel stat-card">
              <span className="stat-label">Pending</span>
              <span className="stat-value">{stats.pending}</span>
            </div>
            <div className={`panel stat-card${stats.overdue > 0 ? ' tone-red' : ''}`}>
              <span className="stat-label">Overdue</span>
              <span className="stat-value">{stats.overdue}</span>
            </div>
          </section>

          <div className="dashboard-grid">
            <section className="panel" aria-labelledby="by-course-title">
              <div className="panel-header">
                <h2 className="panel-title" id="by-course-title">
                  Completion by course
                </h2>
              </div>

              {stats.byCourse.length === 0 ? (
                <EmptyState
                  title="No courses yet"
                  action={
                    <Link className="btn btn-primary btn-small" to="/courses">
                      Add a course
                    </Link>
                  }
                >
                  Percentage per course appears once courses exist.
                </EmptyState>
              ) : (
                <div className="course-stats">
                  {stats.byCourse.map((course) => (
                    <div key={course.id} className="course-stat">
                      <div className="course-stat-head">
                        <div className="course-stat-name">
                          <CourseTag course={course} />
                          <span>{course.name}</span>
                        </div>
                        <span className="course-stat-count">
                          {course.completed}/{course.total} done · {course.pending} pending
                        </span>
                      </div>
                      <div className="course-stat-bar">
                        <ProgressBar
                          value={course.completionRate}
                          color={course.color}
                          label={`${course.code} completion`}
                        />
                        <span className="course-stat-percent">{course.completionRate}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="panel" aria-labelledby="overview-title">
              <div className="panel-header">
                <h2 className="panel-title" id="overview-title">
                  Overview
                </h2>
              </div>

              <p className="progress-big">{stats.completionRate}%</p>
              <p className="panel-note">of all tasks are completed</p>
              <ProgressBar value={stats.completionRate} label="Overall completion" />

              <dl className="mini-stats">
                <div>
                  <dt>Due today</dt>
                  <dd>{stats.dueToday}</dd>
                </div>
                <div>
                  <dt>Next 7 days</dt>
                  <dd>{stats.next7Days}</dd>
                </div>
                <div>
                  <dt>Done this week</dt>
                  <dd>{stats.completedThisWeek}</dd>
                </div>
              </dl>

              <div className="quick-links">
                <Link className="btn btn-secondary btn-small" to="/dashboard">
                  Back to dashboard
                </Link>
                <Link className="btn btn-secondary btn-small" to="/tasks">
                  Open tasks
                </Link>
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
