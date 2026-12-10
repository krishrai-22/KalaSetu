import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface">
      <header className="w-full border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-gutter-lg py-gutter-md lg:px-gutter-xl">
          <Link
            to="/"
            className="inline-flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded-sm"
          >
            <img src="/images/kalasetu-logo.png" alt="KalaSetu" className="h-10 w-auto object-contain" />
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center px-gutter-lg py-gutter-lg lg:px-gutter-xl">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
          <section className="flex flex-col gap-gutter-md lg:col-span-5">
            <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
              Verified Artisan Marketplace
            </span>
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">
              Original Indian crafts, straight from the studio.
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Every piece connects you directly to the maker—no middlemen, zero hidden commissions, and 100% authentic provenance.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm">
              <div className="flex items-center gap-gutter-xs text-light-on-surface-variant">
                <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                  verified
                </span>
                <span className="font-label text-label-sm">Verified Craft Clusters</span>
              </div>
              <div className="flex items-center gap-gutter-xs text-light-on-surface-variant">
                <span className="material-symbols-outlined text-title-lg text-light-tertiary" aria-hidden="true">
                  handshake
                </span>
                <span className="font-label text-label-sm">0% Seller Commission</span>
              </div>
            </div>
          </section>

          <section aria-label="Choose your role" className="grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 lg:col-span-7">
            <Link
              to="/marketplace.html"
              className="group flex h-full flex-col justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm transition-all duration-card-lift ease-card-lift hover:-translate-y-1 hover:border-light-primary hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <div className="flex flex-col gap-gutter-md">
                <div className="overflow-hidden rounded-md bg-light-surface-container-low">
                  <img
                    src="/images/products/black-clay-surahi.jpg"
                    alt="Curated Indian pottery, handwoven textile, and hammered brass bowl on a gallery plinth"
                    className="h-52 w-full object-contain transition-transform duration-surface-enter ease-surface-enter group-hover:scale-105"
                  />
                </div>
                <header className="flex flex-col gap-gutter-xs">
                  <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
                    For Collectors
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-surface">I am a Buyer</h2>
                </header>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Browse one-of-a-kind paintings, handloom textiles, and studio ceramics directly from makers.
                </p>
              </div>
              <div className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant">
                <span className="inline-flex w-full items-center justify-between rounded-full bg-light-primary px-gutter-lg py-3 text-light-on-primary transition-colors duration-state-change ease-state-change group-hover:bg-light-primary-container">
                  <span className="font-label text-label-lg">Explore as a Buyer</span>
                  <span className="material-symbols-outlined text-body-lg transition-transform duration-state-change group-hover:translate-x-1" aria-hidden="true">
                    arrow_forward
                  </span>
                </span>
              </div>
            </Link>

            <Link
              to="/seller-landing.html"
              className="group flex h-full flex-col justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm transition-all duration-card-lift ease-card-lift hover:-translate-y-1 hover:border-light-secondary hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary"
            >
              <div className="flex flex-col gap-gutter-md">
                <div className="overflow-hidden rounded-md bg-light-surface-container-low">
                  <img
                    src="/images/artisans/meera-devi.jpg"
                    alt="Artisan painting intricate details on handcrafted terracotta work in a sunlit studio"
                    className="h-52 w-full object-contain transition-transform duration-surface-enter ease-surface-enter group-hover:scale-105"
                  />
                </div>
                <header className="flex flex-col gap-gutter-xs">
                  <span className="font-mono text-mono-sm uppercase tracking-wider text-light-secondary">
                    For Artisans &amp; Studios
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-surface">I am a Seller</h2>
                </header>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Open your digital studio, share your craft heritage, and sell directly to global collectors.
                </p>
              </div>
              <div className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant">
                <span className="inline-flex w-full items-center justify-between rounded-full bg-light-secondary px-gutter-lg py-3 text-light-on-secondary transition-colors duration-state-change ease-state-change group-hover:bg-light-tertiary">
                  <span className="font-label text-label-lg">Join as a Seller</span>
                  <span className="material-symbols-outlined text-body-lg transition-transform duration-state-change group-hover:translate-x-1" aria-hidden="true">
                    arrow_forward
                  </span>
                </span>
              </div>
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
