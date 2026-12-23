import React, { useState, useEffect, useCallback } from 'react';
import { Bell, CheckCheck, Check, AlertTriangle, CalendarClock, Clock } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Card, Button, Badge, PageHeader, LoadingState, ErrorState, EmptyState } from '../../components/ui';

export default function NotificationsPage() {
  const toast = useToast();
  const [data, setData] = useState({ unreadCount: 0, items: [] });
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications');
      setData(res.data);
      window.dispatchEvent(new Event('cp-notifications-updated'));
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      load();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      toast.success('All notifications marked as read.');
      load();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const iconFor = (type = '') => {
    const t = type.toLowerCase();
    if (t.includes('leave')) return <CalendarClock className="w-4 h-4 text-blue-600" />;
    if (t.includes('risk') || t.includes('low') || t.includes('critical')) return <AlertTriangle className="w-4 h-4 text-rose-600" />;
    if (t.includes('reminder')) return <Clock className="w-4 h-4 text-amber-600" />;
    return <Bell className="w-4 h-4 text-teal-600" />;
  };

  const visible = data.items.filter((n) => {
    if (filter === 'UNREAD') return !n.read;
    if (filter === 'READ') return n.read;
    return true;
  });

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={`${data.unreadCount} unread`}
        actions={
          <Button variant="secondary" size="sm" onClick={markAllRead} disabled={data.unreadCount === 0}>
            <CheckCheck className="w-4 h-4" /> Mark all read
          </Button>
        }
      />

      <div className="flex gap-2 mb-4">
        {['ALL', 'UNREAD', 'READ'].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              filter === tab
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab === 'ALL' ? `All (${data.items.length})` : tab === 'UNREAD' ? `Unread (${data.unreadCount})` : 'Read'}
          </button>
        ))}
      </div>

      <Card>
        {visible.length === 0 ? (
          <EmptyState title="No notifications here" description="Attendance reminders, leave updates, and risk alerts will appear here." />
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((n) => (
              <div
                key={n.notificationId}
                className={`p-4 flex items-start justify-between gap-4 transition-colors ${n.read ? 'bg-white' : 'bg-blue-50/35'}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                    {iconFor(n.notificationType)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{n.notificationType}</span>
                      {!n.read && <Badge tone="blue">Unread</Badge>}
                      {n.relatedLeaveApplicationId && <Badge tone="slate">{n.relatedLeaveApplicationId}</Badge>}
                    </div>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {n.createdAt ? n.createdAt.replace('T', ' ').slice(0, 16) : ''}
                    </p>
                  </div>
                </div>
                {!n.read && (
                  <Button variant="ghost" size="sm" onClick={() => markRead(n.notificationId)} className="shrink-0">
                    <Check className="w-3.5 h-3.5" /> Read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
