import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BuyerHeader from '../components/BuyerHeader';
import Footer from '../components/Footer';

export default function CartPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, syncBuyerHeader } = useAuth();
  const isBuyer = isLoggedIn && user?.role === 'buyer';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCart = useCallback(async () => {
    await syncBuyerHeader();
    if (!isBuyer) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getCart();
      setItems(data.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isBuyer, syncBuyerHeader]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function updateQty(cartItemId, nextQty) {
    if (nextQty < 1) return;
    try {
      await api.updateCartItem(cartItemId, nextQty);
      await loadCart();
    } catch (err) {
      alert(err.message);
    }
  }

  async function removeItem(cartItemId) {
    try {
      await api.removeFromCart(cartItemId);
      await loadCart();
    } catch (err) {
      alert(err.message);
    }
  }

  function handleCheckout() {
    if (!isBuyer) {
      navigate('/buyer-login.html?next=cart');
      return;
    }
    if (items.length === 0) {
      alert('Your cart is empty!');
      return;
    }
    navigate('/checkout.html');
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <BuyerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
                Collector Bag
              </span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                Your Cart
              </h1>
            </div>
            {isBuyer ? (
              <div className="flex items-center gap-gutter-sm rounded-full border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-1.5">
                <span className="material-symbols-outlined text-body-md text-light-tertiary" aria-hidden="true">
                  verified_user
                </span>
                <span className="font-label text-label-sm text-light-on-surface">Signed in as {user.name}</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-gutter-sm rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm">
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Sign in as a buyer to sync your cart across devices.
                </span>
                <Link
                  to="/buyer-login.html?next=cart"
                  className="rounded-full bg-light-primary px-gutter-md py-1 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container"
                >
                  Sign in
                </Link>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12 items-start">
            <section className="lg:col-span-8 flex flex-col gap-gutter-md">
              {loading ? (
                <p className="font-body text-body-md text-light-on-surface-variant">Loading your cart...</p>
              ) : error ? (
                <p className="font-body text-body-md text-light-error">Error loading cart: {error}</p>
              ) : !isBuyer ? (
                <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Sign in as a collector to view and manage your cart.
                  </p>
                  <Link
                    to="/buyer-login.html?next=cart"
                    className="rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary"
                  >
                    Sign in
                  </Link>
                </div>
              ) : items.length === 0 ? (
                <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                  <span className="material-symbols-outlined text-headline-lg text-light-on-surface-variant">
                    shopping_bag
                  </span>
                  <p className="font-body text-body-md text-light-on-surface-variant">Your cart is currently empty.</p>
                  <Link
                    to="/marketplace.html"
                    className="rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary"
                  >
                    Explore Craftworks
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-sm"
                  >
                    <div className="flex items-center gap-gutter-md">
                      <Link
                        to={`/artwork.html?id=${item.artwork_id}`}
                        className="shrink-0 overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-low"
                      >
                        <img src={item.image_url} alt={item.title} className="h-24 w-24 object-contain" />
                      </Link>
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-mono text-mono-sm text-light-secondary">
                          {item.city || 'India'} · {item.seller_name}
                        </span>
                        <Link
                          to={`/artwork.html?id=${item.artwork_id}`}
                          className="font-title text-title-lg text-light-on-surface hover:text-light-primary"
                        >
                          <span>{item.title}</span>
                        </Link>
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          {item.product_type} · {item.art_style}
                        </span>
                      </div>
                    </div>

                    <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-gutter-lg">
                      <div className="inline-flex items-center rounded-full border border-light-outline-variant bg-light-surface-container-low px-gutter-xs py-1">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateQty(item.id, item.quantity - 1)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-light-on-surface hover:bg-light-surface-container"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            remove
                          </span>
                        </button>
                        <span className="px-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateQty(item.id, item.quantity + 1)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-light-on-surface hover:bg-light-surface-container"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            add
                          </span>
                        </button>
                      </div>
                      <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                        {api.formatPrice(item.price * item.quantity)}
                      </span>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => removeItem(item.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-light-on-surface-variant hover:text-light-error hover:bg-light-surface-container-low"
                      >
                        <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                          delete_outline
                        </span>
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>

            <aside className="lg:col-span-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-baseline justify-between border-b border-light-outline-variant pb-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">Order Summary</h2>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-light-on-surface-variant">Subtotal</span>
                <span className="font-mono text-body-md text-light-on-surface tabular-nums">
                  {api.formatPrice(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-light-on-surface-variant">Insured Studio Shipping</span>
                <span className="font-mono text-label-sm text-light-tertiary">Included</span>
              </div>
              <div className="flex items-center justify-between border-t border-light-outline-variant pt-gutter-md">
                <span className="font-title text-title-lg text-light-on-surface">Total</span>
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  {api.formatPrice(subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container transition-colors"
              >
                <span>{isBuyer ? 'Proceed to Checkout' : 'Sign in to Checkout'}</span>
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
