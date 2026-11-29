import { useEffect, useState } from 'react';
import { Wallet, ShieldCheck } from 'lucide-react';
import { vendorService } from '../../services';
import { formatPKR } from '../../utils/currency';

const statusColors = {
  PENDING: 'badge-yellow', SCHEDULED: 'badge-blue', COMPLETED: 'badge-green', FAILED: 'badge-red',
};

export default function VendorPayouts() {
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vendorService.getPayouts()
      .then(({ data }) => setPayouts(data.payouts || []))
      .finally(() => setLoading(false));
  }, []);

  const totalEarned = payouts.filter((p) => p.status === 'COMPLETED').reduce((s, p) => s + p.amountInCents, 0);
  const totalPending = payouts.filter((p) => ['PENDING', 'SCHEDULED'].includes(p.status)).reduce((s, p) => s + p.amountInCents, 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Escrow Payouts</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Total Released</p>
          <p className="text-2xl font-bold text-emerald-600">{formatPKR(totalEarned)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Pending / Scheduled</p>
          <p className="text-2xl font-bold text-amber-600">{formatPKR(totalPending)}</p>
        </div>
      </div>

      <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 mb-6 text-sm text-primary-900 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold mb-0.5">Escrow Payout Policy</p>
          <p className="text-xs text-primary-800">Payouts are scheduled 24 hours after the buyer confirms delivery and released upon admin approval.</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="card p-5 animate-pulse"><div className="h-5 bg-slate-200 rounded w-1/2" /></div>)}
        </div>
      ) : payouts.length === 0 ? (
        <div className="card text-center py-16 text-slate-400">
          <Wallet className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-lg font-semibold text-slate-700">No payouts yet</p>
          <p className="text-sm mt-1">Payouts appear here once buyers confirm delivery.</p>
        </div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {payouts.map((p) => (
            <div key={p.id} className="p-5 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900">{formatPKR(p.amountInCents)}</p>
                <p className="text-xs text-slate-500 mt-0.5">{new Date(p.createdAt).toLocaleDateString()}</p>
                {p.scheduledAt && <p className="text-xs text-slate-400">Scheduled for {new Date(p.scheduledAt).toLocaleDateString()}</p>}
                {p.stripeTransferId && <p className="text-xs text-emerald-600 mt-1 font-mono">Transfer: {p.stripeTransferId}</p>}
              </div>
              <span className={statusColors[p.status] || 'badge-gray'}>{p.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
