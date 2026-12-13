import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { errorMessage } from '../lib/format';

type LoginLocationState = {
  from?: string;
};

export function LoginPage() {
  const { isAuthenticated, login, logout } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const from = (location.state as LoginLocationState | null)?.from ?? '/';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const success = await login(username, password);
      if (success) {
        navigate(from, { replace: true });
      } else {
        setError('Wrong username or password.');
      }
    } catch (loginError) {
      setError(errorMessage(loginError));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await logout();
    notify('Signed out.', 'info');
    navigate('/');
  }

  if (isAuthenticated) {
    return (
      <div className="login-wrap">
        <div className="login-card login-card-signed-in">
          <h1>Signed in</h1>
          <p>You can create and update recipes and items.</p>
          <button
            type="button"
            className="button button-accent"
            onClick={() => void handleLogout()}
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Sign In</h1>

        {error && <div className="login-error">{error}</div>}

        <label className="field">
          <span>Username</span>
          <input
            className="input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
        </label>

        <label className="field">
          <span>Password</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        <button
          type="submit"
          className="button button-accent"
          disabled={busy}
        >
          {busy ? 'Signing in…' : 'Sign In'}
        </button>

        <p className="login-hint">
          Ask an administrator for the credentials configured in the backend.
        </p>
      </form>
    </div>
  );
}
