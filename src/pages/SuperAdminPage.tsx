import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Package, ShieldAlert, ShoppingCart, Store as StoreIcon, Users } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import {
  adminUpdateStoreStatus,
  adminUpdateUserAccount,
  fetchPlatformAdminData,
  PlatformAdminData,
} from '../services/adminService';
import { seedDemoClothingStore } from '../services/demoSeedService';
import { StoreStatus, UserRole } from '../types';
import { formatINR, formatTimestamp } from '../utils/format';

export function SuperAdminPage() {
  const { firebaseUser, isSuperAdmin, loading: authLoading } = useAuth();
  const [data, setData] = useState<PlatformAdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<'overview' | 'stores' | 'users' | 'inquiries'>(
    'overview'
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAdmin = async () => {
    setLoading(true);
    try {
      const result = await fetchPlatformAdminData();
      setData(result);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!firebaseUser || !isSuperAdmin) {
      setLoading(false);
      return;
    }
    void loadAdmin();
  }, [firebaseUser, isSuperAdmin, authLoading]);

  const handleToggleStoreStatus = async (storeId: string, current: StoreStatus) => {
    setBusyId(storeId);
    try {
      const next = current === StoreStatus.ACTIVE ? StoreStatus.INACTIVE : StoreStatus.ACTIVE;
      await adminUpdateStoreStatus(storeId, next);
      await loadAdmin();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleUserActive = async (uid: string, currentActive: boolean) => {
    setBusyId(uid);
    try {
      await adminUpdateUserAccount(uid, { isActive: !currentActive });
      await loadAdmin();
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (uid: string, role: UserRole) => {
    setBusyId(uid);
    try {
      await adminUpdateUserAccount(uid, { role });
      await loadAdmin();
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedDemo = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    setNotice(null);
    try {
      const res = await seedDemoClothingStore(firebaseUser.uid);
      setNotice(
        res.created
          ? `Demo store "/store/${res.slug}" created with 8 clothing products.`
          : `Demo store "/store/${res.slug}" is already active in Firestore.`
      );
      await loadAdmin();
    } finally {
      setSeeding(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6 text-sm text-slate-600">
          Loading Super Admin console...
        </main>
        <Footer />
      </div>
    );
  }

  if (!firebaseUser || !isSuperAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-8 text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-red-50 text-red-700 flex items-center justify-center mb-4">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Restricted Super Admin Access</h1>
            <p className="text-sm text-slate-600 mt-2">
              Only authorized Kundan Tech Solutions platform administrators can view this console.
            </p>
            <Link
              to="/"
              className="mt-6 inline-block px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg"
            >
              Return Home
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const merchantsCount =
    data?.users.filter((u) => u.role === UserRole.STORE_OWNER).length || 0;
  const customersCount =
    data?.users.filter((u) => u.role === UserRole.CUSTOMER).length || 0;
  const gmv = data?.orders.reduce((sum, o) => sum + o.total, 0) || 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Platform Super Admin Console
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Kundan Tech Solutions · Merchants, Stores, Catalog &amp; Inquiries
            </p>
          </div>

          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedDemo()}
            className="px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-blue-900 disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
          >
            {seeding ? 'Seeding...' : 'Seed / Verify Demo Store'}
          </button>
        </div>

        {notice && (
          <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-900">
            {notice}
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Merchants</span>
              <Users className="w-4 h-4 text-blue-900" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {merchantsCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Customers</span>
              <Users className="w-4 h-4 text-slate-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {customersCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Stores</span>
              <StoreIcon className="w-4 h-4 text-blue-900" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {data?.stores.length || 0}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Products</span>
              <Package className="w-4 h-4 text-blue-900" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {data?.products.length || 0}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Orders</span>
              <ShoppingCart className="w-4 h-4 text-blue-900" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {data?.orders.length || 0}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{formatINR(gmv)} GMV</p>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-lg self-start w-fit">
          {(
            [
              ['overview', 'Recent Registrations'],
              ['stores', `Stores (${data?.stores.length || 0})`],
              ['users', `Users (${data?.users.length || 0})`],
              ['inquiries', `Inquiries (${data?.inquiries.length || 0})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeSection === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeSection === 'overview' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Recent Platform Registrations</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data?.users.slice(0, 10).map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 px-4 font-semibold text-slate-900">{u.fullName}</td>
                      <td className="py-3 px-4 text-slate-600">{u.email}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">{u.role}</td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        {formatTimestamp(u.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeSection === 'stores' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                    <th className="py-3 px-4">Store Name</th>
                    <th className="py-3 px-4">Slug</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data?.stores.map((s) => (
                    <tr key={s.storeId}>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {s.storeName}
                        {s.isDemo && (
                          <span className="ml-2 text-xs font-normal text-blue-800">(Demo)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">
                        <Link
                          to={`/store/${s.slug}`}
                          className="text-blue-900 hover:underline inline-flex items-center gap-1"
                        >
                          /store/{s.slug}
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{s.city}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            s.status === StoreStatus.ACTIVE ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={busyId === s.storeId}
                          onClick={() => void handleToggleStoreStatus(s.storeId, s.status)}
                          className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
                        >
                          {s.status === StoreStatus.ACTIVE ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeSection === 'users' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data?.users.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 px-4 font-semibold text-slate-900">{u.fullName}</td>
                      <td className="py-3 px-4 text-slate-600">{u.email}</td>
                      <td className="py-3 px-4">
                        <select
                          disabled={busyId === u.uid || u.uid === firebaseUser.uid}
                          value={u.role}
                          onChange={(e) => void handleRoleChange(u.uid, e.target.value as UserRole)}
                          className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                        >
                          <option value={UserRole.CUSTOMER}>customer</option>
                          <option value={UserRole.STORE_OWNER}>store_owner</option>
                          <option value={UserRole.SUPER_ADMIN}>super_admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            u.isActive ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {u.uid !== firebaseUser.uid && (
                          <button
                            type="button"
                            disabled={busyId === u.uid}
                            onClick={() => void handleToggleUserActive(u.uid, u.isActive)}
                            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeSection === 'inquiries' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {data?.inquiries.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No contact inquiries submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {data?.inquiries.map((inq) => (
                  <div key={inq.inquiryId} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        {inq.name} · <span className="font-mono">{inq.phone}</span>
                      </p>
                      <span className="text-xs text-slate-500">
                        {formatTimestamp(inq.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {inq.businessName || 'Retail Inquiry'} · {inq.city}
                    </p>
                    <p className="text-sm text-slate-700 mt-2">{inq.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
