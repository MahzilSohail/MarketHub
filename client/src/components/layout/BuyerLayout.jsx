import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  ShoppingBag, Search, ShoppingCart, User, Package, Store,
  ShieldCheck, LogOut, ChevronDown, ArrowRight
} from 'lucide-react';
import { useAuthStore, useCartStore } from '../../context/store';
import { authService } from '../../services';
import NotificationBell from '../ui/NotificationBell';
import toast from 'react-hot-toast';

export default function BuyerLayout() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const cartItems = useCartStore((s) => s.items);
  const totalItems = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleLogout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    try { await authService.logout(refreshToken); } catch {}
    logout();
    setUserMenuOpen(false);
    navigate('/login');
    toast.success('Logged out');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Escrow Trust Bar */}
      <div className="bg-slate-900 text-slate-300 text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>100% Escrow Protected Payments — Funds released only after delivery confirmation</span>
          </div>
          <Link to="/vendor/onboarding" className="hidden sm:inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium">
            Sell on MarketHub <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Navbar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 font-bold text-xl text-slate-900 flex-shrink-0">
              <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center text-white shadow-sm">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <span className="tracking-tight">Market<span className="text-primary-600">Hub</span></span>
            </Link>

            {/* Search (desktop) */}
            <form className="hidden md:flex flex-1 max-w-xl mx-6" onSubmit={(e) => {
              e.preventDefault();
              const q = e.target.q.value.trim();
              navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
            }}>
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  name="q"
                  type="text"
                  placeholder="Search products, brands, or stores..."
                  className="input pl-10 pr-20 w-full bg-slate-50 border-slate-200 focus:bg-white"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold px-3 py-1.5 rounded-md transition-colors"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Right nav */}
            <nav className="flex items-center gap-2">
              {isAuthenticated && <NotificationBell />}
              {(!isAuthenticated || user?.role === 'BUYER') && (
                <Link
                  to="/cart"
                  className="relative p-2.5 rounded-lg text-slate-600 hover:text-primary-600 hover:bg-slate-100 transition-colors"
                  aria-label="Shopping Cart"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {totalItems > 0 && (
                    <span className="absolute top-0.5 right-0.5 bg-primary-600 text-white text-[10px] rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center font-bold shadow-sm">
                      {totalItems}
                    </span>
                  )}
                </Link>
              )}

              {isAuthenticated ? (
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 p-1.5 pr-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-md bg-primary-600 flex items-center justify-center text-white font-semibold text-xs">
                      {user?.name?.[0]?.toUpperCase()}
                    </div>
                    <span className="hidden sm:block text-sm font-medium text-slate-700 max-w-[120px] truncate">{user?.name}</span>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </button>
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-xs font-semibold text-slate-900 truncate">{user?.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                      </div>
                      <Link to="/profile" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <User className="w-4 h-4 text-slate-400" /> Profile Settings
                      </Link>
                      <Link to="/orders" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <Package className="w-4 h-4 text-slate-400" /> My Orders
                      </Link>
                      {(user?.role === 'VENDOR' || user?.role === 'ADMIN') && (
                        <Link to="/vendor/dashboard" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                          <Store className="w-4 h-4 text-primary-500" /> Vendor Dashboard
                        </Link>
                      )}
                      {user?.role === 'ADMIN' && (
                        <Link to="/admin/dashboard" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" /> Admin Panel
                        </Link>
                      )}
                      <div className="border-t border-slate-100 my-1" />
                      <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50">
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link to="/login" className="btn-secondary btn-sm">Sign In</Link>
                  <Link to="/register" className="btn-primary btn-sm">Get Started</Link>
                </div>
              )}
            </nav>
          </div>
        </div>

        {/* Category nav */}
        <div className="border-t border-slate-100 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-6 h-11 overflow-x-auto text-sm">
              <Link to="/products" className="whitespace-nowrap text-slate-700 hover:text-primary-600 font-medium transition-colors">All Products</Link>
              <Link to="/products?sort=popular" className="whitespace-nowrap text-slate-600 hover:text-primary-600 transition-colors">Best Sellers</Link>
              <Link to="/products?sort=newest" className="whitespace-nowrap text-slate-600 hover:text-primary-600 transition-colors">New Arrivals</Link>
              <Link to="/products?sort=price_asc" className="whitespace-nowrap text-slate-600 hover:text-primary-600 transition-colors">Value Deals</Link>
              <Link to="/products?inStock=true" className="whitespace-nowrap text-slate-600 hover:text-primary-600 transition-colors">In Stock</Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 mt-16 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 font-bold text-lg text-white mb-3">
                <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <span>MarketHub</span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                Multi-vendor marketplace with Stripe-powered escrow payments protecting both buyers and sellers.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">Buyers</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/products" className="hover:text-white transition-colors">Browse Catalog</Link></li>
                <li><Link to="/cart" className="hover:text-white transition-colors">Shopping Cart</Link></li>
                <li><Link to="/orders" className="hover:text-white transition-colors">Track Orders</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">Vendors</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/vendor/onboarding" className="hover:text-white transition-colors">Open a Store</Link></li>
                <li><Link to="/vendor/dashboard" className="hover:text-white transition-colors">Vendor Portal</Link></li>
                <li><Link to="/vendor/payouts" className="hover:text-white transition-colors">Escrow Payouts</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">Security</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-400" /> Escrow Protection</li>
                <li>Dispute Resolution</li>
                <li>Verified Sellers</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
            <p>© 2026 MarketHub. All rights reserved.</p>
            <p className="mt-2 sm:mt-0">Multi-Vendor Marketplace with Escrow Payments</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
