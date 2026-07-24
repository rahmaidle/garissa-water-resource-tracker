import { NavLink, Outlet } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard, Droplets, MessageSquareWarning, Wrench, Users, Bell,
  Megaphone, BarChart3, Map, LogOut, Menu, X, Waves,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import type { Role } from '@/types';
import NotificationBell from './NotificationBell';

interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, roles: ['admin'] },
  { label: 'Water Points', to: '/admin/water-points', icon: Droplets, roles: ['admin'] },
  { label: 'Complaints', to: '/admin/complaints', icon: MessageSquareWarning, roles: ['admin'] },
  { label: 'Maintenance', to: '/admin/maintenance', icon: Wrench, roles: ['admin'] },
  { label: 'Users', to: '/admin/users', icon: Users, roles: ['admin'] },
  { label: 'Announcements', to: '/admin/announcements', icon: Megaphone, roles: ['admin'] },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3, roles: ['admin'] },
  { label: 'Map', to: '/admin/map', icon: Map, roles: ['admin'] },

  { label: 'My Water Points', to: '/officer', icon: Droplets, roles: ['field_officer'] },
  { label: 'Complaints', to: '/officer/complaints', icon: MessageSquareWarning, roles: ['field_officer'] },
  { label: 'Maintenance', to: '/officer/maintenance', icon: Wrench, roles: ['field_officer'] },

  { label: 'Find Water', to: '/portal', icon: Droplets, roles: ['public_user'] },
  { label: 'Map', to: '/portal/map', icon: Map, roles: ['public_user'] },
  { label: 'My Reports', to: '/portal/reports', icon: MessageSquareWarning, roles: ['public_user'] },
  { label: 'Announcements', to: '/portal/announcements', icon: Megaphone, roles: ['public_user'] },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = NAV_ITEMS.filter((i) => user && i.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-sand">
      {/* Sidebar - desktop */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-teal-100 bg-white">
        <SidebarContent items={items} onLogout={logout} userName={user?.fullName} />
      </aside>

      {/* Sidebar - mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="w-64 bg-white flex flex-col">
            <SidebarContent items={items} onLogout={logout} userName={user?.fullName} onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="flex-1 bg-black/30" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-teal-100 bg-white/90 backdrop-blur px-4 py-3 lg:px-8">
          <button className="lg:hidden text-ink" onClick={() => setMobileOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2 lg:hidden">
            <Waves className="text-teal-600" size={20} />
            <span className="font-display font-semibold text-teal-900">GWRT</span>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <span className="hidden sm:block text-sm text-teal-700 badge-green">{user?.role.replace('_', ' ')}</span>
          </div>
        </header>
        <main className="p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  items, onLogout, userName, onNavigate,
}: {
  items: NavItem[];
  onLogout: () => void;
  userName?: string;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between px-5 py-5 border-b border-teal-50">
        <div className="flex items-center gap-2">
          <Waves className="text-teal-600" size={22} />
          <div>
            <p className="font-display font-semibold text-teal-900 leading-tight">GWRT</p>
            <p className="text-[11px] text-teal-500">Garissa Water Tracker</p>
          </div>
        </div>
        {onNavigate && (
          <button onClick={onNavigate} className="lg:hidden text-teal-600"><X size={20} /></button>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to.endsWith('admin') || item.to.endsWith('officer') || item.to.endsWith('portal')}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-teal-600 text-white' : 'text-teal-800 hover:bg-teal-50'
              }`
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-teal-50 p-3">
        <p className="px-2 text-xs text-teal-500 truncate mb-2">{userName}</p>
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </>
  );
}
