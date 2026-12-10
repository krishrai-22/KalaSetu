import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function BuyerLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextParam = searchParams.get('next');
  const { user, isLoggedIn, login, register, logout } = useAuth();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('aarav@example.com');
  const [password, setPassword] = useState('password123');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const signedInBuyer = isLoggedIn && user && user.role === 'buyer';

  function toggleMode() {
    setError('');
    const next = !isRegisterMode;
    setIsRegisterMode(next);
    if (next) {
      setEmail('');
      setPassword('');
    } else {
      setEmail('aarav@example.com');
      setPassword('password123');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegisterMode) {
        await register({ name: name.trim(), email: email.trim(), password, role: 'buyer' });
      } else {
        await login(email.trim(), password);
      }
      if (nextParam === 'cart') navigate('/cart.html');
      else if (nextParam === 'messages') navigate('/buyer-messages.html');
      else if (nextParam === 'wishlist') navigate('/wishlist.html');
      else navigate('/marketplace.html');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'KS';

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface">
      <header className="w-full border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-gutter-lg py-gutter-md lg:px-gutter-xl">
          <Link to="/marketplace.html" className="inline-flex items-center gap-gutter-sm rounded-sm">
            <img src="/images/kalasetu-logo.png" alt="KalaSetu" className="h-10 w-auto object-contain" />
          </Link>
          <Link to="/marketplace.html" className="font-label text-label-lg text-light-primary hover:underline">
            Back to Marketplace
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-gutter-lg py-gutter-xl">
        <div className="w-full max-w-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          {nextParam === 'cart' && !signedInBuyer && (
            <div className="flex items-start gap-gutter-sm rounded-md border border-light-primary/30 bg-light-surface-variant p-gutter-md">
              <span className="material-symbols-outlined text-title-lg text-light-primary shrink-0" aria-hidden="true">
                info
              </span>
              <p className="font-body text-label-sm text-light-on-surface">
                Please sign in as a collector to proceed to your cart and checkout.
              </p>
            </div>
          )}

          {!signedInBuyer ? (
            <section className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
                  Collector Account
                </span>
                <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                  {isRegisterMode ? 'Create Buyer Account' : 'Sign in to KalaSetu'}
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Access your saved wishlist, checkout your cart, and message artisans directly.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="buyer-email" className="font-label text-label-sm text-light-on-surface">
                    Email Address
                  </label>
                  <input
                    id="buyer-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="collector@example.com"
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                  />
                </div>

                {isRegisterMode && (
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="buyer-name" className="font-label text-label-sm text-light-on-surface">
                      Full Name
                    </label>
                    <input
                      id="buyer-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <label htmlFor="buyer-password" className="font-label text-label-sm text-light-on-surface">
                      Password
                    </label>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">Demo: password123</span>
                  </div>
                  <div className="relative">
                    <input
                      id="buyer-password"
                      type={showPw ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 pr-11 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    />
                    <button
                      type="button"
                      aria-label="Toggle password visibility"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-light-on-surface-variant hover:text-light-on-surface"
                    >
                      <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                        {showPw ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="rounded-md bg-light-error-container px-gutter-md py-2 font-body text-label-sm text-light-on-error-container">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-gutter-xs inline-flex w-full items-center justify-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3 text-light-on-primary transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-60"
                >
                  <span className="font-label text-label-lg">
                    {submitting ? 'Signing in...' : isRegisterMode ? 'Create Collector Account' : 'Sign in & Continue'}
                  </span>
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleMode}
                  className="font-label text-label-sm text-light-primary hover:underline text-center"
                >
                  {isRegisterMode ? 'Already have an account? Sign in' : 'New collector? Create an account'}
                </button>
              </form>

              <div className="border-t border-light-outline-variant pt-gutter-md flex items-center justify-between">
                <span className="font-body text-label-sm text-light-on-surface-variant">Selling crafts instead?</span>
                <Link to="/seller-login.html" className="font-label text-label-sm text-light-secondary hover:underline">
                  Seller Studio Login
                </Link>
              </div>
            </section>
          ) : (
            <section className="flex flex-col gap-gutter-lg">
              <div className="flex items-center gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-light-primary text-light-on-primary font-headline text-title-lg shrink-0">
                  <span>{initials}</span>
                </div>
                <div className="flex flex-col">
                  <h2 className="font-headline text-headline-md text-light-on-surface">{user.name}</h2>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">{user.email}</span>
                </div>
              </div>

              <p className="font-body text-body-md text-light-on-surface-variant">
                You are signed in as a verified collector. Your wishlist and cart are ready.
              </p>

              <div className="flex flex-col gap-gutter-sm">
                <Link
                  to="/cart.html"
                  className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    shopping_bag
                  </span>
                  <span>Continue to Cart</span>
                </Link>
                <Link
                  to="/wishlist.html"
                  className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
                >
                  <span className="material-symbols-outlined text-body-lg text-light-primary" aria-hidden="true">
                    favorite_border
                  </span>
                  <span>View Saved Wishlist</span>
                </Link>
              </div>

              <div className="border-t border-light-outline-variant pt-gutter-md">
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-full border border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-2.5 font-label text-label-lg text-light-error hover:bg-light-error-container transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    logout
                  </span>
                  <span>Sign out</span>
                </button>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
