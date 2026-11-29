import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { productService, categoryService } from '../../services';
import toast from 'react-hot-toast';

export default function VendorProductForm() {
  const { id } = useParams(); // present on edit
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', description: '', price: '', categoryId: '', stock: '', tags: '',
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(!!id);

  useEffect(() => {
    categoryService.list().then(({ data }) => setCategories(data.categories || []));
    if (id) {
      productService.getOne(id).then(({ data }) => {
        const p = data.product;
        setForm({
          name: p.name,
          description: p.description,
          price: (p.priceInCents / 100).toFixed(2),
          categoryId: p.categoryId || '',
          stock: String(p.stock),
          tags: p.tags?.join(', ') || '',
        });
        setExistingImages(p.images || []);
        setFetchLoading(false);
      }).catch(() => { toast.error('Product not found'); navigate('/vendor/products'); });
    }
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      imageFiles.forEach((f) => fd.append('images', f));

      if (id) {
        await productService.update(id, fd);
        toast.success('Product updated!');
      } else {
        await productService.create(fd);
        toast.success('Product created!');
      }
      navigate('/vendor/products');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) return <div className="animate-pulse p-8"><div className="h-8 bg-gray-200 rounded w-1/3" /></div>;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{id ? 'Edit Product' : 'Add New Product'}</h1>
      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">Product Name *</label>
            <input type="text" className="input" required value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Wireless Headphones" />
          </div>
          <div>
            <label className="label">Description *</label>
            <textarea className="input resize-none" rows={5} required value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your product in detail..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Price (PKR) *</label>
              <input type="number" className="input" required min="1" step="1" value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="4500" />
            </div>
            <div>
              <label className="label">Stock *</label>
              <input type="number" className="input" required min="0" value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="100" />
            </div>
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              <option value="">No Category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Tags (comma separated)</label>
            <input type="text" className="input" value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="electronics, wireless, audio" />
          </div>
          <div>
            <label className="label">Product Images (up to 5)</label>
            {existingImages.length > 0 && (
              <div className="flex gap-2 mb-2 flex-wrap">
                {existingImages.map((img, i) => (
                  <img key={i} src={img} alt="" className="w-16 h-16 object-cover rounded-lg border border-gray-200" />
                ))}
              </div>
            )}
            <input type="file" className="input py-2" multiple accept="image/*"
              onChange={(e) => setImageFiles(Array.from(e.target.files))} />
            {imageFiles.length > 0 && (
              <p className="text-xs text-gray-500 mt-1">{imageFiles.length} new image(s) selected</p>
            )}
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={loading} className="btn-primary flex-1 btn-lg">
              {loading ? 'Saving...' : id ? 'Update Product' : 'Create Product'}
            </button>
            <button type="button" onClick={() => navigate('/vendor/products')} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
