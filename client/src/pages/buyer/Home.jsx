import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, ShieldCheck, Truck, RotateCcw, Store, Star,
  Package, Tag, ArrowRight, Sparkles
} from 'lucide-react';
import { productService, categoryService } from '../../services';
import { formatPKR } from '../../utils/currency';
import toast from 'react-hot-toast';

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
        {product.stock <= 0 && (
          <span className="absolute top-2.5 right-2.5 badge badge-red">Out of Stock</span>
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
          <Store className="w-3.5 h-3.5 text-primary-500 flex-shrink-0" />
          <span className="truncate font-medium">{product.vendor?.businessName}</span>
        </div>
        <h3 className="font-semibold text-slate-900 text-sm line-clamp-2 mb-2 group-hover:text-primary-600 transition-colors">
          {product.name}
        </h3>
        <div className="flex items-center gap-1 mb-3 mt-auto">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span className="text-xs font-semibold text-slate-700">{(product.rating || 0).toFixed(1)}</span>
          <span className="text-xs text-slate-400">({product.ratingCount || 0})</span>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-base font-bold text-slate-900">{price}</span>
          <span className="text-xs font-medium text-primary-600 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
            View <ArrowRight className="w-3 h-3" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      productService.getFeatured(),
      categoryService.list(),
    ]).then(([prodRes, catRes]) => {
      setFeatured(prodRes.data.products || []);
      setCategories(catRes.data.categories || []);
    }).catch(() => toast.error('Failed to load storefront data'))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = e.target.q.value.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-slate-900 via-slate-900 to-primary-950 text-white py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.22),transparent_50%)]" />
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/15 px-4 py-1.5 rounded-full text-xs font-medium text-primary-200 mb-6">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            Trusted Multi-Vendor Marketplace
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 leading-tight">
            Shop from verified stores,<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-300 to-emerald-300">
              protected by Escrow
            </span>
          </h1>
          <p className="text-slate-300 text-base md:text-lg mb-8 max-w-2xl mx-auto">
            Buy from multiple independent vendors in a single checkout. Your payment stays safely in escrow until you confirm delivery.
          </p>
          <form onSubmit={handleSearch} className="max-w-xl mx-auto flex gap-2">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                name="q"
                type="text"
                placeholder="Search electronics, home goods, fashion..."
                className="w-full pl-11 pr-4 py-3.5 rounded-xl text-slate-900 bg-white text-sm md:text-base outline-none shadow-lg"
              />
            </div>
            <button type="submit" className="bg-primary-600 hover:bg-primary-500 text-white font-semibold px-6 py-3.5 rounded-xl transition-colors shadow-lg">
              Search
            </button>
          </form>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto text-xs">
            {[
              { icon: ShieldCheck, label: 'Escrow Protected' },
              { icon: Store, label: 'Verified Vendors' },
              { icon: Truck, label: 'Tracked Shipping' },
              { icon: RotateCcw, label: 'Dispute & Refunds' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center justify-center gap-2 bg-white/10 border border-white/10 px-3 py-2 rounded-lg text-slate-200">
                <Icon className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Shop by Category</h2>
            <Link to="/products" className="text-primary-600 hover:text-primary-700 text-sm font-semibold inline-flex items-center gap-1">
              Browse all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/products?categoryId=${cat.id}`}
                className="flex flex-col items-center gap-2.5 p-4 bg-white rounded-xl border border-slate-200 hover:border-primary-400 hover:shadow-md transition-all text-center group"
              >
                <div className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center group-hover:bg-primary-600 group-hover:text-white transition-colors">
                  {cat.image ? (
                    <img src={cat.image} alt={cat.name} className="w-full h-full object-cover rounded-xl" />
                  ) : (
                    <Tag className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <span className="text-sm font-semibold text-slate-800 block">{cat.name}</span>
                  <span className="text-xs text-slate-400">{cat._count?.products || 0} items</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Featured Products</h2>
            <p className="text-sm text-slate-500 mt-0.5">Top-rated items from our verified marketplace stores</p>
          </div>
          <Link to="/products" className="btn-secondary btn-sm">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="aspect-square bg-slate-200" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                  <div className="h-4 bg-slate-200 rounded" />
                  <div className="h-4 bg-slate-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="card text-center py-16 text-slate-400">
            <Package className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-lg font-medium text-slate-600">No products listed yet</p>
            <p className="text-sm mt-1">Vendors can add products from their dashboard.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      {/* CTA: Become a Vendor */}
      <section className="bg-slate-900 text-white py-16 px-4">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <Store className="w-4 h-4" /> For Sellers & Brands
            </div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">Start selling on MarketHub</h2>
            <p className="text-slate-400 max-w-xl">
              Launch your storefront, manage inventory, track orders, and receive guaranteed payouts after delivery confirmation.
            </p>
          </div>
          <Link to="/register" className="btn-emerald btn-lg flex-shrink-0">
            Open Your Store <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
