import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getInitials } from '../utils/format';
import BrandLogo from './BrandLogo';
import ThemeToggle from './ThemeToggle';

export default function Header({ onOpenSaved, onOpenProfile, onPostRoomClick }) {
  const { user, stats, isAuthenticated, isAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuWrapperRef = useRef(null);

  const initials = getInitials(user?.name);
  const isHomePage = location.pathname === '/';

  useEffect(() => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuWrapperRef.current && !menuWrapperRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('click', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('click', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handlePostClick = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (!isAuthenticated) {
      showToast('Please log in to post a room listing.', 'error');
      navigate('/login?redirect=/#list', {
        state: {
          from: '/#list',
          notice: 'Please log in or create an account to post your room.'
        }
      });
      return;
    }

    if (onPostRoomClick) {
      onPostRoomClick();
    } else if (isHomePage) {
      const listEl = document.getElementById('list');
      if (listEl) listEl.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/#list');
    }
  };

  return (
    <header className="site-header">
      <div className="container container--7xl site-header__inner">
        <BrandLogo to="/" />

        <nav className="nav-links">
          {isHomePage ? (
            <>
              <a href="#explore">Explore Rooms</a>
              <a href="#how-it-works">How It Works</a>
              <a href="#list" onClick={handlePostClick}>
                List Your Space
              </a>
            </>
          ) : (
            <>
              <Link to="/#explore">Explore Rooms</Link>
              <Link to="/#list" onClick={handlePostClick}>
                List Your Space
              </Link>
            </>
          )}

          {isAuthenticated && (
            <>
              <Link
                to="/dashboard"
                className={location.pathname === '/dashboard' ? 'nav-link--active' : ''}
              >
                User Dashboard
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className={location.pathname === '/admin' ? 'nav-link--active' : ''}
                >
                  Admin Dashboard
                </Link>
              )}
              {onOpenSaved && (
                <a
                  href="#saved"
                  className="nav-saved"
                  id="openSavedBtn"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenSaved();
                  }}
                >
                  <svg fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                  Saved (<span id="savedCountBadge">{stats?.savedCount ?? 0}</span>)
                </a>
              )}
            </>
          )}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-post"
            id="headerPostRoomBtn"
            onClick={handlePostClick}
          >
            Post a Room
          </button>

          <ThemeToggle id="themeToggle" />

          {!isAuthenticated ? (
            <Link
              to="/login"
              className="btn btn-primary"
              id="headerLoginBtn"
              style={{ padding: '0.625rem 1.125rem', fontSize: '0.875rem' }}
            >
              Log In
            </Link>
          ) : (
            <div className="user-menu-wrapper" ref={menuWrapperRef}>
              <button
                className="user-menu"
                id="userMenuButton"
                type="button"
                aria-haspopup="true"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen((prev) => !prev)}
              >
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <div className="avatar" id="navUserAvatar">
                  {initials}
                </div>
              </button>

              <div className={`user-dropdown ${dropdownOpen ? 'user-dropdown--open' : ''}`} id="userDropdown">
                <div className="user-dropdown__header">
                  <div className="avatar avatar--lg" id="dropdownUserAvatar">
                    {initials}
                  </div>
                  <div>
                    <p className="user-dropdown__name" id="dropdownUserName">
                      {user?.name || 'User'}
                    </p>
                    <p className="user-dropdown__email" id="dropdownUserEmail">
                      {user?.email || 'user@email.com'}
                    </p>
                  </div>
                </div>
                <div className="user-dropdown__divider" />

                <Link
                  to="/dashboard"
                  className="user-dropdown__item"
                  onClick={() => setDropdownOpen(false)}
                >
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                    />
                  </svg>
                  User Dashboard
                </Link>

                {isAdmin && (
                  <Link
                    to="/admin"
                    className="user-dropdown__item"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                      />
                    </svg>
                    Admin Dashboard
                  </Link>
                )}

                {onOpenProfile && (
                  <a
                    href="#profile"
                    className="user-dropdown__item"
                    id="openProfileLink"
                    onClick={(e) => {
                      e.preventDefault();
                      setDropdownOpen(false);
                      onOpenProfile();
                    }}
                  >
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                    Quick Profile &amp; Tours
                  </a>
                )}

                {onOpenSaved && (
                  <a
                    href="#saved"
                    className="user-dropdown__item"
                    id="openSavedDropdownLink"
                    onClick={(e) => {
                      e.preventDefault();
                      setDropdownOpen(false);
                      onOpenSaved();
                    }}
                  >
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                      />
                    </svg>
                    Saved Rooms
                  </a>
                )}

                <div className="user-dropdown__divider" />
                <a
                  href="#logout"
                  className="user-dropdown__item user-dropdown__item--danger"
                  id="logoutLink"
                  onClick={(e) => {
                    e.preventDefault();
                    setDropdownOpen(false);
                    logout();
                    navigate('/');
                  }}
                >
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                  Log out
                </a>
              </div>
            </div>
          )}

          <button
            type="button"
            className="mobile-nav-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="mobile-nav-drawer container container--7xl">
          {isHomePage ? (
            <>
              <a href="#explore" onClick={() => setMobileMenuOpen(false)}>Explore Rooms</a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
            </>
          ) : (
            <Link to="/#explore" onClick={() => setMobileMenuOpen(false)}>Explore Rooms</Link>
          )}
          <a href="#list" onClick={handlePostClick}>
            Post a Room
          </a>
          {isAuthenticated && (
            <>
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                User Dashboard
              </Link>
              {isAdmin && (
                <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                  Admin Dashboard
                </Link>
              )}
              {onOpenSaved && (
                <a
                  href="#saved"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileMenuOpen(false);
                    onOpenSaved();
                  }}
                >
                  Saved ({stats?.savedCount ?? 0})
                </a>
              )}
            </>
          )}
        </div>
      )}
    </header>
  );
}
