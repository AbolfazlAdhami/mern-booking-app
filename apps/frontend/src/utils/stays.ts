export const fieldClass = "w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-text-primary";
export const primaryClass = "inline-flex justify-center rounded-lg bg-primary px-4 py-2 font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60";
export const secondaryClass = "inline-flex justify-center rounded-lg border border-border-strong px-4 py-2 font-semibold hover:bg-surface-secondary disabled:opacity-60";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });

export const formatPrice = currency.format;
export const formatStayDate = (date: Date | string) => dateLabel.format(new Date(date));

export function localDate(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function nextNight(day: string) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function stayDates(params: URLSearchParams) {
  const today = new Date().toISOString().slice(0, 10);
  const validDay = (value: string | null): value is string =>
    !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;

  const start = params.get("checkIn");
  const checkIn = validDay(start) && start >= today ? start : today;
  const end = params.get("checkOut");
  return { checkIn, checkOut: validDay(end) && end > checkIn ? end : nextNight(checkIn) };
}

export function guestCount(value: string | null, fallback: number, min: number, max = 20) {
  if (!value) return fallback;
  const count = Number(value);
  return Number.isInteger(count) ? Math.min(max, Math.max(min, count)) : fallback;
}

export function stayQuery(params: URLSearchParams) {
  const stay = new URLSearchParams();
  for (const key of ["checkIn", "checkOut", "adultCount", "childCount", "roomTypeId"]) {
    const value = params.get(key);
    if (value) stay.set(key, value);
  }
  return stay.toString();
}
