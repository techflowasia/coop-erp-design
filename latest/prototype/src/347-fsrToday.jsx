// ════════════════════════════════════════════════════════════════════
//  คืนค่าหุ้น — ระบบการเงิน (เคาน์เตอร์รับ–จ่ายเงิน)
//  จ่ายคืนค่าหุ้นให้สมาชิก · หักโอนชำระหนี้ · ออกใบเสร็จ
//  โครงสร้างตามแบบฟอร์มเดิม:
//    ① ออกใบเสร็จ ② ข้อมูลสมาชิก ③ รายละเอียดหุ้น
//    ④ รายละเอียดการจ่ายเงิน (+ ตั้งหุ้นค้างจ่าย) ⑤ ยอดถอน/โอนชำระหนี้/คงเหลือสุทธิ
//    ⑥ หักชำระหนี้ (ตามสัญญา) ⑦ หักชำระอื่น ๆ
//  ใช้ข้อมูลสาธิตร่วมกับ data-share-refund.js (SRF_*) + SrfMemberSearchModal
//  ใช้ icr-* / sr-* / sw-* จาก styles.css · fmt จาก data.js
// ════════════════════════════════════════════════════════════════════

const fsrToday = () => (window.finToday ? window.finToday() : new Date().toISOString().slice(0, 10));

// ════════════════════════════════════════════════════════════════════
//  ใบสั่งคืนค่าหุ้น / ถอนหุ้นกึ่งหนึ่ง ที่ส่งมาจาก "ทะเบียนและติดตามหนี้"
//  เก็บที่ fin_share_orders_v1 · สถานะ wait (รอจ่าย) / paid (จ่ายแล้ว) / returned (ตีกลับ)
//  ฝั่งทะเบียนส่งใบสั่งเข้ามาด้วย window.fsrOrderSubmit(order) (ยังไม่ได้เชื่อม — ใช้ตัวอย่างไปก่อน)
// ════════════════════════════════════════════════════════════════════
const FSR_STORE = 'fin_share_orders_v1';
// ระยะ/หัวส่วนของหน้ารายละเอียดใบสั่ง (เทียบหน้าการเงินอื่น: การ์ดห่าง 14px · แถวช่องกรอกห่าง 11px · หัวส่วนใช้ขีดเขียว)
(function () {
  try {
    if (document.getElementById('fsr-ord-css')) return;
    const st = document.createElement('style'); st.id = 'fsr-ord-css';
    st.textContent = [
      '.fsr-bar{display:inline-block;width:3px;height:14px;background:var(--primary);border-radius:2px;flex-shrink:0}',
      '.fsr-ord .sr-top-grid{gap:14px;margin-bottom:14px}',
      '.fsr-ord .sr-top-left{gap:14px}',
      '.fsr-ord > .search-card{margin-bottom:14px}',
      '.fsr-ord .icr-strip + .icr-strip{margin-top:11px}',
      '.fsr-ord .sr-net-l{white-space:nowrap}',
      '.fsr-ord .sw-foot td{background:transparent!important;border-top:1px solid var(--border, #f0f0f0)}',
      '.fsr-ord tr.dn-row-sel{background:transparent}',
      '.fsr-ord th.shd-grp-pay{background:#fafafa}',
      '.fsr-ord .fsr-lock-tbl tfoot td{background:transparent!important;border-top:1px solid var(--border, #f0f0f0);font-weight:600}',
    ].join('\n');
    document.head.appendChild(st);
  } catch (e) {}
})();

// ════════════════════════════════════════════════════════════════════
//  ค่าคงที่ที่ใช้ร่วม (คืนค่าหุ้น · ถอนหุ้นกึ่งหนึ่ง · ทำรายการหุ้นหนี้)
//   ประเภทเงิน   ← เงินฝาก › ค่าคงที่ › กำหนดประเภทเงินทำรายการ
//   ธนาคาร/สาขา ← การเงิน › ค่าคงที่ › ธนาคาร / สาขา ธนาคาร (สาขากรองตามธนาคาร)
//   คู่บัญชี / รหัสรายการอื่น ← บัญชี › ผังบัญชี (บัญชีย่อยที่ใช้งาน)
//  ข้อมูลเดิมที่บันทึกเป็นชื่อ/ค่าเก่า → แปลงเป็นรหัส ถ้าแปลงไม่ได้ยังแสดงค่าเดิม
// ════════════════════════════════════════════════════════════════════
const FSR_PAY_GROUPS = ['CSH', 'CHQ', 'TBK', 'TRN'];
const fsrGc = (key) => { try { return (typeof gcLoad === 'function' && typeof ttCat === 'function') ? (gcLoad(ttCat(key)) || []) : []; } catch (e) { return []; } };
const fsrConst = {
  payTypes() {
    const rows = fsrGc('moneytype').filter(r => r.enabled !== false && r.code && r.code !== 'ZZZ' && FSR_PAY_GROUPS.includes(r.group));
    if (!rows.length) return (window.SRF_PAY_TYPES || []).map(p => ({ v: p.v, l: p.l, needBank: p.needBank, group: p.v === 'cash' ? 'CSH' : '' }));
    return rows.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
      .map(r => ({ v: r.code, l: r.code + ' · ' + r.name, name: r.name, group: r.group, needBank: r.group === 'CHQ' || r.group === 'TBK', acctOut: r.acctOut, acctIn: r.acctIn }));
  },
  payType(v) {
    const list = fsrConst.payTypes();
    return list.find(p => p.v === v) || (v ? { v, l: v, needBank: false, group: '' } : (list[0] || { v: '', l: '—', needBank: false }));
  },
  isCash(v) { const p = fsrConst.payType(v); return p.group === 'CSH' && v !== 'MON' && v !== 'MOO' && v !== 'MOS'; },
  banks() {
    let rows = [];
    try { rows = (window.depBankLoad ? window.depBankLoad() : []).filter(b => b.enabled !== false); } catch (e) {}
    return rows.length ? rows.map(b => ({ code: String(b.code), name: b.name })) : (window.SRF_BANKS || []).map(n => ({ code: n, name: n }));
  },
  branches(bankCode) {
    const rows = fsrGc('branch').filter(b => b.enabled !== false);
    if (!rows.length) return (window.SRF_BRANCHES || []).map(n => ({ code: n, name: n }));
    return rows.filter(b => !bankCode || String(b.bankCode) === String(bankCode)).map(b => ({ code: String(b.code), name: b.name, bankCode: String(b.bankCode) }));
  },
  accounts() {
    let rows = [];
    try { rows = window.fbtPostingAccounts ? window.fbtPostingAccounts() : []; } catch (e) {}
    return rows.length ? rows : (window.SRF_COUNTER_ACCTS || []).map(n => ({ code: n, name: n }));
  },
  bankName(code) { const b = fsrConst.banks().find(x => x.code === String(code)); return b ? b.name : (code || ''); },
  branchName(bank, code) { const b = fsrConst.branches(bank).find(x => x.code === String(code)); return b ? b.name : (code || ''); },
  acctLabel(code) { const a = fsrConst.accounts().find(x => x.code === String(code)); return a ? a.code + ' · ' + a.name : (code || ''); },
  // แปลงค่าเก่า → รหัสตามค่าคงที่
  normPay(v) { const m = { transfer: 'CBT', cash: 'CSH', cheque: 'CHQ', PX: 'CSH', PT: 'CBT', PC: 'CHQ' }; const c = m[v] || v; return fsrConst.payTypes().some(p => p.v === c) ? c : ''; },
  // คู่บัญชีตั้งต้นตามประเภทเงิน (บัญชีรับในค่าคงที่ → ถ้าไม่ได้กำหนด ใช้เงินสด/บัญชีธนาคาร)
  acctFor(payCode) {
    const acc = fsrConst.accounts(); const p = fsrConst.payType(payCode);
    const pick = (re) => (acc.find(a => re.test(a.name)) || {}).code || '';
    if (p.acctIn && acc.some(a => a.code === String(p.acctIn))) return String(p.acctIn);
    if (p.group === 'CSH') return pick(/^เงินสด$/);
    if (p.group === 'CHQ') return pick(/กระแสรายวัน/) || pick(/ออมทรัพย์/);
    if (p.group === 'TBK') return pick(/^ธ\..*ออมทรัพย์/);
    if (p.group === 'TRN') return pick(/เงินรับฝากออมทรัพย์$/);
    return '';
  },
  normBank(v) {
    if (!v) return '';
    const list = fsrConst.banks();
    if (list.some(b => b.code === String(v))) return String(v);
    const key = String(v).replace(/ธนาคาร|จำกัด|\(มหาชน\)|\s/g, '');
    const hit = list.find(b => { const k = b.name.replace(/ธนาคาร|จำกัด|\(มหาชน\)|\s/g, ''); return k && (key.includes(k) || k.includes(key)); });
    return hit ? hit.code : '';
  },
  normBranch(bank, v) {
    if (!v || !bank) return '';
    const list = fsrConst.branches(bank);
    if (list.some(b => b.code === String(v))) return String(v);
    const key = String(v).replace(/สาขา|\s/g, '');
    const hit = list.find(b => { const k = b.name.replace(/สาขา|\s/g, ''); return k && (key.includes(k) || k.includes(key)); });
    return hit ? hit.code : '';
  },
  normAcct(v) {
    if (!v) return '';
    const list = fsrConst.accounts();
    if (list.some(a => a.code === String(v))) return String(v);
    const rules = [[/เงินสด/, /^เงินสด$/], [/ออมทรัพย์/, /เงินรับฝากออมทรัพย์$/], [/ประจำ/, /เงินรับฝากประจำ/], [/ค้างจ่าย/, /ค้างจ่าย/]];
    for (const [k, t] of rules) if (k.test(v)) { const a = list.find(x => t.test(x.name)); if (a) return a.code; }
    return '';
  },
  norm(o) {
    if (!o) return o;
    const pay = fsrConst.normPay(o.payType || o.txnCode);
    const bank = fsrConst.normBank(o.bank);
    return { ...o, ...(o.payType != null ? { payType: pay } : {}), ...(o.txnCode != null ? { txnCode: fsrConst.normPay(o.txnCode) } : {}),
      ...(o.bank != null ? { bank, branch: fsrConst.normBranch(bank, o.branch) } : {}), counterAcct: fsrConst.normAcct(o.counterAcct) };
  },
};
window.fsrConst = fsrConst;
// ตัวเลือกจากค่าคงที่ — ค่าเดิมที่ไม่มีในค่าคงที่จะว่างให้เลือกใหม่
function FsrOpts({ list, value, label, empty }) {
  return <>
    {(empty || (value && !list.some(x => x.code === String(value))) || !value) && <option value="">{empty || '— เลือก —'}</option>}
    {list.map(x => <option key={x.code} value={x.code}>{label ? label(x) : x.name}</option>)}
  </>;
}

const FSR_ST = {
  wait: { l: 'รอจ่ายเงิน', pill: 'warn' },
  paid: { l: 'จ่ายเงินแล้ว', pill: 'ok' },
  returned: { l: 'ตีกลับ', pill: 'bad' },
};
const FSR_RETURN_REASONS = ['ยอดถอนไม่ถูกต้อง', 'ยอดหักชำระหนี้ไม่ถูกต้อง', 'ข้อมูลบัญชีรับเงินไม่ถูกต้อง', 'ข้อมูลสมาชิกไม่ถูกต้อง', 'อื่น ๆ (ระบุเหตุผล)'];
function fsrSeedOrders() {
  const wd = fsrToday();
  const be = String(Number(wd.slice(0, 4)) + 543);
  const mk = (m, i, variant, over) => ({
    id: 'RS-' + be + '-' + String(215 + i).padStart(6, '0'),
    orderNo: (variant === 'refund' ? 'SRO-' : 'SHO-') + be + '-' + String(i + 1).padStart(4, '0'),
    variant, orderDate: wd, from: 'ทะเบียนและติดตามหนี้', orderBy: 'เจ้าหน้าที่ทะเบียน',
    memberCode: m.code, memberName: m.name, withdrawDate: wd,
    withdraw: m.withdrawable,
    debts: (m.debts || []).map(d => ({ ...d, selected: true })),
    deductions: (m.otherDeductions || []).map(d => ({ ...d, selected: d.selected !== false && (Number(d.amount) || 0) > 0 })),
    payType: m.accountNo ? 'transfer' : 'cash', bank: m.bank || '', branch: m.branch || '', accountNo: m.accountNo || '',
    counterAcct: m.counterAcct || '', issueReceipt: true, asPending: false,
    status: 'wait', ...(over || {}),
  });
  const ms = window.SRF_MEMBERS || [];
  const out = ms.map((m, i) => mk(m, i, 'refund'));
  const half = ms.filter(m => m.code === '018842' || m.code === '024519');
  half.forEach((m, i) => out.push(mk(m, 10 + i, 'halfwithdraw', { withdraw: Math.round(m.shareBalance / 2), debts: [], deductions: [] })));
  const r = out.find(o => o.variant === 'refund' && o.memberCode === '024519');
  if (r) Object.assign(r, { status: 'returned', returnInfo: { reason: 'ข้อมูลบัญชีรับเงินไม่ถูกต้อง', note: 'สมาชิกแจ้งเปลี่ยนเป็นรับโอนเข้าบัญชี — ขอให้แก้ใบสั่ง', by: 'เจ้าหน้าที่การเงิน', ts: wd + 'T10:20:00' } });
  return out;
}
function fsrOrdersLoad() {
  try {
    const raw = localStorage.getItem(FSR_STORE);
    if (raw) return JSON.parse(raw).map(fsrConst.norm);
  } catch (e) {}
  const seed = fsrSeedOrders().map(fsrConst.norm).map(o => {
    // ข้อมูลตัวอย่าง — ใช้ธนาคาร/สาขา/คู่บัญชีที่มีในค่าคงที่
    if (!o.payType) o = { ...o, payType: 'CSH' };
    if (fsrConst.payType(o.payType).needBank && !o.bank) { const b = fsrConst.banks().find(x => fsrConst.branches(x.code).length) || fsrConst.banks()[0]; o = { ...o, bank: b ? b.code : '' }; }
    if (o.bank && !o.branch) o = { ...o, branch: (fsrConst.branches(o.bank)[0] || {}).code || '' };
    if (!o.counterAcct) o = { ...o, counterAcct: fsrConst.acctFor(o.payType) };
    return o;
  });
  try { localStorage.setItem(FSR_STORE, JSON.stringify(seed)); } catch (e) {}
  return seed;
}
function fsrOrdersSave(list) { try { localStorage.setItem(FSR_STORE, JSON.stringify(list)); } catch (e) {} }
// ส่ง/ส่งใหม่จากฝั่งทะเบียน — ใบที่ถูกตีกลับกลับมาเป็นรอจ่าย
function fsrOrderSubmit(order) {
  const list = fsrOrdersLoad();
  const i = list.findIndex(o => o.orderNo === order.orderNo);
  const rec = { ...(i >= 0 ? list[i] : {}), ...order, status: 'wait', returnInfo: null };
  if (i >= 0) list[i] = rec; else list.unshift(rec);
  fsrOrdersSave(list);
  return rec;
}
const fsrNet = (o) => {
  const debt = (o.debts || []).filter(d => d.selected).reduce((s, d) => s + (Number(d.payPrincipal) || 0) + (Number(d.payInterest) || 0), 0);
  const ded = (o.deductions || []).filter(d => d.selected).reduce((s, d) => s + (Number(d.amount) || 0), 0);
  return { debt: debt + ded, net: (Number(o.withdraw) || 0) - debt - ded };
};
Object.assign(window, { fsrOrdersLoad, fsrOrdersSave, fsrOrderSubmit });

// ─── ฟิลด์ในแถบ (label เล็กด้านบน + control) ─────────────────────────
function FsrFld({ label, w, grow, required, children }) {
  const style = grow ? { flex: '1 1 0', minWidth: w || 120 } : { width: w || 150 };
  return (
    <div className="icr-fld" style={style}>
      <span className="icr-fld-l">{label}{required && <span className="cfg-required"> *</span>}</span>
      {children}
    </div>
  );
}

// ─── ค่าอ่านอย่างเดียว (กล่อง) ───────────────────────────────────────
function FsrRO({ value, mono, num, placeholder }) {
  const empty = value === undefined || value === null || value === '';
  return (
    <div className={'icr-ro' + (mono ? ' mono' : '') + (num ? ' num' : '') + (empty ? ' empty' : '')}>
      {empty ? (placeholder || '—') : value}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้าจอหลัก
// ════════════════════════════════════════════════════════════════════
const FSR_VARIANTS = {
  refund: {
    screenLabel: 'คืนค่าหุ้น', title: 'คืนค่าหุ้น', icon: 'shares',
    sub: 'ระบบการเงิน · เคาน์เตอร์รับ–จ่ายเงิน — จ่ายคืนค่าหุ้นให้สมาชิก หักโอนชำระหนี้ และออกใบเสร็จ',
    voucherLabel: 'ใบสำคัญจ่ายคืนค่าหุ้น', module: 'การเงิน — คืนค่าหุ้น', verb: 'คืนค่าหุ้น',
    withdrawLabel: 'ยอดถอน', netLabel: 'คงเหลือสุทธิ',
  },
  halfwithdraw: {
    screenLabel: 'ถอนหุ้นกึ่งหนึ่ง', title: 'ถอนหุ้นกึ่งหนึ่ง', icon: 'shares',
    sub: 'ระบบการเงิน · เคาน์เตอร์รับ–จ่ายเงิน — จ่ายถอนหุ้นกึ่งหนึ่งให้สมาชิก หักโอนชำระหนี้ และออกใบเสร็จ',
    voucherLabel: 'ใบสำคัญจ่ายถอนหุ้นกึ่งหนึ่ง', module: 'การเงิน — ถอนหุ้นกึ่งหนึ่ง', verb: 'ถอนหุ้นกึ่งหนึ่ง',
    withdrawLabel: 'ยอดถอน', netLabel: 'ยอดถอนคงเหลือ',
  },
};

function FsrFormScreen({ onToast, audit, variant = 'refund', order = null, apiRef = null, viewOnly = false }) {
  const V = FSR_VARIANTS[variant] || FSR_VARIANTS.refund;
  const today = fsrToday();
  const beYear = new Date(today).getFullYear() + 543;

  // เปิดจากใบสั่งของทะเบียนฯ — ยอดถอน/หักชำระล็อก แก้ได้เฉพาะส่วนการจ่ายเงิน
  const lockReg = !!order;
  const isHalf = variant === 'halfwithdraw';
  const ordMember = order ? { ...(window.srfMember(order.memberCode) || { code: order.memberCode, name: order.memberName, shareBalance: order.withdraw, shareStatus: 'ปกติ' }), withdrawable: Number(order.withdraw) || 0 } : null;
  const [member, setMember] = useState(ordMember);
  window.useEbHist && window.useEbHist({ doc: order ? order.id : '', label: order ? order.id + ' · ' + (order.memberName || '') : '', t: 'ประวัติรายการ' + V.verb, ds: [[3, '10:45', 'create', '@', 'รับใบสั่ง' + V.verb + 'จากทะเบียนสมาชิก']] });
  const [modal, setModal] = useState(false);

  const [issueReceipt, setIssueReceipt] = useState(order ? order.issueReceipt !== false : true);   // ออกใบเสร็จ
  const [asPending, setAsPending] = useState(order ? !!order.asPending : false);        // หุ้นคงเหลือตั้งเป็นหุ้นค้างจ่าย

  const [voucherDate, setVoucherDate] = useState(order ? (order.paidAt || today) : '');       // วันที่ใบสำคัญจ่าย (อ่านอย่างเดียว)
  const [withdrawDate, setWithdrawDate] = useState(order ? (order.withdrawDate || today) : today);  // วันที่ถอนหุ้น
  const [withdrawAmount, setWithdrawAmount] = useState(order ? String(order.withdraw) : '');

  // การจ่ายเงิน
  const [payType, setPayType] = useState(order ? fsrConst.normPay(order.payType) : 'CBT');
  const [bank, setBank] = useState(order ? order.bank || '' : '');
  const [branch, setBranch] = useState(order ? order.branch || '' : '');
  const [accountNo, setAccountNo] = useState(order ? order.accountNo || '' : '');
  const [counterAcct, setCounterAcct] = useState(() => fsrConst.normAcct(order ? order.counterAcct : '') || (fsrConst.accounts()[0] || {}).code || '');

  // ตาราง
  const [debts, setDebts] = useState(order ? (order.debts || []).map(d => ({ ...d })) : []);
  const [deductions, setDeductions] = useState(order ? (order.deductions || []).map(d => ({ ...d })) : []);

  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const loaded = !!member;
  const ss = member ? window.srfShareStatus(member.shareStatus) : null;
  const docNo = order ? order.id : window.srfNextDocNo(beYear);
  const payDef = fsrConst.payType(payType);

  const loadMember = (m) => {
    setMember(m);
    setVoucherDate(m.voucherDate || today);
    setWithdrawDate(m.withdrawDate || today);
    setWithdrawAmount(String(m.withdrawable));
    setPayType(m.accountNo ? 'CBT' : 'CSH');
    { const bk = fsrConst.normBank(m.bank); setBank(bk); setBranch(fsrConst.normBranch(bk, m.branch)); } setAccountNo(m.accountNo || '');
    setCounterAcct(fsrConst.normAcct(m.counterAcct) || (fsrConst.accounts()[0] || {}).code || '');
    setAsPending(false);
    setDebts((m.debts || []).map(d => ({ ...d, selected: true })));
    setDeductions((m.otherDeductions || []).map(d => ({ ...d, selected: d.selected !== false && (Number(d.amount) || 0) > 0 })));
    setError(''); setSaved(false);
  };
  const pickMember = (m) => { setModal(false); loadMember(m); };

  const clearScreen = () => {
    setMember(null); setVoucherDate(''); setWithdrawDate(today); setWithdrawAmount('');
    setPayType('transfer'); setBank(''); setBranch(''); setAccountNo('');
    setCounterAcct((fsrConst.accounts()[0] || {}).code || ''); setAsPending(false);
    setDebts([]); setDeductions([]);
    setError(''); setSaved(false);
  };

  // ── ตัวช่วยแก้ไขตารางหนี้ ──
  const toggleDebt = (no) => { setError(''); setDebts(ds => ds.map(d => d.contractNo === no ? { ...d, selected: !d.selected } : d)); };
  const setDebtField = (no, k, v) => {
    setError('');
    setDebts(ds => ds.map(d => d.contractNo === no ? { ...d, [k]: v === '' ? '' : Number(v) } : d));
  };
  const toggleDeduction = (i) => { setError(''); setDeductions(ds => ds.map((d, idx) => idx === i ? { ...d, selected: !d.selected } : d)); };
  const setDeductionField = (i, k, v) => {
    setError('');
    setDeductions(ds => ds.map((d, idx) => {
      if (idx !== i) return d;
      if (k === 'code') {
        const def = fsrConst.accounts().find(c => c.code === v);
        return { ...d, code: v, detail: def ? def.name : d.detail };
      }
      return { ...d, [k]: k === 'amount' ? (v === '' ? '' : Number(v)) : v };
    }));
  };
  const addDeductionRow = () => {
    const def = fsrConst.accounts()[0] || { code: '', name: '' };
    setDeductions(ds => [...ds, { code: def.code, detail: def.name, amount: '', selected: true }]);
  };
  const removeDeductionRow = (i) => setDeductions(ds => ds.filter((_, idx) => idx !== i));

  // ── การคำนวณ ──
  const debtRowTotal = (d) => (Number(d.payPrincipal) || 0) + (Number(d.payInterest) || 0);
  const debtRowRemain = (d) => (Number(d.principal) || 0) - (Number(d.payPrincipal) || 0);
  const selDeductions = deductions.filter(d => d.selected);

  const debtTotals = debts.reduce((a, d) => ({
    principal: a.principal + (Number(d.principal) || 0),
    interestArrears: a.interestArrears + (Number(d.interestArrears) || 0),
    interestNew: a.interestNew + (Number(d.interestNew) || 0),
    payPrincipal: a.payPrincipal + (d.selected ? (Number(d.payPrincipal) || 0) : 0),
    payInterest: a.payInterest + (d.selected ? (Number(d.payInterest) || 0) : 0),
    rowTotal: a.rowTotal + (d.selected ? debtRowTotal(d) : 0),
    remain: a.remain + debtRowRemain(d),
  }), { principal: 0, interestArrears: 0, interestNew: 0, payPrincipal: 0, payInterest: 0, rowTotal: 0, remain: 0 });

  const deductionTotal = selDeductions.reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const transferToDebt = debtTotals.rowTotal + deductionTotal;   // ยอดโอนชำระหนี้
  const withdraw = Number(withdrawAmount) || 0;                  // ยอดถอน
  const netRemain = withdraw - transferToDebt;                   // คงเหลือสุทธิ

  const validate = () => {
    if (!member) return 'กรุณาเลือกสมาชิก (เลขทะเบียน) ก่อนทำรายการ';
    if (!ss.allow) return `หุ้นของสมาชิกอยู่ในสถานะ “${member.shareStatus}” — ไม่สามารถคืนค่าหุ้นได้จนกว่าจะปลดเงื่อนไข`;
    if (!withdrawDate) return 'กรุณาระบุวันที่ถอนหุ้น';
    if (!payType) return 'กรุณาเลือกประเภทเงิน';
    if (!(withdraw > 0)) return 'กรุณาระบุยอดถอน (มากกว่า 0)';
    if (isHalf && withdraw > Math.floor((Number(member.shareBalance) || 0) / 2)) return 'ยอดถอนเกินกึ่งหนึ่งของหุ้น — ให้ตีกลับเพื่อแก้ใบสั่ง';
    if (withdraw > member.withdrawable) return `ยอดถอนต้องไม่เกินยอดถอนได้ ${fmt.money(member.withdrawable, 2)} บาท`;
    if (netRemain < 0) return 'ยอดหักชำระรวมเกินยอดถอน — ตรวจสอบรายการหักชำระหนี้และหักชำระอื่น';
    if (payDef.needBank && (!bank || !branch || !accountNo.trim()))
      return 'เลือกจ่ายแบบโอนบัญชี/เช็ค — กรุณาระบุธนาคาร สาขา และเลขที่บัญชีให้ครบถ้วน';
    return '';
  };

  // ให้หน้ารายการเรียกบันทึก/ตรวจข้อมูลจากแถบปุ่มด้านบน
  if (apiRef) apiRef.current = {
    check: () => { const err = validate(); setError(err); return !err; },
    collect: () => ({ ...order, payType, bank: payDef.needBank ? bank : '', branch: payDef.needBank ? branch : '', accountNo: payDef.needBank ? accountNo.trim() : '',
      counterAcct, issueReceipt, asPending, withdrawDate }),
  };

  const doCalc = () => {
    if (!member) { setError('กรุณาเลือกสมาชิกก่อนคำนวณ'); return; }
    setError('');
    onToast && onToast(`คำนวณแล้ว · ยอดโอนชำระหนี้ ${fmt.money(transferToDebt, 2)} บาท · คงเหลือสุทธิ ${fmt.money(netRemain, 2)} บาท`);
  };

  const doSave = () => {
    const err = validate();
    if (err) { setError(err); return; }
    setError(''); setSaved(true);
    audit && audit.log && audit.log({
      action: 'create', module: V.module,
      target: `${member.code} · ${member.name}`,
      summary: `จ่าย${V.verb} ${docNo} · ยอดถอน ${fmt.money(withdraw, 2)} · โอนชำระหนี้ ${fmt.money(transferToDebt, 2)} · จ่ายสุทธิ ${fmt.money(netRemain, 2)}${issueReceipt ? ' · ออกใบเสร็จ' : ''}`,
      changes: [
        { field: 'ยอดถอน', before: '—', after: fmt.money(withdraw, 2) },
        { field: 'ยอดโอนชำระหนี้', before: '—', after: fmt.money(transferToDebt, 2) },
        { field: 'คงเหลือสุทธิ (จ่ายจริง)', before: '—', after: fmt.money(netRemain, 2) },
        { field: 'ออกใบเสร็จ', before: '—', after: issueReceipt ? 'ใช่' : 'ไม่' },
      ],
    });
    onToast && onToast(`บันทึกการ${V.verb} ${docNo} · ${member.name} เรียบร้อยแล้ว`);
  };

  const doPrint = (label) => {
    if (!member) { setError('กรุณาเลือกสมาชิกก่อนพิมพ์'); return; }
    onToast && onToast(`กำลังเตรียมพิมพ์${label}…`);
    setTimeout(() => window.print(), 80);
  };

  // ตารางหักชำระ (เปิดจากใบสั่ง) — แสดงเฉพาะรายการที่หักจริง เป็นข้อความ · ยอดรวมนับแถวเดียวกันทุกคอลัมน์
  const lkDebts = debts.filter(d => d.selected);
  const lkDed = deductions.filter(d => d.selected && (Number(d.amount) || 0) > 0);
  const lkSum = (k) => lkDebts.reduce((a, d) => a + (Number(d[k]) || 0), 0);
  const lkRemain = (d) => (Number(d.principal) || 0) - (Number(d.payPrincipal) || 0);
  const MM = (n) => fmt.money(Number(n) || 0, 2);
  const lockTables = (<>
    <div className="search-card icr-sec">
      <div className="icr-sec-head">
        <span className="fsr-bar" />
        <h3>{isHalf ? 'รายการสัญญาที่ต้องการโอนชำระ' : 'หักชำระหนี้'}</h3>
        <div className="icr-sec-actions"><span className="muted" style={{ fontSize: 11.5 }}><Icon name="info" size={11} /> ยอดหักชำระตามใบสั่งของทะเบียนและติดตามหนี้ — ถ้าไม่ถูกต้องให้ตีกลับ</span></div>
      </div>
      {lkDebts.length === 0 ? (
        <div className="muted" style={{ fontSize: 12.5, padding: '2px 0 4px' }}><Icon name="info" size={12} /> ไม่มีสัญญาหนี้คงค้าง — จ่าย{V.verb}ได้เต็มจำนวน{lkDed.length === 0 ? (isHalf ? ' · ไม่มีรายการหักเพิ่มเติม' : ' · ไม่มีรายการหักชำระอื่น') : ''}</div>
      ) : <div className="table-wrap"><div className="table-scroll">
        <table className="tbl sw-debt-tbl fsr-lock-tbl">
          <thead>
            <tr>
              <th rowSpan="2">เลขสัญญา</th>
              <th rowSpan="2" className="num">ต้นเงิน</th>
              <th colSpan="3" className="center sw-grp">ดอกเบี้ย</th>
              <th colSpan="2" className="center sw-grp">การชำระ</th>
              <th rowSpan="2" className="num">รวมชำระ</th>
              <th rowSpan="2" className="num">ต้นเงินคงเหลือ</th>
            </tr>
            <tr>
              <th className="center sw-sub">ตั้งแต่</th>
              <th className="num sw-sub">ด/บ ค้าง</th>
              <th className="num sw-sub">ด/บ ใหม่</th>
              <th className="num sw-sub">ต้นเงิน</th>
              <th className="num sw-sub">ด/บ</th>
            </tr>
          </thead>
          <tbody>{lkDebts.map(d => (
            <tr key={d.contractNo}>
              <td className="mono">{d.contractNo}<div className="muted" style={{ fontSize: 10 }}>{d.loanType}</div></td>
              <td className="num mono">{MM(d.principal)}</td>
              <td className="center mono" style={{ fontSize: 11.5 }}>{fmt.date(d.interestFrom)}</td>
              <td className="num mono" style={{ color: d.interestArrears > 0 ? 'var(--danger)' : undefined }}>{MM(d.interestArrears)}</td>
              <td className="num mono">{MM(d.interestNew)}</td>
              <td className="num mono">{MM(d.payPrincipal)}</td>
              <td className="num mono">{MM(d.payInterest)}</td>
              <td className="num mono"><b>{MM(debtRowTotal(d))}</b></td>
              <td className="num mono">{MM(lkRemain(d))}</td>
            </tr>
          ))}</tbody>
          <tfoot><tr>
            <td className="center">รวมทั้งสิ้น</td>
            <td className="num mono">{MM(lkSum('principal'))}</td>
            <td />
            <td className="num mono">{MM(lkSum('interestArrears'))}</td>
            <td className="num mono">{MM(lkSum('interestNew'))}</td>
            <td className="num mono">{MM(lkSum('payPrincipal'))}</td>
            <td className="num mono">{MM(lkSum('payInterest'))}</td>
            <td className="num mono">{MM(lkDebts.reduce((a, d) => a + debtRowTotal(d), 0))}</td>
            <td className="num mono">{MM(lkDebts.reduce((a, d) => a + lkRemain(d), 0))}</td>
          </tr></tfoot>
        </table>
      </div></div>}
      {lkDebts.length > 0 && lkDed.length === 0 && (
        <div className="muted" style={{ fontSize: 12, marginTop: 8 }}><Icon name="info" size={11} /> {isHalf ? 'ไม่มีรายการหักเพิ่มเติม' : 'ไม่มีรายการหักชำระอื่น'}</div>
      )}
    </div>
    {lkDed.length > 0 && (
      <div className="search-card icr-sec">
        <div className="icr-sec-head">
          <span className="fsr-bar" />
          <h3>{isHalf ? 'รายการหักเพิ่มเติม' : 'หักชำระอื่น ๆ'}</h3>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl sw-debt-tbl fsr-lock-tbl">
            <thead><tr>
              <th style={{ width: 140 }}>รหัส</th>
              <th>รายละเอียด</th>
              <th className="num" style={{ width: 200 }}>ยอดเงินชำระ</th>
            </tr></thead>
            <tbody>{lkDed.map((d, i) => (
              <tr key={i}>
                <td className="mono">{d.code}</td>
                <td>{d.detail}</td>
                <td className="num mono">{MM(d.amount)}</td>
              </tr>
            ))}</tbody>
            <tfoot><tr>
              <td colSpan="2" className="center">รวมทั้งสิ้น</td>
              <td className="num mono">{MM(lkDed.reduce((a, d) => a + (Number(d.amount) || 0), 0))}</td>
            </tr></tfoot>
          </table>
        </div></div>
      </div>
    )}
  </>);

  // ถอนหุ้นกึ่งหนึ่ง — หุ้นคงเหลือหลังถอน + ตรวจยอดถอนไม่เกินครึ่งหนึ่งของหุ้น
  const halfMax = member ? Math.floor((Number(member.shareBalance) || 0) / 2) : 0;
  // งวดจ่ายเงิน — ตามใบสั่ง (ยังไม่มีในใบสั่งตัวอย่าง → ใช้เดือน/ปีของวันที่ใบสั่ง)
  const payPeriod = (order && order.payPeriod) || (() => {
    const d = String((order && order.orderDate) || today);
    const MO = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    return 'งวด ' + MO[(Number(d.slice(5, 7)) || 1) - 1] + ' ' + (Number(d.slice(0, 4)) + 543);
  })();
  const overHalf = isHalf && loaded && withdraw > halfMax;
  const shareStrip = (
            <div className="icr-strip">
              <FsrFld label={isHalf ? 'ทุนเรือนหุ้น' : 'หุ้นคงเหลือ'} grow w={lockReg ? (isHalf ? 150 : 150) : 200}>
                <div className="icr-suffix">
                  <div className="icr-ro num mono sr-locked" style={{ paddingRight: 46 }}>{loaded ? fmt.money(member.shareBalance, 2) : '—'}</div>
                  <span className="icr-suffix-u">บาท</span>
                </div>
              </FsrFld>
              <FsrFld label="สถานะหุ้น" grow w={lockReg ? (isHalf ? 110 : 100) : 150}>
                {loaded
                  ? <div className="icr-ro" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: `var(--${ss.pill === 'ok' ? 'success' : ss.pill === 'bad' ? 'danger' : ss.pill === 'info' ? 'info' : 'text-faint'}, #999)` }} />
                      <span style={ss.pill === 'bad' ? { color: 'var(--danger)', fontWeight: 600 } : undefined}>{member.shareStatus}</span>
                    </div>
                  : <FsrRO value="" placeholder="—" />}
              </FsrFld>
              {isHalf ? (
                <FsrFld label="ผู้ทำรายการ" grow w={200}>
                  <FsrRO value={order ? order.orderBy || '' : (window.LC_USER || '')} />
                </FsrFld>
              ) : <>
              <FsrFld label="วันที่ใบสำคัญจ่าย" grow w={lockReg ? 150 : 160}>
                <FsrRO value={loaded && voucherDate ? fmt.date(voucherDate) : ''} mono placeholder="/ /" />
              </FsrFld>
              </>}
            </div>
  );

  return (
    <div data-screen-label={V.screenLabel} className={lockReg ? 'fsr-ord' : undefined}>
      {/* ── หัวเรื่อง + ปุ่มคำสั่ง ── */}
      {!lockReg && <>
      <div className="icr-form-head">
        <div className="icr-form-title">
          <span className="icr-form-ico"><Icon name={V.icon} size={20} /></span>
          <div>
            <h1>{V.title}</h1>
            <div className="icr-form-sub">{V.sub}</div>
          </div>
        </div>
        <div className="icr-form-actions">
          <button className="btn primary sm" onClick={() => doPrint(V.voucherLabel)}><Icon name="print" size={13} /> พิมพ์ใบสำคัญจ่าย</button>
          <button className="btn sm" onClick={() => doPrint('ใบเสร็จรับเงิน')} disabled={!issueReceipt}><Icon name="receipt" size={13} /> พิมพ์ใบเสร็จ</button>
        </div>
      </div>

      <div className="sr-toolbar">
        <button className="btn sm" onClick={() => setModal(true)}><Icon name="search" size={13} /> ค้นหาสมาชิก</button>
        <button className="btn sm" onClick={doCalc}><Icon name="refresh" size={13} /> คำนวณยอด</button>
        <label className="fsr-check" style={{ marginLeft: 4 }}>
          <input type="checkbox" className="ch-box" checked={issueReceipt} onChange={(e) => setIssueReceipt(e.target.checked)} />
          <span>ออกใบเสร็จ</span>
        </label>
        <span style={{ flex: 1 }} />
        <button className="btn primary sm" onClick={doSave}><Icon name="check" size={13} /> บันทึกจ่ายเงิน</button>
        <button className="btn sm danger" onClick={clearScreen}><Icon name="close" size={13} /> ยกเลิก</button>
      </div>
      </>}

      {error && (<div className="sr-error" style={{ marginBottom: 12 }}><Icon name="info" size={14} /> {error}</div>)}
      {loaded && !error && ss.warn && (
        <div className="dn-status-alert bad" style={{ marginBottom: 12 }}>
          <Icon name="info" size={15} />
          <span>หุ้นอยู่ในสถานะ <b>“{member.shareStatus}”</b> — ตรวจสอบและปลดเงื่อนไขก่อนจ่ายคืนค่าหุ้น</span>
        </div>
      )}
      {overHalf && (
        <div style={{ marginBottom: 14, padding: '6px 12px', border: '1px solid #ffccc7', background: '#fff1f0', borderRadius: 6, fontSize: 12.5, color: '#a8071a', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="info" size={13} />
          <span>ยอดถอน <b>{fmt.money(withdraw, 2)}</b> บาท เกินกึ่งหนึ่งของหุ้น (ถอนได้ไม่เกิน <b>{fmt.money(halfMax, 2)}</b> บาท) — ให้ตีกลับเพื่อแก้ใบสั่ง</span>
        </div>
      )}
      {saved && !error && !lockReg && (
        <div className="dn-status-alert" style={{ marginBottom: 12, background: 'var(--success-50, #f6ffed)', borderColor: 'var(--success)' }}>
          <Icon name="check" size={15} />
          <span>บันทึกการจ่าย{V.verb}เลขที่ <b>{docNo}</b> เรียบร้อยแล้ว — จ่ายสุทธิ <b>{fmt.money(netRemain, 2)}</b> บาท{issueReceipt ? ' · ออกใบเสร็จให้สมาชิกแล้ว' : ''}</span>
        </div>
      )}

      {/* ── ส่วนบน: ซ้าย (ข้อมูล) + ขวา (ยอดสรุป) ── */}
      <div className="sr-top-grid">
        <div className="sr-top-left">
          {/* ① ข้อมูลสมาชิก (เปิดจากใบสั่ง: รวมรายละเอียดหุ้นไว้การ์ดเดียว) */}
          <div className="search-card icr-sec">
            <div className="icr-sec-head">
              <span className="fsr-bar" />
              <h3>{lockReg ? 'ข้อมูลสมาชิกและหุ้น' : 'ข้อมูลสมาชิก'}</h3>
              <div className="icr-sec-actions"><span className="muted" style={{ fontSize: 11.5 }}>เลขที่ใบสำคัญจ่าย · <b className="mono">{docNo}</b></span></div>
            </div>
            <div className="icr-strip">
              <FsrFld label="ทะเบียน" w={lockReg ? 130 : 180} required>
                {lockReg ? <FsrRO value={member ? member.code : ''} mono /> : (
                <div className="icr-search-box" onClick={() => setModal(true)}>
                  <input className="cfg-input mono sr-clickable" value={member ? member.code : ''} readOnly placeholder="ค้นหา…" />
                  <button className="icr-search-btn" type="button"><Icon name="search" size={14} /></button>
                </div>)}
              </FsrFld>
              <FsrFld label="ชื่อ-ชื่อสกุล" grow w={lockReg ? 170 : 240} required><FsrRO value={member ? member.name : ''} placeholder="(ดึงอัตโนมัติ)" /></FsrFld>
              <FsrFld label="สังกัด" grow w={lockReg ? 180 : 260}><FsrRO value={member ? window.affilMemberLabel(member) : ''} placeholder="(ดึงอัตโนมัติ)" /></FsrFld>
            </div>
            {lockReg && shareStrip}
          </div>

          {/* ② รายละเอียดหุ้น */}
          {!lockReg && <div className="search-card icr-sec">
            <div className="icr-sec-head">
              <span className="fsr-bar" />
              <h3>รายละเอียดหุ้น</h3>
              <div className="icr-sec-actions">
                {loaded && <span className="icr-statusbox"><span className="icr-dot" style={{ background: `var(--${ss.pill === 'ok' ? 'success' : ss.pill === 'bad' ? 'danger' : ss.pill === 'info' ? 'info' : 'text-faint'}, #999)` }} /><span>หุ้น{member.shareStatus}</span></span>}
              </div>
            </div>
            {shareStrip}
          </div>}

          {/* ③ รายละเอียดการจ่ายเงิน */}
          <div className="search-card icr-sec">
            <div className="icr-sec-head">
              <span className="fsr-bar" />
              <h3>รายละเอียดการจ่ายเงิน</h3>
              <div className="icr-sec-actions">
                {lockReg && (
                  <label className="fsr-check" style={{ marginRight: 12 }}>
                    <input type="checkbox" className="ch-box" checked={issueReceipt} onChange={(e) => setIssueReceipt(e.target.checked)} disabled={viewOnly} />
                    <span>ออกใบเสร็จ</span>
                  </label>
                )}
                {!isHalf && <label className="fsr-check">
                  <input type="checkbox" className="ch-box" checked={asPending} onChange={(e) => setAsPending(e.target.checked)} disabled={!loaded || viewOnly} />
                  <span>หุ้นคงเหลือตั้งเป็นหุ้นค้างจ่าย</span>
                </label>}
              </div>
            </div>
            <div className="icr-strip">
              <FsrFld label="ประเภทเงิน" grow w={190} required>
                <select className="cfg-input" value={payType} onChange={(e) => { setPayType(e.target.value); setError(''); }} disabled={!loaded || viewOnly}>
                  {!fsrConst.payTypes().some(p => p.v === payType) && <option value="">— เลือกประเภทเงิน —</option>}
                  {fsrConst.payTypes().map(p => <option key={p.v} value={p.v}>{p.l}</option>)}
                </select>
              </FsrFld>
              <FsrFld label="ธนาคาร" grow w={230} required={payDef.needBank}>
                <select className="cfg-input" value={bank} onChange={(e) => { setBank(e.target.value); setBranch(''); setError(''); }} disabled={!loaded || !payDef.needBank || viewOnly}>
                  <FsrOpts list={fsrConst.banks()} value={bank} empty="— เลือกธนาคาร —" />
                </select>
              </FsrFld>
              <FsrFld label="สาขา" grow w={180} required={payDef.needBank}>
                <select className="cfg-input" value={branch} onChange={(e) => { setBranch(e.target.value); setError(''); }} disabled={!loaded || !payDef.needBank || viewOnly}>
                  <FsrOpts list={bank ? fsrConst.branches(bank) : []} value={branch} empty={bank ? '— เลือกสาขา —' : '— เลือกธนาคารก่อน —'} />
                </select>
              </FsrFld>
            </div>
            <div className="icr-strip">
              <FsrFld label="เลขที่บัญชี" grow w={200} required={payDef.needBank}>
                <input className="cfg-input mono" value={accountNo} onChange={(e) => { setAccountNo(e.target.value); setError(''); }} disabled={!loaded || !payDef.needBank || viewOnly} placeholder="000-0-00000-0" />
              </FsrFld>
              <FsrFld label="คู่บัญชี" grow w={280}>
                <select className="cfg-input" value={counterAcct} onChange={(e) => setCounterAcct(e.target.value)} disabled={!loaded || viewOnly}>
                  <FsrOpts list={fsrConst.accounts()} value={counterAcct} label={(a) => a.code + ' · ' + a.name} />
                </select>
              </FsrFld>
            </div>
            {!isHalf && (
              <div className="icr-strip">
                <FsrFld label="วันที่ถอนหุ้น" grow w={200} required>
                  {viewOnly || !loaded ? <FsrRO value={withdrawDate ? fmt.date(withdrawDate) : ''} mono placeholder="/ /" />
                    : (window.ThaiDateField || window.RcvThaiDate)
                      ? React.createElement(window.ThaiDateField || window.RcvThaiDate, { value: withdrawDate, onChange: (v) => { setWithdrawDate(v); setError(''); } })
                      : <ErpDate value={withdrawDate} onChange={(v) => ((e) => { setWithdrawDate(e.target.value); setError(''); })({ target: { value: v } })} className="cfg-input" />}
                </FsrFld>
                <div style={{ flex: '1 1 0', minWidth: 280 }} />
              </div>
            )}
            {isHalf && (
              <div className="icr-strip">
                <FsrFld label="วันที่จ่ายเงิน" grow w={200}>
                  <FsrRO value={loaded && voucherDate ? fmt.date(voucherDate) : ''} mono placeholder="/ /" />
                </FsrFld>
                <FsrFld label="งวดจ่ายเงิน" grow w={280}>
                  <FsrRO value={loaded ? payPeriod : ''} />
                </FsrFld>
              </div>
            )}
          </div>
        </div>

        {/* ④ ยอดถอน / ยอดโอนชำระหนี้ / คงเหลือสุทธิ */}
        <div className="search-card icr-sec sr-paycard">
          <div className="icr-sec-head">
            <span className="fsr-bar" />
            <h3>สรุปการจ่ายเงิน</h3>
          </div>
          <div className="fsr-amt">
            <span className="fsr-amt-l">{V.withdrawLabel}</span>
            <span className="fsr-amt-v neg">{loaded ? fmt.money(withdraw, 2) : '0.00'}</span>
          </div>
          <div className="fsr-amt">
            <span className="fsr-amt-l">ยอดโอนชำระหนี้</span>
            <span className="fsr-amt-v warn">{loaded ? fmt.money(transferToDebt, 2) : '0.00'}</span>
          </div>
          {isHalf && (
            <div className="fsr-amt">
              <span className="fsr-amt-l">หุ้นคงเหลือสุทธิ</span>
              <span className="fsr-amt-v" style={{ color: overHalf ? 'var(--danger)' : 'var(--success)' }}>{loaded ? fmt.money((Number(member.shareBalance) || 0) - withdraw, 2) : '0.00'}</span>
            </div>
          )}
          <div className={'sr-net' + (netRemain < 0 ? ' neg' : '')}>
            <span className="sr-net-l">{V.netLabel}</span>
            <span className="sr-net-v">{loaded ? fmt.money(netRemain, 2) : '0.00'}<span className="sr-net-u">บาท</span></span>
          </div>
          <div className="sr-hint" style={{ marginTop: 10 }}><Icon name="info" size={12} /> {isHalf ? 'ยอดถอนคงเหลือ = ยอดถอน − ยอดโอนชำระหนี้ · หุ้นคงเหลือสุทธิ = ทุนเรือนหุ้น − ยอดถอน' : 'คงเหลือสุทธิ = ยอดถอน − ยอดโอนชำระหนี้ (หักชำระหนี้ + หักชำระอื่น)'}</div>
        </div>
      </div>

      {lockReg ? lockTables : <>
      {/* ── ⑤ หักชำระหนี้ ── */}
      <div className="search-card icr-sec">
        <div className="icr-sec-head">
          <span className="fsr-bar" />
          <h3>หักชำระหนี้</h3>
          <div className="icr-sec-actions"><span className="muted" style={{ fontSize: 11.5 }}><Icon name="info" size={11} /> {lockReg ? 'ยอดหักชำระตามใบสั่งของทะเบียนและติดตามหนี้ — ถ้าไม่ถูกต้องให้ตีกลับ' : 'เลือกสัญญาที่นำเงินค่าหุ้นไปหักชำระ'}</span></div>
        </div>
        {lockReg && debts.length === 0 ? (
          <div className="muted" style={{ fontSize: 12.5, padding: '2px 0 4px' }}><Icon name="info" size={12} /> ไม่มีสัญญาหนี้คงค้าง — จ่าย{V.verb}ได้เต็มจำนวน{deductions.length === 0 ? ' · ไม่มีรายการหักชำระอื่น' : ''}</div>
        ) : <div className="table-wrap"><div className="table-scroll">
          <table className="tbl sw-debt-tbl">
            <thead>
              <tr>
                <th rowSpan="2" style={{ width: 38 }} className="center">เลือก</th>
                <th rowSpan="2">เลขสัญญา</th>
                <th rowSpan="2" className="num">ต้นเงิน</th>
                <th colSpan="3" className="center sw-grp">ดอกเบี้ย</th>
                <th colSpan="2" className="center sw-grp">การชำระ</th>
                <th rowSpan="2" className="num">รวมชำระ</th>
                <th rowSpan="2" className="num">ต้นเงินคงเหลือ</th>
              </tr>
              <tr>
                <th className="center sw-sub">ตั้งแต่</th>
                <th className="num sw-sub">ด/บ ค้าง</th>
                <th className="num sw-sub">ด/บ ใหม่</th>
                <th className="num sw-sub">ต้นเงิน</th>
                <th className="num sw-sub">ด/บ</th>
              </tr>
            </thead>
            <tbody>
              {debts.length === 0 ? (
                <tr><td colSpan="10" className="empty-state">
                  <div style={{ marginBottom: 4 }}><Icon name="loans" size={22} /></div>
                  {loaded ? 'สมาชิกรายนี้ไม่มีสัญญาหนี้คงค้าง — จ่ายคืนค่าหุ้นได้เต็มจำนวน' : 'เลือกสมาชิกเพื่อแสดงรายการสัญญาหนี้'}
                </td></tr>
              ) : debts.map(d => (
                <tr key={d.contractNo} className={d.selected ? 'dn-row-sel' : ''}>
                  <td className="center"><input type="checkbox" className="ch-box" checked={d.selected} onChange={() => toggleDebt(d.contractNo)} disabled={lockReg} /></td>
                  <td className="mono">{d.contractNo}<div className="muted" style={{ fontSize: 10 }}>{d.loanType}</div></td>
                  <td className="num mono">{fmt.money(d.principal, 2)}</td>
                  <td className="center mono" style={{ fontSize: 11.5 }}>{fmt.date(d.interestFrom)}</td>
                  <td className="num mono" style={{ color: d.interestArrears > 0 ? 'var(--danger)' : undefined }}>{fmt.money(d.interestArrears, 2)}</td>
                  <td className="num mono">{fmt.money(d.interestNew, 2)}</td>
                  <td className="num">
                    <input className="cfg-input mono sm sw-cell-in" type="number" min="0" value={d.payPrincipal}
                           onChange={(e) => setDebtField(d.contractNo, 'payPrincipal', e.target.value)} disabled={!d.selected || lockReg} />
                  </td>
                  <td className="num">
                    <input className="cfg-input mono sm sw-cell-in" type="number" min="0" value={d.payInterest}
                           onChange={(e) => setDebtField(d.contractNo, 'payInterest', e.target.value)} disabled={!d.selected || lockReg} />
                  </td>
                  <td className="num mono"><b>{fmt.money(debtRowTotal(d), 2)}</b></td>
                  <td className="num mono">{fmt.money(debtRowRemain(d), 2)}</td>
                </tr>
              ))}
            </tbody>
            {debts.length > 0 && (
              <tfoot>
                <tr className="sw-foot">
                  <td colSpan="2" className="center"><b>รวมทั้งสิ้น</b></td>
                  <td className="num mono"><b>{fmt.money(debtTotals.principal, 2)}</b></td>
                  <td />
                  <td className="num mono" style={{ color: 'var(--danger)' }}><b>{fmt.money(debtTotals.interestArrears, 2)}</b></td>
                  <td className="num mono"><b>{fmt.money(debtTotals.interestNew, 2)}</b></td>
                  <td className="num mono"><b>{fmt.money(debtTotals.payPrincipal, 2)}</b></td>
                  <td className="num mono"><b>{fmt.money(debtTotals.payInterest, 2)}</b></td>
                  <td className="num mono"><b>{fmt.money(debtTotals.rowTotal, 2)}</b></td>
                  <td className="num mono"><b>{fmt.money(debtTotals.remain, 2)}</b></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div></div>}
        {lockReg && debts.length > 0 && deductions.length === 0 && (
          <div className="muted" style={{ fontSize: 12, marginTop: 8 }}><Icon name="info" size={11} /> ไม่มีรายการหักชำระอื่น</div>
        )}
      </div>

      {/* ── ⑥ หักชำระอื่น ๆ (เปิดจากใบสั่งและไม่มีรายการ → ไม่แสดงการ์ด) ── */}
      {!(lockReg && deductions.length === 0) && <div className="search-card icr-sec">
        <div className="icr-sec-head">
          <span className="fsr-bar" />
          <h3>หักชำระอื่น ๆ</h3>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl sw-debt-tbl">
            <thead>
              <tr>
                <th style={{ width: 38 }} className="center">เลือก</th>
                <th style={{ width: 140 }}>รหัส</th>
                <th>รายละเอียด</th>
                <th className="num" style={{ width: 200 }}>ยอดเงินชำระ</th>
                <th style={{ width: 44 }} />
              </tr>
            </thead>
            <tbody>
              {deductions.length === 0 ? (
                <tr><td colSpan="5" className="empty-state">{lockReg ? 'ไม่มีรายการหักชำระอื่น' : loaded ? 'ยังไม่มีรายการหักชำระอื่น — กด “เพิ่มแถว” เพื่อเพิ่มรายการ' : 'เลือกสมาชิกเพื่อแสดงรายการหัก'}</td></tr>
              ) : deductions.map((d, i) => (
                <tr key={i} className={d.selected ? 'dn-row-sel' : ''}>
                  <td className="center"><input type="checkbox" className="ch-box" checked={d.selected} onChange={() => toggleDeduction(i)} disabled={lockReg} /></td>
                  <td>
                    <select className="cfg-input sm mono" value={d.code} onChange={(e) => setDeductionField(i, 'code', e.target.value)} disabled={!loaded || lockReg}>
                      <FsrOpts list={fsrConst.accounts()} value={d.code} label={(a) => a.code} />
                    </select>
                  </td>
                  <td>
                    <input className="cfg-input sm" value={d.detail} onChange={(e) => setDeductionField(i, 'detail', e.target.value)} disabled={!loaded || lockReg} />
                  </td>
                  <td className="num">
                    <input className="cfg-input mono sm sw-cell-in" type="number" min="0" value={d.amount}
                           onChange={(e) => setDeductionField(i, 'amount', e.target.value)} disabled={!loaded || lockReg} placeholder="0.00" />
                  </td>
                  <td className="center">
                    {!lockReg && <button className="btn ghost sm danger" style={{ padding: '0 6px' }} onClick={() => removeDeductionRow(i)} title="ลบแถว"><Icon name="close" size={13} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
            {deductions.length > 0 && (
              <tfoot>
                <tr className="sw-foot">
                  <td colSpan="3" className="center"><b>รวมทั้งสิ้น</b></td>
                  <td className="num mono"><b>{fmt.money(deductionTotal, 2)}</b></td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div></div>
        {!lockReg && <button className="btn dashed block sm sr-addrow" onClick={addDeductionRow} disabled={!loaded}><Icon name="plus" size={13} /> เพิ่มแถว</button>}
      </div>}
      </>}

      {modal && <window.SrfMemberSearchModal onPick={pickMember} onClose={() => setModal(false)} />}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Page wrapper
// ════════════════════════════════════════════════════════════════════
// ─── ใบสำคัญจ่ายคืนค่าหุ้น — แบบฟอร์มพิมพ์ (portal แสดงเฉพาะตอนพิมพ์) ─────
function FsrPaySlip({ order, V }) {
  if (!order) return null;
  const M = (n) => fmt.money(Number(n) || 0, 2);
  const t = fsrNet(order);
  const items = [
    ...(order.debts || []).filter(d => d.selected && (Number(d.payPrincipal) || 0) + (Number(d.payInterest) || 0) > 0)
      .map(d => ({ desc: 'หักชำระหนี้ ' + d.contractNo + (d.loanType ? ' (' + d.loanType + ')' : ''), amount: (Number(d.payPrincipal) || 0) + (Number(d.payInterest) || 0) })),
    ...(order.deductions || []).filter(d => d.selected && Number(d.amount) > 0).map(d => ({ desc: d.code + ' ' + d.detail, amount: Number(d.amount) })),
  ];
  const by = window.LC_USER || 'เจ้าหน้าที่การเงิน';
  const pay = fsrConst.payType(order.payType);
  const sheet = (
    <div className="member-print-portal">
      <div className="mp-sheet">
        {window.CoopDocHead ? <window.CoopDocHead title={V.voucherLabel} meta={<>
          <span>เลขที่ {order.id}</span><span>วันที่จ่าย {fmt.date(order.paidAt || fsrToday())}</span><span>ใบสั่ง {order.orderNo}</span>
        </>} /> : <div className="mp-doc-head"><div className="mp-doc-title">{V.voucherLabel}</div></div>}
        <div className="mp-kv">
          <div className="mp-kv-item"><div className="mp-kv-k">ผู้รับเงิน</div><div className="mp-kv-v">{order.memberName}</div></div>
          <div className="mp-kv-item"><div className="mp-kv-k">ทะเบียน</div><div className="mp-kv-v">{order.memberCode}</div></div>
          <div className="mp-kv-item"><div className="mp-kv-k">วิธีจ่าย</div><div className="mp-kv-v">{pay.name || pay.l}{order.bank ? ' · ' + fsrConst.bankName(order.bank) : ''}{order.accountNo ? ' · ' + order.accountNo : ''}</div></div>
          <div className="mp-kv-item"><div className="mp-kv-k">ที่มา</div><div className="mp-kv-v">{order.from || 'ทะเบียนและติดตามหนี้'}</div></div>
        </div>
        <div className="mp-sec-title">รายละเอียดการจ่าย</div>
        <table className="mp-table">
          <thead><tr><th className="center" style={{ width: 34 }}>ลำดับ</th><th>รายการ</th><th className="right" style={{ width: 140 }}>จำนวนเงิน (บาท)</th></tr></thead>
          <tbody>
            <tr><td className="center">1</td><td>{V.withdrawLabel}</td><td className="right mono">{M(order.withdraw)}</td></tr>
            {items.map((l, i) => (<tr key={i}><td className="center">{i + 2}</td><td>หัก {l.desc}</td><td className="right mono">({M(l.amount)})</td></tr>))}
          </tbody>
          <tfoot><tr><td colSpan="2" className="right">จ่ายสุทธิ</td><td className="right mono">{M(t.net)}</td></tr></tfoot>
        </table>
        <div style={{ textAlign: 'center', fontSize: 11.5, margin: '4px 0 10px' }}>จำนวนเงิน (ตัวอักษร) &nbsp;<b>( {window.bahtText ? window.bahtText(t.net) : ''} )</b></div>
        <div className="mp-sign-row">
          <div className="mp-sign-box"><div className="mp-sign-line" /><div>( {by} )</div><div>ผู้จ่ายเงิน</div></div>
          <div className="mp-sign-box"><div className="mp-sign-line" /><div>( {order.memberName} )</div><div>ผู้รับเงิน</div></div>
          <div className="mp-sign-box"><div className="mp-sign-line" /><div>( หัวหน้าฝ่ายการเงิน )</div><div>ผู้ตรวจสอบ</div></div>
        </div>
      </div>
    </div>
  );
  return ReactDOM.createPortal(sheet, document.body);
}
const fsrPrintNow = (onToast) => {
  document.documentElement.classList.add('member-printing');
  const cleanup = () => { document.documentElement.classList.remove('member-printing'); window.removeEventListener('afterprint', cleanup); };
  window.addEventListener('afterprint', cleanup);
  window.print();
  onToast && onToast('กำลังเตรียมเอกสาร — เลือก “บันทึกเป็น PDF” หรือเครื่องพิมพ์ในกล่องพิมพ์');
};

// ─── popup ตีกลับให้ทะเบียนและติดตามหนี้ ─────────────────────────────
function FsrReturnModal({ order, onClose, onOk }) {
  const [reason, setReason] = useState(FSR_RETURN_REASONS[0]);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const isOther = reason === FSR_RETURN_REASONS[FSR_RETURN_REASONS.length - 1];
  const ok = () => {
    if (isOther && !note.trim()) { setErr('กรุณาระบุเหตุผล'); return; }
    onOk({ reason: isOther ? note.trim() : reason, note: isOther ? '' : note.trim() });
  };
  const RED = 'var(--danger, #cf1322)';
  return ReactDOM.createPortal(<>
    <div className="modal-backdrop" onClick={onClose} />
    <div className="dep-dlg danger" role="dialog" aria-modal="true">
      <button className="dep-dlg-x" onClick={onClose} aria-label="ปิด"><Icon name="close" size={16} /></button>
      <div className="dep-dlg-ico" style={{ background: '#fff1f0', color: RED }}><Icon name="info" size={30} /></div>
      <h2 className="dep-dlg-t">ตีกลับใบสั่ง</h2>
      <div className="dep-dlg-d">ส่งใบสั่ง {order.orderNo} · {order.memberName} กลับไปให้ทะเบียนและติดตามหนี้แก้ไขแล้วส่งใหม่</div>
      <div className="dep-dlg-body">
        <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="muted" style={{ fontSize: 12 }}>เหตุผลที่ตีกลับ <span className="cfg-required">*</span></span>
            <select className="cfg-input" value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }}>
              {FSR_RETURN_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="muted" style={{ fontSize: 12 }}>{isOther ? 'ระบุเหตุผล' : 'รายละเอียดเพิ่มเติม'}{isOther && <span className="cfg-required"> *</span>}</span>
            <textarea className="cfg-input" rows={2} value={note} onChange={(e) => { setNote(e.target.value); setErr(''); }}
                      placeholder="เช่น ยอดหักชำระสัญญา CL67000123 ไม่ตรงกับยอดคงเหลือ" style={{ height: 'auto', padding: '6px 10px' }} />
          </label>
          {err && <div className="sr-error"><Icon name="info" size={13} /> {err}</div>}
        </div>
      </div>
      <div className="dep-dlg-foot">
        <button className="btn" onClick={onClose}>ยกเลิก</button>
        <button className="btn primary" style={{ background: RED, borderColor: RED }} onClick={ok}>ยืนยันตีกลับ</button>
      </div>
    </div>
  </>, document.body);
}

// ─── หน้ารายการใบสั่ง (list) + เปิดดู/แก้ไข/จ่ายเงิน/ตีกลับ ────────────────
function FsrListScreen({ onToast, audit, variant }) {
  const V = FSR_VARIANTS[variant] || FSR_VARIANTS.refund;
  const [orders, setOrders] = useState(() => fsrOrdersLoad());
  const [view, setView] = useState({ kind: 'list' });
  const [qDraft, setQDraft] = useState(''); const [stDraft, setStDraft] = useState('all'); const [ptDraft, setPtDraft] = useState('all');
  const [q, setQ] = useState(''); const [stFilter, setStFilter] = useState('all'); const [ptFilter, setPtFilter] = useState('all');
  const [retFor, setRetFor] = useState(null);
  const [printOrder, setPrintOrder] = useState(null);
  const formApi = React.useRef({});
  const Sel = window.RcvSelect || 'select';
  const by = window.LC_USER || 'เจ้าหน้าที่การเงิน';

  const mine = orders.filter(o => o.variant === variant);
  const rows = mine
    .filter(o => stFilter === 'all' || o.status === stFilter)
    .filter(o => ptFilter === 'all' || o.payType === ptFilter)
    .filter(o => { const k = q.trim().toLowerCase(); return !k || [o.orderNo, o.id, o.memberCode, o.memberName].some(v => String(v || '').toLowerCase().includes(k)); });
  const total = rows.reduce((s, o) => s + fsrNet(o).net, 0);

  const commit = (next) => { fsrOrdersSave(next); setOrders(next); };
  const update = (id, patch) => { const next = fsrOrdersLoad().map(o => o.id === id ? { ...o, ...patch } : o); commit(next); return next.find(o => o.id === id); };
  const backToList = () => { setOrders(fsrOrdersLoad()); setView({ kind: 'list' }); };

  const printAfterPay = (o) => {
    if (ReactDOM.flushSync) ReactDOM.flushSync(() => setPrintOrder(o)); else setPrintOrder(o);
    fsrPrintNow(onToast);
  };
  const doPay = (o) => {
    const today = fsrToday();
    const paid = update(o.id, { status: 'paid', paidAt: today, paidBy: by });
    const t = fsrNet(paid);
    // จ่ายเป็นเงินสด → เข้าลิ้นชักเคาน์เตอร์การเงิน
    if (fsrConst.isCash(paid.payType)) {
      try {
        const log = JSON.parse(localStorage.getItem('fin_cash_ext_v1') || '[]');
        log.push({ id: paid.id, date: today, amount: t.net, label: 'จ่าย' + V.verb + ' ' + paid.id, by });
        localStorage.setItem('fin_cash_ext_v1', JSON.stringify(log));
      } catch (e) {}
    }
    audit && audit.log && audit.log({ action: 'update', module: V.module, target: paid.memberCode + ' · ' + paid.memberName,
      summary: 'จ่าย' + V.verb + ' ' + paid.id + ' (ใบสั่ง ' + paid.orderNo + ') · จ่ายสุทธิ ' + fmt.money(t.net, 2),
      changes: [{ field: 'สถานะ', before: 'รอจ่ายเงิน', after: 'จ่ายเงินแล้ว' }] });
    setView({ kind: 'list' });
    window.depSuccess ? window.depSuccess({ next: 'ต้องการพิมพ์ใบสำคัญจ่ายหรือไม่', printLabel: 'พิมพ์', closeLabel: 'ไม่พิมพ์', printPrimary: true,
        onPrint: () => printAfterPay(paid), title: 'จ่ายเงินเรียบร้อยแล้ว', desc: 'ใบสั่ง ' + paid.orderNo + ' เปลี่ยนสถานะเป็น “จ่ายเงินแล้ว”',
        lines: [['ผู้รับเงิน', paid.memberName], ['จ่ายสุทธิ', fmt.money(t.net, 2) + ' บาท']] })
      : (onToast && onToast('จ่าย' + V.verb + ' ' + paid.id + ' เรียบร้อย'));
  };
  const askPay = (o) => {
    const t = fsrNet(o);
    const m = window.srfMember(o.memberCode);
    if (m && !window.srfShareStatus(m.shareStatus).allow) {
      window.depAskConfirm({ title: 'จ่ายเงินไม่ได้', okLabel: 'ตกลง', lines: [['สมาชิก', o.memberName], ['เหตุผล', 'หุ้นอยู่ในสถานะ “' + m.shareStatus + '” — ให้ตีกลับหรือรอปลดเงื่อนไข']], onOk: () => {} });
      return;
    }
    if (variant === 'halfwithdraw' && m && Number(o.withdraw) > Math.floor((Number(m.shareBalance) || 0) / 2)) {
      window.depAskConfirm({ title: 'จ่ายเงินไม่ได้', okLabel: 'ตกลง', lines: [['สมาชิก', o.memberName], ['เหตุผล', 'ยอดถอนเกินกึ่งหนึ่งของหุ้น — ให้ตีกลับเพื่อแก้ใบสั่ง']], onOk: () => {} });
      return;
    }
    const pd = fsrConst.payType(o.payType);
    const miss = !o.payType || !fsrConst.payTypes().some(p => p.v === o.payType) ? 'ประเภทเงิน'
      : (pd.needBank && (!o.bank || !o.branch || !String(o.accountNo || '').trim())) ? 'ธนาคาร / สาขา / เลขที่บัญชี'
      : !o.counterAcct ? 'คู่บัญชี' : '';
    if (miss) {
      window.depAskConfirm({ title: 'ข้อมูลการจ่ายเงินไม่ครบ', okLabel: 'ตกลง', lines: [['ใบสั่ง', o.orderNo], ['ต้องระบุ', miss], ['วิธีแก้', 'เปิดรายการแล้วกด “แก้ไข” เพื่อเลือกจากค่าคงที่']], onOk: () => {} });
      return;
    }
    window.depAskConfirm({ title: 'ยืนยันจ่ายเงิน' + V.verb, okLabel: 'ยืนยันจ่ายเงิน',
      lines: [['เลขที่ใบสั่ง', o.orderNo], ['ผู้รับเงิน', o.memberName], ['ประเภทเงิน', fsrConst.payType(o.payType).l], [V.withdrawLabel, fmt.money(o.withdraw, 2) + ' บาท'], ['หักชำระ', fmt.money(t.debt, 2) + ' บาท'], ['จ่ายสุทธิ', fmt.money(t.net, 2) + ' บาท']],
      onOk: () => doPay(o) });
  };
  const saveEdit = (pay) => {
    const api = formApi.current;
    if (!api.check || !api.check()) return;
    const rec = api.collect();
    const saved = update(rec.id, rec);
    audit && audit.log && audit.log({ action: 'update', module: V.module, target: saved.memberCode + ' · ' + saved.memberName, summary: 'แก้ไขข้อมูลการจ่าย ' + saved.id });
    if (pay) { askPay(saved); return; }
    setView({ kind: 'list' });
    window.depSuccess && window.depSuccess({ title: 'บันทึกการแก้ไขเรียบร้อยแล้ว', desc: 'ใบสั่ง ' + saved.orderNo + ' · ' + saved.memberName, lines: [['จ่ายสุทธิ', fmt.money(fsrNet(saved).net, 2) + ' บาท']] });
  };
  const doReturn = (o, info) => {
    const r = update(o.id, { status: 'returned', returnInfo: { ...info, by, ts: new Date().toISOString().slice(0, 19) } });
    audit && audit.log && audit.log({ action: 'update', module: V.module, target: r.memberCode + ' · ' + r.memberName,
      summary: 'ตีกลับใบสั่ง ' + r.orderNo + ' ให้ทะเบียนและติดตามหนี้', changes: [{ field: 'สถานะ', before: 'รอจ่าย', after: 'ตีกลับ' }, { field: 'เหตุผล', before: '—', after: info.reason + (info.note ? ' · ' + info.note : '') }] });
    setRetFor(null); setView({ kind: 'list' });
    window.depSuccess && window.depSuccess({ title: 'ตีกลับรายการเรียบร้อยแล้ว', desc: 'ใบสั่ง ' + r.orderNo + ' ส่งกลับให้ทะเบียนและติดตามหนี้แก้ไขแล้ว', lines: [['เหตุผล', info.reason]] });
  };

  const stickyRef = (el) => {
    if (!el || el.__stk) return; el.__stk = true;
    const sc = el.closest('.main') || window;
    const bc = sc.querySelector ? sc.querySelector('.breadcrumb-bar') : null;
    const topPx = (bc ? bc.offsetHeight : 0) - 16;
    el.style.top = topPx + 'px';
    const on = () => {
      const r = el.getBoundingClientRect(), s2 = sc.getBoundingClientRect ? sc.getBoundingClientRect() : { top: 0 };
      el.classList.toggle('stuck', (sc.scrollTop || 0) > 4 && Math.abs(r.top - (s2.top + topPx + 16)) < 2);
    };
    sc.addEventListener('scroll', on, { passive: true }); on();
  };
  const printEl = printOrder && <FsrPaySlip order={printOrder} V={V} />;
  const retEl = retFor && <FsrReturnModal order={retFor} onClose={() => setRetFor(null)} onOk={(info) => doReturn(retFor, info)} />;

  if (view.kind === 'detail') {
    const o = orders.find(x => x.id === view.id);
    if (!o) { setView({ kind: 'list' }); return null; }
    const ro = o.status !== 'wait' || view.ro;
    return (
      <div data-screen-label={'หน้า' + V.title + ' — รายละเอียด'}>
        {printEl}{retEl}
        <div className="page-actions dep-open-sticky" ref={stickyRef}>
          <button className="btn sm lrq-back" data-keep-top="" style={{ marginTop: 0 }} title="กลับสู่รายการ" aria-label="กลับสู่รายการ" onClick={backToList}><Icon name="chevLeft" /></button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ใบสั่ง{V.verb} <span className="mono">{o.orderNo}</span></h1>
            <span className={'pill ' + FSR_ST[o.status].pill}>{FSR_ST[o.status].l}</span>
          </div>
          <span className="spacer" style={{ flex: 1 }} />
          {o.status === 'paid' && <>
            <span className="fb-ro-note"><Icon name="lock" size={12} /> จ่ายเงินแล้ว{o.paidAt ? ' ' + fmt.date(o.paidAt) : ''} — ดูข้อมูลได้อย่างเดียว</span>
            <button className="btn sm" data-keep-top="" onClick={() => printAfterPay(o)}><Icon name="print" size={13} /> พิมพ์ใบสำคัญจ่าย</button>
          </>}
          {o.status === 'returned' && <span className="fb-ro-note"><Icon name="lock" size={12} /> ตีกลับแล้ว — รอทะเบียนและติดตามหนี้แก้ไขและส่งใหม่</span>}
          {o.status === 'wait' && ro && <>
            <span className="fb-ro-note"><Icon name="eye" size={12} /> โหมดดูข้อมูล — กด “แก้ไข” เพื่อแก้ไข</span>
            <button className="btn primary danger sm" data-keep-top="" onClick={() => setRetFor(o)}>ตีกลับ</button>
            <button className="btn sm" data-keep-top="" onClick={() => setView(v => ({ ...v, ro: false }))}>แก้ไข</button>
            <button className="btn primary sm" data-keep-top="" onClick={() => askPay(o)}>จ่ายเงิน</button>
          </>}
          {o.status === 'wait' && !ro && <>
            <button className="btn sm" data-keep-top="" onClick={() => setView(v => ({ ...v, ro: true, nonce: (v.nonce || 0) + 1 }))}>ยกเลิก</button>
            <button className="btn sm" data-keep-top="" onClick={() => saveEdit(false)}>บันทึก</button>
            <button className="btn primary sm" data-keep-top="" onClick={() => saveEdit(true)}><Icon name="check" /> บันทึกและจ่ายเงิน</button>
          </>}
        </div>
        {o.status === 'returned' && o.returnInfo && (
          <div style={{ marginBottom: 14, padding: '6px 12px', border: '1px solid #ffccc7', background: '#fff1f0', borderRadius: 6, fontSize: 12.5, color: '#a8071a', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="info" size={13} />
            <span>ตีกลับ {fmt.date(String(o.returnInfo.ts).slice(0, 10))} โดย {o.returnInfo.by} — <b>{o.returnInfo.reason}</b>{o.returnInfo.note ? ' · ' + o.returnInfo.note : ''}</span>
          </div>
        )}
        <div className={'fb-embed' + (ro ? ' fb-readonly' : '')}>
          <FsrFormScreen key={o.id + ':' + (view.nonce || 0)} onToast={onToast} audit={audit} variant={variant} order={o} apiRef={formApi} viewOnly={ro} />
        </div>
      </div>
    );
  }

  const applyFilters = () => { setQ(qDraft); setStFilter(stDraft); setPtFilter(ptDraft); };
  const resetFilters = () => { setQDraft(''); setStDraft('all'); setPtDraft('all'); setQ(''); setStFilter('all'); setPtFilter('all'); };
  const openRow = (o) => setView({ kind: 'detail', id: o.id, ro: true });
  return (
    <div data-screen-label={'หน้า' + V.title}>
      {printEl}{retEl}
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{V.title}</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, maxWidth: 760 }}>
            ใบสั่ง{V.verb}ที่ส่งมาจากทะเบียนและติดตามหนี้ — คลิกรายการเพื่อตรวจสอบ แก้ไขข้อมูลการจ่าย จ่ายเงิน หรือตีกลับเมื่อข้อมูลไม่ถูกต้อง
          </div>
        </div>
      </div>

      <div className="search-card fbt-card">
        <div className="rcv-list-toolbar">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <div className="dep-input" style={{ width: '100%', minWidth: 0, height: 32, boxSizing: 'border-box', background: '#fff' }}>
              <Icon name="search" size={14} />
              <input value={qDraft} onChange={(e) => setQDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') applyFilters(); }}
                     placeholder="เลขที่ใบสั่ง / ทะเบียน / ชื่อสมาชิก" />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <Sel className="filter-select" style={{ width: '100%' }} value={ptDraft} onChange={(e) => setPtDraft(e.target.value)}>
              <option value="all">ทุกประเภทเงิน</option>
              {fsrConst.payTypes().map(p => <option key={p.v} value={p.v}>{p.l}</option>)}
            </Sel>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <Sel className="filter-select" style={{ width: '100%' }} value={stDraft} onChange={(e) => setStDraft(e.target.value)}>
              <option value="all">ทุกสถานะ</option>
              <option value="wait">รอจ่ายเงิน</option>
              <option value="paid">จ่ายเงินแล้ว</option>
              <option value="returned">ตีกลับ</option>
            </Sel>
          </div>
          <button className="btn primary rcv-tb-btn" onClick={applyFilters}>ค้นหา</button>
          <button className="btn rcv-tb-btn" onClick={resetFilters}>รีเซ็ต</button>
        </div>

        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 980 }}>
            <thead>
              <tr>
                <th style={{ width: 140 }}>เลขที่ใบสั่ง</th>
                <th style={{ width: 105 }}>วันที่</th>
                <th style={{ minWidth: 200 }}>สมาชิก</th>
                <th className="center" style={{ width: 120 }}>สถานะ</th>
                <th className="num" style={{ width: 130 }}>{V.withdrawLabel} (บาท)</th>
                <th className="num" style={{ width: 130 }}>หักชำระ (บาท)</th>
                <th className="num" style={{ width: 140 }}>จ่ายสุทธิ (บาท)</th>
                <th className="center" style={{ width: 170 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan="8" className="empty-state">ยังไม่มีใบสั่ง{V.verb}</td></tr>
              ) : rows.map(o => { const t = fsrNet(o); return (
                <tr key={o.id} className="clickable" onClick={() => openRow(o)}>
                  <td className="mono" style={{ fontSize: 12 }}>{o.orderNo}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{fmt.date(o.orderDate)}</td>
                  <td>
                    <div className="lt-row-name">{o.memberName}</div>
                    <div className="lt-row-note muted">{o.memberCode} · {fsrConst.payType(o.payType).name || fsrConst.payType(o.payType).l}{o.status === 'returned' && o.returnInfo ? ' · ตีกลับ: ' + o.returnInfo.reason : ''}</div>
                  </td>
                  <td className="center"><span className={'pill ' + FSR_ST[o.status].pill}>{FSR_ST[o.status].l}</span></td>
                  <td className="num mono">{fmt.money(o.withdraw, 2)}</td>
                  <td className="num mono">{fmt.money(t.debt, 2)}</td>
                  <td className="num mono" style={{ fontWeight: 600 }}>{fmt.money(t.net, 2)}</td>
                  <td className="center" onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button className="btn sm ex-row-btn fb-act-btn" onClick={() => openRow(o)}><Icon name="eye" size={13} /> ดู</button>
                      {o.status === 'wait' && <button className="btn primary sm" onClick={() => askPay(o)}>จ่ายเงิน</button>}
                    </div>
                  </td>
                </tr>
              ); })}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="fb-total-row">
                  <td colSpan="6" className="right" style={{ fontWeight: 600 }}>รวมจ่ายสุทธิ</td>
                  <td className="num mono" style={{ fontWeight: 700 }}>{fmt.money(total, 2)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div></div>
        <p className="muted" style={{ fontSize: 11, marginTop: 6 }}>
          <Icon name="info" size={11} /> ยอดถอนและยอดหักชำระมาจากใบสั่งของทะเบียนและติดตามหนี้ — การเงินแก้ได้เฉพาะข้อมูลการจ่าย ถ้ายอดไม่ถูกต้องให้เปิดรายการแล้วกด “ตีกลับ”
        </p>
      </div>
    </div>
  );
}

function FinanceShareRefundPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  return <FsrListScreen onToast={onToast} audit={audit} variant="refund" />;
}

function FinanceShareHalfWithdrawPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  return <FsrListScreen onToast={onToast} audit={audit} variant="halfwithdraw" />;
}

Object.assign(window, { FinanceShareRefundPage, FinanceShareHalfWithdrawPage, FsrFormScreen, FsrListScreen });
