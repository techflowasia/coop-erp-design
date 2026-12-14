// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก — การทำงาน (transactions)
//  ชุดข้อมูลบัญชีเงินฝากใช้งานร่วม (เปิด/ฝาก/ถอน/ปิด) + ช่องทาง + ธนาคาร
//  เก็บสถานะบัญชี + ledger ใน localStorage เพื่อให้ทุกหน้าจอเห็นยอดตรงกัน
// ════════════════════════════════════════════════════════════════════

// บัญชีเงินฝากใช้งาน (ข้ามสมาชิกหลายราย)
window.DEP_TXN_ACCOUNTS_SEED = [
  // ── บัญชีรับเงินโอนจากระบบอื่น (ตัวอย่างให้ทดลองเมนู ฝาก-เงินกู้ / ฝาก-เงินสวัสดิการ ได้ครบขั้นตอน) ──
  //    001-2-58251-4 = บัญชีรับเงินกู้ LR-2569-04812 · 101-2-58245-3 / 58249-1 / 58250-9 = บัญชีรับเงินสวัสดิการ
  { accNo: '001-2-58251-4', member: '58251', name: 'วิภา จันทร์เพ็ญ', sample: true, dept: 'กองการศึกษา', memberStatus: 'ปฏิบัติงาน',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2019-08-01', rate: 1.25, balance: 42500.00, status: 'active',
    payrollLinked: false, intMethod: 'compound', bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 410.20, withdrawCond: 'ถอนได้คนเดียว' },
  { accNo: '101-2-58245-3', member: '58245', name: 'วีระ ขำเพชร', sample: true, dept: 'กองช่าง', memberStatus: 'ปฏิบัติงาน',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2021-02-15', rate: 1.25, balance: 8650.50, status: 'active',
    payrollLinked: false, intMethod: 'compound', bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 96.30, withdrawCond: 'ถอนได้คนเดียว' },
  { accNo: '101-2-58249-1', member: '58249', name: 'เอกพงษ์ วงศ์ประเสริฐ', sample: true, dept: 'สำนักปลัด', memberStatus: 'ปฏิบัติงาน',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2020-06-10', rate: 1.25, balance: 15200.00, status: 'active',
    payrollLinked: false, intMethod: 'compound', bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 168.75, withdrawCond: 'ถอนได้คนเดียว' },
  { accNo: '101-2-58250-9', member: '58250', name: 'สุดารัตน์ พงษ์ไพร', sample: true, dept: 'กองคลัง', memberStatus: 'ปฏิบัติงาน',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2018-11-05', rate: 1.25, balance: 23400.00, status: 'active',
    payrollLinked: false, intMethod: 'compound', bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 251.60, withdrawCond: 'ถอนได้คนเดียว' },
  // ── ตัวอย่างบัญชียอดสูง — ทดสอบถอนเกิน 2,000,000 บาท (ต้องให้หัวหน้าอนุมัติ) ──
  { accNo: '001-2-70020-5', member: '70020', name: 'วรเชษฐ์ ธนพัฒน์', sample: true, dept: 'สำนักงานผู้จัดการ', memberStatus: 'ปฏิบัติงาน',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2015-03-02', rate: 1.25, balance: 3500000.00, status: 'active',
    payrollLinked: true, intMethod: 'compound', bank: 'ธ.กรุงไทย', bankAcc: '982-1-77020-4', bankLinkStatus: 'linked',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 31250.00, withdrawCond: 'ถอนได้คนเดียว' },
  // ── ตัวอย่างวิธีรับ Int./Div. 3 แบบ (ดูที่เมนูแก้ไขรายละเอียดบัญชี › แท็บเงื่อนไข) ──
  { accNo: '001-2-70011-3', member: '70011', name: 'ประภาพร ศรีสวัสดิ์', sample: true, dept: 'กองบริหารทั่วไป', memberStatus: 'ปฏิบัติงาน',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2023-04-03', rate: 1.25, balance: 85400.00, status: 'active',
    payrollLinked: false, intMethod: 'compound', bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 812.40, withdrawCond: 'ถอนได้คนเดียว' },
  { accNo: '001-2-70012-1', member: '70012', name: 'ธนากร วงศ์ไพบูลย์', sample: true, dept: 'กองการเงิน', memberStatus: 'ปฏิบัติงาน',
    typeCode: '11', type: 'ออมทรัพย์พิเศษ', openDate: '2022-11-15', rate: 2.00, balance: 412000.00, status: 'active',
    payrollLinked: false, intMethod: 'toaccount',
    bank: '', bankAcc: '', intToAcc: '001-1-70012-4', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 6180.00, withdrawCond: 'ถอนได้คนเดียว' },
  { accNo: '001-1-70012-4', member: '70012', name: 'ธนากร วงศ์ไพบูลย์', sample: true, dept: 'กองการเงิน', memberStatus: 'ปฏิบัติงาน',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2022-11-15', rate: 1.25, balance: 24350.00, status: 'active',
    payrollLinked: false, intMethod: 'compound', bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 180.25, withdrawCond: 'ถอนได้คนเดียว' },
  { accNo: '001-2-70013-8', member: '70013', name: 'อรวรรณ แก้วมณี', sample: true, dept: 'กองแผนงาน', memberStatus: 'ปฏิบัติงาน',
    typeCode: '11', type: 'ออมทรัพย์พิเศษ', openDate: '2021-06-01', rate: 2.00, balance: 1080500.00, status: 'active',
    payrollLinked: false, intMethod: 'tobank',
    bank: 'ธ.กรุงไทย', bankAcc: '987-0-12345-6', bankAccName: 'อรวรรณ แก้วมณี', bankBranch: 'สาขาแจ้งวัฒนะ', bankLinkStatus: 'linked',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 16207.50, withdrawCond: 'ถอนได้คนเดียว' },
  { accNo: '005-2-90001-6', member: 'L00001', ownerKind: 'juristic', name: 'บริษัท ทรัพย์เจริญพัฒนา จำกัด', dept: 'นิติบุคคลภายนอก', memberStatus: 'ปกติ',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2024-03-01', rate: 1.25, balance: 1250000.00, status: 'active',
    payrollLinked: false, bank: 'ธ.กรุงไทย', bankAcc: '120-6-33041-9', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 9850.00,
    withdrawCond: 'ถอนได้ต้องลงนาม 2 ใน 3 คน\nนายสมชาย ใจดี · กรรมการผู้จัดการ\nนางวิภา จันทร์เพ็ญ · กรรมการ\nนายอนุชา สุขสวัสดิ์ · กรรมการ' },
  { accNo: '001-2-58241-0', member: '58241', name: 'สมชาย ใจดี', dept: 'กองคลัง สำนักงานปลัด', memberStatus: 'ปฏิบัติงาน',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2008-06-01', rate: 1.25, balance: 342850.50, status: 'active',
    payrollLinked: true, bank: 'ธ.กรุงไทย', bankAcc: '982-1-44021-7', bankLinkStatus: 'linked',
    useLoan: false, useFuneral: true, freeQuota: 0, freeUsed: 0, ytdInterest: 3120.40,
    monthlyDeposit: 2000, collectUntil: '999999' },
  { accNo: '002-5-58241-7', member: '58241', name: 'สมชาย ใจดี', dept: 'กองคลัง สำนักงานปลัด', memberStatus: 'ปฏิบัติงาน',
    typeCode: '11', type: 'ออมทรัพย์พิเศษ', openDate: '2015-03-10', rate: 2.75, balance: 680000.00, status: 'active',
    payrollLinked: true, bank: 'ธ.กรุงไทย', bankAcc: '982-1-44021-7', bankLinkStatus: 'linked',
    useLoan: false, useFuneral: false, freeQuota: 1, freeUsed: 0, ytdInterest: 9120.00,
    monthlyDeposit: 5000, collectUntil: '999999' },
  { accNo: '003-1-58241-4', member: '58241', name: 'สมชาย ใจดี', dept: 'กองคลัง สำนักงานปลัด', memberStatus: 'ปฏิบัติงาน',
    typeCode: '12', type: 'ฝากประจำ 12 เดือน', openDate: '2024-01-15', rate: 3.10, balance: 500000.00, status: 'active',
    payrollLinked: false, bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 7750.00, maturityDate: '2025-01-15' },
  // ตัวอย่างหนังสือรับรองภาษี: ฝากประจำที่จ่ายดอกเบี้ยงวด ครึ่งปีหลัง 2568 (INT-2568-02) และหักภาษี 15%
  { accNo: '003-1-70013-5', member: '70013', name: 'อรวรรณ แก้วมณี', sample: true, citizenId: '3-1012-00456-71-2', dept: 'กองบริหารงานบุคคล', memberStatus: 'ปฏิบัติงาน',
    typeCode: '12', type: 'ฝากประจำ 12 เดือน', openDate: '2025-07-01', rate: 3.10, balance: 300000.00, status: 'active',
    payrollLinked: false, bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 4650.00, maturityDate: '2026-07-01', lastIntDate: '2025-12-31' },
  { accNo: '002-5-60112-3', member: '60112', name: 'วิภาวดี รังสิต', dept: 'กองการศึกษา', memberStatus: 'ปฏิบัติงาน',
    typeCode: '11', type: 'ออมทรัพย์พิเศษ', openDate: '2018-07-20', rate: 2.75, balance: 158200.00, status: 'active',
    payrollLinked: true, bank: 'ธ.ออมสิน', bankAcc: '020-6-71188-2', bankLinkStatus: 'linked',
    useLoan: false, useFuneral: true, freeQuota: 1, freeUsed: 1, ytdInterest: 2410.00,
    monthlyDeposit: 3000, collectUntil: '256912' },
  { accNo: '001-2-57003-9', member: '57003', name: 'ธีรพงษ์ มากมี', dept: 'กองช่าง', memberStatus: 'ปฏิบัติงาน',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2009-02-11', rate: 1.25, balance: 89400.25, status: 'active',
    payrollLinked: false, bank: 'ธ.กสิกรไทย', bankAcc: '044-2-90017-5', bankLinkStatus: 'pending',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 740.10 },
  { accNo: '004-9-61580-1', member: '61580', name: 'ปาริชาติ สุขสวัสดิ์', dept: 'สำนักปลัด', memberStatus: 'ลาออก',
    typeCode: '10', type: 'ออมทรัพย์', openDate: '2016-05-05', rate: 1.25, balance: 12050.00, status: 'active',
    payrollLinked: false, bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: false, freeQuota: 0, freeUsed: 0, ytdInterest: 95.20 },
  // เงินฝากสำหรับหัก ฌปท / ฌาปนกิจ (ประเภท 14) — เงินพักรอนำส่งกองทุน (แสดงในใบสถานะการเงิน “เงินฝากกองทุนฯ”)
  { accNo: '014-2-58241-3', member: '58241', name: 'สมชาย ใจดี', dept: 'กองคลัง สำนักงานปลัด', memberStatus: 'ปฏิบัติงาน',
    typeCode: '14', type: 'เงินฝากสำหรับหัก ฌปท / ฌาปนกิจ', openDate: '2016-02-01', rate: 0.50, balance: 18650.00, status: 'active',
    payrollLinked: true, bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: true, freeQuota: 0, freeUsed: 0, ytdInterest: 82.15 },
  { accNo: '014-2-70012-8', member: '70012', name: 'ธนากร วงศ์ไพบูลย์', dept: 'กองการเงิน', memberStatus: 'ปฏิบัติงาน',
    typeCode: '14', type: 'เงินฝากสำหรับหัก ฌปท / ฌาปนกิจ', openDate: '2018-07-01', rate: 0.50, balance: 9420.00, status: 'active',
    payrollLinked: true, bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: true, freeQuota: 0, freeUsed: 0, ytdInterest: 41.30 },
  { accNo: '014-2-70013-6', member: '70013', name: 'อรวรรณ แก้วมณี', dept: 'กองแผนงาน', memberStatus: 'ปฏิบัติงาน',
    typeCode: '14', type: 'เงินฝากสำหรับหัก ฌปท / ฌาปนกิจ', openDate: '2021-06-01', rate: 0.50, balance: 12780.00, status: 'active',
    payrollLinked: true, bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: true, freeQuota: 0, freeUsed: 0, ytdInterest: 55.60 },
  { accNo: '014-2-60112-0', member: '60112', name: 'วิภาวดี รังสิต', dept: 'กองการศึกษา', memberStatus: 'ปฏิบัติงาน',
    typeCode: '14', type: 'เงินฝากสำหรับหัก ฌปท / ฌาปนกิจ', openDate: '2019-03-01', rate: 0.50, balance: 7350.00, status: 'active',
    payrollLinked: true, bank: '', bankAcc: '', bankLinkStatus: 'none',
    useLoan: false, useFuneral: true, freeQuota: 0, freeUsed: 0, ytdInterest: 30.25 },
];

// สมาชิกที่ค้นเจอได้ตอนเปิดบัญชี (รวมรายที่ยังไม่มีบัญชี)
window.DEP_TXN_MEMBERS = [
  { code: '70011', mobile: '081-552-0193', name: 'ประภาพร ศรีสวัสดิ์', dept: 'กองบริหารทั่วไป', deptCode: '0102', status: 'ปฏิบัติงาน', citizenId: '3-1012-00487-15-3' },
  { code: '70012', mobile: '089-120-7744', name: 'ธนากร วงศ์ไพบูลย์', dept: 'กองการเงิน', deptCode: '0201', status: 'ปฏิบัติงาน', citizenId: '1-1020-00915-62-8' },
  { code: '70013', mobile: '086-334-9051', name: 'อรวรรณ แก้วมณี', dept: 'กองแผนงาน', deptCode: '0601', status: 'ปฏิบัติงาน', citizenId: '3-1006-01128-44-7',
    bank: 'ธ.กรุงไทย', bankBranch: 'สาขาแจ้งวัฒนะ', bankAcc: '987-0-12345-6', bankAccName: 'อรวรรณ แก้วมณี' },
  { code: '58241', mobile: '081-245-6612', name: 'สมชาย ใจดี',        dept: 'กองคลัง สำนักงานปลัด', deptCode: '0801', status: 'ปฏิบัติงาน', citizenId: '3-1019-00821-45-3',
    bank: 'ธ. กรุงไทย จำกัด (มหาชน)',  bankBranch: 'สาขา แจ้งวัฒนะ',  bankAcc: '308-0-54335-1', bankAccName: 'สมชาย ใจดี' },
  { code: '60112', mobile: '089-331-0457', name: 'วิภาวดี รังสิต',     dept: 'กองการศึกษา',         deptCode: '0501', status: 'ปฏิบัติงาน', citizenId: '1-1099-00214-22-1',
    bank: 'ธ. ไทยพาณิชย์ จำกัด (มหาชน)', bankBranch: 'สาขา งามวงศ์วาน', bankAcc: '421-2-08817-6', bankAccName: 'วิภาวดี รังสิต' },
  { code: '57003', mobile: '086-772-1309', name: 'ธีรพงษ์ มากมี',      dept: 'กองช่าง',             deptCode: '0301', status: 'ปฏิบัติงาน', citizenId: '3-1018-00112-87-4',
    bank: 'ธ. กสิกรไทย จำกัด (มหาชน)',  bankBranch: 'สาขา ปากเกร็ด',   bankAcc: '271-1-05529-8', bankAccName: 'ธีรพงษ์ มากมี' },
  { code: '62880', mobile: '092-418-5520', name: 'อรอุมา เพชรรัตน์',   dept: 'กองสาธารณสุข',        deptCode: '0901', status: 'ปฏิบัติงาน', citizenId: '1-1037-00455-09-2',
    bank: 'ธ. ออมสิน',                 bankBranch: 'สาขา หลักสี่',     bankAcc: '142-0-77105-8', bankAccName: 'อรอุมา เพชรรัตน์' },
  { code: '61580', mobile: '083-650-2291', name: 'ปาริชาติ สุขสวัสดิ์', dept: 'สำนักปลัด',           deptCode: '0101', status: 'ลาออก',     citizenId: '3-1009-00781-33-8',
    bank: 'ธ. กรุงไทย จำกัด (มหาชน)',  bankBranch: 'สาขา ไปรษณีย์ไทย (กสท)', bankAcc: '093-6-01847-2', bankAccName: 'ปาริชาติ สุขสวัสดิ์' },
];

window.DEP_DEPOSIT_CHANNELS = [
  { id: 'cash',    label: 'เงินสด',            needRef: false },
  { id: 'cheque',  label: 'เช็ค',              needRef: true  },
  { id: 'transfer',label: 'เงินโอน',           needRef: true  },
  { id: 'counter', label: 'Counter Service',   needRef: true  },
  { id: 'bill',    label: 'Bill Payment',      needRef: true  },
  { id: 'loan',    label: 'โอนจากระบบเงินกู้', needRef: true  },
  { id: 'agent',   label: 'รับจากตัวแทน',      needRef: true  },
];
window.DEP_WITHDRAW_METHODS = [
  { id: 'cash',     label: 'เงินสด' },
  { id: 'transfer', label: 'โอนเข้าบัญชีธนาคาร' },
  { id: 'cheque',   label: 'เช็ค' },
];
window.DEP_BANKS = ['ธ.กรุงไทย', 'ธ.ออมสิน', 'ธ.กสิกรไทย', 'ธ.ไทยพาณิชย์', 'ธ.กรุงเทพ', 'ธ.ทหารไทยธนชาต'];

// ─── เลขที่สมุดคู่ฝากของบัญชีตัวอย่าง
//  บัญชีเดิมใช้เลขระบบเก่า (10 หลัก ขึ้นต้นด้วย 0) · บางบัญชีออกสมุดเล่มใหม่แล้ว จึงได้เลขระบบใหม่ TTYYNNNNNN
const DEP_BOOK_SEED = {
  '001-2-58241-0': [{ no: '0000020317', issuedAt: '2008-06-01', reason: 'สมุดเดิม (ระบบเก่า)', status: 'active' }],
  '002-5-60112-3': [{ no: '0000020435', issuedAt: '2018-07-20', reason: 'สมุดเดิม (ระบบเก่า)', status: 'active' }],
  '001-2-57003-9': [{ no: '0000020553', issuedAt: '2009-02-11', reason: 'สมุดเดิม (ระบบเก่า)', status: 'active' }],
  '001-2-70011-3': [{ no: '0000031842', issuedAt: '2023-04-03', reason: 'สมุดเดิม (ระบบเก่า)', status: 'active' }],
  '001-1-70012-4': [{ no: '0000028716', issuedAt: '2022-11-15', reason: 'สมุดเดิม (ระบบเก่า)', status: 'active' }],
  '001-2-70013-8': [{ no: '0000026509', issuedAt: '2021-06-01', reason: 'สมุดเดิม (ระบบเก่า)', status: 'active' }],
  '002-5-58241-7': [{ no: '0000024188', issuedAt: '2015-03-10', reason: 'สมุดเดิม (ระบบเก่า)', status: 'active' }],
  '004-9-61580-1': [{ no: '0000025930', issuedAt: '2016-05-05', reason: 'สมุดเดิม (ระบบเก่า)', status: 'active' }],
  '005-2-90001-6': [{ no: '0000032011', issuedAt: '2024-03-01', reason: 'สมุดเดิม (ระบบเก่า)', status: 'active' }],
  '001-2-70020-5': [{ no: '1068000001', issuedAt: '2025-08-12', reason: 'สมุดเต็มเล่ม', status: 'active', by: 'จันทร์เพ็ญ มาลี' }, { no: '0000019774', issuedAt: '2015-03-02', reason: 'สมุดเดิม (ระบบเก่า)', status: 'full', closedAt: '2025-08-12', closeReason: 'สมุดเต็มเล่ม' }],
  '001-2-70012-1': [{ no: '1168000001', issuedAt: '2025-11-03', reason: 'สมุดชำรุด', status: 'active', by: 'จันทร์เพ็ญ มาลี' }, { no: '0000027650', issuedAt: '2022-11-15', reason: 'สมุดเดิม (ระบบเก่า)', status: 'damaged', closedAt: '2025-11-03', closeReason: 'สมุดชำรุด' }],
  '003-1-58241-4': [{ no: '1269000001', issuedAt: '2026-01-15', reason: 'สมุดเต็มเล่ม', status: 'active', by: 'จันทร์เพ็ญ มาลี' }, { no: '0000029904', issuedAt: '2024-01-15', reason: 'สมุดเดิม (ระบบเก่า)', status: 'full', closedAt: '2026-01-15', closeReason: 'สมุดเต็มเล่ม' }],
};
// เติมเลขที่สมุดให้บัญชีตัวอย่างที่ยังไม่มีเลข (ไม่ทับเลขที่ออกแล้ว / บัญชีที่ไม่มีสมุด)
// เลขตัวอย่างรูปแบบก่อนหน้า (T-YY-NNNNNN-C) → รูปแบบ TTYYNNNNNN
const DEP_BOOK_RENUM = { '1680000013': '1068000001', '2680000011': '1168000001', '3690000017': '1269000001' };
const depBookSeedApply = (a0) => {
  let a = a0;
  if (a && (DEP_BOOK_RENUM[a.certNo] || (a.bookHistory || []).some(h => DEP_BOOK_RENUM[h.no]))) {
    a = { ...a, certNo: DEP_BOOK_RENUM[a.certNo] || a.certNo, bookHistory: (a.bookHistory || []).map(h => DEP_BOOK_RENUM[h.no] ? { ...h, no: DEP_BOOK_RENUM[h.no] } : h) };
  }
  const b = a && DEP_BOOK_SEED[a.accNo];
  if (!b || a.noBook || a.certNo || (a.bookHistory || []).length) return a;
  return { ...a, certNo: b[0].no, bookHistory: b.map(h => ({ ...h })) };
};

// ─── localStorage: บัญชี + ledger ────────────────────────────────────
window.depTxnLoadAccounts = function () {
  try {
    const s = localStorage.getItem('dep_txn_accounts');
    if (s) {
      // บัญชีตัวอย่างที่เลิกใช้แล้ว — ลบออกจากข้อมูลที่บันทึกไว้
      const list = JSON.parse(s).filter(x => !['003-1-00009-2'].includes(x.accNo));
      const have = new Set(list.map(x => x.accNo));
      window.DEP_TXN_ACCOUNTS_SEED.filter(x => x.sample).forEach(x => {
        const o = list.find(y => y.accNo === x.accNo);
        if (o) { o.name = x.name; if (x.bankAccName) o.bankAccName = x.bankAccName; }
      });
      window.DEP_TXN_ACCOUNTS_SEED.forEach(x => { if (!have.has(x.accNo)) list.push({ ...x }); });
      depMonthlyDemoPatch(list);
      return depMonthlyAutoApply(list.map(depBookSeedApply));
    }
  } catch (e) {}
  depMonthlyDemoFreeze();
  return depMonthlyAutoApply(window.DEP_TXN_ACCOUNTS_SEED.map(a => depBookSeedApply({ ...a })));
};
window.depTxnSaveAccounts = function (list) { try { localStorage.setItem('dep_txn_accounts', JSON.stringify(list)); } catch (e) {} };
window.depTxnLoadLedger = function () {
  try { const s = localStorage.getItem('dep_txn_ledger'); if (s) return JSON.parse(s); } catch (e) {}
  return [];
};
window.depTxnSaveLedger = function (list) { try { localStorage.setItem('dep_txn_ledger', JSON.stringify(list)); } catch (e) {} };

// เลขที่รายการ TX-yyyy-mm-#### (running)
window.depTxnNextId = function () {
  let n = 4400;
  try { n = parseInt(localStorage.getItem('dep_txn_seq') || '4400', 10) + 1; localStorage.setItem('dep_txn_seq', String(n)); } catch (e) {}
  const d = new Date();
  const yy = d.getFullYear() + 543;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `TX-${yy}-${mm}-${n}`;
};

// ════════════════════════════════════════════════════════════════════
//  เปลี่ยนแปลงฝากรายเดือน — ประวัติคำขอ + เลขที่คำร้อง (running)
// ════════════════════════════════════════════════════════════════════
//  source: open = ตั้งยอดตอนเปิดบัญชี · legacy = ยอดยกมาจากระบบเดิม · kind: first = ตั้งยอดครั้งแรก
//  status: applied (มีผลแล้ว) · pending (รอมีผล) · replaced (ยกเลิก — มีคำร้องใหม่)
window.DEP_MONTHLY_HISTORY_SEED = [
  { id: 'DMC-2569-0031', accNo: '002-5-58241-7', member: '58241', reqDate: '2026-06-10', date: '2026-07-01',
    oldAmount: 5000, newAmount: 6000, collectUntil: '9999999', by: 'จันทร์เพ็ญ มาลี', note: 'ขอเพิ่มยอดตั้งแต่งวด ก.ค. 2569', status: 'pending' },
  { id: 'DMC-2568-0150', accNo: '001-1-70012-4', member: '70012', reqDate: '2025-09-25', date: '2025-10-01',
    oldAmount: 0, newAmount: 500, collectUntil: '256903', by: 'ประไพ ศรีทอง', note: 'ขอหักถึง มี.ค. 2569', kind: 'first', status: 'applied' },
  { id: 'MIG-001-2-57003-9', accNo: '001-2-57003-9', member: '57003', reqDate: '2024-07-01', date: '2024-07-01',
    oldAmount: 0, newAmount: 1500, collectUntil: '9999999', by: 'ระบบ (ย้ายข้อมูล)', note: '', source: 'legacy', status: 'applied' },
  { id: 'MIG-004-9-61580-1', accNo: '004-9-61580-1', member: '61580', reqDate: '2024-07-01', date: '2024-07-01',
    oldAmount: 0, newAmount: 500, collectUntil: '9999999', by: 'ระบบ (ย้ายข้อมูล)', note: '', source: 'legacy', status: 'applied' },
  { id: 'OPEN-001-2-70020-5', accNo: '001-2-70020-5', member: '70020', reqDate: '2015-03-02', date: '2015-03-02',
    oldAmount: 0, newAmount: 1000, collectUntil: '9999999', by: 'ประภาส ทองสุข', note: '', source: 'open', status: 'applied' },
  { id: 'OPEN-001-2-70013-8', accNo: '001-2-70013-8', member: '70013', reqDate: '2021-06-01', date: '2021-06-01',
    oldAmount: 0, newAmount: 2000, collectUntil: '9999999', by: 'ประภาส ทองสุข', note: '', source: 'open', status: 'applied' },
  { id: 'DMC-2569-0007', accNo: '001-2-58241-0', member: '58241', date: '2026-01-05',
    oldAmount: 1500, newAmount: 2000, collectUntil: '999999', by: 'จันทร์เพ็ญ มาลี', note: 'สมาชิกขอเพิ่มยอดฝากรายเดือน' },
  { id: 'DMC-2568-0142', accNo: '001-2-58241-0', member: '58241', date: '2025-04-01',
    oldAmount: 1000, newAmount: 1500, collectUntil: '999999', by: 'ประไพ ศรีทอง', note: 'ปรับตามฐานเงินเดือนใหม่' },
  { id: 'DMC-2568-0098', accNo: '002-5-58241-7', member: '58241', date: '2025-02-14',
    oldAmount: 3000, newAmount: 5000, collectUntil: '999999', by: 'จันทร์เพ็ญ มาลี', note: '' },
  { id: 'DMC-2568-0071', accNo: '002-5-60112-3', member: '60112', date: '2025-01-20',
    oldAmount: 2000, newAmount: 3000, collectUntil: '256912', by: 'ประไพ ศรีทอง', note: 'กำหนดหักถึง ธ.ค. 2569' },
];
window.depMonthlyLoadHistory = function () {
  try {
    const s = localStorage.getItem('dep_monthly_history');
    if (s) {
      let list = JSON.parse(s);
      // ตัวอย่างชุดใหม่ (ครั้งเดียว) — เติมเฉพาะรายการที่ยังไม่มี
      if (localStorage.getItem('dep_monthly_demo_hist_v1') !== '1') {
        const have = new Set(list.map(h => h.id));
        list = [...list, ...window.DEP_MONTHLY_HISTORY_SEED.filter(h => !have.has(h.id)).map(h => ({ ...h }))];
        localStorage.setItem('dep_monthly_history', JSON.stringify(list));
        localStorage.setItem('dep_monthly_demo_hist_v1', '1');
      }
      return list;
    }
  } catch (e) {}
  return window.DEP_MONTHLY_HISTORY_SEED.map(h => ({ ...h }));
};
window.depMonthlySaveHistory = function (list) { try { localStorage.setItem('dep_monthly_history', JSON.stringify(list)); } catch (e) {} };

// ════════════════════════════════════════════════════════════════════
//  ฝากรายเดือน — ตัวช่วยกลาง (ใช้ร่วม: เปลี่ยนแปลงฝากรายเดือน · เปิดบัญชี · ประมวลผลตัดยอดเงินฝาก)
// ════════════════════════════════════════════════════════════════════
// ผู้ใช้ที่ล็อกอิน (ตามแถบด้านบน / เปิดเคาน์เตอร์)
window.depOpsUser = () => {
  try { if (window.depCtMe) { const u = window.depCtMe(); if (u && u.name) return u.name; } } catch (e) {}
  return window.LC_USER || window.DN_USER || window.DEP_OPS_USER || '—';
};
// ข้อมูลสมาชิกล่าสุดจากทะเบียนสมาชิก (ชื่อ · สังกัด · สถานะ) — บุคคล/นิติบุคคลภายนอกจากทะเบียนบุคคลภายนอก
window.depMemberLive = (code) => {
  const c = String(code || '');
  if (!c) return null;
  const m = (window.DEP_TXN_MEMBERS || []).find(x => x.code === c)
    || (window.MEMBERS_LIST || []).find(x => x.code === c || String(x.code).replace(/^M-0*/, '') === c.replace(/^0+/, ''));
  if (m) return { name: m.name, dept: m.dept || '', status: m.status || m.workStatus || '' };
  const ext = (window.depExtPersonsLoad ? window.depExtPersonsLoad() : (window.DEP_EXT_PERSON_SEED || [])).find(p => p.code === c);
  if (ext) return { name: ext.name || ext.nameTh || '', dept: ext.kind === 'juristic' ? 'นิติบุคคลภายนอก' : 'บุคคลภายนอก', status: 'ปกติ' };
  return null;
};
window.depMemberGone = (status) => /ลาออก|เสียชีวิต|พ้นสภาพ|ให้ออก/.test(String(status || ''));
// งวด YYYYMM (พ.ศ.) ของวันที่ — ไม่ส่งวันที่ = งวดตามวันทำการ
window.depPeriodOf = (iso) => {
  const t = String(iso || (window.dpcToday ? window.dpcToday() : new Date().toISOString().slice(0, 10)));
  return String(Number(t.slice(0, 4)) + 543) + t.slice(5, 7);
};
window.depCollectAll = (cu) => { const s = String(cu == null ? '' : cu).trim(); return !s || /^9{6,7}$/.test(s); };
// สถานะฝากรายเดือนของบัญชี ณ งวด — active = ต้องเรียกเก็บ · expired = เลยงวดเรียกเก็บถึงแล้ว · stopped = ตั้งยอด 0 (หยุดหัก)
//  notStarted = ยังไม่ถึงงวดเริ่มเรียกเก็บ (collectFrom — กำหนดตอนเปิดบัญชี)
window.depMonthlyState = (a, period) => {
  const amt = Number(a && a.monthlyDeposit) || 0;
  if (amt <= 0) return { amt: 0, active: false, expired: false, stopped: !!a && a.monthlyDeposit != null && Number(a.monthlyDeposit) === 0 };
  const p = period || window.depPeriodOf();
  const expired = !window.depCollectAll(a.collectUntil) && String(a.collectUntil) < p;
  const notStarted = !expired && /^\d{6}$/.test(String(a.collectFrom || '')) && String(a.collectFrom) > p;
  return { amt, active: !expired && !notStarted, expired, notStarted, stopped: false };
};
// ยอดรอมีผลที่ถึงวันที่มีผลแล้ว → ใช้กับบัญชี + ปรับสถานะผูกหักเงินเดือน + ประวัติเป็น "มีผลแล้ว"
window.depMonthlyApplyDue = (accounts, history) => {
  const t = window.dpcToday ? window.dpcToday() : new Date().toISOString().slice(0, 10);
  let changed = false; const applied = [];
  const accs = accounts.map(a => {
    const p = a.monthlyPending;
    if (!p || !p.effDate || p.effDate > t) return a;
    changed = true; applied.push(p.reqNo);
    const { monthlyPending, ...rest } = a;
    return { ...rest, monthlyDeposit: p.amount, collectUntil: p.collectUntil, payrollLinked: Number(p.amount) > 0 };
  });
  const hist = applied.length ? history.map(h => applied.includes(h.id) && h.status === 'pending' ? { ...h, status: 'applied' } : h) : history;
  return { changed, accs, hist };
};
// เรียกตอนโหลดบัญชีทุกครั้ง — ไม่ต้องรอเปิดหน้าเปลี่ยนแปลงฝากรายเดือน
function depMonthlyAutoApply(list) {
  try {
    const t = window.dpcToday ? window.dpcToday() : new Date().toISOString().slice(0, 10);
    if (!list.some(a => a.monthlyPending && a.monthlyPending.effDate && a.monthlyPending.effDate <= t)) return list;
    const r = window.depMonthlyApplyDue(list, window.depMonthlyLoadHistory());
    window.depTxnSaveAccounts(r.accs); window.depMonthlySaveHistory(r.hist);
    return r.accs;
  } catch (e) { return list; }
}
// ── บัญชีตัวอย่างฝากรายเดือน (ครบทุกกรณี) — ใช้ทั้งข้อมูลตั้งต้นและเติมให้ข้อมูลที่บันทึกไว้แล้ว (ครั้งเดียว)
const DEP_MONTHLY_DEMO = {
  '001-2-70020-5': { monthlyDeposit: 1000, collectUntil: '9999999', payrollLinked: true },      // ตั้งยอดตอนเปิดบัญชี
  '001-2-70013-8': { monthlyDeposit: 2000, collectUntil: '9999999', payrollLinked: true },      // อายัดห้ามฝาก
  '001-2-57003-9': { monthlyDeposit: 1500, collectUntil: '9999999', payrollLinked: true },      // ยกมาจากระบบเดิม
  '004-9-61580-1': { monthlyDeposit: 500,  collectUntil: '9999999', payrollLinked: true },      // สมาชิกลาออก
  '001-1-70012-4': { monthlyDeposit: 500,  collectUntil: '256903',  payrollLinked: true },      // หมดงวดเรียกเก็บ
  '002-5-58241-7': { monthlyPending: { reqNo: 'DMC-2569-0031', amount: 6000, collectUntil: '9999999', effDate: '2026-07-01' } }, // รอมีผล
};
window.DEP_TXN_ACCOUNTS_SEED.forEach(a => { if (DEP_MONTHLY_DEMO[a.accNo]) Object.assign(a, DEP_MONTHLY_DEMO[a.accNo]); });
function depMonthlyDemoFreeze() {
  try {
    if (localStorage.getItem('dep_monthly_demo_frz_v1') === '1') return;
    const m = JSON.parse(localStorage.getItem('dep_freezes') || '{}');
    if (!m['001-2-70013-8']) {
      m['001-2-70013-8'] = { type: '5', label: 'อายัดห้ามฝากเงิน', reason: 'ตัวอย่าง — รอตรวจสอบแหล่งที่มาของเงิน', mode: 'full', amount: 0,
        date: '2026-06-01', by: 'จันทร์เพ็ญ มาลี', approveStatus: 'approved', apvNo: 'APV-2569-S0009', reqNo: 'FRZ-2569-S009', prev: null };
      localStorage.setItem('dep_freezes', JSON.stringify(m));
    }
    localStorage.setItem('dep_monthly_demo_frz_v1', '1');
  } catch (e) {}
}
function depMonthlyDemoPatch(list) {
  try {
    depMonthlyDemoFreeze();
    if (localStorage.getItem('dep_monthly_demo_acc_v1') === '1') return;
    list.forEach(a => {
      const d = DEP_MONTHLY_DEMO[a.accNo];
      if (d && !(Number(a.monthlyDeposit) > 0 && !d.monthlyPending) && !a.monthlyPending) Object.assign(a, d);
    });
    localStorage.setItem('dep_txn_accounts', JSON.stringify(list));
    localStorage.setItem('dep_monthly_demo_acc_v1', '1');
  } catch (e) {}
}
// เลขที่คำร้อง DMC-yyyy-#### (running ต่อปี พ.ศ.)
window.depMonthlyNextReqNo = function () {
  const be = new Date().getFullYear() + 543;
  let n = 200;
  try { n = parseInt(localStorage.getItem('dep_monthly_seq') || '200', 10) + 1; localStorage.setItem('dep_monthly_seq', String(n)); } catch (e) {}
  return `DMC-${be}-${String(n).padStart(4, '0')}`;
};

// สร้างเลขที่บัญชีตามรูปแบบสหกรณ์: {type3}-{cd}-{member5}-{seq}
window.depGenAccNo = function (typeCode, member, existing) {
  const map = { '10': '001', '11': '002', '12': '003', '13': '005', '14': '006', S01: '001', S02: '002', F12: '003', F24: '003', L90: '005', W10: '006' };
  const pre = map[typeCode] || '009';
  const cd = (typeCode.charCodeAt(0) % 9) + 1;
  const m5 = String(member).slice(-5).padStart(5, '0');
  let seq = 0;
  while (existing.some(a => a.accNo === `${pre}-${cd}-${m5}-${seq}`)) seq++;
  return `${pre}-${cd}-${m5}-${seq}`;
};

// ════════════════════════════════════════════════════════════════════
//  ทะเบียนบุคคลภายนอก — ใช้อ้างอิงตอนเปิดบัญชีเงินฝากให้ผู้ที่ไม่ใช่สมาชิก
//  (บุคคลธรรมดา / นิติบุคคล) — เพิ่ม/แก้ไขจากเมนู "ข้อมูลบุคคลภายนอก"
// ════════════════════════════════════════════════════════════════════
window.DEP_EXT_PERSON_TITLES = ['นาย', 'นาง', 'นางสาว', 'ว่าที่ ร.ต.', 'ดร.'];

window.DEP_EXT_PERSON_SEED = [
  { id: 'EX-0001', code: 'E00001', kind: 'person', title: 'นาย', firstName: 'ประสิทธิ์', lastName: 'วงศ์อารีย์',
    citizenId: '3-1005-00214-88-1', taxId: '', addr: '128/4', moo: '5', village: 'บ้านสวนหลวง', soi: 'ประชาราษฎร์ 12',
    road: 'ประชาราษฎร์', province: 'นนทบุรี', amphoe: 'ปากเกร็ด', tambon: 'บางตลาด', zipcode: '11120',
    phone: '02-583-2210', mobile: '081-234-5678', email: 'prasit.w@example.com', note: 'ผู้ฝากร่วมบัญชีสมาชิก 58241' },
  { id: 'EX-0002', code: 'E00002', kind: 'person', title: 'นางสาว', firstName: 'อรวรรณ', lastName: 'ทองสุข',
    citizenId: '1-1099-00841-20-6', taxId: '', addr: '55', moo: '-', village: '', soi: 'ลาดพร้าว 71',
    road: 'ลาดพร้าว', province: 'กรุงเทพมหานคร', amphoe: 'จตุจักร', tambon: 'ลาดยาว', zipcode: '10900',
    phone: '', mobile: '089-556-7788', email: 'orawan.t@example.com', note: '' },
  { id: 'EX-0003', code: 'L00001', kind: 'juristic', title: '', firstName: '', lastName: '',
    orgName: 'บริษัท ทรัพย์เจริญพัฒนา จำกัด', citizenId: '', taxId: '0-1055-61023-45-8',
    addr: '99/1', moo: '3', village: '', soi: '', road: 'ติวานนท์', province: 'ปทุมธานี', amphoe: 'เมืองปทุมธานี',
    tambon: 'บ้านกลาง', zipcode: '12000', phone: '02-975-1100', mobile: '', email: 'contact@subcharoen.co.th',
    note: 'คู่สัญญาโครงการ — เปิดบัญชีออมทรัพย์นิติบุคคล' },
  { id: 'EX-0004', code: 'L00002', kind: 'juristic', title: '', firstName: '', lastName: '',
    orgName: 'ห้างหุ้นส่วนจำกัด สยามโทรคมนาคมบริการ', citizenId: '', taxId: '0-1035-58012-77-3',
    addr: '45/12', moo: '-', village: '', soi: 'แจ้งวัฒนะ 14', road: 'แจ้งวัฒนะ', province: 'กรุงเทพมหานคร', amphoe: 'หลักสี่',
    tambon: 'ทุ่งสองห้อง', zipcode: '10210', phone: '02-576-3344', mobile: '086-221-4410', email: 'office@siamtelecom-service.co.th',
    note: 'ผู้รับเหมาซ่อมบำรุงอุปกรณ์สื่อสาร' },
  { id: 'EX-0005', code: 'L00003', kind: 'juristic', title: '', firstName: '', lastName: '',
    orgName: 'มูลนิธิเพื่อการศึกษาบุตรพนักงาน กสท', citizenId: '', taxId: '0-9940-00321-15-6',
    addr: '99', moo: '-', village: '', soi: '', road: 'แจ้งวัฒนะ', province: 'กรุงเทพมหานคร', amphoe: 'หลักสี่',
    tambon: 'ทุ่งสองห้อง', zipcode: '10210', phone: '02-104-2200', mobile: '', email: 'foundation@catedu.or.th',
    note: 'บัญชีมูลนิธิ — ผู้มีอำนาจลงนาม 2 ใน 3 คน' },
  { id: 'EX-0006', code: 'L00004', kind: 'juristic', title: '', firstName: '', lastName: '',
    orgName: 'บริษัท ดิจิทัลเน็ตเวิร์ค โซลูชั่น จำกัด (มหาชน)', citizenId: '', taxId: '0-1075-63004-21-9',
    addr: '388', moo: '-', village: '', soi: '', road: 'พหลโยธิน', province: 'กรุงเทพมหานคร', amphoe: 'พญาไท',
    tambon: 'สามเสนใน', zipcode: '10400', phone: '02-279-8800', mobile: '081-990-1122', email: 'treasury@dns-pcl.co.th',
    note: 'บริษัทมหาชน — ฝากเงินระยะสั้น' },
];

window.depExtPersonsSave = function (list) { try { localStorage.setItem('dep_ext_persons', JSON.stringify(list)); } catch (e) {} };
// รหัสทะเบียน: บุคคลภายนอก E##### · นิติบุคคลภายนอก L#####
const depExtPrefix = (kind) => (kind === 'juristic' ? 'L' : 'E');
window.depExtPersonsLoad = function () {
  let list = null;
  try { const s = localStorage.getItem('dep_ext_persons'); if (s) list = JSON.parse(s); } catch (e) {}
  if (!list) {
    // โปรไฟล์ใหม่ได้ตัวอย่างครบอยู่แล้ว — จดว่าเติมแล้ว เพื่อไม่ให้รายการที่ลบภายหลังถูกเติมกลับ
    try { localStorage.setItem('dep_ext_persons_seeded', JSON.stringify(['EX-0004', 'EX-0005', 'EX-0006'])); } catch (e) {}
    return window.DEP_EXT_PERSON_SEED.map(p => ({ ...p }));
  }
  // แปลงรหัสรูปแบบเดิม EXT-##### → E/L ตามประเภท (รันเลขต่อแยกแต่ละประเภท)
  if (list.some(p => /^EXT-/.test(String(p.code)))) {
    const seq = { E: 0, L: 0 };
    list.forEach(p => { const m = String(p.code).match(/^([EL])(\d{5})$/); if (m) seq[m[1]] = Math.max(seq[m[1]], +m[2]); });
    list = list.slice().reverse().map(p => {
      if (!/^EXT-/.test(String(p.code))) return p;
      const px = depExtPrefix(p.kind); seq[px] += 1;
      return { ...p, code: px + String(seq[px]).padStart(5, '0') };
    }).reverse();
    window.depExtPersonsSave(list);
  }
  // เติมตัวอย่างเพิ่มเติมครั้งเดียว — รายการที่เจ้าหน้าที่ลบไปแล้วจะไม่กลับมา
  let seeded = [];
  try { seeded = JSON.parse(localStorage.getItem('dep_ext_persons_seeded') || '[]'); } catch (e) {}
  const EXTRA = ['EX-0004', 'EX-0005', 'EX-0006'];
  const pending = EXTRA.filter(id => !seeded.includes(id));
  if (pending.length) {
    const have = new Set(list.map(p => p.id)), haveCode = new Set(list.map(p => p.code));
    const add = window.DEP_EXT_PERSON_SEED.filter(p => pending.includes(p.id) && !have.has(p.id) && !haveCode.has(p.code));
    if (add.length) { list = [...list, ...add.map(p => ({ ...p }))]; window.depExtPersonsSave(list); }
    try { localStorage.setItem('dep_ext_persons_seeded', JSON.stringify([...seeded, ...pending])); } catch (e) {}
  }
  return list;
};

// รหัสทะเบียนถัดไป — แยกเลขรันตามประเภท (E = บุคคลภายนอก · L = นิติบุคคลภายนอก)
window.depExtPersonNextCode = function (list, kind) {
  const px = depExtPrefix(kind);
  const nums = (list || []).filter(p => String(p.code).charAt(0) === px)
    .map(p => parseInt(String(p.code).slice(1), 10) || 0);
  return px + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(5, '0');
};

// ชื่อเต็มของบุคคล/นิติบุคคลในทะเบียน
window.depExtPersonName = function (p) {
  if (!p) return '';
  if (p.kind === 'juristic') return p.orgName || '';
  return [p.title, p.firstName, p.lastName].filter(Boolean).join(' ');
};
