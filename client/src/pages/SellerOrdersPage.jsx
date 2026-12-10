import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SellerHeader from '../components/SellerHeader';

const STATUS_BADGE = {
  confirmed: { label: 'Confirmed', cls: 'bg-light-surface-variant text-light-on-surface-variant' },
  ready_for_pickup: { label: 'Ready for Pickup', cls: 'bg-light-surface-variant text-light-on-surface-variant' },
  in_transit: { label: 'In Transit', cls: 'bg-light-secondary-container text-light-on-secondary-container' },
  delivered: { label: 'Delivered', cls: 'bg-light-surface-container-high text-light-on-surface' }
};

export default function SellerOrdersPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, syncSellerHeader } = useAuth();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    if (!isLoggedIn || user?.role !== 'seller') {
      navigate('/seller-login.html');
      return;
    }
    try {
      syncSellerHeader();
      const data = await api.getSellerOrders();
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn, user, navigate, syncSellerHeader]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function updateStatus(orderNumber, nextStatus) {
    try {
      await api.updateOrderStatus(orderNumber, nextStatus);
      await loadOrders();
    } catch (err) {
      alert(err.message);
    }
  }

  const readyCount = orders.filter((o) => o.status === 'confirmed' || o.status === 'ready_for_pickup').length;
  const transitCount = orders.filter((o) => o.status === 'in_transit').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  const visible = orders.filter((o) => {
    if (filter === 'ready') return o.status === 'confirmed' || o.status === 'ready_for_pickup';
    if (filter === 'transit') return o.status === 'in_transit';
    if (filter === 'delivered') return o.status === 'delivered';
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <SellerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl">
          <div className="border-b border-light-outline-variant pb-gutter-lg">
            <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
              Fulfillment &amp; Courier
            </span>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
              Studio Orders
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            {[
              { key: 'all', label: `All Orders (${orders.length})` },
              { key: 'ready', label: `Ready for Pickup (${readyCount})` },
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

          <section className="overflow-x-auto rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant">Order ID</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant">Artwork</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant">Collector</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant">Amount</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant">Status</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-gutter-lg py-gutter-lg font-body text-body-md text-light-on-surface-variant">
                      Loading orders...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="px-gutter-lg py-gutter-lg text-light-error">
                      {error}
                    </td>
                  </tr>
                ) : visible.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-gutter-lg py-gutter-lg font-body text-body-md text-light-on-surface-variant">
                      No orders in this category.
                    </td>
                  </tr>
                ) : (
                  visible.map((o) => {
                    const badge = STATUS_BADGE[o.status] || { label: o.status, cls: 'bg-light-surface-variant' };
                    return (
                      <tr key={o.order_number}>
                        <td className="px-gutter-lg py-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          #{o.order_number}
                        </td>
                        <td className="px-gutter-lg py-gutter-md font-title text-body-lg text-light-on-surface">
                          {o.artwork_title} (×{o.quantity})
                        </td>
                        <td className="px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface-variant">
                          {o.buyer_name} · {o.ship_city || ''}
                        </td>
                        <td className="px-gutter-lg py-gutter-md font-headline text-title-lg text-light-on-surface tabular-nums">
                          {api.formatPrice(o.unit_price * o.quantity)}
                        </td>
                        <td className="px-gutter-lg py-gutter-md">
                          <span className={`rounded-full px-2.5 py-1 font-label text-label-sm ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-gutter-lg py-gutter-md text-right">
                          {o.status === 'confirmed' || o.status === 'ready_for_pickup' ? (
                            <button
                              type="button"
                              onClick={() => updateStatus(o.order_number, 'in_transit')}
                              className="rounded-full bg-light-primary px-gutter-md py-1.5 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container"
                            >
                              Schedule Pickup
                            </button>
                          ) : o.status === 'in_transit' ? (
                            <span className="rounded-full bg-light-secondary-container px-gutter-md py-1.5 font-label text-label-sm text-light-on-secondary-container">
                              Insured Courier
                            </span>
                          ) : (
                            <span className="font-label text-label-sm text-light-tertiary">
                              Delivered · Settled 100%
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </section>
        </div>
      </main>
    </div>
  );
}
