// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › การทำงาน — นำเข้าการลงทุนจาก Excel
//  ขั้นตอน: อัปโหลด → จับคู่คอลัมน์ → ตรวจสอบ/Preview → ยืนยันนำเข้า
//  ตรวจสอบ: ข้อมูลซ้ำ · ประเภทสินทรัพย์ · วันครบกำหนด · วงเงินลงทุน
//  + เก็บประวัติการนำเข้า
// ════════════════════════════════════════════════════════════════════

const IMP_STEPS = ['อัปโหลดไฟล์', 'จับคู่คอลัมน์', 'ตรวจสอบ & Preview', 'ยืนยันนำเข้า'];

// คอลัมน์ที่ต้อง map
const IMP_FIELDS = [
  { key: 'assetType', label: 'ประเภทสินทรัพย์', col: 'ประเภท', req: true },
  { key: 'securityName', label: 'ชื่อหลักทรัพย์', col: 'ชื่อหลักทรัพย์', req: true },
  { key: 'securityCode', label: 'รหัสหลักทรัพย์', col: 'Symbol' },
  { key: 'issuer', label: 'ผู้ออกหลักทรัพย์', col: 'ผู้ออก', req: true },
  { key: 'amount', label: 'จำนวนเงินลงทุน', col: 'เงินลงทุน', req: true },
  { key: 'rate', label: 'อัตราดอกเบี้ย', col: 'ดอกเบี้ย%' },
  { key: 'maturity', label: 'วันครบกำหนด', col: 'ครบกำหนด' },
  { key: 'investDate', label: 'วันที่ลงทุน', col: 'วันที่ลงทุน', hint: 'ไม่จับคู่ = ใช้วันที่นำเข้า' },
  { key: 'couponFreq', label: 'รอบจ่ายดอกเบี้ย', col: 'รอบจ่าย' },
  { key: 'fundTag', label: 'แหล่งเงิน', col: 'แหล่งเงิน' },
  { key: 'owner', label: 'ผู้รับผิดชอบ', col: 'ผู้รับผิดชอบ' },
  // รอบ 13 (BR-INV-092): รายการหุ้นกู้/พันธบัตรที่ทยอยคืนเงินต้น ต้องมีวิธีคืนต้น · หน้าตั๋ว · ต้นคงเหลือ · งวดเงินต้นที่ยังไม่รับ (ผลรวมงวด = ต้นคงเหลือ)
  { key: 'repay', label: 'วิธีคืนต้น', col: 'วิธีคืนต้น', hint: 'ไม่จับคู่ = คืนครั้งเดียว' },
  { key: 'face', label: 'ราคาหน้าตั๋ว', col: 'หน้าตั๋ว', hint: 'ใช้กับรายการทยอยคืนต้น' },
  { key: 'balance', label: 'ต้นคงเหลือ', col: 'ต้นคงเหลือ', hint: 'ใช้กับรายการทยอยคืนต้น' },
  { key: 'prin', label: 'งวดเงินต้นที่ยังไม่รับ', col: 'งวดเงินต้น', hint: 'ใช้กับรายการทยอยคืนต้น' },
];
const IMP_FILE_COLS = ['ประเภท', 'ชื่อหลักทรัพย์', 'Symbol', 'ผู้ออก', 'เงินลงทุน', 'ดอกเบี้ย%', 'ครบกำหนด', 'วันที่ลงทุน', 'รอบจ่าย', 'แหล่งเงิน', 'ผู้รับผิดชอบ', 'วิธีคืนต้น', 'หน้าตั๋ว', 'ต้นคงเหลือ', 'งวดเงินต้น', 'หมายเหตุ'];
// แถวตัวอย่างของรายการทยอยคืนเงินต้น (ข้อมูลสมมติ · รอบ 13) — ต่อท้ายแถวตัวอย่างเดิม
//  แถว 8 ผ่าน (ต้นคงเหลือเท่าหน้าตั๋ว) · แถว 9 ผ่าน (รับต้นไปแล้วบางส่วน เหลือ 8,000,000 → เก็บเป็นยอดยกมา) · แถว 10 ไม่ผ่าน (ผลรวมงวดไม่เท่าต้นคงเหลือ) · แถว 11 ไม่ผ่าน (ประเภทไม่รองรับ)
const IMP_INST_ROWS = [
  { row: 8, assetType: 'หุ้นกู้', securityName: 'หุ้นกู้ตัวอย่างทยอยคืนต้น ก (ข้อมูลสมมติ)', securityCode: 'DEMO-INST-A', issuer: 'บมจ. ปตท.', amount: 10050000, rate: 3.5, maturity: '2029-06-30',
    repay: 'INSTALLMENT', face: 10000000, balance: 10000000, prin: [{ date: '2027-06-30', amount: 3000000 }, { date: '2028-06-30', amount: 3000000 }, { date: '2029-06-30', amount: 4000000 }], errors: [] },
  { row: 9, assetType: 'หุ้นกู้', securityName: 'หุ้นกู้ตัวอย่างทยอยคืนต้น ข (ข้อมูลสมมติ)', securityCode: 'DEMO-INST-B', issuer: 'บมจ. ปตท.', amount: 10000000, rate: 3.2, maturity: '2029-06-30',
    repay: 'INSTALLMENT', face: 10000000, balance: 8000000, prin: [{ date: '2028-06-30', amount: 4000000 }, { date: '2029-06-30', amount: 4000000 }], errors: [] },
  { row: 10, assetType: 'หุ้นกู้', securityName: 'หุ้นกู้ตัวอย่างทยอยคืนต้น ค (ข้อมูลสมมติ)', securityCode: 'DEMO-INST-C', issuer: 'บมจ. ปตท.', amount: 10000000, rate: 3.0, maturity: '2029-06-30',
    repay: 'INSTALLMENT', face: 10000000, balance: 10000000, prin: [{ date: '2028-06-30', amount: 5000000 }, { date: '2029-06-30', amount: 4000000 }], errors: [] },
  { row: 11, assetType: 'เงินฝากประจำ', securityName: 'เงินฝากประจำตัวอย่าง (ข้อมูลสมมติ)', securityCode: 'DEMO-FD-01', issuer: 'ธนาคารออมสิน', amount: 5000000, rate: 2.1, maturity: '2028-06-01',
    repay: 'INSTALLMENT', face: 5000000, balance: 5000000, prin: [{ date: '2028-06-01', amount: 5000000 }], errors: [] },
];
const impRepayText = (r) => r.repay === 'INSTALLMENT' ? 'ทยอยคืนเป็นงวด' : 'คืนครั้งเดียว';
const impPrinText = (ps) => (ps || []).map(x => x.date + ':' + x.amount).join('; ');
// ตรวจรายการทยอยคืนเงินต้นตามข้อกำหนดย้าย/นำเข้าข้อมูล: ประเภทรองรับ · มีหน้าตั๋ว ต้นคงเหลือ งวดเงินต้น · ผลรวมงวด = ต้นคงเหลือ · วันที่งวดไม่ซ้ำ อยู่ในช่วง และงวดสุดท้ายตรงวันครบกำหนด
function impInstErrors(r, at, today) {
  if (r.repay !== 'INSTALLMENT') return [];
  if (!(at && at.principalInstallment && window.ivCanSetPrincipalInstallment(at))) return ['ประเภทสินทรัพย์ "' + r.assetType + '" ไม่รองรับการทยอยคืนเงินต้น'];
  const face = Number(r.face || 0), bal = Number(r.balance || 0), ps = r.prin || [];
  if (!(face > 0) || !(bal > 0) || ps.length === 0) return ['รายการทยอยคืนเงินต้นต้องมีราคาหน้าตั๋ว ต้นคงเหลือ และงวดเงินต้นที่ยังไม่รับอย่างน้อย 1 งวด'];
  const out = [];
  if (bal > face + 0.005) out.push('ต้นคงเหลือ ' + fmt.money(bal, 2) + ' มากกว่าราคาหน้าตั๋ว ' + fmt.money(face, 2) + ' บาท');
  const sum = Math.round(ps.reduce((a, x) => a + Number(x.amount || 0), 0) * 100) / 100;
  if (Math.abs(sum - bal) > 0.005) out.push('ผลรวมงวดเงินต้นที่เหลือ ' + fmt.money(sum, 2) + ' บาท ไม่เท่าต้นคงเหลือ ' + fmt.money(bal, 2) + ' บาท');
  if (ps.some(x => !x.date || !(Number(x.amount) > 0))) out.push('งวดเงินต้นทุกงวดต้องมีวันที่และจำนวนเงินมากกว่า 0');
  if (new Set(ps.map(x => x.date)).size !== ps.length) out.push('วันที่งวดเงินต้นซ้ำกัน');
  if (ps.some(x => x.date && (x.date <= today || (r.maturity && x.date > r.maturity)))) out.push('มีงวดเงินต้นที่วันที่อยู่นอกช่วงตั้งแต่วันนี้ถึงวันครบกำหนด');
  const last = ps.map(x => x.date).filter(Boolean).sort().pop();
  if (r.maturity && last && last !== r.maturity) out.push('งวดเงินต้นสุดท้ายต้องตรงวันครบกำหนด');
  return out;
}
// ค่าตัวอย่างของแต่ละคอลัมน์ในไฟล์ (แถวแรกของข้อมูลตัวอย่าง) — แสดงให้ดูตอนจับคู่
const IMP_SAMPLE = (col) => { const r = (window.IV_IMPORT_PREVIEW || [])[0] || {}; const q = IMP_INST_ROWS[0]; const m = { 'ประเภท': r.assetType, 'ชื่อหลักทรัพย์': r.securityName, 'Symbol': r.securityCode, 'ผู้ออก': r.issuer, 'เงินลงทุน': r.amount, 'ดอกเบี้ย%': r.rate, 'ครบกำหนด': r.maturity,
  'วิธีคืนต้น': impRepayText(q), 'หน้าตั๋ว': q.face, 'ต้นคงเหลือ': q.balance, 'งวดเงินต้น': impPrinText(q.prin) }; return m[col] != null ? String(m[col]) : '—'; };
// แปลงแถวตัวอย่าง → รายการลงทุน (จับคู่ประเภท/ผู้ออกจากชื่อ)
function impToRec(r, id, mode, mapping) {
  const at = window.ivAssetTypes().find(t => t.name === r.assetType), is = window.ivIssuers().find(i => i.name === r.issuer);
  const today = ivToday();
  return {
    id, investDate: today, assetTypeCode: at ? at.code : '', securityName: r.securityName, securityCode: r.securityCode || '',
    issuerCode: is ? is.code : '', rating: is ? is.rating : '—', faceValue: r.repay === 'INSTALLMENT' ? Number(r.face) || 0 : 0, buyPrice: 0, units: 0,
    investAmount: Number(r.amount) || 0,
    currentValue: r.repay === 'INSTALLMENT' && Number(r.face) > 0 ? Math.round((Number(r.amount) || 0) * Number(r.balance) / Number(r.face) * 100) / 100 : Number(r.amount) || 0,   // ทยอยคืนต้น: มูลค่าตามต้นคงเหลือ
    principalRepay: r.repay === 'INSTALLMENT' ? 'INSTALLMENT' : 'LUMPSUM',
    couponRate: Number(r.rate) || 0, yieldRate: Number(r.rate) || 0, couponFreq: 'ครบกำหนดครั้งเดียว',
    startDate: today, maturityDate: r.maturity || null, nextCouponDate: null,
    fundTag: '', fundTagCode: '', accrued: 0, owner: IV_USER,
    // รอบ 6 (FND-4865): นำเข้าทั่วไปเข้าเป็น "ร่าง" — ต้องเปิดเลือกแหล่งเงินแล้วส่งอนุมัติเอง (ยังไม่มีแหล่งเงินจึงส่งอนุมัติทันทีไม่ได้) · ย้ายยอดยกมาใช้เมนู "ย้ายยอดยกมา" แยกต่างหาก
    status: 'draft', approver: '', docs: [],
    importSource: 'นำเข้าทั่วไป',
    submittedBy: '', submittedAt: '',
  };
}

function ImpStepper({ step }) {
  return (
    <div className="iv-stepper">
      {IMP_STEPS.map((s, i) => (
        <React.Fragment key={i}>
          <div className={"iv-step" + (i === step ? ' active' : i < step ? ' done' : '')}>
            <span className="iv-step-no">{i < step ? <Icon name="check" size={13} /> : i + 1}</span>
            <span className="iv-step-label">{s}</span>
          </div>
          {i < IMP_STEPS.length - 1 && <div className={"iv-step-line" + (i < step ? ' done' : '')} />}
        </React.Fragment>
      ))}
    </div>
  );
}

function ImportWizard({ onClose, onDone, onToast }) {
  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState('');
  const [mapping, setMapping] = useState(() => {
    const m = {}; IMP_FIELDS.forEach(f => { m[f.key] = ['investDate', 'couponFreq', 'fundTag', 'owner'].includes(f.key) ? '' : f.col; }); return m;   // วิธีคืนต้น/หน้าตั๋ว/ต้นคงเหลือ/งวดเงินต้น จับคู่ตั้งต้นกับคอลัมน์ตามแม่แบบ
  });
  const mode = 'new';                               // หน้านี้นำเข้าทั่วไปอย่างเดียว · ย้ายยอดยกมาอยู่เมนู "ย้ายยอดยกมา" (ต้องมีผู้ยืนยันอีกคนและกระทบยอด)
  // ตรวจเพิ่มจากข้อมูลในระบบ: ประเภทสินทรัพย์/ผู้ออกต้องมีอยู่และเปิดใช้งาน · ตรวจเกินวงเงินเป็นคำเตือน
  const rows = (window.IV_IMPORT_PREVIEW || []).concat(IMP_INST_ROWS).map(r0 => {
    // ไม่จับคู่คอลัมน์วิธีคืนต้น = คืนครั้งเดียว (ไม่อ่านหน้าตั๋ว/ต้นคงเหลือ/งวดเงินต้น)
    const r = mapping.repay ? r0 : { ...r0, repay: 'LUMPSUM' };
    const errors = [...r.errors];
    const at = window.ivAssetTypes().find(t => t.name === r.assetType), is = window.ivIssuers().find(i => i.name === r.issuer);
    if (mapping.assetType && !at && !errors.some(e => e.includes('ประเภทสินทรัพย์'))) errors.push('ไม่พบประเภทสินทรัพย์ "' + r.assetType + '" ในระบบ');
    else if (at && !at.enabled) errors.push('ประเภทสินทรัพย์ "' + r.assetType + '" ปิดใช้งานอยู่');
    if (mapping.issuer && !is && !errors.some(e => e.includes('ผู้ออก'))) errors.push('ไม่พบผู้ออก "' + r.issuer + '" ในระบบ');
    else if (is && !is.enabled) errors.push('ผู้ออก "' + r.issuer + '" ปิดใช้งานอยู่');
    if (r.repay === 'INSTALLMENT') {
      // ต้องจับคู่ครบทั้ง 3 คอลัมน์ที่ใช้กับรายการทยอยคืน (หน้าตั๋ว · ต้นคงเหลือ · งวดเงินต้น) ไม่เช่นนั้นข้อมูลไม่ครบ
      const miss = !mapping.face || !mapping.balance || !mapping.prin;
      (miss ? ['รายการทยอยคืนเงินต้นต้องมีราคาหน้าตั๋ว ต้นคงเหลือ และงวดเงินต้นที่ยังไม่รับอย่างน้อย 1 งวด (ยังไม่ได้จับคู่คอลัมน์ให้ครบ)'] : impInstErrors(r, at, ivToday())).forEach(e => errors.push(e));
    }
    const warns = [];
    if (at && !errors.length) { const c = window.ivLimitCheck({ assetTypeCode: at.code, investDate: ivToday(), amount: r.amount }); if (c.over) warns.push(...c.overs); }
    return { ...r, errors, warns };
  });
  const errRows = rows.filter(r => r.errors.length > 0);
  const okRows = rows.filter(r => r.errors.length === 0);
  const okSum = okRows.reduce((a, r) => a + Number(r.amount || 0), 0);
  const missingReq = IMP_FIELDS.filter(f => f.req && !mapping[f.key]);
  const usedCols = Object.values(mapping).filter(Boolean);
  const dupCols = usedCols.filter((c, i) => usedCols.indexOf(c) !== i);
  const mapErr = missingReq.length ? 'ต้องจับคู่ช่องที่จำเป็น: ' + missingReq.map(f => f.label).join(', ') : dupCols.length ? 'เลือกคอลัมน์ซ้ำกันไม่ได้: ' + Array.from(new Set(dupCols)).join(', ') : '';

  const pickDemo = () => { setFileName('investment_jun2026.xlsx'); };
  const downloadErr = () => {
    const lines = [['แถว', 'ประเภท', 'หลักทรัพย์', 'เงินลงทุน', 'ปัญหา'], ...errRows.map(r => [r.row, r.assetType, r.securityName, r.amount, r.errors.join(' / ')])]
      .map(r => r.map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(','));
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'แถวที่นำเข้าไม่ผ่าน.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  // ยืนยันนำเข้า: เพิ่มรายการเข้าทะเบียนพอร์ตจริง (ต้นแบบยังไม่อ่านไฟล์ — ใช้แถวข้อมูลตัวอย่างแทนเนื้อไฟล์)
  const doImport = () => {
    const port = window.ivLoadPort();
    const next = [...port];
    const added = okRows.map(r => { const rec = impToRec(r, window.ivNextInvNo(next), mode, mapping); next.unshift(rec); return rec; });
    window.ivSavePort(next);
    // รอบ 13 (BR-INV-092): รายการทยอยคืนเงินต้น — สร้างงวดเงินต้นที่ยังไม่รับ · ต้นที่รับไปก่อนวันนำเข้า (หน้าตั๋ว − ต้นคงเหลือ) เก็บเป็นแถวรับเงินต้น "ยอดยกมา" 1 แถว · ราคาทุนลดตามสัดส่วน
    const insts = okRows.map((r, i) => ({ r, rec: added[i] })).filter(x => x.r.repay === 'INSTALLMENT');
    if (insts.length) {
      const rets = window.ivLoadReturns();
      let seq = rets.reduce((m, x) => Math.max(m, Number(String(x.id).split('-').pop()) || 0), 0);
      const be = String(Number(ivToday().slice(0, 4)) + 543), nrets = [];
      insts.forEach(({ r, rec }) => {
        const face = Number(r.face), paid = window.ivpR2(face - Number(r.balance));
        if (paid > 0) nrets.push({ id: 'RC-' + be + '-' + String(++seq).padStart(4, '0'), invId: rec.id, type: window.IV_PRIN, dueDate: ivToday(), expect: paid, actual: paid, wht: 0, fee: 0, net: paid,
          receivedDate: ivToday(), bank: '', ref: 'ยอดยกมา', method: 'โอนเข้าบัญชี', status: 'received', opening: true, costCut: window.ivpR2(rec.investAmount * paid / face), balBefore: face, curBefore: rec.investAmount });
        const ps = r.prin.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
        ps.forEach((x, k) => nrets.push({ id: 'RC-' + be + '-' + String(++seq).padStart(4, '0'), invId: rec.id, type: window.IV_PRIN, dueDate: x.date, expect: window.ivpR2(x.amount),
          actual: null, wht: 0, fee: 0, net: null, receivedDate: null, bank: '', ref: '', status: 'pending', final: k === ps.length - 1, costCut: 0 }));
      });
      window.ivSaveReturns([...nrets, ...rets]);
    }
    setStep(3);
  };

  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 920, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="upload" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>นำเข้าการลงทุนจาก Excel</h2>
            <div className="muted" style={{ fontSize: 11 }}>นำเข้าข้อมูลพอร์ตลงทุนจากไฟล์ Excel พร้อมตรวจสอบความถูกต้อง</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>

        <div className="modal-body" style={{ overflow: 'auto' }}>
          <ImpStepper step={step} />

          {/* STEP 1 — Upload */}
          {step === 0 && (
            <fieldset style={{ border: 0, padding: 0, margin: '0 0 12px' }}>
              <legend className="lt-modal-label">รูปแบบการนำเข้า <span className="cfg-required">*</span></legend>
              <div className="dat-warn" style={{ margin: 0 }}><Icon name="info" size={14} /><span>รายการที่นำเข้าจะเข้าเป็น <b>“ร่าง”</b> — ต้องเปิดแต่ละรายการเพื่อเลือกแหล่งเงินและส่งอนุมัติ · ถ้าต้องการย้ายยอดยกมาจากระบบเดิม (ถือครองทันที ต้องกระทบยอดและมีผู้ยืนยันอีกคน) ให้ใช้เมนู <b>“ย้ายยอดยกมา”</b></span></div>
            </fieldset>
          )}
          {step === 0 && (
            <div className="iv-upload-zone">
              {!fileName ? (
                <>
                  <div className="iv-upload-ico"><Icon name="upload" size={26} /></div>
                  <div className="iv-upload-title">ลากไฟล์ Excel มาวาง หรือเลือกไฟล์</div>
                  <div className="muted" style={{ fontSize: 12 }}>รองรับ .xlsx, .xls — โครงสร้างคอลัมน์ตามแม่แบบมาตรฐาน</div>
                  <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>หมายเหตุต้นแบบ: ยังไม่อ่านไฟล์จริง ใช้ข้อมูลตัวอย่างแทนเนื้อไฟล์ — ทีมพัฒนาทำการอ่านไฟล์จริง</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                    <button className="btn primary" onClick={pickDemo}><Icon name="upload" /> เลือกไฟล์</button>
                    <button className="btn" onClick={() => onToast && onToast('ดาวน์โหลดแม่แบบไฟล์นำเข้า (template.xlsx)')}><Icon name="download" /> ดาวน์โหลดแม่แบบ</button>
                  </div>
                </>
              ) : (
                <div className="iv-file-card">
                  <div className="iv-file-ico"><Icon name="receipt" size={20} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{fileName}</div>
                    <div className="muted" style={{ fontSize: 11 }}>{rows.length} แถวข้อมูล · {IMP_FILE_COLS.length} คอลัมน์ · อ่านไฟล์สำเร็จ</div>
                  </div>
                  <button className="iv-doc-x" aria-label="ลบไฟล์ที่เลือก" onClick={() => setFileName('')}><Icon name="close" size={13} /></button>
                </div>
              )}
            </div>
          )}

          {/* STEP 2 — Mapping */}
          {step === 1 && (
            <div className="iv-map-grid">
              <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>จับคู่ฟิลด์ในระบบกับคอลัมน์ในไฟล์ Excel</div>
              {IMP_FIELDS.map(f => (
                <div key={f.key} className="iv-map-row">
                  <span className="iv-map-field">{f.label}{f.req && <span className="cfg-required"> *</span>}</span>
                  <Icon name="chevRight" size={13} />
                  <select className="cfg-input" aria-label={'คอลัมน์ในไฟล์ของ ' + f.label} value={mapping[f.key]} onChange={(e) => setMapping(m => ({ ...m, [f.key]: e.target.value }))}>
                    {!f.req && <option value="">— ไม่นำเข้า —</option>}
                    {f.req && <option value="">— เลือกคอลัมน์ —</option>}
                    {IMP_FILE_COLS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <span className="muted mono" style={{ fontSize: 11, minWidth: 160 }} title="ตัวอย่างค่าจากไฟล์">{mapping[f.key] ? 'เช่น ' + IMP_SAMPLE(mapping[f.key]) : (f.hint || '')}</span>
                </div>
              ))}
              {mapErr && <div className="dep-error" role="alert" style={{ marginTop: 8 }}><Icon name="info" size={13} /> {mapErr}</div>}
            </div>
          )}

          {/* STEP 3 — Preview & validate */}
          {step === 2 && (
            <>
              <div className="iv-validate-row">
                <div className="iv-vchip ok"><Icon name="check" size={13} /> ผ่าน {okRows.length} แถว</div>
                <div className="iv-vchip bad"><Icon name="info" size={13} /> มีปัญหา {errRows.length} แถว</div>
                <span className="spacer" style={{ flex: 1 }} />
                <span className="muted" style={{ fontSize: 11 }}>ตรวจสอบ: ข้อมูลซ้ำ (ชื่อ/รหัสหลักทรัพย์ซ้ำกับรายการเดิมหรือในไฟล์) · ประเภทสินทรัพย์ · ผู้ออก · วันครบกำหนด · คำเตือนเกินวงเงิน · รายการทยอยคืนเงินต้น (ประเภทรองรับ · มีหน้าตั๋ว/ต้นคงเหลือ/งวดเงินต้น · ผลรวมงวดต้องเท่าต้นคงเหลือ)</span>
              </div>
              <div className="table-wrap">
                <table className="tbl" style={{ minWidth: 820 }}>
                  <thead><tr>
                    <th style={{ width: 44 }}>แถว</th><th>ประเภท</th><th>หลักทรัพย์</th>
                    <th className="right">เงินลงทุน</th><th className="center">ครบกำหนด</th><th>ผลตรวจสอบ</th>
                  </tr></thead>
                  <tbody>
                    {rows.map(r => (
                      <tr key={r.row} style={r.errors.length ? { background: 'var(--danger-50)' } : undefined}>
                        <td className="mono center">{r.row}</td>
                        <td style={{ fontSize: 12 }}>{r.assetType}{r.repay === 'INSTALLMENT' && <div className="muted" style={{ fontSize: 10.5 }}>ทยอยคืนเป็นงวด · หน้าตั๋ว {fmt.money(r.face, 2)} · ต้นคงเหลือ {fmt.money(r.balance, 2)} · {(r.prin || []).length} งวด</div>}</td>
                        <td><div className="lt-row-name">{r.securityName}</div><div className="lt-row-note muted mono">{r.securityCode}</div></td>
                        <td className="right mono">{fmt.money(r.amount, 2)}</td>
                        <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(r.maturity)}</td>
                        <td>
                          {r.errors.length === 0
                            ? <span><span className="pill ok">ผ่าน</span>{(r.warns || []).map((w, i) => <div key={i} className="muted" style={{ fontSize: 11, color: 'var(--warning)' }}>คำเตือน: {w}</div>)}</span>
                            : <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                {r.errors.map((e, i) => <span key={i} className="iv-err-line"><Icon name="close" size={11} /> {e}</span>)}
                              </div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {errRows.length > 0 && (
                <div className="dat-warn" style={{ marginTop: 10 }}>
                  <Icon name="info" size={14} /><span>ระบบจะนำเข้าเฉพาะ <b>{okRows.length} แถวที่ผ่านการตรวจสอบ</b> — แถวที่มีปัญหาจะถูกข้าม ดาวน์โหลดรายการแถวที่ไม่ผ่านได้ที่ปุ่มด้านล่าง</span>
                  <button type="button" className="btn sm" style={{ marginLeft: 'auto' }} onClick={downloadErr}><Icon name="download" size={13} /> ดาวน์โหลดแถวที่ไม่ผ่าน</button>
                </div>
              )}
            </>
          )}

          {/* STEP 4 — Confirm result */}
          {step === 3 && (
            <div className="iv-result-final">
              <div className="iv-result-ico"><Icon name="check" size={30} /></div>
              <div className="iv-result-title">นำเข้าข้อมูลสำเร็จ</div>
              <div className="muted" style={{ fontSize: 13 }}>นำเข้ารายการลงทุน {okRows.length} รายการเข้าสู่ทะเบียนพอร์ตเรียบร้อยแล้ว — สถานะ "ร่าง" (เลือกแหล่งเงินแล้วส่งอนุมัติที่หน้าบันทึกการลงทุนใหม่/ทะเบียนพอร์ต){errRows.length ? ' · ข้าม ' + errRows.length + ' แถวที่ไม่ผ่านตรวจ' : ''}</div>
              <div className="iv-result-stats">
                <div className="iv-rs"><span className="iv-rs-v" style={{ color: 'var(--success)' }}>{okRows.length}</span><span className="iv-rs-l">นำเข้าสำเร็จ</span></div>
                <div className="iv-rs"><span className="iv-rs-v" style={{ color: 'var(--danger)' }}>{errRows.length}</span><span className="iv-rs-l">ข้าม (มีปัญหา)</span></div>
                <div className="iv-rs"><span className="iv-rs-v">{rows.length}</span><span className="iv-rs-l">ทั้งหมด</span></div>
              </div>
            </div>
          )}
        </div>

        <div className="bp-save-bar" style={{ borderTop: '1px solid var(--divider)' }}>
          {step > 0 && step < 3 && <button className="btn" onClick={() => setStep(step - 1)}><Icon name="chevLeft" /> ย้อนกลับ</button>}
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>{step === 3 ? 'ปิด' : 'ยกเลิก'}</button>
          {step === 0 && <button className="btn primary" disabled={!fileName} onClick={() => setStep(1)}>ถัดไป <Icon name="chevRight" /></button>}
          {step === 1 && <button className="btn primary" disabled={!!mapErr} onClick={() => setStep(2)}>ตรวจสอบข้อมูล <Icon name="chevRight" /></button>}
          {step === 2 && <button className="btn primary" disabled={okRows.length === 0} onClick={doImport}><Icon name="check" /> ยืนยันนำเข้า {okRows.length} รายการ</button>}
          {step === 3 && <button className="btn primary" onClick={() => { onDone(fileName, okRows.length, errRows.length, mode); }}><Icon name="check" /> เสร็จสิ้น</button>}
        </div>
      </div>
    </>
  );
}

function ImportInvestmentPage({ onToast }) {
  const [history, setHistory] = useState(() => JSON.parse(JSON.stringify(window.IV_IMPORT_SEED)));
  const [wizard, setWizard] = useState(false);

  const handleDone = (fileName, ok, err, mode) => {
    const be = Number(ivToday().slice(0, 4)) + 543;
    const rec = {
      id: 'IMP-' + be + '-' + String(9 + (history.length - window.IV_IMPORT_SEED.length)).padStart(3, '0'),
      fileName, importDate: ivNow(), by: IV_USER, total: ok + err, success: ok, error: err, status: err ? 'partial' : 'completed', mode: mode || 'new',
    };
    setHistory([rec, ...history]);
    setWizard(false);
    onToast && onToast(`นำเข้าไฟล์ ${fileName} สำเร็จ — เพิ่ม ${ok} รายการเข้าทะเบียนพอร์ต`);
  };

  return (
    <div data-screen-label="หน้านำเข้าการลงทุนจาก Excel">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>นำเข้าการลงทุนจาก Excel</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            นำเข้าข้อมูลพอร์ตลงทุนจากไฟล์ Excel พร้อมจับคู่คอลัมน์ ตรวจสอบความถูกต้อง และเก็บประวัติการนำเข้า
          </div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" onClick={() => setWizard(true)}><Icon name="upload" /> นำเข้าไฟล์ใหม่</button>
      </div>

      <IvSection icon="history" title="ประวัติการนำเข้า" count={history.length}>
        <div className="table-wrap" style={{ marginTop: 4 }}>
          <table className="tbl" style={{ minWidth: 760 }}>
            <thead><tr>
              <th>เลขที่</th><th>ไฟล์</th><th className="center">วันที่นำเข้า</th><th>ผู้นำเข้า</th>
              <th className="center">ทั้งหมด</th><th className="center">สำเร็จ</th><th className="center">ผิดพลาด</th><th className="center">สถานะ</th>
            </tr></thead>
            <tbody>
              {history.map(h => (
                <tr key={h.id}>
                  <td className="mono">{h.id}</td>
                  <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="receipt" size={13} /> {h.fileName}</span></td>
                  <td className="center mono" style={{ fontSize: 11 }}>{h.importDate}</td>
                  <td>{h.by}</td>
                  <td className="center mono">{h.total}</td>
                  <td className="center mono" style={{ color: 'var(--success)' }}>{h.success}</td>
                  <td className="center mono" style={{ color: h.error ? 'var(--danger)' : 'var(--text-faint)' }}>{h.error || '—'}</td>
                  <td className="center">{(h.status === 'partial' || h.error) ? <span className="pill warn">นำเข้าบางส่วน</span> : <span className="pill ok">เสร็จสิ้น</span>}{h.mode === 'opening' && <div className="muted" style={{ fontSize: 11 }}>ยอดยกมา</div>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </IvSection>

      {wizard && <ImportWizard onClose={() => setWizard(false)} onDone={handleDone} onToast={onToast} />}
    </div>
  );
}

Object.assign(window, { ImportInvestmentPage });
