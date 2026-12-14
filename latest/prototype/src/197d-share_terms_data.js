// ─── ค่าคงที่ตั้งต้น: ข้อกำหนดประเภทหุ้น (ShareTermsConfigPage) ──────
//  ตัวเลือก · ค่าเริ่มต้น · รายการตั้งต้น
window.SH_OPTS = {
  shareGroup: [
    { v: 'common', l: 'หุ้นสามัญ' },
    { v: 'contrib', l: 'หุ้นสมทบ' },
  ],
  useForLoanRight: [
    { v: 'use', l: 'ใช้คำนวณ' },
    { v: 'none', l: 'ไม่ใช้คำนวณ' },
  ],
  specialCountPeriod: [
    { v: 'none', l: 'ไม่นับงวด' },
    { v: 'count', l: 'นับงวด' },
  ],
  changeCountType: [
    { v: 'separate', l: 'นับแยกรายการ' },
    { v: 'combined', l: 'นับรวมทุกรายการ' },
  ],
};
window.shLabel = function (group, v) {
  var opts = (window.SH_OPTS && window.SH_OPTS[group]) || [];
  for (var i = 0; i < opts.length; i++) if (opts[i].v === v) return opts[i].l;
  return v == null || v === '' ? '—' : String(v);
};
window.SH_SETTINGS_DEFAULTS = {
  shareGroup: 'common',
  parValue: 10,
  useForLoanRight: 'use',
  minHold: 0,
  maxHold: 0,
  specialBuyCutoffDay: 7,
  specialCountPeriod: 'none',
  defaultNoDividend: 9999,
  reduceMinPeriod: 0,
  reduceMinShares: 0,
  suspendRequirePeriod: 180,
  suspendMinShares: 0,
  changeCountType: 'separate',
  combinedMax: 0,
  sepAdd: 1,
  sepReduce: 1,
  sepStop: 1,
  sepResume: 1,
};
var SH_TIERS_COMMON = [
  { salaryFrom: 0,     salaryTo: 20001,   sharesMin: 30,  sharesMax: 1000, user: 'admin', date: '2011-04-07' },
  { salaryFrom: 20001, salaryTo: 40001,   sharesMin: 60,  sharesMax: 1000, user: 'admin', date: '2011-04-07' },
  { salaryFrom: 40001, salaryTo: 60001,   sharesMin: 90,  sharesMax: 1500, user: 'admin', date: '2011-04-07' },
  { salaryFrom: 60001, salaryTo: 80001,   sharesMin: 120, sharesMax: 2000, user: 'admin', date: '2011-04-07' },
  { salaryFrom: 80001, salaryTo: 9999999, sharesMin: 300, sharesMax: 2500, user: 'admin', date: '2011-04-07' },
];
window.SH_SEED = [
  {
    id: 'SH-01', name: 'หุ้นสามัญ', createdDate: '2011-04-07', createdBy: 'admin',
    note: '', enabled: true,
    settings: Object.assign({}, window.SH_SETTINGS_DEFAULTS),
    tiers: SH_TIERS_COMMON.map(function (t) { return Object.assign({}, t); }),
  },
  {
    id: 'SH-02', name: 'หุ้นสมทบ', createdDate: '2011-04-07', createdBy: 'admin',
    note: '', enabled: true,
    settings: Object.assign({}, window.SH_SETTINGS_DEFAULTS, { shareGroup: 'contrib' }),
    tiers: SH_TIERS_COMMON.map(function (t) { return Object.assign({}, t); }),
  },
];
