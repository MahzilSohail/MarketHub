import { useEffect, useState } from 'react';
import { DollarSign, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService } from '../../services';
import { formatPKR } from '../../utils/currency';

const typeColors = { PAYMENT:'badge-blue',PLATFORM_FEE:'badge-purple',PAYOUT:'badge-green',REFUND:'badge-red' };

export default function AdminTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0 });

  const fetchTransactions = () => {
    setLoading(true);
    adminService.getTransactions({ page, limit: 20, ...(typeFilter && { type: typeFilter }) })
      .then(({ data }) => { setTransactions(data.transactions || []); setPagination(data.pagination || {}); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchTransactions(); }, [page, typeFilter]);

  const totalRevenue = transactions.filter(t=>t.type==='PLATFORM_FEE').reduce((s,t)=>s+t.amountInCents,0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-3">Transaction Ledger</h1>
      {totalRevenue > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 mb-5 text-sm text-emerald-900 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-emerald-600" />
          <span>Platform fees shown on this page: <strong>{formatPKR(totalRevenue)}</strong></span>
        </div>
      )}
      <div className="flex gap-2 mb-5 flex-wrap">
        {['','PAYMENT','PLATFORM_FEE','PAYOUT','REFUND'].map(s=>(
          <button key={s} onClick={()=>{setTypeFilter(s);setPage(1);}}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${typeFilter===s?'bg-primary-600 text-white':'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {s||'All Types'}
          </button>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>{['Date','Order','Buyer','Type','Amount'].map(h=><th key={h} className="px-4 py-3 text-left text-xs uppercase font-semibold text-slate-500">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading?[...Array(5)].map((_,i)=><tr key={i}><td colSpan={5} className="px-4 py-3"><div className="h-4 bg-slate-200 rounded animate-pulse"/></td></tr>)
            :transactions.map((t)=>(
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-slate-500">{new Date(t.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600 font-semibold">#{t.orderId.slice(0,8).toUpperCase()}</td>
                <td className="px-4 py-3 text-slate-700">{t.order?.buyer?.name||'—'}</td>
                <td className="px-4 py-3"><span className={typeColors[t.type]||'badge-gray'}>{t.type}</span></td>
                <td className="px-4 py-3 font-bold text-slate-900">{formatPKR(t.amountInCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading&&transactions.length===0&&<div className="text-center py-10 text-slate-400">No transactions yet</div>}
      </div>
      <div className="flex justify-center items-center gap-3 mt-4">
        <button disabled={page<=1} onClick={()=>setPage(page-1)} className="btn-secondary btn-sm"><ChevronLeft className="w-4 h-4" /> Prev</button>
        <span className="text-sm font-medium text-slate-600">Page {page} · {pagination.total} total</span>
        <button disabled={transactions.length<20} onClick={()=>setPage(page+1)} className="btn-secondary btn-sm">Next <ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
