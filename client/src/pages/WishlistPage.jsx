import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BuyerHeader from '../components/BuyerHeader';
import Footer from '../components/Footer';

export default function WishlistPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, syncBuyerHeader } = useAuth();
  const isBuyer = isLoggedIn && user?.role === 'buyer';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const loadWishlist = useCallback(async () => {
    await syncBuyerHeader();
    if (!isBuyer) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getWishlist();
      setItems(data.items || []);
    } catch (err) {
      setToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [isBuyer, syncBuyerHeader]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  async function moveToCart(item) {
    try {
      await api.addToCart(item.artwork_id, 1);
      await api.removeFromWishlist(item.artwork_id);
      setToast(`Moved "${item.title}" to your cart.`);
      await loadWishlist();
    } catch (err) {
      setToast(err.message);
    }
  }

  async function removeItem(artworkId) {
    try {
      await api.removeFromWishlist(artworkId);
      await loadWishlist();
    } catch (err) {
      setToast(err.message);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <BuyerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">Saved Pieces</span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                Your Wishlist
              </h1>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {items.length} {items.length === 1 ? 'saved artwork' : 'saved artworks'}
            </span>
          </div>

          {toast && (
            <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface">{toast}</span>
              <button type="button" onClick={() => setToast('')} className="text-light-on-surface-variant">
                <span className="material-symbols-outlined text-body-lg">close</span>
              </button>
            </div>
          )}

          {loading ? (
            <p className="font-body text-body-md text-light-on-surface-variant">Loading saved items...</p>
          ) : !isBuyer ? (
            <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <p className="font-body text-body-md text-light-on-surface-variant">
                Sign in as a collector to view your saved wishlist.
              </p>
              <button
                type="button"
                onClick={() => navigate('/buyer-login.html?next=wishlist')}
                className="rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary"
              >
                Sign in
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <span className="material-symbols-outlined text-headline-lg text-light-on-surface-variant">
                favorite_border
              </span>
              <p className="font-body text-body-md text-light-on-surface-variant">Your wishlist is currently empty.</p>
              <Link
                to="/marketplace.html"
                className="rounded-full bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary"
              >
                Explore Marketplace
              </Link>
            </div>
          ) : (
            <section className="grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <article
                  key={item.artwork_id}
                  className="group flex h-full flex-col justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-sm"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <Link
                      to={`/artwork.html?id=${item.artwork_id}`}
                      className="block overflow-hidden rounded-md bg-light-surface-container-low"
                    >
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="h-56 w-full object-contain transition-transform duration-surface-enter group-hover:scale-105"
                      />
                    </Link>
                    <span className="font-mono text-mono-sm text-light-secondary">
                      {item.city || 'India'} · {item.seller_name}
                    </span>
                    <Link
                      to={`/artwork.html?id=${item.artwork_id}`}
                      className="font-title text-title-lg text-light-on-surface hover:text-light-primary"
                    >
                      <span>{item.title}</span>
                    </Link>
                    <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                      {api.formatPrice(item.price)}
                    </span>
                  </div>
                  <footer className="mt-gutter-md pt-gutter-sm border-t border-light-outline-variant flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => moveToCart(item)}
                      className="flex-1 inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-primary px-gutter-md py-2.5 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container transition-colors"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        shopping_bag
                      </span>
                      <span>Move to Cart</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Remove from wishlist"
                      onClick={() => removeItem(item.artwork_id)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error transition-colors"
                    >
                      <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                        delete_outline
                      </span>
                    </button>
                  </footer>
                </article>
              ))}
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
