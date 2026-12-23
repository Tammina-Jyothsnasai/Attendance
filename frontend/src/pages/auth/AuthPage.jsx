import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Info, ShieldCheck, UserCheck, GraduationCap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api, { extractError } from '../../api/client';
import { Button, Input } from '../../components/ui';
import AnimatedBackground from '../../components/ui/AnimatedBackground';
import PublicNavbar from '../../components/layout/PublicNavbar';

const ROLE_META = {
  ADMIN: { label: 'Admin', slug: 'admin', icon: ShieldCheck, color: 'text-[#1536A6] bg-blue-50' },
  TRAINER: { label: 'Trainer', slug: 'trainer', icon: UserCheck, color: 'text-[#0EA5B7] bg-cyan-50' },
  LEARNER: { label: 'Student', slug: 'student', icon: GraduationCap, color: 'text-[#EF5A45] bg-orange-50' },
};

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export default function AuthPage({ initialTab = 'login', rolePreset = 'LEARNER' }) {
  const { login, register, loginWithGoogle, logout, sessionExpired, setSessionExpired } = useAuth();
  const navigate = useNavigate();

  const effectiveRole = rolePreset;
  const meta = ROLE_META[effectiveRole] || ROLE_META.LEARNER;
  const RoleIcon = meta.icon;

  const [tab, setTab] = useState(initialTab);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Register form
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

  const [googleConfig, setGoogleConfig] = useState({ enabled: false, clientId: '' });
  const googleBtnRef = useRef(null);

  useEffect(() => {
    setTab(initialTab);
    setError('');
    setInfo('');
    setAdminCode('');
  }, [initialTab, rolePreset]);

  useEffect(() => {
    api
      .get('/auth/config')
      .then((res) => {
        if (res.data?.googleOAuthEnabled && res.data?.googleClientId) {
          setGoogleConfig({ enabled: true, clientId: res.data.googleClientId });
        } else {
          setGoogleConfig({ enabled: false, clientId: '' });
        }
      })
      .catch(() => setGoogleConfig({ enabled: false, clientId: '' }));
  }, []);

  const redirectForRole = (userRole) => {
    if (userRole === 'ADMIN') navigate('/admin');
    else if (userRole === 'TRAINER') navigate('/trainer');
    else navigate('/learner');
  };

  useEffect(() => {
    if (!googleConfig.enabled || !googleConfig.clientId || !googleBtnRef.current) return;

    const initGis = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleConfig.clientId,
        callback: async (response) => {
          setError('');
          setInfo('');
          setLoading(true);
          try {
            const targetRole = tab === 'register' && effectiveRole === 'TRAINER' ? 'TRAINER' : 'LEARNER';
            const expectedRole = tab === 'login' ? effectiveRole : targetRole;
            const u = await loginWithGoogle(response.credential, targetRole, rememberMe, expectedRole);
            if (tab === 'login' && u.role !== effectiveRole) {
              await logout();
              setError(`This Google account is registered as ${ROLE_META[u.role]?.label || u.role}. Please use the ${ROLE_META[u.role]?.label || u.role} Login portal.`);
              return;
            }
            redirectForRole(u.role);
          } catch (err) {
            setError(extractError(err, 'Google sign-in failed. Please try again.'));
          } finally {
            setLoading(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: googleBtnRef.current.offsetWidth || 360,
        text: 'continue_with',
        shape: 'rectangular',
      });
    };

    const existing = document.getElementById('google-gis-script');
    if (existing) {
      initGis();
      return;
    }
    const script = document.createElement('script');
    script.id = 'google-gis-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGis;
    document.body.appendChild(script);
  }, [googleConfig, tab, effectiveRole, rememberMe]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSessionExpired(false);

    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    try {
      const user = await login(loginEmail.trim(), loginPassword, rememberMe, effectiveRole);
      if (user.role !== effectiveRole) {
        await logout();
        const actualLabel = ROLE_META[user.role]?.label || user.role;
        setError(`This account belongs to the ${actualLabel} role. Please sign in through the ${actualLabel} Login portal.`);
        return;
      }
      redirectForRole(user.role);
    } catch (err) {
      setError(extractError(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(regEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!/^[+0-9\-\s()]{7,20}$/.test(mobileNumber.trim())) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (regPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }
    if (effectiveRole === 'ADMIN' && !adminCode.trim()) {
      setError('Admin Authorization Code is required to register as Admin.');
      return;
    }
    setLoading(true);
    try {
      const user = await register(
        {
          fullName: fullName.trim(),
          email: regEmail.trim(),
          mobileNumber: mobileNumber.trim(),
          password: regPassword,
          confirmPassword,
          role: effectiveRole,
          adminCode: effectiveRole === 'ADMIN' ? adminCode.trim() : undefined,
        },
        true
      );
      redirectForRole(user.role);
    } catch (err) {
      setError(extractError(err, 'Could not create account. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleUnconfiguredGoogleClick = () => {
    setError('');
    setInfo(
      'Google OAuth is not configured yet. Set your Google Cloud OAuth 2.0 Web Client ID in the GOOGLE_CLIENT_ID backend environment variable and restart the server to enable Google Sign-In.'
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />

      <div
        className="flex-1 w-full relative overflow-hidden flex items-center justify-center lg:justify-end px-4 sm:px-8 lg:pr-16 xl:pr-24 py-10"
        style={{
          background: 'linear-gradient(150deg, #0D1E75 0%, #1436A6 52%, #0E7C9B 100%)',
        }}
      >
        <div
          className="hidden lg:block absolute inset-0 bg-no-repeat pointer-events-none"
          style={{
            backgroundImage: 'url(/calibo-auth-bg.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'left center',
            imageRendering: 'auto',
          }}
        />
        <AnimatedBackground variant="auth" />
        <div className="relative z-10 w-full max-w-md flex flex-col items-center animate-calibo-fade-up">
          {/* Role pill switcher */}
          <div className="flex flex-wrap justify-center gap-2 mb-4">
          {tab === 'login' ? (
            <>
              <Link to="/login/admin" className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${effectiveRole === 'ADMIN' ? 'bg-white text-[#1536A6] shadow-sm' : 'bg-white/10 text-blue-100 hover:bg-white/20'}`}>Admin</Link>
              <Link to="/login/trainer" className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${effectiveRole === 'TRAINER' ? 'bg-white text-[#1536A6] shadow-sm' : 'bg-white/10 text-blue-100 hover:bg-white/20'}`}>Trainer</Link>
              <Link to="/login/student" className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${effectiveRole === 'LEARNER' ? 'bg-white text-[#1536A6] shadow-sm' : 'bg-white/10 text-blue-100 hover:bg-white/20'}`}>Student</Link>
            </>
          ) : (
            <>
              <Link to="/register/admin" className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${effectiveRole === 'ADMIN' ? 'bg-white text-[#1536A6] shadow-sm' : 'bg-white/10 text-blue-100 hover:bg-white/20'}`}>Admin Register</Link>
              <Link to="/register/trainer" className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${effectiveRole === 'TRAINER' ? 'bg-white text-[#1536A6] shadow-sm' : 'bg-white/10 text-blue-100 hover:bg-white/20'}`}>Trainer Register</Link>
              <Link to="/register/student" className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${effectiveRole === 'LEARNER' ? 'bg-white text-[#1536A6] shadow-sm' : 'bg-white/10 text-blue-100 hover:bg-white/20'}`}>Student Register</Link>
            </>
          )}
        </div>

          {/* Clean Solid White Auth Card */}
          <div className="w-full bg-white rounded-2xl shadow-[0_24px_60px_-18px_rgba(6,20,82,0.45)] border border-white/80 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.color}`}>
              <RoleIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[#0F1F4B]">
                {meta.label} {tab === 'login' ? 'Login' : 'Registration'}
              </h2>
              <p className="text-xs text-slate-500">Calibo AI Academy</p>
            </div>
          </div>

          {sessionExpired && tab === 'login' && (
            <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Your session expired. Please sign in again.</span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="mb-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
              <span className="leading-relaxed">{info}</span>
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                placeholder="name@calibo.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                autoComplete="email"
                required
              />

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">Password</label>
                  <Link to="/forgot-password" className="text-xs text-[#1536A6] hover:underline font-medium">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPass ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1536A6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1536A6]"
                    aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-[#1536A6] focus:ring-[#1536A6]"
                />
                <span>Remember me</span>
              </label>

              <Button type="submit" loading={loading} className="w-full !bg-[#1536A6] hover:!bg-[#0B1E6B]" size="lg">
                Login as {meta.label}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <Input
                label="Full Name"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="name@calibo.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <Input
                label="Phone Number"
                type="tel"
                placeholder="+91 98765 43210"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                autoComplete="tel"
                required
              />
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showRegPass ? 'text' : 'password'}
                    placeholder="Minimum 8 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1536A6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1536A6]"
                  >
                    {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <Input
                label="Confirm Password"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              {effectiveRole === 'ADMIN' && (
                <Input
                  label="Admin Authorization Code"
                  type="password"
                  placeholder="Enter Admin authorization code"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  required
                />
              )}

              <Button type="submit" loading={loading} className="w-full !bg-[#1536A6] hover:!bg-[#0B1E6B] mt-1" size="lg">
                Register as {meta.label}
              </Button>
            </form>
          )}

          {effectiveRole !== 'ADMIN' && (
            <>
              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">or</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {googleConfig.enabled ? (
                <div ref={googleBtnRef} className="w-full flex justify-center min-h-[40px]" />
              ) : (
                <button
                  type="button"
                  onClick={handleUnconfiguredGoogleClick}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors"
                >
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </button>
              )}
            </>
          )}

          <p className="text-center text-xs text-slate-600 mt-5">
            {tab === 'login' ? (
              <>
                Don&apos;t have a {meta.label.toLowerCase()} account?{' '}
                <Link to={`/register/${meta.slug}`} className="text-[#1536A6] font-semibold hover:underline">
                  Register
                </Link>
              </>
            ) : (
              <>
                Already have a {meta.label.toLowerCase()} account?{' '}
                <Link to={`/login/${meta.slug}`} className="text-[#1536A6] font-semibold hover:underline">
                  Login
                </Link>
              </>
            )}
          </p>
          </div>
        </div>
      </div>
    </div>
  );
}
