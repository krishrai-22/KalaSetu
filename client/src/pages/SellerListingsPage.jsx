import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SellerHeader from '../components/SellerHeader';

export default function SellerListingsPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, syncSellerHeader } = useAuth();
  const [listings, setListings] = useState([]);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoggedIn || user?.role !== 'seller') {
      navigate('/seller-login.html');
      return;
    }
    async function load() {
      try {
        syncSellerHeader();
        const data = await api.getSellerListings();
        setListings(data.artworks || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isLoggedIn, user, navigate, syncSellerHeader]);

  const inStockCount = listings.filter((a) => a.status === 'active' && a.stock > 2).length;
  const lowCount = listings.filter((a) => a.status === 'active' && a.stock <= 2).length;
  const draftCount = listings.filter((a) => a.status === 'draft').length;

  const visible = listings.filter((a) => {
    if (filter === 'instock') return a.status === 'active' && a.stock > 2;
    if (filter === 'low') return a.status === 'active' && a.stock <= 2;
    if (filter === 'draft') return a.status === 'draft';
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <SellerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
                Studio Inventory
              </span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                Your Listings
              </h1>
            </div>
            <Link
              to="/seller-add-artwork.html"
              className="inline-flex w-fit items-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container"
            >
              <span className="material-symbols-outlined text-body-lg">add</span>
              <span>Add New Artwork</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            {[
              { key: 'all', label: `All (${listings.length})` },
              { key: 'instock', label: `In Stock (${inStockCount})` },
              { key: 'low', label: `Low Stock (${lowCount})` },
              { key: 'draft', label: `Drafts (${draftCount})` }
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

          {loading ? (
            <p className="font-body text-body-md text-light-on-surface-variant">Loading listings...</p>
          ) : error ? (
            <p className="font-body text-body-md text-light-error">{error}</p>
          ) : visible.length === 0 ? (
            <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center">
              <p className="font-body text-body-md text-light-on-surface-variant">No listings in this view.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 lg:grid-cols-4">
              {visible.map((a) => {
                const photoCount = a.images?.length ? a.images.length : 1;
                return (
                  <article
                    key={a.id}
                    className="flex h-full flex-col justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-sm"
                  >
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="relative overflow-hidden rounded-md bg-light-surface-container-low">
                        <img src={a.image_url} alt={a.title} className="h-44 w-full object-contain" />
                        {photoCount > 1 && (
                          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-light-on-surface/75 px-2 py-0.5 font-mono text-mono-sm text-light-surface">
                            <span className="material-symbols-outlined text-label-sm">photo_library</span>
                            {photoCount}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <span className="font-mono text-mono-sm text-light-primary">
                          {a.art_style || a.product_type || 'Craft'}
                        </span>
                        <span className="rounded-full bg-light-surface-container-high px-2 py-0.5 font-label text-label-sm text-light-on-surface tabular-nums">
                          {a.status === 'draft' ? 'Draft' : `${a.stock} left`}
                        </span>
                      </div>
                      <h2 className="font-title text-title-lg text-light-on-surface">{a.title}</h2>
                      <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                        {api.formatPrice(a.price)}
                      </span>
                    </div>
                    <footer className="mt-gutter-md flex items-center justify-between border-t border-light-outline-variant pt-gutter-sm">
                      <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                        {a.views || 0} views
                      </span>
                      <div className="flex items-center gap-gutter-sm">
                        <Link
                          to={`/seller-add-artwork.html?id=${a.id}`}
                          className="font-label text-label-sm text-light-secondary hover:underline"
                        >
                          Edit
                        </Link>
                        <Link
                          to={`/artwork.html?id=${a.id}`}
                          className="font-label text-label-sm text-light-primary hover:underline"
                        >
                          View live
                        </Link>
                      </div>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
