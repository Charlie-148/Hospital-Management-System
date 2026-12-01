import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useAIChat } from '../../context/AIChatContext';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Calendar,
  Bell,
  CreditCard,
  Sparkles,
  ClipboardList,
  UserCheck,
  CalendarOff,
  X,
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const { openChat } = useAIChat();
  const role = user?.role?.toUpperCase();

  const getDashboardPath = () => {
    switch (role) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'DOCTOR':
        return '/doctor/dashboard';
      case 'PATIENT':
        return '/patient/dashboard';
      case 'RECEPTIONIST':
        return '/receptionist/dashboard';
      case 'NURSE':
      case 'PHARMACIST':
      case 'LAB_TECHNICIAN':
      case 'STAFF':
        return '/staff/dashboard';
      default:
        return '/login';
    }
  };

  const navItems = [
    {
      label: 'Dashboard',
      path: getDashboardPath(),
      icon: LayoutDashboard,
      roles: ['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST', 'NURSE', 'PHARMACIST', 'LAB_TECHNICIAN', 'STAFF'],
    },
    {
      label: 'HR & Approvals',
      path: '/admin/hr',
      icon: UserCheck,
      roles: ['ADMIN'],
    },
    {
      label: 'Leave Portal',
      path: '/staff/leave',
      icon: CalendarOff,
      roles: ['DOCTOR', 'RECEPTIONIST', 'NURSE', 'PHARMACIST', 'LAB_TECHNICIAN', 'STAFF'],
    },
    {
      label: 'Patients',
      path: '/patients',
      icon: Users,
      roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
    },
    {
      label: 'Doctors',
      path: '/doctors',
      icon: Stethoscope,
      roles: ['ADMIN', 'PATIENT', 'RECEPTIONIST'],
    },
    {
      label: 'Appointments',
      path: '/appointments',
      icon: Calendar,
      roles: ['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST'],
    },
    {
      label: 'Medical Records',
      path: '/medical-records',
      icon: ClipboardList,
      roles: ['ADMIN', 'DOCTOR', 'PATIENT'],
    },
    {
      label: 'Billing & Invoices',
      path: '/bills',
      icon: CreditCard,
      roles: ['ADMIN', 'PATIENT', 'RECEPTIONIST'],
    },
    {
      label: 'Notifications',
      path: '/notifications',
      icon: Bell,
      roles: ['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST', 'NURSE', 'PHARMACIST', 'LAB_TECHNICIAN', 'STAFF'],
    },
  ];

  const filteredNavItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(role)
  );

  const handleAiAssistantClick = () => {
    openChat();
    if (window.innerWidth < 1024) onClose();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-slate-900 text-slate-300 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:z-auto flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Mobile Header inside Sidebar */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800 lg:hidden">
          <span className="font-bold text-white text-lg tracking-tight">Navigation</span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Nav Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Menu
          </div>
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={({ isActive }) =>
                  `flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-5 h-5 mr-3 flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {/* Dedicated AI Assistant Button for Patients (Opens Right-Side Assistant) */}
          {role === 'PATIENT' && (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleAiAssistantClick}
                className="w-full flex items-center px-3 py-2.5 rounded-lg text-sm font-semibold text-indigo-200 bg-indigo-900/40 hover:bg-indigo-800/60 hover:text-white transition-colors border border-indigo-700/50 shadow-xs group"
              >
                <Sparkles className="w-5 h-5 mr-3 text-indigo-400 group-hover:text-indigo-200 flex-shrink-0" />
                <span>AI Health Assistant</span>
              </button>
            </div>
          )}
        </nav>

        {/* Bottom Role Info */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-xs text-slate-400">
          <p className="font-medium text-slate-300">Logged in as:</p>
          <p className="truncate font-mono text-[11px] text-sky-400 mt-0.5">{user?.email}</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
