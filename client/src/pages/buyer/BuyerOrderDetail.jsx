import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Package, CheckCircle2, RotateCcw, Scale, XCircle } from 'lucide-react';
import { orderService } from '../../services';
import { formatPKR } from '../../utils/currency';
import toast from 'react-hot-toast';

const statusColors = {
  PENDING: 'badge-yellow', PAID: 'badge-blue', SHIPPED: 'badge-purple',
  DELIVERED: 'badge-green', REFUNDED: 'badge-gray', DISPUTED: 'badge-red', CANCELLED: 'badge-gray',
};

export default function BuyerOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refundReason, setRefundReason] = useState('');
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [acting, setActing] = useState(false);

  const fetchOrder = () => {
    orderService.getOne(id).then(({ data }) => setOrder(data.order)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrder(); }, [id]);

  const handleConfirmDelivery = async () => {
    setActing(true);
    try {
      await orderService.confirmDelivery(id);
      toast.success('Delivery confirmed! Payout scheduled for the vendor.');
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to confirm delivery');
    } finally {
      setActing(false);
    }
  };

  const handleRefund = async (e) => {
    e.preventDefault();
    setActing(true);
    try {
      await orderService.requestRefund(id, refundReason);
      toast.success('Refund request submitted. Admin will review.');
      setShowRefundForm(false);
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit refund request');
    } finally {
      setActing(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    setActing(true);
    try {
      await orderService.cancel(id);
      toast.success('Order cancelled');
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Cannot cancel at this stage');
    } finally {
      setActing(false);
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-10 animate-pulse"><div className="h-8 bg-slate-200 rounded w-1/3 mb-6" /></div>;
  if (!order) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-2 text-xs text-slate-500 mb-6">
        <Link to="/orders" className="hover:text-primary-600 inline-flex items-center gap-1 font-medium">
          <ArrowLeft className="w-3.5 h-3.5" /> My Orders
        </Link>
        <span>/</span>
        <span className="font-mono text-slate-700 font-semibold">#{order.id.slice(0, 8).toUpperCase()}</span>
      </div>

      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Order Details</h1>
          <p className="text-sm text-slate-500 mt-1">Placed on {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <span className={statusColors[order.status] || 'badge-gray'}>{order.status}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Items */}
        <div className="card md:col-span-2 divide-y divide-slate-100">
          <div className="px-5 py-3 font-semibold text-xs uppercase tracking-wide text-slate-600 bg-slate-50">Order Items</div>
          {order.items?.map((item) => (
            <div key={item.id} className="p-5 flex gap-4">
              <div className="w-16 h-16 bg-slate-100 rounded-lg flex-shrink-0 overflow-hidden">
                {item.product?.images?.[0] ? (
                  <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" />
                ) : <div className="w-full h-full flex items-center justify-center text-slate-300"><Package className="w-6 h-6" /></div>}
              </div>
              <div className="flex-1">
                <Link to={`/products/${item.productId}`} className="font-semibold text-slate-900 hover:text-primary-600 text-sm">
                  {item.product?.name}
                </Link>
                <p className="text-xs text-slate-500 mt-0.5">Sold by {item.vendor?.businessName}</p>
                <p className="text-xs text-slate-600 mt-1">
                  Qty: {item.quantity} × {formatPKR(item.unitPriceInCents)}
                </p>
              </div>
              <div className="text-right font-bold text-slate-900">
                {formatPKR(item.subtotalInCents)}
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 mb-3">Payment Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatPKR(order.totalAmountInCents)}</span></div>
            <div className="flex justify-between text-slate-600"><span>Platform fee</span><span>{formatPKR(order.platformFeeInCents)}</span></div>
            <hr />
            <div className="flex justify-between font-bold text-slate-900 text-base"><span>Total</span><span>{formatPKR(order.totalAmountInCents + order.platformFeeInCents)}</span></div>
          </div>
        </div>

        {/* Shipping */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 mb-3">Shipping Address</h3>
          <div className="text-sm text-slate-600 space-y-1">
            {order.shippingAddress && Object.entries(order.shippingAddress).map(([k, v]) => v && (
              <p key={k}>{String(v)}</p>
            ))}
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="card p-5 mb-6">
        <h3 className="font-semibold text-slate-900 mb-4">Order State History</h3>
        <div className="relative">
          {order.transitions?.map((t, i) => (
            <div key={t.id} className="flex gap-4 mb-4 last:mb-0">
              <div className="flex flex-col items-center">
                <div className="w-3 h-3 rounded-full bg-primary-600 mt-1 flex-shrink-0" />
                {i < order.transitions.length - 1 && <div className="w-0.5 bg-slate-200 flex-1 mt-1" />}
              </div>
              <div className="pb-4">
                <p className="text-sm font-semibold text-slate-900">{t.toStatus}</p>
                {t.note && <p className="text-xs text-slate-500 mt-0.5">{t.note}</p>}
                <p className="text-xs text-slate-400 mt-1">{new Date(t.createdAt).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="card p-5">
        <h3 className="font-semibold text-slate-900 mb-4">Escrow & Order Actions</h3>
        <div className="flex flex-wrap gap-3">
          {order.status === 'SHIPPED' && (
            <button onClick={handleConfirmDelivery} disabled={acting} className="btn-emerald">
              <CheckCircle2 className="w-4 h-4" />
              {acting ? 'Processing...' : 'Confirm Delivery & Release Escrow'}
            </button>
          )}
          {['PAID', 'SHIPPED', 'DELIVERED'].includes(order.status) && !order.dispute && (
            <button onClick={() => setShowRefundForm(!showRefundForm)} className="btn-secondary">
              <RotateCcw className="w-4 h-4" /> Request Refund / Open Dispute
            </button>
          )}
          {order.status === 'PENDING' && (
            <button onClick={handleCancel} disabled={acting} className="btn-danger">
              <XCircle className="w-4 h-4" /> Cancel Order
            </button>
          )}
        </div>

        {showRefundForm && (
          <form onSubmit={handleRefund} className="mt-4 space-y-3 pt-4 border-t border-slate-100">
            <div>
              <label className="label">Reason for refund</label>
              <textarea className="input resize-none" rows={3} required
                placeholder="Please describe your issue..."
                value={refundReason} onChange={(e) => setRefundReason(e.target.value)} />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={acting} className="btn-danger btn-sm">
                {acting ? 'Submitting...' : 'Submit Refund Request'}
              </button>
              <button type="button" onClick={() => setShowRefundForm(false)} className="btn-secondary btn-sm">Cancel</button>
            </div>
          </form>
        )}

        {order.dispute && (
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm flex items-start gap-2.5">
            <Scale className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-900">Dispute Status: {order.dispute.status}</p>
              {order.dispute.resolution && <p className="text-amber-800 mt-1">{order.dispute.resolution}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
