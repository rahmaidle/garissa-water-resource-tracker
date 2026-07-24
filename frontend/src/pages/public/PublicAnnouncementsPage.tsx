import { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import api from '@/lib/api';
import { SkeletonCard } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

interface Announcement {
  announcement_id: string;
  title: string;
  content: string;
  created_at: string;
}

export default function PublicAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/announcements', { params: { limit: 20 } })
      .then((r) => setAnnouncements(r.data.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Announcements</h1>
        <p className="text-sm text-teal-600">Updates from the Garissa Water Resource Tracker team.</p>
      </div>
      <div className="space-y-3">
        {loading && (<><SkeletonCard /><SkeletonCard /></>)}
        {!loading && announcements.map((a) => (
          <div key={a.announcement_id} className="card p-5">
            <h3 className="font-semibold text-ink">{a.title}</h3>
            <p className="text-sm text-teal-700 mt-1">{a.content}</p>
            <p className="text-xs text-teal-400 mt-2">{new Date(a.created_at).toLocaleString()}</p>
          </div>
        ))}
        {!loading && announcements.length === 0 && (
          <div className="card">
            <EmptyState icon={Megaphone} title="No announcements yet" message="Check back later for updates from the GWRT team." />
          </div>
        )}
      </div>
    </div>
  );
}