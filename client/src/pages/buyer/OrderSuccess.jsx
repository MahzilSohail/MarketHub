import { Link, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import { orderService } from '../../services';
import { useCartStore } from '../../context/store';
import { formatPKR } from '../../utils/currency';

export default function OrderSuccess() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const [order, setOrder] = useState(null);
  const { clearCart } = useCartStore();

  useEffect(() => {
    clearCart();
    if (orderId) {
      orderService.getOne(orderId).then(({ data }) => setOrder(data.order)).catch(() => {});
    }
  }, [orderId, clearCart]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-6">
        <CheckCircle2 className="w-10 h-10" />
      </div>
      <h1 className="text-3xl font-bold text-slate-900 mb-2">Order Placed Successfully</h1>
      <p className="text-slate-500 mb-6">Your payment is held securely in escrow. You'll be notified when it ships.</p>
      {orderId && (
        <div className="card p-4 mb-6 text-sm">
          <p className="text-xs uppercase tracking-wide text-slate-400 font-semibold">Order Reference</p>
          <p className="font-mono font-semibold text-slate-900 mt-1">{orderId}</p>
        </div>
      )}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-8 text-sm text-emerald-900 flex items-start gap-3 text-left">
        <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold mb-0.5">Escrow Protection Active</p>
          <p className="text-xs text-emerald-800">
            Your {order ? formatPKR(order.totalAmountInCents) : '...'} is being held safely.
            Once you confirm delivery, the payment will be released to the vendor.
          </p>
        </div>
      </div>
      <div className="flex justify-center gap-4">
        <Link to={`/orders/${orderId}`} className="btn-primary">
          View Order <ArrowRight className="w-4 h-4" />
        </Link>
        <Link to="/products" className="btn-secondary">Continue Shopping</Link>
      </div>
    </div>
  );
}
