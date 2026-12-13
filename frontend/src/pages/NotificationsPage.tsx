import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Clock, ArrowRight, CheckCircle2, UserPlus, Info } from 'lucide-react';
import { Notification } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const NotificationsPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadNotifications = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [isAuthenticated]);

  const handleMarkRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      window.dispatchEvent(new Event('hackmate-notifications-updated'));
    } catch (_) {}
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      window.dispatchEvent(new Event('hackmate-notifications-updated'));
    } catch (_) {}
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'join_request_received':
        return <UserPlus className="w-5 h-5 text-brand-600" />;
      case 'join_request_accepted':
        return <CheckCircle2 className="w-5 h-5 text-emerald-600" />;
      case 'join_request_rejected':
        return <Info className="w-5 h-5 text-slate-500" />;
      default:
        return <Bell className="w-5 h-5 text-indigo-600" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold image-background-copy tracking-tight">
              Notifications
            </h1>
            <p className="text-xs image-background-copy mt-1">
              Real-time activity alerts on team applications and leadership decisions.
            </p>
          </div>

          {notifications.some((n) => !n.is_read) && (
            <button
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm"
            >
              <CheckCheck className="w-4 h-4 text-emerald-600" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>

        {/* Notifications List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => !notif.is_read && handleMarkRead(notif.id)}
                className={`p-4 sm:p-5 rounded-2xl border transition-all flex items-start gap-4 ${
                  notif.is_read
                    ? 'bg-slate-900/45 border-white/20 text-white'
                    : 'bg-slate-900/55 border-brand-300/50 shadow-sm text-white cursor-pointer'
                }`}
              >
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 shrink-0 shadow-sm">
                  {getIconForType(notif.type)}
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 image-background-copy">
                    <h3 className="text-sm font-bold">{notif.title}</h3>
                    <span className="text-[10px] flex items-center gap-1 shrink-0 image-background-copy">
                      <Clock className="w-3 h-3" />
                      {new Date(notif.created_at).toLocaleDateString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed image-background-copy">{notif.message}</p>

                  {notif.link && (
                    <div className="pt-1">
                      <Link
                        to={notif.link}
                        className="inline-flex items-center gap-1 text-xs font-bold image-background-copy hover:text-white"
                      >
                        <span>View details</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  )}
                </div>

                {!notif.is_read && (
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-600 shrink-0 mt-2" />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-16 text-center bg-slate-900/45 backdrop-blur-sm rounded-3xl border border-white/20 space-y-2">
            <Bell className="w-12 h-12 text-white/70 mx-auto mb-2" />
            <h3 className="text-sm font-bold image-background-copy">No notifications yet</h3>
            <p className="text-xs image-background-copy">
              When other students interact with your team or reply to join requests, you'll see alerts here.
            </p>
          </div>
        )}

      </div>
    </div>
  );
};
