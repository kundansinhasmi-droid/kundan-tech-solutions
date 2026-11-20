import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react';
import { DashboardLayout, DashboardTab } from '../layouts/DashboardLayout';
import { StoreFormPanel } from '../components/dashboard/StoreFormPanel';
import { ProductsManager } from '../components/dashboard/ProductsManager';
import { CategoriesManager } from '../components/dashboard/CategoriesManager';
import { OrdersManager } from '../components/dashboard/OrdersManager';
import { useAuth } from '../context/AuthContext';
import { updateOwnProfile } from '../services/authService';
import { subscribeOwnerProducts, subscribeStoreCategories } from '../services/catalogService';
import { subscribeStoreCustomers, subscribeStoreOrders } from '../services/orderService';
import { subscribeOwnerStore } from '../services/storeService';
import { Category, CustomerRecord, Order, OrderStatus, Product, Store } from '../types';
import { formatINR, formatTimestamp } from '../utils/format';

export function MerchantDashboardPage() {
  const { firebaseUser, profile, loading: authLoading, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  const [store, setStore] = useState<Store | null>(null);
  const [storeLoading, setStoreLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);

  // Owner profile editor
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setOwnerName(profile.fullName || '');
      setOwnerPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (authLoading) return;
    if (!firebaseUser) {
      setStoreLoading(false);
      return;
    }

    setStoreLoading(true);
    const unsubStore = subscribeOwnerStore(firebaseUser.uid, (s) => {
      setStore(s);
      setStoreLoading(false);
    });
    return () => unsubStore();
  }, [firebaseUser, authLoading]);

  useEffect(() => {
    if (!store || !firebaseUser) {
      setCategories([]);
      setProducts([]);
      setOrders([]);
      setCustomers([]);
      return;
    }

    const unsubCats = subscribeStoreCategories(store.storeId, setCategories);
    const unsubProds = subscribeOwnerProducts(store.storeId, firebaseUser.uid, setProducts);
    const unsubOrders = subscribeStoreOrders(store.storeId, firebaseUser.uid, setOrders);
    const unsubCustomers = subscribeStoreCustomers(store.storeId, firebaseUser.uid, setCustomers);

    return () => {
      unsubCats();
      unsubProds();
      unsubOrders();
      unsubCustomers();
    };
  }, [store, firebaseUser]);

  if (authLoading || storeLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">Loading merchant workspace...</div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900">Merchant Sign-In Required</h1>
          <p className="text-sm text-slate-600 mt-2">
            Sign in or register as a Store Owner to create and manage your digital storefront.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              to="/login"
              className="py-2.5 px-4 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900"
            >
              Sign In
            </Link>
            <Link
              to="/register?role=store_owner"
              className="py-2.5 px-4 border border-slate-300 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-50"
            >
              Register Store Owner Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== OrderStatus.CANCELLED)
    .reduce((sum, o) => sum + o.total, 0);
  const pendingOrdersCount = orders.filter((o) => o.orderStatus === OrderStatus.PENDING).length;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      await updateOwnProfile(firebaseUser.uid, {
        fullName: ownerName,
        phone: ownerPhone,
      });
      await refreshProfile();
      setProfileSaved(true);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <DashboardLayout activeTab={activeTab} onSelectTab={setActiveTab} store={store}>
      {!store && activeTab !== 'profile' ? (
        <StoreFormPanel
          ownerId={firebaseUser.uid}
          store={null}
          mode="create"
          onSaved={() => setActiveTab('overview')}
        />
      ) : (
        <>
          {activeTab === 'overview' && store && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    {store.storeName}
                  </h1>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Public storefront URL:{' '}
                    <Link
                      to={`/store/${store.slug}`}
                      className="font-mono text-blue-900 hover:underline inline-flex items-center gap-1"
                    >
                      /store/{store.slug}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 self-start sm:self-auto"
                >
                  Manage Products
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Gross Order Value</span>
                    <TrendingUp className="w-4 h-4 text-blue-900" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
                    {formatINR(totalRevenue)}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Total Orders</span>
                    <ShoppingCart className="w-4 h-4 text-blue-900" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
                    {orders.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    {pendingOrdersCount} pending confirmation
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Catalog Products</span>
                    <Package className="w-4 h-4 text-blue-900" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
                    {products.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    {categories.length} categories
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Store Customers</span>
                    <Users className="w-4 h-4 text-blue-900" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
                    {customers.length}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-semibold text-blue-900 hover:underline"
                  >
                    View all orders
                  </button>
                </div>
                {orders.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No customer orders yet. Share your store link{' '}
                    <span className="font-mono text-slate-700">/store/{store.slug}</span> with local
                    customers to start receiving orders.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                          <th className="py-2.5 px-4">Order</th>
                          <th className="py-2.5 px-4">Customer</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {orders.slice(0, 5).map((o) => (
                          <tr key={o.orderId}>
                            <td className="py-3 px-4 font-mono text-xs text-slate-900">
                              {o.orderNumber}
                            </td>
                            <td className="py-3 px-4 text-slate-700">{o.customerName}</td>
                            <td className="py-3 px-4 text-slate-700">{o.orderStatus}</td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums">
                              {formatINR(o.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'my-store' && store && (
            <StoreFormPanel ownerId={firebaseUser.uid} store={store} mode="profile" />
          )}

          {activeTab === 'settings' && store && (
            <StoreFormPanel ownerId={firebaseUser.uid} store={store} mode="settings" />
          )}

          {activeTab === 'products' && store && (
            <ProductsManager
              store={store}
              categories={categories}
              products={products}
              onGoToCategories={() => setActiveTab('categories')}
            />
          )}

          {activeTab === 'categories' && store && (
            <CategoriesManager store={store} categories={categories} />
          )}

          {activeTab === 'orders' && store && <OrdersManager orders={orders} />}

          {activeTab === 'customers' && store && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Store Customers</h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Customers who have ordered from {store.storeName}.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {customers.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Customer records appear automatically when customers place orders.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                          <th className="py-3 px-4">Customer Name</th>
                          <th className="py-3 px-4">Phone</th>
                          <th className="py-3 px-4 text-right">Orders</th>
                          <th className="py-3 px-4 text-right">Total Spent</th>
                          <th className="py-3 px-4">Last Order</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {customers.map((c) => (
                          <tr key={c.customerId} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-semibold text-slate-900">{c.fullName}</td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-700">{c.phone}</td>
                            <td className="py-3 px-4 text-right tabular-nums">{c.totalOrders}</td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums">
                              {formatINR(c.totalSpent)}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-500">
                              {formatTimestamp(c.updatedAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-slate-200 rounded-xl p-6 max-w-lg space-y-4"
            >
              <h2 className="text-xl font-bold text-slate-900">Owner Account Profile</h2>
              {profileSaved && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                  Profile updated.
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={profile?.email || firebaseUser.email || ''}
                  className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-lg text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  maxLength={20}
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
