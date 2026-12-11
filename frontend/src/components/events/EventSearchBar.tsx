import { RotateCcw, Search } from 'lucide-react';
import { EVENT_CATEGORIES, EventCategory, EventSearchFilters } from '../../types/event.types';

export const EMPTY_EVENT_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

export function hasActiveEventFilters(filters: EventSearchFilters): boolean {
  return Object.values(filters).some((value) => value.trim() !== '');
}

interface EventSearchBarProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onClear: () => void;
}

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25';

/**
 * Glassmorphism search and filter bar for events with accessible controls and Clear reset.
 */
export function EventSearchBar({ filters, onChange, onClear }: EventSearchBarProps) {
  const hasFilters = hasActiveEventFilters(filters);

  function updateField<K extends keyof EventSearchFilters>(
    key: K,
    value: EventSearchFilters[K],
  ) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <section
      aria-label="Search and filter events"
      className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Search className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <span>Search &amp; Filter Events</span>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={!hasFilters}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-name" className="block text-xs font-medium text-slate-300">
            Event name
          </label>
          <input
            id="filter-name"
            type="text"
            value={filters.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="e.g. Synthwave"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-300">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            placeholder="e.g. Skyline"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="block text-xs font-medium text-slate-300">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => updateField('category', e.target.value as EventCategory | '')}
            className={`${INPUT_CLASS} capitalize`}
          >
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category} className="bg-slate-900 capitalize">
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-300">
              Min price ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              step="0.01"
              value={filters.minPrice}
              onChange={(e) => updateField('minPrice', e.target.value)}
              placeholder="0"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-300">
              Max price ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              step="0.01"
              value={filters.maxPrice}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              placeholder="500"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-date-from" className="block text-xs font-medium text-slate-300">
            Date from
          </label>
          <input
            id="filter-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => updateField('dateFrom', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="filter-date-to" className="block text-xs font-medium text-slate-300">
            Date to
          </label>
          <input
            id="filter-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(e) => updateField('dateTo', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>
    </section>
  );
}
