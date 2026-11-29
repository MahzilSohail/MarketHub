import { useEffect, useState } from 'react';
import { Check, X, Ban, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService } from '../../services';
import toast from 'react-hot-toast';

const statusColors = { PENDING:'badge-yellow', APPROVED:'badge-green', REJECTED:'badge-red', SUSPENDED:'badge-gray' };

export default function AdminVendors() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0 });
  const [acting, setActing] = useState(null);

  const fetchVendors = () => {
    setLoading(true);
    adminService.getVendors({ page, limit: 20, ...(statusFilter && { status: statusFilter }) })
      .then(({ data }) => { setVendors(data.vendors || []); setPagination(data.pagination || {}); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchVendors(); }, [page, statusFilter]);

  const handleStatus = async (id, status) => {
    const note = status === 'REJECTED' ? prompt('Reason for rejection (optional):') : '';
    setActing(id);
    try {
      await adminService.updateVendorStatus(id, { status, note });
      toast.success(`Vendor ${status.toLowerCase()}`);
      fetchVendors();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    } finally {
      setActing(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Vendors ({pagination.total})</h1>
      <div className="flex gap-2 mb-5">
        {['','PENDING','APPROVED','REJECTED','SUSPENDED'].map((s) => (
          <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${statusFilter===s?'bg-primary-600 text-white':'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {s||'All'}
          </button>
        ))}
      </div>

      <div className="card divide-y divide-slate-100">
        {loading ? [...Array(5)].map((_,i)=>(
          <div key={i} className="p-4 animate-pulse"><div className="h-5 bg-slate-200 rounded w-1/3"/></div>
        )) : vendors.length === 0 ? (
          <div className="text-center py-12 text-slate-400">No vendors found</div>
        ) : vendors.map((v) => (
          <div key={v.id} className="p-5 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                {v.logo && <img src={v.logo} alt="" className="w-8 h-8 rounded-lg object-cover"/>}
                <span className="font-semibold text-slate-900">{v.businessName}</span>
                <span className={statusColors[v.status]||'badge-gray'}>{v.status}</span>
              </div>
              <p className="text-sm text-slate-500">{v.user?.name} · {v.user?.email}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {v._count?.products} products · {v._count?.orderItems} orders · Joined {new Date(v.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              {v.status !== 'APPROVED' && (
                <button disabled={acting===v.id} onClick={()=>handleStatus(v.id,'APPROVED')}
                  className="btn-emerald btn-sm"><Check className="w-3.5 h-3.5" /> Approve</button>
              )}
              {v.status !== 'REJECTED' && (
                <button disabled={acting===v.id} onClick={()=>handleStatus(v.id,'REJECTED')}
                  className="btn-danger btn-sm"><X className="w-3.5 h-3.5" /> Reject</button>
              )}
              {v.status === 'APPROVED' && (
                <button disabled={acting===v.id} onClick={()=>handleStatus(v.id,'SUSPENDED')}
                  className="btn-secondary btn-sm"><Ban className="w-3.5 h-3.5" /> Suspend</button>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-center items-center gap-3 mt-4">
        <button disabled={page<=1} onClick={()=>setPage(page-1)} className="btn-secondary btn-sm"><ChevronLeft className="w-4 h-4" /> Prev</button>
        <span className="text-sm font-medium text-slate-600">Page {page}</span>
        <button disabled={vendors.length<20} onClick={()=>setPage(page+1)} className="btn-secondary btn-sm">Next <ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
