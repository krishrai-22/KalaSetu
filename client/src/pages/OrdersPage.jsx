import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, parseDbDate } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BuyerHeader from '../components/BuyerHeader';
import Footer from '../components/Footer';

const STATUS_META = {
  confirmed: { label: 'Confirmed', icon: 'check_circle', cls: 'bg-light-surface-variant text-light-on-surface', group: 'transit' },
  ready_for_pickup: { label: 'Ready for Pickup', icon: 'inventory_2', cls: 'bg-light-surface-variant text-light-on-surface', group: 'transit' },
  in_transit: { label: 'In Transit', icon: 'local_shipping', cls: 'bg-light-secondary-container text-light-on-secondary-container', group: 'transit' },
  delivered: { label: 'Delivered', icon: 'done_all', cls: 'bg-light-surface-container-high text-light-on-surface', group: 'delivered' }
};

export default function OrdersPage() {
  const { user, isLoggedIn, syncBuyerHeader } = useAuth();
  const isBuyer = isLoggedIn && user?.role === 'buyer';

  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      await syncBuyerHeader();
      if (!isBuyer) {
        setOrders([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const data = await api.getOrders();
        setOrders(data.orders || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isBuyer, syncBuyerHeader]);

  const transitCount = orders.filter((o) => o.status !== 'delivered').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
  const visible = orders.filter((o) => {
    const group = (STATUS_META[o.status] || STATUS_META.confirmed).group;
    return filter === 'all' || group === filter;
  });

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <BuyerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-gutter-xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">Order History</span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                Your Orders
              </h1>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            {[
              { key: 'all', label: `All Orders (${orders.length})` },
              { key: 'transit', label: `In Transit (${transitCount})` },
              { key: 'delivered', label: `Delivered (${deliveredCount})` }
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setFilter(t.key)}
                className={`rounded-full px-gutter-md py-1.5 font-label text-label-sm ${
                  filter === t.key
                    ? 'bg-light-primary text-light-on-primary'
                    : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <section className="flex flex-col gap-gutter-md">
            {loading ? (
              <p className="font-body text-body-md text-light-on-surface-variant">Loading orders...</p>
            ) : error ? (
              <p className="font-body text-body-md text-light-error">Could not load orders: {error}</p>
            ) : !isBuyer ? (
              <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                <p className="font-body text-body-md text-light-on-surface-variant">Sign in to view your KalaSetu orders.</p>
                <Link
                  to="/buyer-login.html"
                  className="rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary"
                >
                  Sign in
                </Link>
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                <p className="font-body text-body-md text-light-on-surface-variant">No orders in this view.</p>
                <Link
                  to="/marketplace.html"
                  className="rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary"
                >
                  Browse Marketplace
                </Link>
              </div>
            ) : (
              visible.map((order) => {
                const meta = STATUS_META[order.status] || STATUS_META.confirmed;
                const firstItem = order.items?.[0] || {};
                const extraCount = order.items?.length > 1 ? ` (+${order.items.length - 1} more)` : '';
                const placedDate = parseDbDate(order.created_at);
                const dateStr = placedDate
                  ? placedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                  : '';

                return (
                  <article
                    key={order.id}
                    className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-sm overflow-hidden"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-sm">
                      <div className="flex flex-wrap items-center gap-gutter-lg">
                        <div className="flex flex-col">
                          <span className="font-label text-label-sm text-light-on-surface-variant">Order ID</span>
                          <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">#{order.order_number}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="font-label text-label-sm text-light-on-surface-variant">Placed on</span>
                          <span className="font-body text-label-sm text-light-on-surface">{dateStr}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="font-label text-label-sm text-light-on-surface-variant">Total</span>
                          <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                            {api.formatPrice(order.total)}
                          </span>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-1 font-label text-label-sm ${meta.cls}`}>
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          {meta.icon}
                        </span>
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-lg p-gutter-lg">
                      <div className="flex items-center gap-gutter-md">
                        <Link
                          to={`/artwork.html?id=${firstItem.artwork_id || 1}`}
                          className="shrink-0 overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-low"
                        >
                          <img
                            src={firstItem.image_url || '/images/products/black-clay-surahi.jpg'}
                            alt={firstItem.title || 'Craft Order'}
                            className="h-24 w-24 object-contain"
                          />
                        </Link>
                        <div className="flex flex-col gap-gutter-xs">
                          <span className="font-mono text-mono-sm text-light-secondary">
                            {firstItem.seller_name || 'KalaSetu Studio'}
                          </span>
                          <Link
                            to={`/artwork.html?id=${firstItem.artwork_id || 1}`}
                            className="font-title text-title-lg text-light-on-surface hover:text-light-primary"
                          >
                            <span>{(firstItem.title || 'Craft Order') + extraCount}</span>
                          </Link>
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            Qty: {firstItem.quantity || 1} · {order.ship_city || ''} · Insured Craft Courier
                          </span>
                        </div>
                      </div>

                      <Link
                        to={`/order-detail.html?order=${encodeURIComponent(order.order_number)}`}
                        className="rounded-full bg-light-primary px-gutter-md py-2 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container transition-colors"
                      >
                        View Order Details
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
