import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ShoppingBag, Store, ArrowRight } from 'lucide-react';
import { authService } from '../../services';
import { useAuthStore } from '../../context/store';
import toast from 'react-hot-toast';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'BUYER' });
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      const { data } = await authService.register(form);
      setAuth(data.user, data.accessToken, data.refreshToken);
      toast.success(`Welcome, ${data.user.name}!`);
      if (data.user.role === 'VENDOR') navigate('/vendor/onboarding');
      else navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-8 shadow-2xl border-slate-200/60">
      <h2 className="text-2xl font-bold text-slate-900 mb-1">Create account</h2>
      <p className="text-slate-500 text-sm mb-6">Join MarketHub as a buyer or vendor</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Full Name</label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="text" className="input pl-10" placeholder="John Doe" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
        </div>
        <div>
          <label className="label">Email address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="email" className="input pl-10" placeholder="you@example.com" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
        </div>
        <div>
          <label className="label">Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="password" className="input pl-10" placeholder="Min 6 characters" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
          </div>
        </div>
        <div>
          <label className="label">Account Type</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'BUYER', label: 'Buyer', desc: 'Browse & purchase', Icon: ShoppingBag },
              { value: 'VENDOR', label: 'Vendor', desc: 'Open a store', Icon: Store },
            ].map((opt) => {
              const Icon = opt.Icon;
              const selected = form.role === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex flex-col p-3.5 border-2 rounded-xl cursor-pointer transition-all ${
                    selected ? 'border-primary-600 bg-primary-50/70' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input type="radio" name="role" value={opt.value} checked={selected}
                    onChange={(e) => setForm({ ...form, role: e.target.value })} className="sr-only" />
                  <div className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 ${selected ? 'text-primary-600' : 'text-slate-500'}`} />
                    <span className="font-semibold text-sm text-slate-900">{opt.label}</span>
                  </div>
                  <span className="text-xs text-slate-500 mt-1">{opt.desc}</span>
                </label>
              );
            })}
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full btn-lg mt-2">
          {loading ? 'Creating account...' : <>Create Account <ArrowRight className="w-4 h-4" /></>}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500 mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-primary-600 font-semibold hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
