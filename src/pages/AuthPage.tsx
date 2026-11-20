import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import {
  loginWithEmail,
  registerWithEmail,
  resetPassword,
  signInWithGoogle,
} from '../services/authService';
import { UserRole } from '../types';

interface AuthPageProps {
  mode: 'login' | 'register' | 'forgot-password';
}

export function AuthPage({ mode }: AuthPageProps) {
  const [searchParams] = useSearchParams();
  const initialRole =
    searchParams.get('role') === 'store_owner' ? UserRole.STORE_OWNER : UserRole.CUSTOMER;

  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [role, setRole] = useState<UserRole.CUSTOMER | UserRole.STORE_OWNER>(initialRole);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const navigateAfterAuth = (userRole: UserRole) => {
    if (userRole === UserRole.SUPER_ADMIN) {
      navigate('/admin');
    } else if (userRole === UserRole.STORE_OWNER) {
      navigate('/dashboard');
    } else {
      navigate('/');
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      const profile = await signInWithGoogle(role);
      await refreshProfile();
      navigateAfterAuth(profile.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      if (mode === 'forgot-password') {
        await resetPassword(email);
        setResetSent(true);
      } else if (mode === 'register') {
        if (fullName.trim().length < 2) {
          throw new Error('Please enter your full name.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        const profile = await registerWithEmail({
          email,
          password,
          fullName,
          phone,
          role,
        });
        await refreshProfile();
        navigateAfterAuth(profile.role);
      } else {
        const profile = await loginWithEmail(email, password);
        await refreshProfile();
        navigateAfterAuth(profile.role);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('auth/operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not yet enabled in the Firebase Console Authentication -> Sign-in method tab. You can use Google Sign-In immediately or enable Email/Password in Firebase Console.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {mode === 'login'
              ? 'Sign in to Kundan Tech'
              : mode === 'register'
                ? 'Create your account'
                : 'Reset your password'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {mode === 'forgot-password'
              ? 'Enter your email address to receive a password reset link.'
              : 'Access your digital storefront, orders, or merchant workspace.'}
          </p>

          {error && (
            <div className="mt-4 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 leading-relaxed">
              {error}
            </div>
          )}

          {resetSent ? (
            <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800">
              Password reset link sent to <span className="font-medium">{email}</span>. Please check
              your inbox.
            </div>
          ) : (
            <>
              {mode !== 'forgot-password' && (
                <div className="mt-6 space-y-4">
                  {mode === 'register' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Account Type
                      </label>
                      <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
                        <button
                          type="button"
                          onClick={() => setRole(UserRole.STORE_OWNER)}
                          className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                            role === UserRole.STORE_OWNER
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Store Owner
                        </button>
                        <button
                          type="button"
                          onClick={() => setRole(UserRole.CUSTOMER)}
                          className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                            role === UserRole.CUSTOMER
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Customer
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogle()}
                    className="w-full py-2.5 px-4 border border-slate-300 bg-white text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
                  >
                    Continue with Google
                  </button>

                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-slate-200" />
                    <span className="shrink mx-3 text-xs text-slate-400">or with email</span>
                    <div className="flex-grow border-t border-slate-200" />
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Amitabh Kumar"
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Mobile Number
                      </label>
                      <input
                        type="tel"
                        maxLength={20}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={150}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                {mode !== 'forgot-password' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-slate-700">Password *</label>
                      {mode === 'login' && (
                        <Link
                          to="/forgot-password"
                          className="text-xs font-medium text-blue-900 hover:underline"
                        >
                          Forgot password?
                        </Link>
                      )}
                    </div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 disabled:opacity-50 transition-colors"
                >
                  {busy
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Sign In'
                      : mode === 'register'
                        ? 'Create Account'
                        : 'Send Reset Link'}
                </button>
              </form>
            </>
          )}

          <div className="mt-6 pt-5 border-t border-slate-200 text-center text-xs text-slate-600">
            {mode === 'login' ? (
              <>
                New to Kundan Tech Solutions?{' '}
                <Link to="/register" className="font-semibold text-blue-900 hover:underline">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-blue-900 hover:underline">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
