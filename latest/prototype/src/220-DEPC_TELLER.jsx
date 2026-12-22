// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › ธุรกรรมเคาน์เตอร์ — ฝาก / ถอน / โอนระหว่างบัญชี / ปิดบัญชี
//  รวมทุกฟังก์ชันในหน้าจอเดียว · แสดงวันที่เคลื่อนไหวล่าสุด
//  บัญชีไม่เคลื่อนไหวเกินกำหนด (ตามประเภทเงินฝาก) → แจ้งเตือนสีแดง + ต้องปลดล็อกโดยผู้มีสิทธิ์
// ════════════════════════════════════════════════════════════════════

const DEPC_TELLER = 'จันทร์เพ็ญ มาลี';

// ─── popup สถานะกลาง (สไตล์ StatusModal) ───────────────────────────
//  tone: confirm (เขียว) · warn (เหลือง) · danger (แดง) · success (เขียว)
const DEP_DLG_ICON = { confirm: 'info', warn: 'info', danger: 'info', success: 'check' };
function DepStatusDialog(props) {
  return ReactDOM.createPortal(<DepStatusDialogInner {...props} />, document.body);
}
// popup ยืนยัน / แจ้งผล / ทิ้งการแก้ไข → พื้นหลังคลุมทั้งจอ (แถบบน + popup อื่น) ทึบ 45% เหมือนระบบใหญ่
if (!document.getElementById('dep-dlg-stack-style')) {
  const st = document.createElement('style');
  st.id = 'dep-dlg-stack-style';
  st.textContent = '.modal-backdrop.dep-dlg-stack-bd { z-index: 1090 !important; background: rgba(0,0,0,.45) !important; }'
    // popup ยืนยัน/แจ้งผลแบบ modal-card ที่ใช้พื้นหลังนี้ → ตัวการ์ดอยู่เหนือพื้นหลัง
    + '.modal-backdrop.dep-dlg-stack-bd + .modal-card { z-index: 1100 !important; }'
    // พื้นหลังของ popup แจ้งผล/ยืนยันแบบ dep-dlg ทุกตัว (รวมที่สร้างเอง เช่น depSuccess)
    + '.modal-backdrop:has(+ .dep-dlg) { z-index: 1090 !important; background: rgba(0,0,0,.45) !important; }';
  document.head.appendChild(st);
}
// ─── มาตรฐานความสูงปุ่มทั้งระบบ = 32px (ยกเว้นปุ่มในตาราง) ────────────────
//  รวม: ปุ่มทำงาน (.btn) · แท็บ · ปุ่มแบ่งส่วน · ช่องกดค้นหาสมาชิก (ปุ่มเลขหน้าคง 28px ตามค่าคงที่สินเชื่อ J79)
//  ไม่รวม: breadcrumb · สวิตช์ · chip · การ์ด · ปุ่มปฏิทินในช่องวันที่ · ปุ่มปิด ✕
if (!document.getElementById('eb-btn32-style')) {
  const st = document.createElement('style');
  st.id = 'eb-btn32-style';
  const B = ':root:root[data-sys="dep"] button:is(.btn,.tab,.pc-tab,.apv-tab,.seg-btn,.cu-mode,.icr-search-btn,.gc-member-trigger):not(table *)';
  st.textContent = B + ' { height: 32px !important; min-height: 32px !important; max-height: 32px !important; box-sizing: border-box !important; padding-top: 0 !important; padding-bottom: 0 !important; }';
  document.head.appendChild(st);
}
// ─── สีเส้นช่องค้นหา = #D9D9D9 เท่าช่องกรอก / dropdown ทั่วระบบ (เดิมบางแบบเป็น #F0F0F0) ───
if (!document.getElementById('eb-search-border-style')) {
  const st = document.createElement('style');
  st.id = 'eb-search-border-style';
  st.textContent = ':root:root[data-sys="dep"] .search > input:not([type=checkbox]):not([type=radio]):not(:focus) { border-color: #d9d9d9 !important; }'
    + ' :root:root[data-sys="dep"] .search.coa-search:not(:focus-within), :root:root[data-sys="dep"] .dep-picker-input:not(:focus-within) { border-color: #d9d9d9 !important; }';
  document.head.appendChild(st);
}
// ═════════════════════════════════════════════════════════════════
//  ปุ่ม "ประวัติ" ทุกหน้า (ระบบเงินฝาก) — popup แบบเดียวกับ J79 (timeline + ค่าเดิม › ค่าใหม่)
//  • ดึงจาก Audit Log ตามโมดูลของหน้า + รายการตัวอย่าง
//  • per: หน้าที่เก็บประวัติรายบัญชี/รายบุคคล → ปุ่มกดได้เมื่อเลือกบัญชีแล้ว (หน้าส่งค่าผ่าน window.useEbHist)
//  • หน้าที่มีประวัติของตัวเอง (นำเข้า / ฝากรายเดือน / ปิดเคาน์เตอร์) ส่งแถวมาให้ผ่าน useEbHist({ rows, only })
// ═════════════════════════════════════════════════════════════════
const EB_D = 'เงินฝาก — ';
window.EB_HIST_PAGES = {
  'deposit/counter-open':  { t: 'ประวัติการเปิดเคาน์เตอร์', m: ['เปิดเคาน์เตอร์'] },
  'deposit/counter-close': { t: 'ประวัติการปิดเคาน์เตอร์', m: ['ปิดเคาน์เตอร์'] },
  'deposit/open':          { t: 'ประวัติการเปิดบัญชี', m: ['เปิดบัญชี'], per: 'สมาชิก' },
  'deposit/counter':       { t: 'ประวัติการทำรายการ ฝาก / ถอน / โอน / ปิดบัญชี', m: ['ธุรกรรมเคาน์เตอร์', 'ขออนุมัติถอนเงินเกินวงเงิน', 'ขอปลดล็อกบัญชีไม่เคลื่อนไหว'], per: 'บัญชี' },
  'deposit/approve':       { t: 'ประวัติการอนุมัติ', m: ['อนุมัติทำรายการ'] },
  'deposit/cheque-return': { t: 'ประวัติการคืนเช็ค', m: ['คืนเช็ค'] },
  'deposit/multi-deposit': { t: 'ประวัติการฝาก / ถอนหลายยอด', m: ['ฝากหลายยอด', 'ถอนหลายยอด', 'ขออนุมัติถอนหลายยอดเกินวงเงิน'], per: 'บัญชี' },
  'deposit/multi-withdraw': { t: 'ประวัติการฝาก / ถอนหลายยอด', m: ['ฝากหลายยอด', 'ถอนหลายยอด', 'ขออนุมัติถอนหลายยอดเกินวงเงิน'], per: 'บัญชี' },
  'deposit/edit-account':  { t: 'ประวัติการแก้ไขรายละเอียดบัญชี', m: ['แก้ไขรายละเอียดบัญชี'], per: 'บัญชี' },
  'deposit/freeze':        { t: 'ประวัติการอายัด / ยกเลิกอายัด', m: ['อายัดบัญชี'], per: 'บัญชี' },
  'deposit/atm':           { t: 'ประวัติการผูก / ปิดผูกบัญชี KTB', m: ['ขอเปิดบัญชี ATM', 'ขอปิดบัญชี ATM'], per: 'บัญชี' },
  'deposit/atm-close':     { t: 'ประวัติการผูก / ปิดผูกบัญชี KTB', m: ['ขอเปิดบัญชี ATM', 'ขอปิดบัญชี ATM'], per: 'บัญชี' },
  'deposit/monthly-change': { t: 'ประวัติการเปลี่ยนแปลงฝากรายเดือน', m: ['เปลี่ยนแปลงฝากรายเดือน'], per: 'บัญชี' },
  'deposit/import':        { t: 'ประวัติการนำเข้า', m: ['นำเข้ารายการฝาก'] },
  'deposit/md-welfare':    { t: 'ประวัติการฝากเงินสวัสดิการ', m: ['ฝาก-เงินสวัสดิการ'] },
  'deposit/md-scholarship': { t: 'ประวัติการฝากเงินทุนการศึกษา', m: ['ฝาก-ทุนการศึกษา'] },
  'deposit/md-salary':     { t: 'ประวัติการฝากเงินเดือนเจ้าหน้าที่', m: ['ฝาก-เงินเดือนเจ้าหน้าที่'] },
  'deposit/md-dividend':   { t: 'ประวัติการฝากปันผล', m: ['ฝาก-ปันผล'] },
  'deposit/md-meeting':    { t: 'ประวัติการฝากเบี้ยประชุมและเลือกตั้ง', m: ['ฝาก-เบี้ยประชุมและเลือกตั้ง'] },
  'deposit/md-loan':       { t: 'ประวัติการฝากเงินกู้', m: ['ฝาก-เงินกู้'] },
  'deposit/poontawee':     { t: 'ประวัติการประมวลผลตัดหุ้นพูนทวี', m: ['ประมวลผลตัดหุ้นพูนทวี'] },
  'deposit/default-process': { t: 'ประวัติการประมวลผิดนัดการฝาก', m: ['ประมวลผิดนัดการฝาก'] },
  'deposit/sys-config':    { t: 'ประวัติการแก้ไขข้อกำหนดระบบเงินฝาก', m: ['ข้อกำหนดระบบเงินฝาก'] },
  'deposit/cutoff':        { t: 'ประวัติการประมวลผลตัดยอดเงินฝาก', m: ['ประมวลผลตัดยอดเงินฝาก'] },
  'deposit/proc-open':     { t: 'ประวัติการประมวลผลเปิดบัญชี', m: ['ประมวลผลเปิดบัญชีเงินฝาก'] },
  'deposit/interest-accrued-calc': { t: 'ประวัติการคำนวณดอกเบี้ยค้าง', m: ['คำนวณดอกเบี้ยค้าง', 'คำนวณดอกเบี้ย'] },
  'deposit/interest-pay':  { t: 'ประวัติการจ่ายดอกเบี้ย', m: ['จ่ายดอกเบี้ย'] },
  'deposit/interest-projection': { t: 'ประวัติการประมาณการดอกเบี้ย', m: ['ประมาณการดอกเบี้ย'] },
  'deposit/interest-advance': { t: 'ประวัติการประมาณการจ่ายดอกเบี้ยล่วงหน้า', m: ['ประมาณการจ่ายดอกเบี้ยล่วงหน้า'] },
  'deposit/funeral':       { t: 'ประวัติการหักเงิน ฌปท / ฌาปนกิจ', m: ['หักเงิน ฌปท/ฌาปนกิจ'] },
  'deposit/pnd2':          { t: 'ประวัติการส่งออกไฟล์ ภ.ง.ด.2', m: ['ภ.ง.ด.2'] },
  'deposit/passbook':      { t: 'ประวัติการพิมพ์สมุด–สลิป', m: ['พิมพ์สมุด–สลิป', 'ลงทะเบียนสมุด/ใบ Cert.', 'ยกเลิกสมุด'], per: 'บัญชี' },
  'deposit/tax-cert':      { t: 'ประวัติการออกหนังสือรับรองภาษี', m: ['หนังสือรับรองภาษี'] },
  'deposit/bank-file':     { t: 'ประวัติการสร้างไฟล์ธนาคาร', m: ['Export File ธนาคาร'] },
};
// ─── ระบบการเงิน (โมดูลเต็ม "การเงิน — …") · auto: หน้าที่ยังไม่บันทึก Audit เอง → เก็บจากข้อความแจ้งผลของหน้า ───
//  ไม่ใส่: ควบคุมเงินสด / ตั้งยอดยกไป (มีประวัติในหน้าแล้ว) · บุคคลภายนอก / หมวดค่าใช้จ่าย (ประวัติรายรายการในตาราง)
const EB_F = 'การเงิน — ';
Object.assign(window.EB_HIST_PAGES, {
  'finance/day-open':          { t: 'ประวัติการเปิดงานประจำวัน', m: [EB_F + 'เปิดงานประจำวัน'] },
  'finance/day-close':         { t: 'ประวัติการปิดงานประจำวัน', m: [EB_F + 'ปิดงานประจำวัน'] },
  'finance/cash-check':        { t: 'ประวัติการตรวจสอบเงินสด', m: [EB_F + 'ตรวจสอบเงินสด'], auto: true },
  'finance/bytype-both':       { t: 'ประวัติการรับ / จ่าย ตามประเภท', m: [EB_F + 'รับ/จ่าย ตามประเภท', EB_F + 'รับ/จ่ายเงินจากระบบอื่น'] },
  'finance/cancel-txn':        { t: 'ประวัติการยกเลิกใบทำรายการ', m: [EB_F + 'ยกเลิกใบทำรายการ'] },
  'finance/advance':           { t: 'ประวัติการขอยืมเงินทดรอง', m: [EB_F + 'ขอยืมเงินทดรอง'] },
  'finance/advance-return':    { t: 'ประวัติการคืนเงินทดรอง', m: [EB_F + 'คืนเงินทดรอง'] },
  'finance/share-refund':      { t: 'ประวัติการคืนค่าหุ้น', m: [EB_F + 'คืนค่าหุ้น'] },
  'finance/share-halfwithdraw': { t: 'ประวัติการถอนหุ้นกึ่งหนึ่ง', m: [EB_F + 'ถอนหุ้นกึ่งหนึ่ง'] },
  'finance/share-debt':        { t: 'ประวัติการทำรายการหุ้นหนี้', m: [EB_F + 'ทำรายการหุ้นหนี้'] },
  'finance/scholarship-pay':   { t: 'ประวัติการอนุมัติจ่ายทุนการศึกษา', m: [EB_F + 'อนุมัติจ่ายเงินทุนการศึกษา'] },
  'finance/loan-disbursement': { t: 'ประวัติการอนุมัติจ่ายสินเชื่อ', m: [EB_F + 'อนุมัติจ่ายสินเชื่อ'] },
  'finance/voucher-approval':  { t: 'ประวัติการอนุมัติจ่ายใบสำคัญจ่าย', m: [EB_F + 'อนุมัติใบสำคัญจ่าย'] },
  'finance/counter-vault':     { t: 'ประวัติการอนุมัติเบิก / คืนเงินเคาน์เตอร์', m: [EB_F + 'อนุมัติเบิก/คืนเงินเคาน์เตอร์'], auto: true },
  'finance/receipt-fin':       { t: 'ประวัติการพิมพ์ใบเสร็จการเงิน', m: [EB_F + 'ใบเสร็จการเงิน'], auto: true },
  'finance/receipt-wht':       { t: 'ประวัติการพิมพ์ใบหักภาษี ณ ที่จ่าย', m: [EB_F + 'ใบหักภาษี ณ ที่จ่าย'], auto: true },
  'finance/receipt-status':    { t: 'ประวัติการพิมพ์ใบสถานะการเงิน', m: [EB_F + 'ใบสถานะการเงิน'], auto: true },
  'finance/chq-issue-print':   { t: 'ประวัติการออกเช็ค & พิมพ์เช็ค', m: [EB_F + 'ออกเช็ค', EB_F + 'ออกเช็ค & พิมพ์เช็ค', EB_F + 'ออกเช็ค (cbt)'] },
  'finance/chq-cancel':        { t: 'ประวัติการยกเลิกเช็ค', m: [EB_F + 'ยกเลิกเช็ค'] },
  'finance/chq-cancel-remit':  { t: 'ประวัติการยกเลิกนำส่งเช็ค', m: [EB_F + 'ยกเลิกนำส่งเช็ค'], auto: true },
  'finance/chq-status':        { t: 'ประวัติการเปลี่ยนสถานะเช็ค', m: [EB_F + 'เปลี่ยนสถานะเช็ค'] },
  'finance/bank-txn':          { t: 'ประวัติการบันทึกทำรายการธนาคาร', m: [EB_F + 'บันทึกทำรายการธนาคาร'], auto: true },
  'finance/mo-receive':        { t: 'ประวัติการลงรับธนาณัติ', m: [EB_F + 'ลงรับธนาณัติ'] },
  'finance/money-order':       { t: 'ประวัติการทำรายการธนาณัติ', m: [EB_F + 'ธนาณัติ'] },
  'finance/bank-account':      { t: 'ประวัติการแก้ไขรายการธนาคาร', m: [EB_F + 'รายการธนาคาร'], per: 'บัญชีธนาคาร' },
  'finance/terms':             { t: 'ประวัติการแก้ไขข้อกำหนดระบบการเงิน', m: [EB_F + 'ข้อกำหนดระบบการเงิน'] },
  'finance/cheque-format':     { t: 'ประวัติการแก้ไขแบบเช็ค', m: [EB_F + 'จัดการแบบเช็ค'], auto: true },
});
// ชื่อการกระทำเฉพาะหน้า (แทนชื่อกลาง เช่น "แก้ไขข้อมูล") ให้อ่านตรงกับงานของหน้านั้น
(function () {
  const A = {
    'deposit/counter-open': { create: 'เปิดเคาน์เตอร์' },
    'deposit/counter-close': { update: 'ปิดเคาน์เตอร์' },
    'deposit/open': { create: 'เปิดบัญชี', submit: 'ส่งอนุมัติเปิดบัญชี' },
    'deposit/approve': { approve: 'อนุมัติ', reject: 'ไม่อนุมัติ' },
    'deposit/cheque-return': { update: 'คืนเช็ค' },
    'deposit/multi-deposit': { create: 'ทำรายการ', approve: 'ขออนุมัติ' },
    'deposit/cancel': { cancel: 'ยกเลิกรายการ' },
    'deposit/freeze': { create: 'อายัด', update: 'ยกเลิกอายัด' },
    'deposit/atm': { create: 'ขอผูกบัญชี KTB', delete: 'ขอปิดการผูกบัญชี KTB' },
    'deposit/external-person': { create: 'เพิ่มบุคคลภายนอก' },
    'deposit/monthly-change': { create: 'ยอดตั้งต้น', update: 'เปลี่ยนแปลงยอดฝาก' },
    'deposit/import': { create: 'นำเข้าไฟล์' },
    'deposit/poontawee': { process: 'ดึงข้อมูล', update: 'ผ่านรายการ' },
    'deposit/default-process': { process: 'ประมวลผลผิดนัด' },
    'deposit/cutoff': { process: 'ดึงข้อมูล', update: 'ผ่านรายการ', create: 'บันทึกรายการ' },
    'deposit/proc-open': { create: 'ประมวลผล' },
    'deposit/interest-accrued-calc': { create: 'คำนวณดอกเบี้ย', process: 'คำนวณดอกเบี้ย' },
    'deposit/interest-pay': { update: 'จ่ายดอกเบี้ย', process: 'จ่ายดอกเบี้ย' },
    'deposit/funeral': { update: 'แก้ไขยอดหัก' },
    'deposit/passbook': { print: 'พิมพ์', create: 'ออกสมุดเล่มใหม่', delete: 'ยกเลิกสมุด' },
    'deposit/tax-cert': { create: 'ออกหนังสือรับรอง', print: 'ออกหนังสือรับรอง' },
    'deposit/bank-file': { create: 'สร้างไฟล์โอน', update: 'บันทึกผลการโอน', export: 'สร้างไฟล์โอน' },
  };
  Object.assign(A, {
    'finance/day-open': { create: 'เปิดงานประจำวัน' },
    'finance/day-close': { create: 'ปิดงานประจำวัน' },
    'finance/cancel-txn': { delete: 'ยกเลิกใบทำรายการ' },
    'finance/advance': { create: 'สร้างคำขอ' },
    'finance/advance-return': { create: 'บันทึกคืนเงิน' },
    'finance/share-refund': { create: 'บันทึกรายการ', update: 'จ่ายเงิน / ตีกลับ' },
    'finance/share-halfwithdraw': { create: 'บันทึกรายการ', update: 'จ่ายเงิน / ตีกลับ' },
    'finance/share-debt': { create: 'บันทึกรายการ' },
    'finance/chq-issue-print': { create: 'ออกเช็ค', update: 'พิมพ์ / ออกเช็คใหม่' },
    'finance/chq-cancel': { create: 'ออกเช็คใหม่', delete: 'ยกเลิกเช็ค' },
    'finance/chq-status': { update: 'เปลี่ยนสถานะเช็ค' },
    'finance/mo-receive': { create: 'ลงรับธนาณัติ' },
  });
  A['deposit/multi-withdraw'] = A['deposit/multi-deposit'];
  A['deposit/atm-close'] = A['deposit/atm'];
  ['md-welfare', 'md-scholarship', 'md-salary', 'md-dividend', 'md-meeting', 'md-loan'].forEach(k => { A['deposit/' + k] = { create: 'ประมวลผล' }; });
  Object.keys(A).forEach(k => { if (window.EB_HIST_PAGES[k]) window.EB_HIST_PAGES[k].a = A[k]; });
})();
// รายการตัวอย่าง (ข้อมูลสมมติ) — [ย้อนหลังกี่วัน, เวลา, การกระทำ, เป้าหมาย ('@' = บัญชี/สมาชิกที่เลือก), สรุป, [[ช่อง, เดิม, ใหม่]...]]
const EB_HIST_SAMPLE = {
  'deposit/counter-open': [[0, '08:30', 'create', 'เคาน์เตอร์ 01', 'เปิดเคาน์เตอร์ ยอดเงินตั้งต้น 20,000.00 บาท'], [1, '08:32', 'create', 'เคาน์เตอร์ 01', 'เปิดเคาน์เตอร์ ยอดเงินตั้งต้น 20,000.00 บาท']],
  'deposit/counter-close': [[1, '16:45', 'update', 'เคาน์เตอร์ 01', 'ปิดเคาน์เตอร์ ยอดตรง', [['ยอดที่ควรมี', '—', '125,400.00'], ['นับได้', '—', '125,400.00']]], [2, '16:50', 'update', 'เคาน์เตอร์ 01', 'ปิดเคาน์เตอร์ เงินขาด 100.00 บาท', [['ยอดที่ควรมี', '—', '98,200.00'], ['นับได้', '—', '98,100.00']]]],
  'deposit/open': [[0, '10:12', 'create', '@', 'เปิดบัญชีออมทรัพย์ ยอดเปิด 1,000.00 บาท'], [45, '14:05', 'create', '@', 'เปิดบัญชีออมทรัพย์พิเศษ ยอดเปิด 5,000.00 บาท']],
  'deposit/counter': [[0, '11:20', 'create', '@', 'ฝากเงินสด 2,000.00 บาท'], [3, '09:45', 'create', '@', 'ถอนเงินสด 500.00 บาท'], [10, '13:10', 'approve', '@', 'ขออนุมัติถอนเงินเกินวงเงิน 60,000.00 บาท']],
  'deposit/approve': [[0, '10:40', 'approve', 'TX-0012 · 001-0012345', 'อนุมัติถอนเงินเกินวงเงิน 60,000.00 บาท'], [1, '15:05', 'cancel', 'TX-0009 · 001-0023456', 'ไม่อนุมัติ เอกสารไม่ครบ']],
  'deposit/cheque-return': [[2, '14:20', 'update', 'บัญชี 001-0012345', 'คืนเช็คเลขที่ 1234567 เงินในบัญชีไม่พอจ่าย', [['สถานะเช็ค', 'รอเรียกเก็บ', 'คืนเช็ค']]]],
  'deposit/multi-deposit': [[0, '10:05', 'create', '@', 'ฝากหลายยอด 3 รายการ รวม 15,000.00 บาท'], [7, '11:30', 'create', '@', 'ถอนหลายยอด 2 รายการ รวม 4,000.00 บาท']],
  'deposit/cancel': [[0, '15:30', 'cancel', 'ใบรายการ DP6906140005', 'ยกเลิกรายการฝาก 2,000.00 บาท บันทึกยอดผิด'], [3, '10:15', 'cancel', 'ใบรายการ WD6906110002', 'ยกเลิกรายการถอน 500.00 บาท ลูกค้าขอยกเลิก']],
  'deposit/edit-account': [[2, '13:40', 'update', '@', 'แก้ไขข้อมูลติดต่อ', [['เบอร์โทร', '081-111-2222', '089-333-4444']]], [30, '10:20', 'update', '@', 'แก้ไขเงื่อนไขการถอน', [['เงื่อนไขการถอน', 'คนใดคนหนึ่งถอน', 'ทั้งสองคนร่วมกันถอน']]]],
  'deposit/freeze': [[3, '11:00', 'update', '@', 'ยกเลิกอายัดบัญชีเงินฝาก', [['สถานะ', 'อายัด', 'ปกติ']]], [40, '14:30', 'create', '@', 'อายัดบัญชีเงินฝาก ตามคำสั่งศาล', [['สถานะ', 'ปกติ', 'อายัด'], ['วงเงินอายัด', '—', 'ทั้งจำนวน']]]],
  'deposit/external-person': [[1, '09:50', 'update', 'EX-0001 · บริษัท ตัวอย่าง จำกัด', 'แก้ไขที่อยู่', [['ที่อยู่', '99 ถ.ตัวอย่าง เขตจตุจักร', '199 ถ.ตัวอย่าง เขตบางเขน']]], [20, '14:15', 'create', 'EX-0001 · บริษัท ตัวอย่าง จำกัด', 'เพิ่มบุคคลภายนอก (นิติบุคคล)']],
  'deposit/atm': [[5, '10:30', 'delete', '@', 'ขอปิดการผูกบัญชี KTB ย้ายธนาคาร', [['บัญชี KTB', '123-4-56789-0', '—']]], [60, '13:20', 'create', '@', 'ขอผูกบัญชี KTB', [['บัญชี KTB', '—', '123-4-56789-0']]]],
  'deposit/monthly-change': [[15, '10:00', 'update', '@', 'เปลี่ยนแปลงยอดฝากรายเดือน', [['ยอดฝาก/เดือน', '500.00', '1,000.00'], ['ฝากถึงงวด', '—', 'ธ.ค. 2569']]]],
  'deposit/import': [[1, '09:15', 'create', 'dep_import_256906.xlsx', 'นำเข้า 50 รายการ · ข้าม 2 · ยอดรวม 125,000.00 บาท']],
  'deposit/md-welfare': [[1, '14:00', 'process', 'วันที่สั่งจ่าย 13/06/2569', 'ประมวลผลโอนเข้าบัญชี 24 ราย ยอดรวม 72,000.00 บาท']],
  'deposit/md-scholarship': [[5, '14:00', 'process', 'ปีงบประมาณ 2569', 'ประมวลผลโอนทุนการศึกษา 40 ราย ยอดรวม 120,000.00 บาท']],
  'deposit/md-salary': [[14, '15:00', 'process', 'งวด พ.ค. 2569', 'ประมวลผลโอนเงินเดือน 18 ราย ยอดรวม 486,000.00 บาท']],
  'deposit/md-dividend': [[30, '10:00', 'process', 'ปันผลปี 2568', 'ประมวลผลโอนปันผล 1,250 ราย ยอดรวม 3,450,000.00 บาท']],
  'deposit/md-meeting': [[20, '16:00', 'process', 'ประชุมใหญ่ 2569', 'ประมวลผลโอนเบี้ยประชุม 320 ราย ยอดรวม 160,000.00 บาท']],
  'deposit/md-loan': [[2, '11:00', 'process', 'LOT 2569-06-01', 'ประมวลผลโอนเงินกู้ 12 ราย ยอดรวม 1,800,000.00 บาท']],
  'deposit/poontawee': [[14, '17:00', 'process', 'งวด พ.ค. 2569', 'ผ่านรายการตัดหุ้นพูนทวี 85 บัญชี ยอดรวม 42,500.00 บาท']],
  'deposit/default-process': [[14, '17:20', 'process', 'งวด พ.ค. 2569', 'ปิดบัญชีผิดนัดการฝาก 3 บัญชี']],
  'deposit/cutoff': [[14, '17:40', 'process', 'งวด พ.ค. 2569', 'ผ่านรายการตัดยอดเงินฝาก 240 รายการ ยอดรวม 365,000.00 บาท']],
  'deposit/proc-open': [[14, '16:30', 'process', 'งวด พ.ค. 2569', 'ประมวลผลเปิดบัญชี 15 ราย ยอดรวม 15,000.00 บาท']],
  'deposit/interest-accrued-calc': [[14, '18:00', 'process', 'ชุด IA-256905', 'บันทึกชุดคำนวณดอกเบี้ยค้าง 31 วัน ดอกเบี้ยสุทธิ 12,345.67 บาท']],
  'deposit/interest-pay': [[13, '09:30', 'process', 'ชุด IA-256905', 'จ่ายดอกเบี้ย 1,250 บัญชี สุทธิ 1,234,567.89 บาท']],
  'deposit/interest-projection': [[3, '15:10', 'export', 'ม.ค.–ธ.ค. 2569', 'ส่งออกประมาณการดอกเบี้ย 6 ประเภทเงินฝาก']],
  'deposit/interest-advance': [[3, '15:20', 'export', 'งวด 01/06–30/06/2569', 'ส่งออกประมาณการจ่ายดอกเบี้ยล่วงหน้า 6 ประเภทเงินฝาก']],
  'deposit/funeral': [[14, '16:00', 'process', 'งวด พ.ค. 2569', 'ประมวลผลการหัก 8 ราย รวม 16,800.00 บาท', [['ฌปท.', '8,000.00', '8,400.00'], ['ฌาปนกิจ', '8,000.00', '8,400.00']]]],
  'deposit/pnd2': [[10, '10:45', 'export', 'งวด 256905', 'ส่งออกไฟล์ ภ.ง.ด.2 32 ราย']],
  'deposit/passbook': [[0, '11:35', 'print', '@', 'พิมพ์สมุด 12 รายการ บรรทัด 1–12'], [90, '10:10', 'create', '@', 'ออกสมุดเล่มใหม่ เลขที่ PB-000123']],
  'deposit/tax-cert': [[7, '13:30', 'print', 'ปีภาษี 2568', 'ออกหนังสือรับรองภาษี 4 ฉบับ']],
  'deposit/sys-config': [[20, '10:30', 'update', 'ดอกเบี้ยและการนับวัน', 'แก้ไขค่าระบบ', [['วิธีนับวัน', 'นับวันจริง/365', 'นับวันจริง/366 (ปีอธิกสุรทิน)']]], [60, '14:00', 'update', 'การปัดเศษ', 'แก้ไขค่าระบบ', [['ปัดเศษดอกเบี้ย', 'ทศนิยม 2 ตำแหน่ง', 'ปัดลงทศนิยม 2 ตำแหน่ง']]]],
  'deposit/bank-file': [[1, '15:45', 'export', 'KTB · 13/06/2569', 'สร้างไฟล์โอนธนาคาร 45 รายการ ยอดรวม 230,000.00 บาท']],
};
Object.assign(EB_HIST_SAMPLE, {
  'finance/day-open': [[0, '08:15', 'create', '13/06/2569', 'เปิดงานประจำวัน ยอดเงินสดยกมา 50,000.00 บาท'], [1, '08:10', 'create', '12/06/2569', 'เปิดงานประจำวัน ยอดเงินสดยกมา 48,500.00 บาท']],
  'finance/day-close': [[1, '17:05', 'create', '12/06/2569', 'ปิดงานประจำวัน ยอดเงินสดคงเหลือ 52,300.00 บาท']],
  'finance/cash-check': [[0, '16:30', 'update', 'เคาน์เตอร์ 01', 'บันทึกผลตรวจนับเงินสด ยอดตรง', [['ยอดตามบัญชี', '—', '52,300.00'], ['นับได้', '—', '52,300.00']]]],
  'finance/bytype-both': [[0, '10:20', 'create', 'ใบทำรายการ FN6906130004', 'รับเงิน ค่าธรรมเนียมแรกเข้า 100.00 บาท'], [0, '11:05', 'create', 'ใบทำรายการ FN6906130006', 'จ่ายเงิน ค่าใช้จ่ายสำนักงาน 1,250.00 บาท']],
  'finance/cancel-txn': [[1, '15:40', 'delete', 'ใบทำรายการ FN6906120011', 'ยกเลิกใบทำรายการ 500.00 บาท บันทึกยอดผิด']],
  'finance/advance': [[2, '10:00', 'create', 'ADV-6906-0012 · สมาชิก 012345', 'สร้างคำขอยืมเงินทดรอง ค่าเดินทาง 5,000.00 บาท'], [1, '14:20', 'approve', 'ADV-6906-0012 · สมาชิก 012345', 'อนุมัติคำขอยืมเงินทดรอง']],
  'finance/advance-return': [[0, '11:30', 'create', 'RET-6906-0004 · สมาชิก 012345', 'บันทึกคืนเงินทดรอง ใช้จริง 4,200.00 บาท คืนเงินสด 800.00 บาท']],
  'finance/share-refund': [[3, '10:45', 'create', '012345 · สมาชิก 012345', 'บันทึกรายการคืนค่าหุ้น 120,000.00 บาท'], [2, '14:10', 'update', '012345 · สมาชิก 012345', 'จ่ายเงินคืนค่าหุ้น โอนเข้าบัญชีเงินฝาก']],
  'finance/share-halfwithdraw': [[5, '09:40', 'create', '023456 · สมาชิก 023456', 'บันทึกรายการถอนหุ้นกึ่งหนึ่ง 60,000.00 บาท']],
  'finance/share-debt': [[1, '13:15', 'create', '034567 · สมาชิก 034567', 'บันทึกรายการรับชำระหุ้นหนี้ 3,000.00 บาท']],
  'finance/scholarship-pay': [[2, '11:00', 'approve', 'คำขอ SCH-2569-0012', 'อนุมัติจ่ายทุนการศึกษา 4,000.00 บาท'], [3, '15:20', 'update', 'คำขอ SCH-2569-0009', 'ส่งกลับ เอกสารไม่ครบ']],
  'finance/loan-disbursement': [[0, '10:30', 'approve', 'สัญญา ฉ.69/0123', 'อนุมัติจ่ายเงินกู้ 200,000.00 บาท โอนเข้าบัญชีเงินฝาก']],
  'finance/voucher-approval': [[1, '14:00', 'approve', 'ใบสำคัญจ่าย PV6906-0045', 'อนุมัติจ่าย 12,500.00 บาท'], [2, '10:10', 'reject', 'ใบสำคัญจ่าย PV6906-0041', 'ไม่อนุมัติ ขาดใบเสร็จประกอบ']],
  'finance/counter-vault': [[0, '09:00', 'approve', 'เคาน์เตอร์ 02', 'อนุมัติเบิกเงินเข้าเคาน์เตอร์ 30,000.00 บาท'], [1, '16:40', 'approve', 'เคาน์เตอร์ 02', 'อนุมัติคืนเงินจากเคาน์เตอร์ 28,500.00 บาท']],
  'finance/receipt-fin': [[0, '13:20', 'print', 'ใบเสร็จ RC6906130015', 'พิมพ์ใบเสร็จรับเงิน 1 ฉบับ'], [4, '10:05', 'print', 'ใบเสร็จ RC6906090003', 'พิมพ์สำเนาใบเสร็จ (พิมพ์ย้อนหลัง)']],
  'finance/receipt-wht': [[6, '11:10', 'print', 'ปันผลปี 2568', 'พิมพ์หนังสือรับรองการหักภาษี ณ ที่จ่าย 3 ฉบับ']],
  'finance/receipt-status': [[1, '17:10', 'print', '12/06/2569', 'พิมพ์ใบสถานะการเงินประจำวัน']],
  'finance/chq-issue-print': [[0, '14:30', 'create', 'เช็ค 0012345', 'ออกเช็คจ่าย 25,000.00 บาท'], [0, '14:35', 'update', 'เช็ค 0012345', 'พิมพ์เช็ค 1 ฉบับ']],
  'finance/chq-cancel': [[2, '10:50', 'delete', 'เช็ค 0012301', 'ยกเลิกเช็ค เขียนชื่อผิด']],
  'finance/chq-cancel-remit': [[3, '11:25', 'cancel', 'เช็ค 0012288', 'ยกเลิกนำส่งเช็ค']],
  'finance/chq-status': [[1, '15:00', 'update', 'เช็ค 0012290', 'เปลี่ยนสถานะเช็ค', [['สถานะ', 'จ่ายแล้ว', 'ผ่านเช็คแล้ว']]]],
  'finance/bank-txn': [[0, '10:40', 'create', 'กรุงไทย 123-4-56789-0', 'บันทึกฝากเงินเข้าธนาคาร 100,000.00 บาท']],
  'finance/mo-receive': [[1, '09:30', 'create', 'ธนาณัติ MO-6906-0008', 'ลงรับธนาณัติ 2,500.00 บาท']],
  'finance/money-order': [[2, '13:45', 'create', 'ธนาณัติ MO-6906-0005', 'ทำรายการธนาณัติ 1,800.00 บาท']],
  'finance/bank-account': [[10, '10:15', 'update', '@', 'แก้ไขข้อมูลบัญชีธนาคาร', [['วงเงินเบิกเกินบัญชี', '500,000.00', '1,000,000.00']]], [90, '09:00', 'create', '@', 'เพิ่มบัญชีธนาคาร']],
  'finance/terms': [[15, '14:20', 'update', 'ภาษีหัก ณ ที่จ่าย', 'แก้ไขข้อกำหนด', [['อัตราภาษีเงินปันผล', '10%', '10% (ยกเว้น ≤ 20,000)']]]],
  'finance/cheque-format': [[30, '11:00', 'update', 'แบบเช็คกรุงไทย', 'แก้ไขตำแหน่งพิมพ์', [['ตำแหน่งจำนวนเงิน', 'X 120 / Y 40', 'X 122 / Y 42']]]],
});
EB_HIST_SAMPLE['deposit/multi-withdraw'] = EB_HIST_SAMPLE['deposit/multi-deposit'];
EB_HIST_SAMPLE['deposit/atm-close'] = EB_HIST_SAMPLE['deposit/atm'];
const EB_HIST_USERS = ['มนตรี ศรีสุข', 'จันทร์เพ็ญ มาลี'];
const ebHistKey = () => String(window.location.hash || '').replace(/^#\/?/, '').split('?')[0];
function ebHistSamples(key, ctx) {
  const base = new Date(String(window.DEP_OPS_TODAY || new Date().toISOString()).slice(0, 10) + 'T00:00:00');
  const p = (x) => String(x).padStart(2, '0');
  return (EB_HIST_SAMPLE[key] || []).map((s, i) => {
    const d = new Date(base); d.setDate(d.getDate() - s[0]);
    return {
      id: 'smp-' + key + '-' + i, ts: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + s[1] + ':00',
      user: EB_HIST_USERS[i % 2], action: s[2], target: s[3] === '@' ? (ctx && ctx.label) || '' : s[3], summary: s[4],
      changes: (s[5] || []).map(c => ({ field: c[0], before: c[1], after: c[2] })),
    };
  });
}
// หน้าที่เก็บประวัติรายบัญชี เรียก window.useEbHist({ acct, label, rows, only }) เพื่อบอกบัญชีที่เลือกอยู่
window.__ebHistCtx = null;
window.useEbHist = function (ctx) {
  const c = ctx || {};
  const sig = JSON.stringify([c.acct || '', c.doc || '', c.label || '', c.t || '', (c.rows || []).map(r => r.id + '|' + r.ts + '|' + r.summary)]);
  React.useEffect(() => {
    window.__ebHistCtx = { key: ebHistKey(), acct: c.acct || '', doc: c.doc ? String(c.doc) : '', label: c.label || '', rows: c.rows || null, only: !!c.only,
                           t: c.t || '', m: c.m || null, ds: c.ds || null, alt: (c.alt || []).filter(Boolean) };
    try { window.dispatchEvent(new Event('eb-hist-ctx')); } catch (e) {}
  }, [sig]);
  React.useEffect(() => () => { window.__ebHistCtx = null; try { window.dispatchEvent(new Event('eb-hist-ctx')); } catch (e) {} }, []);
};
const ebHistCtxFor = (key) => { const c = window.__ebHistCtx; return c && c.key === key ? c : null; };
const ebHistTs = (ts) => { const s = String(ts || ''); const d = s.slice(0, 10), t = s.slice(11, 16); return (window.fmt && d ? window.fmt.date(d) : d) + (t ? ' ' + t : ''); };
const ebHistMeta = (a) => ({
  create:  { label: 'สร้างข้อมูล', color: 'var(--success)', icon: 'plus' },
  update:  { label: 'แก้ไขข้อมูล', color: 'var(--primary)', icon: 'edit' },
  toggle:  { label: 'เปิด/ปิดการใช้งาน', color: 'var(--warning)', icon: 'refresh' },
  delete:  { label: 'ลบข้อมูล', color: 'var(--danger)', icon: 'trash' },
  cancel:  { label: 'ยกเลิก', color: 'var(--danger)', icon: 'close' },
  print:   { label: 'พิมพ์เอกสาร', color: 'var(--text-muted)', icon: 'print' },
  export:  { label: 'ส่งออกไฟล์', color: 'var(--text-muted)', icon: 'download' },
  approve: { label: 'อนุมัติ', color: 'var(--success)', icon: 'check' },
  reject:  { label: 'ไม่อนุมัติ', color: 'var(--danger)', icon: 'close' },
  submit:  { label: 'ส่งอนุมัติ', color: 'var(--warning)', icon: 'edit' },
  process: { label: 'ประมวลผล', color: 'var(--primary)', icon: 'refresh' },
}[a] || { label: ((window.AUDIT_ACTIONS || {})[a] || {}).label || a || 'ทำรายการ', color: 'var(--primary)', icon: 'edit' });
// ช่องที่ไม่มีค่าเดิม (ข้อมูลประกอบรายการ เช่น จำนวนเงิน / เลขที่เอกสาร) แสดงเป็น "ช่อง  ค่า" ไม่ขีดฆ่า
const ebHistNoBefore = (c) => c.before == null || String(c.before).trim() === '' || String(c.before).trim() === '—';
// ประวัติรายเอกสาร (หน้ารายละเอียด) — ตัวอย่าง: [ย้อนกี่วัน, เวลา, การกระทำ, '@', สรุป, changes]
const ebDocSamples = (ctx) => (ctx.ds || [[3, '10:00', 'create', '@', 'บันทึกรายการ']]).map((s, i) => {
  const base = new Date(String(window.DEP_OPS_TODAY || new Date().toISOString()).slice(0, 10) + 'T00:00:00');
  const d = new Date(base); d.setDate(d.getDate() - s[0]); const p = (x) => String(x).padStart(2, '0');
  return { id: 'smp-doc-' + ctx.doc + '-' + i, ts: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + s[1] + ':00',
           user: EB_HIST_USERS[i % 2], action: s[2], target: s[3] === '@' ? (ctx.label || ctx.doc) : s[3], summary: s[4],
           changes: (s[5] || []).map(c => ({ field: c[0], before: c[1], after: c[2] })) };
});
const ebHasDoc = (e, doc) => [e.target, e.summary].concat((e.changes || []).map(c => c.field + ' ' + c.before + ' ' + c.after)).join(' ').includes(doc);
function EbHistModal({ cfg, ctx, onClose, stack }) {
  const [, force] = React.useState(0);
  React.useEffect(() => { const f = () => force(x => x + 1); window.addEventListener('eb-audit', f); return () => window.removeEventListener('eb-audit', f); }, []);
  const isDoc = !!(ctx && ctx.doc);
  const mods = ((isDoc && ctx.m) || cfg.m).map(x => x.indexOf(' — ') > 0 ? x : EB_D + x);
  const modOk = (mod) => mods.some(x => x.endsWith('*') ? String(mod || '').startsWith(x.slice(0, -1)) : x === mod);
  let real = ctx && ctx.only ? [] : (window.__ebAudit || window.AUDIT_SEED || []).filter(e => modOk(e.module) && e.action !== 'view');
  if (isDoc) real = real.filter(e => [ctx.doc].concat(ctx.alt || []).some(k => k && ebHasDoc(e, String(k))));
  else if (cfg.per) real = real.filter(e => ctx && ctx.acct && (String(e.target || '') + ' ' + String(e.summary || '')).includes(ctx.acct));
  const rows = [...real, ...((ctx && ctx.rows) || []), ...(isDoc ? ebDocSamples(ctx) : ebHistSamples(cfg.key, ctx))]
    .sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
  const title = isDoc ? (ctx.t || cfg.t) : cfg.t;
  const showLabel = (cfg.per || isDoc) && ctx && ctx.label;
  return ReactDOM.createPortal(
    <>
      <div className="modal-backdrop" onClick={onClose} style={stack ? { zIndex: 1200, background: 'rgba(0,0,0,.45)' } : undefined} />
      <div className="modal-card eb-hist-modal" role="dialog" aria-modal="true"
           style={{ width: 620, maxWidth: '95vw', maxHeight: '82vh', marginTop: 32, display: 'flex', flexDirection: 'column', zIndex: stack ? 1201 : undefined }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="history" /></div>
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0 }}>{title}</h2>
            {showLabel && <div style={{ fontSize: 13, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ctx.label}</div>}
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflowY: 'auto', flex: 1 }}>
          {rows.length === 0 ? (
            <div className="empty-state">
              <div style={{ marginBottom: 4 }}><Icon name="history" size={24} /></div>
              ยังไม่มีประวัติ
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {rows.map((e, i) => {
                const m0 = ebHistMeta(e.action);
                const m = cfg.a && cfg.a[e.action] ? { ...m0, label: cfg.a[e.action] } : m0;
                return (
                  <div key={e.id || i} style={{ display: 'flex', gap: 12, padding: '10px 2px', borderBottom: i < rows.length - 1 ? '1px solid var(--divider)' : 'none' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'color-mix(in srgb, ' + m.color + ' 14%, transparent)', color: m.color, display: 'grid', placeItems: 'center' }}>
                        <Icon name={m.icon} size={14} />
                      </div>
                      {i < rows.length - 1 && <div style={{ flex: 1, width: 2, background: 'var(--divider)', marginTop: 2 }} />}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{m.label}</span>
                        {e.target && !(showLabel && e.target === ctx.label) && <span className="pill neutral">{e.target}</span>}
                        <span style={{ fontSize: 12, marginLeft: 'auto' }}>{ebHistTs(e.ts)}</span>
                      </div>
                      {e.summary && <div style={{ fontSize: 13, color: 'var(--text)', marginTop: 3 }}>{e.summary}</div>}
                      <div style={{ fontSize: 12, marginTop: 2 }}>โดย {e.user || '—'}{e.role ? ' · ' + e.role : ''}</div>
                      {e.changes && e.changes.length > 0 && (
                        <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 3 }}>
                          {e.changes.map((c, ci) => (
                            <div key={ci} style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'baseline', flexWrap: 'wrap' }}>
                              <span style={{ minWidth: 110 }}>{c.field}</span>
                              {ebHistNoBefore(c) ? (
                                <span style={{ fontWeight: 600 }}>{String(c.after == null || c.after === '' ? '—' : c.after)}</span>
                              ) : (<>
                                <span style={{ textDecoration: 'line-through', color: 'var(--text-faint)' }}>{String(c.before)}</span>
                                <Icon name="chevRight" size={11} />
                                <span style={{ fontFamily: 'var(--mono)', fontWeight: 600 }}>{String(c.after == null || c.after === '' ? '—' : c.after)}</span>
                              </>)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="ins-modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px', borderTop: '1px solid var(--divider)' }}>
          <button className="btn" onClick={onClose}>ปิด</button>
        </div>
      </div>
    </>, document.body);
}
// ── ประวัติรายรายการ (ค่าคงที่เงินฝาก) — popup เดียวกับปุ่มประวัติ · กรองตามโมดูล + รหัสรายการ ──
window.ebRecHistRows = function (module, code, name, smpText, match) {
  const mods = [].concat(module).map(m => m.indexOf(' — ') > 0 ? m : EB_D + m);
  const keys = [].concat(match || []).filter(Boolean).map(String);
  const real = (window.__ebAudit || window.AUDIT_SEED || []).filter(e => mods.indexOf(e.module) >= 0 && e.action !== 'view'
    && (String(e.target || '').split(' · ')[0].trim() === String(code) || keys.some(k => ebHasDoc(e, k))));
  const smp = { id: 'smp-rec-' + mods[0] + '-' + code, ts: '2026-01-05T09:00:00', user: EB_HIST_USERS[0], action: 'create', target: '', summary: smpText || ('สร้างรหัส ' + code + (name ? ' · ' + name : '')), changes: [] };
  return [...real, smp];
};
window.EbRecHistModal = function ({ title, module, code, name, smp, match, onClose }) {
  const cfg = { t: title, m: [].concat(module), key: '__rec', per: 'รายการ', a: { create: 'สร้างข้อมูล', toggle: 'เปิด/ปิดการใช้งาน' } };
  const ctx = { only: true, acct: String(code), label: code + (name ? ' · ' + name : ''), rows: window.ebRecHistRows(module, code, name, smp, match) };
  return <EbHistModal cfg={cfg} ctx={ctx} onClose={onClose} />;
};
window.EbRecHistBtn = function ({ title, module, code, name, smp, match }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button type="button" className="btn text sm eb-rec-hist" title="ดูประวัติการแก้ไข" aria-label="ดูประวัติการแก้ไข"
              onClick={(e) => { e.stopPropagation(); setOpen(true); }}><Icon name="history" size={15} /></button>
      {open && <window.EbRecHistModal title={title} module={module} code={code} name={name} smp={smp} match={match} onClose={() => setOpen(false)} />}
    </>
  );
};
// ปุ่มประวัติในหัว popup รายละเอียด (เอกสารที่เปิดดูอยู่) — t: หัวข้อ · m: โมดูล Audit · doc: เลขที่เอกสาร
window.EbDocHistBtn = function ({ t, m, doc, label, ds, alt, bare }) {
  const [open, setOpen] = React.useState(false);
  if (!doc) return null;
  const cfg = { t, m, key: '__doc' };
  const ctx = { doc: String(doc), label: label || String(doc), t, m, ds, alt: (alt || []).filter(Boolean) };
  return (
    <>
      <button type="button" className="btn sm" onClick={() => setOpen(true)} style={bare ? { height: 32, flex: '0 0 auto' } : { height: 32, flex: '0 0 auto', marginLeft: 'auto', marginRight: 8 }}><Icon name="history" /> ประวัติ</button>
      {open && <EbHistModal cfg={cfg} ctx={ctx} stack onClose={() => setOpen(false)} />}
    </>
  );
};
function EbHistButton({ cfg }) {
  const [open, setOpen] = React.useState(false);
  const [, force] = React.useState(0);
  React.useEffect(() => { const f = () => force(x => x + 1); window.addEventListener('eb-hist-ctx', f); return () => window.removeEventListener('eb-hist-ctx', f); }, []);
  const ctx = ebHistCtxFor(cfg.key);
  const off = !!cfg.per && !(ctx && (ctx.acct || ctx.doc));
  return (
    <>
      <button type="button" className="btn sm" data-keep-top="" disabled={off}
              title={off ? 'เลือก' + cfg.per + 'ก่อนดูประวัติ' : undefined} onClick={() => setOpen(true)}><Icon name="history" /> ประวัติ</button>
      {open && !off && <EbHistModal cfg={cfg} ctx={ctx} onClose={() => setOpen(false)} />}
    </>
  );
}
// ปุ่มหัวหน้าจอทุกปุ่มในระบบเงินฝากใช้ขนาดเดียวกัน: สูง 32 · ตัวอักษร 12 · ระยะขอบ 12
if (!document.getElementById('eb-pa-btn-style')) {
  const st = document.createElement('style');
  st.id = 'eb-pa-btn-style';
  st.textContent = ':root:root[data-sys="dep"] main[data-eb-dep] .page-actions button.btn{height:32px;min-height:32px;max-height:32px;font-size:12px;padding:0 12px;box-sizing:border-box}'
    // ปุ่มประวัติในตาราง (ค่าคงที่ / รอบโครงการ) สูง 32 เท่าปุ่มประวัติด้านบน
    + ':root:root[data-sys="dep"] main[data-eb-dep] table button.btn:is([title="ดูประวัติการแก้ไข"],[title="ประวัติการเปลี่ยนแปลงเงื่อนไข"]){height:32px;min-height:32px;max-height:32px;box-sizing:border-box}'
    // ปุ่มประวัติแบบไอคอน (เหมือนค่าคงที่สินเชื่อ J79) — ไม่มีกรอบ/พื้นหลัง ไม่มี hover · ชี้แล้วขึ้นข้อความ
    + ':root:root[data-sys="dep"] button.btn.eb-rec-hist,:root:root[data-sys="dep"] button.btn.eb-rec-hist:hover,:root:root[data-sys="dep"] button.btn.eb-rec-hist:focus{border:none!important;background:transparent!important;box-shadow:none!important;padding:0 6px!important;color:inherit!important;min-width:0!important}';
  document.head.appendChild(st);
}
const EB_IV = 'การเงินการลงทุน — ';
// ─── ระบบการลงทุน · หน้าไม่มีปุ่ม "ดู" → ปุ่มประวัติระดับหน้า · หน้ามีตาราง+ปุ่มดู → ประวัติในหน้ารายละเอียด (docSel อ่านเลขที่จากหน้าจอ)
Object.assign(window.EB_HIST_PAGES, {
  'invest/market-price': { t: 'ประวัติราคาตลาดประจำวัน', m: [EB_IV + 'ราคาตลาดประจำวัน'] },
  'invest/new':          { t: 'ประวัติการบันทึกการลงทุนใหม่', m: [EB_IV + 'บันทึกการลงทุน'] },
  'invest/import':       { t: 'ประวัติการนำเข้าการลงทุน', m: [EB_IV + 'นำเข้าการลงทุน'], auto: true },
  'invest/return':       { t: 'ประวัติการรับผลตอบแทน', m: [EB_IV + 'รับผลตอบแทน'] },
  'invest/maturity':     { t: 'ประวัติการประมวลผลวันครบกำหนด', m: [EB_IV + 'ประมวลผลครบกำหนด'] },
  'invest/sell':         { t: 'ประวัติการขายเงินลงทุนก่อนครบกำหนด', m: [EB_IV + 'ขายก่อนครบกำหนด'] },
  'invest/cashflow':     { t: 'ประวัติ Cash Flow คาดการณ์', m: [EB_IV + 'Cash Flow คาดการณ์'], auto: true },
  'invest/limit-check':  { t: 'ประวัติการตรวจสอบวงเงินลงทุน', m: [EB_IV + 'ตรวจสอบวงเงินลงทุน'], auto: true },
  'invest/portfolio':    { t: 'ประวัติรายการลงทุน', m: [EB_IV + '*'], inner: true, innerSel: '[data-screen-label="หน้ารายละเอียดรายการลงทุน"]',
                           docSel: '.lt-head-meta .mono', labSel: '.page-actions h1', ds: [[30, '10:00', 'create', '@', 'บันทึกการลงทุน'], [5, '09:30', 'update', '@', 'ปรับราคาตลาด']] },
  'invest/asset-type':   { t: 'ประวัติประเภทสินทรัพย์ลงทุน', m: [EB_IV + 'ค่าคงที่ประเภทสินทรัพย์'], inner: true, innerSel: '[data-screen-label="หน้ารายละเอียดประเภทสินทรัพย์ลงทุน"]',
                           docSel: 'h1.lt-head-title .mono', labSel: 'h1.lt-head-title', ds: [[60, '10:00', 'create', '@', 'สร้างประเภทสินทรัพย์ลงทุน']] },
  'account/voucher':     { t: 'ประวัติใบสำคัญจ่าย', m: ['บัญชี — ใบสำคัญจ่าย', 'การเงิน — อนุมัติใบสำคัญจ่าย'], inner: true, innerSel: '[data-screen-label="หน้าสร้าง/แก้ไขใบสำคัญจ่าย"]',
                           docSel: '.page-actions h1 .mono', labSel: '.page-actions h1', ds: [[3, '10:15', 'create', '@', 'สร้างใบสำคัญจ่าย'], [2, '14:00', 'approve', '@', 'อนุมัติจ่ายใบสำคัญจ่าย']] },
});
// ราคาตลาดประจำวัน — ปุ่มประวัติวางต่อจากช่อง "ราคา ณ วันที่"
window.EB_HIST_PAGES['invest/market-price'].after = '.mp-asof';
// รายการตัวอย่าง — ระบบการลงทุน
Object.assign(EB_HIST_SAMPLE, {
  'invest/market-price': [[0, '16:10', 'update', 'ราคา ณ 14/06/2569', 'บันทึกราคาตลาด 9 หลักทรัพย์'],
                          [0, '16:05', 'update', 'LB29DA · พันธบัตรรัฐบาล', 'แก้ไขราคาตลาด', [['ราคาต่อหน่วย', '1,004.3664', '1,008.4000']]],
                          [1, '16:20', 'update', 'ราคา ณ 13/06/2569', 'บันทึกราคาตลาด 9 หลักทรัพย์']],
  'invest/new':          [[2, '10:30', 'create', 'INV-2569-0016 · กองทุนส่วนบุคคล สอ.กสท. (KTAM Mandate)', 'บันทึกการลงทุนใหม่ 21,000,000.00 บาท'],
                          [9, '14:15', 'create', 'INV-2569-0015 · ตั๋วเงินคลัง รุ่น TB26909A', 'บันทึกการลงทุนใหม่ 29,685,600.00 บาท']],
  'invest/import':       [[5, '09:40', 'create', 'investments_2569-06.xlsx', 'นำเข้าไฟล์ 12 รายการ (สำเร็จ 11 · ไม่ผ่าน 1)'],
                          [33, '11:05', 'create', 'investments_2569-05.xlsx', 'นำเข้าไฟล์ 8 รายการ (สำเร็จ 8)']],
  'invest/return':       [[1, '13:20', 'create', 'INV-2569-0012 · พันธบัตรรัฐบาล LB29DA', 'รับดอกเบี้ยงวด 1/2569 จำนวน 137,500.00 บาท'],
                          [12, '10:45', 'create', 'INV-2569-0008 · กองทุนตราสารหนี้ KFAFIX-A', 'รับเงินปันผล 46,800.00 บาท']],
  'invest/maturity':     [[3, '15:00', 'process', 'ครบกำหนด มิ.ย. 2569', 'ประมวลผลครบกำหนด 2 รายการ · ต่ออายุ 1 · ไถ่ถอน 1'],
                          [34, '15:10', 'process', 'ครบกำหนด พ.ค. 2569', 'ประมวลผลครบกำหนด 1 รายการ · ไถ่ถอน 1']],
  'invest/sell':         [[4, '11:30', 'create', 'INV-2569-0007 · หุ้นสามัญ ปตท. (PTT)', 'ขายก่อนครบกำหนด 300,000 หน่วย กำไร 125,000.00 บาท']],
  'invest/cashflow':     [[2, '09:15', 'update', 'แผน Cash Flow ปี 2569', 'ตั้งค่าแผนกระแสเงินสด', [['ยอดเงินสดขั้นต่ำ', '5,000,000.00', '8,000,000.00']]],
                          [2, '09:20', 'export', 'Cash Flow คาดการณ์ ปี 2569', 'Export Excel']],
  'invest/limit-check':  [[1, '10:00', 'export', 'วงเงินลงทุน ปี 2569', 'Export รายงานตรวจสอบวงเงินลงทุน']],
});
// หน้าที่มีคอลัมน์ "ประวัติ" ในตารางแล้ว (ปุ่มจัดการ ไม่มีปุ่มดู) → ไม่แสดงปุ่มประวัติระดับหน้า
['finance/terms', 'finance/mo-receive', 'finance/chq-cancel', 'finance/chq-cancel-remit', 'invest/return', 'invest/maturity'].forEach(k => { if (window.EB_HIST_PAGES[k]) window.EB_HIST_PAGES[k].hidePage = true; });
// หน้ารายละเอียดที่ไม่ได้เรียก useEbHist — อ่านเลขที่เอกสารจากหน้าจอแล้วตั้งบริบทประวัติรายเอกสาร
window.ebHistDomCtx = function (key, main) {
  const c0 = window.__ebHistCtx;
  const fire = () => { try { window.dispatchEvent(new Event('eb-hist-ctx')); } catch (e) {} };
  const cfg = window.EB_HIST_PAGES[key];
  if (!cfg || !cfg.docSel) { if (c0 && c0.dom) { window.__ebHistCtx = null; fire(); } return; }
  const root = cfg.innerSel ? main.querySelector(cfg.innerSel) : main;
  const el = root && root.querySelector(cfg.docSel);
  const doc = el ? (el.textContent || '').trim() : '';
  if (doc) {
    if (c0 && c0.dom && c0.key === key && c0.doc === doc) return;
    const lb = cfg.labSel && root.querySelector(cfg.labSel);
    const lab = lb ? (lb.textContent || '').replace(/\s+/g, ' ').trim() : '';
    window.__ebHistCtx = { key, acct: '', doc, label: lab && lab.indexOf(doc) < 0 ? doc + ' · ' + lab : (lab || doc), rows: null, only: false,
                           t: cfg.t, m: cfg.m, ds: cfg.ds || null, alt: [], dom: true };
    fire();
  } else if (c0 && c0.dom) { window.__ebHistCtx = null; fire(); }
};
// หน้าที่มีตารางและปุ่ม "ดู" → ปุ่มประวัติอยู่ด้านในรายการเท่านั้น (หน้าตารางไม่มี)
['finance/advance','finance/advance-return','finance/bytype-both','finance/share-refund','finance/share-halfwithdraw','finance/share-debt','finance/scholarship-pay','finance/loan-disbursement','finance/voucher-approval','finance/money-order','deposit/approve','deposit/bank-file','deposit/interest-projection','deposit/interest-advance'].forEach(k => { if (window.EB_HIST_PAGES[k]) window.EB_HIST_PAGES[k].inner = true; });
['deposit/interest-projection', 'deposit/interest-advance'].forEach(k => { if (window.EB_HIST_PAGES[k]) window.EB_HIST_PAGES[k].innerSel = '[data-screen-label="หน้ารายละเอียดประมาณการดอกเบี้ยรายประเภท"]'; });
// ใส่ปุ่มในแถวหัวหน้าจอ (.page-actions) ของหน้าที่กำหนดไว้ — วางหน้าปุ่มหลักของหน้า
(function () {
  const place = () => {
    const key = ebHistKey();
    const main = document.querySelector('main');
    if (!main) return;
    if (/^(deposit|finance)\//.test(key)) main.setAttribute('data-eb-dep', ''); else main.removeAttribute('data-eb-dep');
    window.ebHistDomCtx(key, main);
    const hc = ebHistCtxFor(key);
    const cfg0 = window.EB_HIST_PAGES[key] || (hc && hc.doc && hc.m ? { t: hc.t || 'ประวัติการทำรายการ', m: hc.m } : null);
    // หน้าที่มีตาราง + ปุ่ม "ดู" (inner) — ไม่แสดงปุ่มที่หน้าตาราง แสดงเฉพาะในรายการ (มีเอกสารเปิดอยู่ / innerSel)
    const inner = (cfg0 && cfg0.hidePage) || cfg0 && cfg0.inner && !(hc && hc.doc) && !(cfg0.innerSel && main.querySelector(cfg0.innerSel));
    const cfg = cfg0 && !inner ? { ...cfg0, key } : null;
    const pa = main.querySelector((cfg0 && cfg0.paSel) || '.page-actions');
    const cur = main.querySelector('[data-eb-hist]');
    if (cur && (cur.dataset.ebHist !== key || !cfg || !pa || !pa.contains(cur))) { try { ReactDOM.unmountComponentAtNode(cur); } catch (e) {} cur.remove(); }
    if (!cfg || !pa || main.querySelector('[data-eb-hist]')) return;
    const host = document.createElement('span');
    host.setAttribute('data-eb-hist', key);
    host.style.cssText = 'display:inline-flex;align-items:center;gap:8px;flex:0 0 auto';
    // หน้าที่กำหนดตำแหน่งปุ่มเอง (data-eb-hist-slot) วางตรงนั้น · ไม่มี → วางต่อจาก spacer
    const slot = pa.querySelector('[data-eb-hist-slot]');
    const sp = pa.querySelector(':scope > .spacer');
    const aft = cfg.after && pa.querySelector(cfg.after);
    if (slot) slot.after(host);
    else if (aft) aft.after(host);
    else if (sp) sp.after(host);
    else { host.style.marginLeft = 'auto'; pa.appendChild(host); }
    ReactDOM.render(<EbHistButton cfg={cfg} />, host);
  };
  setInterval(place, 600);
  window.addEventListener('hashchange', () => setTimeout(place, 50));
  // อนุมัติจ่ายสินเชื่อ — เหลือปุ่มประวัติแบบ popup (ของหน้านี้) · ซ่อนปุ่มประวัติเดิมของฟอร์มใบคำขอกู้ (เปิดแถบด้านข้าง)
  // ใบสำคัญจ่าย — ซ่อนปุ่มประวัติเดิม (แถบด้านข้าง) ใช้ปุ่ม popup ในหน้ารายละเอียดแทน
  const EB_HIDE_NATIVE = { 'finance/loan-disbursement': 'main .lrq-topbtns button', 'account/voucher': 'main .page-actions button' };
  const hideLd = () => {
    const sel = EB_HIDE_NATIVE[ebHistKey()];
    if (!sel) return;
    document.querySelectorAll(sel).forEach(x => {
      if (/ประวัติ/.test(x.textContent || '') && !x.closest('[data-eb-hist]') && x.style.display !== 'none') x.style.display = 'none';
    });
  };
  new MutationObserver(hideLd).observe(document.body, { childList: true, subtree: true });
})();

function DepStatusDialogInner({ tone = 'confirm', icon, title, desc, wide, children, cancelLabel, okLabel, onOk, onClose, onCancel, titleStyle, descStyle }) {
  // พื้นหลังจางทั้งจอ (ดำ 45% คลุมแถบด้านบน) ทุกกรณี — เหมือน popup ยืนยัน/แจ้งผลของ J79
  const bdCls = 'modal-backdrop dep-dlg-stack-bd';
  if (tone === 'success') {
    return (
      <>
        <div className={bdCls} />
        <div className="dep-dlg success" role="dialog" aria-modal="true" style={wide ? { width: 600 } : undefined}>
          <div className="dep-dlg-ico"><Icon name={icon || 'check'} size={34} /></div>
          <h2 className="dep-dlg-t">{title}</h2>
          {desc && <div className="dep-dlg-d">{desc}</div>}
          {children && <div className="dep-dlg-body">{children}</div>}
          <div className="dep-dlg-foot" style={{ display: 'flex', justifyContent: 'center' }}>
            <button className="btn primary" onClick={onOk || onClose}>{okLabel || 'เสร็จสิ้น'}</button>
          </div>
        </div>
      </>
    );
  }
  // popup ยืนยัน / เตือน — จัดกึ่งกลางแบบเดียวกับ popup บันทึกสำเร็จ (ไอคอนวงกลมกลาง · ปุ่มคู่ด้านล่าง)
  return (
    <>
      <div className={bdCls} onClick={onClose} />
      <div className={'dep-dlg ' + tone} role="dialog" aria-modal="true" style={wide ? { width: 600 } : undefined}>
        <button className="dep-dlg-x" onClick={onClose} aria-label="ปิด"><Icon name="close" size={16} /></button>
        <div className="dep-dlg-ico"><Icon name={icon || DEP_DLG_ICON[tone] || 'info'} size={30} /></div>
        <h2 className="dep-dlg-t" style={titleStyle}>{title}</h2>
        {desc && <div className="dep-dlg-d" style={descStyle}>{desc}</div>}
        {children && <div className="dep-dlg-body">{children}</div>}
        <div className="dep-dlg-foot" style={cancelLabel === null ? { display: 'flex', justifyContent: 'center' } : undefined}>
          {cancelLabel !== null && <button className="btn" onClick={onCancel || onClose}>{cancelLabel || 'ยกเลิก'}</button>}
          <button className="btn primary" onClick={onOk || onClose}
                  style={tone === 'danger' ? { background: 'var(--danger, #cf1322)', borderColor: 'var(--danger, #cf1322)' } : (cancelLabel === null ? { minWidth: 140 } : undefined)}>
            {okLabel || 'ยืนยัน'}
          </button>
        </div>
      </div>
    </>
  );
}
window.DepStatusDialog = DepStatusDialog;

// ─── popup ยืนยัน (เรียกจากที่ไหนก็ได้) ─────────────────────────────
//  window.depAskConfirm({ title, lines:[[k,v]], okLabel, tone, onOk })
window.depAskConfirm = function (opts) {
  const o = opts || {};
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = ReactDOM.createRoot(host);
  const close = () => { root.unmount(); host.remove(); };
  root.render(<window.DepConfirmModal title={o.title} lines={o.lines} okLabel={o.okLabel} tone={o.tone}
    onOk={() => { close(); o.onOk && o.onOk(); }} onClose={close} />);
};
// (เดิม) ยืนยันก่อนปิดใช้งาน — สำรองไว้กรณีไม่มี ToggleConfirmModal · รูปแบบเดียวกันทุกเมนูค่าคงที่
//  window.depConfirmOff(isOn, name, apply, effect, title)
function DepOffConfirm({ title, name, effect, onOk, onClose }) {
  const parts = String(name || '').split(' · ');
  const short = parts.length > 1 ? parts.slice(1).join(' · ') : name;
  return (
    <>
      <div className="modal-backdrop dep-dlg-stack-bd" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 460, maxWidth: '94vw' }}>
        <div className="modal-head">
          <div className="gc-modal-ico" style={{ background: 'var(--warning-50, #fffbe6)', color: 'var(--warning, #faad14)' }}><Icon name="info" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{title || 'ปิดการใช้งาน'}</h2>
            <div className="muted" style={{ fontSize: 11 }}>{name}</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <p className="lt-confirm-text">ปิดการใช้งาน <b>“{short}”</b> — {effect || 'จะไม่แสดงเป็นตัวเลือกในการทำรายการ'}</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={onOk}><Icon name="check" /> ยืนยัน</button>
          </div>
        </div>
      </div>
    </>
  );
}
// หน้าต่างยืนยันเปิด/ปิดใช้งาน — หน้าตาเดียวกับค่าคงที่สินเชื่อ (ประเภทเงินกู้)
function DepConstConfirm({ next, blocked, title, subtitle, detail, onCancel, onConfirm }) {
  const G = '#237450';
  const tone = blocked ? { bg: '#fff1f0', fg: '#cf1322' } : next ? { bg: '#eafef2', fg: G } : { bg: '#fffbe6', fg: '#d48806' };
  const btn = (primary) => ({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, height: 38,
    border: '1px solid ' + (primary ? G : '#d9d9d9'), background: primary ? G : '#fff', borderRadius: 4, fontFamily: 'inherit',
    fontSize: 13, fontWeight: 600, color: primary ? '#fff' : 'rgba(0,0,0,.65)', cursor: 'pointer', flex: 1 });
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 940, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div role="dialog" aria-modal="true" style={{ width: 460, maxWidth: '100%', background: '#fff', borderRadius: 12, boxShadow: '0 6px 24px rgba(0,0,0,.18)', overflow: 'hidden', fontFamily: 'inherit' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '20px 20px 16px', borderBottom: '1px solid #f0f0f0' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 9999, flexShrink: 0, background: tone.bg, color: tone.fg }}>
            {next && !blocked
              ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m4 12.5 5.5 5.5L20 7" /></svg>
              : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" strokeWidth="1.8" /><path d="M12 7.5v5.5" /><path d="M12 16.3v.4" /></svg>}
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'rgba(0,0,0,.88)', lineHeight: 1.4 }}>{title}</h2>
            {subtitle && <div style={{ fontSize: 12, color: 'rgba(0,0,0,.45)', marginTop: 2 }}>{subtitle}</div>}
          </div>
          <button type="button" aria-label="ปิด" onClick={onCancel}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'rgba(0,0,0,.35)', fontSize: 18, lineHeight: 1, padding: 0, marginTop: 2 }}>×</button>
        </div>
        <p style={{ margin: 0, padding: '20px 20px 0', fontSize: 13, color: 'rgba(0,0,0,.65)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>{detail}</p>
        <div style={{ display: 'flex', gap: 10, padding: 20 }}>
          {blocked
            ? <button type="button" style={btn(false)} onClick={onCancel}>ปิด</button>
            : <>
                <button type="button" style={btn(false)} onClick={onCancel}>ยกเลิก</button>
                <button type="button" style={btn(true)} onClick={onConfirm}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m4 12.5 5.5 5.5L20 7" /></svg> ยืนยัน
                </button>
              </>}
        </div>
      </div>
    </div>
  );
}
// ยืนยันเปิด/ปิดใช้งานค่าคงที่ — รูปแบบเดียวกับค่าคงที่สินเชื่อ (Design System ToggleConfirmModal)
//  ยืนยันทั้งตอนเปิดและปิด · opts.blocked = เหตุผลที่ปิดไม่ได้ (ถูกใช้อยู่) → หน้าต่าง "ปิดใช้งานไม่ได้"
//  window.depConfirmOff(isOn, name, apply, effectOff, title, { effectOn, blocked })
window.depConfirmOff = function (isOn, name, apply, effect, title, opts) {
  const o = opts || {};
  const turningOn = !isOn;
  const blocked = !turningOn && typeof o.blocked === 'function' ? o.blocked() : (!turningOn ? o.blocked : null);
  const base = String(title || 'ปิดการใช้งาน').replace(/^(เปิด|ปิด)/, '');
  const ttl = (turningOn ? 'เปิด' : 'ปิด') + (base || 'การใช้งาน');
  const parts = String(name || '').split(' · ');
  const short = parts.length > 1 ? parts.slice(1).join(' · ') : name;
  const detail = blocked ? 'ปิดใช้งานไม่ได้ — ' + blocked
    : turningOn ? 'เปิดการใช้งาน “' + short + '” — ' + (o.effectOn || 'จะกลับมาแสดงเป็นตัวเลือกในการทำรายการ')
    : 'ปิดการใช้งาน “' + short + '” — ' + (effect || 'จะไม่แสดงเป็นตัวเลือกในการทำรายการ ข้อมูลเดิมยังคงอยู่');
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = ReactDOM.createRoot(host);
  const close = () => { root.unmount(); host.remove(); };
  const M = DepConstConfirm;
  if (!M) { if (blocked) { close(); window.alert(detail); return; } root.render(<DepOffConfirm title={ttl} name={name} effect={effect} onOk={() => { close(); apply(); }} onClose={close} />); return; }
  // ชั้นที่ 2 — แจ้งผลสำเร็จ (เหมือนค่าคงที่สินเชื่อ)
  const done = () => {
    window.__ebPopupAt = Date.now();
    const S = window.StatusModal; if (!S) { close(); return; }
    root.render(<S variant="success" title={(turningOn ? 'เปิด' : 'ปิด') + 'การใช้งานเรียบร้อยแล้ว'}
      detail={'“' + short + '” ถูก' + (turningOn ? 'เปิด' : 'ปิด') + 'ใช้งานเรียบร้อยแล้ว'} onClose={close} />);
  };
  root.render(<M next={turningOn} blocked={!!blocked} title={ttl} subtitle={name} detail={detail}
    onCancel={close} onConfirm={() => {
      if (blocked) { close(); return; }
      // ถือว่ากำลังขึ้น popup แล้วตั้งแต่ก่อนเปลี่ยนสถานะ → ข้อความแจ้งของหน้าไม่ถูกแปลงเป็น popup ซ้ำ
      window.__ebPopupAt = Date.now();
      const n0 = document.querySelectorAll('.dep-dlg.success').length;
      apply();
      // หน้ามี popup สำเร็จของตัวเองแล้ว → ปิดหน้าต่างยืนยัน ไม่ขึ้นซ้ำ
      if (document.querySelectorAll('.dep-dlg.success').length > n0) { close(); return; }
      done();
    }} />);
};
// สวิตช์เปิด/ปิดใช้งานในตารางค่าคงที่ — ขนาด/สีเดียวกับค่าคงที่สินเชื่อ (สีหลักเมื่อเปิด)
window.ConstSwitch = function ConstSwitch({ on, onClick, disabled, title }) {
  return (
    <button type="button" className={'lt-switch' + (on ? ' on' : '')} role="switch" aria-checked={!!on}
            aria-label={on ? 'ปิดใช้งาน' : 'เปิดใช้งาน'} title={title} disabled={disabled}
            style={on ? { background: 'var(--primary)' } : undefined}
            onClick={(e) => { e.stopPropagation(); onClick && onClick(e); }}>
      <span className="lt-switch-knob" />
    </button>
  );
};
// ป้ายสถานะในตารางค่าคงที่ (เหมือนสินเชื่อ)
window.ConstStatusPill = ({ on }) => (on ? <span className="pill ok">เปิดใช้งาน</span> : <span className="pill neutral">ปิดใช้งาน</span>);

// ─── popup บันทึกสำเร็จ (เรียกจากที่ไหนก็ได้) ────────────────────────
//  window.depSuccess({ title, desc, lines:[[k,v]], onPrint, printLabel, next, closeLabel, printPrimary })
window.depSuccess = function (opts) {
  const o = opts || {};
  // หน้าเรียก toast (แปลงเป็น popup อัตโนมัติ) แล้วตามด้วย depSuccess ของตัวเอง → ใช้ของหน้า ไม่ซ้อน 2 ชั้น
  const la = window.__ebLastAuto;
  if (!o._auto && la && Date.now() - la.at < 600) { try { la.close(); } catch (e) {} window.__ebLastAuto = null; }
  window.__ebPopupAt = Date.now();
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = ReactDOM.createRoot(host);
  const close = () => { try { root.unmount(); host.remove(); } catch (e) {} };
  if (o._auto) window.__ebLastAuto = { at: Date.now(), close };
  root.render(
    <>
      <div className="modal-backdrop dep-dlg-stack-bd" />
      <div className="dep-dlg success" role="dialog" aria-modal="true" style={o.lines && o.lines.length ? { width: 500 } : undefined}>
        <div className="dep-dlg-ico"><Icon name="check" size={34} /></div>
        <h2 className="dep-dlg-t">{o.title || 'บันทึกข้อมูลเรียบร้อยแล้ว'}</h2>
        {o.desc && <div className="dep-dlg-d">{o.desc}</div>}
        {o.lines && o.lines.length > 0 && (
          <div className="dep-dlg-body"><div className="dep-dlg-kv">
            {o.lines.map(([k, v], i) => <div key={i}><span>{k}</span><b>{v}</b></div>)}
          </div></div>
        )}
        {o.next && <div className="dep-dlg-d" style={{ marginTop: 10 }}><Icon name="info" size={12} /> {o.next}</div>}
        <div className="dep-dlg-foot" style={o.onPrint ? undefined : { display: 'flex', justifyContent: 'center' }}>
          {o.onPrint && o.printPrimary && <button className="btn" onClick={close}>{o.closeLabel || 'ไม่พิมพ์'}</button>}
          {o.onPrint && <button className={'btn' + (o.printPrimary ? ' primary' : '')} onClick={() => { close(); o.onPrint(); }}><Icon name="print" size={14} /> {o.printLabel || 'พิมพ์ใบรายการ'}</button>}
          {!(o.onPrint && o.printPrimary) && <button className="btn primary" onClick={close}>{o.closeLabel || 'เสร็จสิ้น'}</button>}
        </div>
      </div>
    </>
  );
};

// ─── แจ้งผลการเพิ่ม/บันทึก/แก้ไข/สร้าง/ลบ/เปิด-ปิดใช้งาน เป็น popup (เหมือน J79 ทุกเมนู) ───
//  เรียกจาก showToast กลาง: ข้อความที่ขึ้นต้นด้วยคำเหล่านี้ → popup "…เรียบร้อยแล้ว" + ปุ่ม "เสร็จสิ้น"
//  ถ้าหน้าเพิ่งขึ้น popup สำเร็จเองแล้ว (depSuccess / ยืนยันเปิด-ปิด) → ไม่แจ้งซ้ำ · งานเล็ก (ค้นหา/คัดลอก/ส่งออก) ยังเป็น toast
// หน้า auto (ยังไม่บันทึก Audit เอง) → แปลงข้อความแจ้งผลเป็นรายการประวัติ — เรียกจาก showToast กลาง (435)
window.ebAutoAudit = function (msg) {
  const key = ebHistKey(); const cfg = window.EB_HIST_PAGES[key];
  const t = String(msg == null ? '' : msg).trim();
  if (!cfg || !cfg.auto || !t) return null;
  if (/(ไม่สำเร็จ|ไม่ได้|ไม่พบ|กรุณา|ผิดพลาด|ซ้ำ|ยังไม่)/.test(t)) return null;
  const K = [
    [/^(พิมพ์|กำลังเตรียมเอกสาร|กำลังพิมพ์)/, 'print'], [/^ส่งออก/, 'export'], [/^ไม่อนุมัติ/, 'reject'], [/^อนุมัติ/, 'approve'],
    [/^(เพิ่ม|สร้าง)/, 'create'], [/^(ลบ|นำออก)/, 'delete'], [/^ยกเลิก(?!การแก้ไข|การเปลี่ยนแปลง|การเลือก)/, 'cancel'],
    [/^(แก้ไข|บันทึก|เปลี่ยน|ปรับ|อัปเดต|ลงรับ|ผ่านรายการ|ส่ง|จ่าย|โอน|รับเงิน|คืนค่า|ตรวจสอบผ่าน|ปิดรายการ)/, 'update'],
  ];
  const k = K.find(r => r[0].test(t));
  if (!k) return null;
  // ข้อความระหว่างพิมพ์ (เช่น "กำลังเตรียมเอกสาร…") → สรุปเป็นชื่องานของหน้า
  const summary = k[1] === 'print' && !/^พิมพ์/.test(t) ? cfg.t.replace(/^ประวัติการ/, '') : t;
  return { action: k[1], module: cfg.m[0], target: '', summary };
};
window.ebToastToPopup = function (msg) {
  const t = String(msg == null ? '' : msg).trim();
  if (!t || !window.depSuccess) return false;
  const tog = /^(เปิด|ปิด)(การ)?ใช้งาน/.test(t);
  // งานที่บันทึก/เปลี่ยนข้อมูลจริง (คำขึ้นต้น) → หัวข้อ popup
  const RULES = [
    [/^(เพิ่ม|สร้าง)/, 'เพิ่มข้อมูลเรียบร้อยแล้ว'],
    [/^(ลบ|นำออก)/, 'ลบข้อมูลเรียบร้อยแล้ว'],
    [/^แก้ไข/, 'บันทึกการแก้ไขเรียบร้อยแล้ว'],
    [/^บันทึก/, null],
    [/^ไม่อนุมัติ/, 'บันทึกผลไม่อนุมัติเรียบร้อยแล้ว'],
    [/^อนุมัติ/, 'อนุมัติเรียบร้อยแล้ว'],
    [/^ยกเลิก(?!การแก้ไข|การเปลี่ยนแปลง|การเลือก)/, 'ยกเลิกรายการเรียบร้อยแล้ว'],
    [/^คืนค่า/, 'คืนค่าตั้งต้นเรียบร้อยแล้ว'],
    [/^ตีกลับ/, 'ตีกลับรายการเรียบร้อยแล้ว'],
    [/^(ตรวจสอบผ่าน|ปิดรายการ)/, 'ทำรายการเรียบร้อยแล้ว'],
    [/ผ่านรายการ/, 'ทำรายการเรียบร้อยแล้ว'],
    [/^ออก(?!รายงาน|จาก)/, 'ทำรายการเรียบร้อยแล้ว'],
    [/^(ลงรับ|ลงทะเบียน|ผ่านรายการ|ส่งรายการ|ส่งคำขอ|ส่งกลับ|เปลี่ยนสถานะ|ไถ่ถอน|ปรับ|อัปเดต|รับเงิน|นำเข้า|ประมวลผล|จ่าย|โอน)/, 'ทำรายการเรียบร้อยแล้ว'],
  ];
  const rule = RULES.find(r => r[0].test(t));
  if (!rule && !tog) return false;
  if (/(ไม่สำเร็จ|ไม่ได้|ไม่พบ|กรุณา|ผิดพลาด|ก่อนบันทึก|ซ้ำ|ยังไม่)/.test(t)) return false;
  if (Date.now() - (window.__ebPopupAt || 0) < 2500 || document.querySelector('.dep-dlg')) return true;
  const title = tog ? (/^เปิด/.test(t) ? 'เปิดการใช้งานเรียบร้อยแล้ว' : 'ปิดการใช้งานเรียบร้อยแล้ว')
    : (rule[1] || (/แก้ไข/.test(t) ? 'บันทึกการแก้ไขเรียบร้อยแล้ว' : 'บันทึกข้อมูลเรียบร้อยแล้ว'));
  window.depSuccess({ title, desc: t, _auto: true });
  return true;
};

// ─── popup แจ้งข้อผิดพลาด / เตือน (มาตรฐานกลาง) ─────────────────────
//  window.depAlert({ tone: 'danger'|'warn', title, desc, lines })
window.depAlert = function (opts) {
  const o = opts || {};
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = ReactDOM.createRoot(host);
  const close = () => { root.unmount(); host.remove(); };
  root.render(
    <DepStatusDialog tone={o.tone === 'warn' ? 'warn' : 'danger'} title={o.title || 'บันทึกข้อมูลไม่สำเร็จ'} desc={o.desc}
                     cancelLabel={null} okLabel="ตกลง" onOk={close} onClose={close}>
      {o.lines && o.lines.length > 0 && (
        <div className="dep-dlg-kv">{o.lines.map(([k, v], i) => <div key={i}><span>{k}</span><b>{v}</b></div>)}</div>
      )}
    </DepStatusDialog>
  );
};

function DepConfirmModal({ title, lines, okLabel, tint, tone, icon, onOk, onClose }) {
  const all = lines || [];
  // ยอดเงินหลักของรายการ — แยกเป็นบรรทัดท้าย ตัวใหญ่ ให้ตรวจก่อนยืนยัน
  const amtIdx = all.findIndex(([k, v]) => /บาท/.test(String(v)) && /เงิน|ยอด|จำนวน/.test(String(k)));
  const rest = all.filter((_, i) => i !== amtIdx);
  const amt = amtIdx >= 0 ? all[amtIdx] : null;
  return (
    <DepStatusDialog tone={tone || 'confirm'} icon={icon} title={title} desc="กรุณาตรวจสอบข้อมูลก่อนยืนยัน"
                     okLabel={okLabel || 'ยืนยัน'} onOk={onOk} onClose={onClose}>
      <div className="dep-dlg-kv">
        {rest.map(([k, v], i) => (
          <div key={i}><span>{k}</span><b>{v}</b></div>
        ))}
        {amt && (
          <div className={'dep-dlg-amt' + (tone === 'danger' ? ' danger' : '')}>
            <span>{amt[0]}</span><b className="mono">{amt[1]}</b>
          </div>
        )}
      </div>
      <div className="dep-dlg-note">การดำเนินการนี้จะถูกบันทึกใน Audit Trail</div>
    </DepStatusDialog>
  );
}
window.DepConfirmModal = DepConfirmModal;

function DepChangeConfirm({ title, subtitle, changes, okLabel, onOk, onClose, titleStyle, descStyle }) {
  const list = changes || [];
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, 3);
  const rest = list.length - shown.length;
  const val = (v) => (v === '' || v == null ? '—' : String(v));
  return (
    <DepStatusDialog tone="confirm" title={title} desc={subtitle} titleStyle={titleStyle} descStyle={descStyle}
                     cancelLabel="กลับไปแก้ไข" okLabel={okLabel || 'ยืนยันบันทึก'} onOk={onOk} onClose={onClose}>
      {list.length === 0
        ? <div className="dep-dlg-none">ไม่มีค่าที่เปลี่ยนแปลง</div>
        : <ul className="dep-dlg-list">
            {shown.map((c, i) => (
              <li key={i}><span>{c.field}:</span> <b>{val(c.after)}</b></li>
            ))}
            {rest > 0 && (
              <li className="more"><button type="button" onClick={() => setAll(true)}>และอีก {rest} รายการ</button></li>
            )}
          </ul>}
    </DepStatusDialog>
  );
}
window.DepChangeConfirm = DepChangeConfirm;

function DepDiscardConfirm({ onKeep, onDiscard }) {
  return (
    <DepStatusDialog tone="warn" title="ทิ้งการแก้ไข?" desc="หากออกจากหน้านี้ การเปลี่ยนแปลงล่าสุดจะไม่ถูกบันทึก"
                     cancelLabel="แก้ไขต่อ" okLabel="ยกเลิก" onOk={onDiscard} onClose={onKeep} />
  );
}
window.DepDiscardConfirm = DepDiscardConfirm;

// เงื่อนไขล็อกบัญชีไม่เคลื่อนไหว — ตามค่าคงที่ประเภทเงินฝาก (แท็บข้อมูลหลัก)
window.depDormantRule = (typeCode) => {
  let rec = null;
  try { rec = (window.datLoad ? window.datLoad() : []).find(r => r.code === typeCode); } catch (e) {}
  const s = (rec && rec.settings) || {};
  const on = s.dormantLock !== false;
  const years = Number(s.dormantYears == null ? 2 : s.dormantYears) || 2;
  return { on, years, days: years * 365 };
};
// คำขออนุมัติถอนเงินเกินวงเงิน — หัวหน้าอนุมัติที่เมนู "อนุมัติทำรายการ"
window.DEP_WD_APV_LIMIT = 2000000;
window.dpcWdReqLoad = () => { try { return JSON.parse(localStorage.getItem('dep_wd_requests') || '[]'); } catch (e) { return []; } };
window.dpcWdReqSave = (l) => { try { localStorage.setItem('dep_wd_requests', JSON.stringify(l)); } catch (e) {} };
// คำขอปลดล็อกบัญชี — หัวหน้าอนุมัติที่เมนู "อนุมัติทำรายการ"
// ตัวอย่างคำขอปลดล็อกที่รออนุมัติ (เติมครั้งเดียว)
const DPC_UNLOCK_SEED = [
  { id: 'UL-2569-06-0031', accNo: '001-2-41027-5', name: 'ประภาพร ศรีสุข', member: '41027', lastMove: '2023-11-14', idleDays: 948,
    reason: 'สมาชิกยืนยันตัวตนพร้อมบัตรประชาชนที่เคาน์เตอร์ ต้องการถอนเงิน', reqBy: 'จันทร์เพ็ญ มาลี', reqTerm: 'POS-01 (เคาน์เตอร์ 1)',
    reqDate: '14/06/2569 09:48', date: 'seed', status: 'pending' },
  { id: 'UL-2569-06-0032', accNo: '002-5-36618-2', name: 'วิชัย เรืองศรี', member: '36618', lastMove: '2022-08-02', idleDays: 1416,
    reason: 'ทายาทยื่นเอกสารขอปิดบัญชี', reqBy: 'ปิยะพร ทองแท้', reqTerm: 'POS-02 (เคาน์เตอร์ 2)',
    reqDate: '14/06/2569 10:22', date: 'seed', status: 'pending' },
];
window.dpcUnlockReqLoad = () => {
  try {
    const s = localStorage.getItem('dep_unlock_requests');
    if (s) return JSON.parse(s);
    const seeded = DPC_UNLOCK_SEED.map(r => ({ ...r }));
    localStorage.setItem('dep_unlock_requests', JSON.stringify(seeded));
    return seeded;
  } catch (e) { return DPC_UNLOCK_SEED.map(r => ({ ...r })); }
};
window.dpcUnlockReqSave = (l) => { try { localStorage.setItem('dep_unlock_requests', JSON.stringify(l)); } catch (e) {} };

function DpcUnlockModal({ acc, lastMove, idleDays, onClose, onUnlock }) {
  const [reason, setReason] = useState('');
  const ok = reason.trim();
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" style={{ width: 560, maxWidth: '94vw', padding: 0 }}>
        <div className="modal-head">
          <span className="modal-warnico"><Icon name="unlock" size={17} /></span>
          <div>
            <h2>ขอปลดล็อกบัญชีไม่เคลื่อนไหว</h2>
            <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>ส่งคำขอให้หัวหน้าอนุมัติ</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" size={14} /></button>
        </div>
        <div className="modal-body">
          <div className="dpc-unlock-acc">
            <div><span className="k">เลขที่บัญชี</span><span className="v mono">{acc.accNo}</span></div>
            <div><span className="k">ชื่อสมาชิก</span><span className="v">{acc.member} · {acc.name}</span></div>
            <div><span className="k">เคลื่อนไหวล่าสุด</span><span className="v mono" style={{ color: 'var(--danger)' }}>{fmt.date(lastMove)}</span></div>
            <div><span className="k">ไม่เคลื่อนไหว</span><span className="v mono" style={{ color: 'var(--danger)' }}>{Math.floor(idleDays / 365)} ปี {Math.floor((idleDays % 365) / 30)} เดือน</span></div>
          </div>
          <div className="dat-grid" style={{ padding: 0, marginTop: 14 }}>
            <DatFieldLite label="เหตุผลการปลดล็อก" span={2} required>
              <input className="cfg-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="เช่น สมาชิกยืนยันตัวตนพร้อมบัตรประชาชนที่เคาน์เตอร์" />
            </DatFieldLite>
          </div>
          <div className="dat-warn" style={{ marginTop: 12 }}>
            <Icon name="info" size={14} />
            <span>คำขอจะส่งให้หัวหน้าอนุมัติที่เมนู <b>อนุมัติทำรายการ</b> — เมื่ออนุมัติแล้วจึงทำรายการได้ <b>ภายในวันทำการนี้</b> และบันทึกลง Audit Trail</span>
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>ยกเลิก</button>
          <button className="btn primary" disabled={!ok} onClick={() => onUnlock({ reason: reason.trim() })}>
            <Icon name="unlock" /> ส่งคำขอปลดล็อก
          </button>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  กฎคำนวณจากค่าคงที่ประเภทเงินฝาก (ข้อ 1–6)
//  1 คงเหลือขั้นต่ำ · 2 เงินฝากมีระยะเวลา · 3 ค่าปรับก่อนกำหนด ·
//  4 ดอกเบี้ยถึงวันปิด · 5 ภาษี ณ ที่จ่าย · 6 ค่าปรับถอนเกินครั้ง / ค่าธรรมเนียมปิดบัญชี
//  ถ้าหาประเภทบัญชีในค่าคงที่ไม่เจอ → ใช้วิธีเดิม (กันหน้าพัง)
// ════════════════════════════════════════════════════════════════════
const DPC_TAX_DEF = { all: { m: 'fixed', r: 15 }, regular: { m: 'exempt', r: 0 }, associate: { m: 'exempt', r: 0 },
                      'ext-person': { m: 'fixed', r: 15 }, 'ext-juristic': { m: 'fixed', r: 1 } };
const DPC_REF_GROUP = { saving: 'saving', special: 'special', fixed: 'fixed' };
const dpcR2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const dpcDaysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const dpcUnitDays = (n, u) => { n = Number(n) || 0; return u === 'year' ? n * 365 : u === 'month' ? n * 30.4375 : n; };
const dpcAddMonths = (iso, n) => { const d = new Date(iso); d.setMonth(d.getMonth() + (Number(n) || 0)); return d.toISOString().slice(0, 10); };
const dpcMtNorm = (v) => (/^associate/.test(v || '') ? 'associate' : (DPC_TAX_DEF[v] ? v : 'all'));
function dpcTypeList() { try { return window.datLoad ? window.datLoad() : []; } catch (e) { return []; } }
function dpcIntTables() { try { return window.depIntTables ? window.depIntTables() : []; } catch (e) { return []; } }
// ประเภทสมาชิกของบัญชี (ใช้เลือกแถวอัตรา/ภาษีในแท็บอัตรา Int./Div.)
function dpcMemberType(cur) {
  if (cur.memberType) return dpcMtNorm(cur.memberType);
  const juristic = cur.ownerKind === 'juristic' || cur.openerType === 'juristic' || /^L\d/i.test(String(cur.member || ''));
  return juristic ? 'ext-juristic' : 'regular';
}
// ตารางอัตราที่ชื่อตรงกับประเภทเงินฝาก (เหมือนค่าตั้งต้นในแท็บอัตรา Int./Div.)
function dpcNameTable(rec, tables) {
  const live = tables.filter(x => x.enabled && (x.rows || []).length);
  const bare = (t) => t.name.replace(new RegExp('^' + t.code + '-'), '').trim();
  const recName = String(rec.name || '').replace(/^เงินฝาก/, '').trim();
  return live.find(t => bare(t) === recName)
    || live.filter(t => recName.includes(bare(t))).sort((x, y) => bare(y).length - bare(x).length)[0]
    || live.find(t => bare(t).includes(recName)) || live[0] || null;
}
// อัตราขั้นบันไดตามยอดเงิน ณ วันที่
function dpcTierRate(tb, bal, date, mt) {
  const rows = (tb.rows || []).filter(r => (!r.effectiveDate || r.effectiveDate <= date) && (!r.endDate || r.endDate >= date)
    && (!r.memberType || r.memberType === 'all' || dpcMtNorm(r.memberType) === mt));
  // หลายชุดมีผลพร้อมกัน (เช่น โปรโมชันทับอัตราปกติ) → ใช้ชุดที่วันที่มีผลล่าสุด
  const last = rows.reduce((m, r) => (r.effectiveDate || '') > m ? (r.effectiveDate || '') : m, '');
  const hit = rows.filter(r => (r.effectiveDate || '') === last && bal >= Number(r.balFrom || 0) && (r.balTo == null || r.balTo === '' || bal <= Number(r.balTo)))
    .sort((a, b) => Number(b.balFrom || 0) - Number(a.balFrom || 0))[0];
  return hit ? Number(hit.rate) : null;
}
// ตารางอัตราที่ประเภทเงินฝากใช้ (ตามประเภทสมาชิก) — ใช้ในหน้าเปลี่ยนแปลงอัตราดอกเบี้ย
window.dpcRateTableOf = function (rec, mt) {
  const tables = dpcIntTables();
  const rows = (rec && rec.rateTiers) || [];
  if (rows.some(r => r.rateTable)) {
    const m = dpcMtNorm(mt || 'all');
    const row = rows.find(r => r.rateTable && dpcMtNorm(r.memberType) === m) || rows.find(r => r.rateTable && dpcMtNorm(r.memberType) === 'all') || rows.find(r => r.rateTable);
    return tables.find(t => t.code === row.rateTable && t.enabled !== false) || null;
  }
  return rec ? dpcNameTable(rec, tables) : null;
};
// อัตราดอกเบี้ย + ฐานวัน + ภาษี ของประเภทบัญชี
function dpcRateOf(rec, cur, date, mt, tables) {
  const s = rec.settings || {};
  const rows = rec.rateTiers || [];
  const isNew = rows.some(r => r.rateTable);
  const row = isNew ? (rows.find(r => dpcMtNorm(r.memberType) === mt) || rows.find(r => dpcMtNorm(r.memberType) === 'all') || rows[0]) : null;
  // ตารางอัตราที่ปิดใช้งาน → ไม่ใช้ (ใช้อัตราของประเภทเงินฝากแทน — เหมือนหน้าเปิดบัญชี)
  const tb = isNew ? (tables.find(t => t.code === row.rateTable && t.enabled !== false) || null) : dpcNameTable(rec, tables);
  let rate = tb ? dpcTierRate(tb, cur.balance, date, mt) : null;
  let src = tb ? 'ตาราง ' + tb.code : '';
  if (rate == null && row && row.rate !== '' && row.rate != null) { rate = Number(row.rate); src = 'ประเภทเงินฝาก'; }
  if (rate == null && !isNew && rows.length) {
    const eff = rows.filter(r => !r.effectiveDate || r.effectiveDate <= date);
    const last = eff.reduce((m, r) => (r.effectiveDate || '') > m ? r.effectiveDate : m, '');
    const hit = eff.filter(r => (r.effectiveDate || '') === last && cur.balance >= Number(r.balFrom || 0))
      .sort((a, b) => Number(b.balFrom || 0) - Number(a.balFrom || 0))[0];
    if (hit) { rate = Number(hit.rate); src = 'ประเภทเงินฝาก'; }
  }
  if (rate == null) { rate = Number(cur.rate) || 0; src = 'บัญชี'; }
  if (s.intGiveOn === false) { rate = 0; src = 'ประเภทนี้ไม่ให้ดอกเบี้ย'; }
  const def = DPC_TAX_DEF[mt] || DPC_TAX_DEF.all;
  const tMode = row && row.taxMode ? (row.taxMode === 'wht' ? 'fixed' : row.taxMode) : def.m;
  const tRate = row && row.taxRate != null && row.taxRate !== '' ? Number(row.taxRate) : def.r;
  return { rate, src, dayBase: Number(row && row.dayBase) || 365, taxRate: tMode === 'exempt' ? 0 : tRate };
}
// ── อายัดบัญชี (จากหน้าอายัดบัญชี) — คำขอที่ยังรออนุมัติยังไม่มีผล (ใช้สถานะก่อนหน้า)
window.dpcFreezeInfo = function (accNo) {
  let m = {};
  try { m = JSON.parse(localStorage.getItem('dep_freezes') || '{}'); } catch (e) {}
  const e = m[accNo];
  if (!e) return { eff: null, pending: null, releasePending: false };
  const isPend = e.approveStatus === 'pending';
  return { eff: isPend ? (e.prev || null) : e, pending: isPend ? e : null, releasePending: !!e.releasePending };
};
window.dpcFreezeOf = (accNo) => window.dpcFreezeInfo(accNo).eff;
// ข้อจำกัดตามประเภทรายการอายัด — in: ห้ามรับเงินเข้า · out: ห้ามถอน/โอนออก · close: ห้ามปิดบัญชี · amt: วงเงินที่กันไว้
//  1 อายัดจำนวนเงิน · 2 อายัดการเคลื่อนไหว · 3 อายัดรอปิดบัญชี · 4 ห้ามถอน/ปิดบัญชี · 5 ห้ามฝากเงิน
window.dpcFreezeRule = function (frz, balance) {
  if (!frz) return { in: false, out: false, close: false, amt: 0 };
  const t = String(frz.type);
  return { in: ['2', '5'].includes(t), out: ['2', '3', '4'].includes(t), close: ['1', '2', '4'].includes(t),
           amt: t === '1' ? (Number(frz.amount) || Number(balance) || 0) : 0 };
};
window.dpcFreezeText = function (frz, balance) {
  const r = window.dpcFreezeRule(frz, balance);
  return [r.in && 'ห้ามฝาก', r.out && 'ห้ามถอน/โอนออก', r.close && 'ห้ามปิดบัญชี'].filter(Boolean).join(' / ');
};
// รหัสรายการของหน้าเคาน์เตอร์ — โอนระหว่างบัญชีไม่รวม "โอนชำระหนี้เงินกู้" และ "โอนซื้อหุ้น"
const dpcCounterCodes = (t) => {
  const l = (window.dpcCodesFor ? window.dpcCodesFor(t) : (window.DPC_TXN_CODES || {})[t]) || [];
  return t === 'transfer' ? l.filter(c => !/^(TRL|TRS)$/i.test(c.code || '') && !/ชำระหนี้|ซื้อหุ้น/.test(c.label || '')) : l;
};
// ธนาคาร / ประเภทเช็ค (+วันรอเรียกเก็บ) จากค่าคงที่ — ตารางเช็คแบบเดียวกับหน้าเปิดบัญชีเงินฝาก
const dpcConst = (k) => { try { return window.depConstList ? window.depConstList(k) : []; } catch (e) { return []; } };
const dpcChqBanks = () => {
  let l = dpcConst('bank').map(b => b.name).filter(Boolean);
  if (!l.length && window.depBankLoad) l = window.depBankLoad().filter(b => b.enabled !== false).map(b => b.name);
  return l.length ? l : (window.DEP_BANKS || []);
};
// จำนวนวันผ่านเช็ค (วันรอเรียกเก็บ) — ค่ากลางจาก ข้อกำหนดระบบเงินฝาก › เช็คและการรับฝาก–ถอน
window.depChqClearDays = () => { try { const c = window.depSysCfg ? window.depSysCfg() : {}; const n = Number(c.checkClearDays); return isFinite(n) && n >= 0 ? n : 1; } catch (e) { return 1; } };
// รวมกฎทั้งหมดของบัญชี ณ วันทำรายการ
window.dpcRules = function (cur, ctx) {
  const { type, date, amt, moves } = ctx;
  const list = dpcTypeList();
  const rec = list.find(r => r.code === cur.typeCode);
  if (!rec) return null;
  const s = rec.settings || {};
  const tables = dpcIntTables();
  const mt = dpcMemberType(cur);
  // 1) คงเหลือขั้นต่ำหลังถอน
  const minBal = Number(s.minBalance) || 0;
  // 2) เงินฝากมีระยะเวลา + วันครบกำหนด
  const isTerm = !!s.hasTerm;
  const startDate = (s.depAgeRef === 'open' ? cur.openDate : (cur.principalDate || cur.openDate)) || date;
  const maturity = cur.maturityDate || (isTerm && Number(s.termMonths) ? dpcAddMonths(startDate, s.termMonths) : null);
  const notMatured = isTerm && !!maturity && maturity > date;
  // แถวเงื่อนไขถอนก่อนกำหนด ตามอายุเงินฝากจริง
  const ageDays = Math.max(0, dpcDaysBetween(startDate, date));
  const ew = notMatured ? ((rec.earlyWithdraw || []).map(r => ({ ...r, _d: dpcUnitDays(r.ageLessThan, r.unit) }))
    .filter(r => r._d > 0 && ageDays < r._d).sort((a, b) => a._d - b._d)[0] || null) : null;
  // 4) อัตราดอกเบี้ย (+ อัตราอ้างอิงเมื่อถอนก่อนกำหนด)
  let ri = dpcRateOf(rec, cur, date, mt, tables);
  let intOn = true, intNote = '';
  if (notMatured && ew) {
    if (ew.intCond === 'none') { intOn = false; intNote = 'ถอนก่อนกำหนด อายุฝากน้อยกว่า ' + ew.ageLessThan + ' ' + (ew.unit === 'year' ? 'ปี' : ew.unit === 'day' ? 'วัน' : 'เดือน') + ' — ไม่ได้ดอกเบี้ย'; }
    else if (ew.rateType && ew.rateType !== '-') {
      const ref = list.find(r => r.settings && r.settings.depGroup === DPC_REF_GROUP[ew.rateType]);
      if (ref) { const rr = dpcRateOf(ref, cur, date, mt, tables); ri = { ...ri, rate: rr.rate, src: 'อัตรา' + ref.name + ' (ถอนก่อนกำหนด)' }; }
    }
  } else if (notMatured && s.earlyWithdrawIntOn === false) { intOn = false; intNote = 'ถอนก่อนกำหนด — ไม่ได้ดอกเบี้ย'; }
  // อัตราพิเศษตามโครงการประเภทเงินฝาก — บวกเพิ่มเมื่อบัญชีเปิดในโครงการที่มีอัตราพิเศษ (ยกเว้นถอนก่อนกำหนด)
  const bonus = cur.projectCode && Number(cur.rateBonus) > 0 && s.intGiveOn !== false && !(notMatured && ew) ? Number(cur.rateBonus) : 0;
  if (bonus) ri = { ...ri, rate: ri.rate + bonus, src: ri.src + ' + โครงการ ' + (cur.projectName || cur.projectCode) };
  // 5) ภาษี ณ ที่จ่าย
  let taxRate = notMatured && ew ? (ew.tax ? Number(ew.taxRate == null || ew.taxRate === '' ? 15 : ew.taxRate) : 0) : ri.taxRate;
  if (cur.taxMode === 'exempt') taxRate = 0;            // ยกเว้นภาษีเฉพาะบัญชี
  else if (cur.taxMode === 'fixed') taxRate = 15;       // ค่าเดิม — อัตราคงที่ 15%
  // 3) ค่าปรับถอน/ปิดก่อนกำหนด
  const penaltyOn = notMatured && (ew ? !!ew.penalty : !!s.earlyCloseePenaltyOn);
  const penPct = Number(s.earlyPenaltyRate) || Number(s.earlyClosePercent) || 0;
  const penAmt = Number(s.earlyPenaltyAmount) || 0;
  const penBase = type === 'close' ? cur.balance : amt;
  const penalty = penaltyOn && (type === 'withdraw' || type === 'close') ? dpcR2(penPct > 0 ? penBase * penPct / 100 : penAmt) : 0;
  const penText = penaltyOn ? (penPct > 0 ? fmt.money(penPct, 2) + '% ของยอด' : fmt.money(penAmt, 2) + ' บาท') : '';
  // 6) ค่าปรับถอนเกินจำนวนครั้ง
  let overFee = 0, wdUsed = null, wdMax = 0;
  if (type === 'withdraw' && s.wdCountLimit && Number(s.wdCountMax) > 0) {
    wdMax = Number(s.wdCountMax);
    const within = Number(s.wdCountWithin) || 1, unit = s.wdCountWithinUnit || 'month';
    const skip = new Set(s.nonCountTxns || []);
    const codeOf = (m) => (String(m.label || '').match(/^([A-Z]{2,4})\s/) || [])[1] || m.code;
    const inWin = (d) => {
      if (!d || d > date) return false;
      if (within === 1 && unit === 'month') return d.slice(0, 7) === date.slice(0, 7);
      if (within === 1 && unit === 'year') return d.slice(0, 4) === date.slice(0, 4);
      return dpcDaysBetween(d, date) < dpcUnitDays(within, unit);
    };
    wdUsed = (moves || []).filter(m => m.dc === '−' && inWin(m.date)).map(codeOf)
      .filter(c => !skip.has(c) && !/^(TR|CL)/.test(String(c))).length;
    if (s.overWdPenaltyOn && amt > 0 && wdUsed >= wdMax) {
      const base = s.overWdBase === 'balance' ? cur.balance : amt;
      const cond = Number(s.overWdRangeCond) || 0;
      if (!(cond > 0 && base > cond)) overFee = dpcR2(Math.max(base * (Number(s.overWdPercent) || 0) / 100, Number(s.overWdMinFee) || 0));
    }
  }
  // 6) ค่าธรรมเนียมปิดบัญชี
  const closeFee = type === 'close' && s.closeFeeOn ? dpcR2(s.closeFee) : 0;
  return { rec, bonus, minBal, isTerm, maturity, notMatured, ew, rate: ri.rate, rateSrc: ri.src, dayBase: ri.dayBase,
    intOn, intNote, taxRate, penalty, penaltyOn, penText, overFee, wdUsed, wdMax, closeFee };
};

function DepCounterPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [accounts, setAccounts] = useState(window.depTxnLoadAccounts);
  const [ledger, setLedger] = useState(window.depTxnLoadLedger);
  const [unlocks, setUnlocks] = useState(window.dpcUnlocksLoad);

  const [type, setType] = useState('deposit');
  const [code, setCode] = useState('DCA');
  const [date, setDate] = useState(window.dpcToday());
  const [acc, setAcc] = useState(null);
  window.useEbHist && window.useEbHist({ acct: acc && acc.accNo, label: acc ? acc.accNo + ' · ' + (acc.name || '') : '' });
  const [dst, setDst] = useState(null);
  const [amount, setAmount] = useState('');
  const [fee, setFee] = useState('');
  const [channel, setChannel] = useState('book');
  const [bookBal, setBookBal] = useState('');
  const [ref, setRef] = useState('');
  const [srcBank, setSrcBank] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [reason, setReason] = useState('');
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [slip, setSlip] = useState(null);
  const [printSlip, setPrintSlip] = useState(true);
  const dpcPrinters = window.DEP_PRINTERS_LIST || [];
  const [printer, setPrinter] = useState(() => { try { return localStorage.getItem('dep_counter_printer') || dpcPrinters[0] || ''; } catch (e) { return dpcPrinters[0] || ''; } });
  const pickPrinter = (v) => { setPrinter(v); try { localStorage.setItem('dep_counter_printer', v); } catch (e) {} };
  const [aml, setAml] = useState(false);
  const [condText, setCondText] = useState('');
  const [wdPicked, setWdPicked] = useState([]);    // ชื่อที่ติ๊กจากเงื่อนไข
  const [wdManual, setWdManual] = useState([]);    // [{ id, name, cid }] เพิ่มเอง
  const [wdOk, setWdOk] = useState(false);          // ยืนยันเงื่อนไข + ผู้มาถอนถูกต้อง → ล็อก
  const [wdEditCond, setWdEditCond] = useState(false); // เปิดแก้ข้อความเงื่อนไข (เฉพาะรายการนี้)
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [chqRows, setChqRows] = useState([]);

  const codes = dpcCounterCodes(type);
  const cd = codes.find(c => c.code === code) || codes[0];
  const cur = acc ? accounts.find(a => a.accNo === acc.accNo) || acc : null;
  const curDst = dst ? accounts.find(a => a.accNo === dst.accNo) || dst : null;
  const accType = cur ? (window.DEP_ACCTYPE_SEED || []).find(t => t.code === cur.typeCode) : null;
  const condOriginal = React.useMemo(() => {
    if (!cur) return '';
    // เงื่อนไขการถอนที่บันทึกตอนเปิดบัญชี + ผู้ฝากร่วม
    const saved = cur.withdrawCond || cur.withdrawCondText;
    const jn = (cur.joints || []).filter(j => j && (j.name || j.ref)).map(j => (j.ref ? j.ref + ' ' : '') + (j.name || ''));
    if (saved) return jn.length && !jn.every(n => saved.includes(n.trim())) ? saved + '\nผู้ฝากร่วม: ' + jn.join(', ') : saved;
    if (jn.length) return [cur.name, 'ผู้ฝากร่วม: ' + jn.join(', ')].join('\n');
    const m = (window.MEMBERS_LIST || []).find(x => x.code === cur.member);
    const ph = cur.contactPhone || (m && (m.mobile || m.phone)) || '';
    return [cur.name, ph ? 'โทร ' + ph : ''].filter(Boolean).join(' · ');
  }, [cur && cur.accNo]);
  React.useEffect(() => { setCondText(condOriginal); }, [condOriginal]);
  const amtNum = Number(amount) || 0;
  const feeNum = Number(fee) || 0;
  // ฝาก/ถอนตั้งแต่ 2,000,000 บาท — ต้องรายงาน ปปง. (ติ๊กให้อัตโนมัติ และเอาออกไม่ได้)
  const AML_LIMIT = 2000000;
  const amlForced = (type === 'deposit' || type === 'withdraw') && amtNum >= AML_LIMIT;
  React.useEffect(() => { if (amlForced) setAml(true); }, [amlForced]);

  const moves = cur ? window.dpcMoves(cur.accNo, ledger) : [];
  const lastMove = cur ? window.dpcLastMove(cur.accNo, ledger) : null;
  const idleDays = cur ? window.dpcIdleDays(lastMove) : 0;
  const dRule = cur ? window.depDormantRule(cur.typeCode) : { on: false, years: 2, days: 730 };
  const dormant = cur && dRule.on && idleDays > dRule.days;
  const unlock = cur ? unlocks[cur.accNo] : null;
  const unlockedToday = unlock && unlock.date === window.dpcToday();
  const locked = dormant && !unlockedToday;

  // ── คำนวณตามประเภทรายการ ──
  // กฎจากค่าคงที่ประเภทเงินฝาก (ไม่พบประเภท → ใช้วิธีเดิม)
  const rule = cur ? window.dpcRules(cur, { type, date, amt: amtNum, moves }) : null;
  const minBal = rule ? rule.minBal : (accType?.cond?.minBalance || 0);
  const isFixed = rule ? rule.isTerm : !!(cur && window.depIsFixedType(cur.typeCode));
  const maturityDate = rule ? rule.maturity : (cur && cur.maturityDate);
  const notMatured = rule ? rule.notMatured : !!(cur && isFixed && cur.maturityDate && cur.maturityDate > date);
  const frzInfo = cur ? window.dpcFreezeInfo(cur.accNo) : { eff: null, pending: null, releasePending: false };
  const frz = frzInfo.eff;
  const frzR = window.dpcFreezeRule(frz, cur ? cur.balance : 0);
  const withdrawable = cur ? (frzR.out ? 0 : Math.max(0, cur.balance - minBal - frzR.amt)) : 0;
  const intRate = rule ? rule.rate : (cur ? Number(cur.rate) || 0 : 0);
  const dayBase = rule ? rule.dayBase : 365;
  const accrued = useMemo(() => {
    if (!cur || (rule && !rule.intOn)) return 0;
    const d = new Date(date), y0 = new Date(d.getFullYear(), 0, 1);
    const days = Math.max(0, Math.round((d - y0) / 86400000));
    return Math.round(cur.balance * (intRate / 100) * days / dayBase * 100) / 100;
  }, [cur, date, intRate, dayBase, rule && rule.intOn]);
  const intAccum = cur ? Math.round((cur.accrued || 0) * 100) / 100 : 0;
  const intTotal = Math.round((intAccum + accrued) * 100) / 100;
  const taxRate = rule ? rule.taxRate : (isFixed ? 15 : 0);
  const wht = type === 'close' && taxRate > 0 ? Math.round(accrued * taxRate / 100 * 100) / 100 : 0;
  const penalty = rule ? rule.penalty : ((type === 'withdraw' || type === 'close') && notMatured ? Math.round((type === 'close' ? cur.balance : amtNum) * 0.005 * 100) / 100 : 0);
  const penText = rule ? rule.penText : '0.50% ของยอด';
  // ค่าปรับถอนเกินครั้ง + ค่าธรรมเนียมปิดบัญชี (คิดอัตโนมัติจากค่าคงที่ — แยกจากช่องค่าธรรมเนียมที่กรอกเอง)
  const overFee = rule ? rule.overFee : 0;
  const closeFee = rule ? rule.closeFee : 0;
  const sysFee = overFee + closeFee;

  const net = !cur ? 0
    : type === 'deposit' ? amtNum - feeNum
    : type === 'close' ? cur.balance + accrued - wht - penalty - feeNum - sysFee
    : -(amtNum + feeNum + penalty + sysFee);
  const newBal = !cur ? 0 : type === 'close' ? 0 : cur.balance + (type === 'deposit' ? amtNum - feeNum : -(amtNum + feeNum + penalty + sysFee));

  // ── ผู้มาถอน (บัญชีนิติบุคคล) ──
  const isJuristic = !!cur && (cur.ownerKind === 'juristic' || cur.openerType === 'juristic' || /^L\d/i.test(String(cur.member || '')));
  const isOutflow = type !== 'deposit';
  const needWd = isJuristic && isOutflow;
  // ดึงรายชื่อจากเงื่อนไขการถอน — รองรับทั้ง 1 ชื่อต่อบรรทัด, คั่นด้วย , / และ, มีหรือไม่มีคำนำหน้า
  const WD_RULE = /(ใน|คน|ลงนาม|ลายมือ|ถอน|ต้อง|เงื่อนไข|ร่วมกัน|อย่างน้อย|ทุกคน|ผู้มีอำนาจ|บริษัท|ห้าง|จำกัด|มูลนิธิ|สมาคม)/;
  const wdCandidates = React.useMemo(() => {
    const seen = new Set();
    const txt = String(condText || '');
    // 1) ชื่อที่มีคำนำหน้า — หาได้ทุกตำแหน่งในข้อความ แม้ไม่มีตัวคั่น หรืออยู่กลางประโยค
    const TITLE = '(?:นางสาว|นาง|นาย|น\\.ส\\.|ดร\\.|คุณ|ว่าที่\\s*ร\\.ต\\.|Mr\\.?|Mrs\\.?|Ms\\.?)';
    const re = new RegExp(TITLE + '\\s*[ก-๙A-Za-z.]+(?:\\s+(?!' + TITLE + ')[ก-๙A-Za-z.]+)?', 'g');
    const titled = (txt.match(re) || []).map(s => s.replace(/\s+/g, ' ').trim());
    // 2) ชื่อไม่มีคำนำหน้า — แยกตามบรรทัด / ตัวคั่น
    const plain = txt
      .split(/\n+|,|，|;|:|：|\/|\||、|\s+และ\s*|\s+หรือ\s+/)
      .map(s => s.trim()
        .replace(/^((คนที่|ลำดับที่)\s*[0-9๐-๙]+\s*[.)]?|[0-9๐-๙]+[.)]|[-•*·])\s*/, '')
        .replace(/\s*(·|\(|โทร|เบอร์|ตำแหน่ง|[0-9๐-๙]{3,}).*$/, '')
        .replace(/[\s:：-]+$/, '').trim())
      .filter(s => {
        if (!s) return false;
        if (/^(นาย|นาง|นางสาว|น\.ส\.|ดร\.|Mr\.?|Mrs\.?|Ms\.?)\s*\S/.test(s)) return true;
        // ไม่มีคำนำหน้า: ต้องเป็นชื่อ–นามสกุล 2–3 คำ และไม่ใช่ประโยคกฎ
        const words = s.split(/\s+/);
        return words.length >= 2 && words.length <= 3 && !WD_RULE.test(s) && /[ก-๙A-Za-z]/.test(s);
      })
      ;
    return [...titled, ...plain]
      .filter(s => !titled.some(t => t !== s && (t.includes(s) || s.includes(t))) || titled.includes(s))
      .filter(s => (seen.has(s) ? false : (seen.add(s), true)));
  }, [condText]);
  const wdRuleLines = React.useMemo(() => String(condText || '').split(/\n+/).map(s => s.trim()).filter(Boolean)
    .filter(s => WD_RULE.test(s) && !wdCandidates.some(n => s.replace(/^([0-9๐-๙]+[.)]|[-•*·])\s*/, '').startsWith(n))), [condText, wdCandidates]);
  const wdMin = React.useMemo(() => {
    const m = String(condText || '').match(/([0-9๐-๙]+)\s*(?:คน)?\s*ใน\s*([0-9๐-๙]+)/);
    const th = (x) => Number(String(x).replace(/[๐-๙]/g, d => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d)));
    return m ? th(m[1]) : 1;
  }, [condText]);
  const wdCount = wdPicked.filter(n => wdCandidates.includes(n)).length + wdManual.filter(m => m.name.trim()).length;
  React.useEffect(() => { setWdPicked([]); setWdManual([]); setWdOk(false); setWdEditCond(false); }, [cur && cur.accNo]);
  const wdLock = locked || wdOk;
  const wdNames = [condText.trim()];

  const errors = [];
  if (needWd && !condText.trim()) errors.push('บัญชีนิติบุคคล — ระบุผู้มาถอน');
  if (needWd && condText.trim() && !wdOk) errors.push('บัญชีนิติบุคคล — กรุณาตรวจสอบรายชื่อและกด “ยืนยันผู้มาถอน” ก่อนบันทึก');
  if (cur && locked) errors.push('บัญชีถูกล็อกจากการไม่เคลื่อนไหวเกิน ' + dRule.years + ' ปี — ต้องปลดล็อกก่อนทำรายการ');
  if (cur && cur.status !== 'active') errors.push('บัญชีนี้ปิดแล้ว ไม่สามารถทำรายการได้');
  if (type !== 'close' && cur && amtNum <= 0) errors.push('ระบุยอดทำรายการ');
  if ((type === 'withdraw' || type === 'transfer') && cur && amtNum + feeNum + penalty + sysFee > cur.balance) errors.push('ยอดทำรายการเกินยอดคงเหลือ');
  if (type === 'withdraw' && cur && amtNum > 0 && newBal < minBal) errors.push(`ถอนแล้วคงเหลือต่ำกว่าขั้นต่ำ ${fmt.money(minBal, 0)} บาท`);
  if (type === 'transfer' && !curDst) errors.push('เลือกบัญชีปลายทาง');
  if (type === 'transfer' && curDst && cur && curDst.accNo === cur.accNo) errors.push('บัญชีต้นทางและปลายทางต้องไม่ใช่บัญชีเดียวกัน');
  if (cur && frz) {
    const fl = 'บัญชีถูกอายัด — ' + frz.label + (frz.reason ? ' (' + frz.reason + ')' : '');
    if (type === 'deposit' && frzR.in) errors.push(fl + ' · ห้ามรับฝาก');
    if ((type === 'withdraw' || type === 'transfer') && frzR.out) errors.push(fl + ' · ห้ามถอน/โอนออก');
    if (type === 'close' && frzR.close) errors.push(fl + ' · ห้ามปิดบัญชี');
    if ((type === 'withdraw' || type === 'transfer') && !frzR.out && frzR.amt > 0 && amtNum + feeNum + penalty + sysFee > cur.balance - frzR.amt)
      errors.push('ยอดทำรายการเกินยอดที่ไม่ถูกอายัด (อายัดไว้ ' + fmt.money(frzR.amt, 2) + ' บาท)');
  }
  if (type === 'transfer' && curDst) {
    const f2 = window.dpcFreezeOf(curDst.accNo);
    if (f2 && window.dpcFreezeRule(f2).in) errors.push('บัญชีปลายทางถูกอายัด — ' + f2.label + ' · ห้ามรับเงินเข้า');
  }
  if (type === 'close' && !reason.trim()) errors.push('ระบุเหตุผลการปิดบัญชี');
  if (cd.needRef && !ref.trim()) errors.push('ระบุเลขที่อ้างอิงรายการ');
  const canSubmit = cur && errors.length === 0;
  // ถอนตั้งแต่ 2,000,000 บาทขึ้นไป (ทุกบัญชี) — ต้องให้หัวหน้าอนุมัติก่อนบันทึก
  const needWdApv = type === 'withdraw' && amtNum >= window.DEP_WD_APV_LIMIT;
  const [, setWdTick] = useState(0);
  const wdReq = (cur && needWdApv) ? window.dpcWdReqLoad().filter(r => r.accNo === cur.accNo && r.date === window.dpcToday() && Number(r.amount) === amtNum && r.code === code).slice(-1)[0] : null;
  const wdPending = wdReq && wdReq.status === 'pending';
  const wdApproved = wdReq && wdReq.status === 'approved';
  const wdRejected = wdReq && wdReq.status === 'rejected';
  React.useEffect(() => {
    if (!wdPending) return;
    const t = setInterval(() => setWdTick(x => x + 1), 2000);
    return () => clearInterval(t);
  }, [wdPending]);
  const sendWdApv = () => {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    const req = { id: 'WA-' + Date.now(), accNo: cur.accNo, name: cur.name, amount: amtNum, code, codeLabel: cd.label, money: cd.money,
      reqBy: DEPC_TELLER, reqTerm: window.DEP_DAILY_TERMINAL || 'POS-01',
      reqDate: p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + (d.getFullYear() + 543) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()),
      date: window.dpcToday(), status: 'pending' };
    window.dpcWdReqSave([...window.dpcWdReqLoad(), req]);
    setWdTick(x => x + 1);
    audit.log({ action: 'create', module: 'เงินฝาก — ขออนุมัติถอนเงินเกินวงเงิน', target: cur.accNo + ' · ' + cur.name,
      summary: 'ส่งคำขออนุมัติถอน ' + fmt.money(amtNum, 2) + ' บาท (ตั้งแต่ ' + fmt.money(window.DEP_WD_APV_LIMIT, 0) + ' บาทขึ้นไป)' });
    window.depSuccess ? window.depSuccess({ title: 'ส่งคำขออนุมัติแล้ว', desc: 'รอหัวหน้าอนุมัติที่เมนู “อนุมัติทำรายการ”',
      lines: [['เลขที่บัญชี', cur.accNo], ['ยอดถอน', fmt.money(amtNum, 2) + ' บาท'], ['เลขที่คำขอ', req.id]] })
      : (onToast && onToast('ส่งคำขออนุมัติถอนแล้ว'));
  };
  const crossMember = type === 'transfer' && cur && curDst && cur.member !== curDst.member;

  const isCheque = cd.money === 'CHQ' || !!cd.clearing;
  const chqTotal = chqRows.reduce((a, r) => a + (parseFloat(r.amount) || 0), 0);
  const addChq = () => {
    setChqRows(rs => [...rs, { id: Date.now() + Math.random(), no: '', bank: srcBank || '', branch: '', date: date, type: '', float: window.depChqClearDays(), amount: '', late: false }]); };
  const setChq = (id, k, v) => setChqRows(rs => rs.map(r => r.id === id ? { ...r, [k]: v } : r));
  const delChq = (id) => setChqRows(rs => rs.filter(r => r.id !== id));
  React.useEffect(() => { if (!isCheque) setChqRows([]); }, [isCheque, code]);

  React.useEffect(() => {
    if (!slip) return;
    // บันทึกแล้วแจ้งผลด้วยแถบข้อความสั้น (ไม่ขึ้น popup ซ้ำ) — พิมพ์ส่งเครื่องที่เลือกโดยตรง
    onToast && onToast('บันทึก' + slip.title + ' เรียบร้อยแล้ว' + (printSlip ? ' · ส่งพิมพ์ที่ ' + String(printer).replace(/\s*\(.*$/, '') : ''));
  }, [slip]);

  const pickType = (t) => {
    // ค่าเริ่มต้น = รายการเงินสดของประเภทนั้น (ไม่มี → รายการแรก)
    const cl = dpcCounterCodes(t);
    setType(t); setCode((cl.find(c => c.money === 'CSH') || cl[0] || {}).code);
    setAmount(''); setFee(''); setRef(''); setSrcBank(''); setBankAcc(''); setReason(''); setDst(null); setSlip(null);
  };
  const reset = () => { setAmount(''); setFee(''); setRef(''); setSrcBank(''); setBankAcc(''); setReason(''); setBookBal(''); setDst(null);
    setWdPicked([]); setWdManual([]); setWdOk(false); setWdEditCond(false); setCondText(condOriginal); };

  const [, setReqTick] = useState(0);
  const unlockReq = cur ? window.dpcUnlockReqLoad().filter(r => r.accNo === cur.accNo && r.date === window.dpcToday()).slice(-1)[0] : null;
  const reqPending = unlockReq && unlockReq.status === 'pending';
  const reqRejected = unlockReq && unlockReq.status === 'rejected';
  React.useEffect(() => {
    // ตรวจผลอนุมัติจากหัวหน้าเป็นระยะ (หน้าอนุมัติอยู่คนละหน้า)
    if (!reqPending) return;
    const t = setInterval(() => { setUnlocks(window.dpcUnlocksLoad ? window.dpcUnlocksLoad() : unlocks); setReqTick(x => x + 1); }, 2000);
    return () => clearInterval(t);
  }, [reqPending]);
  const doUnlock = (info) => {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    const req = { id: 'UL-' + Date.now(), accNo: cur.accNo, name: cur.name, member: cur.member, lastMove,
      idleDays, reason: info.reason, reqBy: DEPC_TELLER, reqTerm: window.DEP_DAILY_TERMINAL || 'POS-01',
      reqDate: p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + (d.getFullYear() + 543) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()),
      date: window.dpcToday(), status: 'pending' };
    window.dpcUnlockReqSave([...window.dpcUnlockReqLoad(), req]);
    setUnlockOpen(false); setReqTick(x => x + 1);
    audit.log({ action: 'create', module: 'เงินฝาก — ขอปลดล็อกบัญชีไม่เคลื่อนไหว', target: `${cur.accNo} · ${cur.name}`,
      summary: `ส่งคำขอปลดล็อกบัญชีไม่เคลื่อนไหว ${Math.floor(idleDays / 365)} ปี`,
      changes: [{ field: 'เหตุผล', before: '—', after: info.reason }] });
    window.depSuccess ? window.depSuccess({ title: 'ส่งคำขอปลดล็อกแล้ว', desc: 'รอหัวหน้าอนุมัติที่เมนู “อนุมัติทำรายการ”', lines: [['เลขที่บัญชี', cur.accNo], ['เลขที่คำขอ', req.id]] })
      : (onToast && onToast('ส่งคำขอปลดล็อกบัญชี ' + cur.accNo + ' แล้ว'));
  };

  const submit = () => {
    if (wdApproved) window.dpcWdReqSave(window.dpcWdReqLoad().map(r => r.id === wdReq.id ? { ...r, status: 'posted' } : r));
    let nextAcc, entries = [];
    const txId = window.depTxnNextId();
    if (type === 'close') {
      nextAcc = accounts.map(a => a.accNo === cur.accNo ? { ...a, status: 'closed', balance: 0 } : a);
      entries.push({ id: txId, ...(isCheque && type !== 'deposit' ? { payBy: 'CHQ' } : {}), date, accNo: cur.accNo, member: cur.member, type: 'withdraw', channel: `${cd.code} ${cd.label}`, amount: net, fee: feeNum, sysFee, penalty, interest: accrued, wht, balance: 0, ref: ref.trim() || 'CLOSE', by: DEPC_TELLER });
    } else if (type === 'transfer') {
      const srcNew = cur.balance - amtNum - feeNum, dstNew = curDst.balance + amtNum;
      nextAcc = accounts.map(a => a.accNo === cur.accNo ? { ...a, balance: srcNew } : a.accNo === curDst.accNo ? { ...a, balance: dstNew } : a);
      entries.push({ id: txId, date, accNo: cur.accNo, member: cur.member, type: 'transfer-out', channel: `${cd.code} ${cd.label}`, amount: amtNum, fee: feeNum, balance: srcNew, ref: curDst.accNo, by: DEPC_TELLER });
      entries.push({ id: window.depTxnNextId(), date, accNo: curDst.accNo, member: curDst.member, type: 'transfer-in', channel: `${cd.code} ${cd.label}`, amount: amtNum, fee: 0, balance: dstNew, ref: cur.accNo, by: DEPC_TELLER });
    } else {
      nextAcc = accounts.map(a => a.accNo === cur.accNo ? { ...a, balance: newBal, freeUsed: type === 'withdraw' ? (a.freeUsed || 0) + 1 : a.freeUsed } : a);
      entries.push({ id: txId, ...(isCheque && type !== 'deposit' ? { payBy: 'CHQ' } : {}), date, accNo: cur.accNo, member: cur.member, type, channel: `${cd.code} ${cd.label}`, amount: amtNum, fee: feeNum, sysFee, penalty, balance: newBal, ref: ref.trim() || cd.code, srcBank, by: DEPC_TELLER });
    }
    setAccounts(nextAcc); window.depTxnSaveAccounts(nextAcc);
    if (type === 'deposit' && isCheque && window.depChqRegAdd) {
      window.depChqRegAdd(chqRows.filter(r => (parseFloat(r.amount) || 0) > 0).map(r => ({ chqNo: r.no, bank: r.bank, branch: r.branch,
        type: r.type || '', floatDays: Number(r.float) || 0, late: !!r.late, faceDate: r.date || date, sendDate: date,
        amount: parseFloat(r.amount) || 0, accNo: cur.accNo, accName: cur.name, src: 'ฝาก / ถอน / โอน / ปิดบัญชี', by: DEPC_TELLER })));
    }
    const nextL = [...entries, ...ledger];
    setLedger(nextL); window.depTxnSaveLedger(nextL);

    const tLabel = window.DPC_TXN_TYPES.find(t => t.id === type).label;
    audit.log({ action: type === 'close' ? 'update' : 'create', module: 'เงินฝาก — ธุรกรรมเคาน์เตอร์', target: `${cur.accNo} · ${cur.name}`,
      summary: `${tLabel} ${cd.code} ${cd.label} ${fmt.money(type === 'close' ? net : amtNum, 2)} บาท` + (unlockedToday ? ` · บัญชีปลดล็อกโดย ${unlock.by}` : ''),
      changes: [{ field: 'ยอดคงเหลือ', before: fmt.money(cur.balance, 2), after: fmt.money(type === 'close' ? 0 : newBal, 2) },
                ...(needWd ? [{ field: 'ผู้มาถอน', before: condOriginal || '—', after: condText.trim() }] : [])] });

    setSlip({
      title: type === 'deposit' ? 'ใบรับฝากเงิน' : type === 'withdraw' ? 'ใบถอนเงิน' : type === 'transfer' ? 'ใบโอนเงินระหว่างบัญชี' : 'ใบปิดบัญชีเงินฝาก',
      sub: `เลขที่รายการ ${txId} · ${fmt.date(date)} · รหัส ${cd.code}`,
      rows: [
        { k: 'เลขที่บัญชี', v: cur.accNo, mono: true },
        { k: 'ชื่อสมาชิก', v: `${cur.member} · ${cur.name}` },
        { k: 'ประเภทบัญชี', v: cur.type },
        { k: 'ประเภทรายการ', v: `${tLabel} — ${cd.code} ${cd.label}` },
        ...(isCheque && type !== 'deposit' ? [{ k: 'การจ่ายเงิน', v: 'ด้วยเช็ค — รอการเงินออกเช็ค' }] : []),
        ...(needWd ? [{ k: 'ผู้มาถอน', v: condText.trim() }] : []),
        ...(type === 'transfer' ? [{ k: 'บัญชีปลายทาง', v: `${curDst.accNo} · ${curDst.name}`, mono: true }] : []),
        ...(ref.trim() ? [{ k: 'อ้างอิงรายการ', v: ref.trim(), mono: true }] : []),
        ...(srcBank ? [{ k: 'ธนาคาร', v: srcBank }] : []),
        ...(type === 'close' ? [{ k: 'ยอดคงเหลือ', v: fmt.money(cur.balance, 2), mono: true }, { k: 'ดอกเบี้ยถึงวันปิด', v: fmt.money(accrued, 2), mono: true }] : []),
        ...(wht ? [{ k: 'ภาษีหัก ณ ที่จ่าย (' + fmt.money(taxRate, 2).replace(/\.00$/, '') + '%)', v: '− ' + fmt.money(wht, 2), mono: true }] : []),
        ...(penalty ? [{ k: 'ค่าปรับก่อนครบกำหนด', v: '− ' + fmt.money(penalty, 2), mono: true }] : []),
        ...(overFee ? [{ k: 'ค่าปรับถอนเกินจำนวนครั้ง', v: '− ' + fmt.money(overFee, 2), mono: true }] : []),
        ...(closeFee ? [{ k: 'ค่าธรรมเนียมปิดบัญชี', v: '− ' + fmt.money(closeFee, 2), mono: true }] : []),
        ...(feeNum ? [{ k: 'ค่าธรรมเนียม', v: '− ' + fmt.money(feeNum, 2), mono: true }] : []),
        { k: type === 'close' ? 'ยอดจ่ายสุทธิ' : 'ยอดทำรายการ', v: fmt.money(Math.abs(type === 'close' ? net : amtNum), 2) + ' บาท', mono: true, strong: true },
        { k: 'ยอดคงเหลือใหม่', v: fmt.money(type === 'close' ? 0 : newBal, 2) + ' บาท', mono: true, strong: true },
        ...(unlockedToday ? [{ k: 'ปลดล็อกบัญชีโดย', v: `${unlock.by} (${unlock.role})` }] : []),
        { k: 'ผู้ทำรายการ', v: DEPC_TELLER },
      ],
      foot: 'ส่งข้อมูลเข้าระบบบัญชีอัตโนมัติ · รหัสคู่บัญชี ' + cd.pair,
    });
    onToast && onToast(`${tLabel} ${fmt.money(Math.abs(type === 'close' ? net : amtNum), 2)} บาท บัญชี ${cur.accNo} เรียบร้อยแล้ว` + (isCheque && type !== 'deposit' ? ' · รอการเงินออกเช็ค' : ''));
    if (type === 'close') setAcc(null); else reset();
  };

  const TYPE_TINTS = { deposit: 'var(--brand, #237450)', withdraw: '#c0392b', transfer: '#1677ff', close: '#8c6d1f' };
  const typeTint = TYPE_TINTS[type] || '#237450';
  const typeTintBright = { deposit: '#3ddc84', withdraw: '#ff7875', transfer: '#69b1ff', close: '#ffd666' }[type] || '#3ddc84';
  const typeLabel = (window.DPC_TXN_TYPES.find(t => t.id === type) || {}).label || '';
  const tintBg = `color-mix(in srgb, ${typeTint} 8%, #fff)`;
  const tintBd = `color-mix(in srgb, ${typeTint} 32%, #fff)`;
  const lblTint = { background: tintBg, color: typeTint, borderColor: tintBd, fontWeight: 600 };
  const thaiDate = (iso) => { if (!iso) return '—'; const [y, m, d] = String(iso).split('-'); return `${d}/${m}/${Number(y) + 543}`; };

  const confirmEl = confirmOpen && cur && (
    <DepConfirmModal title={'ยืนยันการ' + typeLabel.replace(/\s*\(.*\)$/, '')} tint={typeTint}
      tone={type === 'withdraw' || type === 'close' ? 'danger' : undefined}
      okLabel={'ยืนยัน' + typeLabel.replace(/\s*\(.*\)$/, '')}
      lines={[
        ['เลขที่บัญชี', cur.accNo],
        ['ชื่อบัญชี', cur.name],
        ['รหัสรายการ', cd.code + ' · ' + cd.label],
        ['ยอดสุทธิ', fmt.money(type === 'close' ? net : Math.abs(net), 2) + ' บาท'],
      ]}
      onClose={() => setConfirmOpen(false)}
      onOk={() => { setConfirmOpen(false); submit(); }} />
  );

  // ต้องตรวจรับเงินเข้าเคาน์เตอร์ก่อน จึงจะทำรายการได้
  const readyCounters = (window.depCtReadyCounters ? window.depCtReadyCounters() : []);
  if (readyCounters.length === 0) {
    const openCt = window.DEP_COUNTERS ? window.DEP_COUNTERS.length : 0;
    return (
      <div data-screen-label="ธุรกรรมเคาน์เตอร์เงินฝาก">
        <div className="page-actions">
          <div>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ฝาก / ถอน / โอนระหว่างบัญชี / ปิดบัญชี</h1>
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ทำรายการได้เมื่อเคาน์เตอร์ของคุณรับเงินจากหัวหน้าเรียบร้อยแล้ว</div>
          </div>
        </div>
        <div className="search-card">
          <div style={{ padding: '40px 24px', textAlign: 'center', maxWidth: 560, margin: '0 auto' }}>
            <div className="gc-modal-ico" style={{ margin: '0 auto 14px' }}><Icon name="wallet" size={20} /></div>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>ยังไม่ได้รับเงินเข้าเคาน์เตอร์</div>
            <div className="muted" style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 18 }}>
              ก่อนเริ่มรับ–จ่ายเงินสด ต้องกด “ขอเบิกเงิน” ที่เมนู <b>เปิดเคาน์เตอร์</b> ให้หัวหน้าอนุมัติ แล้วนับเงินและกด “ยืนยันรับเงิน”
              เมื่อยืนยันรับเงินแล้ว เครื่องจะเปลี่ยนเป็น “พร้อมทำรายการ” และหน้านี้จะเปิดให้ใช้งานทันที
            </div>
            <button className="btn primary" onClick={() => { window.location.hash = '#deposit/counter-open'; }}>
              <Icon name="chevRight" size={14} /> ไปหน้าเปิดเคาน์เตอร์
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-screen-label="ธุรกรรมเคาน์เตอร์เงินฝาก">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ฝาก / ถอน / โอนระหว่างบัญชี / ปิดบัญชี</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ทำรายการทุกประเภทในหน้าจอเดียว — แสดงวันที่เคลื่อนไหวล่าสุดของบัญชี และล็อกบัญชีที่ไม่เคลื่อนไหวเกิน {dRule.years} ปี</div>
        </div>
        <span className="spacer" />
        <div className="dpc-printer-mini" style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <label className="dpc-check" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={printSlip} onChange={(e) => setPrintSlip(e.target.checked)} /> เครื่องพิมพ์
          </label>
          <select className="cfg-input" value={printer} disabled={!printSlip} onChange={(e) => pickPrinter(e.target.value)}
                  title={printer} style={{ width: 210, height: 28, minHeight: 28, fontSize: 12, padding: '0 24px 0 8px' }}>
            {dpcPrinters.map(p => <option key={p} value={p}>{p.replace(/\s*\(.*$/, '')}</option>)}
          </select>
        </div>
        {cur && <span className={"chip " + (cur.memberStatus === 'ปฏิบัติงาน' ? 'success' : 'danger')}><span className="dot-c" />{cur.memberStatus}</span>}
      </div>

      <div className="search-card dpc-card">
        <div className="dpc-rows">
          <div className="dpc-row top">
            <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>ประเภทรายการ</span>
              <select className="cfg-input dpc-type-sel" value={type} onChange={(e) => pickType(e.target.value)}
                style={{ color: typeTint, borderColor: tintBd, fontWeight: 600, backgroundColor: tintBg }}>
                {window.DPC_TXN_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>
            <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>รหัสรายการ</span>
              {window.SearchSelect
                ? <window.SearchSelect value={cd ? cd.code : code} onChange={(v) => v && setCode(v)}
                    options={codes.map(c => ({ value: c.code, label: c.code + ' — ' + c.label }))}
                    searchPlaceholder="พิมพ์รหัสหรือชื่อรายการ…" />
                : <select className="cfg-input" value={code} onChange={(e) => setCode(e.target.value)}>
                    {codes.map(c => <option key={c.code} value={c.code}>{c.code} — {c.label}</option>)}
                  </select>}
            </div>
            <div className="dpc-srow date"><span className="dpc-lbl" style={lblTint}>วันที่</span>
              <span className="dpc-ro mono" title="วันทำการปัจจุบัน — แก้ไขไม่ได้">{thaiDate(date)}</span>
            </div>
          </div>
          <div className="dpc-row acc">
            <div className="dpc-srow acc-no"><span className="dpc-lbl" style={lblTint}>เลขที่บัญชี</span>
              <DepAccountNoField accounts={accounts} value={cur}
                                 onPick={(a) => { setAcc(a); reset(); setSlip(null); }} />
            </div>
            <div className="dpc-srow acc-mem"><span className="dpc-lbl" style={lblTint}>รหัสสมาชิก / ชื่อ-สกุล</span>
              <span className="dpc-ro name dpc-ro-big">{cur ? <><b className="mono">{cur.member}</b> · {cur.name}</> : '—'}</span>
            </div>
          </div>
          <div className="dpc-row cond" style={{ alignItems: 'stretch' }}>
            <span className="dpc-lbl" style={lblTint}>{needWd ? <>เงื่อนไขการถอน <span className="cfg-required">*</span></> : 'เงื่อนไขการถอน'}</span>
            <div className="dpc-cond">
              {cur && needWd ? (
                <div className={'dpc-wd' + (wdOk ? ' ok' : '')}>
                  <textarea className="dpc-wd-text" value={condText} disabled={wdLock}
                            onChange={(e) => setCondText(e.target.value)}
                            placeholder="ระบุรายชื่อผู้มาถอนเงินตามเงื่อนไขการถอนของบัญชี" />
                  <div className="dpc-wd-foot">
                    <label className={'dpc-wd-ok' + (wdOk ? ' on' : '')} title={wdOk ? 'ยกเลิกการยืนยันเพื่อแก้ไขรายชื่อ' : 'ตรวจสอบรายชื่อผู้มาถอนแล้วกดยืนยัน'}>
                      <input type="checkbox" checked={wdOk} disabled={locked || (!wdOk && !condText.trim())}
                             onChange={(e) => setWdOk(e.target.checked)} />
                      <span>{wdOk ? <><Icon name="lock" size={12} /> ยืนยันผู้มาถอนแล้ว</> : 'ยืนยันผู้มาถอน'}</span>
                    </label>
                    <span className="dpc-wd-hint">{wdOk
                      ? 'รายชื่อผู้มาถอนได้รับการยืนยันแล้ว หากต้องการแก้ไขให้ยกเลิกการยืนยัน'
                      : 'กรุณาตรวจสอบและคงไว้เฉพาะรายชื่อผู้ที่มาทำรายการถอนในครั้งนี้ ก่อนกดยืนยัน'}</span>
                    {!wdLock && condText !== condOriginal && (
                      <button type="button" className="dpc-wd-reset" onClick={() => setCondText(condOriginal)}>
                        <Icon name="refresh" size={12} /> คืนค่าเดิม
                      </button>
                    )}
                  </div>
                </div>
              ) : cur ? <>
                <textarea className="cfg-input dpc-cond-text" rows={3} value={condText} disabled={locked}
                          onChange={(e) => { setCondText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 2 + 'px'; }}
                          ref={(el) => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; } }}
                          placeholder="ระบุเงื่อนไขการถอน" />
              </> : <span className="muted">เลือกบัญชีเพื่อแสดงเงื่อนไขการถอน</span>}
            </div>
            <div className="dpc-side">
              <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>คงเหลือ</span><span className="dpc-ro num mono">{cur ? fmt.money(cur.balance, 2) : '0.00'}</span></div>
              <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>ถอนได้</span><span className="dpc-ro num mono neg">{cur ? fmt.money(withdrawable, 2) : '0.00'}</span></div>
              <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>เช็คเรียกเก็บ</span><span className="dpc-ro num mono">{cur ? fmt.money(cur.pendingCheque || 0, 2) : '0.00'}</span></div>
            </div>
          </div>
        </div>
      </div>

      {!cur ? (
        <div className="empty-state" style={{ marginTop: 40 }}>
          <div style={{ marginBottom: 6 }}><Icon name="wallet" size={26} /></div>
          ค้นหาและเลือกบัญชีเงินฝากเพื่อเริ่มทำรายการ
        </div>
      ) : (
        <div className="dep-form-cols" style={{ marginTop: 12 }}>
          <div className="dep-form-main">
            {dormant && (
              <div className={"dpc-dormant" + (unlockedToday ? ' unlocked' : '')}>
                <span className="dpc-dm-ico"><Icon name={unlockedToday ? 'unlock' : 'lock'} size={16} /></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="dpc-dm-title">
                    {unlockedToday ? 'บัญชีปลดล็อกแล้ว — ทำรายการได้ภายในวันทำการนี้'
                      : reqPending ? 'ส่งคำขอปลดล็อกแล้ว — รอหัวหน้าอนุมัติ'
                      : 'บัญชีไม่เคลื่อนไหวเกิน ' + dRule.years + ' ปี — ถูกล็อกไม่ให้ทำรายการ'}
                  </div>
                  <div className="dpc-dm-sub">
                    เคลื่อนไหวล่าสุด <b className="mono">{fmt.date(lastMove)}</b> · ไม่เคลื่อนไหว <b className="mono">{Math.floor(idleDays / 365)} ปี {Math.floor((idleDays % 365) / 30)} เดือน</b>
                    {unlockedToday && <> · อนุมัติโดย <b>{unlock.by}</b> ({unlock.role}) — {unlock.reason}</>}
                    {reqPending && <> · คำขอ <b className="mono">{unlockReq.id}</b> เมื่อ {unlockReq.reqDate} น.</>}
                    {reqRejected && <> · <b style={{ color: 'var(--danger)' }}>คำขอล่าสุดไม่ได้รับอนุมัติ</b>{unlockReq.rejectReason ? ' — ' + unlockReq.rejectReason : ''}</>}
                  </div>
                </div>
                {!unlockedToday && (reqPending
                  ? <span className="pill warn">รออนุมัติปลดล็อก</span>
                  : <button className="btn danger" onClick={() => setUnlockOpen(true)}><Icon name="unlock" /> ขอปลดล็อกบัญชี</button>)}
              </div>
            )}

            {(frz || frzInfo.pending) && (
              <div className="dat-warn" style={{ marginTop: 12, ...{ background: 'var(--danger-50)', borderColor: 'color-mix(in srgb, var(--danger) 28%, transparent)', color: 'var(--danger)' } }}>
                <Icon name="lock" size={14} />
                <span>{frz
                  ? <>บัญชีถูกอายัด — <b>{frz.label}</b>{frzR.amt ? ` (วงเงิน ${fmt.money(frzR.amt, 2)} บาท)` : ''}{frz.reason ? ' · เหตุผล: ' + frz.reason : ''} · {window.dpcFreezeText(frz, cur.balance)}{frzInfo.releasePending ? ' · มีคำขอยกเลิกอายัดรออนุมัติ' : ''}</>
                  : <>มีคำขออายัด <b>{frzInfo.pending.label}</b> รออนุมัติ — ยังไม่มีผลจนกว่าจะอนุมัติ</>}</span>
              </div>
            )}
            {notMatured && (
              <div className="dat-warn" style={{ marginTop: 12 }}>
                <Icon name="info" size={14} />
                <span>บัญชีเงินฝากมีระยะเวลา <b>ยังไม่ครบกำหนด</b>{maturityDate ? <> (ครบ {fmt.date(maturityDate)})</> : null} — {penText ? <>{type === 'close' ? 'ปิดก่อนกำหนด' : 'ถอนก่อนกำหนด'}คิดค่าปรับ {penText}</> : 'ไม่คิดค่าปรับตามเงื่อนไขประเภทเงินฝาก'}{rule && rule.intNote ? <> · {rule.intNote}</> : null}</span>
              </div>
            )}

            <div className="search-card dat-section dpc-detail-card">
              <DepSecHead icon="money" title="รายละเอียดการทำธุรกรรม" sub={`${cd.code} ${cd.label} · ประเภทเงิน ${cd.money} · รหัสคู่บัญชี ${cd.pair}`}
                style={{ background: 'transparent' }}
                right={<label className="dpc-aml sm">
                  <input type="checkbox" checked={aml || amlForced} disabled={locked || amlForced} onChange={(e) => setAml(e.target.checked)}
                         title={amlForced ? 'ยอดตั้งแต่ 2,000,000 บาท ต้องรายงานสำนักงาน ปปง.' : undefined} />
                  <span>จัดทำข้อมูลการทำธุรกรรมส่งสำนักงาน ปปง.</span>
                </label>} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 1, margin: '12px 16px 0', background: 'var(--border)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                {[
                  ['ค.บ.สะสม', intAccum, 'var(--text-body, #262626)'],
                  ['ค.บ.ปัจจุบัน', accrued, 'var(--text-body, #262626)'],
                  ['รวม ค.บ.', intTotal, 'var(--brand, #237450)'],
                  ['ภาษีหัก ณ ที่จ่าย', wht, 'var(--text-body, #262626)'],
                  ['เรียกคืน ค.บ.', penalty, '#c0392b'],
                  ['รับสุทธิ', Math.max(0, intTotal - wht - penalty), typeTint],
                ].map(([l, v, c]) => (
                  <div key={l} style={{ background: '#fff', padding: '7px 10px', textAlign: 'right' }}>
                    <div className="muted" style={{ fontSize: 11, lineHeight: 1.3 }}>{l}</div>
                    <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: c }}>{fmt.money(v, 2)}</div>
                  </div>
                ))}
              </div>
              {cur && (
                <div className="muted" style={{ fontSize: 11.5, margin: '6px 16px 0', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Icon name="info" size={11} />
                  {rule
                    ? <>ดอกเบี้ย {fmt.money(intRate, 2)}% ({rule.rateSrc}) · ฐาน {dayBase} วัน · ภาษี ณ ที่จ่าย {taxRate > 0 ? fmt.money(taxRate, 2) + '%' : 'ยกเว้น'}
                        {rule.wdUsed != null && <> · ถอนแล้ว {rule.wdUsed}/{rule.wdMax} ครั้ง</>} · ตามค่าคงที่ประเภทเงินฝาก</>
                    : <>ไม่พบประเภทบัญชี {cur.typeCode} ในค่าคงที่ — ใช้อัตราของบัญชี</>}
                </div>
              )}
              <div className="dpc-rows two">
                <div className="dpc-col">
                  <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>ประเภทเงิน</span><span className="dpc-ro yl mono">{cd.money}</span></div>
                  <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>รหัสคู่บัญชี</span><span className="dpc-ro yl mono">{cd.pair}</span></div>
                  <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>ธนาคาร</span>
                    {cd.needBank
                      ? <select className="cfg-input" value={srcBank} disabled={locked} onChange={(e) => setSrcBank(e.target.value)}><option value="">— เลือกธนาคาร —</option>{window.DEP_BANKS.map(b => <option key={b} value={b}>{b}</option>)}</select>
                      : <span className="dpc-ro">ไม่ต้องระบุ</span>}
                  </div>
                  <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>เลขบัญชี</span>
                    {cd.needBank
                      ? <input className="cfg-input mono" value={bankAcc} disabled={locked} onChange={(e) => setBankAcc(e.target.value)} placeholder="เลขบัญชีธนาคาร" />
                      : <span className="dpc-ro">—</span>}
                  </div>
                  {type === 'transfer' && (
                    <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>บัญชีปลายทาง</span>
                      <DepAccountSearchField accounts={accounts} value={curDst} onPick={(a) => { setDst(a); setSlip(null); }} placeholder="คลิกเพื่อค้นหาบัญชีปลายทาง…" />
                    </div>
                  )}
                  {type === 'close' && (
                    <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>เหตุผลปิดบัญชี</span>
                      <input className="cfg-input" value={reason} disabled={locked} onChange={(e) => setReason(e.target.value)} placeholder="เช่น สมาชิกขอปิดบัญชี / ลาออกจากสหกรณ์" />
                    </div>
                  )}
                </div>
                <div className="dpc-col">
                  <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>ทำรายการโดย</span>
                    <select className="cfg-input" value={channel} onChange={(e) => setChannel(e.target.value)}>{window.DPC_CHANNELS.map(c => <option key={c.v} value={c.v}>{c.l}</option>)}</select>
                  </div>
                  <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>อ้างอิงรายการ</span>
                    <input className="cfg-input mono" value={ref} disabled={locked} onChange={(e) => setRef(e.target.value)} placeholder={cd.needRef ? 'ระบุเลขที่อ้างอิง / เลขที่เช็ค' : 'ไม่บังคับ'} />
                  </div>
                  <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>ยอดในสมุด</span>
                    <input className="cfg-input mono num" type="number" value={bookBal} disabled={locked || channel !== 'book'} onChange={(e) => setBookBal(e.target.value)} placeholder={fmt.money(cur.balance, 2)} />
                  </div>
                  <div className="dpc-srow"><span className="dpc-lbl" style={lblTint}>ค่าธรรมเนียม</span>
                    <input className="cfg-input mono num" type="number" value={fee} disabled={locked} onChange={(e) => setFee(e.target.value)} placeholder="0.00" />
                  </div>
                  <div className="dpc-srow big"><span className="dpc-lbl" style={lblTint}>ยอดทำรายการ</span>
                    {type === 'close'
                      ? <span className="dpc-ro num mono grn">{fmt.money(cur.balance, 2)}</span>
                      : <input className="cfg-input mono num amt" type="number" value={amount} disabled={locked} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />}
                  </div>
                  <div className="dpc-srow big"><span className="dpc-lbl" style={lblTint}>ยอดสุทธิ</span>
                    <span className="dpc-net mono" style={{ color: typeTintBright }}>{fmt.money(type === 'close' ? net : Math.abs(net), 2)}</span>
                  </div>
                </div>
              </div>
              {bookBal && Number(bookBal) !== cur.balance && (
                <div className="dep-error" style={{ margin: '0 16px 14px' }}><Icon name="info" size={13} /> ยอดในสมุดไม่ตรงกับยอดในระบบ ({fmt.money(cur.balance, 2)}) — ตรวจสอบสมุดคู่ฝากก่อนทำรายการ</div>
              )}
              {crossMember && (
                <div className="dat-warn" style={{ margin: '0 16px 14px' }}><Icon name="info" size={14} /> <span>เป็นการโอน<b>ข้ามสมาชิก</b> ({cur.name} → {curDst.name}) — โปรดตรวจสอบก่อนยืนยัน</span></div>
              )}
            </div>

            {isCheque && type !== 'deposit' && (
              <div className="dat-warn" style={{ marginBottom: 12 }}>
                <Icon name="info" size={13} /> จ่ายด้วยเช็ค — บันทึกแล้วรายการนี้จะไปรอที่เมนู <b>ออกเช็ค & พิมพ์เช็ค</b> (แหล่ง “เงินฝาก”) ให้การเงินออกเช็คต่อ
              </div>
            )}
            {isCheque && type === 'deposit' && (
              <div className="search-card dat-section">
                <DepSecHead bar icon="report" title="รายการเช็ค" sub="ระบุเช็คที่นำมาฝากแต่ละฉบับ"
                  right={<button className="btn primary sm" disabled={locked} onClick={addChq}><Icon name="plus" /> เพิ่มรายการเช็ค</button>} />
                <div className="table-wrap" style={{ margin: '16px' }}><div className="table-scroll">
                  <table className="tbl" style={{ minWidth: 900 }}>
                    <thead>
                      <tr>
                        <th style={{ width: 130 }}>เลขที่เช็ค</th>
                        <th style={{ width: 140 }}>วันที่หน้าเช็ค</th>
                        <th style={{ minWidth: 150 }}>ธนาคาร</th>
                        <th style={{ minWidth: 120 }}>สาขา</th>
                        <th className="center" style={{ width: 96 }}>วันรอเรียกเก็บ</th>
                        <th className="right" style={{ width: 120 }}>จำนวนเงิน</th>
                        <th className="center" style={{ width: 56 }}>Late</th>
                        <th style={{ width: 40 }} />
                      </tr>
                    </thead>
                    <tbody>
                      {chqRows.length === 0 ? (
                        <tr><td colSpan="8" className="center muted" style={{ padding: '18px 12px' }}>ไม่มีรายการเช็ค — กด “เพิ่มรายการเช็ค” เพื่อบันทึกเช็คที่นำมาฝาก</td></tr>
                      ) : chqRows.map((r) => (
                        <tr key={r.id}>
                          <td><input className="vch-cell-input mono" value={r.no} disabled={locked} onChange={(e) => setChq(r.id, 'no', e.target.value)} placeholder="เลขที่เช็ค" /></td>
                          <td><input className="vch-cell-input mono" type="date" value={r.date} disabled={locked} onChange={(e) => setChq(r.id, 'date', e.target.value)} /></td>
                          <td>
                            <select className="vch-cell-input" value={r.bank} disabled={locked} onChange={(e) => setChq(r.id, 'bank', e.target.value)}>
                              <option value="">— เลือกธนาคาร —</option>
                              {dpcChqBanks().map(b => <option key={b} value={b}>{b}</option>)}
                            </select>
                          </td>
                          <td><input className="vch-cell-input" value={r.branch} disabled={locked} onChange={(e) => setChq(r.id, 'branch', e.target.value)} placeholder="สาขา" /></td>
                          <td><input className="vch-cell-input num" type="number" min="0" value={r.float} disabled={locked} title="จำนวนวันรอเรียกเก็บ" onChange={(e) => setChq(r.id, 'float', e.target.value)} /></td>
                          <td><input className="vch-cell-input num" type="number" value={r.amount} disabled={locked} onChange={(e) => setChq(r.id, 'amount', e.target.value)} placeholder="0.00" /></td>
                          <td className="center"><input type="checkbox" checked={!!r.late} disabled={locked} onChange={(e) => setChq(r.id, 'late', e.target.checked)} style={{ width: 15, height: 15, accentColor: 'var(--primary)' }} /></td>
                          <td className="center"><button className="btn sm ex-row-btn del" title="ลบแถว" disabled={locked} onClick={() => delChq(r.id)}><Icon name="trash" size={13} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                    {chqRows.length > 0 && (
                      <tfoot>
                        <tr className="vch-foot">
                          <td colSpan="5" className="right">รวมเช็ค {chqRows.length} ใบ</td>
                          <td className="right mono" style={{ fontWeight: 700 }}>{fmt.money(chqTotal, 2)}</td>
                          <td colSpan="2" />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div></div>
              </div>
            )}

            <div className="search-card dat-section">
              <DepSecHead title="รายการเคลื่อนไหวล่าสุดของบัญชี" sub="รายการฝาก ถอน และโอนล่าสุดของบัญชีที่เลือก"
                meta={lastMove ? `เคลื่อนไหวล่าสุด ${thaiDate(lastMove)} · ไม่เคลื่อนไหว ${idleDays.toLocaleString()} วัน` : 'ยังไม่มีรายการเคลื่อนไหว'} />
              <div className="table-wrap" style={{ margin: '12px 16px 16px' }}><div className="table-scroll">
                <table className="tbl dpc-moves">
                  <thead>
                    <tr>
                      <th className="center" style={{ width: 48 }}>ลำดับ</th>
                      <th className="center" style={{ width: 110 }}>วันที่</th>
                      <th style={{ width: 90 }}>รหัส</th>
                      <th>รายการ</th>
                      <th className="num">จำนวนเงิน</th>
                      <th className="num">ยอดคงเหลือ</th>
                      <th>ผู้ทำรายการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {moves.length === 0 ? <tr><td colSpan="7" className="empty-state">ไม่มีรายการเคลื่อนไหว</td></tr> :
                      moves.slice(0, 8).map((m, i) => (
                        <tr key={i} className={i === 0 && dormant ? 'dpc-row-old' : ''}>
                          <td className="center muted">{i + 1}</td>
                          <td className="center mono">{thaiDate(m.date)}</td>
                          <td className="mono">{m.code}</td>
                          <td>{m.label}</td>
                          <td className="num mono" style={{ color: m.dc === '+' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{m.dc} {fmt.money(m.amount, 2)}</td>
                          <td className="num mono"><b>{fmt.money(m.balance, 2)}</b></td>
                          <td>{m.by}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div></div>
            </div>
          </div>

          <div className="dep-form-side">
            <div className="dep-summary-card">
              <div className="dep-sum-row"><span>ยอดคงเหลือ</span><span className="mono">{fmt.money(cur.balance, 2)}</span></div>
              <div className="dep-sum-row"><span>ถอนได้</span><span className="mono">{fmt.money(withdrawable, 2)}</span></div>
              {type === 'close' && <div className="dep-sum-row"><span>ดอกเบี้ยถึงวันปิด</span><span className="mono" style={{ color: 'var(--success)' }}>+ {fmt.money(accrued, 2)}</span></div>}
              {wht > 0 && <div className="dep-sum-row"><span>ภาษีหัก ณ ที่จ่าย {fmt.money(taxRate, 2).replace(/\.00$/, '')}%</span><span className="mono" style={{ color: 'var(--danger)' }}>− {fmt.money(wht, 2)}</span></div>}
              {type !== 'close' && <div className="dep-sum-row"><span>ยอดทำรายการ</span><span className="mono" style={{ color: type === 'deposit' ? 'var(--success)' : 'var(--danger)' }}>{type === 'deposit' ? '+' : '−'} {fmt.money(amtNum, 2)}</span></div>}
              {penalty > 0 && <div className="dep-sum-row"><span>ค่าปรับก่อนครบกำหนด</span><span className="mono" style={{ color: 'var(--danger)' }}>− {fmt.money(penalty, 2)}</span></div>}
              {overFee > 0 && <div className="dep-sum-row"><span>ค่าปรับถอนเกินจำนวนครั้ง</span><span className="mono" style={{ color: 'var(--danger)' }}>− {fmt.money(overFee, 2)}</span></div>}
              {closeFee > 0 && <div className="dep-sum-row"><span>ค่าธรรมเนียมปิดบัญชี</span><span className="mono" style={{ color: 'var(--danger)' }}>− {fmt.money(closeFee, 2)}</span></div>}
              {feeNum > 0 && <div className="dep-sum-row"><span>ค่าธรรมเนียม</span><span className="mono" style={{ color: 'var(--danger)' }}>− {fmt.money(feeNum, 2)}</span></div>}
              <div className="dep-sum-row total"><span>{type === 'close' ? 'ยอดจ่ายสุทธิ' : 'ยอดคงเหลือใหม่'}</span><span className="mono">{fmt.money(type === 'close' ? net : newBal, 2)}</span></div>
              {type === 'transfer' && <div className="dep-sum-row" style={{ marginTop: 6 }}><span>ปลายทางคงเหลือใหม่</span><span className="mono" style={{ color: 'var(--success)' }}>{curDst ? fmt.money(curDst.balance + amtNum, 2) : '—'}</span></div>}
            </div>

            {errors.length > 0 && (
              <div className="dat-warn" style={{ background: 'var(--danger-50)', borderColor: 'color-mix(in srgb, var(--danger) 28%, transparent)', color: 'var(--danger)' }}>
                <Icon name="info" size={14} /><div>{errors.map((e, i) => <div key={i}>{e}</div>)}</div>
              </div>
            )}

            <div className="dep-submit-bar">
              {locked
                ? <button className="btn block danger lg" disabled={reqPending} onClick={() => setUnlockOpen(true)}><Icon name="unlock" /> {reqPending ? 'รอหัวหน้าอนุมัติปลดล็อก' : 'ขอปลดล็อกบัญชีก่อนทำรายการ'}</button>
                : (needWdApv && !wdApproved)
                  ? <>
                      <button className="btn block primary lg" disabled={!canSubmit || wdPending} onClick={sendWdApv}
                        style={canSubmit && !wdPending ? { background: typeTint, borderColor: typeTint } : undefined}>
                        <Icon name="send" /> {wdPending ? 'รอหัวหน้าอนุมัติ' : 'ส่งขออนุมัติถอนเงิน'}
                      </button>
                      <div className={wdRejected ? 'sr-error' : 'sr-warn'} style={{ fontSize: 12, margin: 0 }}>
                        <Icon name="info" size={13} /> {wdRejected
                          ? 'คำขอล่าสุดไม่ได้รับอนุมัติ' + (wdReq.rejectReason ? ' — ' + wdReq.rejectReason : '')
                          : wdPending ? 'ส่งคำขอ ' + wdReq.id + ' แล้ว — เมื่อหัวหน้าอนุมัติ ปุ่มบันทึกจะกดได้'
                          : 'ถอนตั้งแต่ ' + fmt.money(window.DEP_WD_APV_LIMIT, 0) + ' บาทขึ้นไป ต้องให้หัวหน้าอนุมัติก่อนบันทึก'}
                      </div>
                    </>
                  : <button className="btn block primary lg" disabled={!canSubmit} onClick={() => setConfirmOpen(true)}
                      style={canSubmit ? { background: typeTint, borderColor: typeTint } : undefined}><Icon name="check" /> บันทึก{typeLabel.replace(/\s*\(.*\)$/, '')}{wdApproved ? ' (อนุมัติแล้ว)' : ''}</button>}
              {slip && <>
                <button className="btn block" onClick={() => depPrintSlip(onToast)}><Icon name="print" /> พิมพ์ใบรายการ</button>
                <button className="btn block" onClick={() => onToast && onToast('พิมพ์สมุดคู่ฝาก — เฉพาะรายการที่ยังไม่ได้พิมพ์')}><Icon name="print" /> พิมพ์สมุดคู่ฝาก</button>
              </>}
            </div>

            <p className="muted" style={{ fontSize: 11, lineHeight: 1.5 }}>
              <Icon name="info" size={11} /> บัญชีที่ไม่เคลื่อนไหวเกิน {dRule.years} ปี ต้องปลดล็อกโดยหัวหน้าฝ่ายหรือผู้มีสิทธิ์ทุกครั้ง และบันทึก Audit Trail พร้อมเหตุผล
            </p>
          </div>
        </div>

      )}

      {confirmEl}
      {unlockOpen && cur && <DpcUnlockModal acc={cur} lastMove={lastMove} idleDays={idleDays} onClose={() => setUnlockOpen(false)} onUnlock={doUnlock} />}
      {slip && <div className="dep-slip-host"><DepSlip {...slip} /></div>}
    </div>
  );
}

Object.assign(window, { DepCounterPage, DpcUnlockModal });


// ── ปุ่มท้าย popup เมนูค่าคงที่ (เงินฝาก การเงิน การลงทุน บัญชี ลูกหนี้ตัวแทน): กว้างพอดีตัวอักษร ชิดมุมขวาล่าง ──
(function () {
  if (window.__ebCfgFoot) return; window.__ebCfgFoot = true;
  var ROUTES = ["deposit/acc-type", "deposit/int-table", "deposit/dep-project", "deposit/const-detitem", "deposit/const-depgroup", "deposit/const-depkind", "deposit/const-moneygroup", "deposit/const-moneytype", "deposit/const-txnpair", "deposit/txn-type", "deposit/const-chqcancel", "deposit/const-freezereason", "deposit/const-holdertype", "deposit/const-signer", "deposit/const-coopbranch", "deposit/const-bank", "deposit/const-branch", "finance/external-party", "finance/terms", "deposit/const-expgroup", "finance/expense-category", "deposit/const-chqcancelpay", "invest/asset-type", "invest/issuer", "invest/limit", "invest/fund-tag", "account/map-coa", "account/fin-formula", "account/account-category", "account/system-code", "account/account-type", "account/journal-book", "account/fiscal-year", "account/coa", "account/budget", "agent/receipt-type", "agent/affiliation", "agent/cancel-reason", "agent/payment-type"];
  var css = '.eb-foot-right{display:flex!important;justify-content:flex-end!important;gap:8px}' +
    '.eb-foot-right>button{flex:0 0 auto!important;width:auto!important;min-width:0!important;justify-content:center}';
  var st = document.createElement('style'); st.id = 'eb-cfg-foot'; st.textContent = css; document.head.appendChild(st);
  var cur = function () { return String(location.hash || '').replace(/^#\/?/, '').split(/[?&]/)[0]; };
  var fix = function () {
    if (ROUTES.indexOf(cur()) < 0) return;
    var cards = document.querySelectorAll('.modal-card');
    for (var i = 0; i < cards.length; i++) {
      var bs = cards[i].querySelectorAll('button');
      for (var j = 0; j < bs.length; j++) {
        var row = bs[j].parentElement;
        if (!row || row.classList.contains('eb-foot-right')) continue;
        var kids = row.children, all = kids.length > 0, flex1 = false;
        for (var k = 0; k < kids.length; k++) {
          if (kids[k].tagName !== 'BUTTON') { all = false; break; }
          if (/flex:\s*1/.test(kids[k].getAttribute('style') || '')) flex1 = true;
        }
        if (all && (flex1 || row.classList.contains('dba-drawer-foot'))) row.classList.add('eb-foot-right');
      }
    }
  };
  var raf = 0;
  new MutationObserver(function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; fix(); }); })
    .observe(document.body, { childList: true, subtree: true });
})();

// ── ระบบบัญชี: ปุ่มประวัติระดับหน้า (หน้าที่ไม่มีตาราง / หน้าทำงานทั้งหน้า) ──
Object.assign(window.EB_HIST_PAGES, {
  'account/opening':         { t: 'ประวัติยอดยกมา', m: ['บัญชี — ยอดยกมา'] },
  'account/opening-balance': { t: 'ประวัติบันทึกแก้ยอดยกมาต้นปี', m: ['บัญชี — บันทึกแก้ยอดยกมาต้นปี'] },
  'account/journal-cancel':  { t: 'ประวัติยกเลิกรายการรายวัน', m: ['บัญชี — ยกเลิกรายการรายวัน'], paSel: '.jv-page-head' },
  'account/petty':           { t: 'ประวัติเงินสดย่อย', m: ['บัญชี — เงินสดย่อย'] },
  'account/bank':            { t: 'ประวัติงานธนาคาร', m: ['บัญชี — ธนาคาร'] },
  'account/profit':          { t: 'ประวัติจัดสรรกำไร', m: ['บัญชี — จัดสรรกำไร'] },
  'account/dividend':        { t: 'ประวัติเงินปันผล / เฉลี่ยคืน', m: ['บัญชี — เงินปันผล / เฉลี่ยคืน'] },
  'account/settings':        { t: 'ประวัติตั้งค่าระบบบัญชี', m: ['บัญชี — ตั้งค่าระบบบัญชี', 'บัญชี — ตั้งค่าภาษี', 'บัญชี — เลขที่เอกสาร'] },
  'account/budget-plan':     { t: 'ประวัติกำหนดงบประมาณ', m: ['บัญชี — ค่าคงที่กำหนดงบประมาณ'] },
  'account/data':            { t: 'ประวัตินำเข้า / ส่งออกข้อมูล', m: ['บัญชี — นำเข้า / ส่งออกข้อมูล'] },
});
Object.assign(EB_HIST_SAMPLE, {
  'account/opening':         [[20, '10:10', 'create', 'ยอดยกมา ปีบัญชี 2569', 'นำเข้ายอดยกมา 63 บัญชี'], [19, '15:30', 'approve', 'ยอดยกมา ปีบัญชี 2569', 'ยืนยันยอดยกมา']],
  'account/opening-balance': [[18, '11:00', 'update', '110101 · เงินสด', 'แก้ไขยอดยกมาต้นปี', [['ยอดเดบิต', '120,000.00', '125,500.00']]], [18, '11:20', 'create', 'ปีบัญชี 2569', 'สร้างรายการบัญชี (Generate)']],
  'account/journal-cancel':  [[3, '14:05', 'cancel', 'PV-6906-0003', 'ยกเลิกรายการรายวัน (กลับรายการ)']],
  'account/petty':           [[2, '09:30', 'create', 'PC-690610-01', 'เบิกเงินสดย่อย 3,500.00 บาท'], [9, '16:00', 'update', 'วงเงินเงินสดย่อย', 'ตั้งวงเงิน', [['วงเงิน', '10,000.00', '20,000.00']]]],
  'account/bank':            [[4, '10:40', 'create', 'Statement ธ.กรุงไทย มิ.ย. 2569', 'นำเข้า Statement 42 รายการ'], [4, '11:15', 'process', 'ธ.กรุงไทย 093-6-01847-2', 'กระทบยอดธนาคาร']],
  'account/profit':          [[25, '14:00', 'create', 'ปีบัญชี 2568', 'บันทึกการจัดสรรกำไร']],
  'account/dividend':        [[30, '09:00', 'process', 'ปันผล / เฉลี่ยคืน ปี 2568', 'ประมวลผลโอนเงินปันผลและเฉลี่ยคืน']],
  'account/settings':        [[40, '13:30', 'update', 'ข้อมูลองค์กร', 'แก้ไขการตั้งค่า', [['เลขประจำตัวผู้เสียภาษี', '—', '0993000123456']]]],
  'account/budget-plan':     [[12, '10:00', 'update', 'งบประมาณปี 2569', 'บันทึกงบประมาณปี 2569']],
  'account/data':            [[7, '09:20', 'create', 'coa_2569.xlsx', 'นำเข้าผังบัญชี'], [7, '09:25', 'export', 'ผังบัญชี 2569', 'ส่งออก Excel']],
});
