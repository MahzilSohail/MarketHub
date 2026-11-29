import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Package, Store, Star, ShieldCheck, ShoppingCart,
  Check, Minus, Plus, Zap
} from 'lucide-react';
import { productService, reviewService } from '../../services';
import { useCartStore, useAuthStore } from '../../context/store';
import { formatPKR } from '../../utils/currency';
import toast from 'react-hot-toast';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCartStore();
  const { isAuthenticated, user } = useAuthStore();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    productService.getOne(id)
      .then(({ data }) => {
        setProduct(data.product);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Product not found');
        navigate('/products');
      });
  }, [id]);

  const handleAddToCart = () => {
    if (product.stock <= 0) return;
    setAddingToCart(true);
    addItem(product, quantity);
    toast.success(`${product.name} added to cart`);
    setTimeout(() => setAddingToCart(false), 600);
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to purchase');
      navigate('/login');
      return;
    }
    addItem(product, quantity);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { toast.error('Please sign in to review'); return; }
    setSubmittingReview(true);
    try {
      await reviewService.add(id, reviewForm);
      toast.success('Review submitted!');
      const { data } = await productService.getOne(id);
      setProduct(data.product);
      setReviewForm({ rating: 5, comment: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="animate-pulse grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="aspect-square bg-slate-200 rounded-xl" />
        <div className="space-y-4">
          <div className="h-8 bg-slate-200 rounded w-3/4" />
          <div className="h-6 bg-slate-200 rounded w-1/4" />
          <div className="h-24 bg-slate-200 rounded" />
        </div>
      </div>
    </div>
  );

  if (!product) return null;

  const price = formatPKR(product.priceInCents);
  const canPurchase = !isAuthenticated || user?.role === 'BUYER';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 mb-6 flex items-center gap-2">
        <Link to="/" className="hover:text-primary-600">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-primary-600">Products</Link>
        <span>/</span>
        <span className="text-slate-900 font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Images */}
        <div>
          <div className="aspect-square rounded-2xl overflow-hidden bg-white border border-slate-200 mb-3">
            {product.images?.[activeImg] ? (
              <img src={product.images[activeImg]} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-300">
                <Package className="w-20 h-20" />
              </div>
            )}
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-2">
              {product.images.map((img, i) => (
                <button key={i} onClick={() => setActiveImg(i)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${i === activeImg ? 'border-primary-600' : 'border-slate-200'}`}>
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <div className="flex items-start justify-between gap-4 mb-2">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">{product.name}</h1>
            {product.category && (
              <span className="badge badge-blue flex-shrink-0">{product.category.name}</span>
            )}
          </div>

          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className={`w-4 h-4 ${n <= Math.round(product.rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
              ))}
            </div>
            <span className="text-sm text-slate-500 font-medium">({product.ratingCount} reviews)</span>
          </div>

          <div className="text-3xl font-extrabold text-slate-900 mb-4">{price}</div>

          <p className="text-slate-600 leading-relaxed mb-6 text-sm md:text-base">{product.description}</p>

          {/* Vendor */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wide font-semibold">Sold by</p>
              <p className="font-semibold text-slate-900">{product.vendor?.businessName}</p>
              {product.vendor?.description && (
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{product.vendor.description}</p>
              )}
            </div>
          </div>

          {/* Stock */}
          <div className="flex items-center gap-2 mb-5">
            <span className={`badge ${product.stock > 0 ? 'badge-green' : 'badge-red'}`}>
              {product.stock > 0 ? `In Stock (${product.stock} available)` : 'Out of Stock'}
            </span>
          </div>

          {/* Quantity */}
          {product.stock > 0 && (
            <div className="flex items-center gap-4 mb-6">
              <span className="text-sm font-semibold text-slate-700">Quantity:</span>
              <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-2 text-slate-600 hover:bg-slate-50"><Minus className="w-4 h-4" /></button>
                <span className="px-4 py-1 font-semibold text-sm min-w-[44px] text-center">{quantity}</span>
                <button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  className="p-2 text-slate-600 hover:bg-slate-50"><Plus className="w-4 h-4" /></button>
              </div>
            </div>
          )}

          {/* Actions */}
          {canPurchase ? (
            <div className="flex gap-3">
              <button
                onClick={handleAddToCart}
                disabled={product.stock <= 0 || addingToCart}
                className="btn-secondary flex-1 btn-lg"
              >
                {addingToCart ? <><Check className="w-4 h-4 text-emerald-600" /> Added</> : <><ShoppingCart className="w-4 h-4" /> Add to Cart</>}
              </button>
              <button
                onClick={handleBuyNow}
                disabled={product.stock <= 0}
                className="btn-primary flex-1 btn-lg"
              >
                <Zap className="w-4 h-4" /> Buy Now
              </button>
            </div>
          ) : (
            <div className="p-3.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-medium text-slate-600">
              Signed in as {user?.role}. Switch to a Buyer account to add items to cart or checkout.
            </div>
          )}

          {/* Escrow notice */}
          <div className="mt-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>Your payment is held securely in escrow and only released to the vendor after you confirm delivery.</span>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <div className="mt-14 pt-10 border-t border-slate-200">
        <h2 className="text-xl font-bold text-slate-900 mb-6">Customer Reviews</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {product.reviews?.length === 0 ? (
              <div className="card p-8 text-center text-slate-400">
                <p>No reviews yet. Purchase and confirm delivery to leave a review.</p>
              </div>
            ) : (
              product.reviews?.map((r) => (
                <div key={r.id} className="card p-5">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary-50 text-primary-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
                      {r.user.name[0]}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-slate-900">{r.user.name}</span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} className={`w-3.5 h-3.5 ${n <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                          ))}
                        </div>
                      </div>
                      {r.comment && <p className="text-sm text-slate-600 mt-1.5">{r.comment}</p>}
                      <p className="text-xs text-slate-400 mt-1.5">{new Date(r.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {user?.role === 'BUYER' && (
            <div className="card p-5 h-fit">
              <h3 className="font-semibold text-slate-900 mb-4">Write a Review</h3>
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div>
                  <label className="label">Rating</label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button"
                        onClick={() => setReviewForm({ ...reviewForm, rating: n })}
                        className="p-1 transition-transform hover:scale-110">
                        <Star className={`w-6 h-6 ${n <= reviewForm.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">Comment (optional)</label>
                  <textarea className="input resize-none" rows={4} placeholder="Share your experience..."
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
                </div>
                <button type="submit" disabled={submittingReview} className="btn-primary w-full">
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
