import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { AppNotification, NotificationType } from '@/types';

const POLL_INTERVAL_MS = 30000;

const TYPE_DOT: Record<NotificationType, string> = {
  info: 'bg-teal-500',
  success: 'bg-teal-600',
  warning: 'bg-clay-500',
  error: 'bg-red-500',
};

// Where to send the user when they click a notification, based on their role
// and what kind of entity the notification is about. There are no per-record
// detail pages yet, so this links to the relevant list view.
function resolveLink(role: string, entityType: string | null): string | null {
  if (!entityType) return null;
  if (entityType === 'complaint') {
    if (role === 'admin') return '/admin/complaints';
    if (role === 'field_officer') return '/officer/complaints';
    return '/portal/reports';
  }
  if (entityType === 'water_point') {
    if (role === 'admin') return '/admin/water-points';
    if (role === 'field_officer') return '/officer';
    return '/portal';
  }
  return null;
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadUnreadCount = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications', { params: { unreadOnly: true, limit: 1 } });
      setUnreadCount(data.meta?.totalItems ?? 0);
    } catch {
      // Silently ignore — the bell just won't update this cycle.
    }
  }, []);

  const loadRecent = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications', { params: { limit: 10 } });
      setNotifications(data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [loadUnreadCount]);

  useEffect(() => {
    if (open) loadRecent();
  }, [open, loadRecent]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleNotificationClick(n: AppNotification) {
    if (!n.is_read) {
      setNotifications((prev) => prev.map((x) => (x.notification_id === n.notification_id ? { ...x, is_read: true } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
      api.patch(`/notifications/${n.notification_id}/read`).catch(() => {});
    }
    const link = user ? resolveLink(user.role, n.related_entity_type) : null;
    if (link) {
      navigate(link);
      setOpen(false);
    }
  }

  async function handleMarkAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    await api.patch('/notifications/read-all').catch(() => {});
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-teal-700 hover:bg-teal-50"
        aria-label="Notifications"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-teal-100 bg-white shadow-lg z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-teal-50">
            <p className="font-semibold text-ink text-sm">Notifications</p>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead} className="flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-800">
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && (
              <div className="flex justify-center py-8 text-teal-400">
                <Loader2 className="animate-spin" size={18} />
              </div>
            )}
            {!loading && notifications.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-teal-500">You're all caught up.</p>
            )}
            {!loading && notifications.map((n) => (
              <button
                key={n.notification_id}
                onClick={() => handleNotificationClick(n)}
                className={`flex w-full items-start gap-3 px-4 py-3 text-left border-b border-teal-50 last:border-0 hover:bg-teal-50/60 ${
                  !n.is_read ? 'bg-teal-50/30' : ''
                }`}
              >
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.is_read ? 'bg-transparent' : TYPE_DOT[n.type]}`} />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-ink">{n.title}</span>
                  <span className="block text-xs text-teal-600 mt-0.5 line-clamp-2">{n.message}</span>
                  <span className="block text-[11px] text-teal-400 mt-1">{timeAgo(n.created_at)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
