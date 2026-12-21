/** Số quá chừng này giờ chưa được cập nhật thì báo (đề xuất). Bộ hẹn giờ lấy số mỗi giờ, nên 3 giờ là đã lỡ ít nhất 2 lần. */
export const STALE_AFTER_HOURS = 3;

export type AccountStatus = {
  id: string;
  name: string;
  enabled: number;
  fetchedAt: string | null;
  error: string | null;
  errorAt: string | null;
};

export type Problem = { id: string; name: string; fetchedAt: string | null; error?: string; errorAt?: string | null; hoursAgo: number | null };

export type Freshness = {
  /** Lần lấy thành công cũ nhất trong các tài khoản đang xem: số hiện ra chắc chắn không cũ hơn mốc này. Null nếu chưa có số. */
  fetchedAt: string | null;
  /** Lần lấy gần nhất bị lỗi, nên số đang hiện là số của lần thành công trước đó. */
  failed: Problem[];
  /** Không có lỗi nào được ghi, nhưng lâu rồi không lấy được số (bộ hẹn giờ không chạy, máy tắt) hoặc chưa lấy lần nào. */
  stale: Problem[];
};

const hoursBetween = (from: string, now: Date) => (now.getTime() - new Date(from).getTime()) / 3_600_000;

/** Tình trạng số liệu của các tài khoản đang theo dõi (tài khoản đã ngừng lấy thì bỏ qua). */
export function freshness(accounts: AccountStatus[], now: Date): Freshness {
  const active = accounts.filter((a) => a.enabled);
  const failed: Problem[] = [];
  const stale: Problem[] = [];
  for (const a of active) {
    const hoursAgo = a.fetchedAt ? hoursBetween(a.fetchedAt, now) : null;
    if (a.error) failed.push({ id: a.id, name: a.name, fetchedAt: a.fetchedAt, error: a.error, errorAt: a.errorAt, hoursAgo });
    else if (hoursAgo === null || hoursAgo > STALE_AFTER_HOURS) stale.push({ id: a.id, name: a.name, fetchedAt: a.fetchedAt, hoursAgo });
  }
  const times = active.map((a) => a.fetchedAt).filter((t): t is string => t !== null);
  return { fetchedAt: active.length && times.length === active.length ? times.sort()[0] : null, failed, stale };
}
