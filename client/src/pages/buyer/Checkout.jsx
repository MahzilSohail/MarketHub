import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Check, ArrowLeft, ArrowRight, Store, Package, CreditCard } from 'lucide-react';
import { useCartStore, useAuthStore } from '../../context/store';
import { paymentService } from '../../services';
import { formatPKR } from '../../utils/currency';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import toast from 'react-hot-toast';

const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';
const isStripeConfigured = Boolean(stripeKey && !stripeKey.includes('YOUR_STRIPE'));
const stripePromise = isStripeConfigured ? loadStripe(stripeKey) : null;

function StripeCheckoutForm({ clientSecret, orderId }) {
  const stripe = useStripe();
  const elements = useElements();
  const { clearCart } = useCartStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);

    try {
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
        },
      });

      if (error) {
        toast.error(error.message);
        setLoading(false);
        return;
      }

      if (paymentIntent.status === 'succeeded') {
        clearCart();
        navigate(`/order-success?orderId=${orderId}`, { replace: true });
      }
    } catch (err) {
      toast.error('Payment failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Card Details</label>
        <div className="border border-slate-300 rounded-lg px-4 py-3 bg-white">
          <CardElement options={{
            style: {
              base: {
                fontSize: '15px',
                color: '#0f172a',
                '::placeholder': { color: '#94a3b8' },
              },
            },
          }} />
        </div>
        <p className="text-xs text-slate-400 mt-1.5">Stripe Sandbox test card: 4242 4242 4242 4242, any future date & CVC</p>
      </div>
      <button type="submit" disabled={!stripe || loading} className="btn-primary w-full btn-lg">
        <Lock className="w-4 h-4" />
        {loading ? 'Processing Payment...' : 'Pay & Place Escrow Order'}
      </button>
    </form>
  );
}

function SandboxCheckoutForm({ orderId, totalWithFeeInCents }) {
  const { clearCart } = useCartStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSandboxPay = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await paymentService.confirmSandbox(orderId);
      clearCart();
      toast.success('Escrow payment authorized!');
      navigate(`/order-success?orderId=${orderId}`, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment confirmation failed');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSandboxPay} className="space-y-4">
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-800 inline-flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary-600" />
            Local Escrow Sandbox Mode
          </span>
          <span className="badge badge-blue">Test Environment</span>
        </div>
        <p className="text-xs text-slate-500">
          Simulates Stripe Escrow hold of <strong>{formatPKR(totalWithFeeInCents)}</strong> without charging a real card.
          Funds will be held in escrow until you confirm delivery.
        </p>
      </div>
      <button type="submit" disabled={loading} className="btn-emerald w-full btn-lg">
        <Lock className="w-4 h-4" />
        {loading ? 'Authorizing Escrow...' : `Authorize ${formatPKR(totalWithFeeInCents)} in Escrow`}
      </button>
    </form>
  );
}

export default function Checkout() {
  const { items } = useCartStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [step, setStep] = useState('address');
  const [clientSecret, setClientSecret] = useState('');
  const [isSandbox, setIsSandbox] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState({
    fullName: user?.name || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    zip: '',
    country: 'PK',
  });

  const totalInCents = items.reduce((s, i) => s + i.priceInCents * i.quantity, 0);
  const platformFee = Math.round(totalInCents * 0.05);

  const vendorGroups = Object.values(
    items.reduce((acc, item) => {
      if (!acc[item.vendorId]) {
        acc[item.vendorId] = { vendorId: item.vendorId, vendorName: item.vendorName, items: [], subtotalInCents: 0 };
      }
      acc[item.vendorId].items.push(item);
      acc[item.vendorId].subtotalInCents += item.priceInCents * item.quantity;
      return acc;
    }, {})
  );

  useEffect(() => {
    if (items.length === 0 && !orderId) navigate('/cart');
  }, [items, orderId, navigate]);

  const handleAddressSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await paymentService.createIntent({
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          variantInfo: i.variantInfo,
        })),
        shippingAddress: address,
      });
      setClientSecret(data.clientSecret);
      setIsSandbox(Boolean(data.sandbox));
      setOrderId(data.orderId);
      setStep('payment');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl font-bold text-slate-900 mb-8">Multi-Vendor Checkout</h1>

      {/* Progress */}
      <div className="flex items-center gap-3 mb-8">
        {['address', 'payment', 'confirmation'].map((s, i) => {
          const labels = ['Shipping Address', 'Escrow Payment', 'Confirmation'];
          const done = step === 'payment' && i === 0;
          const active = s === step;
          return (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${done ? 'bg-emerald-600 text-white' : active ? 'bg-primary-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                {done ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-sm font-medium ${active ? 'text-primary-600' : 'text-slate-500'}`}>{labels[i]}</span>
              {i < 2 && <ArrowRight className="w-4 h-4 text-slate-300 mx-1" />}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-2">
          {step === 'address' && (
            <div className="card p-6">
              <h2 className="font-bold text-slate-900 text-lg mb-5">Shipping Address</h2>
              <form onSubmit={handleAddressSubmit} className="space-y-4">
                <div>
                  <label className="label">Full Name</label>
                  <input type="text" className="input" required value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })} />
                </div>
                <div>
                  <label className="label">Address Line 1</label>
                  <input type="text" className="input" required placeholder="House 12, Street 4" value={address.line1}
                    onChange={(e) => setAddress({ ...address, line1: e.target.value })} />
                </div>
                <div>
                  <label className="label">Address Line 2 (optional)</label>
                  <input type="text" className="input" placeholder="Apartment, Sector, Block" value={address.line2}
                    onChange={(e) => setAddress({ ...address, line2: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">City</label>
                    <input type="text" className="input" required value={address.city}
                      onChange={(e) => setAddress({ ...address, city: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Province / State</label>
                    <input type="text" className="input" required value={address.state}
                      onChange={(e) => setAddress({ ...address, state: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Postal Code</label>
                    <input type="text" className="input" required value={address.zip}
                      onChange={(e) => setAddress({ ...address, zip: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Country</label>
                    <select className="input" value={address.country}
                      onChange={(e) => setAddress({ ...address, country: e.target.value })}>
                      <option value="PK">Pakistan</option>
                      <option value="US">United States</option>
                      <option value="GB">United Kingdom</option>
                      <option value="CA">Canada</option>
                      <option value="AU">Australia</option>
                    </select>
                  </div>
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full btn-lg mt-2">
                  {loading ? 'Creating Order...' : <>Continue to Payment <ArrowRight className="w-4 h-4" /></>}
                </button>
              </form>
            </div>
          )}

          {step === 'payment' && clientSecret && (
            <div className="card p-6">
              <h2 className="font-bold text-slate-900 text-lg mb-5">Escrow Payment Details</h2>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6 text-sm text-emerald-900 flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>Your payment is held in escrow. It will only be released to each vendor after you confirm delivery.</span>
              </div>

              {isSandbox || !stripePromise ? (
                <SandboxCheckoutForm orderId={orderId} totalWithFeeInCents={totalInCents + platformFee} />
              ) : (
                <Elements stripe={stripePromise} options={{ clientSecret }}>
                  <StripeCheckoutForm clientSecret={clientSecret} orderId={orderId} />
                </Elements>
              )}

              <button onClick={() => setStep('address')} className="mt-4 text-sm text-slate-500 hover:underline inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to address
              </button>
            </div>
          )}
        </div>

        {/* Multi-Vendor Grouped Order Summary */}
        <div>
          <div className="card p-6 sticky top-24">
            <h2 className="font-bold text-slate-900 text-base mb-4">Order Summary ({vendorGroups.length} Store{vendorGroups.length > 1 ? 's' : ''})</h2>
            <div className="space-y-4 max-h-80 overflow-y-auto mb-4">
              {vendorGroups.map((group) => (
                <div key={group.vendorId} className="border border-slate-100 rounded-lg p-3 bg-slate-50/70">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 pb-2 mb-2 border-b border-slate-200/70">
                    <span className="inline-flex items-center gap-1.5"><Store className="w-3.5 h-3.5 text-primary-600" /> {group.vendorName}</span>
                    <span>{formatPKR(group.subtotalInCents)}</span>
                  </div>
                  <div className="space-y-2">
                    {group.items.map((item) => (
                      <div key={item.productId} className="flex items-center gap-2.5">
                        <div className="w-10 h-10 bg-white rounded border border-slate-200 flex-shrink-0 overflow-hidden">
                          {item.images?.[0] ? (
                            <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                          ) : <div className="w-full h-full flex items-center justify-center text-slate-300"><Package className="w-4 h-4" /></div>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-slate-900 line-clamp-1">{item.name}</p>
                          <p className="text-[11px] text-slate-500">Qty: {item.quantity}</p>
                        </div>
                        <span className="text-xs font-semibold text-slate-900 flex-shrink-0">
                          {formatPKR(item.priceInCents * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <hr className="mb-3" />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal</span><span>{formatPKR(totalInCents)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Platform Fee (5%)</span><span>{formatPKR(platformFee)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span><span className="text-emerald-600 font-semibold">Free</span>
              </div>
              <hr />
              <div className="flex justify-between font-bold text-slate-900 text-base">
                <span>Total</span><span>{formatPKR(totalInCents + platformFee)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
