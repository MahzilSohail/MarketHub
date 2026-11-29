import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, ShoppingCart, DollarSign, Clock, Plus, Store, ArrowRight } from 'lucide-react';
import { vendorService } from '../../services';
import { formatPKR } from '../../utils/currency';

export default function VendorDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    vendorService.getStats()
      .then(({ data }) => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const statCards = stats ? [
    { label: 'Total Products', value: stats.totalProducts, icon: Package, color: 'bg-primary-50 text-primary-600', link: '/vendor/products' },
    { label: 'Total Orders', value: stats.totalOrders, icon: ShoppingCart, color: 'bg-emerald-50 text-emerald-600', link: '/vendor/orders' },
    { label: 'Total Revenue', value: formatPKR(stats.totalRevenueCents), icon: DollarSign, color: 'bg-violet-50 text-violet-600' },
    { label: 'Pending Payouts', value: formatPKR(stats.pendingPayoutAmount), icon: Clock, color: 'bg-amber-50 text-amber-600', link: '/vendor/payouts' },
  ] : [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vendor Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Overview of your store performance and payouts</p>
        </div>
        <Link to="/vendor/products/new" className="btn-primary btn-sm">
          <Plus className="w-4 h-4" /> Add Product
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse"><div className="h-8 bg-slate-200 rounded" /></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className={`card p-5 ${s.link ? 'cursor-pointer hover:shadow-md hover:border-primary-200 transition-all' : ''}`}
                onClick={() => s.link && navigate(s.link)}>
                <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center mb-3`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                <p className="text-xs font-medium text-slate-500 mt-1">{s.label}</p>
              </div>
            );
          })}
        </div>
      )}

      {stats?.recentOrders?.length > 0 && (
        <div className="card">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent Store Orders</h2>
            <Link to="/vendor/orders" className="text-primary-600 text-xs font-semibold hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {stats.recentOrders.slice(0, 5).map((item) => (
              <div key={item.id} className="px-6 py-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-slate-900">{item.product?.name}</p>
                  <p className="text-xs text-slate-500">{item.order?.buyer?.name} · {new Date(item.order?.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={`badge ${item.order?.status === 'DELIVERED' ? 'badge-green' : item.order?.status === 'PAID' ? 'badge-blue' : 'badge-yellow'}`}>
                  {item.order?.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!stats && !loading && (
        <div className="card text-center py-16 text-slate-400">
          <Store className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-lg font-semibold text-slate-700">Complete your vendor profile first</p>
          <p className="text-sm text-slate-500 mt-1">Submit your store & KYC details to start listing products.</p>
          <Link to="/vendor/onboarding" className="btn-primary mt-5 inline-flex">Set Up Store Profile</Link>
        </div>
      )}
    </div>
  );
}
