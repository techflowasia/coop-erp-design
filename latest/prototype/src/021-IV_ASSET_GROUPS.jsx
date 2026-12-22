// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน — ค่าคงที่
//  • ประเภทสินทรัพย์ลงทุน (IV_ASSET_TYPE_SEED)
//  • ผู้ออกหลักทรัพย์ / คู่สัญญา (IV_ISSUER_SEED)
//  • วงเงินลงทุนประจำปี (IV_LIMIT_SEED)
// ════════════════════════════════════════════════════════════════════

// กลุ่มสินทรัพย์ และระดับความเสี่ยง (ใช้ร่วมกันทั้งหน้าจอ)
// กลุ่มสินทรัพย์ตั้งต้น 5 กลุ่มตามชุดข้อมูลตั้งต้นของฐานข้อมูล (รอบ 7 · FND-4891)
window.IV_ASSET_GROUPS = ['สหกรณ์', 'ธนาคาร', 'บริษัทเงินทุนหลักทรัพย์', 'รัฐบาลและรัฐวิสาหกิจ', 'บริษัทเอกชนในตลาดหลักทรัพย์'];
window.IV_RISK = {
  'ต่ำ':      { label: 'ต่ำ',      pill: 'ok',      order: 1 },
  'ปานกลาง':  { label: 'ปานกลาง',  pill: 'warn',    order: 2 },
  'สูง':      { label: 'สูง',      pill: 'bad',     order: 3 },
};
// ประเภทผู้ออกตั้งต้น (ทางสำรองเมื่อยังไม่มีเมนูประเภทผู้ออก) · ชื่อประเภทที่ 4 ตามฐานข้อมูล (DEC-870 ข้อ 13)
window.IV_ISSUER_TYPES = ['ธนาคาร', 'รัฐบาล', 'รัฐวิสาหกิจ', 'เอกชน', 'สหกรณ์', 'ชุมนุมสหกรณ์', 'บริษัทเงินทุนหลักทรัพย์/บริษัทจัดการกองทุน'];

// รูปแบบการบันทึกมูลค่าการลงทุน และหน่วยระยะเวลาอายุตราสาร
window.IV_VALUATION_MODES = {
  'value': { label: 'มูลค่า (บาท)', short: 'มูลค่า', hint: 'บันทึกการลงทุนเป็นจำนวนเงิน (บาท)', pill: 'info' },
  'unit':  { label: 'หน่วยลงทุน', short: 'หน่วย', hint: 'บันทึกเป็นจำนวนหน่วย × ราคา/มูลค่าต่อหน่วย', pill: 'primary' },
};
window.IV_TERM_UNITS = ['วัน', 'เดือน', 'ปี'];
window.IV_ISSUER_TYPE_PILL = {
  'ธนาคาร':     'info',
  'รัฐบาล':     'ok',
  'รัฐวิสาหกิจ': 'primary',
  'เอกชน':      'neutral', 'สหกรณ์': 'success'
};

// ─── ประเภทสินทรัพย์ลงทุน ────────────────────────────────────────────
// countLimit      = นับรวมวงเงินลงทุนประจำปีหรือไม่
// needMaturity    = ต้องบันทึกวันครบกำหนดหรือไม่
// needRate        = ต้องบันทึกอัตราดอกเบี้ยหรือไม่
// needMarketValue = ต้องบันทึกมูลค่าตลาดหรือไม่
// valuationMode   = บันทึกการลงทุนแบบ มูลค่า (value) หรือ หน่วยลงทุน (unit)
// detailType      = รูปแบบรายละเอียดตามประเภท (LOAN · DEPOSIT · SHARE · BOND · DEBENTURE · STOCK · FUND · BASIC) ใช้ตัดสินกติกาแทนการฝังรหัสประเภท (รอบ 7 · FND-4905)
// needTerm        = กำหนดระยะเวลา/อายุตราสาร (บัตรเงินฝาก/ตั๋วสัญญาใช้เงิน ฯลฯ)
// termUnits       = หน่วยระยะเวลาที่เลือกได้ (วัน/เดือน/ปี)
// principalInstallment = รองรับการทยอยคืนเงินต้น (รอบ 10) — ติ๊กได้เฉพาะ BOND/DEBENTURE · ติ๊กแล้วหน้าบันทึกการลงทุนมีช่อง "วิธีคืนต้น"
window.IV_ASSET_TYPE_SEED = [
  // รอบ 8 · FND-4907: ตรง 13 แถวของชุดข้อมูลตั้งต้นฐานข้อมูล FIN v1.4 (รหัส · ชื่อ · กลุ่ม · รูปแบบรายละเอียด · วิธีบันทึกมูลค่า · ต้องมีวันครบกำหนด)
  //  ระดับความเสี่ยง/คำอธิบาย/ธงอื่นเป็นค่าสาธิตของต้นแบบ (ไม่อยู่ในชุดข้อมูลตั้งต้น)
  { id: 'IVT-01', code: 'LOANCOOP',    name: 'เงินให้สหกรณ์อื่นกู้', group: 'สหกรณ์', detailType: 'LOAN', risk: 'ปานกลาง',
    countLimit: true,  needMaturity: true,  needRate: true,  needMarketValue: false,
    valuationMode: 'value', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'เงินให้สหกรณ์อื่นกู้ — ตามชุดข้อมูลตั้งต้น' },
  { id: 'IVT-02', code: 'DEPOSITCOOP', name: 'เงินฝากสหกรณ์อื่น', group: 'สหกรณ์', detailType: 'DEPOSIT', risk: 'ปานกลาง',
    countLimit: true,  needMaturity: false, needRate: true,  needMarketValue: false,
    valuationMode: 'value', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'เงินฝากสหกรณ์อื่น — ตามชุดข้อมูลตั้งต้น (ค้ำประกันไม่ได้)' },
  { id: 'IVT-03', code: 'SHARECOOP',   name: 'หุ้นสหกรณ์อื่น/ชุมนุมสหกรณ์', group: 'สหกรณ์', detailType: 'SHARE', risk: 'ปานกลาง',
    countLimit: true,  needMaturity: false, needRate: false, needMarketValue: false,
    valuationMode: 'unit', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'หุ้นสหกรณ์อื่น/ชุมนุมสหกรณ์ — ตามชุดข้อมูลตั้งต้น' },
  { id: 'IVT-04', code: 'NOTECOOP',    name: 'บัตรเงินฝาก/ตั๋วสัญญาใช้เงินของสหกรณ์/ชสอ.', group: 'สหกรณ์', detailType: 'BASIC', risk: 'ปานกลาง',
    countLimit: true,  needMaturity: true,  needRate: true,  needMarketValue: false,
    valuationMode: 'value', needTerm: true, termUnits: ['วัน', 'เดือน', 'ปี'], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'บัตรเงินฝาก/ตั๋วสัญญาใช้เงินของสหกรณ์ — ตามชุดข้อมูลตั้งต้น (ค้ำประกันไม่ได้)' },
  { id: 'IVT-05', code: 'DEPOSITBANK', name: 'เงินฝากออมทรัพย์/ประจำ (ธนาคารพาณิชย์)', group: 'ธนาคาร', detailType: 'DEPOSIT', risk: 'ต่ำ',
    countLimit: true,  needMaturity: false, needRate: true,  needMarketValue: false,
    valuationMode: 'value', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'เงินฝากออมทรัพย์/ประจำกับธนาคารพาณิชย์ — ตามชุดข้อมูลตั้งต้น' },
  { id: 'IVT-06', code: 'BILLBANK',    name: 'ตั๋วแลกเงิน/บัตรเงินฝาก (ธนาคารพาณิชย์)', group: 'ธนาคาร', detailType: 'BASIC', risk: 'ต่ำ',
    countLimit: true,  needMaturity: true,  needRate: true,  needMarketValue: false,
    valuationMode: 'value', needTerm: true, termUnits: ['วัน', 'เดือน', 'ปี'], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'ตั๋วแลกเงิน/บัตรเงินฝากธนาคารพาณิชย์ — ตามชุดข้อมูลตั้งต้น' },
  { id: 'IVT-07', code: 'MUTUALFUND',  name: 'กองทุนรวม', group: 'บริษัทเงินทุนหลักทรัพย์', detailType: 'FUND', risk: 'ปานกลาง',
    countLimit: true,  needMaturity: false, needRate: false, needMarketValue: true,
    valuationMode: 'unit', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'หน่วยลงทุนในกองทุนรวม — ใช้ NAV เป็นมูลค่าตลาด' },
  { id: 'IVT-08', code: 'PRIVATEFUND', name: 'กองทุนส่วนบุคคล', group: 'บริษัทเงินทุนหลักทรัพย์', detailType: 'FUND', risk: 'สูง',
    countLimit: true,  needMaturity: false, needRate: false, needMarketValue: true,
    valuationMode: 'unit', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'Private Fund บริหารโดย บลจ. ที่ได้รับอนุญาต' },
  { id: 'IVT-09', code: 'GOVBOND',     name: 'พันธบัตรรัฐบาล', group: 'รัฐบาลและรัฐวิสาหกิจ', detailType: 'BOND', risk: 'ต่ำ',
    countLimit: true,  needMaturity: true,  needRate: true,  needMarketValue: true,
    valuationMode: 'unit', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'ความเสี่ยงต่ำสุด — ค้ำประกันโดยรัฐบาล' },
  { id: 'IVT-10', code: 'SOEBOND',     name: 'พันธบัตรรัฐวิสาหกิจ', group: 'รัฐบาลและรัฐวิสาหกิจ', detailType: 'BOND', risk: 'ปานกลาง',
    countLimit: true,  needMaturity: true,  needRate: true,  needMarketValue: true,
    valuationMode: 'unit', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'พันธบัตรที่ออกโดยรัฐวิสาหกิจ' },
  { id: 'IVT-11', code: 'TBILL',       name: 'ตั๋วเงินคลัง', group: 'รัฐบาลและรัฐวิสาหกิจ', detailType: 'BASIC', risk: 'ต่ำ',
    countLimit: true,  needMaturity: true,  needRate: true,  needMarketValue: true,
    valuationMode: 'unit', needTerm: true, termUnits: ['วัน', 'เดือน'], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'T-Bill — ตราสารหนี้ระยะสั้นรัฐบาล ซื้อขายแบบส่วนลด อ้างอิงราคาตลาด' },
  { id: 'IVT-12', code: 'DEBENTURE',   name: 'หุ้นกู้', group: 'บริษัทเอกชนในตลาดหลักทรัพย์', detailType: 'DEBENTURE', risk: 'ปานกลาง',
    countLimit: true,  needMaturity: true,  needRate: true,  needMarketValue: true,
    valuationMode: 'unit', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'หุ้นกู้บริษัทเอกชนที่ได้รับการจัดอันดับเครดิต' },
  { id: 'IVT-13', code: 'STOCK',       name: 'หุ้นสามัญ', group: 'บริษัทเอกชนในตลาดหลักทรัพย์', detailType: 'STOCK', risk: 'สูง',
    countLimit: true,  needMaturity: false, needRate: false, needMarketValue: true,
    valuationMode: 'unit', needTerm: false, termUnits: [], enabled: true,
    createdDate: '2024-10-01', createdBy: 'ประภาส ทองสุข', note: 'หลักทรัพย์จดทะเบียนในตลาดหลักทรัพย์' },
];
// รอบ 10 (CHG-121) · ช่อง "รองรับการทยอยคืนเงินต้น" — ตั้งต้นติ๊กเฉพาะ พันธบัตรรัฐบาล · พันธบัตรรัฐวิสาหกิจ · หุ้นกู้ (ตามชุดข้อมูลตั้งต้นของฐานข้อมูล FIN v1.5) · ประเภทอื่นไม่ติ๊ก
window.IV_PRINCIPAL_INSTALLMENT_SEED_CODES = ['GOVBOND', 'SOEBOND', 'DEBENTURE'];
window.IV_ASSET_TYPE_SEED.forEach(t => { t.principalInstallment = window.IV_PRINCIPAL_INSTALLMENT_SEED_CODES.includes(t.code); });
// ติ๊กได้เฉพาะประเภทที่รูปแบบรายละเอียดเป็นพันธบัตร (BOND) หรือหุ้นกู้ (DEBENTURE) — ตั๋ว/บัตรเงินฝาก/เงินฝาก/หุ้น/กองทุน/ประเภทพื้นฐานที่เพิ่มเอง ติ๊กไม่ได้
window.ivCanSetPrincipalInstallment = (t) => !!t && ['BOND', 'DEBENTURE'].includes(t.detailType);

// ─── ผู้ออกหลักทรัพย์ / คู่สัญญา ──────────────────────────────────────
window.IV_ISSUER_SEED = [
  { id: 'ISS-01', code: 'MOF',   name: 'กระทรวงการคลัง',                       issuerType: 'รัฐบาล',
    regNo: '0994000165501', rating: 'AAA (รัฐบาล)', contact: 'สำนักงานบริหารหนี้สาธารณะ', phone: '0-2271-7999', email: 'pdmo@mof.go.th',      enabled: true,
    createdDate: '2024-10-02', createdBy: 'ประภาส ทองสุข' },
  { id: 'ISS-02', code: 'KTB',   name: 'ธนาคารกรุงไทย จำกัด (มหาชน)',          issuerType: 'ธนาคาร',
    regNo: '0107537000882', rating: 'AA+ (tris)', contact: 'ฝ่ายตลาดทุน',          phone: '0-2111-1111', email: 'capital@ktb.co.th',    enabled: true,
    createdDate: '2024-10-02', createdBy: 'ประภาส ทองสุข' },
  { id: 'ISS-03', code: 'GSB',   name: 'ธนาคารออมสิน',                          issuerType: 'รัฐวิสาหกิจ',
    regNo: '0994000182850', rating: 'AAA (รัฐบาล)', contact: 'ฝ่ายบริหารเงิน',     phone: '0-2299-8000', email: 'treasury@gsb.or.th',   enabled: true,
    createdDate: '2024-10-02', createdBy: 'ประภาส ทองสุข' },
  { id: 'ISS-04', code: 'EGAT',  name: 'การไฟฟ้าฝ่ายผลิตแห่งประเทศไทย',          issuerType: 'รัฐวิสาหกิจ',
    regNo: '0994000272010', rating: 'AAA (tris)', contact: 'ฝ่ายการเงิน',         phone: '0-2436-0000', email: 'finance@egat.co.th',   enabled: true,
    createdDate: '2024-10-05', createdBy: 'ประภาส ทองสุข' },
  { id: 'ISS-05', code: 'PTT',   name: 'บมจ. ปตท.',                            issuerType: 'เอกชน',
    regNo: '0107544000108', rating: 'AAA (tris)', contact: 'นักลงทุนสัมพันธ์',     phone: '0-2537-2000', email: 'ir@pttplc.com',        enabled: true,
    createdDate: '2024-10-05', createdBy: 'ประภาส ทองสุข' },
  { id: 'ISS-06', code: 'BAAC',  name: 'ธนาคารเพื่อการเกษตรและสหกรณ์การเกษตร',    issuerType: 'รัฐวิสาหกิจ',
    regNo: '0994000165862', rating: 'AAA (รัฐบาล)', contact: 'ฝ่ายบริหารเงิน',     phone: '0-2555-0555', email: 'treasury@baac.or.th',  enabled: true,
    createdDate: '2024-10-08', createdBy: 'ประภาส ทองสุข' },
  { id: 'ISS-07', code: 'SCC',   name: 'บมจ. ปูนซิเมนต์ไทย',                    issuerType: 'เอกชน',
    regNo: '0107537000114', rating: 'A+ (tris)',  contact: 'นักลงทุนสัมพันธ์',     phone: '0-2586-3333', email: 'invest@scg.com',       enabled: true,
    createdDate: '2024-10-08', createdBy: 'ประภาส ทองสุข' },
  { id: 'ISS-08', code: 'KBANK', name: 'ธนาคารกสิกรไทย จำกัด (มหาชน)',          issuerType: 'ธนาคาร',
    regNo: '0107536000315', rating: 'AA+ (tris)', contact: 'ฝ่ายบริหารเงิน',       phone: '0-2888-8888', email: 'treasury@kbank.com',   enabled: true,
    createdDate: '2024-10-10', createdBy: 'ประภาส ทองสุข' },
  { id: 'ISS-09', code: 'CPALL', name: 'บมจ. ซีพี ออลล์',                       issuerType: 'เอกชน',
    regNo: '0107542000033', rating: 'A (tris)',   contact: 'นักลงทุนสัมพันธ์',     phone: '0-2071-9000', email: 'ir@cpall.co.th',       enabled: false,
    createdDate: '2024-11-15', createdBy: 'ประภาส ทองสุข' },
];

// ─── วงเงินลงทุนประจำปี ───────────────────────────────────────────────
// breakdown: วงเงินแยกตามประเภทสินทรัพย์ + ยอดที่ใช้ไปแล้ว (used)
// history: ประวัติการแก้ไขวงเงิน
const M = 1000000;
window.IV_LIMIT_SEED = [
  {
    id: 'IVL-2569', year: 2569, totalLimit: 1000 * M,
    announceDate: '2025-10-08', docRef: 'ประกาศ สอ.กสท. ที่ 42/2568', approver: 'คณะกรรมการดำเนินการ ชุดที่ 48',
    status: 'อนุมัติ', note: 'แผนการลงทุนประจำปีบัญชี 2569 ตามมติที่ประชุมใหญ่สามัญ',
    resolution: { meetingNo: 'ครั้งที่ 9/2568', meetingDate: '2025-09-28', agenda: 'วาระที่ 4.2', detail: 'อนุมัติแผนและวงเงินการลงทุนประจำปี 2569 รวม 1,000 ล้านบาท ตามกรอบการลงทุนของสหกรณ์' },
    breakdown: [
      { typeCode: 'GOVBOND', name: 'พันธบัตรรัฐบาล',        limit: 300 * M, used: 245 * M },
      { typeCode: 'SOEBOND', name: 'พันธบัตรรัฐวิสาหกิจ',    limit: 150 * M, used: 120 * M },
      { typeCode: 'DEBENTURE', name: 'หุ้นกู้',               limit: 200 * M, used: 185 * M },
      { typeCode: 'STOCK',name: 'หุ้นสามัญ',             limit: 100 * M, used: 64 * M },
      { typeCode: 'MUTUALFUND', name: 'หน่วยลงทุน / กองทุน',    limit: 150 * M, used: 132 * M },
      { typeCode: 'DEPOSITBANK', name: 'เงินฝากธนาคาร',     limit: 100 * M, used: 100 * M },
    ],
    history: [
      { ts: '2025-10-08 09:14', user: 'ประภาส ทองสุข', action: 'ตั้งวงเงิน', detail: 'ตั้งวงเงินลงทุนประจำปี 2569 รวม 1,000,000,000 บาท' },
      { ts: '2025-12-02 11:30', user: 'ประภาส ทองสุข', action: 'แก้ไข',     detail: 'ปรับวงเงินหุ้นกู้ 180 → 200 ล้านบาท (โอนจากหุ้นสามัญ)' },
      { ts: '2026-03-18 15:05', user: 'จันทร์เพ็ญ มาลี', action: 'แก้ไข',     detail: 'ปรับวงเงินหน่วยลงทุน 130 → 150 ล้านบาท' },
    ],
  },
  {
    id: 'IVL-2568', year: 2568, totalLimit: 900 * M,
    announceDate: '2024-10-10', docRef: 'ประกาศ สอ.กสท. ที่ 38/2567', approver: 'คณะกรรมการดำเนินการ ชุดที่ 47',
    status: 'ปิดปี', note: 'ปิดปีบัญชี 2568 เรียบร้อย — ใช้วงเงินไป 96.1%',
    resolution: { meetingNo: 'ครั้งที่ 9/2567', meetingDate: '2024-09-26', agenda: 'วาระที่ 4.1', detail: 'อนุมัติวงเงินการลงทุนประจำปี 2568 รวม 900 ล้านบาท' },
    breakdown: [
      { typeCode: 'GOVBOND', name: 'พันธบัตรรัฐบาล',        limit: 280 * M, used: 278 * M },
      { typeCode: 'SOEBOND', name: 'พันธบัตรรัฐวิสาหกิจ',    limit: 140 * M, used: 135 * M },
      { typeCode: 'DEBENTURE', name: 'หุ้นกู้',               limit: 180 * M, used: 172 * M },
      { typeCode: 'STOCK',name: 'หุ้นสามัญ',             limit: 100 * M, used: 88 * M },
      { typeCode: 'MUTUALFUND', name: 'หน่วยลงทุน / กองทุน',    limit: 120 * M, used: 118 * M },
      { typeCode: 'DEPOSITBANK', name: 'เงินฝากธนาคาร',     limit: 80 * M,  used: 74 * M },
    ],
    history: [
      { ts: '2024-10-10 10:02', user: 'ประภาส ทองสุข', action: 'ตั้งวงเงิน', detail: 'ตั้งวงเงินลงทุนประจำปี 2568 รวม 900,000,000 บาท' },
      { ts: '2025-09-30 16:40', user: 'ประภาส ทองสุข', action: 'ปิดปี',     detail: 'ปิดปีบัญชี 2568 — สรุปใช้วงเงิน 865,000,000 บาท' },
    ],
  },
  {
    id: 'IVL-2567', year: 2567, totalLimit: 800 * M,
    announceDate: '2023-10-09', docRef: 'ประกาศ สอ.กสท. ที่ 35/2566', approver: 'คณะกรรมการดำเนินการ ชุดที่ 46',
    status: 'ปิดปี', note: 'ปิดปีบัญชี 2567 เรียบร้อย',
    resolution: { meetingNo: 'ครั้งที่ 9/2566', meetingDate: '2023-09-27', agenda: 'วาระที่ 4.1', detail: 'อนุมัติวงเงินการลงทุนประจำปี 2567 รวม 800 ล้านบาท' },
    breakdown: [
      { typeCode: 'GOVBOND', name: 'พันธบัตรรัฐบาล',        limit: 250 * M, used: 240 * M },
      { typeCode: 'SOEBOND', name: 'พันธบัตรรัฐวิสาหกิจ',    limit: 120 * M, used: 116 * M },
      { typeCode: 'DEBENTURE', name: 'หุ้นกู้',               limit: 160 * M, used: 150 * M },
      { typeCode: 'STOCK',name: 'หุ้นสามัญ',             limit: 90 * M,  used: 70 * M },
      { typeCode: 'MUTUALFUND', name: 'หน่วยลงทุน / กองทุน',    limit: 110 * M, used: 102 * M },
      { typeCode: 'DEPOSITBANK', name: 'เงินฝากธนาคาร',     limit: 70 * M,  used: 66 * M },
    ],
    history: [
      { ts: '2023-10-09 09:30', user: 'ประภาส ทองสุข', action: 'ตั้งวงเงิน', detail: 'ตั้งวงเงินลงทุนประจำปี 2567 รวม 800,000,000 บาท' },
      { ts: '2024-09-30 16:10', user: 'ประภาส ทองสุข', action: 'ปิดปี',     detail: 'ปิดปีบัญชี 2567' },
    ],
  },
];
