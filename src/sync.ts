// Lấy số theo ngày của các tài khoản đang theo dõi (bảng tracked_accounts).
// Chạy: npm run sync                          (mọi tài khoản đang bật)
//       npm run sync -- <id> ...              (thêm vào danh sách theo dõi và chỉ lấy các tài khoản này)
//       npm run sync -- --disable=<id>        (ngừng lấy một tài khoản)
//       npm run sync -- --days=30             (lấy lại 30 ngày thay vì 7)
import { pathToFileURL } from 'node:url';
import { loadConfig } from './config.ts';
import { FacebookClient, INSIGHT_FIELDS, toExtra, toMetrics, type InsightRow } from './connectors/facebook.ts';
import { addDays, today, windows } from './dates.ts';
import {
  disableAccount, enabledAccounts, knownAdIds, lastSuccessDate, markError, markSuccess, openDb, saveAccount, trackAccounts,
  type AccountData,
} from './db.ts';

async function dailyRows(client: FacebookClient, accountId: string, since: string, until: string, adIds?: string[]) {
  const rows: InsightRow[] = [];
  for (const range of windows(since, until)) {
    const params: Record<string, string> = { level: 'ad', fields: INSIGHT_FIELDS, time_range: JSON.stringify(range), time_increment: '1' };
    if (adIds) params.filtering = JSON.stringify([{ field: 'ad.id', operator: 'IN', value: adIds }]);
    rows.push(...(await client.insights(accountId, params)));
  }
  return rows;
}

/**
 * Ngày bắt đầu cần lấy. Tính lùi từ lần THÀNH CÔNG gần nhất, để máy tắt hay lấy lỗi nhiều ngày không để lại lỗ hổng.
 * Chưa từng thành công thì lấy ít nhất 30 ngày, để có cả quảng cáo vừa tắt.
 */
export function startDate(until: string, days: number, lastSuccess?: string | null): string {
  if (!lastSuccess) return addDays(until, 1 - Math.max(days, 30));
  return addDays(lastSuccess < until ? lastSuccess : until, 1 - days);
}

export async function fetchAccount(client: FacebookClient, accountId: string, known: string[], days: number, lastSuccess?: string | null, now = new Date()) {
  const account = await client.account(accountId);
  const until = today(now, account.timezone_name);
  const since = startDate(until, days, lastSuccess);
  const recent = await dailyRows(client, accountId, since, until);
  const ads = await client.ads([...new Set([...known, ...recent.map((r) => r.ad_id!)])]);

  // Quảng cáo mới thấy: lấy bù từ ngày tạo, để tổng "từ lúc bắt đầu chạy" đúng.
  const fresh = ads.filter((a) => !known.includes(a.id));
  const rows = [...recent];
  const freshSince = fresh.map((a) => a.created_time.slice(0, 10)).sort()[0];
  if (freshSince && freshSince < since) {
    // Lùi thêm 1 ngày vì múi giờ của ngày tạo có thể khác múi giờ tài khoản.
    rows.push(...(await dailyRows(client, accountId, addDays(freshSince, -1), addDays(since, -1), fresh.map((a) => a.id))));
  }
  const data: AccountData = {
    account,
    ads,
    daily: rows.map((r) => ({ adId: r.ad_id!, date: r.date_start!, ...toMetrics(r), extra: toExtra(r) })),
    since,
    until,
  };
  const [total] = await client.insights(accountId, { level: 'account', fields: 'spend', time_range: JSON.stringify({ since, until }) });
  return { data, accountSpend: Number(total?.spend ?? 0) };
}

/** Lấy và lưu một tài khoản, ghi lại thành công hay lỗi. Lỗi của tài khoản này không chặn tài khoản khác. */
export async function syncAccount(db: ReturnType<typeof openDb>, client: FacebookClient, id: string, days: number, now = new Date()) {
  try {
    const { data, accountSpend } = await fetchAccount(client, id, knownAdIds(db, id), days, lastSuccessDate(db, id), now);
    db.transaction(() => {
      saveAccount(db, data, now.toISOString());
      markSuccess(db, id, data.until, now.toISOString());
    })();
    return { data, accountSpend };
  } catch (error) {
    markError(db, id, (error as Error).message, now.toISOString());
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const unknown = args.find((a) => a.startsWith('--') && !/^--(days|disable)=/.test(a));
  if (unknown) throw new Error(`Tuỳ chọn không hợp lệ: ${unknown}`);
  const days = Number(option('days') ?? 7);
  if (!Number.isInteger(days) || days < 1) throw new Error('--days phải là số nguyên dương');
  const config = loadConfig(args.filter((a) => !a.startsWith('--')));
  if (config.accountIds.some((id) => !/^\d+$/.test(id))) throw new Error('ID tài khoản chỉ gồm chữ số');
  const db = openDb(config.dbPath);

  const disable = option('disable');
  if (disable) {
    console.log(disableAccount(db, disable.replace(/^act_/, '')) ? `Đã ngừng lấy ${disable}` : `Không theo dõi ${disable}`);
    db.close();
    return;
  }
  trackAccounts(db, config.accountIds.length ? config.accountIds : enabledAccounts(db).length ? [] : config.seedIds);
  const ids = config.accountIds.length ? config.accountIds : enabledAccounts(db);
  if (!ids.length) console.log('Chưa theo dõi tài khoản nào. Chạy: npm run sync -- <id>');

  console.log(`--- ${new Date().toLocaleString('vi-VN')}`);
  const client = new FacebookClient(config.token, config.apiVersion);
  for (const id of ids) {
    try {
      const { data, accountSpend } = await syncAccount(db, client, id, days);
      const adSpend = data.daily.filter((d) => d.date >= data.since).reduce((sum, d) => sum + d.spend, 0);
      console.log(`${data.account.name} (${data.account.currency}, ${data.account.timezone_name})`);
      console.log(`  ${data.ads.length} quảng cáo, ${data.daily.length} dòng theo ngày, đối chiếu ${data.since} → ${data.until}`);
      console.log(`  Chi tiêu: cộng quảng cáo ${adSpend.toFixed(2)} | tổng tài khoản ${accountSpend.toFixed(2)} | lệch ${(adSpend - accountSpend).toFixed(2)}`);
    } catch (error) {
      console.error(`Tài khoản ${id}: ${(error as Error).message}`);
      process.exitCode = 1;
    }
  }
  console.log(`Đã gọi Facebook ${client.calls} lượt, hạn ngạch cao nhất ${client.peakUsage}%`);
  db.close();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
