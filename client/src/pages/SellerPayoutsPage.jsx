import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SellerHeader from '../components/SellerHeader';

export default function SellerPayoutsPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, syncSellerHeader } = useAuth();
  const [payouts, setPayouts] = useState({});

  useEffect(() => {
    if (!isLoggedIn || user?.role !== 'seller') {
      navigate('/seller-login.html');
      return;
    }
    async function load() {
      try {
        syncSellerHeader();
        const data = await api.getSellerPayouts();
        setPayouts(data || {});
      } catch (err) {
        console.error(err);
      }
    }
    load();
  }, [isLoggedIn, user, navigate, syncSellerHeader]);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <SellerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-gutter-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
                48-Hour Settlements · 0% Commission
              </span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                Studio Payouts
              </h1>
            </div>
            <span className="rounded-full border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-1.5 font-mono text-mono-sm text-light-on-surface">
              {(payouts.bank_account_last4 || 'Linked Bank') + ' · ' + (payouts.ifsc || '')}
            </span>
          </div>

          <section className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2">
            <article className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl shadow-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">Pending Payout</span>
              <span className="font-headline text-display-lg-mobile text-light-primary tabular-nums">
                {api.formatPrice(payouts.pending_payout || 0)}
              </span>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Releases directly to your bank within 48 hours of delivery confirmation.
              </p>
            </article>

            <article className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl shadow-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">Total Settled</span>
              <span className="font-headline text-display-lg-mobile text-light-tertiary tabular-nums">
                {api.formatPrice(payouts.total_settled || 0)}
              </span>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Across {payouts.delivered_count || 0} delivered orders · 0% platform commission deducted.
              </p>
            </article>
          </section>
        </div>
      </main>
    </div>
  );
}
