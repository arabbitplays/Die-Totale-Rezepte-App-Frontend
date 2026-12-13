import { useEffect, useMemo, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { useTheme } from '../theme/ThemeProvider';
import { Icon } from './Icon';
import { useRecipeList } from './RecipeListProvider';

export function Layout() {
  const { isAuthenticated, logout } = useAuth();
  const { names, loading, error } = useRecipeList();
  const { theme, toggleTheme } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const filteredNames = useMemo(() => {
    const query = filter.trim().toLowerCase();
    if (!query) {
      return names;
    }
    return names.filter((name) => name.toLowerCase().includes(query));
  }, [filter, names]);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-cluster">
          <button
            type="button"
            className="icon-button drawer-toggle"
            aria-label="Toggle recipe menu"
            onClick={() => setDrawerOpen((open) => !open)}
          >
            <Icon name="menu" />
          </button>

          <Link
            to="/"
            className="icon-button"
            aria-label="Shopping list"
            title="Shopping list"
          >
            <Icon name="list" />
          </Link>

          <Link
            to="/recipe-creator"
            className={`icon-button${isAuthenticated ? '' : ' is-disabled'}`}
            aria-label="Recipe creator"
            aria-disabled={!isAuthenticated}
            title={
              isAuthenticated
                ? 'Recipe creator'
                : 'Sign in to create recipes'
            }
            onClick={(event) => {
              if (!isAuthenticated) {
                event.preventDefault();
              }
            }}
          >
            <Icon name="edit" />
          </Link>
        </div>

        <Link to="/" className="brand">
          <Icon name="book" size={22} />
          <span>Die Totale Rezepte App</span>
        </Link>

        <div className="header-cluster header-cluster-end">
          <button
            type="button"
            className="icon-button"
            aria-label={
              theme === 'dark'
                ? 'Switch to light mode'
                : 'Switch to dark mode'
            }
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            onClick={toggleTheme}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              className="header-link"
              onClick={() => void handleLogout()}
            >
              <Icon name="logout" size={18} />
              <span>Sign Out</span>
            </button>
          ) : (
            <Link to="/sign-in" className="header-link">
              Sign In
            </Link>
          )}
        </div>
      </header>

      <div className="app-body">
        <aside className={`sidebar${drawerOpen ? ' is-open' : ''}`}>
          <div className="sidebar-header">Recipes</div>

          <div className="search-field">
            <Icon name="search" size={18} />
            <input
              className="input"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Search recipes"
              aria-label="Search recipes"
            />
          </div>

          <nav className="recipe-nav" aria-label="Recipes">
            {loading && <p className="muted sidebar-note">Loading recipes…</p>}
            {error && (
              <p className="error-text sidebar-note">Could not load recipes.</p>
            )}
            {!loading && !error && filteredNames.length === 0 && (
              <p className="muted sidebar-note">No recipes found.</p>
            )}
            {filteredNames.map((name) => (
              <NavLink
                key={name}
                to={`/recipes/${encodeURIComponent(name)}`}
                className={({ isActive }) =>
                  `recipe-link${isActive ? ' is-active' : ''}`
                }
                onClick={() => setDrawerOpen(false)}
              >
                {name}
              </NavLink>
            ))}
          </nav>
        </aside>

        {drawerOpen && (
          <button
            type="button"
            className="sidebar-overlay"
            aria-label="Close recipe menu"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
