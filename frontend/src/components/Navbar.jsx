import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, ChevronDown, ChevronRight, LogOut, Menu, Settings, User } from 'lucide-react';
import { getRouteMeta } from '../data/navigation.js';
import SearchBar from './SearchBar.jsx';

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Low stock alert: SKU-4092',
    detail: 'Industrial Barcode Scanner fell below reorder point in West Hub.',
    time: '8m ago',
    unread: true,
  },
  {
    id: 'notif-2',
    title: 'PO-2026-114 approved',
    detail: 'Inbound shipment scheduled from Apex Electronics.',
    time: '1h ago',
    unread: true,
  },
  {
    id: 'notif-3',
    title: 'Shipment SHP-8841 delivered',
    detail: 'Received at Central Distribution Center.',
    time: '3h ago',
    unread: false,
  },
];

export default function Navbar({ onOpenMobileMenu, searchValue = '', onSearchChange }) {
  const { pathname } = useLocation();
  const routeMeta = getRouteMeta(pathname);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications.filter((item) => item.unread).length;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="hidden items-center gap-1 text-[11px] font-medium text-slate-400 sm:flex">
            <Link to="/" className="transition-colors hover:text-slate-700">
              StockFlow
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span>{routeMeta.section}</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-600">{routeMeta.label}</span>
          </div>
          <h2 className="truncate text-base font-semibold tracking-tight text-slate-900">
            {routeMeta.label}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <SearchBar
          value={searchValue}
          onChange={onSearchChange}
          placeholder="Search SKUs, orders, suppliers..."
          size="sm"
          shortcut="Ctrl K"
          ariaLabel="Global search"
          className="hidden w-56 md:flex lg:w-72"
        />

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span
                className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-indigo-600 ring-2 ring-white"
                aria-hidden="true"
              />
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="text-xs font-semibold text-slate-900">
                  Notifications ({unreadCount})
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <ul className="divide-y divide-slate-100">
                {notifications.map((item) => (
                  <li
                    key={item.id}
                    className={`px-4 py-3 transition-colors hover:bg-slate-50 ${
                      item.unread ? 'bg-indigo-50/30' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-slate-900">{item.title}</p>
                      <span className="shrink-0 text-[11px] text-slate-400">{item.time}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{item.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotificationsOpen(false);
            }}
            aria-expanded={profileOpen}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white py-1 pr-2.5 pl-1.5 transition-colors hover:bg-slate-50"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-xs font-semibold text-white">
              AK
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-medium leading-tight text-slate-900">Aarav Kapoor</p>
              <p className="text-[11px] leading-tight text-slate-500">Operations Lead</p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <div className="border-b border-slate-100 px-3.5 py-2">
                <p className="text-xs font-semibold text-slate-900">Aarav Kapoor</p>
                <p className="truncate text-[11px] text-slate-500">aarav@stockflow.io</p>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <User className="h-3.5 w-3.5 text-slate-400" />
                Profile &amp; Account
              </button>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                Workspace Settings
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50/70"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
