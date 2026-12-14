// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ค่าคงที่ — กำหนดแหล่งเงิน / Tagging
//  แหล่งเงินที่ใช้ลงทุน (Fund Source) พร้อมเพดานวงเงินรายปี · GL · สี Tag
//  ใช้จับคู่กับรายการลงทุน (IV_FUND_TAGS เดิมยังคงอ้างอิง .tag/.color ได้)
//  เพดานรายปี: rec.caps = { '2569': 800000000, ... } (ปี พ.ศ. → เพดานบาท) · "ใช้ไป" คำนวณจากทะเบียนพอร์ตจริง
// ════════════════════════════════════════════════════════════════════

window.IV_FUND_TAG_COLORS = ['primary', 'info', 'warning', 'success', 'danger', 'neutral'];

window.IV_FUND_TAG_SEED = [
  { id: 'FT-01', code: 'OPR', tag: 'ทุนดำเนินงาน', color: 'primary',
    caps: { '2569': 800000000 }, glCode: '11030101',
    note: 'เงินทุนหมุนเวียนจากการดำเนินงานปกติ', enabled: true,
    createdDate: '2019-01-05', createdBy: 'ประภาส ทองสุข' },
  { id: 'FT-02', code: 'RSV', tag: 'ทุนสำรอง', color: 'info',
    caps: { '2569': 350000000 }, glCode: '11030102',
    note: 'ทุนสำรองตามกฎหมาย — ลงทุนความเสี่ยงต่ำเท่านั้น', enabled: true,
    createdDate: '2019-01-05', createdBy: 'ประภาส ทองสุข' },
  { id: 'FT-03', code: 'DEP', tag: 'เงินรับฝาก', color: 'warning',
    caps: { '2569': 1200000000 }, glCode: '11030103',
    note: 'เงินรับฝากจากสมาชิก — บริหารสภาพคล่องระยะสั้น', enabled: true,
    createdDate: '2019-01-05', createdBy: 'ประภาส ทองสุข' },
  { id: 'FT-04', code: 'SPC', tag: 'ทุนสะสมพิเศษ', color: 'success',
    caps: { '2569': 200000000 }, glCode: '11030104',
    note: 'ทุนสะสมตามมติที่ประชุมใหญ่', enabled: true,
    createdDate: '2021-03-01', createdBy: 'จันทร์เพ็ญ มาลี' },
  { id: 'FT-05', code: 'GRT', tag: 'เงินรับบริจาค / กองทุน', color: 'neutral',
    caps: { '2570': 50000000 }, glCode: '11030105',
    note: 'รอเปิดใช้งานปีบัญชี 2570', enabled: false,
    createdDate: '2025-11-01', createdBy: 'จันทร์เพ็ญ มาลี' },
];

// แปลงข้อมูลเก่า (annualLimit ค่าเดียว) → เพดานรายปี (ปีปัจจุบันของระบบ)
const _ivFtMigrate = (l) => (l || []).map(r => {
  if (r.caps) return r;
  const y = String(Number(String(window.ivToday ? window.ivToday() : new Date().toISOString().slice(0, 10)).slice(0, 4)) + 543);
  const { annualLimit, used, ...rest } = r;
  return { ...rest, caps: annualLimit ? { [y]: Number(annualLimit) } : {} };
});
window.ivFundTagLoad = function () {
  try { const s = localStorage.getItem('invest_fund_tags'); if (s) return _ivFtMigrate(JSON.parse(s)); } catch (e) {}
  return JSON.parse(JSON.stringify(window.IV_FUND_TAG_SEED));
};
window.ivFundTagSave = function (l) { try { localStorage.setItem('invest_fund_tags', JSON.stringify(l)); } catch (e) {} };

// รายการลงทุนนี้อ้างแหล่งเงินใด — อ้างด้วยรหัส (fundTagCode) ก่อน · รายการเดิมที่มีแต่ชื่อใช้ชื่อเทียบ
window.ivFundTagMatch = (p, rec) => p.fundTagCode ? p.fundTagCode === rec.code : (!!p.fundTag && p.fundTag === rec.tag);
// เพดานของแหล่งเงินในปี (พ.ศ.) — null = ไม่ได้ตั้งเพดานปีนี้
window.ivFundTagCap = (rec, yearBE) => { const c = rec && rec.caps && rec.caps[String(yearBE)]; return c === undefined || c === null || c === '' ? null : Number(c); };
// "ใช้ไป" ของแหล่งเงินในปี (พ.ศ.) = ผลรวมเงินลงทุนของรายการที่ลงทุนในปีนั้น (ถือครอง/รออนุมัติ/อนุมัติแล้ว/ครบกำหนด/ขายแล้ว ไม่คืนวงเงิน)
//  ไม่ส่งรายการมา = นับจากทะเบียนรวม (พอร์ต + เงินให้สหกรณ์อื่นกู้ · เงินฝากสหกรณ์อื่น · หุ้นสหกรณ์อื่น) (รอบ 7 · FND-4866 · DEC-849 (1))
window.ivFundTagUsed = (rec, yearBE, port) => {
  const y = Number(yearBE) - 543, from = y + '-01-01', to = y + '-12-31';
  return (port || (window.ivInvestRegistry ? window.ivInvestRegistry() : (window.ivLoadPort ? window.ivLoadPort() : [])))
    .filter(p => ['active', 'approved', 'pending', 'matured', 'sold'].includes(p.status) && p.investDate && p.investDate >= from && p.investDate <= to && window.ivFundTagMatch(p, rec))
    .reduce((a, p) => a + (p.investAmount || 0), 0);
};
