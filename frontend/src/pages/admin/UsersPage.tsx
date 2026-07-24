import { useEffect, useState } from 'react';
import { Search, CheckCircle, XCircle, Ban, Trash2, ShieldCheck } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import { SkeletonTableRows } from '@/components/ui/Skeleton';

interface AdminUser {
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role_name: string;
  is_active: boolean;
  is_approved: boolean;
  is_email_verified: boolean;
  created_at: string;
  last_login_at: string | null;
}

export default function UsersPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [roleEditId, setRoleEditId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/users', {
        params: { search: search || undefined, role: role || undefined, status: status || undefined, page, limit: 10 },
      });
      setUsers(data.data);
      setTotalPages(data.meta.totalPages);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [page, role, status]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  async function approve(id: string, name: string) {
    try {
      await api.patch(`/users/${id}/approve`);
      toast.success('User approved', `${name} can now sign in.`);
      load();
    } catch (err: any) {
      toast.error('Failed to approve user', err.response?.data?.message);
    }
  }
  async function reject(id: string, name: string) {
    const confirmed = await confirm({
      title: 'Reject this registration?',
      message: `${name} will be denied access. They will be notified but their record is kept (use Delete to remove it entirely).`,
      confirmLabel: 'Reject',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await api.patch(`/users/${id}/reject`);
      toast.success('User rejected', `${name} has been denied access.`);
      load();
    } catch (err: any) {
      toast.error('Failed to reject user', err.response?.data?.message);
    }
  }
  async function changeRole(id: string, newRole: string, name: string) {
    const confirmed = await confirm({
      title: 'Change this user\'s role?',
      message: `${name} will immediately gain or lose access based on the new role: ${newRole.replace('_', ' ')}.`,
      confirmLabel: 'Change role',
      danger: true,
    });
    if (!confirmed) { setRoleEditId(null); return; }

    try {
      await api.put(`/users/${id}/role`, { role: newRole });
      toast.success('Role updated', `${name} is now ${newRole.replace('_', ' ')}.`);
      setRoleEditId(null);
      load();
    } catch (err: any) {
      toast.error('Failed to update role', err.response?.data?.message);
    }
  }

  async function toggleActive(id: string, isActive: boolean, name: string) {
    try {
      await api.patch(`/users/${id}/status`, { isActive: !isActive });
      toast.success(isActive ? 'User deactivated' : 'User activated', name);
      load();
    } catch (err: any) {
      toast.error('Failed to update user status', err.response?.data?.message);
    }
  }
  async function remove(id: string, name: string) {
    const confirmed = await confirm({
      title: 'Delete this user permanently?',
      message: `${name}'s account and all associated data will be permanently removed. This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await api.delete(`/users/${id}`);
      toast.success('User deleted', `${name}'s account has been removed.`);
      load();
    } catch (err: any) {
      toast.error('Failed to delete user', err.response?.data?.message);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Users</h1>
        <p className="text-sm text-teal-600">Approve, manage, and deactivate system users.</p>
      </div>

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3 text-teal-400" />
          <input className="input-field pl-9" placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input-field sm:w-48" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          <option value="admin">Administrator</option>
          <option value="field_officer">Field Officer</option>
          <option value="public_user">Public User</option>
        </select>
        <select className="input-field sm:w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="pending">Pending approval</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-teal-100 text-left text-teal-600">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <SkeletonTableRows rows={5} columns={6} />}
            {!loading && users.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-teal-500">No users found.</td></tr>}
            {users.map((u) => (
              <tr key={u.user_id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 font-medium text-ink">{u.full_name}</td>
                <td className="px-4 py-3 text-teal-700">{u.email}</td>
                <td className="px-4 py-3 text-teal-700 capitalize">
                  {roleEditId === u.user_id ? (
                    <select
                      autoFocus
                      className="input-field py-1 text-sm"
                      defaultValue={u.role_name}
                      onBlur={() => setRoleEditId(null)}
                      onChange={(e) => changeRole(u.user_id, e.target.value, u.full_name)}
                    >
                      <option value="admin">Administrator</option>
                      <option value="field_officer">Field Officer</option>
                      <option value="public_user">Public User</option>
                    </select>
                  ) : (
                    u.role_name.replace('_', ' ')
                  )}
                </td>
                <td className="px-4 py-3">
                  {!u.is_approved ? (
                    <span className="badge-amber">Pending approval</span>
                  ) : u.is_active ? (
                    <span className="badge-green">Active</span>
                  ) : (
                    <span className="badge-red">Deactivated</span>
                  )}
                </td>
                <td className="px-4 py-3 text-teal-500">{new Date(u.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    {!u.is_approved && (
                      <>
                        <button title="Approve" className="text-teal-600 hover:text-teal-800" onClick={() => approve(u.user_id, u.full_name)}>
                          <CheckCircle size={16} />
                        </button>
                        <button title="Reject" className="text-red-500 hover:text-red-700" onClick={() => reject(u.user_id, u.full_name)}>
                          <XCircle size={16} />
                        </button>
                      </>
                    )}
                    <button title="Change role" className="text-teal-600 hover:text-teal-800" onClick={() => setRoleEditId(u.user_id)}>
                      <ShieldCheck size={16} />
                    </button>
                    <button title={u.is_active ? 'Deactivate' : 'Activate'} className="text-clay-600 hover:text-clay-800" onClick={() => toggleActive(u.user_id, u.is_active, u.full_name)}>
                      <Ban size={16} />
                    </button>
                    <button title="Delete" className="text-red-500 hover:text-red-700" onClick={() => remove(u.user_id, u.full_name)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button key={p} onClick={() => setPage(p)} className={`h-8 w-8 rounded-md text-sm ${p === page ? 'bg-teal-600 text-white' : 'bg-white border border-teal-100 text-teal-700'}`}>{p}</button>
          ))}
        </div>
      )}
    </div>
  );
}