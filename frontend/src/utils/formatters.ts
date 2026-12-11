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
  concert: 'border-fuchsia-400/35 bg-fuchsia-500/15 text-fuchsia-300',
  conference: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-300',
  sports: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
  theatre: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
};

export function getCategoryBadgeClass(category: EventCategory | string): string {
  return (
    CATEGORY_STYLES[category as EventCategory] ??
    'border-white/15 bg-white/10 text-slate-200'
  );
}
