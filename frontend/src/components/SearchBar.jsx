import { Search, X } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'h-8 text-xs pl-8 pr-8',
  md: 'h-9 text-sm pl-9 pr-9',
};

export default function SearchBar({
  value = '',
  onChange,
  placeholder = 'Search...',
  size = 'md',
  shortcut,
  className = '',
  ariaLabel = 'Search',
}) {
  const inputSize = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <div
      className={`relative flex items-center rounded-lg border border-slate-200 bg-white transition-colors focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15 ${className}`}
    >
      <Search
        className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
        aria-hidden="true"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`w-full rounded-lg bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none ${inputSize}`}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange?.('')}
          aria-label="Clear search"
          className="absolute right-2.5 rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : shortcut ? (
        <kbd className="pointer-events-none absolute right-2.5 hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:inline-block">
          {shortcut}
        </kbd>
      ) : null}
    </div>
  );
}
