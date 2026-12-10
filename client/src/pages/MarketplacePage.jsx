import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BuyerHeader from '../components/BuyerHeader';
import Footer from '../components/Footer';

const CATEGORIES = [
  { key: '', label: 'All Crafts' },
  { key: 'Vessel / Pitcher', label: 'Pottery & Vessels' },
  { key: 'Handloom Textile / Shawl', label: 'Handloom Textiles' },
  { key: 'Home Decor & Lamps', label: 'Home Decor & Lamps' },
  { key: 'Wall Hanging / Painting', label: 'Wall Art & Carvings' },
  { key: 'Tableware & Bowls', label: 'Tableware & Bowls' }
];

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const { user, isLoggedIn, syncBuyerHeader } = useAuth();

  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [wishlistIds, setWishlistIds] = useState(() => new Set());
  const [toast, setToast] = useState('');
  const [countText, setCountText] = useState('Loading...');

  const loadArtworks = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const data = await api.getArtworks(params);
      const list = data.artworks || [];
      setArtworks(list);
      setCountText(`${list.length} ${list.length === 1 ? 'piece available' : 'pieces available'}`);
    } catch (err) {
      setToast('Could not load craftworks: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      if (isLoggedIn && user?.role === 'buyer') {
        try {
          const w = await api.getWishlist();
          setWishlistIds(new Set((w.items || []).map((i) => i.artwork_id)));
        } catch {}
      }
      await Promise.all([
        loadArtworks(initialSearch ? { search: initialSearch } : {}),
        syncBuyerHeader()
      ]);
    }
    init();
  }, [initialSearch, isLoggedIn, user, loadArtworks, syncBuyerHeader]);

  async function handleSearch(q) {
    setSearchTerm(q);
    if (!q) {
      loadArtworks(category ? { category } : {});
      return;
    }
    setLoading(true);
    try {
      const res = await api.aiBuyerSearch(q);
      const list = res.artworks || [];
      setArtworks(list);
      setCountText(`${list.length} ${list.length === 1 ? 'piece matched' : 'pieces matched'}`);
      setToast(res.summary || `Showing AI curated results for "${q}".`);
    } catch {
      loadArtworks({ search: q });
    } finally {
      setLoading(false);
    }
  }

  function handleCategoryClick(catKey) {
    setCategory(catKey);
    const params = {};
    if (catKey) params.category = catKey;
    if (searchTerm.trim()) params.search = searchTerm.trim();
    loadArtworks(params);
  }

  async function handleAddToCart(art) {
    if (!isLoggedIn || user?.role !== 'buyer') {
      navigate('/buyer-login.html');
      return;
    }
    try {
      await api.addToCart(art.id, 1);
      await syncBuyerHeader();
      setToast(`Added "${art.title}" to your cart.`);
    } catch (err) {
      setToast(err.message);
    }
  }

  async function handleToggleWishlist(artId) {
    if (!isLoggedIn || user?.role !== 'buyer') {
      navigate('/buyer-login.html');
      return;
    }
    const next = new Set(wishlistIds);
    try {
      if (next.has(artId)) {
        await api.removeFromWishlist(artId);
        next.delete(artId);
      } else {
        await api.addToWishlist(artId);
        next.add(artId);
      }
      setWishlistIds(next);
      await syncBuyerHeader();
    } catch (err) {
      setToast(err.message);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <BuyerHeader initialSearch={searchTerm} onSearchSubmit={handleSearch} />

      <div className="border-b border-light-outline-variant bg-light-surface-container-low">
        <div className="mx-auto flex max-w-7xl items-center gap-gutter-sm overflow-x-auto px-gutter-lg py-gutter-sm lg:px-gutter-xl">
          {CATEGORIES.map((c) => {
            const active = category === c.key;
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => handleCategoryClick(c.key)}
                className={`rounded-full px-gutter-md py-1.5 font-label text-label-sm shrink-0 transition-colors ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl">
          <section className="grid grid-cols-1 items-center gap-gutter-xl rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg lg:grid-cols-12 lg:p-gutter-xl">
            <div className="flex flex-col gap-gutter-md lg:col-span-6">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
                Curated Collection · 0% Commission
              </span>
              <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
                Discover handcrafted treasures from India&apos;s living craft clusters.
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                Every artwork ships straight from the maker&apos;s workshop with verified provenance and fair studio pricing.
              </p>
              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container transition-colors"
                >
                  <span>Browse Collection</span>
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    arrow_downward
                  </span>
                </a>
                <Link
                  to="/seller-landing.html"
                  className="inline-flex items-center gap-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-3 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
                >
                  <span>Are you an Artisan?</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-sm shadow-sm">
                <img
                  src="/images/products/black-clay-surahi.jpg"
                  alt="Curated Indian pottery, handwoven textile, and hammered brass bowl on a gallery plinth"
                  className="h-72 lg:h-80 w-full rounded-md object-contain"
                />
              </div>
            </div>
          </section>

          {toast && (
            <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-md text-light-on-surface">{toast}</span>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => setToast('')}
                className="text-light-on-surface-variant hover:text-light-on-surface"
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          )}

          <section id="catalog" className="flex flex-col gap-gutter-lg">
            <div className="flex items-baseline justify-between border-b border-light-outline-variant pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-on-surface">Featured Craftworks</h2>
              <span id="catalog-count" className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {countText}
              </span>
            </div>

            {loading ? (
              <p className="font-body text-body-md text-light-on-surface-variant">Loading craftworks...</p>
            ) : artworks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  No craftworks matched your filter. Try clearing your search.
                </p>
              </div>
            ) : (
              <div id="catalog-grid" className="grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 lg:grid-cols-4">
                {artworks.map((art) => {
                  const isWished = wishlistIds.has(art.id);
                  const isAiImg = api.isAiEnhancedImage(art.image_url);
                  return (
                    <article
                      key={art.id}
                      className="group flex h-full flex-col justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-sm"
                    >
                      <div className="flex flex-col gap-gutter-sm">
                        <div className="relative overflow-hidden rounded-md bg-light-surface-container-low">
                          <Link to={`/artwork.html?id=${art.id}`}>
                            <img
                              src={art.image_url}
                              alt={art.title}
                              className="h-48 w-full object-contain transition-transform duration-surface-enter group-hover:scale-105"
                            />
                          </Link>
                          <span
                            className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium shadow-sm ${
                              isAiImg
                                ? 'border border-light-secondary/40 bg-light-secondary-container/95 text-light-on-secondary-container'
                                : 'border border-light-outline-variant bg-light-surface/95 text-light-on-surface'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                              {isAiImg ? 'auto_awesome' : 'photo_camera'}
                            </span>
                            {isAiImg ? 'AI Enhanced' : 'Original'}
                          </span>
                          <button
                            type="button"
                            aria-label="Add to wishlist"
                            onClick={() => handleToggleWishlist(art.id)}
                            className={`absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-light-surface-container-lowest shadow-sm hover:text-light-primary ${
                              isWished ? 'text-light-primary' : 'text-light-on-surface'
                            }`}
                          >
                            <span
                              className="material-symbols-outlined text-body-lg"
                              style={{ fontVariationSettings: `'FILL' ${isWished ? 1 : 0}` }}
                              aria-hidden="true"
                            >
                              {isWished ? 'favorite' : 'favorite_border'}
                            </span>
                          </button>
                        </div>
                        <span className="font-mono text-mono-sm text-light-secondary">
                          {art.city || 'India'} · {art.seller_name}
                        </span>
                        <Link to={`/artwork.html?id=${art.id}`} className="font-title text-title-lg text-light-on-surface hover:text-light-primary">
                          <span>{art.title}</span>
                        </Link>
                        <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                          {api.formatPrice(art.price)}
                        </span>
                      </div>
                      <footer className="mt-gutter-md pt-gutter-sm border-t border-light-outline-variant">
                        <button
                          type="button"
                          onClick={() => handleAddToCart(art)}
                          className="inline-flex w-full items-center justify-center gap-gutter-xs rounded-full bg-light-primary px-gutter-md py-2.5 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            shopping_bag
                          </span>
                          <span>Add to Cart</span>
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
