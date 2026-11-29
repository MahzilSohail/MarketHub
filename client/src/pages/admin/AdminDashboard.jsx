import { useEffect, useState } from 'react';
import {
  Users, Store, Package, ShoppingCart, Clock,
  Scale, DollarSign, TrendingUp
} from 'lucide-react';
import { adminService } from '../../services';
import { formatPKR } from '../../utils/currency';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getDashboard()
      .then(({ data }) => setData(data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
      {[...Array(8)].map((_, i) => <div key={i} className="card p-6"><div className="h-8 bg-slate-200 rounded" /></div>)}
    </div>
  );

  const cards = data ? [
    { label: 'Total Users',        value: data.totalUsers,       icon: Users,        color: 'bg-primary-50 text-primary-600' },
    { label: 'Registered Stores',  value: data.totalVendors,     icon: Store,        color: 'bg-violet-50 text-violet-600' },
    { label: 'Active Products',    value: data.totalProducts,    icon: Package,      color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Orders',       value: data.totalOrders,      icon: ShoppingCart, color: 'bg-sky-50 text-sky-600' },
    { label: 'Pending Vendors',    value: data.pendingVendors,   icon: Clock,        color: 'bg-amber-50 text-amber-600' },
    { label: 'Open Disputes',      value: data.openDisputes,     icon: Scale,        color: 'bg-rose-50 text-rose-600' },
    { label: 'Platform Fee Revenue', value: formatPKR(data.platformRevenueCents || 0), icon: DollarSign, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Orders (Last 7d)',   value: data.recentOrders?.length || 0, icon: TrendingUp, color: 'bg-indigo-50 text-indigo-600' },
  ] : [];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>
        <p className="text-sm text-slate-500 mt-0.5">Real-time marketplace metrics, escrow fees, and vendor analytics</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card p-5">
              <div className={`w-10 h-10 rounded-xl ${c.color} flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{c.value}</p>
              <p className="text-xs font-medium text-slate-500 mt-1">{c.label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue per Vendor Analytics */}
        <div className="card">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Revenue by Store</h2>
          </div>
          <div className="p-4">
            {!data?.revenuePerVendor?.length ? (
              <p className="text-sm text-slate-400 text-center py-6">No vendor sales recorded yet</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-slate-500 border-b border-slate-100">
                    <th className="pb-2 font-semibold">Store</th>
                    <th className="pb-2 font-semibold">Items Sold</th>
                    <th className="pb-2 font-semibold text-right">Gross Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data.revenuePerVendor.map((v) => (
                    <tr key={v.vendorId}>
                      <td className="py-2.5 font-medium text-slate-900">{v.businessName}</td>
                      <td className="py-2.5 text-slate-600">{v.orderCount}</td>
                      <td className="py-2.5 font-bold text-slate-900 text-right">{formatPKR(v.revenueCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="card">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Recent Orders (Last 7 Days)</h2>
          </div>
          <div className="p-4 overflow-x-auto">
            {!data?.recentOrders?.length ? (
              <p className="text-sm text-slate-400 text-center py-6">No orders in the last 7 days</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-slate-500 border-b border-slate-100">
                    <th className="pb-2 font-semibold">Date</th>
                    <th className="pb-2 font-semibold">Amount</th>
                    <th className="pb-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data.recentOrders.slice(0, 10).map((o, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="py-2.5 text-slate-600">{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td className="py-2.5 font-semibold text-slate-900">{formatPKR(o.totalAmountInCents)}</td>
                      <td className="py-2.5">
                        <span className={`badge ${o.status === 'DELIVERED' ? 'badge-green' : o.status === 'PAID' ? 'badge-blue' : 'badge-yellow'}`}>{o.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
