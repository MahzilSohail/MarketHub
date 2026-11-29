import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Store, Package, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { productService, categoryService } from '../../services';
import { formatPKR } from '../../utils/currency';

function ProductCard({ product }) {
  const price = formatPKR(product.priceInCents);
  const img = product.images?.[0];
  return (
    <Link to={`/products/${product.id}`} className="card group hover:shadow-lg hover:border-primary-200 transition-all duration-200 flex flex-col">
      <div className="aspect-square bg-slate-100 overflow-hidden relative">
        {img ? (
          <img src={img} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300">
            <Package className="w-12 h-12" />
          </div>
        )}
        <span className={`absolute top-2.5 right-2.5 badge ${product.stock > 0 ? 'badge-green' : 'badge-red'}`}>
          {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
          <Store className="w-3.5 h-3.5 text-primary-500 flex-shrink-0" />
          <span className="truncate font-medium">{product.vendor?.businessName}</span>
        </div>
        <h3 className="font-semibold text-slate-900 text-sm line-clamp-2 mb-1 group-hover:text-primary-600 transition-colors">{product.name}</h3>
        <p className="text-xs text-slate-400 mb-3">{product.category?.name || 'General'}</p>
        <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-100">
          <span className="text-base font-bold text-slate-900">{price}</span>
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{(product.rating || 0).toFixed(1)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, limit: 20 });
  const [loading, setLoading] = useState(true);

  const filters = {
    search: searchParams.get('search') || '',
    categoryId: searchParams.get('categoryId') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minRating: searchParams.get('minRating') || '',
    sort: searchParams.get('sort') || 'newest',
    inStock: searchParams.get('inStock') || '',
    page: parseInt(searchParams.get('page') || '1'),
  };

  const fetchProducts = useCallback(() => {
    setLoading(true);
    const params = {};
    Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });

    productService.list(params)
      .then(({ data }) => {
        setProducts(data.products || []);
        setPagination(data.pagination || {});
      })
      .finally(() => setLoading(false));
  }, [searchParams.toString()]);

  useEffect(() => {
    categoryService.list().then(({ data }) => setCategories(data.categories || []));
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const updateFilter = (key, value) => {
    const p = new URLSearchParams(searchParams);
    if (value) p.set(key, value); else p.delete(key);
    p.set('page', '1');
    setSearchParams(p);
  };

  const totalPages = Math.ceil((pagination.total || 0) / (pagination.limit || 20));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex gap-6">
        {/* Sidebar Filters */}
        <aside className="w-64 flex-shrink-0 hidden lg:block">
          <div className="card p-5 sticky top-24 space-y-5">
            <div className="flex items-center gap-2 font-semibold text-slate-900 pb-3 border-b border-slate-100">
              <SlidersHorizontal className="w-4 h-4 text-primary-600" />
              <span>Filters</span>
            </div>

            <div>
              <label className="label">Search</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  className="input pl-9"
                  placeholder="Keyword..."
                  value={filters.search}
                  onChange={(e) => updateFilter('search', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="label">Category</label>
              <select className="input" value={filters.categoryId} onChange={(e) => updateFilter('categoryId', e.target.value)}>
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label className="label">Price Range (PKR)</label>
              <div className="flex gap-2">
                <input type="number" className="input" placeholder="Min" value={filters.minPrice}
                  onChange={(e) => updateFilter('minPrice', e.target.value)} min="0" />
                <input type="number" className="input" placeholder="Max" value={filters.maxPrice}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)} min="0" />
              </div>
            </div>

            <div>
              <label className="label">Minimum Rating</label>
              <select className="input" value={filters.minRating} onChange={(e) => updateFilter('minRating', e.target.value)}>
                <option value="">Any Rating</option>
                {[4, 3, 2, 1].map((r) => <option key={r} value={r}>{r}+ Stars</option>)}
              </select>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={filters.inStock === 'true'}
                onChange={(e) => updateFilter('inStock', e.target.checked ? 'true' : '')}
                className="rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
              <span className="text-sm text-slate-700 font-medium">In Stock Only</span>
            </label>

            <button onClick={() => setSearchParams({})} className="btn-secondary w-full btn-sm">
              Reset All Filters
            </button>
          </div>
        </aside>

        {/* Products */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 bg-white p-4 rounded-xl border border-slate-200/80">
            <p className="text-sm font-medium text-slate-600">
              {loading ? 'Searching catalog...' : `${pagination.total || 0} products found`}
            </p>
            <select className="input w-auto text-sm py-1.5" value={filters.sort} onChange={(e) => updateFilter('sort', e.target.value)}>
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="card animate-pulse">
                  <div className="aspect-square bg-slate-200" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                    <div className="h-4 bg-slate-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="card text-center py-20 text-slate-400">
              <Search className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-lg font-semibold text-slate-700">No products match your filters</p>
              <p className="text-sm mt-1">Try adjusting your search or clearing filters</p>
              <button onClick={() => setSearchParams({})} className="btn-primary btn-sm mt-4">Clear Filters</button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                {products.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-3 mt-8">
                  <button disabled={filters.page <= 1} onClick={() => updateFilter('page', filters.page - 1)} className="btn-secondary btn-sm">
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </button>
                  <span className="text-sm font-medium text-slate-600">
                    Page {filters.page} of {totalPages}
                  </span>
                  <button disabled={filters.page >= totalPages} onClick={() => updateFilter('page', filters.page + 1)} className="btn-secondary btn-sm">
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
