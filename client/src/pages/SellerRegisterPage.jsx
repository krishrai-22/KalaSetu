import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function SellerRegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: '',
    studio_name: '',
    phone: '',
    email: '',
    password: '',
    craft_category: '',
    pincode: '',
    address: '',
    pan: '',
    gstin: '',
    bank_account: '',
    ifsc: ''
  });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const parts = form.address.split(',').map((s) => s.trim());
    try {
      await register({
        ...form,
        role: 'seller',
        city: parts.length >= 2 ? parts[parts.length - 2] : form.address,
        state: parts.length >= 1 ? parts[parts.length - 1] : ''
      });
      setStatus('Studio registered! Redirecting to your KalaSetu Dashboard...');
      setTimeout(() => navigate('/seller-dashboard.html'), 700);
    } catch (err) {
      setError(err.message || 'Registration failed');
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface">
      <header className="w-full border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-gutter-lg py-gutter-md lg:px-gutter-xl">
          <Link to="/" className="inline-flex items-center gap-gutter-sm">
            <img src="/images/kalasetu-logo.png" alt="KalaSetu Studio" className="h-10 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-gutter-md">
            <Link to="/marketplace.html" className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary">
              Buyer Marketplace
            </Link>
            <Link to="/seller-login.html" className="font-label text-label-lg text-light-primary hover:underline">
              Already registered? Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto max-w-3xl flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm uppercase tracking-wider text-light-primary">
              0% Commission Studio Onboarding
            </span>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
              Open your Artisan Studio
            </h1>
          </header>

          <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl shadow-sm">
            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-xl">
              <fieldset className="flex flex-col gap-gutter-md">
                <legend className="mb-gutter-xs font-headline text-headline-md text-light-on-surface">
                  1. Maker &amp; studio account
                </legend>
                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">Full Name</span>
                    <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Meera Devi" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md" />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">Studio / Brand Name</span>
                    <input type="text" required value={form.studio_name} onChange={(e) => setForm({ ...form, studio_name: e.target.value })} placeholder="e.g. Azamgarh Black Clay Studio" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md" />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">Mobile Number</span>
                    <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md" />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">Email Address</span>
                    <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="studio@kalasetu.in" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md" />
                  </label>
                </div>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm">Create Password</span>
                  <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimum 6 characters" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md" />
                </label>
              </fieldset>

              <fieldset className="flex flex-col gap-gutter-md border-t border-light-outline-variant pt-gutter-lg">
                <legend className="mb-gutter-xs font-headline text-headline-md text-light-on-surface">
                  2. Craft category &amp; pickup address
                </legend>
                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">Primary Craft Category</span>
                    <select required value={form.craft_category} onChange={(e) => setForm({ ...form, craft_category: e.target.value })} className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md">
                      <option value="">Select craft discipline</option>
                      <option value="pottery">Pottery &amp; Ceramics</option>
                      <option value="textiles">Handloom &amp; Textiles</option>
                      <option value="woodcraft">Woodcraft &amp; Carving</option>
                      <option value="painting">Fine Art &amp; Folk Painting</option>
                      <option value="metalwork">Brass, Copper &amp; Metalwork</option>
                      <option value="jewelry">Handcrafted Jewelry &amp; Other</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">Pickup Pincode</span>
                    <input type="text" required value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="e.g. 276001" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono text-body-md" />
                  </label>
                </div>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm">Workshop / Studio Address (City &amp; State)</span>
                  <input type="text" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="House/Studio No., Street, City, State" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md" />
                </label>
              </fieldset>

              <fieldset className="flex flex-col gap-gutter-md border-t border-light-outline-variant pt-gutter-lg">
                <legend className="mb-gutter-xs font-headline text-headline-md text-light-on-surface">
                  3. KYC &amp; bank payout details
                </legend>
                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">PAN Number</span>
                    <input type="text" required value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} placeholder="ABCDE1234F" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono uppercase text-body-md" />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">GSTIN (Optional)</span>
                    <input type="text" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} placeholder="22AAAAA0000A1Z5" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono uppercase text-body-md" />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">Bank Account Number</span>
                    <input type="text" required value={form.bank_account} onChange={(e) => setForm({ ...form, bank_account: e.target.value })} className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono text-body-md" />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm">IFSC Code</span>
                    <input type="text" required value={form.ifsc} onChange={(e) => setForm({ ...form, ifsc: e.target.value })} placeholder="e.g. SBIN0001234" className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono uppercase text-body-md" />
                  </label>
                </div>
              </fieldset>

              <div className="flex flex-col gap-gutter-md border-t border-light-outline-variant pt-gutter-lg">
                <label className="flex items-start gap-gutter-sm cursor-pointer">
                  <input type="checkbox" required className="mt-1 h-4 w-4 rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary" />
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    I confirm that all listed works are original or artisan-made, and I agree to KalaSetu&apos;s 0% commission Seller Terms.
                  </span>
                </label>

                {error && <p className="rounded-md bg-light-error-container p-gutter-md font-body text-label-sm text-light-on-error-container">{error}</p>}
                {status && <p className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md font-body text-body-md text-light-primary">{status}</p>}

                <button type="submit" className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-3.5 text-light-on-primary hover:bg-light-primary-container">
                  <span className="font-label text-label-lg">Create Seller Account</span>
                  <span className="material-symbols-outlined text-body-lg">arrow_forward</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>

      <Footer rightText="48-Hour Direct Payouts" />
    </div>
  );
}
