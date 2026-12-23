import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell, LogOut, Menu, Search, X, ChevronDown,
  LayoutDashboard, ClipboardCheck, Layers, Users, UserCheck, CalendarClock,
  BarChart3, CalendarDays, Settings, UserCircle, AlertTriangle, Sparkles,
  Calendar, FilePlus2, History,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import AnimatedBackground from '../ui/AnimatedBackground';

const NAV_BY_ROLE = {
  ADMIN: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/admin/batches', label: 'Batches', icon: Layers },
    { to: '/admin/learners', label: 'Learners', icon: Users },
    { to: '/admin/trainers', label: 'Trainers', icon: UserCheck },
    { to: '/admin/leaves', label: 'Leave Management', icon: CalendarClock },
    { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell },
    { to: '/admin/holidays', label: 'Holidays', icon: CalendarDays },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
  TRAINER: [
    { to: '/trainer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/trainer/batches', label: 'My Batches', icon: Layers },
    { to: '/trainer/mark-attendance', label: 'Mark Attendance', icon: ClipboardCheck },
    { to: '/trainer/history', label: 'Attendance History', icon: History },
    { to: '/trainer/leaves', label: 'Student Leaves', icon: CalendarClock },
    { to: '/trainer/my-leaves', label: 'My Leave', icon: FilePlus2 },
    { to: '/trainer/at-risk', label: 'At-Risk Learners', icon: AlertTriangle },
    { to: '/trainer/reports', label: 'Reports', icon: BarChart3 },
    { to: '/trainer/notifications', label: 'Notifications', icon: Bell },
    { to: '/profile', label: 'My Profile', icon: UserCircle },
  ],
  LEARNER: [
    { to: '/learner', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { section: 'My Attendance' },
    { to: '/learner/attendance', label: 'My Attendance', icon: ClipboardCheck },
    { to: '/learner/calendar', label: 'Attendance Calendar', icon: Calendar },
    { to: '/learner/insights', label: 'Smart Insights', icon: Sparkles },
    { section: 'My Leave & Notifications' },
    { to: '/learner/apply-leave', label: 'Apply for Leave', icon: FilePlus2 },
    { to: '/learner/leaves', label: 'My Leave Requests', icon: CalendarClock },
    { to: '/learner/notifications', label: 'Notifications', icon: Bell },
    { section: 'Account' },
    { to: '/profile', label: 'My Profile', icon: UserCircle },
  ],
};

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const searchRef = useRef(null);

  const navItems = NAV_BY_ROLE[user?.role] || [];
  const notifRoute = user?.role === 'ADMIN' ? '/admin/notifications'
    : user?.role === 'TRAINER' ? '/trainer/notifications' : '/learner/notifications';

  useEffect(() => {
    const fetchUnread = () => {
      api.get('/notifications/unread-count')
        .then((res) => setUnreadCount(res.data.unreadCount || 0))
        .catch(() => {});
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    window.addEventListener('cp-notifications-updated', fetchUnread);
    return () => {
      clearInterval(timer);
      window.removeEventListener('cp-notifications-updated', fetchUnread);
    };
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length < 2 || user?.role === 'LEARNER') {
      setSearchResults(null);
      return;
    }
    const t = setTimeout(() => {
      api.get('/search', { params: { q: searchQuery.trim() } })
        .then((res) => setSearchResults(res.data))
        .catch(() => setSearchResults(null));
    }, 250);
    return () => clearTimeout(t);
  }, [searchQuery, user?.role]);

  useEffect(() => {
    const onClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchResults(null);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const roleBadgeLabel = user?.role === 'ADMIN' ? 'Administrator'
    : user?.role === 'TRAINER' ? 'Trainer' : 'Learner';

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = () => (
    <div
      className="flex flex-col h-full text-blue-100/85 relative overflow-hidden animate-calibo-mesh"
      style={{
        background: 'linear-gradient(175deg, #00105C 0%, #00188F 45%, #0733B5 78%, #0B5C88 100%)',
      }}
    >
      <AnimatedBackground variant="sidebar" />
      <div className="relative z-10 h-16 px-5 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-full bg-white p-1 flex items-center justify-center shadow-[0_0_16px_rgba(94,234,244,0.35)] transition-transform duration-300 group-hover:scale-105">
            <img src="/calibo-logo.png" alt="Calibo" className="w-full h-full object-contain" />
          </div>
          <div className="leading-none">
            <p className="text-base font-bold text-white tracking-tight">Calibo</p>
            <p className="text-[11px] font-semibold italic text-[#5EEAF4] mt-0.5">AI Academy</p>
          </div>
        </div>
        <button className="lg:hidden text-blue-200 hover:text-white" onClick={() => setSidebarOpen(false)}>
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="relative z-10 flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map((item, idx) => {
          if (item.section) {
            return (
              <p
                key={`sec-${idx}`}
                className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-wider text-blue-200/60"
              >
                {item.section}
              </p>
            );
          }
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-[#00188F] font-semibold shadow-[0_6px_18px_-6px_rgba(94,234,244,0.5)] translate-x-0.5'
                    : 'text-blue-100/85 hover:text-white hover:bg-white/10 hover:translate-x-1'
                }`
              }
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.label === 'Notifications' && unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-[#14B8C4] text-[#00136E]">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="relative z-10 p-3 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="group w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-blue-100/85 hover:text-white hover:bg-white/10 hover:translate-x-1 transition-all duration-200"
        >
          <LogOut className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#DCE7F9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col relative">
        <AnimatedBackground variant="subtle" />
        {/* Top Bar */}
        <header className="h-16 bg-white/85 backdrop-blur-md border-b border-[#C9D8EE]/80 sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4 shadow-[0_1px_8px_-2px_rgba(23,47,135,0.06)]">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            {user?.role !== 'LEARNER' ? (
              <div ref={searchRef} className="relative flex-1 max-w-md hidden sm:block">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search learners or batches..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                {searchResults && (searchResults.learners.length > 0 || searchResults.batches.length > 0) && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg p-2 z-50 max-h-72 overflow-y-auto">
                    {searchResults.batches.length > 0 && (
                      <div className="mb-2">
                        <p className="px-2 py-1 text-[10px] font-semibold uppercase text-slate-400">Batches</p>
                        {searchResults.batches.map((b) => (
                          <button
                            key={b.batchId}
                            onClick={() => {
                              setSearchResults(null);
                              setSearchQuery('');
                              navigate(user.role === 'ADMIN' ? '/admin/batches' : '/trainer/batches');
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-xs flex justify-between"
                          >
                            <span className="font-medium text-slate-800">{b.batchName}</span>
                            <span className="text-slate-500">{b.batchId}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.learners.length > 0 && (
                      <div>
                        <p className="px-2 py-1 text-[10px] font-semibold uppercase text-slate-400">Learners</p>
                        {searchResults.learners.map((l) => (
                          <button
                            key={l.learnerId}
                            onClick={() => {
                              setSearchResults(null);
                              setSearchQuery('');
                              navigate(user.role === 'ADMIN' ? `/admin/learners?search=${l.learnerId}` : `/trainer/history?search=${l.learnerId}`);
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-xs flex justify-between"
                          >
                            <span className="font-medium text-slate-800">{l.fullName}</span>
                            <span className="text-slate-500">{l.learnerId} · {l.batchId}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-700">{user?.learnerId}</span>
                <span>·</span>
                <span>{user?.batchName || 'Unassigned'}</span>
                <span>·</span>
                <span>{user?.courseName}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-[#00188F] mr-1">
              Calibo <span className="italic text-[#0EA5B7]">AI Academy</span>
            </span>
            <button
              onClick={() => navigate(notifRoute)}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-semibold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#172F87] text-white text-xs font-semibold flex items-center justify-center">
                  {initials}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-900">{user?.fullName}</p>
                  <p className="text-[10px] text-slate-500">{roleBadgeLabel}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl border border-slate-200 shadow-lg py-1 z-50"
                  onMouseLeave={() => setProfileOpen(false)}
                >
                  <button
                    onClick={() => { setProfileOpen(false); navigate('/profile'); }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <UserCircle className="w-3.5 h-3.5" />
                    Profile & Password
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="relative z-10 flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
