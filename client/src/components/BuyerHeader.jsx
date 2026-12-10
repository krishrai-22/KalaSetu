import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function BuyerHeader({ initialSearch = '', onSearchSubmit, searchPlaceholder = 'Search craftworks, styles, or artisans...' }) {
  const navigate = useNavigate();
  const { user, buyerCounts, syncBuyerHeader } = useAuth();
  const [query, setQuery] = useState(initialSearch);

  useEffect(() => {
    setQuery(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    syncBuyerHeader();
  }, [syncBuyerHeader]);

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = query.trim();
    if (onSearchSubmit) {
      onSearchSubmit(trimmed);
    } else {
      navigate(trimmed ? `/marketplace.html?search=${encodeURIComponent(trimmed)}` : '/marketplace.html');
    }
  }

  return (
    <header className="sticky top-0 z-30 w-full border-b border-light-outline-variant bg-light-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md lg:px-gutter-xl">
        <Link
          to="/marketplace.html"
          className="inline-flex items-center gap-gutter-sm rounded-sm shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <img src="/images/kalasetu-logo.png" alt="KalaSetu" className="h-10 w-auto object-contain" />
        </Link>

        <form onSubmit={handleSubmit} className="order-3 w-full lg:order-2 lg:flex-1 lg:max-w-lg">
          <div className="flex w-full items-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest pl-gutter-md pr-1.5 py-1.5 shadow-sm focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
            <span className="material-symbols-outlined text-title-lg text-light-on-surface-variant mr-gutter-sm" aria-hidden="true">
              search
            </span>
            <input
              id="buyer-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
            />
            <button
              type="submit"
              className="rounded-full bg-light-primary px-gutter-md py-1.5 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change shrink-0"
            >
              <span>Search</span>
            </button>
          </div>
        </form>

        <div className="order-2 flex items-center gap-gutter-xs sm:gap-gutter-sm lg:order-3">
          <Link
            to="/orders.html"
            className="inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-2 text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg text-light-on-surface" aria-hidden="true">
              local_shipping
            </span>
            <span className="hidden sm:inline font-label text-label-lg">Orders</span>
          </Link>

          <Link
            to="/wishlist.html"
            className="inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-2 text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
              favorite_border
            </span>
            <span className="hidden sm:inline font-label text-label-lg">Wishlist</span>
            <span id="wishlist-count" className="rounded-full bg-light-surface-container-high px-2 py-0.5 font-mono text-mono-sm text-light-on-surface tabular-nums">
              {buyerCounts.wishlist}
            </span>
          </Link>

          <Link
            to="/buyer-messages.html"
            className="inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-2 text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg text-light-secondary" aria-hidden="true">
              chat_bubble_outline
            </span>
            <span className="hidden sm:inline font-label text-label-lg">Messages</span>
            <span
              id="messages-count"
              className={`rounded-full px-2 py-0.5 font-mono text-mono-sm tabular-nums ${
                buyerCounts.hasNewReply
                  ? 'bg-light-tertiary text-light-on-tertiary'
                  : 'bg-light-surface-container-high text-light-on-surface'
              }`}
            >
              {buyerCounts.messages}
            </span>
          </Link>

          <Link
            to="/cart.html"
            className="inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-2 text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg text-light-on-surface" aria-hidden="true">
              shopping_bag
            </span>
            <span className="hidden sm:inline font-label text-label-lg">Cart</span>
            <span id="cart-count" className="rounded-full bg-light-primary px-2 py-0.5 font-mono text-mono-sm text-light-on-primary tabular-nums">
              {buyerCounts.cart}
            </span>
          </Link>

          <Link
            to="/buyer-login.html"
            id="header-auth-link"
            className="inline-flex items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-2 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span>{user && user.role === 'buyer' ? user.name.split(' ')[0] : 'Sign in'}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
