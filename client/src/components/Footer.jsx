import { Link } from 'react-router-dom';

export default function Footer({ rightText = 'Crafted directly by Indian artisans' }) {
  return (
    <footer className="w-full border-t border-light-outline-variant bg-light-surface">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-gutter-sm px-gutter-lg py-gutter-md sm:flex-row lg:px-gutter-xl">
        <span className="font-body text-label-sm text-light-on-surface-variant">
          KalaSetu · Direct Indian Artisan Marketplace
        </span>
        <div className="flex items-center gap-gutter-md">
          <Link to="/directory.html" className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary">
            Page Directory
          </Link>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">{rightText}</span>
        </div>
      </div>
    </footer>
  );
}
