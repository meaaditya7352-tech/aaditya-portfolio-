import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { AdminAuthStatus } from '../../types/portfolio';
import { loginAdmin, setupAdminAccount } from '../../utils/api';
import {
  CornerWaveBottomRight,
  HeroWaveTopRight,
  SparkleStar,
} from '../Decorations';

interface AdminLoginProps {
  authStatus: AdminAuthStatus;
  onAuthenticated: (email: string) => void;
  onBackToSite: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  authStatus,
  onAuthenticated,
  onBackToSite,
}) => {
  const isSetup = authStatus.needsSetup;
  const [email, setEmail] = useState(authStatus.configuredEmailHint || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (isSetup) {
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid admin email address.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const result = isSetup
        ? await setupAdminAccount(email.trim(), password)
        : await loginAdmin(email.trim(), password);
      onAuthenticated(result.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F9FF] text-[#102D50] relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
      <HeroWaveTopRight className="pointer-events-none select-none fixed top-0 right-0 w-[45%] max-w-[460px] h-[42%] max-h-[300px] opacity-90" />
      <CornerWaveBottomRight className="pointer-events-none select-none fixed bottom-0 right-0 w-[34%] max-w-[320px] h-[28%] max-h-[180px] opacity-60" />
      <SparkleStar
        color="#082B55"
        className="pointer-events-none fixed left-[10%] top-[24%] w-6 h-6 animate-sparkle opacity-75"
      />

      <div className="relative z-10 w-full max-w-md">
        <button
          type="button"
          onClick={onBackToSite}
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#082B55] hover:text-[#064A91] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portfolio</span>
        </button>

        <div className="rounded-[28px] bg-white p-7 sm:p-9 shadow-[0_24px_60px_-22px_rgba(8,43,85,0.24)] border border-white">
          <div className="w-12 h-12 rounded-2xl bg-[#DCEBFF] text-[#082B55] flex items-center justify-center mb-5">
            {isSetup ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#082B55] tracking-tight">
            {isSetup ? 'Set Up Admin Access' : 'Admin Sign In'}
          </h1>
          <p className="mt-2 text-sm text-[#102D50]/72 leading-relaxed">
            {isSetup
              ? 'Create your authorized admin account once to lock and manage your portfolio projects.'
              : 'Sign in with your authorized admin credentials to upload, edit, and publish projects.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-[#082B55] mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required={isSetup}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F5F9FF] border border-[#082B55]/15 text-sm text-[#102D50] focus:outline-none focus:ring-2 focus:ring-[#064A91]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#082B55] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSetup ? 'At least 8 characters' : 'Enter your password'}
                  required
                  className="w-full pl-4 pr-11 py-2.5 rounded-xl bg-[#F5F9FF] border border-[#082B55]/15 text-sm text-[#102D50] focus:outline-none focus:ring-2 focus:ring-[#064A91]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#102D50]/60 hover:text-[#082B55]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSetup && (
              <div>
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-xs font-semibold text-[#082B55] mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-[#F5F9FF] border border-[#082B55]/15 text-sm text-[#102D50] focus:outline-none focus:ring-2 focus:ring-[#064A91]"
                />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-xl"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#082B55] text-white text-sm font-semibold hover:bg-[#064A91] disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Please wait...'
                : isSetup
                  ? 'Create Admin Account'
                  : 'Sign In to Dashboard'}
            </button>
          </form>

          {isSetup && (
            <p className="mt-5 text-[11px] text-[#102D50]/60 leading-relaxed text-center">
              Your password is hashed on the server and never stored in plain text or frontend code.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
