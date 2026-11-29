import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Store, Package, Minus, Plus, Trash2, ShieldCheck, ArrowRight } from 'lucide-react';
import { useCartStore, useAuthStore } from '../../context/store';
import { formatPKR } from '../../utils/currency';
import toast from 'react-hot-toast';

export default function Cart() {
  const { items, removeItem, updateQuantity, clearCart } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const totalInCents = items.reduce((s, i) => s + i.priceInCents * i.quantity, 0);
  const totalItems = items.reduce((s, i) => s + i.quantity, 0);

  // Group by vendor
  const groups = {};
  for (const item of items) {
    if (!groups[item.vendorId]) groups[item.vendorId] = { vendorName: item.vendorName, items: [], subtotalInCents: 0 };
    groups[item.vendorId].items.push(item);
    groups[item.vendorId].subtotalInCents += item.priceInCents * item.quantity;
  }

  const handleCheckout = () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to checkout');
      navigate('/login');
      return;
    }
    navigate('/checkout');
  };

  if (items.length === 0) return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-5">
        <ShoppingCart className="w-8 h-8" />
      </div>
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Your cart is empty</h2>
      <p className="text-slate-500 mb-8">Discover products from multiple verified stores.</p>
      <Link to="/products" className="btn-primary btn-lg">Browse Products</Link>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Shopping Cart ({totalItems} items)</h1>
        <button onClick={() => { clearCart(); toast.success('Cart cleared'); }} className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1">
          <Trash2 className="w-3.5 h-3.5" /> Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items grouped by Vendor */}
        <div className="lg:col-span-2 space-y-5">
          {Object.entries(groups).map(([vendorId, group]) => (
            <div key={vendorId} className="card">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-primary-600" />
                  <span className="text-sm font-semibold text-slate-800">{group.vendorName}</span>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  Store Subtotal: {formatPKR(group.subtotalInCents)}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {group.items.map((item) => (
                  <div key={`${item.productId}-${JSON.stringify(item.variantInfo)}`} className="p-5 flex gap-4">
                    <div className="w-20 h-20 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0">
                      {item.images?.[0] ? (
                        <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300"><Package className="w-8 h-8" /></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link to={`/products/${item.productId}`} className="font-semibold text-slate-900 hover:text-primary-600 text-sm line-clamp-2">
                        {item.name}
                      </Link>
                      {item.variantInfo && (
                        <p className="text-xs text-slate-500 mt-0.5">
                          {Object.entries(item.variantInfo).map(([k, v]) => `${k}: ${v}`).join(', ')}
                        </p>
                      )}
                      <p className="text-sm font-bold text-primary-600 mt-1">
                        {formatPKR(item.priceInCents)}
                      </p>
                      <div className="flex items-center gap-3 mt-2.5">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg">
                          <button onClick={() => updateQuantity(item.productId, item.quantity - 1, item.variantInfo)}
                            className="p-1.5 text-slate-500 hover:bg-slate-50"><Minus className="w-3.5 h-3.5" /></button>
                          <span className="px-3 py-1 text-xs font-semibold">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.productId, item.quantity + 1, item.variantInfo)}
                            className="p-1.5 text-slate-500 hover:bg-slate-50"><Plus className="w-3.5 h-3.5" /></button>
                        </div>
                        <button onClick={() => removeItem(item.productId, item.variantInfo)}
                          className="text-xs font-medium text-rose-600 hover:text-rose-700 inline-flex items-center gap-1">
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-slate-900">
                        {formatPKR(item.priceInCents * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div>
          <div className="card p-6 sticky top-24">
            <h2 className="font-bold text-slate-900 text-lg mb-4">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({totalItems} items)</span>
                <span className="font-medium text-slate-900">{formatPKR(totalInCents)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Platform Escrow Fee (5%)</span>
                <span className="font-medium text-slate-900">{formatPKR(Math.round(totalInCents * 0.05))}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="text-emerald-600 font-semibold">Free</span>
              </div>
              <hr />
              <div className="flex justify-between font-bold text-slate-900 text-base">
                <span>Total</span>
                <span>{formatPKR(totalInCents + Math.round(totalInCents * 0.05))}</span>
              </div>
            </div>
            <button onClick={handleCheckout} className="btn-primary w-full btn-lg mt-6">
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
            <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>Secured by Stripe escrow — funds held until you confirm delivery.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
