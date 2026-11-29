import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Package, Edit3, Archive, ChevronLeft, ChevronRight } from 'lucide-react';
import { productService } from '../../services';
import { formatPKR } from '../../utils/currency';
import toast from 'react-hot-toast';

export default function VendorProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchProducts = () => {
    setLoading(true);
    productService.getMyProducts({ page, limit: 15, ...(statusFilter ? { status: statusFilter } : {}) })
      .then(({ data }) => {
        setProducts(data.products || []);
        setPagination(data.pagination || {});
      })
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProducts(); }, [page, statusFilter]);

  const handleDelete = async (id) => {
    if (!confirm('Archive this product?')) return;
    try {
      await productService.delete(id);
      toast.success('Product archived');
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to archive');
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">My Products</h1>
        <Link to="/vendor/products/new" className="btn-primary btn-sm">
          <Plus className="w-4 h-4" /> Add Product
        </Link>
      </div>

      <div className="flex gap-2 mb-5">
        {['', 'ACTIVE', 'ARCHIVED'].map((s) => (
          <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${statusFilter === s ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="aspect-video bg-slate-200" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-4 bg-slate-200 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="card text-center py-16 text-slate-400">
          <Package className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-lg font-semibold text-slate-700">No products yet</p>
          <Link to="/vendor/products/new" className="btn-primary mt-4 inline-flex">Add Your First Product</Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {products.map((p) => (
              <div key={p.id} className="card overflow-hidden">
                <div className="aspect-video bg-slate-100 overflow-hidden">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300"><Package className="w-10 h-10" /></div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="font-semibold text-slate-900 text-sm line-clamp-2">{p.name}</h3>
                    <span className={`badge flex-shrink-0 ${p.status === 'ACTIVE' ? 'badge-green' : p.status === 'FLAGGED' ? 'badge-red' : 'badge-gray'}`}>
                      {p.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-3">{p.category?.name || 'Uncategorized'}</p>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-bold text-slate-900">{formatPKR(p.priceInCents)}</span>
                    <span className="text-xs font-medium text-slate-500">Stock: {p.stock}</span>
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/vendor/products/${p.id}/edit`} className="btn-secondary btn-sm flex-1">
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </Link>
                    <button onClick={() => handleDelete(p.id)} className="btn-danger btn-sm flex-1">
                      <Archive className="w-3.5 h-3.5" /> Archive
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {pagination.total > 15 && (
            <div className="flex justify-center items-center gap-3 mt-6">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary btn-sm"><ChevronLeft className="w-4 h-4" /> Prev</button>
              <span className="text-sm font-medium text-slate-600">Page {page}</span>
              <button disabled={products.length < 15} onClick={() => setPage(page + 1)} className="btn-secondary btn-sm">Next <ChevronRight className="w-4 h-4" /></button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
