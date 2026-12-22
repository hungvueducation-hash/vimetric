// Tên cấp, cột và nhãn trên giao diện, gom một chỗ. Hiện dùng tiếng Anh (chuẩn hoá, Hùng chốt 22/12);
// khi dịch sang tiếng Việt chỉ cần thay file này (hoặc làm hai bộ ngôn ngữ), không phải sửa từng màn hình.
export const L = {
  level: { account: 'Ad Account', campaign: 'Campaign', adset: 'Ad Set', ad: 'Ad' },
  /** Tên cấp ở dạng số nhiều, dùng cho nhãn thẻ kiểu "Campaigns for 2 Ad Accounts". */
  levelPlural: { account: 'Ad Accounts', campaign: 'Campaigns', adset: 'Ad Sets', ad: 'Ads' },
  selected: (n: number) => `${n} selected`,
  /** "for 1 Ad Account", "for 2 Ad Accounts". */
  scopeOf: (level: 'account' | 'campaign' | 'adset', n: number) => ` for ${n} ${n === 1 ? L.level[level] : L.levelPlural[level]}`,
  name: 'Name',
  status: 'Status',
  statusOn: 'Active',
  statusOff: 'Off',
  owner: 'Owner',
  unassigned: 'Unassigned',
  currency: 'Currency',
  adCount: 'Ads',
  total: (n: number, currency?: string) => `Total ${n} rows${currency ? ` (${currency})` : ''}`,
  overview: (currency: string) => `Overview (${currency})`,
  estimated: 'Estimated',
  settings: {
    title: 'Settings',
    setting: 'Setting',
    system: 'Default',
    group: 'Group',
    mine: 'Mine',
    inUse: 'In use',
    source: { system: 'Default', group: 'Group', user: 'Mine' },
    notApplied: 'Not applied to reports yet',
    updated: (when: string, by: string | null) => `Set ${when}${by ? ` by ${by}` : ''}`,
    name: (key: string) =>
      key.startsWith('fx.')
        ? `Exchange rate ${key.slice(3)} → VND`
        : ({ 'threshold.cpqcPercent': 'Ad Cost % threshold', 'threshold.minDays': 'Min days before judging', 'threshold.aovMultiple': 'Min spend (× avg order)' } as Record<string, string>)[key] ?? key,
  },
  metric: {
    spend: 'Spend',
    cpqc: 'Ad Cost %',
    revenue: 'Revenue',
    orders: 'Orders',
    close_rate: 'Close %',
    cost_per_order: 'Cost/Order',
    aov: 'AOV',
    mess: 'Messages',
    cost_per_mess: 'Cost/Message',
    mess_tt: 'Engaged Msgs',
    cost_per_mess_tt: 'Cost/Engaged Msg',
    mess_tt_rate: 'Engaged %',
    impressions: 'Impressions',
    clicks: 'Clicks',
    ctr: 'CTR',
    cpm: 'CPM',
    hook_rate: 'Hook Rate',
    hold_rate: 'Hold Rate',
  },
} as const;
