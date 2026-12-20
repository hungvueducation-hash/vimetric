export function today(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Múi giờ lệch bao nhiêu giờ so với UTC tại thời điểm `now`. */
function utcOffset(timeZone: string, now: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const wall = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return Math.round((wall - now.getTime()) / 900_000) / 4;
}

/** Câu giải thích "một ngày" của tài khoản ứng với giờ Việt Nam; rỗng nếu trùng giờ Việt Nam. */
export function vietnamDayNote(timeZone: string, now = new Date()): string {
  const behind = utcOffset('Asia/Ho_Chi_Minh', now) - utcOffset(timeZone, now);
  if (!behind) return '';
  const hour = `${String((behind + 24) % 24).padStart(2, '0')}:00`;
  const window = behind > 0 ? `${hour} ngày đó đến ${hour} ngày hôm sau` : `${hour} ngày hôm trước đến ${hour} ngày đó`;
  return `${timeZone}: một ngày tính từ ${window}, theo giờ Việt Nam`;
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
