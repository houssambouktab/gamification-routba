import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye, EyeOff, Zap, Mail, Lock, User,
  CheckCircle2, Clock, ArrowRight
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuthStore } from '../store/useAuthStore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import SplashScreen from '../components/ui/SplashScreen';


type Tab = 'signin' | 'register';
type RegisterStep = 'form' | 'submitted';

// Demo accounts shortcut
const DEMO_ACCOUNTS = [
  { email: 'admin@app.com',    role: 'Admin',    color: 'text-[#4cd7f6]' },
  { email: 'manager@app.com',  role: 'Manager',  color: 'text-[#d2bbff]' },
  { email: 'user@app.com', role: 'User', color: 'text-[#ffb95f]' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, login, register, isLoading, isAuthenticated, isInitialized } = useAuthStore();

  // Show splash only once per session
  const [showSplash, setShowSplash] = useState(() => {
    return !sessionStorage.getItem('routba_splash_seen');
  });

  const handleSplashFinished = () => {
    sessionStorage.setItem('routba_splash_seen', '1');
    setShowSplash(false);
  };

  useEffect(() => {
    if (isInitialized && isAuthenticated && user) {
      if (user.role === 'admin') navigate('/admin', { replace: true });
      else if (user.role === 'manager') navigate('/manager', { replace: true });
      else navigate('/dashboard', { replace: true });
    }
  }, [isInitialized, isAuthenticated, user, navigate]);

  const [tab, setTab] = useState<Tab>('signin');
  const [registerStep, setRegisterStep] = useState<RegisterStep>('form');
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');

  const [regData, setRegData] = useState({ name: '', email: '', role: 'user' as 'manager' | 'user', password: '', confirmPassword: '' });
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [regError, setRegError] = useState('');

  const fillDemo = (email: string) => {
    setLoginData({ email, password: '' });
    setLoginError('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const { error } = await login(loginData.email, loginData.password);
    if (error === 'NOT_APPROVED') { setIsPending(true); return; }
    if (error) { setLoginError(error); return; }
    // Navigation is handled by useEffect when user state updates
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrors({});
    setRegError('');
    const errs: Record<string, string> = {};
    if (!regData.name.trim()) errs.name = 'Name is required';
    if (!regData.email.trim()) errs.email = 'Email is required';
    if (regData.password.length < 8) errs.password = 'Min 8 characters';
    if (regData.password !== regData.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (Object.keys(errs).length) { setRegErrors(errs); return; }

    const { error } = await register({
      name: regData.name,
      email: regData.email,
      role: regData.role,
      password: regData.password,
    });
    if (error) { setRegError(error); return; }
    setRegisterStep('submitted');
  };

  const switchTab = (t: Tab) => {
    setTab(t);
    setIsPending(false);
    setLoginError('');
    setRegErrors({});
    setRegError('');
    setRegisterStep('form');
  };

  return (
    <>
      {showSplash && <SplashScreen onFinished={handleSplashFinished} />}

      <AnimatePresence>
        {!showSplash && (
          <motion.div
            key="login-page"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="min-h-screen flex items-center justify-center bg-[var(--app-background)] relative overflow-hidden p-4"
          >
            {/* Ambient glows */}
            <div className="absolute -top-48 -left-48 w-[600px] h-[600px] bg-[#4cd7f6]/5 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] bg-[#6001d1]/6 rounded-full blur-3xl pointer-events-none" />

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="w-full max-w-sm relative z-10"
            >
              {/* Logo */}
              <div className="flex items-center justify-center gap-3 mb-8">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#4cd7f6] to-[#0891b2] flex items-center justify-center shadow-lg shadow-cyan-500/25">
                  <Zap size={18} className="text-[#001f26] fill-current" />
                </div>
                <div>
                  <span className="text-base font-bold text-[var(--app-text)]">Routba</span>
                  <p className="text-[9px] text-[var(--app-text-muted)] uppercase tracking-[0.2em]">Technical Observatory</p>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex bg-[var(--app-surface-overlay)] p-1 rounded-[14px] border border-[var(--app-border)] mb-6">
                {(['signin', 'register'] as Tab[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => switchTab(t)}
                    className={cn(
                      'flex-1 py-2 text-[12px] font-semibold rounded-xl transition-all duration-200',
                      tab === t
                        ? 'bg-[var(--app-surface-elevated)] text-[var(--brand)] shadow-sm border border-[var(--app-border-strong)]'
                        : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                    )}
                  >
                    {t === 'signin' ? 'Sign In' : 'Request Access'}
                  </button>
                ))}
              </div>

              {/* Demo quick-fill chips (sign in tab only) */}
              <AnimatePresence>
                {tab === 'signin' && !isPending && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4"
                  >
                    <p className="text-[9px] text-[#3d494c] uppercase tracking-widest mb-2">Quick sign in as:</p>
                    <div className="flex gap-1.5 flex-wrap">
                      {DEMO_ACCOUNTS.map((a) => (
                        <button
                          key={a.email}
                          onClick={() => fillDemo(a.email)}
                          className={cn(
                            'px-2.5 py-1 rounded-md text-[10px] font-semibold border transition-colors',
                            'border-[#1e1f26] bg-[#191b22] hover:border-[#3d494c]',
                            a.color
                          )}
                        >
                          {a.role}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Form content */}
              <AnimatePresence mode="wait">
                {tab === 'signin' ? (
                  <motion.div key="signin" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.15 }}>
                    {isPending ? (
                      <div className="bg-[#1e1f26] rounded-xl p-6 border border-[#3d494c]/30 text-center space-y-4">
                        <div className="w-12 h-12 rounded-full bg-[#ffb95f]/15 flex items-center justify-center mx-auto">
                          <Clock size={22} className="text-[#ffb95f]" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-[#e2e2eb]">Pending Approval</h3>
                          <p className="text-xs text-[#869397] mt-1.5">Your account is awaiting admin review. You'll be notified once approved.</p>
                        </div>
                        <div className="bg-[#0c0e14] rounded-lg px-4 py-2">
                          <span className="text-[10px] text-[#ffb95f] uppercase tracking-widest">Status: Queued for Review</span>
                        </div>
                        <button onClick={() => setIsPending(false)} className="text-xs text-[#4cd7f6] hover:underline">← Back to sign in</button>
                      </div>
                    ) : (
                      <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                          <h2 className="text-base font-bold text-[#e2e2eb]">Sign In</h2>
                          <p className="text-xs text-[#869397] mt-1">Enter your credentials to access the observatory.</p>
                        </div>

                        <Input label="Email Address" type="email" placeholder="you@routba.dev" value={loginData.email}
                          onChange={(e) => setLoginData((d) => ({ ...d, email: e.target.value }))}
                          leftIcon={<Mail size={13} />} required />

                        <Input label="Password" type={showPassword ? 'text' : 'password'} placeholder="••••••••"
                          value={loginData.password}
                          onChange={(e) => setLoginData((d) => ({ ...d, password: e.target.value }))}
                          leftIcon={<Lock size={13} />}
                          rightIcon={<button type="button" onClick={() => setShowPassword((s) => !s)}>{showPassword ? <EyeOff size={13} /> : <Eye size={13} />}</button>}
                          required />

                        {loginError && (
                          <div className="bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2 text-xs text-red-400">
                            {loginError}
                          </div>
                        )}

                        <Button type="submit" className="w-full" isLoading={isLoading} size="lg">
                          Access Observatory <ArrowRight size={14} />
                        </Button>

                        <p className="text-center text-xs text-[#869397]">
                          New here?{' '}
                          <button type="button" onClick={() => switchTab('register')} className="text-[#4cd7f6] hover:underline">
                            Request Access
                          </button>
                        </p>
                      </form>
                    )}
                  </motion.div>
                ) : (
                  <motion.div key="register" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.15 }}>
                    {registerStep === 'submitted' ? (
                      <div className="bg-[#1e1f26] rounded-xl p-6 border border-[#3d494c]/30 text-center space-y-4">
                        <div className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto">
                          <CheckCircle2 size={22} className="text-emerald-400" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-[#e2e2eb]">Request Submitted</h3>
                          <p className="text-xs text-[#869397] mt-1.5">An admin will review and approve your account.</p>
                        </div>
                        <div className="bg-[#0c0e14] rounded-lg px-4 py-2">
                          <span className="text-[10px] text-emerald-400 uppercase tracking-widest">Status: Queued</span>
                        </div>
                        <button onClick={() => switchTab('signin')} className="text-xs text-[#4cd7f6] hover:underline">← Back to sign in</button>
                      </div>
                    ) : (
                      <form onSubmit={handleRegister} className="space-y-4">
                        <div>
                          <h2 className="text-base font-bold text-[#e2e2eb]">Request Access</h2>
                          <p className="text-xs text-[#869397] mt-1">Join the Technical Observatory.</p>
                        </div>

                        <Input label="Full Name" placeholder="Alex Rivera" value={regData.name}
                          onChange={(e) => setRegData((d) => ({ ...d, name: e.target.value }))}
                          leftIcon={<User size={13} />} error={regErrors.name} required />

                        <Input label="Work Email" type="email" placeholder="you@org.io" value={regData.email}
                          onChange={(e) => setRegData((d) => ({ ...d, email: e.target.value }))}
                          leftIcon={<Mail size={13} />} error={regErrors.email} required />

                        <div>
                          <p className="text-xs font-medium text-[var(--app-text-subtle)] uppercase tracking-wider mb-2">Role</p>
                          <div className="grid grid-cols-2 gap-2">
                            {([
                              { value: 'manager', label: 'Manager' },
                              { value: 'user', label: 'User' },
                            ] as const).map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => setRegData((d) => ({ ...d, role: opt.value }))}
                                className={cn(
                                  'rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                                  regData.role === opt.value
                                    ? 'bg-[#4cd7f6]/12 border-[#4cd7f6]/45 text-[#4cd7f6]'
                                    : 'bg-[var(--app-surface-overlay)] border-[var(--app-border)] text-[var(--app-text-muted)] hover:bg-[var(--app-surface-raised)] hover:text-[var(--app-text)]'
                                )}
                                aria-pressed={regData.role === opt.value}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <Input label="Password" type={showPassword ? 'text' : 'password'} placeholder="Min 8 characters"
                          value={regData.password}
                          onChange={(e) => setRegData((d) => ({ ...d, password: e.target.value }))}
                          leftIcon={<Lock size={13} />}
                          rightIcon={<button type="button" onClick={() => setShowPassword((s) => !s)}>{showPassword ? <EyeOff size={13} /> : <Eye size={13} />}</button>}
                          error={regErrors.password} required />

                        <Input label="Confirm Password" type="password" placeholder="Repeat password"
                          value={regData.confirmPassword}
                          onChange={(e) => setRegData((d) => ({ ...d, confirmPassword: e.target.value }))}
                          leftIcon={<Lock size={13} />} error={regErrors.confirmPassword} required />

                        {regError && (
                          <div className="bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2 text-xs text-red-400">{regError}</div>
                        )}

                        <Button type="submit" className="w-full" isLoading={isLoading} size="lg">
                          Submit Request <ArrowRight size={14} />
                        </Button>

                        <p className="text-center text-xs text-[#869397]">
                          Already registered?{' '}
                          <button type="button" onClick={() => switchTab('signin')} className="text-[#4cd7f6] hover:underline">Sign in</button>
                        </p>
                      </form>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
