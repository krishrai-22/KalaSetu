import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BuyerHeader from '../components/BuyerHeader';
import Footer from '../components/Footer';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, syncBuyerHeader } = useAuth();
  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [payMethod, setPayMethod] = useState('UPI');
  const [ship, setShip] = useState({
    ship_name: user?.name || '',
    ship_phone: '',
    ship_street: '',
    ship_city: '',
    ship_state: '',
    ship_pin: ''
  });
  const [confirmed, setConfirmed] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoggedIn || user?.role !== 'buyer') {
      navigate('/buyer-login.html?next=cart');
      return;
    }
    async function load() {
      try {
        const data = await api.getCart();
        if (!data.items || data.items.length === 0) {
          navigate('/cart.html');
          return;
        }
        setItems(data.items);
        setSubtotal(data.subtotal || 0);
      } catch (err) {
        alert(err.message);
      }
    }
    load();
  }, [isLoggedIn, user, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.placeOrder({ ...ship, payment_method: payMethod });
      await syncBuyerHeader();
      setConfirmed(res);
    } catch (err) {
      alert('Checkout failed: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <BuyerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-gutter-xl">
          <div className="border-b border-light-outline-variant pb-gutter-lg">
            <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">Secure Checkout</span>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
              Complete Your Order
            </h1>
          </div>

          {confirmed ? (
            <section className="flex flex-col items-center gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center shadow-sm">
              <span className="material-symbols-outlined text-display-lg text-light-tertiary">check_circle</span>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Order #{confirmed.order_number}
              </h2>
              <p className="max-w-lg font-body text-body-md text-light-on-surface-variant">
                Your payment of {api.formatPrice(confirmed.total)} is verified. Artisans have been notified to pack your
                pieces for insured courier pickup.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-sm">
                <Link
                  to={`/order-detail.html?order=${encodeURIComponent(confirmed.order_number)}`}
                  className="rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container"
                >
                  Track Order
                </Link>
                <Link
                  to="/marketplace.html"
                  className="rounded-full border border-light-outline-variant px-gutter-lg py-3 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Continue Shopping
                </Link>
              </div>
            </section>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12 items-start">
              <div className="lg:col-span-7 flex flex-col gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">1. Shipping Address</h2>
                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface">Recipient Name</span>
                    <input
                      type="text"
                      required
                      value={ship.ship_name}
                      onChange={(e) => setShip({ ...ship, ship_name: e.target.value })}
                      className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface">Phone Number</span>
                    <input
                      type="tel"
                      required
                      value={ship.ship_phone}
                      onChange={(e) => setShip({ ...ship, ship_phone: e.target.value })}
                      placeholder="+91 98450 11223"
                      className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
                    />
                  </label>
                </div>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">Street / Apartment</span>
                  <input
                    type="text"
                    required
                    value={ship.ship_street}
                    onChange={(e) => setShip({ ...ship, ship_street: e.target.value })}
                    className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
                  />
                </label>
                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-3">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface">City</span>
                    <input
                      type="text"
                      required
                      value={ship.ship_city}
                      onChange={(e) => setShip({ ...ship, ship_city: e.target.value })}
                      className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface">State</span>
                    <input
                      type="text"
                      required
                      value={ship.ship_state}
                      onChange={(e) => setShip({ ...ship, ship_state: e.target.value })}
                      className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface">PIN Code</span>
                    <input
                      type="text"
                      required
                      value={ship.ship_pin}
                      onChange={(e) => setShip({ ...ship, ship_pin: e.target.value })}
                      className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono text-body-md"
                    />
                  </label>
                </div>

                <h2 className="font-headline text-headline-md text-light-on-surface pt-gutter-sm border-t border-light-outline-variant">
                  2. Payment Method
                </h2>
                <div className="grid grid-cols-3 gap-gutter-sm">
                  {['UPI', 'CARD', 'NETBANKING'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMethod(m)}
                      className={`rounded-md px-gutter-md py-2.5 font-label text-label-sm ${
                        payMethod === m
                          ? 'border-2 border-light-primary bg-light-surface-container-low text-light-primary'
                          : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <aside className="lg:col-span-5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-md text-light-on-surface border-b border-light-outline-variant pb-gutter-sm">
                  Order Items
                </h2>
                <div className="flex flex-col gap-gutter-md">
                  {items.map((i) => (
                    <div key={i.id} className="flex items-center justify-between gap-gutter-md">
                      <div className="flex items-center gap-gutter-sm">
                        <img
                          src={i.image_url}
                          alt={i.title}
                          className="h-14 w-14 rounded-md object-contain border border-light-outline-variant shrink-0"
                        />
                        <div className="flex flex-col">
                          <span className="font-title text-title-lg text-light-on-surface">{i.title}</span>
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            {i.seller_name} · Qty {i.quantity}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                        {api.formatPrice(i.price * i.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-light-outline-variant pt-gutter-md flex items-center justify-between">
                  <span className="font-title text-title-lg text-light-on-surface">Total</span>
                  <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    {api.formatPrice(subtotal)}
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container"
                >
                  <span>{submitting ? 'Placing Order...' : `Pay ${api.formatPrice(subtotal)}`}</span>
                </button>
              </aside>
            </form>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
