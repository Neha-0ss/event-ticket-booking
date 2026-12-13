import { CheckIcon } from './icons';

const STATUS = {
  confirmed: { label: 'Confirmed', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  cancelled: { label: 'Cancelled', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

export default function StatusBadge({ status }) {
  const { label, className } = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${className}`}>
      {status === 'confirmed' && <CheckIcon className="h-3.5 w-3.5" />}
      {label}
    </span>
  );
}