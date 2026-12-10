import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

const STORIES = [
  {
    region: 'Azamgarh · Black Clay',
    name: 'Meera Devi',
    img: '/images/artisans/meera-devi.jpg',
    quote: '"Moving from seasonal melas to KalaSetu brought 38 direct studio orders a month—and zero commission meant we could hire two apprentices."',
    stat: '₹1.8L saved in fees this year'
  },
  {
    region: 'Pochampally · Handloom Ikat',
    name: 'Raghavendra Rao',
    img: '/images/artisans/raghavendra-rao.jpg',
    quote: '"Collectors now commission custom bridal sarees straight from our loom. We set our own timelines and keep every rupee of our craft."',
    stat: '14 custom commissions fulfilled'
  },
  {
    region: 'Srinagar · Walnut Woodcraft',
    name: 'Farida Begum',
    img: '/images/artisans/farida-begum.jpg',
    quote: '"Insured studio pickup took the worry out of shipping carved panels abroad. Buyers trust our provenance page from the first click."',
    stat: 'Shipped to 9 countries'
  }
];

export default function SellerLandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <header className="sticky top-0 z-30 w-full border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md lg:px-gutter-xl">
          <Link to="/" className="inline-flex items-center gap-gutter-sm">
            <img src="/images/kalasetu-logo.png" alt="KalaSetu Studio" className="h-10 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-gutter-sm">
            <Link
              to="/marketplace.html"
              className="rounded-full border border-light-outline-variant px-gutter-md py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low"
            >
              Buyer Marketplace
            </Link>
            <Link
              to="/seller-login.html"
              className="rounded-full border border-light-outline-variant px-gutter-md py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low"
            >
              Sign in
            </Link>
            <Link
              to="/seller-register.html"
              className="rounded-full bg-light-primary px-gutter-lg py-2 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container"
            >
              Start Selling
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-gutter-xl px-gutter-lg py-section lg:grid-cols-12 lg:px-gutter-xl">
          <div className="flex flex-col gap-gutter-lg lg:col-span-6">
            <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
              0% Commission · Direct to Collectors
            </span>
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">
              Keep 100% of what your craft earns.
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Photograph your piece, let Studio AI auto-fill descriptions and studio-lit angles in seconds, and ship
              with insured doorstep courier pickup.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <Link
                to="/seller-register.html"
                className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container"
              >
                <span>Open Your Digital Studio</span>
                <span className="material-symbols-outlined text-body-lg">arrow_forward</span>
              </Link>
              <Link
                to="/seller-login.html"
                className="inline-flex items-center gap-gutter-xs rounded-full border border-light-outline-variant px-gutter-lg py-3 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
              >
                <span>Seller Sign In</span>
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-gutter-md border-t border-light-outline-variant pt-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-md text-light-primary tabular-nums">0%</span>
                <span className="font-body text-label-sm text-light-on-surface-variant">Platform commission</span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">48 hrs</span>
                <span className="font-body text-label-sm text-light-on-surface-variant">Direct bank payouts</span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">100%</span>
                <span className="font-body text-label-sm text-light-on-surface-variant">Studio price control</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-sm">
              <img
                src="/images/products/etched-black-clay-surahi.jpg"
                alt="Handcrafted black clay surahi collection in studio lighting"
                className="h-80 lg:h-96 w-full rounded-md object-contain"
              />
            </div>
          </div>
        </section>

        <section className="border-t border-light-outline-variant bg-light-surface-container-low">
          <div className="mx-auto max-w-7xl px-gutter-lg py-section lg:px-gutter-xl">
            <div className="mb-gutter-xl flex flex-col gap-gutter-sm max-w-2xl">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">Success Stories</span>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                Artisans growing on their own terms.
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                Makers across regional craft clusters use KalaSetu to reach collectors directly without giving up margin.
              </p>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-3">
              {STORIES.map((s) => (
                <article
                  key={s.name}
                  className="flex h-full flex-col justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm"
                >
                  <div className="flex flex-col gap-gutter-md">
                    <div className="overflow-hidden rounded-md bg-light-surface-container-low">
                      <img src={s.img} alt={s.name} className="h-48 w-full object-contain" />
                    </div>
                    <header className="flex flex-col gap-gutter-xs">
                      <span className="font-mono text-mono-sm text-light-primary">{s.region}</span>
                      <h3 className="font-title text-title-lg text-light-on-surface">{s.name}</h3>
                    </header>
                    <p className="font-body text-body-md text-light-on-surface-variant">{s.quote}</p>
                  </div>
                  <div className="mt-gutter-lg border-t border-light-outline-variant pt-gutter-sm">
                    <span className="font-label text-label-sm text-light-secondary tabular-nums">{s.stat}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer rightText="0% Commission Seller Studio" />
    </div>
  );
}
