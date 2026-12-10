import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BuyerHeader from '../components/BuyerHeader';
import Footer from '../components/Footer';

export default function ArtworkDetailPage() {
  const navigate = useNavigate();
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const artworkId = paramId || searchParams.get('id') || '1';
  const { user, isLoggedIn, syncBuyerHeader } = useAuth();

  const [artwork, setArtwork] = useState(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [isWished, setIsWished] = useState(false);
  const [toast, setToast] = useState(null);
  const [showCustomBox, setShowCustomBox] = useState(false);
  const [customMsg, setCustomMsg] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await api.getArtwork(artworkId);
        const art = data.artwork;
        setArtwork(art);
        setGalleryIndex(0);
        document.title = `KalaSetu — ${art.title}`;
        if (isLoggedIn && user?.role === 'buyer') {
          try {
            const w = await api.getWishlist();
            setIsWished((w.items || []).some((i) => Number(i.artwork_id) === Number(art.id)));
          } catch {}
        }
      } catch (err) {
        setToast({ text: 'Failed to load artwork: ' + err.message });
      }
      syncBuyerHeader();
    }
    load();
  }, [artworkId, isLoggedIn, user, syncBuyerHeader]);

  const images = artwork
    ? artwork.images?.length > 0
      ? artwork.images
      : artwork.image_url
        ? [artwork.image_url]
        : ['/images/products/black-clay-surahi.jpg']
    : ['/images/products/black-clay-surahi.jpg'];

  const currentImg = images[galleryIndex] || images[0];
  const currentIsAi = api.isAiEnhancedImage(currentImg);

  async function handleAddToCart() {
    if (!isLoggedIn || user?.role !== 'buyer') {
      navigate('/buyer-login.html');
      return;
    }
    try {
      await api.addToCart(artwork.id, 1);
      await syncBuyerHeader();
      setToast({ text: `Added "${artwork.title}" to your cart.`, actionText: 'View Cart', actionHref: '/cart.html' });
    } catch (err) {
      setToast({ text: err.message });
    }
  }

  async function handleWishlist() {
    if (!isLoggedIn || user?.role !== 'buyer') {
      navigate('/buyer-login.html');
      return;
    }
    try {
      if (isWished) {
        await api.removeFromWishlist(artwork.id);
        setIsWished(false);
      } else {
        await api.addToWishlist(artwork.id);
        setIsWished(true);
      }
      await syncBuyerHeader();
    } catch (err) {
      setToast({ text: err.message });
    }
  }

  async function handleSendCustomRequest(e) {
    e.preventDefault();
    if (!isLoggedIn || user?.role !== 'buyer') {
      navigate('/buyer-login.html');
      return;
    }
    try {
      const res = await api.createCustomRequest({
        seller_id: artwork.seller_id,
        artwork_id: artwork.id,
        message: customMsg.trim()
      });
      setCustomMsg('');
      setShowCustomBox(false);
      await syncBuyerHeader();
      setToast({
        text: `Custom request sent to ${artwork.seller_name}. Track their response in Messages.`,
        actionText: 'View in Messages',
        actionHref: `/buyer-messages.html?request=${encodeURIComponent(res.id)}`
      });
    } catch (err) {
      setToast({ text: err.message });
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <BuyerHeader searchPlaceholder="Search pottery, handloom sarees, woodcraft, or artisans..." />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-gutter-xl">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm">
            <Link to="/marketplace.html" className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-primary hover:underline">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Back to Marketplace</span>
            </Link>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">/</span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">{artwork?.product_type || 'Craft'}</span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">/</span>
            <span className="font-mono text-mono-sm text-light-on-surface">{artwork?.title || 'Loading...'}</span>
          </nav>

          {toast && (
            <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
              <span className="font-body text-body-md text-light-on-surface">{toast.text}</span>
              <div className="flex items-center gap-gutter-sm">
                {toast.actionHref && (
                  <Link
                    to={toast.actionHref}
                    className="rounded-full bg-light-primary px-gutter-md py-1.5 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container"
                  >
                    {toast.actionText}
                  </Link>
                )}
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setToast(null)}
                  className="text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            </div>
          )}

          {artwork ? (
            <section className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12 items-start">
              <div className="lg:col-span-7 flex flex-col gap-gutter-md">
                <div className="relative overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-sm shadow-sm">
                  <img
                    id="main-artwork-img"
                    src={currentImg}
                    alt={`${artwork.title} ${currentIsAi ? '(AI Enhanced Studio Photo)' : '(Original Photo)'}`}
                    className="h-96 lg:h-[480px] w-full rounded-md object-contain"
                  />
                  <span
                    id="main-image-source-badge"
                    className={`absolute left-4 top-4 inline-flex items-center gap-1 rounded-full border px-3 py-1 font-label text-label-sm shadow-sm backdrop-blur-sm ${
                      currentIsAi
                        ? 'border-light-secondary/40 bg-light-secondary-container/95 text-light-on-secondary-container'
                        : 'border-light-outline-variant bg-light-surface/95 text-light-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      {currentIsAi ? 'auto_awesome' : 'photo_camera'}
                    </span>
                    {currentIsAi ? 'AI Enhanced Studio Photo' : 'Original Artisan Photo'}
                  </span>
                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous photo"
                        onClick={() => setGalleryIndex((i) => (i - 1 + images.length) % images.length)}
                        className="absolute left-4 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface/90 border border-light-outline-variant text-light-on-surface shadow-sm hover:bg-light-surface"
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          chevron_left
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label="Next photo"
                        onClick={() => setGalleryIndex((i) => (i + 1) % images.length)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface/90 border border-light-outline-variant text-light-on-surface shadow-sm hover:bg-light-surface"
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          chevron_right
                        </span>
                      </button>
                      <span className="absolute bottom-4 right-4 rounded-full bg-light-on-surface/75 px-3 py-1 font-mono text-mono-sm text-light-surface tabular-nums">
                        {galleryIndex + 1} / {images.length}
                      </span>
                    </>
                  )}
                </div>

                {images.length > 1 && (
                  <div className="grid grid-cols-4 gap-gutter-sm">
                    {images.map((src, idx) => {
                      const isAi = api.isAiEnhancedImage(src);
                      return (
                        <button
                          key={src + idx}
                          type="button"
                          onClick={() => setGalleryIndex(idx)}
                          className={`relative overflow-hidden rounded-md bg-light-surface-container-lowest p-1 hover:border-light-primary ${
                            idx === galleryIndex ? 'border-2 border-light-primary' : 'border border-light-outline-variant'
                          }`}
                        >
                          <img src={src} alt={`${artwork.title} ${idx + 1}`} className="h-24 w-full rounded-sm object-contain" />
                          <span
                            className={`absolute left-2 bottom-2 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold shadow-sm ${
                              isAi
                                ? 'bg-light-secondary-container/95 text-light-on-secondary-container'
                                : 'bg-light-surface/95 text-light-on-surface border border-light-outline-variant'
                            }`}
                          >
                            {isAi ? 'AI Enhanced' : 'Original'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 flex flex-col gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl shadow-sm">
                <div className="flex flex-col gap-gutter-xs border-b border-light-outline-variant pb-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-secondary">
                      {artwork.city || 'India'}
                      {artwork.state ? `, ${artwork.state}` : ''} · {artwork.seller_name}
                    </span>
                    <span className="rounded-full bg-light-surface-variant px-2.5 py-0.5 font-label text-label-sm text-light-primary">
                      {artwork.stock > 0 ? `${artwork.stock} in stock` : 'Sold Out'}
                    </span>
                  </div>
                  <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                    {artwork.title}
                  </h1>
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    {artwork.product_type} · {artwork.art_style}
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                    {api.formatPrice(artwork.price)}
                  </span>
                  <span className="font-mono text-mono-sm text-light-tertiary">0% Platform Commission</span>
                </div>

                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">{artwork.description}</p>

                <dl className="grid grid-cols-2 gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">Material</dt>
                    <dd className="font-body text-body-md text-light-on-surface">{artwork.material || 'Handcrafted'}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">Dimensions</dt>
                    <dd className="font-body text-body-md text-light-on-surface">{artwork.dimensions || 'Standard'}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">Care</dt>
                    <dd className="font-body text-body-md text-light-on-surface">{artwork.care_instructions || 'Hand wash'}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">Dispatch</dt>
                    <dd className="font-body text-body-md text-light-on-surface">
                      Ships in {artwork.dispatch_time || '3–4 days'}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="flex-1 inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container transition-colors"
                    >
                      <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                        shopping_bag
                      </span>
                      <span>Add to Cart</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Toggle wishlist"
                      onClick={handleWishlist}
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
                        isWished
                          ? 'text-light-primary border-light-primary'
                          : 'border-light-outline-variant text-light-on-surface hover:border-light-primary'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-title-lg"
                        style={{ fontVariationSettings: `'FILL' ${isWished ? 1 : 0}` }}
                        aria-hidden="true"
                      >
                        {isWished ? 'favorite' : 'favorite_border'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCustomBox((v) => !v)}
                    className="inline-flex w-full items-center justify-center gap-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      chat_bubble_outline
                    </span>
                    <span>Request Custom Piece from {artwork.seller_name}</span>
                  </button>
                </div>

                {showCustomBox && (
                  <form
                    onSubmit={handleSendCustomRequest}
                    className="flex flex-col gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md"
                  >
                    <label htmlFor="custom-request-msg" className="font-label text-label-sm text-light-on-surface">
                      Message to {artwork.studio_name || artwork.seller_name}
                    </label>
                    <textarea
                      id="custom-request-msg"
                      rows={3}
                      required
                      value={customMsg}
                      onChange={(e) => setCustomMsg(e.target.value)}
                      placeholder="Ask about custom sizes, sets, motifs, or personalized quotes..."
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-body text-body-md text-light-on-surface"
                    />
                    <button
                      type="submit"
                      className="inline-flex w-fit items-center gap-gutter-xs rounded-full bg-light-secondary px-gutter-md py-2 font-label text-label-sm text-light-on-secondary hover:bg-light-tertiary"
                    >
                      <span>Send Request</span>
                    </button>
                  </form>
                )}

                <div className="flex items-center justify-between gap-gutter-md border-t border-light-outline-variant pt-gutter-md">
                  <div className="flex items-center gap-gutter-sm">
                    <img
                      id="seller-avatar-img"
                      src={artwork.seller_avatar || '/images/artisans/meera-devi.jpg'}
                      alt={artwork.seller_name}
                      className="h-11 w-11 rounded-full object-cover border border-light-outline-variant shrink-0"
                    />
                    <div className="flex flex-col">
                      <span className="font-label text-label-lg text-light-on-surface">{artwork.seller_name}</span>
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Verified Studio · {artwork.city || 'India'}
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface tabular-nums">
                    <span
                      className="material-symbols-outlined text-body-md text-light-primary"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                      aria-hidden="true"
                    >
                      star
                    </span>
                    <span>{artwork.seller_rating || '4.9'}</span>
                  </span>
                </div>
              </div>
            </section>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant">Loading artwork details...</p>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
