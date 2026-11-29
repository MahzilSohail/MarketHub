import { useEffect, useState } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService } from '../../services';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0 });

  const fetchUsers = () => {
    setLoading(true);
    adminService.getUsers({ page, limit: 20, ...(search && { search }), ...(role && { role }) })
      .then(({ data }) => { setUsers(data.users || []); setPagination(data.pagination || {}); })
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, [page, role]);

  const roleBadge = { BUYER: 'badge-green', VENDOR: 'badge-blue', ADMIN: 'badge-red' };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Users ({pagination.total})</h1>

      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="text" className="input pl-9" placeholder="Search name or email..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchUsers()} />
        </div>
        <select className="input w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">All Roles</option>
          <option value="BUYER">Buyer</option>
          <option value="VENDOR">Vendor</option>
          <option value="ADMIN">Admin</option>
        </select>
        <button onClick={fetchUsers} className="btn-primary btn-sm">Search</button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>{['Name','Email','Role','Joined','Vendor Status'].map((h)=><th key={h} className="px-4 py-3 text-left text-xs uppercase font-semibold text-slate-500">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              [...Array(5)].map((_, i) => <tr key={i}><td colSpan={5} className="px-4 py-3"><div className="h-4 bg-slate-200 rounded animate-pulse" /></td></tr>)
            ) : users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                <td className="px-4 py-3 text-slate-500">{u.email}</td>
                <td className="px-4 py-3"><span className={roleBadge[u.role] || 'badge-gray'}>{u.role}</span></td>
                <td className="px-4 py-3 text-slate-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-slate-500">{u.vendorProfile?.status || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && users.length === 0 && (
          <div className="text-center py-10 text-slate-400">No users found</div>
        )}
      </div>

      <div className="flex justify-center items-center gap-3 mt-4">
        <button disabled={page<=1} onClick={()=>setPage(page-1)} className="btn-secondary btn-sm"><ChevronLeft className="w-4 h-4" /> Prev</button>
        <span className="text-sm font-medium text-slate-600">Page {page}</span>
        <button disabled={users.length<20} onClick={()=>setPage(page+1)} className="btn-secondary btn-sm">Next <ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
