import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SellerHeader from '../components/SellerHeader';

const STATUS_LABELS = {
  confirmed: 'Confirmed',
  ready_for_pickup: 'Ready for Pickup',
  in_transit: 'In Transit',
  delivered: 'Delivered'
};

export default function SellerDashboardPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, syncSellerHeader } = useAuth();
  const [stats, setStats] = useState({});
  const [profile, setProfile] = useState({});
  const [orders, setOrders] = useState([]);
  const [listings, setListings] = useState([]);

  useEffect(() => {
    if (!isLoggedIn || user?.role !== 'seller') {
      navigate('/seller-login.html');
      return;
    }
    async function load() {
      try {
        const [dash, ordersRes, listingsRes] = await Promise.all([
          syncSellerHeader(),
          api.getSellerOrders(),
          api.getSellerListings()
        ]);
        if (dash) {
          setStats(dash.stats || {});
          setProfile(dash.profile || {});
        }
        setOrders(ordersRes.orders || []);
        setListings(listingsRes.artworks || []);
      } catch (err) {
        console.error(err);
      }
    }
    load();
  }, [isLoggedIn, user, navigate, syncSellerHeader]);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <SellerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between border-b border-light-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
                Studio Overview · 0% Commission
              </span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                {profile.studio_name || 'Seller Studio'}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Welcome back, {user?.name}. You have {stats.pending_orders || 0} orders awaiting pickup.
              </p>
            </div>

            <Link
              to="/seller-add-artwork.html"
              className="inline-flex w-fit items-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-body-lg">add</span>
              <span>Add Artwork</span>
            </Link>
          </div>

          <section className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
            <article className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">Monthly Earnings</span>
              <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                {api.formatPrice(stats.monthly_earnings || 0)}
              </span>
              <span className="font-mono text-mono-sm text-light-tertiary">0% commission deducted</span>
            </article>
            <article className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">Pending Orders</span>
              <span className="font-headline text-headline-lg text-light-primary tabular-nums">
                {stats.pending_orders || 0}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">Awaiting studio dispatch</span>
            </article>
            <article className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">Active Listings</span>
              <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                {stats.active_listings || 0}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">Live in marketplace</span>
            </article>
            <article className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">Collector Views</span>
              <span className="font-headline text-headline-lg text-light-secondary tabular-nums">
                {(stats.total_views || 0).toLocaleString('en-IN')}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">Total artwork inspections</span>
            </article>
          </section>

          <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-secondary">Next Direct Payout</span>
              <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                {api.formatPrice(stats.next_payout || 0)}
              </span>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {profile.bank_account
                  ? `Scheduled to settle within 48 hours to account •••• ${profile.bank_account.slice(-4)} (${profile.ifsc || ''}).`
                  : 'Settled within 48 hours of insured delivery.'}
              </p>
            </div>
            <Link
              to="/seller-payouts.html"
              className="rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container"
            >
              View Payouts
            </Link>
          </section>

          <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12 items-start">
            <section className="lg:col-span-6 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">Recent Orders</h2>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {orders.length} {orders.length === 1 ? 'order' : 'orders'}
                </span>
              </div>
              {orders.length === 0 ? (
                <p className="py-gutter-md font-body text-body-md text-light-on-surface-variant">No orders yet.</p>
              ) : (
                <div className="divide-y divide-light-outline-variant">
                  {orders.slice(0, 5).map((o) => (
                    <div key={o.order_number} className="flex items-center justify-between py-gutter-sm gap-gutter-md">
                      <div className="flex flex-col">
                        <span className="font-title text-body-lg text-light-on-surface">
                          {o.artwork_title} (×{o.quantity})
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          #{o.order_number} · {o.buyer_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-gutter-sm shrink-0">
                        <span className="rounded-full bg-light-surface-container-high px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">
                          {STATUS_LABELS[o.status] || o.status}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                          {api.formatPrice(o.unit_price * o.quantity)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-6 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">Top Listings</h2>
                <Link to="/seller-listings.html" className="font-label text-label-sm text-light-primary hover:underline">
                  Manage all
                </Link>
              </div>
              {listings.length === 0 ? (
                <p className="py-gutter-md font-body text-body-md text-light-on-surface-variant">No listings yet.</p>
              ) : (
                <div className="divide-y divide-light-outline-variant">
                  {listings.slice(0, 5).map((a) => (
                    <div key={a.id} className="flex items-center justify-between py-gutter-sm gap-gutter-md">
                      <div className="flex items-center gap-gutter-sm">
                        <img
                          src={a.image_url}
                          alt={a.title}
                          className="h-12 w-12 rounded-md object-contain border border-light-outline-variant bg-light-surface-container-low shrink-0"
                        />
                        <div className="flex flex-col">
                          <span className="font-title text-body-lg text-light-on-surface">{a.title}</span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">
                            {a.stock} in stock · {api.formatPrice(a.price)}
                          </span>
                        </div>
                      </div>
                      <Link
                        to={`/seller-add-artwork.html?id=${a.id}`}
                        className="font-label text-label-sm text-light-secondary hover:underline shrink-0"
                      >
                        Edit
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
