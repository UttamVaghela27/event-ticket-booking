import { EventCategory } from '../types/event.types';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

export function formatEventDateTime(isoDateTime: string): string {
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) {
    return isoDateTime;
  }
  return dateTimeFormatter.format(parsed);
}

const CATEGORY_STYLES: Record<EventCategory, string> = {
  concert: 'bg-violet-100 text-violet-800 border-violet-200',
  conference: 'bg-sky-100 text-sky-800 border-sky-200',
  sports: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  theatre: 'bg-amber-100 text-amber-800 border-amber-200',
};

export function getCategoryBadgeClass(category: EventCategory): string {
  return CATEGORY_STYLES[category] ?? 'bg-slate-100 text-slate-800 border-slate-200';
}
