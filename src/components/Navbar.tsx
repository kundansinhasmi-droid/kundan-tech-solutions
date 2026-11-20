import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { firebaseUser, isSuperAdmin, isStoreOwner, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const isLanding = location.pathname === '/';

  const handleNavSection = (hash: string) => {
    setMobileOpen(false);
    if (isLanding) {
      const el = document.getElementById(hash);
      el?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(`/#${hash}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Kundan Tech Solutions
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => handleNavSection('featured-stores')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Stores
          </button>
          <button
            type="button"
            onClick={() => handleNavSection('how-it-works')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </button>
          {firebaseUser ? (
            <Link
              to="/orders"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              My Orders
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => handleNavSection('contact')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </button>
          )}
          {isSuperAdmin ? (
            <Link
              to="/admin"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Super Admin
            </Link>
          ) : firebaseUser ? (
            <button
              type="button"
              onClick={() => void logout()}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {itemCount > 0 && (
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">Cart ({itemCount})</span>
            </button>
          )}
          {isStoreOwner || firebaseUser ? (
            <Link
              to="/dashboard"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
            >
              Store Dashboard
            </Link>
          ) : (
            <Link
              to="/register?role=store_owner"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
            >
              Create Your Digital Store
            </Link>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex md:hidden items-center gap-2">
          {itemCount > 0 && (
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open shopping cart"
              className="p-2 text-slate-700 border border-slate-200 rounded-lg"
            >
              <ShoppingBag className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="p-2 text-slate-700 rounded-lg hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <button
            type="button"
            onClick={() => handleNavSection('featured-stores')}
            className="block w-full text-left py-2 text-sm font-medium text-slate-700"
          >
            Stores
          </button>
          <button
            type="button"
            onClick={() => handleNavSection('how-it-works')}
            className="block w-full text-left py-2 text-sm font-medium text-slate-700"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleNavSection('contact')}
            className="block w-full text-left py-2 text-sm font-medium text-slate-700"
          >
            Contact
          </button>
          {firebaseUser ? (
            <>
              <Link
                to="/orders"
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-slate-700"
              >
                My Orders
              </Link>
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-slate-900"
              >
                Store Dashboard
              </Link>
              {isSuperAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2 text-sm font-medium text-blue-800"
                >
                  Super Admin
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void logout();
                }}
                className="block w-full text-left py-2 text-sm font-medium text-red-700"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center py-2.5 text-sm font-medium text-slate-800 border border-slate-300 rounded-lg"
              >
                Sign In
              </Link>
              <Link
                to="/register?role=store_owner"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg"
              >
                Create Your Digital Store
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
