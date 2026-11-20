import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MapPin, Phone, ShoppingBag, Store as StoreIcon } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { HeroStorefrontIllustration, SmartImage } from '../components/StoreVisuals';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getActiveStores } from '../services/storeService';
import { getPublicAvailableProducts } from '../services/catalogService';
import { submitContactInquiry } from '../services/orderService';
import { DEMO_STORE_SLUG, seedDemoClothingStore } from '../services/demoSeedService';
import { Product, Store } from '../types';
import { formatINR, getDiscountPercent, getEffectivePrice } from '../utils/format';

const PLATFORM_CATEGORIES = [
  {
    name: "Men's Clothing",
    detail: 'Kurtas, shirts, trousers & festive ethnic sets',
  },
  {
    name: "Women's Clothing",
    detail: 'Tussar & Banarasi sarees, kurtis & bridal wear',
  },
  {
    name: "Kids' Clothing",
    detail: 'Everyday wear, ethnic sets & school apparel',
  },
  {
    name: 'Accessories',
    detail: 'Mojari footwear, stoles, dupattas & bags',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01.',
    title: 'Register Your Shop Profile',
    description:
      'Sign up in minutes with your store name, Sitamarhi or local address, business hours, and contact number.',
  },
  {
    step: '02.',
    title: 'Publish Categories & Catalog',
    description:
      'Upload product photos, set regular and discounted INR pricing, and manage stock availability without coding.',
  },
  {
    step: '03.',
    title: 'Share Link & Fulfill Orders',
    description:
      'Share your unique /store/your-shop URL on WhatsApp and accept Cash on Delivery or Pay-at-Store orders.',
  },
];

const MERCHANT_BENEFITS = [
  'Unique storefront link (/store/your-shop-name) ready for WhatsApp & social sharing',
  'Zero transaction commission on Cash on Delivery and in-store pickup orders',
  'Mobile-friendly catalog management built for non-technical shopkeepers',
  'Dedicated onboarding support for clothing stores & boutiques in Sitamarhi, Bihar',
];

export function LandingPage() {
  const { firebaseUser } = useAuth();
  const { addToCart } = useCart();

  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  // Contact inquiry form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [city, setCity] = useState('Sitamarhi, Bihar');
  const [message, setMessage] = useState('');
  const [sendingContact, setSendingContact] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  const loadMarketplaceData = async () => {
    setLoadingData(true);
    try {
      const [activeStores, availableProducts] = await Promise.all([
        getActiveStores(),
        getPublicAvailableProducts(8),
      ]);
      setStores(activeStores);
      setProducts(availableProducts);
    } catch (err) {
      console.error('Error loading landing marketplace data:', err);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    void loadMarketplaceData();
  }, []);

  const handleSeedDemo = async () => {
    if (!firebaseUser) {
      setSeedMessage('Please sign in first to initialize the sample store in Firestore.');
      return;
    }
    setSeedingDemo(true);
    setSeedMessage(null);
    try {
      const res = await seedDemoClothingStore(firebaseUser.uid);
      setSeedMessage(
        res.created
          ? 'Demo clothing store seeded in Firestore!'
          : 'Demo clothing store already exists in Firestore.'
      );
      await loadMarketplaceData();
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Unable to seed demo store.');
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    if (name.trim().length < 2 || phone.trim().length < 6 || message.trim().length < 5) {
      setContactError('Please enter your name, phone number, and a brief message.');
      return;
    }
    setSendingContact(true);
    try {
      await submitContactInquiry({
        name: name.trim(),
        phone: phone.trim(),
        businessName: businessName.trim(),
        city: city.trim(),
        message: message.trim(),
      });
      setContactSent(true);
      setName('');
      setPhone('');
      setBusinessName('');
      setMessage('');
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Failed to send inquiry.');
    } finally {
      setSendingContact(false);
    }
  };

  const handleAddProductFromLanding = (product: Product, quantity = 1) => {
    const parentStore = stores.find((s) => s.storeId === product.storeId);
    addToCart(
      product,
      {
        storeId: product.storeId,
        storeName: parentStore?.storeName || 'Local Retail Store',
        storeSlug: parentStore?.slug || DEMO_STORE_SLUG,
        storeOwnerId: product.storeOwnerId,
        acceptsCod: parentStore?.acceptsCod ?? true,
        acceptsPayAtStore: parentStore?.acceptsPayAtStore ?? true,
      },
      quantity
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-blue-800 tracking-wide uppercase">
                  Sitamarhi, Bihar · Digital Store Platform
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 mt-3 leading-[1.12] [text-wrap:balance]">
                  Bring your clothing &amp; retail store online without writing code.
                </h1>
                <p className="text-base sm:text-lg text-slate-600 mt-5 leading-relaxed max-w-xl">
                  Kundan Tech Solutions equips garment stores, saree boutiques, and local merchants
                  with a clean digital storefront, product catalog, and WhatsApp-ready order flow.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    to="/register?role=store_owner"
                    className="inline-flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
                  >
                    <span>Create Your Digital Store</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to={`/store/${DEMO_STORE_SLUG}`}
                    className="inline-flex items-center gap-2 px-5 py-3.5 border border-slate-300 bg-white text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <span>Explore Demo Store</span>
                  </Link>
                </div>

                <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-3 gap-6 max-w-lg">
                  <div>
                    <p className="text-xl font-bold text-slate-900 tabular-nums">₹0</p>
                    <p className="text-xs text-slate-500 mt-0.5">Order Commission</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-slate-900 tabular-nums">COD</p>
                    <p className="text-xs text-slate-500 mt-0.5">&amp; Store Pickup</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-slate-900 tabular-nums">100%</p>
                    <p className="text-xs text-slate-500 mt-0.5">Mobile Ready</p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex items-stretch">
                <HeroStorefrontIllustration />
              </div>
            </div>
          </div>
        </section>

        {/* Featured Stores */}
        <section id="featured-stores" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Featured Local Stores
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Active storefronts powered by Kundan Tech Solutions.
              </p>
            </div>
            {stores.length === 0 && !loadingData && (
              <button
                type="button"
                disabled={seedingDemo}
                onClick={() => void handleSeedDemo()}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-slate-900 disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
              >
                {seedingDemo ? 'Seeding Demo Store...' : 'Seed Demo Clothing Store'}
              </button>
            )}
          </div>

          {seedMessage && (
            <div className="mb-6 p-3.5 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-900 flex items-center justify-between gap-4">
              <span>{seedMessage}</span>
              {!firebaseUser && (
                <Link to="/login" className="text-xs font-semibold underline shrink-0">
                  Sign In
                </Link>
              )}
            </div>
          )}

          {loadingData ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 h-52 animate-pulse" />
              ))}
            </div>
          ) : stores.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <StoreIcon className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900">No active stores published yet</h3>
              <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                Be the first Sitamarhi merchant to create a digital store, or sign in to initialize
                the Mithila Vastra Kendra demo catalog.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  to="/register?role=store_owner"
                  className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-blue-900"
                >
                  Create Your Digital Store
                </Link>
                <button
                  type="button"
                  disabled={seedingDemo}
                  onClick={() => void handleSeedDemo()}
                  className="px-4 py-2 text-sm font-medium border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50"
                >
                  {seedingDemo ? 'Initializing...' : 'Initialize Demo Store'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {stores.slice(0, 6).map((store) => (
                <Link
                  key={store.storeId}
                  to={`/store/${store.slug}`}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-300 hover:shadow-sm transition-all flex flex-col"
                >
                  <div className="h-36 overflow-hidden border-b border-slate-200">
                    <SmartImage
                      src={store.bannerUrl}
                      alt={store.storeName}
                      category={store.category}
                      variant="banner"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{store.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{store.city}</span>
                        {store.isDemo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-blue-800 font-medium">Demo Data</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mt-1.5 group-hover:text-blue-900 transition-colors">
                        {store.storeName}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1.5 line-clamp-2">
                        {store.description || store.address}
                      </p>
                    </div>
                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-700">
                      <span className="font-mono text-slate-500 truncate">/store/{store.slug}</span>
                      <span className="inline-flex items-center gap-1 text-blue-900 shrink-0">
                        Visit Store <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Featured Products */}
        {products.length > 0 && (
          <section className="bg-white border-y border-slate-200 py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    Featured Catalog Products
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Curated apparel and retail goods across local storefronts.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {products.slice(0, 8).map((product) => {
                  const effectivePrice = getEffectivePrice(product.price, product.discountPrice);
                  const discountPct = getDiscountPercent(product.price, product.discountPrice);
                  return (
                    <div
                      key={product.productId}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="aspect-[4/3] w-full overflow-hidden border-b border-slate-100 text-left"
                      >
                        <SmartImage
                          src={product.images[0]}
                          alt={product.name}
                          category={product.categoryName}
                          className="w-full h-full object-cover"
                        />
                      </button>
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <span className="truncate">{product.categoryName}</span>
                            {product.isDemo && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Demo</span>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className="text-left text-base font-semibold text-slate-900 mt-1 hover:text-blue-900 line-clamp-1"
                          >
                            {product.name}
                          </button>
                        </div>

                        <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div className="tabular-nums">
                            <span className="text-base font-bold text-slate-900">
                              {formatINR(effectivePrice)}
                            </span>
                            {discountPct > 0 && (
                              <span className="text-xs text-slate-400 line-through ml-1.5">
                                {formatINR(product.price)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddProductFromLanding(product, 1)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Categories & How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Built for Clothing &amp; Local Retail Categories
              </h2>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                Designed around the real inventory workflows of saree shops, readymade garment
                showrooms, and local retail merchants in Sitamarhi.
              </p>

              <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-xl px-5">
                {PLATFORM_CATEGORIES.map((cat) => (
                  <div key={cat.name} className="py-4">
                    <h3 className="text-sm font-semibold text-slate-900">{cat.name}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">{cat.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                How the Platform Works
              </h2>
              <p className="text-sm text-slate-600 mt-3">
                Go from an offline retail counter to an active online catalog in three clear steps.
              </p>

              <div className="mt-6 space-y-4">
                {HOW_IT_WORKS.map((item) => (
                  <div
                    key={item.step}
                    className="bg-white border border-slate-200 rounded-xl p-6 flex items-start gap-4"
                  >
                    <span className="font-mono text-sm font-bold text-blue-900 pt-0.5">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Benefits & Contact Section */}
        <section id="contact" className="bg-white border-t border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Why Local Shop Owners Choose Kundan Tech Solutions
              </h2>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                Keep full ownership of your customers and pricing without complex marketplace fees.
              </p>

              <ul className="mt-6 space-y-4">
                {MERCHANT_BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 text-sm text-slate-700">
                    <CheckCircle2 className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-sm">
                <div className="flex items-center gap-2 text-slate-800 font-medium">
                  <MapPin className="w-4 h-4 text-blue-900" />
                  <span>Sitamarhi, Bihar, India</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone className="w-4 h-4 text-blue-900" />
                  <span>Merchant Onboarding Support · Mon–Sat, 10 AM – 7 PM</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8">
                <h3 className="text-xl font-bold text-slate-900">
                  Request Merchant Onboarding Assistance
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Have questions about launching your digital store? Send us your details.
                </p>

                {contactSent ? (
                  <div className="mt-6 p-5 bg-white border border-emerald-200 rounded-xl">
                    <p className="text-sm font-semibold text-emerald-800">
                      Inquiry received! Our team in Sitamarhi will contact you shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => setContactSent(false)}
                      className="mt-3 text-xs font-medium text-slate-700 underline"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="mt-6 space-y-4">
                    {contactError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                        {contactError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Your Name *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={100}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Full name"
                          className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={20}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98XXX XXXXX"
                          className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Shop / Business Name
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          placeholder="e.g. Shankar Vastralaya"
                          className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          City / District
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        How can we help? *
                      </label>
                      <textarea
                        required
                        rows={3}
                        maxLength={1000}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us about your clothing store or catalog requirements"
                        className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={sendingContact}
                      className="w-full py-3 px-4 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 disabled:opacity-50 transition-colors"
                    >
                      {sendingContact ? 'Submitting...' : 'Submit Inquiry'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddProductFromLanding}
      />
    </div>
  );
}
