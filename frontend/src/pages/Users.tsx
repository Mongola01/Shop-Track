import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Users2, Search } from 'lucide-react';
import { usersApi } from '../lib/api/users';
import { type User } from '../types';
import { extractItems } from '../lib/utils';
import { config } from '../lib/config';
import { useToast } from '../context/ToastContext';
import AppLayout from '../components/layout/AppLayout';
import TopBar from '../components/layout/TopBar';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';

function UserForm({ initial, onSave, onClose, loading }: {
  initial?: Partial<User>; onSave: (d: any) => void; onClose: () => void; loading: boolean;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    username: initial?.username ?? '',
    email: initial?.email ?? '',
    password: '',
    role: initial?.role ?? config.defaultRole,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Full name is required';
    if (!form.username.trim()) next.username = 'Username is required';
    else if (form.username.length < config.minUsernameLength) next.username = `Username must be at least ${config.minUsernameLength} characters`;
    if (!form.email.trim()) next.email = 'Email is required';
    if (!initial?.id && !form.password) next.password = 'Password is required';
    else if (!initial?.id && form.password.length < config.minPasswordLength) next.password = `Password must be at least ${config.minPasswordLength} characters`;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSave(form);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <Input label="Full Name" id="user-name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} required />
      <Input label="Username" id="user-username" value={form.username} onChange={(e) => set('username', e.target.value)} error={errors.username} required minLength={config.minUsernameLength} />
      <Input label="Email" id="user-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} required />
      {!initial?.id && (
        <Input label="Password" id="user-password" type="password" value={form.password}
          onChange={(e) => set('password', e.target.value)} error={errors.password} required minLength={config.minPasswordLength} />
      )}
      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] font-mono font-semibold text-muted uppercase tracking-widest">Role</label>
        <select
          value={form.role}
          onChange={(e) => set('role', e.target.value)}
          className="w-full bg-[var(--bg-surface)] border border-[var(--border-app)] rounded-md px-3.5 py-2 text-sm text-heading min-h-[40px] focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
        >
          <option value="Cashier">Cashier</option>
          <option value="Manager">Manager</option>
          <option value="Auditor">Auditor</option>
          <option value="Owner">Owner</option>
        </select>
      </div>
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" fullWidth onClick={onClose}>Cancel</Button>
        <Button type="submit" fullWidth loading={loading}>{initial?.id ? 'Update' : 'Create'} User</Button>
      </div>
    </form>
  );
}

export default function Users() {
  const toast = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);

  // Confirm delete modal state
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(() => {
    setLoading(true);
    usersApi.getAll({ search: search || undefined })
      .then((res) => setUsers(extractItems<User>(res)))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleSave = async (data: any) => {
    setSaving(true);
    try {
      if (editing) { await usersApi.update(editing.id, data); toast.success('User updated'); }
      else { await usersApi.create(data); toast.success('User created'); }
      setModalOpen(false); fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Operation failed');
    } finally { setSaving(false); }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await usersApi.delete(deleteTarget.id);
      toast.success(`Staff member "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      fetchUsers();
    } catch {
      toast.error('Could not delete staff member');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout>
      <TopBar
        title="Staff"
        subtitle="Manage team members, roles, and access permissions."
        rightElement={
          <Button size="sm" onClick={() => { setEditing(null); setModalOpen(true); }}>
            <Plus size={14} /> Add Staff
          </Button>
        }
      />

      <div className="px-4 py-4 flex flex-col gap-4">
        <Input
          id="user-search"
          placeholder="Search by name, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search size={15} />}
        />

        {loading ? (
          <div className="flex justify-center py-12"><Spinner size={28} className="text-blue-600 dark:text-blue-400" /></div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={<Users2 size={28} />}
            title="No staff members found"
            description={search ? 'Try a different search term.' : 'Add your first team member to start managing access and roles.'}
            action={
              !search ? (
                <Button size="sm" onClick={() => { setEditing(null); setModalOpen(true); }}>
                  <Plus size={14} /> Add Staff
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {users.map((u) => (
              <div
                key={u.id}
                className="card-panel-hover p-4 flex items-center gap-3.5"
              >
                <div className="w-10 h-10 rounded-md shrink-0 flex items-center justify-center font-bold text-sm font-mono bg-black/5 dark:bg-white/5 border border-[var(--border-app)] text-heading">
                  {u.name[0]?.toUpperCase() ?? 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-xs text-heading truncate">{u.name}</p>
                  <p className="text-[11px] font-mono text-muted truncate">{u.email}</p>
                </div>
                <Badge variant={u.role === 'Owner' ? 'info' : 'default'}>{u.role}</Badge>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => { setEditing(u); setModalOpen(true); }}
                    title="Edit Staff"
                    className="p-1.5 rounded-md border border-[var(--border-app)] hover:bg-black/5 dark:hover:bg-white/5 text-muted hover:text-heading transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(u)}
                    title="Delete Staff"
                    className="p-1.5 rounded-md border border-[var(--border-app)] hover:bg-red-500/10 text-muted hover:text-red-600 dark:hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Staff Member' : 'New Staff Member'}>
        <UserForm initial={editing ?? undefined} onSave={handleSave} onClose={() => setModalOpen(false)} loading={saving} />
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Staff Member"
        confirmText="Delete Staff"
        loading={deleting}
        description={
          <>
            Are you sure you want to delete staff member <span className="font-bold text-heading font-mono">"{deleteTarget?.name}"</span>?
          </>
        }
      />
    </AppLayout>
  );
}
