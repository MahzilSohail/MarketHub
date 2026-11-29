import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService } from '../../services';
import { formatPKR } from '../../utils/currency';

const statusColors = { PENDING:'badge-yellow',PAID:'badge-blue',SHIPPED:'badge-purple',DELIVERED:'badge-green',REFUNDED:'badge-gray',DISPUTED:'badge-red',CANCELLED:'badge-gray' };

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0 });

  const fetchOrders = () => {
    setLoading(true);
    adminService.getOrders({ page, limit: 20, ...(statusFilter && { status: statusFilter }) })
      .then(({ data }) => { setOrders(data.orders || []); setPagination(data.pagination || {}); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, [page, statusFilter]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Orders ({pagination.total})</h1>
      <div className="flex gap-2 mb-5 overflow-x-auto pb-2 flex-wrap">
        {['','PENDING','PAID','SHIPPED','DELIVERED','REFUNDED','DISPUTED','CANCELLED'].map(s=>(
          <button key={s} onClick={()=>{setStatusFilter(s);setPage(1);}}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${statusFilter===s?'bg-primary-600 text-white':'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {s||'All'}
          </button>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>{['Order ID','Buyer','Items','Total','Status','Date'].map(h=><th key={h} className="px-4 py-3 text-left text-xs uppercase font-semibold text-slate-500">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading?[...Array(5)].map((_,i)=><tr key={i}><td colSpan={6} className="px-4 py-3"><div className="h-4 bg-slate-200 rounded animate-pulse"/></td></tr>)
            :orders.map((o)=>(
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs text-slate-700 font-semibold">#{o.id.slice(0,8).toUpperCase()}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{o.buyer?.name}</p>
                  <p className="text-xs text-slate-400">{o.buyer?.email}</p>
                </td>
                <td className="px-4 py-3 text-slate-500">{o.items?.length} item(s)</td>
                <td className="px-4 py-3 font-bold text-slate-900">{formatPKR(o.totalAmountInCents)}</td>
                <td className="px-4 py-3"><span className={statusColors[o.status]||'badge-gray'}>{o.status}</span></td>
                <td className="px-4 py-3 text-slate-500">{new Date(o.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading&&orders.length===0&&<div className="text-center py-10 text-slate-400">No orders found</div>}
      </div>
      <div className="flex justify-center items-center gap-3 mt-4">
        <button disabled={page<=1} onClick={()=>setPage(page-1)} className="btn-secondary btn-sm"><ChevronLeft className="w-4 h-4" /> Prev</button>
        <span className="text-sm font-medium text-slate-600">Page {page}</span>
        <button disabled={orders.length<20} onClick={()=>setPage(page+1)} className="btn-secondary btn-sm">Next <ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
