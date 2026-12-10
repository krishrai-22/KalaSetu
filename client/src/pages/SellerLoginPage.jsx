import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function SellerLoginPage() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  const [email, setEmail] = useState('meera@kalasetu.in');
  const [password, setPassword] = useState('password123');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await login(email.trim(), password);
      if (data.user.role !== 'seller') {
        logout();
        throw new Error('This account is registered as a Buyer. Please use Buyer Sign In.');
      }
      navigate('/seller-dashboard.html');
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface">
      <header className="w-full border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-gutter-lg py-gutter-md lg:px-gutter-xl">
          <Link to="/" className="inline-flex items-center gap-gutter-sm">
            <img src="/images/kalasetu-logo.png" alt="KalaSetu Studio" className="h-10 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-gutter-md">
            <Link to="/marketplace.html" className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary">
              Buyer Marketplace
            </Link>
            <Link to="/seller-landing.html" className="font-label text-label-lg text-light-primary hover:underline">
              Seller Info
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-gutter-lg py-gutter-xl">
        <div className="w-full max-w-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl shadow-sm">
          <header className="mb-gutter-lg flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">Seller Studio</span>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
              Sign in to your studio
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Manage your listings, orders, and 48-hour direct payouts.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface">Email Address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="studio@kalasetu.in"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </label>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="seller-password" className="font-label text-label-sm text-light-on-surface">
                  Password
                </label>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">Demo: password123</span>
              </div>
              <div className="relative">
                <input
                  id="seller-password"
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 pr-11 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {showPw ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-md bg-light-error-container p-gutter-md">
                <p className="font-body text-label-sm text-light-on-error-container">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-gutter-xs inline-flex w-full items-center justify-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3 text-light-on-primary transition-colors hover:bg-light-primary-container"
            >
              <span className="font-label text-label-lg">{submitting ? 'Signing in...' : 'Sign in to Studio'}</span>
              <span className="material-symbols-outlined text-body-lg">arrow_forward</span>
            </button>
          </form>

          <div className="mt-gutter-lg border-t border-light-outline-variant pt-gutter-md text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              New to KalaSetu?{' '}
              <Link to="/seller-register.html" className="font-label text-label-lg text-light-primary hover:underline">
                Register as a Seller
              </Link>
            </p>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-gutter-lg py-gutter-md lg:px-gutter-xl">
          <span className="font-body text-label-sm text-light-on-surface-variant">KalaSetu · 0% Commission Seller Studio</span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">Verified Artisans</span>
        </div>
      </footer>
    </div>
  );
}
