// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › การทำงาน — บันทึกการลงทุนใหม่
//  ฟอร์มบันทึกรายการลงทุน + ตรวจสอบวงเงินประจำปี (real-time) +
//  ตรวจสอบประเภทสินทรัพย์ตามประกาศ + แนบเอกสาร + ส่งอนุมัติ +
//  สร้างแผนรับดอกเบี้ย/ปันผล + สร้างรายการบัญชีอัตโนมัติ
// ════════════════════════════════════════════════════════════════════

function invLoadLimitsForCheck() {
  const use = (l) => (window.ivLimitApplyUsage ? window.ivLimitApplyUsage(l) : l);
  try { const s = localStorage.getItem('invest_limits'); if (s) return use(JSON.parse(s)); } catch (e) {}
  return use(window.IV_LIMIT_SEED || []);
}

// ─── เลือกวงเงินประจำปีให้ตรงกับ "ปีบัญชีของวันที่ลงทุน" ───────────────
//  ปีบัญชี (พ.ศ.) Y = 1 ม.ค. ถึง 31 ธ.ค. ของปี Y (ข้อบังคับ ข้อ 22) · ใช้เฉพาะวงเงินที่อนุมัติแล้ว
//  ไม่พบวงเงินที่อนุมัติของปีนั้น → คืน { limit: null, draft: <ร่างของปีนั้นถ้ามี> }
window.ivFiscalYearOf = function (iso) {
  const d = iso ? new Date(iso) : new Date();
  const y = d.getFullYear() + 543;
  return y;
};
window.ivPickLimit = function (limits, iso) {
  const fy = window.ivFiscalYearOf(iso);
  const sameYear = (limits || []).filter(r => Number(r.year) === fy);
  const approved = sameYear.find(r => r.status === 'อนุมัติ' || r.status === 'อนุมัติแล้ว');
  return { year: fy, limit: approved || null, draft: approved ? null : (sameYear[0] || null) };
};

// ─── ตารางดอกเบี้ยรับตามงวด ─────────────────────────────────────────
//  ดอกเบี้ยงวด = เงินต้น × อัตรา% × จำนวนวันในงวด ÷ 365
//  งวดแรกครบวันที่ "รับดอกเบี้ยครั้งแรก" (ถ้าไม่ระบุ = วันที่ลงทุน + รอบจ่าย) แล้วเดินตามรอบจนถึงวันครบกำหนด
const INV_FREQ_MONTHS = { 'รายเดือน': 1, 'ราย 3 เดือน': 3, 'ราย 6 เดือน': 6, 'รายปี': 12 };
const invAddMonths = (iso, m) => {
  const [y, mo, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, mo - 1 + m, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, last));
  return t.toISOString().slice(0, 10);
};
function invBuildSchedule({ principal, rate, freq, startDate, maturityDate, firstDate, amortize, perPrincipal, principals }) {
  const P = Number(principal || 0), r = Number(rate || 0);
  if (!(P > 0) || !(r > 0) || !startDate || !maturityDate || maturityDate <= startDate) return [];
  const step = INV_FREQ_MONTHS[freq];
  const dates = [];
  if (!step) dates.push(maturityDate);                    // ครบกำหนดครั้งเดียว
  else {
    let d = firstDate && firstDate > startDate && firstDate <= maturityDate ? firstDate : invAddMonths(startDate, step);
    let guard = 0;
    while (d < maturityDate && guard++ < 600) { dates.push(d); d = invAddMonths(d, step); }
    dates.push(maturityDate);
  }
  // รอบ 10 (CHG-121) · ทยอยคืนเงินต้น: ดอกเบี้ยแต่ละช่วง = ต้นคงเหลือในช่วงนั้น × อัตรา × จำนวนวัน ÷ 365 · วันคืนต้นไม่ตรงวันรับดอกเบี้ย = แบ่งช่วงตามวันจริง
  if (principals && principals.length) return window.ivBuildInterestRows({ face: P, rate: r, couponDates: dates, startDate, principals });
  // ลดต้นลดดอก: ดอกเบี้ยคิดจากเงินต้นคงเหลือ · คืนเงินต้นงวดละเท่ากัน (งวดสุดท้ายคืนส่วนที่เหลือทั้งหมด)
  const amort = amortize && dates.length > 1;
  const per = amort ? (Number(perPrincipal || 0) > 0 ? Number(perPrincipal) : Math.round(P / dates.length * 100) / 100) : 0;
  let prev = startDate, bal = P;
  return dates.map((due, i) => {
    const days = window.ivDaysBetween(prev, due);
    const amt = Math.round(bal * r / 100 * days / 365 * 100) / 100;
    const last = i === dates.length - 1;
    const prin = amort ? (last ? bal : Math.min(per, bal)) : (last ? P : 0);
    const row = { no: i + 1, from: prev, dueDate: due, days, interest: amt, principal: Math.round(prin * 100) / 100, balance: Math.round((bal - prin) * 100) / 100, openBal: bal };
    bal = Math.max(0, bal - prin);
    prev = due;
    return row;
  });
}
// เงินปันผลคาดการณ์ (หุ้นสามัญ) — ปีละครั้งตามเดือนที่คาดว่าจ่าย · 3 ปีข้างหน้า
function invBuildDividends({ amount, rate, month, startDate }) {
  const A = Number(amount || 0), r = Number(rate || 0);
  if (!(A > 0) || !(r > 0) || !startDate || !month) return [];
  let y = Number(startDate.slice(0, 4));
  let due = y + '-' + month + '-15';
  if (due <= startDate) { y += 1; due = y + '-' + month + '-15'; }
  return [0, 1, 2].map(i => ({ no: i + 1, dueDate: (y + i) + '-' + month + '-15', interest: Math.round(A * r / 100 * 100) / 100 }));
}
const INV_TH_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
// ช่องวันที่มาตรฐานของระบบ (วว/ดด/ปปปป พ.ศ.)
function InvDate({ value, onChange, disabled }) {
  const T = window.ThaiDateField;
  if (disabled) return <input className="cfg-input" disabled value={value ? fmt.date(value) : ''} placeholder="—" />;
  if (T) return <T value={value} onChange={onChange} />;
  return <input className="cfg-input" type="date" value={value || ''} onChange={(e) => onChange(e.target.value)} />;
}

function NewInvestmentPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [port, setPort] = useState(window.ivLoadPort);
  const [limits] = useState(invLoadLimitsForCheck);

  const blank = () => ({
    id: window.ivNextInvNo(port), investDate: ivToday(), assetTypeCode: '',
    securityName: '', securityCode: '', issuerCode: '', rating: '',
    investAmount: '', buyPrice: '', units: '', faceValue: '',
    marketPrice: '', marketAsOf: ivToday(),
    couponRate: '', yieldRate: '', couponFreq: 'ราย 6 เดือน',
    startDate: ivToday(), maturityDate: '', nextCouponDate: '',
    amortize: false, perPrincipal: '', dividendMonth: '04',
    repayType: 'LUMPSUM', prin: [], instCount: '4', instMonths: '6',   // รอบ 10: วิธีคืนต้น (LUMPSUM คืนครั้งเดียว · INSTALLMENT ทยอยคืนเป็นงวด) + งวดเงินต้น [{ date, amount }]
    fundTag: '', fundTagCode: '', owner: IV_USER, docs: [],
    genSchedule: true, genJournal: true,
  });
  const [d, setD] = useState(blank);
  // วงเงินของปีบัญชีที่ตรงกับวันที่ลงทุน (ไม่ใช้ร่างของปีอื่น)
  const limitPick = window.ivPickLimit(limits, d.investDate);
  const curLimit = limitPick.limit;
  const set = (k, v) => setD(p => ({ ...p, [k]: v }));

  const t = window.ivAssetType(d.assetTypeCode);
  // รอบ 10: ช่อง "วิธีคืนต้น" แสดงเฉพาะประเภทที่ติ๊ก "รองรับการทยอยคืนเงินต้น" (พันธบัตร/หุ้นกู้)
  const canInst = !!(t && t.principalInstallment && window.ivCanSetPrincipalInstallment(t));
  const isInst = canInst && d.repayType === 'INSTALLMENT';
  // รายการทยอยคืนต้นกรอกแบบ "หน้าตั๋ว + ราคาซื้อจริง" (ผลรวมงวดเงินต้นต้องเท่าหน้าตั๋ว) แม้ประเภทตั้งเป็นแบบหน่วย
  const isUnit = !!(t && t.valuationMode === 'unit') && !isInst;
  const isStock = !!(t && t.detailType === 'STOCK');   // หุ้นสามัญ (อ่านจากรูปแบบรายละเอียดของประเภท — รอบ 7): ผลตอบแทนเป็นเงินปันผลรายปี ไม่มีดอกเบี้ย

  // ── คำนวณจำนวนเงินลงทุนให้สอดคล้องกัน ──
  //  • แบบมูลค่า : ราคาหน้าตั๋ว + ราคาซื้อจริง (= จำนวนเงินลงทุน/ต้นทุน) → ส่วนต่าง = หน้าตั๋ว − ซื้อจริง
  //  • แบบหน่วย : จำนวนเงินลงทุน = ราคาซื้อต่อหน่วย × จำนวนหน่วย
  //  ราคาตลาดไม่กรอกที่นี่ — ไปบันทึกเคลื่อนไหวที่ "ราคาตลาดประจำวัน" (ราคาตั้งต้น = ราคาซื้อ)
  const buyP = Number(d.buyPrice || 0);
  const unitsN = Number(d.units || 0);
  const amt = isUnit ? buyP * unitsN : Number(d.investAmount || 0);
  const face = isUnit ? 0 : Number(d.faceValue || 0);
  const diffFace = face > 0 && amt > 0 ? face - amt : 0;
  const marketValue = amt;

  // ── ตารางดอกเบี้ยรับตามงวด ──
  //  ไม่มีการทยอยคืนเงินต้นในรายการลงทุนรอบแรก (การผ่อนเงินต้นรายงวดมีเฉพาะเมนูเงินให้สหกรณ์อื่นกู้)
  //  (รอบ 10) ทยอยคืนเงินต้นเป็นงวด = งวดเงินต้นแยกจากงวดดอกเบี้ย · ดอกเบี้ยคิดจากต้นคงเหลือ (ผ่อนต้นในเมนูเงินให้สหกรณ์อื่นกู้เป็นคนละเรื่อง)
  const canAmort = false;
  const prinRows = isInst ? (d.prin || []).filter(x => x.date || (x.amount !== '' && x.amount != null)).map(x => ({ date: x.date || '', amount: Number(x.amount || 0) })) : [];
  const prinValid = prinRows.filter(x => x.date && x.amount > 0);
  const prinSum = Math.round(prinRows.reduce((a, x) => a + x.amount, 0) * 100) / 100;
  const prinSorted = prinRows.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const prinGap = Math.round((face - prinSum) * 100) / 100;
  // ข้อความตาม SA v0.9.1 ERR-880 (วันที่งวดเงินต้นไม่ถูกต้อง · BR-INV-089)
  const E880 = (found) => 'บันทึกตารางเงินต้นไม่ได้ เพราะ: (ก) งวดเงินต้นสุดท้ายต้องตรงวันครบกำหนด (ข) ทุกงวดต้องอยู่ระหว่างวันลงทุนถึงวันครบกำหนด (ค) วันที่ของแต่ละงวดห้ามซ้ำกัน — ตรวจพบ: ' + found;
  const prinErr = !isInst ? ''
    : !(face > 0) ? 'กรอกราคาหน้าตั๋วก่อน — ผลรวมงวดเงินต้นต้องเท่ากับราคาหน้าตั๋ว'
    : prinRows.length === 0 ? 'กำหนดงวดเงินต้นอย่างน้อย 1 งวด (กด “สร้างงวดเท่า ๆ กัน” หรือ “เพิ่มงวด”)'
    : prinRows.some(x => !x.date || !(x.amount > 0)) ? 'งวดเงินต้นทุกแถวต้องมีวันที่และจำนวนเงินมากกว่า 0'
    : prinRows.some(x => (d.investDate && x.date <= d.investDate) || (d.maturityDate && x.date > d.maturityDate)) ? E880('มีงวดที่วันที่อยู่นอกช่วงวันลงทุนถึงวันครบกำหนด')
    : new Set(prinRows.map(x => x.date)).size !== prinRows.length ? E880('มีวันที่งวดเงินต้นซ้ำกัน')
    : (d.maturityDate && prinSorted[prinSorted.length - 1].date !== d.maturityDate) ? E880('งวดเงินต้นสุดท้ายไม่ตรงวันครบกำหนด')
    : Math.abs(prinGap) > 0.005 ? 'ผลรวมงวดเงินต้นต้องเท่ากับราคาหน้าตั๋ว — หน้าตั๋ว ' + fmt.money(face, 2) + ' · ผลรวมงวด ' + fmt.money(prinSum, 2) + ' · ' + (prinGap > 0 ? 'ยังขาด ' : 'เกิน ') + fmt.money(Math.abs(prinGap), 2) + ' บาท' : '';
  const schedule = isStock
    ? invBuildDividends({ amount: amt, rate: d.couponRate, month: d.dividendMonth, startDate: d.investDate })
    : invBuildSchedule({ principal: face > 0 ? face : amt, rate: d.couponRate, freq: d.couponFreq,
        startDate: d.investDate, maturityDate: d.maturityDate, firstDate: d.nextCouponDate,
        amortize: canAmort && d.amortize, perPrincipal: d.perPrincipal,
        principals: isInst && !prinErr ? prinValid : undefined });
  const amortOn = canAmort && d.amortize && schedule.length > 1;
  const schedTotal = schedule.reduce((a, r) => a + r.interest, 0);
  // สร้างงวดเงินต้นเท่า ๆ กัน: งวดสุดท้ายตรงวันครบกำหนด ถอยหลังทีละ N เดือน · งวดสุดท้ายรับส่วนที่เหลือ (ปัดเศษ)
  const genPrin = () => {
    const n = Math.max(1, Math.floor(Number(d.instCount) || 0)), m = Math.max(1, Math.floor(Number(d.instMonths) || 0));
    if (!d.maturityDate || !(face > 0)) return;
    const ds = []; for (let i = n - 1; i >= 0; i--) ds.push(invAddMonths(d.maturityDate, -m * i));
    const each = Math.round(face / n * 100) / 100; let left = face;
    set('prin', ds.map((dt, i) => { const a = i === n - 1 ? Math.round(left * 100) / 100 : each; left -= each; return { date: dt, amount: String(a) }; }));
  };
  const setPrin = (i, patch) => set('prin', (d.prin || []).map((x, k) => k === i ? { ...x, ...patch } : x));

  // ── ตรวจสอบประเภทสินทรัพย์ตามประกาศ ──
  const typeAllowed = t ? (t.enabled && t.countLimit) : null;

  // ── ตรวจสอบวงเงิน 2 มิติ: ตามประเภทสินทรัพย์ + ตามเพดานแหล่งเงิน (เกินเป็นคำเตือน ไม่ล็อกปุ่มส่งอนุมัติ) ──
  const chk = window.ivLimitCheck({ assetTypeCode: d.assetTypeCode, fundTag: d.fundTag, fundTagCode: d.fundTagCode, investDate: d.investDate, amount: amt });

  // ── ตรวจลำดับวันที่ ──
  const dateErr = d.maturityDate && d.investDate && d.maturityDate < d.investDate ? 'วันที่ครบกำหนดต้องไม่ก่อนวันที่ลงทุน'
    : (d.nextCouponDate && d.investDate && d.nextCouponDate < d.investDate) ? 'วันที่รับดอกเบี้ยครั้งแรกต้องไม่ก่อนวันที่ลงทุน'
    : (d.nextCouponDate && d.maturityDate && d.nextCouponDate > d.maturityDate) ? 'วันที่รับดอกเบี้ยครั้งแรกต้องไม่หลังวันที่ครบกำหนด' : '';
  const numErr = [d.investAmount, d.faceValue, d.buyPrice, d.units, d.couponRate, d.yieldRate, d.perPrincipal].some(v => v !== '' && v != null && Number(v) < 0)
    ? 'ตัวเลขในช่องกรอกต้องไม่ติดลบ' : '';

  const requiredOk = d.assetTypeCode && d.securityName.trim() && d.issuerCode &&
                     (!t || !t.needMaturity || d.maturityDate) && !dateErr && !numErr && !prinErr &&
                     (isUnit ? (buyP > 0 && unitsN > 0) : amt > 0);
  const fundOk = !!d.fundTag;   // เลือกแหล่งเงินก่อนส่งอนุมัติ (บันทึกร่างเว้นว่างได้)
  // ส่งอนุมัติต้องมีวงเงินปีที่อนุมัติแล้ว + แถววงเงินของประเภท · ปีที่ปิดแล้วส่งไม่ได้ · ถ้าค่าตั้งระบบเป็น "ห้าม" แล้วเกินวงเงินส่งไม่ได้ (บันทึกร่างได้เสมอ) (รอบ 6 · FND-4869)
  const sysCfg = window.ivCfgSystem ? window.ivCfgSystem() : { limitBlock: 'WARN' };
  const sendBlock = !chk.limit ? 'ยังไม่มีวงเงินลงทุนประจำปี ' + chk.year + ' ที่อนุมัติแล้ว — ส่งอนุมัติไม่ได้ (บันทึกร่างได้)'
    : chk.limit.status === 'ปิดปี' ? 'ปีวงเงิน ' + chk.year + ' ปิดแล้ว — ส่งอนุมัติไม่ได้ (บันทึกร่างได้)'
    : (d.assetTypeCode && chk.noTypeRow) ? 'ประเภทสินทรัพย์นี้ยังไม่มีแถววงเงินของปี ' + chk.year + ' — เพิ่มที่ค่าคงที่วงเงินลงทุนประจำปีก่อนจึงส่งอนุมัติได้ (บันทึกร่างได้)'
    : (sysCfg.limitBlock === 'BLOCK' && chk.over) ? 'รายการนี้เกินวงเงิน และค่าตั้งระบบกำหนดให้ห้ามส่งอนุมัติ — ปรับจำนวนเงินหรือขอเพิ่มวงเงิน (บันทึกร่างได้)' : '';

  // แนบไฟล์ — ใช้ตัวแนบไฟล์กลางของระบบ (ErpAttach) เก็บไฟล์ขนาดเล็กไว้เปิดดูได้
  const addDoc = (files) => {
    if (!window.erpAttachRead) return;
    window.erpAttachRead(files, { keepData: true }).then(m => setD(prev => ({ ...prev, docs: [...(prev.docs || []), ...m] })));
  };
  const rmDoc = (i) => set('docs', d.docs.filter((_, idx) => idx !== i));

  const finalize = (status) => {
    const rec = {
      id: d.id, investDate: d.investDate, assetTypeCode: d.assetTypeCode,
      securityName: d.securityName.trim(), securityCode: d.securityCode.trim(),
      issuerCode: d.issuerCode, rating: d.rating || (window.ivIssuer(d.issuerCode) || {}).rating || '—',
      faceValue: face > 0 ? Math.round(face * 100) / 100 : 0, faceDiff: Math.round(diffFace * 100) / 100,
      buyPrice: isUnit ? +buyP.toFixed(4) : 0, units: isUnit ? unitsN : 0,
      investAmount: Math.round(amt * 100) / 100, currentValue: Math.round(marketValue * 100) / 100,
      marketPrice: isUnit ? +buyP.toFixed(4) : null, marketAsOf: isUnit ? d.investDate : null,
      couponRate: Number(d.couponRate || 0), yieldRate: isStock ? Number(d.couponRate || 0) : Number(d.yieldRate || 0), couponFreq: isStock ? 'รายปี' : d.couponFreq,
      returnKind: isStock ? 'dividend' : 'interest', dividendMonth: isStock ? d.dividendMonth : null,
      amortize: amortOn, perPrincipal: amortOn ? (schedule[0] ? schedule[0].principal : 0) : 0,
      principalRepay: isInst ? 'INSTALLMENT' : 'LUMPSUM',   // รอบ 10: วิธีคืนต้น
      startDate: d.investDate, maturityDate: d.maturityDate || null, nextCouponDate: d.nextCouponDate || (schedule[0] ? schedule[0].dueDate : null),
      fundTag: d.fundTag, fundTagCode: d.fundTagCode, accrued: 0, owner: d.owner,
      overLimitWarn: status === 'pending' ? chk.overs : [],   // คำเตือนเกินวงเงิน ณ วันส่งอนุมัติ (ผู้อนุมัติต้องใส่เหตุผลถ้าเกิน)
      status, approver: '', docs: d.docs,
      // ผู้ส่งอนุมัติ = ผู้ใช้ที่บันทึก (ใช้ตรวจว่าอนุมัติรายการตัวเองไม่ได้ · ไม่ใช่ช่องผู้รับผิดชอบที่แก้ได้)
      submittedBy: status === 'pending' ? IV_USER : '', submittedAt: status === 'pending' ? ivNow() : '',
    };
    const next = [rec, ...port];
    setPort(next); window.ivSavePort(next);
    // สร้างแผนรับดอกเบี้ยตามงวด → ไปแสดงที่ทะเบียนพอร์ต (รายละเอียด) และหน้าบันทึกรับผลตอบแทน
    const prinNew = isInst ? prinSorted : [];   // งวดเงินต้น (ชนิด "เงินต้น") — งวดสุดท้ายตรงวันครบกำหนด ทำผ่านหน้าไถ่ถอน
    if (schedule.length || prinNew.length) {
      const rets = window.ivLoadReturns();
      const be = String(Number(d.investDate.slice(0, 4)) + 543);
      let seq = rets.reduce((m, r) => Math.max(m, Number(String(r.id).split('-').pop()) || 0), 0);
      const rows = schedule.map(sc => ({
        id: 'RC-' + be + '-' + String(++seq).padStart(4, '0'), invId: rec.id, type: isStock ? 'เงินปันผล' : 'ดอกเบี้ย', dueDate: sc.dueDate,
        expect: sc.interest, actual: null, wht: 0, fee: 0, net: null, receivedDate: null, bank: '', ref: '', status: 'pending',
        ...(amortOn ? { principal: sc.principal, balanceAfter: sc.balance } : {}),
      }));
      const prows = prinNew.map((x, i) => ({
        id: 'RC-' + be + '-' + String(++seq).padStart(4, '0'), invId: rec.id, type: window.IV_PRIN, dueDate: x.date, expect: Math.round(x.amount * 100) / 100,
        actual: null, wht: 0, fee: 0, net: null, receivedDate: null, bank: '', ref: '', status: 'pending', final: i === prinNew.length - 1, costCut: 0,
      }));
      window.ivSaveReturns([...rows, ...prows, ...rets]);
    }
    // ราคาตั้งต้นในคลังราคาตลาด = ราคาซื้อ (จนกว่าจะบันทึกที่หน้าราคาตลาดประจำวัน)
    //  ตั้งเฉพาะเมื่อส่งอนุมัติ (ไม่ใช่ร่าง) และรหัสนี้ยังไม่มีราคาตลาดที่ใหม่กว่าวันที่ลงทุน — ไม่ทับราคาตลาดที่มีอยู่
    if (status === 'pending' && isUnit && buyP > 0 && rec.securityCode) {
      const ms = window.ivLoadMarket();
      ms.prices = ms.prices || {};
      const cur = ms.prices[rec.securityCode];
      if (!cur || !cur.asOf || cur.asOf <= d.investDate) {
        ms.prices[rec.securityCode] = { price: +buyP.toFixed(4), prevClose: +buyP.toFixed(4), asOf: d.investDate };
        window.ivSaveMarket(ms);
      }
    }
    audit.log({ action: 'create', module: 'การเงินการลงทุน — บันทึกการลงทุน',
      target: `${rec.id} · ${rec.securityName}`,
      summary: `${status === 'pending' ? 'ส่งอนุมัติ' : 'บันทึกร่าง'}รายการลงทุน ${rec.id} (${fmt.money(amt, 2)} บาท)`,
      changes: [{ field: 'จำนวนเงินลงทุน', before: '—', after: fmt.money(amt, 2) }] });
    const extras = [];
    if (schedule.length) extras.push('สร้างแผนรับ' + (isStock ? 'เงินปันผล ' : 'ดอกเบี้ย ') + schedule.length + ' งวดแล้ว');
    if (isInst) extras.push('สร้างงวดเงินต้น ' + prinSorted.length + ' งวดแล้ว');
    if (status === 'pending' && chk.over) extras.push('มีคำเตือนเกินวงเงิน ผู้อนุมัติต้องใส่เหตุผลก่อนอนุมัติ');
    onToast && onToast(`${status === 'pending' ? 'ส่งอนุมัติ' : 'บันทึกร่าง'}รายการลงทุน ${rec.id} เรียบร้อย${extras.length ? ' · ' + extras.join(' · ') : ''}`);
    setD({ ...blank(), id: window.ivNextInvNo(next) });   // เลขที่ถัดไปคำนวณจากพอร์ตที่เพิ่งบันทึก (กันเลขซ้ำ)
  };

  return (
    <div data-screen-label="หน้าบันทึกการลงทุนใหม่">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>บันทึกการลงทุนใหม่</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            บันทึกรายการลงทุนพร้อมตรวจสอบวงเงินประจำปีและประเภทสินทรัพย์ตามประกาศ ก่อนส่งอนุมัติ
          </div>
        </div>
        <span className="spacer" />
        <span className="lb-docno"><span className="lb-docno-k">เลขที่รายการลงทุน</span><span className="lb-docno-v">{d.id}</span></span>
      </div>

      <div className="iv-form-layout">
        {/* ── ฟอร์ม ── */}
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <IvSection icon="info" title="ข้อมูลรายการและหลักทรัพย์">
            <div className="iv-form-grid c3">
              <IvField label="ประเภทสินทรัพย์" required>
                <select className="cfg-input" value={d.assetTypeCode} onChange={(e) => { const v = e.target.value; set('assetTypeCode', v); const at = window.ivAssetType(v); if (at && !at.needMaturity) set('maturityDate', '');
                  if (!(at && at.principalInstallment && window.ivCanSetPrincipalInstallment(at))) { set('repayType', 'LUMPSUM'); set('prin', []); } }}>
                  <option value="">— เลือก —</option>
                  {window.ivAssetTypes().filter(a => a.enabled || a.code === d.assetTypeCode).map(a => <option key={a.code} value={a.code}>{a.name}</option>)}
                </select>
              </IvField>
              <IvField label="ผู้ออกหลักทรัพย์ / คู่สัญญา" required>
                <select className="cfg-input" value={d.issuerCode} onChange={(e) => { const v = e.target.value; set('issuerCode', v); const is = window.ivIssuer(v); if (is) set('rating', is.rating); }}>
                  <option value="">— เลือก —</option>
                  {window.ivIssuers().filter(i => i.enabled || i.code === d.issuerCode).map(i => <option key={i.code} value={i.code}>{i.name}</option>)}
                </select>
              </IvField>
              <IvField label="อันดับเครดิต" hint="ตั้งต้นจากผู้ออก แก้ได้ · เก็บเป็นค่า ณ วันลงทุน">
                <input className="cfg-input" value={d.rating} placeholder="เช่น AAA (tris)" onChange={(e) => set('rating', e.target.value)} />
              </IvField>
              <IvField label="รหัสหลักทรัพย์">
                <input className="cfg-input mono" value={d.securityCode} placeholder="เช่น LB29DA" onChange={(e) => set('securityCode', e.target.value)} />
              </IvField>
              <IvField label="ชื่อหลักทรัพย์" required span={3}>
                <input className="cfg-input" value={d.securityName} placeholder="เช่น พันธบัตรรัฐบาล LB29DA" onChange={(e) => set('securityName', e.target.value)} />
              </IvField>
            </div>
          </IvSection>

          <IvSection icon="money" title="ข้อมูลเงินลงทุนและผลตอบแทน"
                     right={t ? <span className={"chip " + (isUnit ? 'primary' : 'info')}><span className="dot-c" />ลงทุนแบบ{isUnit ? 'หน่วยลงทุน' : 'มูลค่า'}</span> : null}>
            <div className="iv-form-grid c4">
              {isUnit ? (
                <>
                  <IvField label="ราคาซื้อต่อหน่วย" required>
                    <div className="mp-price-wrap">
                      <input className="cfg-input mono mp-price-in" type="number" inputMode="decimal" value={d.buyPrice} placeholder="0.00" onChange={(e) => set('buyPrice', e.target.value)} />
                      <span className="mp-price-unit">บาท</span>
                    </div>
                  </IvField>
                  <IvField label="จำนวนหน่วย" required>
                    <input className="cfg-input mono" type="number" value={d.units} style={{ textAlign: 'right' }} placeholder="0" onChange={(e) => set('units', e.target.value)} />
                  </IvField>
                  <IvField label="จำนวนเงินลงทุน" hint="ราคาซื้อ × จำนวนหน่วย">
                    <div className="lt-num-wrap">
                      <input className="cfg-input mono" readOnly value={amt ? fmt.money(amt, 2) : ''} style={{ textAlign: 'right', background: 'var(--bg-subtle)' }} placeholder="0.00" />
                      <span className="lt-suffix">บาท</span>
                    </div>
                  </IvField>
                </>
              ) : (
                <>
                  <IvField label="ราคาหน้าตั๋ว" required={isInst} hint={isInst ? 'หน้าตั๋วทั้งฉบับ — ผลรวมงวดเงินต้นต้องเท่าค่านี้' : 'เว้นว่างถ้าไม่มีหน้าตั๋ว (เช่น เงินฝาก)'}>
                    <IvMoneyInput value={d.faceValue} onChange={(v) => set('faceValue', v)} />
                  </IvField>
                  <IvField label="ราคาซื้อจริง" required hint={d.assetTypeCode ? 'จำนวนเงินที่จ่ายจริง = เงินลงทุน (ต้นทุน)' : 'เลือกประเภทสินทรัพย์ก่อน'}>
                    <IvMoneyInput value={d.investAmount} onChange={(v) => set('investAmount', v)} />
                  </IvField>
                  <IvField label="ส่วนต่าง" span={2}
                           hint={face > 0 && amt > 0 ? (diffFace > 0 ? 'ส่วนลดรับ — ซื้อต่ำกว่าหน้าตั๋ว' : diffFace < 0 ? 'ส่วนเกินมูลค่า — ซื้อสูงกว่าหน้าตั๋ว' : 'ซื้อเท่ากับราคาหน้าตั๋ว') : 'ราคาหน้าตั๋ว − ราคาซื้อจริง'}>
                    <div className="lt-num-wrap">
                      <input className="cfg-input mono" readOnly value={face > 0 && amt > 0 ? (diffFace < 0 ? '−' : '') + fmt.money(Math.abs(diffFace), 2) : ''} placeholder="—"
                             style={{ textAlign: 'right', background: 'var(--bg-subtle)', color: diffFace > 0 ? 'var(--success)' : diffFace < 0 ? 'var(--danger)' : undefined }} />
                      <span className="lt-suffix">บาท</span>
                    </div>
                  </IvField>
                </>
              )}
              {isStock ? (
                <>
                  <IvField label="ผลตอบแทนคาดการณ์ (%/ปี)" hint="เงินปันผลจ่ายปีละครั้ง · ไม่มีดอกเบี้ย">
                    <input className="cfg-input mono" type="number" value={d.couponRate} style={{ textAlign: 'right' }} placeholder="0.00" onChange={(e) => set('couponRate', e.target.value)} />
                  </IvField>
                  <IvField label="เดือนที่คาดว่าจ่ายปันผล">
                    <select className="cfg-input" value={d.dividendMonth} onChange={(e) => set('dividendMonth', e.target.value)}>
                      {INV_TH_MONTHS.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
                    </select>
                  </IvField>
                  <IvField label="รอบจ่ายผลตอบแทน" span={2}>
                    <input className="cfg-input" disabled value="รายปี (ปีละครั้ง)" />
                  </IvField>
                </>
              ) : (
                <>
                  <IvField label="อัตราดอกเบี้ย (%)">
                    <input className="cfg-input mono" type="number" value={d.couponRate} style={{ textAlign: 'right' }} placeholder="0.00" onChange={(e) => set('couponRate', e.target.value)} />
                  </IvField>
                  <IvField label="อัตราผลตอบแทน (Yield %)">
                    <input className="cfg-input mono" type="number" value={d.yieldRate} style={{ textAlign: 'right' }} placeholder="0.00" onChange={(e) => set('yieldRate', e.target.value)} />
                  </IvField>
                  <IvField label="รอบจ่ายดอกเบี้ย">
                    <select className="cfg-input" value={d.couponFreq} onChange={(e) => set('couponFreq', e.target.value)}>
                      {window.IV_COUPON_FREQ.map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </IvField>
                </>
              )}
            </div>
          </IvSection>

          <IvSection icon="calendar" title="วันที่ลงทุน">
            <div className="iv-form-grid c3">
              <IvField label="วันที่ลงทุน" required>
                <InvDate value={d.investDate} onChange={(v) => set('investDate', v)} />
              </IvField>
              <IvField label="วันที่ครบกำหนด" required={t && t.needMaturity} hint={t && !t.needMaturity ? 'ประเภทนี้ไม่มีวันครบกำหนด' : ''}>
                <InvDate value={d.maturityDate} disabled={t && !t.needMaturity} onChange={(v) => set('maturityDate', v)} />
              </IvField>
              {!isStock && (
                <IvField label="วันที่รับดอกเบี้ยครั้งแรก" hint="เว้นว่าง = วันที่ลงทุน + รอบจ่ายดอกเบี้ย">
                  <InvDate value={d.nextCouponDate} onChange={(v) => set('nextCouponDate', v)} />
                </IvField>
              )}
            </div>
            {dateErr && <div className="dep-error" style={{ marginTop: 8 }}><Icon name="info" size={13} /> {dateErr}</div>}
          </IvSection>

          {/* รอบ 10 (CHG-121): วิธีคืนต้น — แสดงเฉพาะประเภทที่ติ๊ก "รองรับการทยอยคืนเงินต้น" */}
          {canInst && (
            <IvSection icon="calendar" title="วิธีคืนต้น" right={isInst ? <span className="chip primary"><span className="dot-c" />ทยอยคืนเป็นงวด</span> : <span className="chip info"><span className="dot-c" />คืนครั้งเดียว</span>}>
              <div className="cu-modes" role="radiogroup" aria-label="วิธีคืนต้น" style={{ width: 'auto', display: 'inline-flex' }}>
                {[['LUMPSUM', 'คืนครั้งเดียวเมื่อครบกำหนด'], ['INSTALLMENT', 'ทยอยคืนเป็นงวด']].map(([k, lb]) => (
                  <button key={k} type="button" role="radio" aria-checked={d.repayType === k} className={'cu-mode' + (d.repayType === k ? ' active' : '')}
                          onClick={() => { set('repayType', k); if (k === 'LUMPSUM') set('prin', []); }}>{lb}</button>
                ))}
              </div>
              <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>
                {isInst ? 'ตารางรับจะมีงวดเงินต้นแยกจากงวดดอกเบี้ย · ดอกเบี้ยคิดจากต้นคงเหลือของแต่ละช่วง · งวดเงินต้นสุดท้ายต้องตรงวันครบกำหนดและทำผ่านหน้า “ประมวลผลวันครบกำหนด”'
                  : 'ตั้งต้น = คืนเงินต้นครั้งเดียวเมื่อครบกำหนด · เลือก “ทยอยคืนเป็นงวด” เมื่อผู้ออกคืนเงินต้นเป็นงวดก่อนวันครบกำหนดสุดท้าย'}
              </div>
              {isInst && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                    <div style={{ width: 120 }}><label className="iv-flabel">จำนวนงวดเงินต้น</label>
                      <input className="cfg-input mono" type="number" min="1" value={d.instCount} style={{ textAlign: 'right' }} onChange={(e) => set('instCount', e.target.value)} /></div>
                    <div style={{ width: 150 }}><label className="iv-flabel">ทุก ๆ (เดือน)</label>
                      <input className="cfg-input mono" type="number" min="1" value={d.instMonths} style={{ textAlign: 'right' }} onChange={(e) => set('instMonths', e.target.value)} /></div>
                    <button type="button" className="btn sm" disabled={!d.maturityDate || !(face > 0)} onClick={genPrin} title={!d.maturityDate || !(face > 0) ? 'กรอกราคาหน้าตั๋วและวันที่ครบกำหนดก่อน' : undefined}><Icon name="refresh" size={13} /> สร้างงวดเท่า ๆ กัน</button>
                    <button type="button" className="btn sm" onClick={() => set('prin', [...(d.prin || []), { date: '', amount: '' }])}><Icon name="plus" size={13} /> เพิ่มงวด</button>
                  </div>
                  <div className="table-wrap" style={{ marginTop: 10 }}><table className="tbl cc-ledger-tbl">
                    <thead><tr>
                      <th className="center" style={{ width: 60 }}>งวด</th>
                      <th style={{ width: 200 }}>วันที่รับเงินต้น</th>
                      <th className="right" style={{ width: 220 }}>จำนวนเงินต้น (บาท)</th>
                      <th className="right" style={{ width: 170 }}>ต้นคงเหลือหลังรับ (บาท)</th>
                      <th className="center" style={{ width: 90 }}>จัดการ</th>
                    </tr></thead>
                    <tbody>
                      {(d.prin || []).length === 0 && <tr><td colSpan="5" className="empty-state" style={{ padding: 18 }}>— ยังไม่มีงวดเงินต้น (กด “สร้างงวดเท่า ๆ กัน” หรือ “เพิ่มงวด”) —</td></tr>}
                      {(d.prin || []).map((x, i) => {
                        const left = Math.round((face - (d.prin || []).slice(0, i + 1).reduce((a, y) => a + Number(y.amount || 0), 0)) * 100) / 100;
                        const isLast = i === (d.prin || []).length - 1;
                        return (
                          <tr key={i}>
                            <td className="center mono">{i + 1}{isLast && <div className="muted" style={{ fontSize: 10 }}>งวดสุดท้าย</div>}</td>
                            <td><InvDate value={x.date} onChange={(v) => setPrin(i, { date: v })} /></td>
                            <td><IvMoneyInput value={x.amount} onChange={(v) => setPrin(i, { amount: v })} /></td>
                            <td className="right mono">{face > 0 ? fmt.money(left, 2) : '—'}</td>
                            <td className="center"><button type="button" className="btn sm" onClick={() => set('prin', (d.prin || []).filter((_, k) => k !== i))}><Icon name="close" size={12} /> ลบ</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot><tr>
                      <td colSpan="2" className="right">ผลรวมงวดเงินต้น</td>
                      <td className="right mono"><b>{fmt.money(prinSum, 2)}</b></td>
                      <td className="right mono" style={{ color: Math.abs(prinGap) <= 0.005 && prinRows.length ? 'var(--success)' : 'var(--danger)' }}>
                        หน้าตั๋ว {face > 0 ? fmt.money(face, 2) : '—'}
                      </td>
                      <td />
                    </tr></tfoot>
                  </table></div>
                  {prinErr && <div className="dep-error" role="alert" style={{ marginTop: 8 }}><Icon name="info" size={13} /> {prinErr}</div>}
                </div>
              )}
            </IvSection>
          )}

          <IvSection icon="report" title={isStock ? 'เงินปันผลคาดการณ์ (รายปี)' : amortOn ? 'ตารางรับเงินต้นและดอกเบี้ย (ลดต้นลดดอก)' : isInst ? 'ดอกเบี้ยรับตามงวด (คิดจากต้นคงเหลือ)' : 'ดอกเบี้ยรับตามงวด'}
                     count={schedule.length ? schedule.length + ' งวด' : null}
                     right={schedule.length ? <span className="muted" style={{ fontSize: 12 }}>{isStock ? 'ปันผลรวม' : 'ดอกเบี้ยรวม'} <b className="mono" style={{ color: 'var(--text)' }}>{fmt.money(schedTotal, 2)}</b> บาท</span> : null}>
            {schedule.length === 0 ? (
              <div className="muted" style={{ fontSize: 12, padding: '4px 0' }}>
                {isStock ? 'กรอก จำนวนเงินลงทุน · อัตราผลตอบแทนคาดการณ์ · เดือนที่คาดว่าจ่ายปันผล เพื่อประมาณการเงินปันผลรายปี'
                  : 'กรอก จำนวนเงินลงทุน · อัตราดอกเบี้ย · รอบจ่าย · วันที่ลงทุน และวันที่ครบกำหนด เพื่อคำนวณดอกเบี้ยแต่ละงวด'}
              </div>
            ) : isStock ? (
              <>
                <div className="table-wrap"><table className="tbl cc-ledger-tbl">
                  <thead><tr>
                    <th className="center" style={{ width: 60 }}>งวด</th>
                    <th>ปี</th>
                    <th className="center" style={{ width: 150 }}>วันที่คาดว่าได้รับ</th>
                    <th className="right" style={{ width: 170 }}>เงินปันผลคาดการณ์ (บาท)</th>
                  </tr></thead>
                  <tbody>
                    {schedule.map(r => (
                      <tr key={r.no}>
                        <td className="center mono">{r.no}</td>
                        <td>{Number(r.dueDate.slice(0, 4)) + 543}</td>
                        <td className="center mono" style={{ fontSize: 12 }}>{fmt.date(r.dueDate)}</td>
                        <td className="right mono">{fmt.money(r.interest, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
                <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
                  เงินปันผลต่อปี = เงินลงทุน {fmt.money(amt, 2)} × {Number(d.couponRate || 0)}% · เป็นยอดประมาณการ ยอดจริงบันทึกตอนรับที่หน้าบันทึกรับผลตอบแทน
                </div>
              </>
            ) : (
              <>
                <div className="table-wrap"><div className="table-scroll" style={{ maxHeight: 320 }}>
                  <table className="tbl cc-ledger-tbl">
                    <thead><tr>
                      <th className="center" style={{ width: 60 }}>งวด</th>
                      <th>ช่วงเวลา</th>
                      <th className="center" style={{ width: 110 }}>วันที่รับ</th>
                      <th className="right" style={{ width: 80 }}>จำนวนวัน</th>
                      {isInst && <th className="right" style={{ width: 160 }}>ต้นคงเหลือต้นงวด (บาท)</th>}
                      {amortOn && <th className="right" style={{ width: 140 }}>เงินต้นคืน (บาท)</th>}
                      <th className="right" style={{ width: 140 }}>ดอกเบี้ย (บาท)</th>
                      {amortOn && <th className="right" style={{ width: 140 }}>รวมรับ (บาท)</th>}
                      {amortOn && <th className="right" style={{ width: 150 }}>เงินต้นคงเหลือ (บาท)</th>}
                    </tr></thead>
                    <tbody>
                      {schedule.map(r => (
                        <tr key={r.no}>
                          <td className="center mono">{r.no}</td>
                          <td style={{ fontSize: 12 }}>{fmt.date(r.from)} – {fmt.date(r.dueDate)}</td>
                          <td className="center mono" style={{ fontSize: 12 }}>{fmt.date(r.dueDate)}</td>
                          <td className="right mono">{r.days}</td>
                          {isInst && <td className="right mono">{fmt.money(r.openBal, 2)}{r.segs && r.segs.length > 1 && <div className="muted" style={{ fontSize: 10.5, textAlign: 'right' }}>แบ่งช่วงตามวันคืนต้น: {r.segs.map(s => fmt.money(s.bal, 2) + ' × ' + s.days + ' วัน').join(' + ')}</div>}</td>}
                          {amortOn && <td className="right mono">{fmt.money(r.principal, 2)}</td>}
                          <td className="right mono">{fmt.money(r.interest, 2)}</td>
                          {amortOn && <td className="right mono"><b>{fmt.money(r.principal + r.interest, 2)}</b></td>}
                          {amortOn && <td className="right mono">{fmt.money(r.balance, 2)}</td>}
                        </tr>
                      ))}
                    </tbody>
                    <tfoot><tr>
                      <td colSpan="3" className="right">รวม {schedule.length} งวด</td>
                      <td className="right mono">{schedule.reduce((a, r) => a + r.days, 0)}</td>
                      {isInst && <td />}
                      {amortOn && <td className="right mono"><b>{fmt.money(schedule.reduce((a, r) => a + r.principal, 0), 2)}</b></td>}
                      <td className="right mono"><b>{fmt.money(schedTotal, 2)}</b></td>
                      {amortOn && <td className="right mono"><b>{fmt.money(schedule.reduce((a, r) => a + r.principal + r.interest, 0), 2)}</b></td>}
                      {amortOn && <td />}
                    </tr></tfoot>
                  </table>
                </div></div>
                <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
                  {isInst ? 'ดอกเบี้ยแต่ละช่วง = ต้นคงเหลือในช่วงนั้น × ' + Number(d.couponRate || 0) + '% × จำนวนวัน ÷ 365 · ถ้าวันคืนต้นไม่ตรงวันรับดอกเบี้ย แบ่งช่วงตามวันจริงก่อน/หลังวันคืนต้น · งวดเงินต้นแสดงแยกที่หน้าบันทึกรับผลตอบแทน · '
                    : amortOn
                    ? 'ดอกเบี้ยงวด = เงินต้นคงเหลือต้นงวด × ' + Number(d.couponRate || 0) + '% × จำนวนวัน ÷ 365 (ลดต้นลดดอก) · '
                    : 'ดอกเบี้ยงวด = ' + (face > 0 ? 'ราคาหน้าตั๋ว' : 'เงินต้น') + ' ' + fmt.money(face > 0 ? face : amt, 2) + ' × ' + Number(d.couponRate || 0) + '% × จำนวนวัน ÷ 365 · '}
                  เมื่อบันทึก ระบบจะสร้างงวดเหล่านี้ไปที่ทะเบียนพอร์ตและหน้าบันทึกรับผลตอบแทน
                </div>
              </>
            )}
          </IvSection>

          <IvSection icon="wallet" title="แหล่งเงินและผู้รับผิดชอบ">
            <div className="iv-form-grid c2">
              <IvField label="แหล่งเงิน / Tag" required hint="บังคับเลือกก่อนส่งอนุมัติ (บันทึกร่างเว้นว่างได้) เพื่อนับเพดานของแหล่งเงิน">
                <select className="cfg-input" value={d.fundTagCode || ''} onChange={(e) => { const f0 = window.ivFundTags().find(x => x.code === e.target.value); setD(p => ({ ...p, fundTagCode: e.target.value, fundTag: f0 ? f0.tag : '' })); }}>
                  <option value="">— เลือก —</option>
                  {window.ivFundTags().filter(f => f.enabled !== false || f.code === d.fundTagCode).map(f => <option key={f.code} value={f.code}>{f.tag}{f.enabled === false ? ' (ปิดใช้งาน)' : ''}</option>)}
                </select>
              </IvField>
              <IvField label="ผู้รับผิดชอบ">
                <input className="cfg-input" value={d.owner} onChange={(e) => set('owner', e.target.value)} />
              </IvField>
            </div>
          </IvSection>

          <IvSection icon="attach" title="เอกสารประกอบ"
                     right={<><span className="gc-count">{d.docs.length}</span>{window.ErpAttachBtn ? <window.ErpAttachBtn onAdd={addDoc} /> : null}</>}>
            {window.ErpAttach
              ? <window.ErpAttach files={d.docs} onAdd={addDoc} onRemove={rmDoc} button={false} emptyText="ยังไม่มีเอกสารแนบ" />
              : <IvDocList docs={d.docs} />}
            <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>แนบสัญญา · ใบยืนยันการซื้อ · เอกสารอนุมัติ</div>
          </IvSection>
        </div>

        {/* ── แผงตรวจสอบ (sticky) ── */}
        <div className="iv-side">
          <div className="search-card iv-check-card">
            <div className="section-head" style={{ marginBottom: 10 }}><span className="head-bar" /><h3>ตรวจสอบก่อนบันทึก</h3></div>

            {/* ตรวจประเภทสินทรัพย์ตามประกาศ */}
            <div className={"iv-check-line " + (typeAllowed == null ? 'none' : typeAllowed ? 'ok' : 'bad')}>
              <Icon name={typeAllowed ? 'check' : typeAllowed == null ? 'info' : 'close'} size={15} />
              <div>
                <b>ประเภทสินทรัพย์ตามประกาศ</b>
                <div className="muted" style={{ fontSize: 11 }}>
                  {typeAllowed == null ? 'เลือกประเภทสินทรัพย์เพื่อตรวจสอบ'
                    : typeAllowed ? `${t.name} — ลงทุนได้ตามประกาศ (ความเสี่ยง${t.risk})`
                    : `${t.name} — ปิดใช้งานอยู่ ลงทุนใหม่ไม่ได้ (เปิดได้ที่ค่าคงที่ประเภทสินทรัพย์)`}
                </div>
              </div>
            </div>

            {/* รอบ 10: ตรวจงวดเงินต้น (ทยอยคืนเป็นงวด) — ผลรวมต้องเท่าหน้าตั๋ว ไม่ครบ/เกิน = บันทึกไม่ได้ */}
            {isInst && (
              <div className={"iv-check-line " + (prinErr ? 'bad' : 'ok')}>
                <Icon name={prinErr ? 'close' : 'check'} size={15} />
                <div>
                  <b>งวดเงินต้นรวมเท่าหน้าตั๋ว</b>
                  <div className="muted" style={{ fontSize: 11 }}>{prinErr || ('ผลรวม ' + fmt.money(prinSum, 2) + ' บาท = หน้าตั๋ว · ' + prinSorted.length + ' งวด')}</div>
                </div>
              </div>
            )}

            {/* ตรวจวงเงินประจำปี */}
            <div className="iv-limit-box">
              <div className="iv-limit-head">
                <span>ตรวจวงเงิน 2 มิติ · ปี {chk.year} (1 ม.ค. – 31 ธ.ค. {chk.year})</span>
              </div>
              {!chk.limit && (
                <div className="iv-limit-row" style={{ color: 'var(--warning)' }}>
                  <span>{chk.draft ? `วงเงินปี ${chk.year} ยังไม่อนุมัติ (สถานะ ${chk.draft.status}) — ตรวจตามประเภทไม่ได้` : `ยังไม่มีวงเงินลงทุนประจำปี ${chk.year} — ตั้งได้ที่ค่าคงที่วงเงินลงทุนประจำปี`}</span>
                </div>
              )}
              {chk.limit && chk.noTypeRow && (
                <div className="iv-limit-row" style={{ color: 'var(--warning)' }}><span>ประเภทนี้ยังไม่มีแถววงเงินของปี {chk.year} — เพิ่มได้ที่ค่าคงที่วงเงินลงทุนประจำปี</span></div>
              )}
              {[['1) ตามประเภทสินทรัพย์', chk.typeRow], ['รวมทั้งปี', chk.totalRow], ['2) ตามแหล่งเงิน', chk.fundRow]].map(([ttl, r]) => r && (
                <div key={ttl} style={{ borderTop: '1px solid var(--divider)', paddingTop: 6, marginTop: 6 }}>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{ttl}{ttl.startsWith('1') || ttl.startsWith('2') ? ' — ' + r.label.replace(/^(ประเภท|แหล่งเงิน) /, '') : ''}</div>
                  <div className="iv-limit-row"><span>วงเงิน / เพดาน</span><span className="mono">{fmt.money(r.limit, 2)}</span></div>
                  <div className="iv-limit-row"><span>ใช้ไปแล้ว</span><span className="mono">{fmt.money(r.used, 2)}</span></div>
                  <div className="iv-limit-row strong"><span>คงเหลือหลังรายการนี้</span><span className={"mono" + (r.over > 0 ? ' bad' : '')}>{(r.remain < 0 ? '−' : '') + fmt.money(Math.abs(r.remain), 2)}</span></div>
                  <div style={{ margin: '6px 0 2px' }}><IvBar pct={r.limit ? (r.after / r.limit) * 100 : 0} /></div>
                </div>
              ))}
              {chk.noFund && <div className="iv-limit-row" style={{ color: 'var(--warning)', marginTop: 6 }}><span>แหล่งเงินนี้ไม่ได้ตั้งเพดานของปี {chk.year} — ไม่ตรวจเพดานแหล่งเงิน</span></div>}
              {!d.fundTag && <div className="muted" style={{ fontSize: 11.5, padding: '6px 0' }}>เลือกแหล่งเงินเพื่อตรวจเพดานของแหล่งเงิน</div>}
              {!d.assetTypeCode && <div className="muted" style={{ fontSize: 11.5, padding: '6px 0' }}>เลือกประเภทสินทรัพย์เพื่อตรวจวงเงินตามประเภท</div>}
            </div>

            {/* ผลตรวจวงเงิน — เกินเป็นคำเตือน ไม่ล็อกปุ่ม */}
            {amt > 0 && (chk.typeRow || chk.fundRow) && (
              !chk.over ? (
                <div className="ivl-result ok"><Icon name="check" size={16} />
                  <div><b>อยู่ในวงเงิน</b><div className="muted" style={{ fontSize: 11 }}>ทั้งตามประเภทและตามแหล่งเงิน (เท่าที่ตั้งไว้)</div></div>
                </div>
              ) : (
                <div className="ivl-result bad" role="alert"><Icon name="info" size={16} />
                  <div><b>คำเตือน: เกินวงเงิน</b><div className="muted" style={{ fontSize: 11 }}>
                    {chk.overs.map((s, i) => <div key={i}>{s}</div>)}
                    ส่งอนุมัติได้ แต่ผู้อนุมัติต้องใส่เหตุผลที่อนุมัติทั้งที่เกิน
                  </div></div>
                </div>
              )
            )}

            {/* สรุปยอด */}
            <div className="iv-side-total">
              <span className="iv-side-total-k">จำนวนเงินลงทุน</span>
              <span className="iv-side-total-v">{fmt.money(amt, 2)} บาท</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
              <button className="btn block" disabled={!requiredOk} onClick={() => finalize('draft')}><Icon name="check" /> บันทึกร่าง</button>
              <button className="btn primary block" disabled={!requiredOk || !fundOk || (t && !t.enabled) || !!sendBlock}
                      onClick={() => finalize('pending')}><Icon name="upload" /> บันทึกและส่งอนุมัติ</button>
              {requiredOk && fundOk && sendBlock && <div className="dep-error" role="alert" style={{ fontSize: 11.5 }}><Icon name="info" size={13} /> {sendBlock}</div>}
              {!requiredOk && <div className="muted" style={{ fontSize: 11, textAlign: 'center' }}>{dateErr || numErr || prinErr || 'กรอกข้อมูลที่จำเป็น (*) ให้ครบก่อน'}</div>}
              {requiredOk && !fundOk && <div className="muted" style={{ fontSize: 11, textAlign: 'center' }}>เลือกแหล่งเงินก่อนส่งอนุมัติ (บันทึกร่างได้)</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { NewInvestmentPage });
