import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { vendorService } from '../../services';
import toast from 'react-hot-toast';

export default function VendorOnboarding() {
  const [form, setForm] = useState({ businessName: '', taxId: '', bankAccountInfo: '', description: '' });
  const [logoFile, setLogoFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);

  useEffect(() => {
    vendorService.getProfile()
      .then(({ data }) => {
        const v = data.vendor;
        setForm({
          businessName: v.businessName || '',
          taxId: v.taxId || '',
          bankAccountInfo: v.bankAccountInfo || '',
          description: v.description || '',
        });
      })
      .catch(() => {})
      .finally(() => setFetchLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (logoFile) fd.append('logo', logoFile);
      await vendorService.upsertProfile(fd);
      toast.success('Vendor profile saved! Pending admin approval if new.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) return <div className="animate-pulse p-8"><div className="h-8 bg-slate-200 rounded w-1/3" /></div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Store Profile & KYC</h1>
        <p className="text-slate-500 text-sm mt-1">Complete your store details for verification and escrow payouts.</p>
      </div>

      <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 mb-6 text-sm text-primary-900 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold mb-0.5">KYC Verification</p>
          <p className="text-xs text-primary-800">Provide your business details below. An administrator will review and approve your store.</p>
        </div>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">Business / Store Name *</label>
            <input type="text" className="input" required value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })} placeholder="Your Store Name" />
          </div>
          <div>
            <label className="label">Tax ID / Registration Number</label>
            <input type="text" className="input" value={form.taxId}
              onChange={(e) => setForm({ ...form, taxId: e.target.value })} placeholder="e.g., NTN-1234567" />
          </div>
          <div>
            <label className="label">Bank Account / IBAN (for payouts)</label>
            <input type="text" className="input" value={form.bankAccountInfo}
              onChange={(e) => setForm({ ...form, bankAccountInfo: e.target.value })} placeholder="IBAN or account details" />
            <p className="text-xs text-slate-400 mt-1">Used for escrow payout verification.</p>
          </div>
          <div>
            <label className="label">Store Description</label>
            <textarea className="input resize-none" rows={4} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Tell buyers about your store, what you sell, and your policies..." />
          </div>
          <div>
            <label className="label">Store Logo</label>
            <input type="file" className="input py-2" accept="image/*"
              onChange={(e) => setLogoFile(e.target.files[0])} />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full btn-lg">
            {loading ? 'Saving...' : 'Save Store Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
