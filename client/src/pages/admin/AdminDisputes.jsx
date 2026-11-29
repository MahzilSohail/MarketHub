import { useEffect, useState } from 'react';
import { Scale, RotateCcw, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService } from '../../services';
import toast from 'react-hot-toast';

const statusColors = { OPEN:'badge-red',UNDER_REVIEW:'badge-yellow',RESOLVED_REFUND:'badge-green',RESOLVED_RELEASE:'badge-blue',CLOSED:'badge-gray' };

export default function AdminDisputes() {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0 });
  const [resolving, setResolving] = useState(null);
  const [resolutionForm, setResolutionForm] = useState({ resolution: '', action: 'REFUND' });

  const fetchDisputes = () => {
    setLoading(true);
    adminService.getDisputes({ page, limit: 20, ...(statusFilter && { status: statusFilter }) })
      .then(({ data }) => { setDisputes(data.disputes || []); setPagination(data.pagination || {}); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchDisputes(); }, [page, statusFilter]);

  const handleResolve = async (e) => {
    e.preventDefault();
    try {
      await adminService.resolveDispute(resolving, resolutionForm);
      toast.success('Dispute resolved!');
      setResolving(null);
      setResolutionForm({ resolution: '', action: 'REFUND' });
      fetchDisputes();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Disputes ({pagination.total})</h1>
      <div className="flex gap-2 mb-5 flex-wrap">
        {['','OPEN','UNDER_REVIEW','RESOLVED_REFUND','RESOLVED_RELEASE','CLOSED'].map(s=>(
          <button key={s} onClick={()=>{setStatusFilter(s);setPage(1);}}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${statusFilter===s?'bg-primary-600 text-white':'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {s||'All'}
          </button>
        ))}
      </div>
      <div className="card divide-y divide-slate-100">
        {loading?[...Array(4)].map((_,i)=><div key={i} className="p-4 animate-pulse"><div className="h-5 bg-slate-200 rounded w-1/2"/></div>)
        :disputes.length===0?(
          <div className="text-center py-12 text-slate-400">
            <Scale className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p>No disputes found</p>
          </div>
        )
        :disputes.map((d)=>(
          <div key={d.id} className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs text-slate-600 font-semibold">#{d.orderId.slice(0,8).toUpperCase()}</span>
                  <span className={statusColors[d.status]||'badge-gray'}>{d.status}</span>
                </div>
                <p className="font-semibold text-slate-900 mb-0.5">Buyer: {d.order?.buyer?.name}</p>
                <p className="text-xs text-slate-500 mb-1">Vendor: {d.vendor?.businessName}</p>
                <p className="text-sm text-slate-700 mt-2 italic">"{d.reason}"</p>
                {d.resolution && <p className="text-sm text-emerald-700 mt-1 font-medium">Resolution: {d.resolution}</p>}
                <p className="text-xs text-slate-400 mt-1">{new Date(d.createdAt).toLocaleString()}</p>
              </div>
              {['OPEN','UNDER_REVIEW'].includes(d.status) && (
                <button onClick={()=>setResolving(d.id)} className="btn-primary btn-sm flex-shrink-0">Resolve</button>
              )}
            </div>

            {resolving===d.id && (
              <form onSubmit={handleResolve} className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <h4 className="font-semibold text-sm text-slate-900">Resolve Dispute</h4>
                <div>
                  <label className="label">Decision</label>
                  <div className="flex flex-wrap gap-3">
                    {[
                      {v:'REFUND',l:'Issue Refund to Buyer', Icon: RotateCcw},
                      {v:'RELEASE',l:'Release Funds to Vendor', Icon: CheckCircle2}
                    ].map(opt=>{
                      const Icon = opt.Icon;
                      return (
                        <label key={opt.v} className={`flex items-center gap-2 px-3.5 py-2 border-2 rounded-lg cursor-pointer text-sm font-medium ${resolutionForm.action===opt.v?'border-primary-600 bg-primary-50 text-primary-900':'border-slate-200 bg-white text-slate-700'}`}>
                          <input type="radio" name="action" value={opt.v} checked={resolutionForm.action===opt.v}
                            onChange={()=>setResolutionForm({...resolutionForm,action:opt.v})} className="sr-only"/>
                          <Icon className="w-4 h-4" />
                          {opt.l}
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="label">Resolution Note</label>
                  <textarea className="input resize-none" rows={3} required
                    placeholder="Explain the resolution decision..."
                    value={resolutionForm.resolution}
                    onChange={e=>setResolutionForm({...resolutionForm,resolution:e.target.value})}/>
                </div>
                <div className="flex gap-3">
                  <button type="submit" className="btn-primary btn-sm">Confirm Resolution</button>
                  <button type="button" onClick={()=>setResolving(null)} className="btn-secondary btn-sm">Cancel</button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-center items-center gap-3 mt-4">
        <button disabled={page<=1} onClick={()=>setPage(page-1)} className="btn-secondary btn-sm"><ChevronLeft className="w-4 h-4" /> Prev</button>
        <span className="text-sm font-medium text-slate-600">Page {page}</span>
        <button disabled={disputes.length<20} onClick={()=>setPage(page+1)} className="btn-secondary btn-sm">Next <ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
