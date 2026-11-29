import { useEffect, useState } from 'react';
import { Package, Flag, RotateCcw, Archive, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService } from '../../services';
import { formatPKR } from '../../utils/currency';
import toast from 'react-hot-toast';

const statusColors = { ACTIVE:'badge-green', FLAGGED:'badge-red', ARCHIVED:'badge-gray' };

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0 });

  const fetchProducts = () => {
    setLoading(true);
    adminService.getProducts({ page, limit: 20, ...(statusFilter && { status: statusFilter }) })
      .then(({ data }) => { setProducts(data.products || []); setPagination(data.pagination || {}); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProducts(); }, [page, statusFilter]);

  const handleStatus = async (id, status) => {
    try {
      await adminService.updateProductStatus(id, { status });
      toast.success(`Product ${status.toLowerCase()}`);
      fetchProducts();
    } catch (err) { toast.error('Failed'); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Products ({pagination.total})</h1>
      <div className="flex gap-2 mb-5">
        {['','ACTIVE','FLAGGED','ARCHIVED'].map((s)=>(
          <button key={s} onClick={()=>{setStatusFilter(s);setPage(1);}}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${statusFilter===s?'bg-primary-600 text-white':'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {s||'All'}
          </button>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>{['Image','Name','Vendor','Category','Price','Stock','Status','Actions'].map(h=><th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 text-xs uppercase">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? [...Array(5)].map((_,i)=><tr key={i}><td colSpan={8} className="px-4 py-3"><div className="h-4 bg-slate-200 rounded animate-pulse"/></td></tr>)
            : products.map((p)=>(
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-lg overflow-hidden">
                    {p.images?.[0]?<img src={p.images[0]} alt="" className="w-full h-full object-cover"/>:<span className="flex items-center justify-center h-full text-slate-300"><Package className="w-5 h-5" /></span>}
                  </div>
                </td>
                <td className="px-4 py-3 font-medium text-slate-900 max-w-[200px] truncate">{p.name}</td>
                <td className="px-4 py-3 text-slate-500">{p.vendor?.businessName}</td>
                <td className="px-4 py-3 text-slate-500">{p.category?.name||'—'}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{formatPKR(p.priceInCents)}</td>
                <td className="px-4 py-3 text-slate-500">{p.stock}</td>
                <td className="px-4 py-3"><span className={statusColors[p.status]||'badge-gray'}>{p.status}</span></td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    {p.status!=='FLAGGED'&&<button onClick={()=>handleStatus(p.id,'FLAGGED')} className="btn-danger btn-sm"><Flag className="w-3 h-3" /> Flag</button>}
                    {p.status!=='ACTIVE'&&<button onClick={()=>handleStatus(p.id,'ACTIVE')} className="btn-emerald btn-sm"><RotateCcw className="w-3 h-3" /> Restore</button>}
                    {p.status!=='ARCHIVED'&&<button onClick={()=>handleStatus(p.id,'ARCHIVED')} className="btn-secondary btn-sm"><Archive className="w-3 h-3" /> Archive</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading&&products.length===0&&<div className="text-center py-10 text-slate-400">No products found</div>}
      </div>
      <div className="flex justify-center items-center gap-3 mt-4">
        <button disabled={page<=1} onClick={()=>setPage(page-1)} className="btn-secondary btn-sm"><ChevronLeft className="w-4 h-4" /> Prev</button>
        <span className="text-sm font-medium text-slate-600">Page {page}</span>
        <button disabled={products.length<20} onClick={()=>setPage(page+1)} className="btn-secondary btn-sm">Next <ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
