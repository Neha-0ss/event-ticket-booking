import { CATEGORY_CHIPS } from '../utils/format';
import { CategoryIcon } from './icons';

export default function CategoryChips({ value, onChange }) {
  return (
    <div
      role="group"
      aria-label="Filter by category"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0"
    >
      {CATEGORY_CHIPS.map((chip) => {
        const selected = chip.value === value;
        return (
          <button
            key={chip.value || 'all'}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(chip.value)}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              selected
                ? 'bg-violet-700 text-white shadow-sm'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-violet-50 hover:text-violet-800'
            }`}
          >
            {chip.value && <CategoryIcon category={chip.value} className="h-4 w-4" />}
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}