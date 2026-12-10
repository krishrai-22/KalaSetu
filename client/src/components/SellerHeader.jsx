import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function SellerHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, sellerMeta, syncSellerHeader, logout } = useAuth();

  useEffect(() => {
    syncSellerHeader();
  }, [syncSellerHeader, location.pathname]);

  const navItems = [
    { to: '/seller-dashboard.html', icon: 'dashboard', label: 'Overview' },
    { to: '/seller-listings.html', icon: 'inventory_2', label: 'Listings', count: sellerMeta.listings, countId: 'nav-listings-count' },
    { to: '/seller-orders.html', icon: 'local_shipping', label: 'Orders', count: sellerMeta.orders, countId: 'nav-orders-count' },
    { to: '/seller-requests.html', icon: 'forum', label: 'Requests', count: sellerMeta.requests, countId: 'nav-requests-count' },
    { to: '/seller-payouts.html', icon: 'account_balance_wallet', label: 'Payouts' },
    { to: '/seller-profile.html', icon: 'storefront', label: 'Profile' }
  ];

  function handleSignOut(e) {
    e.preventDefault();
    logout();
    navigate('/seller-login.html');
  }

  return (
    <header className="sticky top-0 z-30 w-full border-b border-light-outline-variant bg-light-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md lg:px-gutter-xl">
        <Link
          to="/seller-dashboard.html"
          className="inline-flex items-center gap-gutter-sm rounded-sm shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <img src="/images/kalasetu-logo.png" alt="KalaSetu Studio" className="h-10 w-auto object-contain" />
        </Link>

        <nav aria-label="Seller Studio Navigation" className="order-3 flex w-full items-center gap-gutter-xs overflow-x-auto pb-1 lg:order-2 lg:w-auto lg:pb-0">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-2 transition-colors duration-state-change shrink-0 ${
                  active
                    ? 'bg-light-surface-variant text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="font-label text-label-lg">{item.label}</span>
                {item.count !== undefined && (
                  <span
                    id={item.countId}
                    className="font-mono text-mono-sm tabular-nums rounded-full bg-light-surface-container-high px-1.5 py-0.5 text-light-on-surface"
                  >
                    {item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="group relative order-2 lg:order-3">
          <button
            type="button"
            aria-label="Studio account menu"
            className="flex items-center gap-gutter-sm rounded-full p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <img
              id="menu-seller-avatar"
              src={sellerMeta.avatarUrl}
              alt={user?.name || 'Seller'}
              className="h-9 w-9 rounded-full object-cover border border-light-outline-variant shrink-0"
            />
          </button>
          <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity duration-state-change absolute right-0 top-full pt-gutter-xs z-40 w-52">
            <div className="flex flex-col gap-gutter-xs rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-sm shadow-md">
              <div className="border-b border-light-outline-variant px-gutter-sm pb-gutter-xs">
                <p id="menu-seller-name" className="font-label text-label-lg text-light-on-surface">
                  {user?.name || 'Meera Devi'}
                </p>
                <p id="menu-studio-name" className="font-body text-label-sm text-light-on-surface-variant">
                  {sellerMeta.studioName}
                </p>
              </div>
              <a
                href="/seller-login.html"
                onClick={handleSignOut}
                className="inline-flex items-center gap-gutter-sm rounded-md px-gutter-sm py-2 font-label text-label-sm text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  logout
                </span>
                <span>Sign out</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
