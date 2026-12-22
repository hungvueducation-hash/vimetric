// Tên cấp, cột và nhãn trên giao diện, gom một chỗ. Hiện dùng tiếng Anh (chuẩn hoá, Hùng chốt 22/12);
// khi dịch sang tiếng Việt chỉ cần thay file này (hoặc làm hai bộ ngôn ngữ), không phải sửa từng màn hình.
export const L = {
  level: { account: 'Ad Account', campaign: 'Campaign', adset: 'Ad Set', ad: 'Ad' },
  /** Tên cấp ở dạng số nhiều, dùng cho nhãn thẻ kiểu "Campaigns for 2 Ad Accounts". */
  levelPlural: { account: 'Ad Accounts', campaign: 'Campaigns', adset: 'Ad Sets', ad: 'Ads' },
  selected: (n: number) => `${n} selected`,
  /** "for 1 Ad Account", "for 2 Ad Accounts". */
  scopeOf: (level: 'account' | 'campaign' | 'adset', n: number) => ` for ${n} ${n === 1 ? L.level[level] : L.levelPlural[level]}`,
  name: 'name',
  status: 'effective_status',
  statusOn: 'Active',
  statusOff: 'Off',
  owner: 'Owner',
  unassigned: 'Unassigned',
  currency: 'account_currency',
  adCount: 'Ads',
  converted: 'Converted',
  estimated: 'Estimated',
  total: (n: number, currency?: string, converted?: boolean) => `Total ${n} rows${currency ? ` (${currency}${converted ? ', converted' : ''})` : ''}`,
  overview: (currency: string, converted?: boolean) => `Overview (${currency}${converted ? ', converted' : ''})`,
  missingRates: (currencies: string[]) => `No exchange rate for ${currencies.join(', ')}, so amounts are not converted to VND and each currency is totaled separately. A manager can add the rate in Settings.`,
  overviewNeedsRates: (currencies: string[]) => `Overview needs an exchange rate for ${currencies.join(', ')} to show one total in VND. A manager can add it in Settings.`,
  ratesNote: 'Converted to VND day by day, using the exchange rate in effect on each day (see Settings → Exchange rates).',
  flag: 'Verdict',
  flagHint: 'Judged on all numbers since the ad started, not only the dates shown. Hover a label for the reason. Thresholds are in Settings.',
  flags: { 'Cần tắt': 'Turn off', 'Đang test': 'Testing', 'Thiếu dữ liệu': 'Missing data', 'Đạt': 'OK', 'Nên bật lại': 'Turn back on' } as Record<string, string>,
  settings: {
    title: 'Settings',
    setting: 'Setting',
    system: 'Default',
    group: 'Group',
    mine: 'Personal',
    inUse: 'In use',
    source: { system: 'Default', group: 'Group', user: 'Personal' },
    notApplied: 'Not applied to reports yet',
    help: {
      system: 'Built-in value, used when nobody has set anything',
      group: 'Set by a manager for everyone',
      mine: 'Set by you, only for you. Overrides the group value',
      inUse: 'The value actually applied to you now',
    },
    fx: {
      title: 'Exchange rates (to VND)',
      note: 'Each day is converted with the rate in effect on that day: a rate applies from its date until the next one. Days before the first rate use the first rate. Changing a rate changes the converted numbers of the days it covers, so add a new rate from a new date instead of editing an old one.',
      from: 'Effective from',
      rate: 'Rate',
      setBy: 'Set by',
      add: 'Add',
      none: 'No rate yet',
      managerOnly: 'Only a manager can change exchange rates',
    },
    choice: { 'funnel.cutPoint': { 1: 'First message', 2: 'Second customer reply' } } as Record<string, Record<number, string>>,
    updated: (when: string, by: string | null) => `Set ${when}${by ? ` by ${by}` : ''}`,
    name: (key: string) =>
      key.startsWith('fx.')
        ? `Exchange rate ${key.slice(3)} → VND`
        : ({ 'threshold.cpqcPercent': 'Ad Cost % threshold', 'threshold.minDays': 'Min days before judging', 'threshold.minSpend': 'Spend to finish testing', 'funnel.cutPoint': 'Marketing / sales cut point' } as Record<string, string>)[key] ?? key,
  },
  // Tên cột theo đúng trường của Facebook Marketing API (Hùng yêu cầu 22/12, để đối chiếu và gỡ lỗi): trường gốc giữ nguyên tên
  // (`actions.<action_type>` là phần tử có action_type đó trong `actions`); cột tự tính ghi công thức bằng các trường đó.
  // Trong công thức bỏ tiền tố `onsite_conversion.` cho gọn. Cột chỉ có ở Vimetric (Verdict, Owner, Ads) giữ tên riêng.
  metric: {
    spend: 'spend',
    cpqc: 'spend / action_values.omni_purchase',
    revenue: 'action_values.omni_purchase',
    orders: 'actions.omni_purchase',
    close_rate: 'actions.omni_purchase / actions.total_messaging_connection',
    cost_per_order: 'cost_per_action_type.omni_purchase',
    aov: 'action_values.omni_purchase / actions.omni_purchase',
    mess: 'actions.onsite_conversion.total_messaging_connection',
    cost_per_mess: 'cost_per_action_type.onsite_conversion.total_messaging_connection',
    mess_tt: 'actions.onsite_conversion.messaging_user_depth_2_message_send',
    cost_per_mess_tt: 'cost_per_action_type.onsite_conversion.messaging_user_depth_2_message_send',
    mess_tt_rate: 'actions.messaging_user_depth_2_message_send / actions.total_messaging_connection',
    impressions: 'impressions',
    clicks: 'clicks',
    ctr: 'ctr',
    cpm: 'cpm',
    hook_rate: 'actions.video_view / impressions',
    hold_rate: 'video_thruplay_watched_actions / impressions',
  },
} as const;
