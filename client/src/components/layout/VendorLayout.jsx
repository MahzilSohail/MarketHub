import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingCart, Wallet, Store,
  Home, LogOut, ShoppingBag
} from 'lucide-react';
import { useAuthStore } from '../../context/store';
import { authService } from '../../services';
import NotificationBell from '../ui/NotificationBell';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/vendor/dashboard',  label: 'Dashboard',    icon: LayoutDashboard },
  { to: '/vendor/products',   label: 'Products',     icon: Package },
  { to: '/vendor/orders',     label: 'Orders',       icon: ShoppingCart },
  { to: '/vendor/payouts',    label: 'Payouts',      icon: Wallet },
  { to: '/vendor/onboarding', label: 'Store Profile',icon: Store },
];

export default function VendorLayout() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    try { await authService.logout(refreshToken); } catch {}
    logout();
    navigate('/login');
    toast.success('Logged out');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col fixed h-full z-40">
        <div className="h-16 flex items-center px-6 border-b border-slate-100">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span>Market<span className="text-primary-600">Hub</span></span>
          </Link>
        </div>

        <div className="px-4 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-700 font-bold">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.vendorProfile?.businessName || user?.name}</p>
              <p className="text-xs text-slate-500">Vendor Portal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-primary-600' : 'text-slate-400'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-slate-100 space-y-1">
          <Link to="/" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">
            <Home className="w-4 h-4 text-slate-400" /> Storefront
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="ml-64 flex-1 flex flex-col min-h-screen">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-30">
          <h1 className="text-base font-semibold text-slate-800">Vendor Management</h1>
          <div className="flex items-center gap-3">
            <NotificationBell />
            {user?.vendorProfile?.status && (
              <span className={`badge ${user.vendorProfile.status === 'APPROVED' ? 'badge-green' : 'badge-yellow'}`}>
                Store Status: {user.vendorProfile.status}
              </span>
            )}
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
