import { NavLink } from 'react-router-dom';

const tabClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
    isActive ? 'bg-violet-700 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-violet-50'
  }`;

export default function AdminTabs() {
  return (
    <div className="flex gap-2">
      <NavLink to="/admin" end className={tabClass}>
        Manage events
      </NavLink>
      <NavLink to="/admin/bookings" className={tabClass}>
        All bookings
      </NavLink>
    </div>
  );
}