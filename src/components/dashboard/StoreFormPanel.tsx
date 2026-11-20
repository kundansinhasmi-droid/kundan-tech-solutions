import React, { useEffect, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { createStore, updateStore } from '../../services/storeService';
import { uploadImageToCloudinary } from '../../services/cloudinaryService';
import { Store } from '../../types';
import { slugify } from '../../utils/format';
import { validateStoreInput } from '../../utils/validation';
import { SmartImage } from '../StoreVisuals';

interface StoreFormPanelProps {
  ownerId: string;
  store: Store | null;
  mode: 'create' | 'profile' | 'settings';
  onSaved?: () => void;
}

const STORE_CATEGORIES = [
  'Clothing & Garments',
  'Saree & Ethnic Boutique',
  'Readymade Menswear',
  'Kids & Family Apparel',
  'Footwear & Accessories',
  'Local Retail Store',
];

export function StoreFormPanel({ ownerId, store, mode, onSaved }: StoreFormPanelProps) {
  const [storeName, setStoreName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(STORE_CATEGORIES[0]);
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Sitamarhi, Bihar');
  const [phone, setPhone] = useState('');
  const [businessHours, setBusinessHours] = useState('10:00 AM – 8:30 PM (Mon–Sun)');
  const [acceptsCod, setAcceptsCod] = useState(true);
  const [acceptsPayAtStore, setAcceptsPayAtStore] = useState(true);

  const [uploadingField, setUploadingField] = useState<'logo' | 'banner' | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (store) {
      setStoreName(store.storeName);
      setSlug(store.slug);
      setSlugTouched(true);
      setDescription(store.description);
      setCategory(store.category || STORE_CATEGORIES[0]);
      setLogoUrl(store.logoUrl);
      setBannerUrl(store.bannerUrl);
      setAddress(store.address);
      setCity(store.city);
      setPhone(store.phone);
      setBusinessHours(store.businessHours);
      setAcceptsCod(store.acceptsCod);
      setAcceptsPayAtStore(store.acceptsPayAtStore);
    }
  }, [store]);

  const handleNameChange = (val: string) => {
    setStoreName(val);
    if (!slugTouched && !store) {
      setSlug(slugify(val));
    }
  };

  const handleImageUpload = async (file: File, target: 'logo' | 'banner') => {
    setError(null);
    setSuccess(null);
    setUploadingField(target);
    setUploadPct(0);
    try {
      const url = await uploadImageToCloudinary({
        file,
        folderType: 'stores',
        storeId: store?.storeId,
        onProgress: setUploadPct,
      });
      if (target === 'logo') setLogoUrl(url);
      else setBannerUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const validationErr = validateStoreInput({
      storeName,
      slug,
      category,
      address,
      city,
      phone,
    });
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSaving(true);
    try {
      if (!store) {
        await createStore({
          ownerId,
          storeName,
          slug,
          description,
          category,
          logoUrl,
          bannerUrl,
          address,
          city,
          phone,
          businessHours,
          acceptsCod,
          acceptsPayAtStore,
        });
        setSuccess('Your digital store is now live!');
      } else {
        await updateStore(store.storeId, ownerId, store.slug, {
          storeName,
          slug,
          description,
          category,
          logoUrl,
          bannerUrl,
          address,
          city,
          phone,
          businessHours,
          acceptsCod,
          acceptsPayAtStore,
        });
        setSuccess('Store details updated.');
      }
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save store.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
    >
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {mode === 'create'
            ? 'Register Your Digital Store'
            : mode === 'settings'
              ? 'Store Settings & Fulfillment Options'
              : 'My Store Branding & Location'}
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          {mode === 'create'
            ? 'Set up your storefront details to unlock your product catalog and public store URL.'
            : 'Update your storefront details shown to customers.'}
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
          {success}
        </div>
      )}

      {mode !== 'settings' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Store Name *</label>
              <input
                type="text"
                required
                maxLength={100}
                value={storeName}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Janaki Saree Palace"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Public Store URL Slug *
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-900">
                <span className="px-3 py-2.5 text-xs bg-slate-100 text-slate-500 border-r border-slate-300 shrink-0">
                  /store/
                </span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="janaki-saree-palace"
                  className="w-full px-3 py-2.5 text-sm font-mono focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Primary Store Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                {STORE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Contact Phone *
              </label>
              <input
                type="tel"
                required
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98350 XXXXX"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Store Description
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your clothing collection, specialties, and local delivery areas..."
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Store Logo (JPG, PNG, WebP · Max 5 MB)
              </label>
              <div className="flex items-center gap-4">
                <SmartImage
                  src={logoUrl}
                  alt="Store logo preview"
                  variant="logo"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                />
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingField === 'logo'
                          ? `Uploading ${uploadPct}%...`
                          : logoUrl
                            ? 'Replace Logo'
                            : 'Upload Logo'}
                      </span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        disabled={Boolean(uploadingField)}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) void handleImageUpload(file, 'logo');
                        }}
                      />
                    </label>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl('')}
                        className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  {uploadingField === 'logo' && (
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-900 transition-all"
                        style={{ width: `${uploadPct}%` }}
                      />
                    </div>
                  )}
                  <input
                    type="url"
                    maxLength={1000}
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="Or paste logo image URL"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Store Banner (JPG, PNG, WebP · Max 5 MB)
              </label>
              <div className="space-y-2">
                <div className="h-24 rounded-lg overflow-hidden border border-slate-200">
                  <SmartImage
                    src={bannerUrl}
                    alt="Store banner preview"
                    category={category}
                    variant="banner"
                    className="w-full h-full object-cover"
                  />
                </div>
                {uploadingField === 'banner' && (
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-900 transition-all"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingField === 'banner'
                        ? `Uploading ${uploadPct}%...`
                        : bannerUrl
                          ? 'Replace Banner'
                          : 'Upload Banner'}
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      disabled={Boolean(uploadingField)}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) void handleImageUpload(file, 'banner');
                      }}
                    />
                  </label>
                  {bannerUrl && (
                    <button
                      type="button"
                      onClick={() => setBannerUrl('')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                  <input
                    type="url"
                    maxLength={1000}
                    value={bannerUrl}
                    onChange={(e) => setBannerUrl(e.target.value)}
                    placeholder="Or paste banner image URL"
                    className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Shop Address *</label>
          <input
            type="text"
            required
            maxLength={300}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Station Road, Near Main Chowk"
            className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">City &amp; State *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Business Hours</label>
        <input
          type="text"
          maxLength={150}
          value={businessHours}
          onChange={(e) => setBusinessHours(e.target.value)}
          placeholder="10:00 AM – 8:30 PM (Mon–Sun)"
          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
        />
      </div>

      <div className="pt-2 border-t border-slate-200 space-y-3">
        <p className="text-xs font-semibold text-slate-700">Accepted Order Modes</p>
        <div className="flex flex-wrap gap-6">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptsCod}
              onChange={(e) => setAcceptsCod(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-blue-900"
            />
            <span>Cash on Delivery (COD)</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptsPayAtStore}
              onChange={(e) => setAcceptsPayAtStore(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-blue-900"
            />
            <span>Pay at Store Pickup</span>
          </label>
        </div>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={saving || Boolean(uploadingField)}
          className="px-6 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 disabled:opacity-50 transition-colors"
        >
          {saving ? 'Saving...' : store ? 'Save Store Changes' : 'Launch My Digital Store'}
        </button>
      </div>
    </form>
  );
}
