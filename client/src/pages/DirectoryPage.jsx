import { useState } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

const PAGES = [
  { num: '01', flow: 'entry', badge: 'Entry Gate', title: 'Buyer or Seller Gate', desc: 'First screen visitors see. Routes users to either the Collector marketplace or Artisan onboarding.', path: '/' },
  { num: '02', flow: 'buyer', badge: 'Buyer Flow', title: 'Buyer Marketplace', desc: 'Main discovery storefront for collectors. Search, filter by category, and view Original vs. AI Enhanced images.', path: '/marketplace.html' },
  { num: '03', flow: 'buyer', badge: 'Buyer Flow', title: 'Artwork Detail', desc: 'Full inspection gallery with provenance, craft cluster specs, custom commission form, and Add to Cart.', path: '/artwork.html?id=1' },
  { num: '04', flow: 'buyer', badge: 'Buyer Flow', title: 'Wishlist', desc: 'Saved artworks list with one-click Move to Cart.', path: '/wishlist.html' },
  { num: '05', flow: 'buyer', badge: 'Buyer Flow', title: 'Shopping Cart', desc: 'Collector cart with quantity controls and checkout summary.', path: '/cart.html' },
  { num: '06', flow: 'buyer', badge: 'Buyer Flow', title: 'Checkout', desc: 'Shipping address, payment selection, and order confirmation.', path: '/checkout.html' },
  { num: '07', flow: 'buyer', badge: 'Buyer Flow', title: 'Orders & Tracking', desc: 'Collector order history and shipment timeline.', path: '/orders.html' },
  { num: '08', flow: 'buyer', badge: 'Buyer Flow', title: 'Artisan Messages', desc: 'Direct two-way custom commission chat with artisans.', path: '/buyer-messages.html' },
  { num: '09', flow: 'seller', badge: 'Seller Flow', title: 'Seller Landing', desc: '0% commission value proposition and artisan success stories.', path: '/seller-landing.html' },
  { num: '10', flow: 'seller', badge: 'Seller Flow', title: 'Seller Login & Register', desc: 'Studio sign-in and KYC onboarding form.', path: '/seller-login.html' },
  { num: '11', flow: 'seller', badge: 'Seller Flow', title: 'Seller Dashboard', desc: 'KPI metrics, pending orders, views, and top listings.', path: '/seller-dashboard.html' },
  { num: '12', flow: 'seller', badge: 'Seller Flow', title: 'Seller Listings', desc: 'Inventory management with stock filters and quick edit.', path: '/seller-listings.html' },
  { num: '13', flow: 'seller', badge: 'Seller Flow', title: 'Add Artwork + Studio AI', desc: 'Live camera capture, Cloudflare Vision auto-fill, FLUX.2 studio photos, and multilingual voice chat.', path: '/seller-add-artwork.html' },
  { num: '14', flow: 'seller', badge: 'Seller Flow', title: 'Seller Orders & Requests', desc: 'Pickup scheduling, buyer commission inbox, payouts, and studio profile.', path: '/seller-orders.html' }
];

export default function DirectoryPage() {
  const [flowFilter, setFlowFilter] = useState('all');
  const [q, setQ] = useState('');

  const filtered = PAGES.filter((p) => {
    const matchFlow = flowFilter === 'all' || p.flow === flowFilter;
    const matchQ = !q.trim() || `${p.title} ${p.desc}`.toLowerCase().includes(q.toLowerCase());
    return matchFlow && matchQ;
  });

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <header className="sticky top-0 z-30 w-full border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md lg:px-gutter-xl">
          <Link to="/" className="inline-flex items-center gap-gutter-sm">
            <img src="/images/kalasetu-logo.png" alt="KalaSetu" className="h-10 w-auto object-contain" />
            <span className="rounded-full border border-light-outline-variant bg-light-surface-container-low px-2.5 py-0.5 font-mono text-mono-sm text-light-primary">
              Page Directory
            </span>
          </Link>
          <div className="flex items-center gap-gutter-sm">
            <Link
              to="/marketplace.html"
              className="rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low"
            >
              Buyer Home
            </Link>
            <Link
              to="/seller-landing.html"
              className="rounded-full bg-light-primary px-gutter-md py-2 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container"
            >
              Seller Studio
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-gutter-xl px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <section className="flex flex-col gap-gutter-sm border-b border-light-outline-variant pb-gutter-lg">
          <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">Application Map</span>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            KalaSetu React Route Directory
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant">
            Explore all Collector Marketplace and Artisan Studio views powered by React Router.
          </p>
        </section>

        <section className="flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {[
              { key: 'all', label: 'All Routes' },
              { key: 'entry', label: 'Entry' },
              { key: 'buyer', label: 'Buyer Flow' },
              { key: 'seller', label: 'Seller Flow' }
            ].map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => setFlowFilter(b.key)}
                className={`rounded-full px-gutter-md py-2 font-label text-label-sm ${
                  flowFilter === b.key
                    ? 'bg-light-primary text-light-on-primary'
                    : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search route or purpose..."
            className="w-full sm:w-72 rounded-full border border-light-outline-variant bg-light-surface-container-lowest py-2 px-gutter-md font-body text-body-md"
          />
        </section>

        <section className="flex flex-col gap-gutter-md">
          {filtered.map((p) => (
            <article
              key={p.num}
              className="grid grid-cols-1 items-center gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm lg:grid-cols-12"
            >
              <div className="flex items-center gap-gutter-md lg:col-span-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-surface-variant font-mono text-mono-sm text-light-primary tabular-nums">
                  {p.num}
                </span>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="w-fit rounded-full bg-light-surface-container-low px-2.5 py-0.5 font-mono text-mono-sm text-light-on-surface-variant">
                    {p.badge}
                  </span>
                  <h2 className="font-title text-title-lg text-light-on-surface">{p.title}</h2>
                </div>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant lg:col-span-6">{p.desc}</p>
              <div className="flex lg:col-span-2 lg:justify-end">
                <Link
                  to={p.path}
                  className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-gutter-md py-2 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container"
                >
                  Open
                  <span className="material-symbols-outlined text-body-md">arrow_forward</span>
                </Link>
              </div>
            </article>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
}
