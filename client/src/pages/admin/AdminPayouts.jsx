import { useEffect, useState } from 'react';
import { AlertTriangle, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService } from '../../services';
import { formatPKR } from '../../utils/currency';
import toast from 'react-hot-toast';

const statusColors = { PENDING:'badge-yellow',SCHEDULED:'badge-blue',COMPLETED:'badge-green',FAILED:'badge-red' };

export default function AdminPayouts() {
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0 });
  const [approving, setApproving] = useState(null);

  const fetchPayouts = () => {
    setLoading(true);
    adminService.getPayouts({ page, limit: 20, ...(statusFilter && { status: statusFilter }) })
      .then(({ data }) => { setPayouts(data.payouts || []); setPagination(data.pagination || {}); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPayouts(); }, [page, statusFilter]);

  const handleApprove = async (id) => {
    if (!confirm('Approve and process this payout?')) return;
    setApproving(id);
    try {
      await adminService.approvePayout(id);
      toast.success('Payout approved and processed!');
      fetchPayouts();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to process payout');
    } finally {
      setApproving(null);
    }
  };

  const totalPending = payouts.filter(p=>['PENDING','SCHEDULED'].includes(p.status)).reduce((s,p)=>s+p.amountInCents,0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-3">Vendor Payouts</h1>
      {totalPending > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 mb-5 text-sm text-amber-900 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span><strong>{formatPKR(totalPending)}</strong> in pending payouts awaiting approval on this page.</span>
        </div>
      )}
      <div className="flex gap-2 mb-5 flex-wrap">
        {['','PENDING','SCHEDULED','COMPLETED','FAILED'].map(s=>(
          <button key={s} onClick={()=>{setStatusFilter(s);setPage(1);}}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${statusFilter===s?'bg-primary-600 text-white':'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {s||'All'}
          </button>
        ))}
      </div>
      <div className="card divide-y divide-slate-100">
        {loading?[...Array(5)].map((_,i)=><div key={i} className="p-4 animate-pulse"><div className="h-5 bg-slate-200 rounded w-1/2"/></div>)
        :payouts.length===0?<div className="text-center py-12 text-slate-400">No payouts found</div>
        :payouts.map((p)=>(
          <div key={p.id} className="p-5 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <span className="font-bold text-slate-900">{formatPKR(p.amountInCents)}</span>
                <span className={statusColors[p.status]||'badge-gray'}>{p.status}</span>
              </div>
              <p className="text-sm text-slate-600">Vendor: {p.vendor?.businessName}</p>
              {p.vendor?.stripeAccountId && <p className="text-xs text-slate-400 font-mono">Stripe: {p.vendor.stripeAccountId}</p>}
              <p className="text-xs text-slate-400 mt-0.5">{new Date(p.createdAt).toLocaleString()}</p>
              {p.scheduledAt && <p className="text-xs text-primary-600">Scheduled: {new Date(p.scheduledAt).toLocaleDateString()}</p>}
              {p.stripeTransferId && <p className="text-xs text-emerald-600 font-mono">Transfer: {p.stripeTransferId}</p>}
            </div>
            {['PENDING','SCHEDULED'].includes(p.status) && (
              <button disabled={approving===p.id} onClick={()=>handleApprove(p.id)}
                className="btn-emerald btn-sm flex-shrink-0">
                <Check className="w-3.5 h-3.5" />
                {approving===p.id?'Processing...':'Approve & Pay'}
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-center items-center gap-3 mt-4">
        <button disabled={page<=1} onClick={()=>setPage(page-1)} className="btn-secondary btn-sm"><ChevronLeft className="w-4 h-4" /> Prev</button>
        <span className="text-sm font-medium text-slate-600">Page {page}</span>
        <button disabled={payouts.length<20} onClick={()=>setPage(page+1)} className="btn-secondary btn-sm">Next <ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
