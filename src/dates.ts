export function today(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Chia khoảng dài thành các đoạn tối đa 30 ngày để mỗi lần hỏi Facebook không quá nặng. */
export function windows(since: string, until: string, size = 30): { since: string; until: string }[] {
  const out = [];
  for (let start = since; start <= until; start = addDays(start, size)) {
    const end = addDays(start, size - 1);
    out.push({ since: start, until: end < until ? end : until });
  }
  return out;
}
