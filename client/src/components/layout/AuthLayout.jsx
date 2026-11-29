import { Link, Outlet } from 'react-router-dom';
import { ShoppingBag, ShieldCheck } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-xl bg-primary-600 flex items-center justify-center text-white shadow-lg shadow-primary-600/30">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold text-white tracking-tight">Market<span className="text-primary-400">Hub</span></span>
          </Link>
          <p className="text-slate-400 text-xs mt-2.5 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Escrow-Protected Multi-Vendor Marketplace
          </p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
