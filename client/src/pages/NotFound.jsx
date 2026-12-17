import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NotFound() {
  const { user } = useAuth();

  return (
    <div className="not-found">
      <div className="panel not-found-card">
        <p className="not-found-code">404</p>
        <h1>Page not found</h1>
        <p className="page-subtitle">The page you are looking for does not exist or was moved.</p>
        <Link className="btn btn-primary" to={user ? '/dashboard' : '/login'}>
          {user ? 'Back to dashboard' : 'Go to login'}
        </Link>
      </div>
    </div>
  );
}
