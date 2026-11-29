import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Package, Truck, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { vendorService } from '../../services';
import { formatPKR } from '../../utils/currency';
import toast from 'react-hot-toast';

const statusColors = {
  PENDING: 'badge-yellow', PAID: 'badge-blue', SHIPPED: 'badge-purple',
  DELIVERED: 'badge-green', REFUNDED: 'badge-gray', DISPUTED: 'badge-red', CANCELLED: 'badge-gray',
};

export default function VendorOrders() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0 });

  const fetchOrders = () => {
    setLoading(true);
    vendorService.getOrders({ page, limit: 15 })
      .then(({ data }) => { setItems(data.items || []); setPagination(data.pagination || {}); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, [page]);

  const handleShip = async (orderId) => {
    if (!confirm('Mark this order as shipped?')) return;
    try {
      await vendorService.markShipped(orderId);
      toast.success('Order marked as shipped!');
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update');
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Store Orders</h1>
      {loading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => <div key={i} className="card p-6 animate-pulse"><div className="h-5 bg-slate-200 rounded w-1/2" /></div>)}
        </div>
      ) : items.length === 0 ? (
        <div className="card text-center py-16 text-slate-400">
          <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-lg font-semibold text-slate-700">No orders yet</p>
          <p className="text-sm mt-1">Orders for your store's products will appear here.</p>
        </div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {items.map((item) => (
            <div key={item.id} className="p-5 flex items-start gap-4">
              <div className="w-14 h-14 bg-slate-100 rounded-lg flex-shrink-0 overflow-hidden">
                {item.product?.images?.[0] ? (
                  <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" />
                ) : <div className="w-full h-full flex items-center justify-center text-slate-300"><Package className="w-6 h-6" /></div>}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-900 text-sm">{item.product?.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">Buyer: {item.order?.buyer?.name} · Qty: {item.quantity}</p>
                <p className="text-xs text-slate-400">{new Date(item.order?.createdAt).toLocaleDateString()}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className={statusColors[item.order?.status] || 'badge-gray'}>{item.order?.status}</span>
                  <span className="text-sm font-bold text-slate-900">{formatPKR(item.subtotalInCents)}</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Link to={`/vendor/orders/${item.order?.id}`} className="btn-secondary btn-sm">
                  <Eye className="w-3.5 h-3.5" /> View
                </Link>
                {item.order?.status === 'PAID' && (
                  <button onClick={() => handleShip(item.order.id)} className="btn-primary btn-sm">
                    <Truck className="w-3.5 h-3.5" /> Ship
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {pagination.total > 15 && (
        <div className="flex justify-center items-center gap-3 mt-6">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary btn-sm"><ChevronLeft className="w-4 h-4" /> Prev</button>
          <span className="text-sm font-medium text-slate-600">Page {page}</span>
          <button disabled={items.length < 15} onClick={() => setPage(page + 1)} className="btn-secondary btn-sm">Next <ChevronRight className="w-4 h-4" /></button>
        </div>
      )}
    </div>
  );
}
