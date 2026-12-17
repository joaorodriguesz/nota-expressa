const pad = (value: number) => String(value).padStart(2, '0');

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "hoje às 14:05", "ontem às 09:10" or "03/12/2026 às 16:40". */
export function formatMoment(iso: string, now: Date = new Date()): string {
  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
  const day = days === 0 ? 'hoje' : days === 1 ? 'ontem' : formatDate(iso);
  return `${day} às ${formatTime(iso)}`;
}
