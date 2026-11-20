import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          <div className="md:col-span-2">
            <Link to="/" className="font-display text-lg font-bold text-white">
              Kundan Tech Solutions
            </Link>
            <p className="text-sm text-slate-400 mt-3 max-w-md leading-relaxed">
              Digital storefront and catalog infrastructure built for clothing retailers, saree
              boutiques, and local merchants across Sitamarhi, Bihar and India.
            </p>
            <p className="text-xs text-slate-500 mt-4">
              Headquarters: Sitamarhi, Bihar, India
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/register?role=store_owner" className="hover:text-white transition-colors">
                  Create Your Digital Store
                </Link>
              </li>
              <li>
                <Link to="/store/mithila-vastra-kendra-demo" className="hover:text-white transition-colors">
                  Demo Storefront
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white transition-colors">
                  Merchant Dashboard
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-white transition-colors">
                  Track Customer Orders
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Account</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Customer Registration
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-white transition-colors">
                  Reset Password
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Kundan Tech Solutions. All rights reserved.</p>
          <p>Sitamarhi, Bihar · Local Retail Digitalization Initiative</p>
        </div>
      </div>
    </footer>
  );
}
