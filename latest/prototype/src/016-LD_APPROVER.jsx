// ════════════════════════════════════════════════════════════════════
//  ระบบการเงิน — การทำงาน: อนุมัติจ่ายสินเชื่อ (LoanDisbursement)
//  ขั้นตอน "สุดท้าย" ของการอนุมัติสินเชื่อ:
//    • ข้อมูลที่วิ่งเข้ามาที่เมนูนี้ = ใบคำขอกู้ที่ผ่าน "อนุมัติสินเชื่อ" แล้ว
//      (approved) → รอเจ้าหน้าที่การเงินอนุมัติ "จ่าย" เงินกู้
//    • เจ้าหน้าที่การเงิน: อนุมัติจ่ายทีละรายการ/หลายรายการ/ทั้งหมด
//    • ไม่อนุมัติจ่าย → ต้องระบุสาเหตุ → Order วิ่งกลับไปยังผู้ทำรายการ
//      (เจ้าหน้าที่ที่บันทึกข้อมูล) เพื่อปรับแก้ไข แล้วเข้ากระบวนการอนุมัติใหม่
//  โครงสร้าง/พฤติกรรมเหมือนหน้า "อนุมัติสินเชื่อ" (LA) — เพิ่มรายละเอียดการจ่าย
// ════════════════════════════════════════════════════════════════════

window.LD_APPROVER = 'เจ้าหน้าที่การเงิน · สุนิสา พงษ์ภักดี';

// ── สถานะการอนุมัติจ่าย ────────────────────────────────────────────
window.LD_STATUS = [
  { v: 'pending',  l: 'รออนุมัติจ่าย',           pill: 'warn' },
  { v: 'approved', l: 'อนุมัติจ่ายแล้ว',          pill: 'ok' },
  { v: 'returned', l: 'ส่งกลับให้แก้ไข',          pill: 'info' },
];
window.ldStatus = (v) => window.LD_STATUS.find(s => s.v === v) || { v, l: v, pill: 'neutral' };

// ── ข้อมูลผลิตภัณฑ์ของใบคำขอ (resolve จาก LP_SEED ถ้ามี) ───────────
window.ldProduct = (rec) => {
  const p = window.lrFindProduct ? window.lrFindProduct(rec.productId) : null;
  return {
    code: (p && p.code) || rec.productCode || '—',
    name: (p && p.name) || rec.productName || '—',
    group: (p && p.group) || rec.group || '',
  };
};

// ════════════════════════════════════════════════════════════════════
//  ข้อมูลตั้งต้น — ใบคำขอกู้ที่ผ่านอนุมัติสินเชื่อแล้ว รออนุมัติจ่าย
//  (loanApprovedBy/loanApprovedDate = ผลจากขั้น "อนุมัติสินเชื่อ")
// ════════════════════════════════════════════════════════════════════
window.LD_SEED = [
  {
    id: 'LR-2569-04812', crmRef: 'CRM-2569-100420',
    memberCode: 'M-058251', memberName: 'นางวิภา จันทร์เพ็ญ', dept: 'กองการศึกษา', salary: 39200,
    productId: 'LP-20', productCode: 'สม.01', productName: 'เงินกู้สามัญปกติ', group: 'เงินกู้สามัญ',
    purposeLabel: 'ค่าใช้จ่ายครอบครัว', amount: 350000, entitlement: 1176000,
    rate: 6.25, periods: 96, payment: 4820, netReceive: 348000,
    fees: 2000, collateralType: 'คนค้ำประกัน', collateralOk: true,
    guarantors: [{ code: 'M-058241', name: 'นายสมชาย ใจดี รักษ์ออม' }, { code: 'M-058246', name: 'นางสาวพรพิมล ทองคำ' }],
    salaryRemain: 19240, pctRemain: 49.08,
    submittedBy: 'สุภาพร ทองใบ', submittedAt: '2026-05-30 09:41', priority: 'normal',
    payMethod: 'transfer', payBank: '', payAccount: '001-2-58251-4', depositAcc: '001-2-58251-4', payLot: 'LOT-2569-06-01', // โอนเข้าเงินฝากสหกรณ์
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-31',
    note: 'ผ่านอนุมัติสินเชื่อแล้ว — ผู้ค้ำมีสิทธิ์ค้ำเพียงพอ พร้อมจ่ายเข้าบัญชี',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ขอ ฿350,000 ไม่เกินสิทธิ์' },
      { label: 'หลักประกัน', ok: true, detail: 'คนค้ำประกัน 2 ราย' },
      { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 001-2-58251-4 · อยู่ใน Lot จ่าย' },
    ],
    status: 'pending',
  },
  {
    id: 'LR-2569-04801', crmRef: 'CRM-2569-100388',
    memberCode: 'M-058262', memberName: 'นายกิตติ วัฒนาการ', dept: 'สำนักปลัด', salary: 45800,
    productId: 'LP-30', productCode: 'พศ.02', productName: 'เงินกู้พิเศษเพื่อที่อยู่อาศัย', group: 'เงินกู้พิเศษ',
    purposeLabel: 'ที่อยู่อาศัย', amount: 1500000, entitlement: 1800000,
    rate: 5.75, periods: 240, payment: 10520, netReceive: 1494000,
    fees: 6000, collateralType: 'หลักทรัพย์ค้ำประกัน', collateralOk: true,
    guarantors: [],
    salaryRemain: 25130, pctRemain: 54.87,
    submittedBy: 'มนตรี ศรีสุข', submittedAt: '2026-05-29 13:15', priority: 'urgent',
    payMethod: 'cheque', payBank: 'ธ.กรุงเทพ', payAccount: 'เช็ค 0044213', payLot: 'LOT-2569-06-01',
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-30',
    note: 'จ่ายด้วยเช็คขีดคร่อม — รอเจ้าหน้าที่การเงินอนุมัติจ่าย',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ · อายุงานคงเหลือ 14 ปี' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ขอ ฿1,500,000 ไม่เกินสิทธิ์ ฿1,800,000' },
      { label: 'หลักประกัน', ok: true, detail: 'โฉนดที่ดิน — จดจำนองครบถ้วน' },
      { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'สัญญาเงินกู้ลงนามครบ · เตรียมเช็คแล้ว' },
    ],
    status: 'pending',
  },
  {
    id: 'LR-2569-04798', crmRef: 'CRM-2569-100371',
    memberCode: 'M-058270', memberName: 'นางสาวชนิดา แสงทอง', dept: 'กองสาธารณสุข', salary: 28400,
    productId: 'LP-50', productCode: 'สม.05', productName: 'เงินกู้สามัญเพิ่มสุข (ชำระจากปันผล)', group: 'เงินกู้สามัญ',
    purposeLabel: 'ชำระหนี้/รวมหนี้', amount: 250000, entitlement: 500000,
    rate: 6.00, periods: 60, payment: 4830, netReceive: 168500,
    fees: 1500, collateralType: 'หุ้นค้ำประกัน', collateralOk: true,
    guarantors: [],
    salaryRemain: 14210, pctRemain: 50.04,
    submittedBy: 'สุภาพร ทองใบ', submittedAt: '2026-05-28 15:52', priority: 'normal',
    payMethod: 'transfer', payBank: '', payAccount: '', payLot: 'LOT-2569-06-01', // โอนเข้าเงินฝากสหกรณ์ — ยังไม่ระบุบัญชี
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-29',
    note: 'หักกลบหนี้เดิม ฿80,000 — จ่ายสุทธิเข้าบัญชี ฿168,500',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ขอ ฿250,000 ไม่เกินสิทธิ์ ฿500,000' },
      { label: 'หลักประกัน', ok: true, detail: 'หุ้นค้ำประกัน ฿640,000' },
      { label: 'เอกสารจ่ายเงิน', ok: false, detail: 'ยังไม่ระบุเลขบัญชีเงินฝากสหกรณ์ที่รับเงิน' },
    ],
    status: 'pending',
  },
  {
    id: 'LR-2569-04790', crmRef: 'CRM-2569-100355',
    memberCode: 'M-058241', memberName: 'นายสมชาย ใจดี รักษ์ออม', dept: 'กองคลัง สำนักงานปลัด', salary: 48750,
    productId: 'LP-10', productCode: 'ฉฉ.01', productName: 'เงินกู้เพื่อเหตุฉุกเฉิน', group: 'เงินกู้ฉุกเฉิน',
    purposeLabel: 'ค่าใช้จ่ายครอบครัว', amount: 80000, entitlement: 97500,
    rate: 6.50, periods: 12, payment: 6920, netReceive: 80000,
    fees: 0, collateralType: 'ไม่ใช้หลักประกัน', collateralOk: true,
    guarantors: [],
    salaryRemain: 30110, pctRemain: 61.77,
    submittedBy: 'มนตรี ศรีสุข', submittedAt: '2026-05-27 10:08', priority: 'normal',
    status: 'approved', payMethod: 'transfer', depositAcc: '001-2-58241-0', decidedBy: 'นายประสิทธิ์ คงทอง', decidedDate: '2026-10-20',
    payBank: 'ธ.กรุงไทย', payAccount: '983-1-04120-9', payLot: 'LOT-2569-05-04',
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-28',
    note: 'ฉุกเฉินหักโอน — พร้อมจ่ายทันทีที่อนุมัติ',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ขอ ฿80,000 ไม่เกินสิทธิ์ ฿97,500' },
      { label: 'หลักประกัน', ok: true, detail: 'เงินกู้ฉุกเฉินไม่บังคับหลักประกัน' },
      { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'เลขบัญชีรับเงินถูกต้อง · อยู่ใน Lot จ่าย' },
    ],
  },
  {
    id: 'LR-2569-04780', crmRef: 'CRM-2569-100340',
    memberCode: 'M-058255', memberName: 'นายสุรชัย วงศ์ประเสริฐ', dept: 'สำนักปลัด', salary: 31500,
    productId: 'LP-20', productCode: 'สม.01', productName: 'เงินกู้สามัญปกติ', group: 'เงินกู้สามัญ',
    purposeLabel: 'ค่าใช้จ่ายส่วนตัว', amount: 420000, entitlement: 945000,
    rate: 6.25, periods: 96, payment: 5780, netReceive: 418000,
    fees: 2000, collateralType: 'คนค้ำประกัน', collateralOk: true,
    guarantors: [{ code: 'M-058262', name: 'นายกิตติ วัฒนาการ' }],
    salaryRemain: 16220, pctRemain: 51.49,
    submittedBy: 'สุภาพร ทองใบ', submittedAt: '2026-05-25 11:33', priority: 'normal',
    payMethod: 'transfer', payBank: 'ธ.กรุงไทย', payAccount: '983-1-04980-1', payLot: 'LOT-2569-05-04',
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-26',
    note: 'อนุมัติจ่ายแล้ว โอนเข้าบัญชีเรียบร้อย',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ขอ ฿420,000 ไม่เกินสิทธิ์' },
      { label: 'หลักประกัน', ok: true, detail: 'คนค้ำประกัน 1 ราย' },
      { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'จ่ายครบถ้วน' },
    ],
    status: 'approved', decidedBy: 'เจ้าหน้าที่การเงิน · สุนิสา พงษ์ภักดี', decidedDate: '2026-05-27',
    remark: 'อนุมัติจ่าย — โอนเข้าบัญชีตามรอบ Lot',
  },
  {
    id: 'LR-2569-04775', crmRef: 'CRM-2569-100332',
    memberCode: 'M-058246', memberName: 'นางสาวพรพิมล ทองคำ', dept: 'กองสาธารณสุข', salary: 21800,
    productId: 'LP-10', productCode: 'ฉฉ.01', productName: 'เงินกู้เพื่อเหตุฉุกเฉิน', group: 'เงินกู้ฉุกเฉิน',
    purposeLabel: 'ค่าใช้จ่ายครอบครัว', amount: 50000, entitlement: 54500,
    rate: 6.50, periods: 12, payment: 4330, netReceive: 50000,
    fees: 0, collateralType: 'ไม่ใช้หลักประกัน', collateralOk: true,
    guarantors: [],
    salaryRemain: 7100, pctRemain: 32.57,
    submittedBy: 'มนตรี ศรีสุข', submittedAt: '2026-05-24 14:47', priority: 'normal',
    payMethod: 'transfer', payBank: 'ธ.กรุงไทย', payAccount: '983-1-04560-3', payLot: 'LOT-2569-05-03',
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-25',
    note: 'ส่งกลับให้แก้ไขเลขบัญชีรับเงิน',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ขอ ฿50,000 ไม่เกินสิทธิ์' },
      { label: 'หลักประกัน', ok: true, detail: 'ไม่บังคับหลักประกัน' },
      { label: 'เอกสารจ่ายเงิน', ok: false, detail: 'เลขบัญชีรับเงินไม่ตรงกับชื่อสมาชิก' },
    ],
    status: 'returned', decidedBy: 'เจ้าหน้าที่การเงิน · สุนิสา พงษ์ภักดี', decidedDate: '2026-05-25',
    remark: 'เลขบัญชีรับเงินไม่ตรงกับชื่อสมาชิก — ส่งกลับให้ผู้ทำรายการแก้ไขเลขบัญชี แล้วเข้ากระบวนการอนุมัติใหม่',
  },
  // ── ตัวอย่างเพิ่ม: อนุมัติจ่ายแล้ว · โอนเข้าเงินฝากสหกรณ์ (ระบุบัญชีเงินฝาก) — ใช้ทดลองเมนูเงินฝาก › ฝาก-เงินกู้ ──
  {
    id: 'LR-2569-04765', crmRef: 'CRM-2569-100318',
    memberCode: 'M-060112', memberName: 'นางวิภาวดี รังสิต', dept: 'กองการเงิน', salary: 36500,
    productId: 'LP-20', productCode: 'สม.01', productName: 'เงินกู้สามัญปกติ', group: 'เงินกู้สามัญ',
    purposeLabel: 'ค่าใช้จ่ายการศึกษาบุตร', amount: 122000, netReceive: 120000, fees: 2000,
    collateralType: 'คนค้ำประกัน', collateralOk: true, guarantors: [],
    submittedBy: 'สุภาพร ทองใบ', submittedAt: '2026-05-22 10:15', priority: 'normal',
    payMethod: 'transfer', payBank: '', payAccount: '002-5-60112-3', depositAcc: '002-5-60112-3', payLot: 'LOT-2569-06-02',
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-22',
    note: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 002-5-60112-3',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ไม่เกินสิทธิ์' },
      { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 002-5-60112-3 · อยู่ใน Lot จ่าย' },
    ],
    status: 'approved', decidedBy: 'เจ้าหน้าที่การเงิน · สุนิสา พงษ์ภักดี', decidedDate: '2026-05-22',
    remark: 'อนุมัติจ่าย — โอนเข้าบัญชีเงินฝากสหกรณ์',
  },
  {
    id: 'LR-2569-04760', crmRef: 'CRM-2569-100311',
    memberCode: 'M-057003', memberName: 'นายธีรพงษ์ มากมี', dept: 'กองช่าง', salary: 27800,
    productId: 'LP-10', productCode: 'ฉฉ.01', productName: 'เงินกู้เพื่อเหตุฉุกเฉิน', group: 'เงินกู้ฉุกเฉิน',
    purposeLabel: 'ค่ารักษาพยาบาล', amount: 45000, netReceive: 45000, fees: 0,
    collateralType: 'ไม่ใช้หลักประกัน', collateralOk: true, guarantors: [],
    submittedBy: 'สุภาพร ทองใบ', submittedAt: '2026-05-21 10:15', priority: 'normal',
    payMethod: 'transfer', payBank: '', payAccount: '001-2-57003-9', depositAcc: '001-2-57003-9', payLot: 'LOT-2569-06-02',
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-21',
    note: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 001-2-57003-9',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ไม่เกินสิทธิ์' },
      { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 001-2-57003-9 · อยู่ใน Lot จ่าย' },
    ],
    status: 'approved', decidedBy: 'เจ้าหน้าที่การเงิน · สุนิสา พงษ์ภักดี', decidedDate: '2026-05-21',
    remark: 'อนุมัติจ่าย — โอนเข้าบัญชีเงินฝากสหกรณ์',
  },
  {
    id: 'LR-2569-04752', crmRef: 'CRM-2569-100302',
    memberCode: 'M-070011', memberName: 'นางประภาพร ศรีสวัสดิ์', dept: 'กองบริหารทั่วไป', salary: 41200,
    productId: 'LP-20', productCode: 'สม.01', productName: 'เงินกู้สามัญปกติ', group: 'เงินกู้สามัญ',
    purposeLabel: 'ซ่อมแซมที่อยู่อาศัย', amount: 200000, netReceive: 198000, fees: 2000,
    collateralType: 'คนค้ำประกัน', collateralOk: true, guarantors: [],
    submittedBy: 'สุภาพร ทองใบ', submittedAt: '2026-05-20 10:15', priority: 'normal',
    payMethod: 'transfer', payBank: '', payAccount: '001-2-70011-3', depositAcc: '001-2-70011-3', payLot: 'LOT-2569-06-02',
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-20',
    note: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 001-2-70011-3',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ไม่เกินสิทธิ์' },
      { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 001-2-70011-3 · อยู่ใน Lot จ่าย' },
    ],
    status: 'approved', decidedBy: 'เจ้าหน้าที่การเงิน · สุนิสา พงษ์ภักดี', decidedDate: '2026-05-20',
    remark: 'อนุมัติจ่าย — โอนเข้าบัญชีเงินฝากสหกรณ์',
  },
  {
    id: 'LR-2569-04748', crmRef: 'CRM-2569-100296',
    memberCode: 'M-070013', memberName: 'นางอรวรรณ แก้วมณี', dept: 'กองสาธารณสุข', salary: 33900,
    productId: 'LP-10', productCode: 'ฉฉ.01', productName: 'เงินกู้เพื่อเหตุฉุกเฉิน', group: 'เงินกู้ฉุกเฉิน',
    purposeLabel: 'ค่าใช้จ่ายครอบครัว', amount: 60000, netReceive: 60000, fees: 0,
    collateralType: 'ไม่ใช้หลักประกัน', collateralOk: true, guarantors: [],
    submittedBy: 'สุภาพร ทองใบ', submittedAt: '2026-05-19 10:15', priority: 'normal',
    payMethod: 'transfer', payBank: '', payAccount: '001-2-70013-8', depositAcc: '001-2-70013-8', payLot: 'LOT-2569-05-04',
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-19',
    note: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 001-2-70013-8',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ไม่เกินสิทธิ์' },
      { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 001-2-70013-8 · อยู่ใน Lot จ่าย' },
    ],
    status: 'approved', decidedBy: 'เจ้าหน้าที่การเงิน · สุนิสา พงษ์ภักดี', decidedDate: '2026-05-19',
    remark: 'อนุมัติจ่าย — โอนเข้าบัญชีเงินฝากสหกรณ์',
  },
  {
    id: 'LR-2569-04744', crmRef: 'CRM-2569-100289',
    memberCode: 'M-061580', memberName: 'นางสาวปาริชาติ สุขสวัสดิ์', dept: 'กองการศึกษา', salary: 22400,
    productId: 'LP-10', productCode: 'ฉฉ.01', productName: 'เงินกู้เพื่อเหตุฉุกเฉิน', group: 'เงินกู้ฉุกเฉิน',
    purposeLabel: 'ค่าใช้จ่ายส่วนตัว', amount: 30000, netReceive: 30000, fees: 0,
    collateralType: 'ไม่ใช้หลักประกัน', collateralOk: true, guarantors: [],
    submittedBy: 'สุภาพร ทองใบ', submittedAt: '2026-05-18 10:15', priority: 'normal',
    payMethod: 'transfer', payBank: '', payAccount: '004-9-61580-1', depositAcc: '004-9-61580-1', payLot: 'LOT-2569-05-04',
    loanApprovedBy: 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์', loanApprovedDate: '2026-05-18',
    note: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 004-9-61580-1',
    checks: [
      { label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' },
      { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ไม่เกินสิทธิ์' },
      { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 004-9-61580-1 · อยู่ใน Lot จ่าย' },
    ],
    status: 'approved', decidedBy: 'เจ้าหน้าที่การเงิน · สุนิสา พงษ์ภักดี', decidedDate: '2026-05-18',
    remark: 'อนุมัติจ่าย — โอนเข้าบัญชีเงินฝากสหกรณ์',
  }
];

// ═════════════════════════════════════════════════════════════════
//  โครงการเงินกู้ — อ้างอิง "ระบบสินเชื่อ › ค่าคงที่ › โครงการเงินกู้" ของระบบรวม (loan_projects)
//  • มี window.lpjLoad (ระบบรวม) → ใช้ค่าคงที่ตัวจริง · ไม่มี → ใช้ชุดตัวอย่างชื่อ/รหัสเดียวกัน
//  • ใบคำขอเก็บ lpjProjectId / lpjRoundId (เหมือนใบคำขอกู้ของระบบรวม)
//  • หน้าอนุมัติจ่ายแยกตามประเภท (ฉุกเฉิน · สามัญ · พิเศษ) แล้วแยกต่อตามโครงการ — อ่านอย่างเดียว ไม่แก้ค่าคงที่
// ═════════════════════════════════════════════════════════════════
window.LD_GROUPS = [
  { v: 'emergency', l: 'ฉุกเฉิน' },
  { v: 'normal',    l: 'สามัญ' },
  { v: 'special',   l: 'พิเศษ' },
];
(function ldProjectSeed() {
  const mk = (code, name, type) => ({ id: 'PJ-' + code, code: 'PJ-' + code, name, loanTypeIds: [type], enabled: true,
    rounds: [{ id: 'PJR-' + code + '-69', name: name + ' ปี 2569', year: 2569 }] });
  window.LD_PROJECT_SEED = [
    ...[['NRM', 'สามัญปกติ'], ['NSHR', 'สามัญหุ้น'], ['NCONS', 'สามัญเพื่อการรวมหนี้'], ['NLIFE', 'สามัญเพื่อการปรับปรุงคุณภาพชีวิต'],
        ['NMULTI', 'สามัญเพื่อสินเชื่อเอนกประสงค์'], ['NNEED', 'สามัญเพื่อเหตุจำเป็น'], ['NGUAR', 'สามัญช่วยเหลือผู้ค้ำประกัน'],
        ['NLEGAL', 'สามัญเพื่อชำระหนี้บังคับคดีและสถาบันการเงิน'], ['NEMDB', 'สามัญเพื่อชำระหนี้ฉุกเฉิน'], ['NECON', 'สามัญเพื่อแก้ไขปัญหาเศรษฐกิจ']]
      .map(([c, n]) => mk(c, n, 'LP-20')),
    mk('EMCASH', 'ฉุกเฉินเงินสด', 'LP-10'),
    ...[['SPWELF', 'พิเศษเคหะสงเคราะห์'], ['SPCAR', 'พิเศษยานพาหนะ'], ['SPJOB', 'พิเศษเพื่อประกอบอาชีพ'],
        ['SPWELFR', 'พิเศษเคหะสงเคราะห์ (อัตราดอกเบี้ยพิเศษ)']].map(([c, n]) => mk(c, n, 'LP-30')),
  ];
})();
window.ldProjects = () => {
  try { if (window.lpjLoad) { const l = window.lpjLoad(); if (Array.isArray(l) && l.length) return l; } } catch (e) {}
  return window.LD_PROJECT_SEED;
};
const LD_TYPE_GROUP = { 'LP-10': 'emergency', 'LP-20': 'normal', 'LP-30': 'special', 'LP-50': 'normal' };
window.ldGroupOf = (rec) => {
  const p = window.lrFindProduct ? window.lrFindProduct(rec.productId) : null;
  const g = (p && p.group) || '';
  if (['emergency', 'normal', 'special'].includes(g)) return g;
  if (LD_TYPE_GROUP[rec.productId]) return LD_TYPE_GROUP[rec.productId];
  const t = String(rec.group || rec.productName || '');
  return /ฉุกเฉิน/.test(t) ? 'emergency' : /พิเศษ/.test(t) ? 'special' : 'normal';
};
window.ldGroupLabel = (g) => (window.LD_GROUPS.find(x => x.v === g) || { l: g }).l;
// โครงการ / รอบ ของใบคำขอ → { id, name, roundName }
window.ldProjectOf = (rec) => {
  const ps = window.ldProjects();
  let p = rec.lpjProjectId ? ps.find(x => x.id === rec.lpjProjectId) : null;
  if (!p) p = ps.find(x => (x.loanTypeIds || []).includes(rec.productId));
  if (!p) { const g = window.ldGroupOf(rec); const t = Object.keys(LD_TYPE_GROUP).find(k => LD_TYPE_GROUP[k] === g); p = ps.find(x => (x.loanTypeIds || []).includes(t)); }
  if (!p) return { id: '', name: rec.productName || '—', roundName: '' };
  const rounds = p.rounds || [];
  const r = (rec.lpjRoundId && rounds.find(x => x.id === rec.lpjRoundId)) || rounds[rounds.length - 1] || null;
  return { id: p.id, name: p.name, roundName: r ? (r.year ? 'รอบปี ' + r.year : r.name) : '' };
};
// โครงการของใบคำขอตั้งต้น (ตามที่บันทึกในใบคำขอกู้)
(function ldSeedProjects() {
  const map = { 'LR-2569-04812': 'PJ-NRM', 'LR-2569-04801': 'PJ-SPWELF', 'LR-2569-04798': 'PJ-NCONS', 'LR-2569-04780': 'PJ-NRM',
    'LR-2569-04765': 'PJ-NLIFE', 'LR-2569-04752': 'PJ-NRM' };
  window.LD_SEED.forEach(r => {
    if (!r.lpjProjectId) r.lpjProjectId = map[r.id] || (window.ldGroupOf(r) === 'emergency' ? 'PJ-EMCASH' : '');
    if (r.lpjProjectId && !r.lpjRoundId) r.lpjRoundId = r.lpjProjectId.replace(/^PJ-/, 'PJR-') + '-69';
  });
  // ใบคำขอรออนุมัติจ่ายเพิ่ม — ให้เห็นการแยกตามประเภท/โครงการ
  const base = (id) => window.LD_SEED.find(r => r.id === id);
  const clone = (srcId, patch) => {
    const b = base(srcId); if (!b || window.LD_SEED.some(r => r.id === patch.id)) return;
    const { decidedBy, decidedDate, remark, ...rest } = b;
    window.LD_SEED.push({ ...rest, status: 'pending', ...patch });
  };
  clone('LR-2569-04790', { id: 'LR-2569-04821', crmRef: 'CRM-2569-100436', memberCode: 'M-058243', memberName: 'นายอนุชา สุขสวัสดิ์', dept: 'กองช่าง',
    amount: 60000, netReceive: 60000, submittedAt: '2026-06-01 08:55', priority: 'urgent', payAccount: '005-3-58243-1', depositAcc: '005-3-58243-1',
    payBank: '', payLot: 'LOT-2569-06-01', lpjProjectId: 'PJ-EMCASH', lpjRoundId: 'PJR-EMCASH-69',
    checks: [{ label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' }, { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ขอ ฿60,000 ไม่เกินสิทธิ์' },
      { label: 'หลักประกัน', ok: true, detail: 'เงินกู้ฉุกเฉินไม่บังคับหลักประกัน' }, { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 005-3-58243-1' }] });
  clone('LR-2569-04790', { id: 'LR-2569-04824', crmRef: 'CRM-2569-100441', memberCode: 'M-058246', memberName: 'นางสาวพรพิมล ทองคำ', dept: 'กองสาธารณสุข',
    amount: 25000, netReceive: 25000, submittedAt: '2026-06-01 10:12', priority: 'normal', payAccount: '008-7-58246-3', depositAcc: '008-7-58246-3',
    payBank: '', payLot: 'LOT-2569-06-01', lpjProjectId: 'PJ-EMCASH', lpjRoundId: 'PJR-EMCASH-69',
    checks: [{ label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกสมทบ' }, { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ขอ ฿25,000 ไม่เกินสิทธิ์' },
      { label: 'หลักประกัน', ok: true, detail: 'เงินกู้ฉุกเฉินไม่บังคับหลักประกัน' }, { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 008-7-58246-3' }] });
  clone('LR-2569-04812', { id: 'LR-2569-04818', crmRef: 'CRM-2569-100429', memberCode: 'M-058241', memberName: 'นายสมชาย ใจดี รักษ์ออม', dept: 'กองคลัง สำนักงานปลัด',
    purposeLabel: 'ค่าใช้จ่ายครอบครัว', amount: 300000, netReceive: 298000, submittedAt: '2026-05-31 14:20', payAccount: '001-2-58241-0', depositAcc: '001-2-58241-0',
    lpjProjectId: 'PJ-NSHR', lpjRoundId: 'PJR-NSHR-69', collateralType: 'หุ้นค้ำประกัน', guarantors: [],
    checks: [{ label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' }, { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ไม่เกินทุนเรือนหุ้น' },
      { label: 'หลักประกัน', ok: true, detail: 'ใช้หุ้นค้ำประกัน' }, { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 001-2-58241-0 · อยู่ใน Lot จ่าย' }] });
  clone('LR-2569-04812', { id: 'LR-2569-04815', crmRef: 'CRM-2569-100425', memberCode: 'M-058250', memberName: 'นางอรอนงค์ บุญมาก', dept: 'สำนักปลัด',
    purposeLabel: 'ค่ารักษาพยาบาลบิดามารดา', amount: 150000, netReceive: 148000, submittedAt: '2026-05-31 11:05', payAccount: '001-2-58250-7', depositAcc: '001-2-58250-7',
    lpjProjectId: 'PJ-NNEED', lpjRoundId: 'PJR-NNEED-69',
    checks: [{ label: 'คุณสมบัติสมาชิก', ok: true, detail: 'สมาชิกปกติ' }, { label: 'สิทธิ์วงเงิน', ok: true, detail: 'ขอ ฿150,000 ไม่เกินสิทธิ์' },
      { label: 'หลักประกัน', ok: true, detail: 'คนค้ำประกัน 2 ราย' }, { label: 'เอกสารจ่ายเงิน', ok: true, detail: 'โอนเข้าบัญชีเงินฝากสหกรณ์ 001-2-58250-7 · อยู่ใน Lot จ่าย' }] });
})();


// ── วิธีการจ่าย ─────────────────────────────────────────────────────
window.LD_PAY_METHOD = {
  transfer: { l: 'โอนเข้าบัญชี', icon: 'bank' },
  cheque:   { l: 'จ่ายด้วยเช็ค', icon: 'receipt' },
  cash:     { l: 'เงินสด',       icon: 'money' },
};
window.ldPayMethod = (v) => window.LD_PAY_METHOD[v] || { l: v || '—', icon: 'money' };

// ════════════════════════════════════════════════════════════════════
//  Persistence (localStorage) — เก็บผลการอนุมัติจ่าย
// ════════════════════════════════════════════════════════════════════
const LD_LS_KEY = 'loan_disbursement_state_v1';
window.ldStore = () => {
  try { return JSON.parse(localStorage.getItem(LD_LS_KEY) || '{}'); } catch (e) { return {}; }
};
window.ldLoad = () => {
  const saved = window.ldStore();
  return window.LD_SEED.map(r => saved[r.id] ? { ...r, ...saved[r.id] } : { ...r });
};
window.ldSaveDecision = (id, patch) => {
  const store = window.ldStore();
  store[id] = { ...(store[id] || {}), ...patch };
  try { localStorage.setItem(LD_LS_KEY, JSON.stringify(store)); } catch (e) {}
};

// ── แปลงใบคำขอ → โครงข้อมูลฟอร์มใบคำขอกู้เงิน (สำหรับดูรายละเอียด) ──
window.ldToForm = (rec) => {
  if (window.laReqToForm) return window.laReqToForm(rec);
  return null;
};
