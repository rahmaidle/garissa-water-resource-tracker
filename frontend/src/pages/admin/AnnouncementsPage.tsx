import { useEffect, useState } from 'react';
import { Plus, Trash2, Megaphone } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import { SkeletonCard } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

interface Announcement {
  announcement_id: string;
  title: string;
  content: string;
  created_by_name: string;
  created_at: string;
}

export default function AnnouncementsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', content: '' });
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/announcements', { params: { limit: 20 } });
      setAnnouncements(data.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/announcements', form);
      toast.success('Announcement published', form.title);
      setForm({ title: '', content: '' });
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error('Failed to publish announcement', err.response?.data?.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function remove(id: string, title: string) {
    const confirmed = await confirm({
      title: 'Delete this announcement?',
      message: `"${title}" will no longer be visible to users.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await api.delete(`/announcements/${id}`);
      toast.success('Announcement deleted');
      load();
    } catch (err: any) {
      toast.error('Failed to delete announcement', err.response?.data?.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Announcements</h1>
          <p className="text-sm text-teal-600">Broadcast updates to all users.</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> New Announcement</button>
      </div>

      <div className="space-y-3">
        {loading && (<><SkeletonCard /><SkeletonCard /></>)}
        {!loading && announcements.map((a) => (
          <div key={a.announcement_id} className="card p-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-ink">{a.title}</h3>
              <p className="text-sm text-teal-700 mt-1">{a.content}</p>
              <p className="text-xs text-teal-400 mt-2">By {a.created_by_name} · {new Date(a.created_at).toLocaleString()}</p>
            </div>
            <button className="text-red-500 hover:text-red-700" onClick={() => remove(a.announcement_id, a.title)}><Trash2 size={16} /></button>
          </div>
        ))}
        {!loading && announcements.length === 0 && (
          <div className="card">
            <EmptyState icon={Megaphone} title="No announcements yet" message="Publish one with the button above to broadcast an update to all users." />
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="card w-full max-w-md p-6">
            <h2 className="font-display text-lg font-semibold text-ink mb-4">New Announcement</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Title</label>
                <input required className="input-field" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Content</label>
                <textarea required rows={4} className="input-field" value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Publishing...' : 'Publish'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}