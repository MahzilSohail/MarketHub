import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { orderService } from '../../services';
import { formatPKR } from '../../utils/currency';
import toast from 'react-hot-toast';

const statusColors = {
  PENDING:   'badge-yellow',
  PAID:      'badge-blue',
  SHIPPED:   'badge-purple',
  DELIVERED: 'badge-green',
  REFUNDED:  'badge-gray',
  DISPUTED:  'badge-red',
  CANCELLED: 'badge-gray',
};

export default function BuyerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, total: 0 });
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchOrders = () => {
    setLoading(true);
    orderService.getAll({ page, limit: 10, ...(filter ? { status: filter } : {}) })
      .then(({ data }) => {
        setOrders(data.orders || []);
        setPagination(data.pagination || {});
      })
      .catch(() => toast.error('Failed to load orders'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, [page, filter]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">My Orders</h1>

      {/* Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {['', 'PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'REFUNDED', 'DISPUTED', 'CANCELLED'].map((s) => (
          <button key={s} onClick={() => { setFilter(s); setPage(1); }}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === s ? 'bg-primary-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {s || 'All Orders'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-5 bg-slate-200 rounded w-1/3 mb-3" />
              <div className="h-4 bg-slate-200 rounded w-1/4" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card text-center py-16 text-slate-400">
          <Package className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-lg font-semibold text-slate-700">No orders found</p>
          <Link to="/products" className="btn-primary mt-4 inline-flex">Start Shopping</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const storeCount = new Set(order.items?.map((i) => i.vendor?.businessName)).size;
            return (
              <Link key={order.id} to={`/orders/${order.id}`} className="card p-5 block hover:shadow-md hover:border-primary-200 transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-mono text-sm font-bold text-slate-900">#{order.id.slice(0, 8).toUpperCase()}</span>
                      <span className={statusColors[order.status] || 'badge-gray'}>{order.status}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                    <p className="text-sm text-slate-600 mt-1.5">
                      {order.items?.length} item{order.items?.length !== 1 ? 's' : ''} across {storeCount} store{storeCount !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900 text-lg">{formatPKR(order.totalAmountInCents)}</p>
                    <p className="text-primary-600 text-xs font-semibold mt-1 inline-flex items-center gap-1">
                      View Details <ArrowRight className="w-3.5 h-3.5" />
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {pagination.total > 10 && (
        <div className="flex justify-center items-center gap-3 mt-8">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary btn-sm">
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-sm font-medium text-slate-600">Page {page}</span>
          <button disabled={orders.length < 10} onClick={() => setPage(page + 1)} className="btn-secondary btn-sm">
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
