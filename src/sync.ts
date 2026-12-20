// Lấy số theo ngày của các tài khoản đã cấu hình.
// Chạy: npm run sync                          (7 ngày gần nhất, tài khoản trong FB_AD_ACCOUNT_IDS)
//       npm run sync -- --days=30 <id> ...    (30 ngày, chỉ các tài khoản nêu ra)
import { pathToFileURL } from 'node:url';
import { loadConfig } from './config.ts';
import { FacebookClient, INSIGHT_FIELDS, toMetrics, type InsightRow } from './connectors/facebook.ts';
import { addDays, today, windows } from './dates.ts';
import { knownAdIds, openDb, saveAccount, type AccountData } from './db.ts';

async function dailyRows(client: FacebookClient, accountId: string, since: string, until: string, adIds?: string[]) {
  const rows: InsightRow[] = [];
  for (const range of windows(since, until)) {
    const params: Record<string, string> = { level: 'ad', fields: INSIGHT_FIELDS, time_range: JSON.stringify(range), time_increment: '1' };
    if (adIds) params.filtering = JSON.stringify([{ field: 'ad.id', operator: 'IN', value: adIds }]);
    rows.push(...(await client.insights(accountId, params)));
  }
  return rows;
}

export async function fetchAccount(client: FacebookClient, accountId: string, known: string[], days: number, now = new Date()) {
  const account = await client.account(accountId);
  const until = today(now, account.timezone_name);
  const since = addDays(until, 1 - days);
  // Lần đầu lấy rộng hơn 30 ngày để có cả quảng cáo vừa tắt.
  const firstTime = known.length === 0;
  const recent = await dailyRows(client, accountId, firstTime ? addDays(until, -29) : since, until);
  const ads = await client.ads([...new Set([...known, ...recent.map((r) => r.ad_id!)])]);

  // Quảng cáo mới thấy: lấy bù từ ngày tạo, để tổng "từ lúc bắt đầu chạy" đúng.
  const fresh = ads.filter((a) => !known.includes(a.id));
  const rows = recent.filter((r) => firstTime || r.date_start! >= since);
  const freshSince = fresh.map((a) => a.created_time.slice(0, 10)).sort()[0];
  const coveredFrom = firstTime ? addDays(until, -29) : since;
  if (freshSince && freshSince < coveredFrom) {
    // Lùi thêm 1 ngày vì múi giờ của ngày tạo có thể khác múi giờ tài khoản.
    rows.push(...(await dailyRows(client, accountId, addDays(freshSince, -1), addDays(coveredFrom, -1), fresh.map((a) => a.id))));
  }
  const data: AccountData = {
    account,
    ads,
    daily: rows.map((r) => ({ adId: r.ad_id!, date: r.date_start!, ...toMetrics(r) })),
    since: coveredFrom,
    until,
  };
  const [total] = await client.insights(accountId, { level: 'account', fields: 'spend', time_range: JSON.stringify({ since: coveredFrom, until }) });
  return { data, accountSpend: Number(total?.spend ?? 0) };
}

async function main() {
  const args = process.argv.slice(2);
  const days = Number(args.find((a) => a.startsWith('--days='))?.slice(7) ?? 7);
  if (!Number.isInteger(days) || days < 1) throw new Error('--days phải là số nguyên dương');
  const config = loadConfig(args.filter((a) => !a.startsWith('--')));
  const client = new FacebookClient(config.token, config.apiVersion);
  const db = openDb(config.dbPath);
  for (const id of config.accountIds) {
    try {
      const { data, accountSpend } = await fetchAccount(client, id, knownAdIds(db, id), days);
      saveAccount(db, data, new Date().toISOString());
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
