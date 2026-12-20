import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';

export default function LoginPage() {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const redirectParam = searchParams.get('redirect') || location.state?.from || '';
  const noticeMsg = location.state?.notice || '';

  const [activeTab, setActiveTab] = useState('login'); // 'login' | 'signup' | 'forgot'

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loginErrors, setLoginErrors] = useState({ email: '', password: '' });
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Sign up state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [signupErrors, setSignupErrors] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: ''
  });
  const [signupSubmitting, setSignupSubmitting] = useState(false);

  // Password reset state
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetStep, setResetStep] = useState(1); // 1 = request code, 2 = verify & reset
  const [resetStatusMsg, setResetStatusMsg] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);

  const resolveDestination = (userRole) => {
    if (redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')) {
      return redirectParam;
    }
    return userRole === 'admin' ? '/admin' : '/';
  };

  const performLogin = async (emailVal, passwordVal, rememberVal = rememberMe) => {
    setLoginErrors({ email: '', password: '' });

    if (!emailVal.trim()) {
      setLoginErrors({ email: 'Please enter your email.', password: '' });
      return;
    }
    if (!passwordVal) {
      setLoginErrors({ email: '', password: 'Please enter your password.' });
      return;
    }

    setLoginSubmitting(true);
    try {
      const data = await login(emailVal.trim(), passwordVal, rememberVal);
      navigate(resolveDestination(data?.user?.role), { replace: true });
    } catch (err) {
      const msg = err.message || 'Login failed.';
      if (msg.toLowerCase().includes('email')) {
        setLoginErrors({ email: msg, password: '' });
      } else {
        setLoginErrors({ email: '', password: msg });
      }
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    performLogin(loginEmail, loginPassword, rememberMe);
  };

  const handleDemoLogin = (emailVal) => {
    setLoginEmail(emailVal);
    setLoginPassword('password123');
    performLogin(emailVal, 'password123', true);
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      agreeTerms: ''
    };
    let hasErr = false;

    if (!signupName.trim()) {
      nextErrors.name = 'Full name is required.';
      hasErr = true;
    }
    if (!signupEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signupEmail.trim())) {
      nextErrors.email = 'A valid email address is required.';
      hasErr = true;
    }
    if (!signupPassword || signupPassword.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
      hasErr = true;
    }
    if (signupConfirmPassword !== signupPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
      hasErr = true;
    }
    if (!agreeTerms) {
      nextErrors.agreeTerms = 'You must agree to the Terms of Service to continue.';
      hasErr = true;
    }

    setSignupErrors(nextErrors);
    if (hasErr) return;

    setSignupSubmitting(true);
    try {
      const data = await register(signupName.trim(), signupEmail.trim(), signupPassword);
      navigate(resolveDestination(data?.user?.role), { replace: true });
    } catch (err) {
      const msg = err.message || 'Sign up failed.';
      if (msg.toLowerCase().includes('password')) {
        setSignupErrors((prev) => ({ ...prev, password: msg }));
      } else {
        setSignupErrors((prev) => ({ ...prev, email: msg }));
      }
    } finally {
      setSignupSubmitting(false);
    }
  };

  const handleRequestResetCode = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetStatusMsg('');

    if (!resetEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) {
      setResetError('Please enter a valid email address.');
      return;
    }

    setResetSubmitting(true);
    try {
      const data = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: resetEmail.trim() }
      });
      const devHint = data.devResetCode ? ` (Local dev code: ${data.devResetCode})` : '';
      setResetStatusMsg(`${data.message}${devHint}`);
      setResetStep(2);
    } catch (err) {
      setResetError(err.message || 'Could not request reset code.');
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleCompleteReset = async (e) => {
    e.preventDefault();
    setResetError('');

    if (!resetCode.trim()) {
      setResetError('Enter the 6-digit reset code.');
      return;
    }
    if (!resetNewPassword || resetNewPassword.length < 8) {
      setResetError('New password must be at least 8 characters.');
      return;
    }

    setResetSubmitting(true);
    try {
      const data = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: {
          email: resetEmail.trim(),
          code: resetCode.trim(),
          newPassword: resetNewPassword
        }
      });
      showToast(data.message || 'Password reset! Please log in.', 'success');
      setLoginEmail(resetEmail.trim());
      setLoginPassword('');
      setResetStep(1);
      setResetCode('');
      setResetNewPassword('');
      setResetStatusMsg('');
      setActiveTab('login');
    } catch (err) {
      setResetError(err.message || 'Password reset failed.');
    } finally {
      setResetSubmitting(false);
    }
  };

  return (
    <div className="auth-screen" id="authScreen">
      <ThemeToggle className="theme-toggle--floating" id="themeToggleAuth" />

      <div className="auth-card">
        <BrandLogo to="/" className="auth-logo" />

        {noticeMsg && <div className="auth-notice">{noticeMsg}</div>}

        {activeTab !== 'forgot' && (
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${activeTab === 'login' ? 'auth-tab--active' : ''}`}
              id="loginTab"
              onClick={() => setActiveTab('login')}
            >
              Log In
            </button>
            <button
              type="button"
              className={`auth-tab ${activeTab === 'signup' ? 'auth-tab--active' : ''}`}
              id="signupTab"
              onClick={() => setActiveTab('signup')}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Log In Form */}
        <form
          className={`auth-form ${activeTab === 'login' ? 'auth-form--active' : ''}`}
          id="loginForm"
          noValidate
          onSubmit={handleLoginSubmit}
        >
          <p className="auth-intro">Welcome back! Log in to find or post your next home.</p>

          <div className="form-group">
            <label htmlFor="loginEmail">Email</label>
            <input
              type="email"
              id="loginEmail"
              placeholder="you@email.com"
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
            />
            <span className="form-error" id="loginEmailError">
              {loginErrors.email}
            </span>
          </div>

          <div className="form-group">
            <label htmlFor="loginPassword">Password</label>
            <input
              type="password"
              id="loginPassword"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
            />
            <span className="form-error" id="loginPasswordError">
              {loginErrors.password}
            </span>
          </div>

          <div className="auth-row">
            <label className="auth-checkbox">
              <input
                type="checkbox"
                id="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>
            <a
              href="#forgot"
              className="auth-link"
              onClick={(e) => {
                e.preventDefault();
                setResetEmail(loginEmail);
                setResetError('');
                setResetStatusMsg('');
                setResetStep(1);
                setActiveTab('forgot');
              }}
            >
              Forgot password?
            </a>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loginSubmitting}>
            {loginSubmitting ? 'Logging in...' : 'Log In'}
          </button>

          <div
            style={{
              marginTop: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--color-gray-200)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem'
            }}
          >
            <button
              type="button"
              className="btn btn-outline btn-full"
              id="demoLoginBtn"
              style={{ fontSize: '0.8125rem', padding: '0.625rem' }}
              disabled={loginSubmitting}
              onClick={() => handleDemoLogin('john.doe@email.com')}
            >
              ⚡ Quick Demo Log In (John Doe - User)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-full"
              id="amarnathDemoLoginBtn"
              style={{ fontSize: '0.8125rem', padding: '0.625rem' }}
              disabled={loginSubmitting}
              onClick={() => handleDemoLogin('amarnathpandey093@gmail.com')}
            >
              👤 Log In as Amarnath Pandey
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-full"
              id="adminDemoLoginBtn"
              style={{ fontSize: '0.8125rem', padding: '0.625rem' }}
              disabled={loginSubmitting}
              onClick={() => handleDemoLogin('admin@roomiefind.com')}
            >
              🛡️ Log In as Admin (Admin Dashboard)
            </button>
          </div>

          <p className="auth-switch">
            Don&apos;t have an account?{' '}
            <a
              href="#signup"
              className="auth-link"
              id="switchToSignup"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('signup');
              }}
            >
              Sign up
            </a>
          </p>
        </form>

        {/* Sign Up Form */}
        <form
          className={`auth-form ${activeTab === 'signup' ? 'auth-form--active' : ''}`}
          id="signupForm"
          noValidate
          onSubmit={handleSignupSubmit}
        >
          <p className="auth-intro">Create an account to start browsing rooms and flatmates.</p>

          <div className="form-group">
            <label htmlFor="signupName">Full Name</label>
            <input
              type="text"
              id="signupName"
              placeholder="Jane Doe"
              autoComplete="name"
              value={signupName}
              onChange={(e) => setSignupName(e.target.value)}
            />
            <span className="form-error" id="signupNameError">
              {signupErrors.name}
            </span>
          </div>

          <div className="form-group">
            <label htmlFor="signupEmail">Email</label>
            <input
              type="email"
              id="signupEmail"
              placeholder="you@email.com"
              autoComplete="email"
              value={signupEmail}
              onChange={(e) => setSignupEmail(e.target.value)}
            />
            <span className="form-error" id="signupEmailError">
              {signupErrors.email}
            </span>
          </div>

          <div className="form-group">
            <label htmlFor="signupPassword">Password</label>
            <input
              type="password"
              id="signupPassword"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              value={signupPassword}
              onChange={(e) => setSignupPassword(e.target.value)}
            />
            <span className="form-error" id="signupPasswordError">
              {signupErrors.password}
            </span>
          </div>

          <div className="form-group">
            <label htmlFor="signupConfirmPassword">Confirm Password</label>
            <input
              type="password"
              id="signupConfirmPassword"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              value={signupConfirmPassword}
              onChange={(e) => setSignupConfirmPassword(e.target.value)}
            />
            <span className="form-error" id="signupConfirmPasswordError">
              {signupErrors.confirmPassword}
            </span>
          </div>

          <label className="auth-checkbox auth-checkbox--terms">
            <input
              type="checkbox"
              id="agreeTerms"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
            />
            I agree to the Terms of Service and Privacy Policy
          </label>
          <span className="form-error" id="agreeTermsError">
            {signupErrors.agreeTerms}
          </span>

          <button type="submit" className="btn btn-primary btn-full" disabled={signupSubmitting}>
            {signupSubmitting ? 'Creating account...' : 'Create Account'}
          </button>

          <p className="auth-switch">
            Already have an account?{' '}
            <a
              href="#login"
              className="auth-link"
              id="switchToLogin"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('login');
              }}
            >
              Log in
            </a>
          </p>
        </form>

        {/* Forgot / Reset Password Form */}
        {activeTab === 'forgot' && (
          <form
            className="auth-form auth-form--active"
            id="forgotPasswordForm"
            noValidate
            onSubmit={resetStep === 1 ? handleRequestResetCode : handleCompleteReset}
          >
            <p className="auth-intro">Reset your RoomieFind account password.</p>

            {resetStatusMsg && <div className="auth-notice">{resetStatusMsg}</div>}

            <div className="form-group">
              <label htmlFor="resetEmail">Account Email</label>
              <input
                type="email"
                id="resetEmail"
                placeholder="you@email.com"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                disabled={resetStep === 2}
              />
            </div>

            {resetStep === 2 && (
              <>
                <div className="form-group">
                  <label htmlFor="resetCode">6-Digit Reset Code</label>
                  <input
                    type="text"
                    id="resetCode"
                    placeholder="Enter 6-digit code"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="resetNewPassword">New Password</label>
                  <input
                    type="password"
                    id="resetNewPassword"
                    placeholder="At least 8 characters"
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                  />
                </div>
              </>
            )}

            {resetError && <span className="form-error">{resetError}</span>}

            <button type="submit" className="btn btn-primary btn-full" disabled={resetSubmitting}>
              {resetSubmitting
                ? 'Submitting...'
                : resetStep === 1
                ? 'Get Reset Code'
                : 'Reset Password'}
            </button>

            <p className="auth-switch">
              Remembered your password?{' '}
              <a
                href="#login"
                className="auth-link"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab('login');
                }}
              >
                Back to Log in
              </a>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
