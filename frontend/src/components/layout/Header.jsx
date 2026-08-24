import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { notificationsApi } from '../../api/notifications.api';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { Menu, LogOut, Bell, Activity, User } from 'lucide-react';
import { formatRole } from '../../utils/formatters';

export const Header = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const fetchUnread = async () => {
      try {
        const res = await notificationsApi.getUnreadNotifications();
        const items = res.data || [];
        if (isMounted) {
          setUnreadCount(Array.isArray(items) ? items.length : 0);
        }
      } catch {
        // Ignore notification errors in header
      }
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 h-16 flex items-center justify-between px-4 sm:px-6 shadow-sm">
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden focus:outline-none focus:ring-2 focus:ring-sky-500"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center space-x-2 text-sky-600 font-bold text-lg">
          <div className="w-9 h-9 rounded-lg bg-sky-600 text-white flex items-center justify-center shadow-sm">
            <Activity className="w-5 h-5" />
          </div>
          <span className="hidden sm:inline font-semibold text-slate-800 tracking-tight">
            MediFlow <span className="text-sky-600 text-xs font-semibold uppercase tracking-wider ml-1 px-1.5 py-0.5 bg-sky-50 rounded">HMS</span>
          </span>
        </Link>
      </div>

      <div className="flex items-center space-x-3 sm:space-x-4">
        {/* Notifications Icon */}
        <Link
          to="/notifications"
          className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full focus:outline-none focus:ring-2 focus:ring-sky-500 transition-colors"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <div className="h-6 w-px bg-slate-200" />

        {/* User Info & Role */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden md:block text-left text-xs">
            <div className="font-semibold text-slate-800">
              {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : user?.email || 'User'}
            </div>
            <div className="text-slate-500 flex items-center space-x-1 mt-0.5">
              <Badge status={user?.role} className="text-[10px] py-0 px-1.5 font-semibold">
                {formatRole(user?.role)}
              </Badge>
            </div>
          </div>
        </div>

        {/* Logout button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          icon={LogOut}
          className="text-slate-600 hover:text-rose-600 hover:border-rose-200"
          title="Logout"
        >
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
};

export default Header;
