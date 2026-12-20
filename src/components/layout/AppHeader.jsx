import { NavLink } from 'react-router-dom';
import { LayoutDashboard, BookOpen } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/learn', label: 'Learn the Basics', icon: BookOpen },
];

export default function AppHeader({ children }) {
  return (
    <header
      className="sticky top-0 z-50 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3"
      style={{ background: '#0a0e1a', borderBottom: '1px solid #1f2937' }}
    >
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl" style={{ background: '#6366f122', border: '1px solid #6366f144' }}>
          <LayoutDashboard size={20} style={{ color: '#818cf8' }} />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white leading-tight">DCA Tracker</h1>
          <p className="text-xs text-gray-500 leading-tight">Dollar Cost Averaging Dashboard</p>
        </div>
      </div>

      <nav aria-label="Main" className="flex items-center gap-1 order-last w-full sm:order-none sm:w-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'text-white' : 'text-gray-400 hover:text-white'
              }`
            }
            style={({ isActive }) =>
              isActive
                ? { background: '#6366f122', border: '1px solid #6366f144' }
                : { border: '1px solid transparent' }
            }
          >
            <Icon size={14} />
            {label}
          </NavLink>
        ))}
      </nav>

      {children && <div className="flex items-center gap-3">{children}</div>}
    </header>
  );
}
