import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Package } from 'lucide-react';
import { orderService } from '../../services';
import { formatPKR } from '../../utils/currency';

export default function VendorOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService.getOne(id).then(({ data }) => setOrder(data.order)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="animate-pulse p-8"><div className="h-8 bg-slate-200 rounded w-1/3" /></div>;
  if (!order) return <div className="p-8 text-slate-500">Order not found</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-2 text-xs text-slate-500 mb-6">
        <Link to="/vendor/orders" className="hover:text-primary-600 inline-flex items-center gap-1 font-medium">
          <ArrowLeft className="w-3.5 h-3.5" /> Store Orders
        </Link>
        <span>/</span>
        <span className="font-mono text-slate-700 font-semibold">#{order.id.slice(0, 8).toUpperCase()}</span>
      </div>
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900 text-lg">Order Details</h2>
          <span className="badge badge-blue">{order.status}</span>
        </div>
        <div className="space-y-3 text-sm mb-6">
          <div className="flex justify-between"><span className="text-slate-500">Buyer</span><span className="font-medium text-slate-900">{order.buyer?.name}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Date</span><span className="text-slate-700">{new Date(order.createdAt).toLocaleString()}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Total</span><span className="font-bold text-slate-900">{formatPKR(order.totalAmountInCents)}</span></div>
        </div>
        <div className="border-t border-slate-100 pt-4">
          <h3 className="font-semibold text-xs uppercase tracking-wide text-slate-500 mb-3">Items</h3>
          {order.items?.map((item) => (
            <div key={item.id} className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0">
                {item.product?.images?.[0] ? <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-300"><Package className="w-5 h-5" /></div>}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">{item.product?.name}</p>
                <p className="text-xs text-slate-500">Qty: {item.quantity} × {formatPKR(item.unitPriceInCents)}</p>
              </div>
              <span className="font-bold text-sm text-slate-900">{formatPKR(item.subtotalInCents)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-slate-100 pt-4 mt-4">
          <h3 className="font-semibold text-xs uppercase tracking-wide text-slate-500 mb-2">Shipping Address</h3>
          <div className="text-sm text-slate-600 space-y-0.5">
            {order.shippingAddress && Object.entries(order.shippingAddress).map(([k, v]) => v && <p key={k}>{String(v)}</p>)}
          </div>
        </div>
      </div>
    </div>
  );
}
