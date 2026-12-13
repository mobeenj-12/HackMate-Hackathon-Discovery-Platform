import React, { useState } from 'react';
import { X, Lock, Mail, User as UserIcon, Sparkles, Eye, EyeOff, CheckCircle2, Circle } from 'lucide-react';
import { useAuth, DEMO_STUDENTS } from '../context/AuthContext';
import { validatePassword } from '../utils/passwordValidation';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'signin' | 'signup';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'signin',
}) => {
  const { loginWithPassword, signUpWithPassword, switchDemoStudent, isDemoMode } = useAuth();
  const [tab, setTab] = useState<'signin' | 'signup'>(defaultTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const passwordValidation = validatePassword(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (tab === 'signup' && !passwordValidation.isValid) {
      setError(passwordValidation.errorMessage);
      return;
    }

    setSubmitting(true);

    try {
      if (tab === 'signin') {
        await loginWithPassword(email, password);
      } else {
        await signUpWithPassword(email, password, fullName);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSelect = async (studentId: string) => {
    setError(null);
    setSubmitting(true);
    try {
      await switchDemoStudent(studentId);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to select demo persona.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {tab === 'signin' ? 'Welcome Back' : 'Create Student Account'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Access hackathon teams, save events, and submit opportunities.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Demo Fast Login Ribbon */}
        <div className="px-6 py-3.5 bg-gradient-to-r from-brand-50 to-indigo-50/60 border-b border-brand-100">
          <div className="flex items-center gap-1.5 text-xs font-bold text-brand-900 mb-2">
            <Sparkles className="w-4 h-4 text-brand-600" />
            <span>Instant Demo Switcher (1-Click Test Drive)</span>
          </div>
          <p className="text-[11px] text-brand-700/90 mb-2 leading-relaxed">
            Test team applications, skill matching, and leadership roles using pre-seeded student personas:
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {DEMO_STUDENTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleDemoSelect(s.id)}
                disabled={submitting}
                className="px-2 py-1.5 text-left rounded-lg bg-white border border-brand-200/80 hover:border-brand-500 hover:shadow-sm transition-all text-[11px]"
              >
                <div className="font-semibold text-slate-800 truncate">{s.name.split(' ')[0]}</div>
                <div className="text-[10px] text-slate-500 truncate">{s.role.split(' ')[0]}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 pt-4 flex border-b border-slate-200">
          <button
            onClick={() => { setTab('signin'); setError(null); }}
            className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition-colors ${
              tab === 'signin'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setTab('signup'); setError(null); }}
            className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition-colors ${
              tab === 'signup'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          {tab === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={tab === 'signup' ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-10 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-2 p-0.5 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {tab === 'signup' && (
              <div className="mt-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
                <p className="text-[11px] font-semibold text-slate-600 mb-1">
                  Password must contain:
                </p>
                {passwordValidation.checks.map((rule) => (
                  <div
                    key={rule.key}
                    className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                      rule.met ? 'text-emerald-700 font-medium' : 'text-slate-500'
                    }`}
                  >
                    {rule.met ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                    )}
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-md shadow-brand-500/20 transition-all disabled:opacity-50"
          >
            {submitting ? 'Please wait...' : tab === 'signin' ? 'Sign In' : 'Create Free Account'}
          </button>
        </form>
      </div>
    </div>
  );
};
