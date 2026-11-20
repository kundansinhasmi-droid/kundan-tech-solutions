import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Clock, MapPin, Phone, Search, ShoppingBag } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { SmartImage } from '../components/StoreVisuals';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { useCart } from '../context/CartContext';
import { getStoreBySlug } from '../services/storeService';
import { getStoreAvailableProducts, getStoreCategories } from '../services/catalogService';
import { Category, Product, Store } from '../types';
import { formatINR, getDiscountPercent, getEffectivePrice } from '../utils/format';

export function StorefrontPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addToCart, itemCount, openDrawer } = useCart();

  const [store, setStore] = useState<Store | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    let active = true;
    const loadStorefront = async () => {
      if (!slug) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setLoading(true);
      setNotFound(false);
      try {
        const fetchedStore = await getStoreBySlug(slug);
        if (!active) return;
        if (!fetchedStore) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        setStore(fetchedStore);
        const [cats, prods] = await Promise.all([
          getStoreCategories(fetchedStore.storeId),
          getStoreAvailableProducts(fetchedStore.storeId),
        ]);
        if (!active) return;
        setCategories(cats);
        setProducts(prods);
      } catch (err) {
        console.error('Error loading storefront:', err);
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadStorefront();
    return () => {
      active = false;
    };
  }, [slug]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = activeCategoryId === 'all' || p.categoryId === activeCategoryId;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, activeCategoryId, searchQuery]);

  const handleAdd = (product: Product, quantity = 1) => {
    if (!store) return;
    addToCart(
      product,
      {
        storeId: store.storeId,
        storeName: store.storeName,
        storeSlug: store.slug,
        storeOwnerId: store.ownerId,
        acceptsCod: store.acceptsCod,
        acceptsPayAtStore: store.acceptsPayAtStore,
      },
      quantity
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
          <div className="h-56 bg-white border border-slate-200 rounded-2xl animate-pulse mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (notFound || !store) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-8 text-center">
            <h1 className="text-xl font-bold text-slate-900">Storefront not found</h1>
            <p className="text-sm text-slate-600 mt-2">
              This store link may be inactive or misspelled. Check the storefront URL or explore
              active stores on the home page.
            </p>
            <Link
              to="/"
              className="mt-6 inline-block px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900"
            >
              Return Home
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Store Branding Header */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="relative h-48 sm:h-64 rounded-2xl overflow-hidden border border-slate-200">
              <SmartImage
                src={store.bannerUrl}
                alt={store.storeName}
                category={store.category}
                variant="banner"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <SmartImage
                  src={store.logoUrl}
                  alt={`${store.storeName} logo`}
                  variant="logo"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{store.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{store.city}</span>
                    {store.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-blue-800 font-semibold">Demo Storefront</span>
                      </>
                    )}
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                    {store.storeName}
                  </h1>
                  <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">{store.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={openDrawer}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span className="tabular-nums">Shopping Bag ({itemCount})</span>
                </button>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>
                  {store.address}, {store.city}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-500" />
                <span>{store.phone}</span>
              </div>
              {store.businessHours && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>{store.businessHours}</span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Catalog Filters & Search */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setActiveCategoryId('all')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  activeCategoryId === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Products
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.categoryId}
                  type="button"
                  onClick={() => setActiveCategoryId(cat.categoryId)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    activeCategoryId === cat.categoryId
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat.imageUrl && (
                    <img
                      src={cat.imageUrl}
                      alt={cat.categoryName}
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-sm object-cover shrink-0"
                    />
                  )}
                  <span>{cat.categoryName}</span>
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <p className="text-base font-semibold text-slate-900">No matching products found</p>
              <p className="text-sm text-slate-500 mt-1">
                Try clearing your search filter or selecting another category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const effectivePrice = getEffectivePrice(product.price, product.discountPrice);
                const discountPct = getDiscountPercent(product.price, product.discountPrice);
                const inStock = product.isAvailable && product.stock > 0;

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

                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{product.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{inStock ? `${product.stock} left` : 'Out of stock'}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="text-left text-base font-bold text-slate-900 mt-1 hover:text-blue-900"
                        >
                          {product.name}
                        </button>
                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                          {product.description}
                        </p>
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                        <div className="tabular-nums">
                          <span className="text-lg font-bold text-slate-900">
                            {formatINR(effectivePrice)}
                          </span>
                          {discountPct > 0 && (
                            <span className="text-xs text-slate-400 line-through ml-2">
                              {formatINR(product.price)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={!inStock}
                          onClick={() => handleAdd(product, 1)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-blue-900 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          {inStock ? 'Add to Cart' : 'Sold Out'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAdd}
      />
    </div>
  );
}
