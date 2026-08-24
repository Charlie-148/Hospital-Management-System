import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { notificationsApi } from '../../api/notifications.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import {
  Bell,
  CheckCheck,
  Trash2,
  Calendar,
  CreditCard,
  FileText,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

export const NotificationsList = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [isReadFilter, setIsReadFilter] = useState('');

  const fetchNotifications = async (currentPage = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: currentPage, limit: 10 };
      if (isReadFilter !== '') params.isRead = isReadFilter === 'true';

      const response = await notificationsApi.getNotifications(params);
      const items = response.data?.notifications || response.notifications || (Array.isArray(response.data) ? response.data : []);
      const pagination = response.data?.pagination || response.pagination || {
        page: currentPage,
        pages: 1,
        total: items.length,
      };

      setNotifications(items);
      setPage(pagination.page || currentPage);
      setTotalPages(pagination.pages || 1);
      setTotalItems(pagination.total || items.length);
    } catch (err) {
      setError(err.userMessage || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications(page);
  }, [page, isReadFilter]);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsApi.markAsRead(id);
      fetchNotifications(page);
    } catch (err) {
      alert(err.userMessage || 'Failed to mark as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      fetchNotifications(page);
    } catch (err) {
      alert(err.userMessage || 'Failed to mark all as read');
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationsApi.deleteNotification(id);
      fetchNotifications(page);
    } catch (err) {
      alert(err.userMessage || 'Failed to delete notification');
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm('Are you sure you want to clear all notifications?')) return;
    try {
      await notificationsApi.deleteAllNotifications();
      fetchNotifications(1);
    } catch (err) {
      alert(err.userMessage || 'Failed to delete all notifications');
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'APPOINTMENT':
        return <Calendar className="w-4 h-4 text-sky-600" />;
      case 'PAYMENT':
        return <CreditCard className="w-4 h-4 text-amber-600" />;
      case 'MEDICAL_RECORD':
      case 'PRESCRIPTION':
        return <FileText className="w-4 h-4 text-emerald-600" />;
      default:
        return <Bell className="w-4 h-4 text-indigo-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Notifications & Alerts</h1>
          <p className="text-sm text-slate-500">System updates, appointments, and billing reminders</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllAsRead}
            icon={CheckCheck}
          >
            Mark All Read
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleDeleteAll}
            icon={Trash2}
          >
            Clear All
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card bodyClassName="p-4">
        <div className="flex items-center space-x-3 text-xs">
          <span className="font-medium text-slate-700">Filter Status:</span>
          <button
            type="button"
            onClick={() => setIsReadFilter('')}
            className={`px-3 py-1 rounded-full font-medium transition-colors ${
              isReadFilter === ''
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setIsReadFilter('false')}
            className={`px-3 py-1 rounded-full font-medium transition-colors ${
              isReadFilter === 'false'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Unread
          </button>
          <button
            type="button"
            onClick={() => setIsReadFilter('true')}
            className={`px-3 py-1 rounded-full font-medium transition-colors ${
              isReadFilter === 'true'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Read
          </button>
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <LoadingSpinner message="Fetching notifications..." size="lg" className="min-h-[300px]" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchNotifications(page)} />
      ) : notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          message="You are all caught up! There are no notifications to display."
          icon={Bell}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-4 rounded-lg border transition-colors flex items-start justify-between gap-4 ${
                !n.isRead
                  ? 'bg-sky-50/40 border-sky-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className="p-2 rounded-lg bg-slate-100 mt-0.5">
                  {getTypeIcon(n.type)}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="text-sm font-semibold text-slate-800">{n.title}</h4>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-sky-600 inline-block" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                  <span className="text-[11px] text-slate-400 block mt-1">
                    {formatDateTime(n.createdAt)}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2 flex-shrink-0">
                {!n.isRead && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMarkAsRead(n._id)}
                    title="Mark as Read"
                  >
                    Read
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(n._id)}
                  icon={Trash2}
                  className="text-slate-400 hover:text-rose-600"
                  title="Delete"
                />
              </div>
            </div>
          ))}

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      )}
    </div>
  );
};

export default NotificationsList;
