import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, parseDbDate } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BuyerHeader from '../components/BuyerHeader';
import Footer from '../components/Footer';

const STATUS_MAP = {
  confirmed: 'Confirmed',
  ready_for_pickup: 'Ready for Pickup',
  in_transit: 'In Transit',
  delivered: 'Delivered'
};

const STATUS_RANK = { confirmed: 1, ready_for_pickup: 2, in_transit: 3, delivered: 4 };

export default function OrderDetailPage() {
  const { orderNumber: paramOrder } = useParams();
  const [searchParams] = useSearchParams();
  const orderNumber = paramOrder || searchParams.get('order');
  const { isLoggedIn, syncBuyerHeader } = useAuth();

  const [order, setOrder] = useState(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  useEffect(() => {
    async function load() {
      await syncBuyerHeader();
      if (!isLoggedIn) return;
      try {
        let ord;
        if (orderNumber) {
          const res = await api.getOrder(orderNumber);
          ord = res.order;
        } else {
          const list = await api.getOrders();
          ord = list.orders?.[0];
        }
        if (ord) {
          setOrder(ord);
          document.title = `KalaSetu — Order #${ord.order_number}`;
        }
      } catch (err) {
        console.error(err);
      }
    }
    load();
  }, [orderNumber, isLoggedIn, syncBuyerHeader]);

  const placedDate = parseDbDate(order?.created_at);
  const formattedPlaced = placedDate
    ? placedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) +
      ', ' +
      placedDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '';
  const estDate = placedDate ? new Date(placedDate.getTime() + 4 * 86400000) : null;
  const estStr = estDate
    ? 'Est. ' + estDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    : 'Within 4–5 days';

  const rank = STATUS_RANK[order?.status] || 1;
  const firstItem = order?.items?.[0] || {};
  const studioCity = firstItem.seller_city || 'India';
  const sellerName = firstItem.seller_name || 'the artisan studio';
  const destCity = order?.ship_city || 'your address';

  const steps = [
    {
      state: 'done',
      icon: 'check',
      title: 'Order Confirmed',
      dateText: formattedPlaced || 'Confirmed',
      desc: `Payment verified (${order?.payment_method || 'UPI'}) and order sent to ${sellerName} in ${studioCity}.`
    },
    {
      state: rank >= 2 ? 'done' : rank === 1 ? 'active' : 'pending',
      icon: rank >= 2 ? 'check' : 'inventory_2',
      title: 'Packed at Artisan Studio',
      dateText: rank >= 2 ? 'Packed' : 'In studio queue',
      desc: 'Cushioned in protective craft packaging with provenance details enclosed.'
    },
    {
      state: rank >= 4 ? 'done' : rank === 3 ? 'active' : 'pending',
      icon: rank >= 4 ? 'check' : 'local_shipping',
      title: 'In Transit — BlueDart Craft Express',
      dateText: rank === 3 ? 'In transit' : rank >= 4 ? 'Shipped' : 'Awaiting pickup',
      desc: `Insured courier transit from ${studioCity} to ${destCity}.`
    },
    {
      state: rank >= 4 ? 'done' : 'pending',
      icon: rank >= 4 ? 'check' : 'home',
      title: `Delivered to ${destCity}`,
      dateText: rank >= 4 ? 'Delivered' : estStr,
      desc: rank >= 4 ? 'Delivered safely to your doorstep.' : 'Signature required upon insured doorstep delivery.'
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <BuyerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-gutter-xl">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <Link to="/orders.html" className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-primary hover:underline">
                <span className="material-symbols-outlined text-body-md">arrow_back</span>
                Back to Orders
              </Link>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                {order ? `Order #${order.order_number}` : 'Order Details'}
              </h1>
              {order && (
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Placed on {formattedPlaced} · Insured Craft Courier
                </p>
              )}
            </div>

            {order && (
              <div className="flex items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs rounded-full bg-light-secondary-container px-gutter-md py-1.5 font-label text-label-sm text-light-on-secondary-container">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    local_shipping
                  </span>
                  {STATUS_MAP[order.status] || order.status}
                </span>
                <button
                  type="button"
                  onClick={() => setInvoiceOpen(true)}
                  className="inline-flex items-center gap-gutter-xs rounded-full border border-light-outline-variant px-gutter-md py-1.5 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low"
                >
                  <span className="material-symbols-outlined text-body-md">receipt_long</span>
                  Invoice
                </button>
              </div>
            )}
          </div>

          {invoiceOpen && order && (
            <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface">
                Invoice #INV-{order.order_number} prepared with GST &amp; artisan provenance certificate.
              </span>
              <button type="button" onClick={() => setInvoiceOpen(false)} className="text-light-on-surface-variant">
                <span className="material-symbols-outlined text-body-lg">close</span>
              </button>
            </div>
          )}

          {order ? (
            <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12 items-start">
              <section className="lg:col-span-7 flex flex-col gap-gutter-lg">
                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm">
                  <h2 className="mb-gutter-md font-headline text-headline-md text-light-on-surface">
                    Shipment Timeline
                  </h2>
                  <ol className="flex flex-col gap-gutter-md">
                    {steps.map((st) => {
                      const circleCls =
                        st.state === 'done'
                          ? 'bg-light-tertiary text-light-on-tertiary'
                          : st.state === 'active'
                            ? 'bg-light-primary text-light-on-primary'
                            : 'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant';
                      return (
                        <li key={st.title} className="flex items-start gap-gutter-md">
                          <div className={`flex h-8 w-8 items-center justify-center rounded-full shrink-0 ${circleCls}`}>
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              {st.icon}
                            </span>
                          </div>
                          <div className="flex flex-1 flex-col gap-gutter-xs">
                            <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
                              <span
                                className={`font-title text-title-lg ${
                                  st.state === 'active'
                                    ? 'text-light-primary'
                                    : st.state === 'done'
                                      ? 'text-light-on-surface'
                                      : 'text-light-on-surface-variant'
                                }`}
                              >
                                {st.title}
                              </span>
                              <span
                                className={`font-mono text-mono-sm tabular-nums ${
                                  st.state === 'active' ? 'text-light-primary' : 'text-light-on-surface-variant'
                                }`}
                              >
                                {st.dateText}
                              </span>
                            </div>
                            <p className="font-body text-body-md text-light-on-surface-variant">{st.desc}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                  <h2 className="font-headline text-headline-md text-light-on-surface">Artworks Ordered</h2>
                  {(order.items || []).map((item) => (
                    <div key={item.id} className="flex items-center gap-gutter-md">
                      <Link
                        to={`/artwork.html?id=${item.artwork_id}`}
                        className="shrink-0 overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-low"
                      >
                        <img src={item.image_url || ''} alt={item.title} className="h-20 w-20 object-contain" />
                      </Link>
                      <div className="flex flex-1 flex-col gap-gutter-xs">
                        <span className="font-mono text-mono-sm text-light-secondary">
                          {item.seller_city || 'India'} · {item.seller_name}
                        </span>
                        <Link
                          to={`/artwork.html?id=${item.artwork_id}`}
                          className="font-title text-title-lg text-light-on-surface hover:text-light-primary"
                        >
                          {item.title}
                        </Link>
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          {item.product_type} · Qty: {item.quantity}
                        </span>
                      </div>
                      <span className="font-headline text-headline-md text-light-on-surface tabular-nums shrink-0">
                        {api.formatPrice(item.unit_price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <aside className="lg:col-span-5 flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface border-b border-light-outline-variant pb-gutter-sm">
                  Delivery &amp; Payment
                </h2>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">Shipping Address</span>
                  <p className="mt-1 font-body text-body-md text-light-on-surface">
                    {order.ship_name}
                    <br />
                    {order.ship_street}
                    <br />
                    {order.ship_city}, {order.ship_state} {order.ship_pin}
                    <br />
                    {order.ship_phone}
                  </p>
                </div>
                <div className="border-t border-light-outline-variant pt-gutter-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Payment</span>
                  <p className="font-mono text-mono-sm text-light-on-surface">{order.payment_method || 'UPI'} · Verified</p>
                </div>
                <div className="border-t border-light-outline-variant pt-gutter-sm flex items-center justify-between">
                  <span className="font-title text-title-lg text-light-on-surface">Total Paid</span>
                  <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    {api.formatPrice(order.total)}
                  </span>
                </div>
              </aside>
            </div>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant">
              {isLoggedIn ? 'Loading order details...' : 'Please sign in to inspect order details.'}
            </p>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
