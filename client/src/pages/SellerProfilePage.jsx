import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SellerHeader from '../components/SellerHeader';

export default function SellerProfilePage() {
  const navigate = useNavigate();
  const { user, isLoggedIn, syncSellerHeader } = useAuth();
  const [form, setForm] = useState({
    name: '',
    studio_name: '',
    craft_category: '',
    bio: '',
    address: '',
    pincode: '',
    avatar_url: '/images/artisans/meera-devi.jpg'
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isLoggedIn || user?.role !== 'seller') {
      navigate('/seller-login.html');
      return;
    }
    async function load() {
      try {
        syncSellerHeader();
        const data = await api.me();
        const u = data.user || {};
        const p = data.profile || {};
        setForm({
          name: u.name || '',
          studio_name: p.studio_name || u.name || '',
          craft_category: p.craft_category || '',
          bio: p.bio || '',
          address: p.address || '',
          pincode: p.pincode || '',
          avatar_url: p.avatar_url || '/images/artisans/meera-devi.jpg'
        });
      } catch (err) {
        console.error(err);
      }
    }
    load();
  }, [isLoggedIn, user, navigate, syncSellerHeader]);

  async function handleSave() {
    try {
      await api.updateSellerProfile({
        name: form.name,
        craft_category: form.craft_category,
        bio: form.bio,
        address: form.address,
        pincode: form.pincode
      });
      await syncSellerHeader();
      setSaved(true);
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <SellerHeader />

      <main className="flex-1 px-gutter-lg py-gutter-xl lg:px-gutter-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-gutter-xl">
          <header className="flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between border-b border-light-outline-variant pb-gutter-lg">
            <div className="flex items-center gap-gutter-md">
              <img
                id="prof-avatar"
                src={form.avatar_url}
                alt="Studio avatar"
                className="h-16 w-16 rounded-full object-cover border border-light-outline-variant shrink-0"
              />
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
                  {form.studio_name || 'Artisan Studio'}
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {form.name} · Verified Artisan Studio
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex w-fit items-center justify-center rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container"
            >
              Save Changes
            </button>
          </header>

          {saved && (
            <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex items-center justify-between">
              <span className="font-body text-body-md text-light-primary">
                Studio profile saved! Changes are live on your marketplace storefront.
              </span>
              <button type="button" onClick={() => setSaved(false)} className="text-light-on-surface-variant">
                <span className="material-symbols-outlined text-body-lg">close</span>
              </button>
            </div>
          )}

          <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl shadow-sm grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface">Artisan Name</span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface">Craft Category</span>
              <input
                type="text"
                value={form.craft_category}
                onChange={(e) => setForm({ ...form, craft_category: e.target.value })}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs sm:col-span-2">
              <span className="font-label text-label-sm text-light-on-surface">Studio Heritage Bio</span>
              <textarea
                rows={4}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface">Workshop Address</span>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface">Pickup Pincode</span>
              <input
                type="text"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono text-body-md"
              />
            </label>
          </section>
        </div>
      </main>
    </div>
  );
}
