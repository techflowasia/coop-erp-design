// ════════════════════════════════════════════════════════════════════
//  ทำรายการหุ้นหนี้ (2021) — ระบบการเงิน (เคาน์เตอร์รับ–จ่ายเงิน)
//  รับชำระจากสมาชิก: ชำระหนี้ + ซื้อหุ้นเพิ่ม + รายการอื่น ๆ · ออกใบเสร็จ
//  โครงสร้างตามแบบฟอร์มเดิม:
//    หัวเรื่อง + ออกใบเสร็จ
//    ① การรับชำระจากสมาชิก (เลขที่ใบเสร็จ/วันที่/รหัสรายการ/สมาชิก/สังกัด
//       /ทำรายการโดย/คู่บัญชี/รวม/ออกใบเสร็จชื่อ)
//    ② รายการหนี้  ③ รายการหุ้น  ④ รายการอื่น ๆ
//  ใช้ข้อมูลสาธิตร่วมกับ data-share-refund.js (SRF_*) + SrfMemberSearchModal
//  ใช้ icr-* / sr-* / sw-* / fsr-* จาก styles.css · fmt จาก data.js
// ════════════════════════════════════════════════════════════════════

const shdToday = () => (window.finToday ? window.finToday() : new Date().toISOString().slice(0, 10));

// รหัสรายการ (ธุรกรรมเคาน์เตอร์)
window.SHD_TXN_CODES = window.SHD_TXN_CODES || [
  { v: 'PX', l: 'PX — รับชำระหุ้น–หนี้ (เงินสด)' },
  { v: 'PT', l: 'PT — รับชำระโดยเงินโอน' },
  { v: 'PC', l: 'PC — รับชำระโดยเช็ค' },
  { v: 'PJ', l: 'PJ — ปรับปรุงรายการ' },
];
// ทำรายการโดย (พนักงานเคาน์เตอร์)
window.SHD_MAKERS = window.SHD_MAKERS || [
  'นางสาวพรทิพย์ เกษมสุข · เคาน์เตอร์ 1',
  'นายวีระ ตั้งมั่น · เคาน์เตอร์ 2',
  'นางสุดารัตน์ พงษ์ไพบูลย์ · เคาน์เตอร์ 3',
];
// สร้างแถวหุ้นเริ่มต้นจากข้อมูลสมาชิก
window.shdShareRows = (m) => {
  if (!m) return [];
  const perMonth = m.sharePerMonth || 1000;
  const periods = m.sharePeriods || Math.max(1, Math.round((m.shareBalance || 0) / perMonth));
  return [{
    detail: '01 - ทุนเรือนหุ้น', period: periods,
    perMonth, buyMore: perMonth, accumulated: m.shareBalance || 0,
  }];
};

// รหัสรายการอื่น ๆ (รับชำระ)
window.SHD_OTHER_CODES = window.SHD_OTHER_CODES || [
  { code: 'IN001', detail: 'ดอกเบี้ยรับจากเงินให้กู้' },
  { code: 'IN002', detail: 'ค่าธรรมเนียมแรกเข้า' },
  { code: 'IN003', detail: 'ค่าปรับชำระล่าช้า' },
  { code: 'IN004', detail: 'เงินรับฝากออมทรัพย์' },
];

// ─── ฟิลด์ (label เล็ก + control) ────────────────────────────────────
function ShdFld({ label, w, grow, required, children }) {
  const style = grow ? { flex: '1 1 0', minWidth: w || 120 } : { width: w || 150 };
  return (
    <div className="icr-fld" style={style}>
      <span className="icr-fld-l">{label}{required && <span className="cfg-required"> *</span>}</span>
      {children}
    </div>
  );
}
function ShdRO({ value, mono, placeholder }) {
  const empty = value === undefined || value === null || value === '';
  return <div className={'icr-ro' + (mono ? ' mono' : '') + (empty ? ' empty' : '')}>{empty ? (placeholder || '—') : value}</div>;
}

// ════════════════════════════════════════════════════════════════════
//  รายการรับชำระหุ้น–หนี้ — เก็บที่ fin_share_debt_v1
//  ที่มา: order = ใบสั่งชำระเงินจากทะเบียนและติดตามหนี้ (ยังเป็นตัวอย่าง) · counter = การเงินบันทึกเอง (สมาชิกมาชำระเอง)
//  สถานะ: wait (รอรับเงิน) / received (รับเงินแล้ว) / returned (ตีกลับ — เฉพาะที่มาจากใบสั่ง)
// ════════════════════════════════════════════════════════════════════
const SHD_STORE = 'fin_share_debt_v1';
const SHD_ST = {
  wait: { l: 'รอรับเงิน', pill: 'warn' },
  received: { l: 'รับเงินแล้ว', pill: 'ok' },
  returned: { l: 'ตีกลับ', pill: 'bad' },
};
const SHD_RETURN_REASONS = ['ยอดชำระหนี้ไม่ถูกต้อง', 'ยอดค่าหุ้นไม่ถูกต้อง', 'ข้อมูลสมาชิกไม่ถูกต้อง', 'สมาชิกชำระแล้ว / รายการซ้ำ', 'อื่น ๆ (ระบุเหตุผล)'];
const shdBE = (iso) => String(Number(String(iso).slice(0, 4)) + 543);
function shdNextId(list, iso) {
  const n = (list || []).reduce((mx, r) => Math.max(mx, Number(String(r.id).split('-').pop()) || 0), 300) + 1;
  return 'RC-' + shdBE(iso) + '-' + String(n).padStart(6, '0');
}
const shdTotals = (r) => {
  const debt = (r.debts || []).filter(d => d.selected).reduce((s, d) => s + (Number(d.payPrincipal) || 0) + (Number(d.payInterest) || 0), 0);
  const share = (r.shares || []).filter(x => x.selected).reduce((s, x) => s + (Number(x.buyMore) || 0), 0);
  const other = (r.others || []).filter(o => o.selected).reduce((s, o) => s + (Number(o.amount) || 0), 0);
  return { debt, share, other, total: debt + share + other };
};
function shdSeed() {
  const wd = shdToday();
  const ms = window.SRF_MEMBERS || [];
  const m = (code) => ms.find(x => x.code === code);
  const base = (mm, over) => ({
    memberCode: mm.code, memberName: mm.name, receiptName: mm.name, orderDate: wd, receiptDate: wd, txnDate: wd,
    txnCode: 'CSH', maker: window.SHD_MAKERS[0], useCounter: true, counterAcct: window.fsrConst ? window.fsrConst.normAcct('เงินสดในมือ') : '',
    issueReceipt: true, debts: [], shares: window.shdShareRows(mm).map(s => ({ ...s, selected: true })), others: [], status: 'wait', ...over,
  });
  const out = [];
  const a = m('012345'), b = m('018842'), c = m('024519');
  if (a) out.push(base(a, { id: 'RC-' + shdBE(wd) + '-000301', source: 'order', orderNo: 'PO-' + shdBE(wd) + '-0101', from: 'ทะเบียนและติดตามหนี้',
    debts: (a.debts || []).map(d => ({ ...d, payPrincipal: 5000, payInterest: d.interestArrears, selected: true })) }));
  if (b) out.push(base(b, { id: 'RC-' + shdBE(wd) + '-000302', source: 'order', orderNo: 'PO-' + shdBE(wd) + '-0102', from: 'ทะเบียนและติดตามหนี้', txnCode: 'CBT',
    debts: (b.debts || []).map((d, i) => ({ ...d, payPrincipal: i ? 3500 : 8000, payInterest: i ? d.interestArrears + d.interestNew : d.interestNew, selected: true })) }));
  if (c) out.push(base(c, { id: 'RC-' + shdBE(wd) + '-000303', source: 'order', orderNo: 'PO-' + shdBE(wd) + '-0103', from: 'ทะเบียนและติดตามหนี้',
    others: [{ code: 'IN003', detail: 'ค่าปรับชำระล่าช้า', amount: 50, selected: true }] }));
  if (b) out.push(base(b, { id: 'RC-' + shdBE(wd) + '-000304', source: 'counter', from: 'การเงินบันทึกเอง', status: 'received', receivedAt: wd, receivedBy: 'เจ้าหน้าที่การเงิน',
    shares: window.shdShareRows(b).map(s => ({ ...s, buyMore: 2000, selected: true })) }));
  return out;
}
function shdLoad() {
  const nm = (r) => window.fsrConst ? window.fsrConst.norm(r) : r;
  try { const raw = localStorage.getItem(SHD_STORE); if (raw) return JSON.parse(raw).map(nm); } catch (e) {}
  const seed = shdSeed().map(nm);
  try { localStorage.setItem(SHD_STORE, JSON.stringify(seed)); } catch (e) {}
  return seed;
}
function shdSave(list) { try { localStorage.setItem(SHD_STORE, JSON.stringify(list)); } catch (e) {} }
// ส่ง/ส่งใหม่จากฝั่งทะเบียน (ใบสั่งชำระเงิน) — ใบที่ถูกตีกลับกลับมาเป็นรอรับเงิน
function shdOrderSubmit(order) {
  const list = shdLoad();
  const i = list.findIndex(o => o.orderNo && o.orderNo === order.orderNo);
  const rec = { ...(i >= 0 ? list[i] : { id: shdNextId(list, shdToday()), source: 'order', from: 'ทะเบียนและติดตามหนี้' }), ...order, status: 'wait', returnInfo: null };
  if (i >= 0) list[i] = rec; else list.unshift(rec);
  shdSave(list);
  return rec;
}
Object.assign(window, { shdLoad, shdSave, shdOrderSubmit });

// ════════════════════════════════════════════════════════════════════
//  ฟอร์ม (ดีไซน์เดิม) — record: รายการที่เปิดดู/แก้ไข · null = สร้างใหม่
//  ที่มาจากใบสั่ง → ยอดหนี้/หุ้น/อื่น ๆ ล็อก แก้ได้เฉพาะส่วนรับเงิน
// ════════════════════════════════════════════════════════════════════
function ShdFormScreen({ onToast, audit, record = null, viewOnly = false, apiRef = null }) {
  const today = shdToday();
  const R = record || {};
  const fromOrder = R.source === 'order';
  const lockAmt = viewOnly || fromOrder;          // ตารางยอดเงินแสดงเป็นข้อความ
  const lockMember = !!record;

  const [member, setMember] = useState(() => record ? (window.srfMember(R.memberCode) || { code: R.memberCode, name: R.memberName }) : null);
  window.useEbHist && window.useEbHist({ doc: record ? R.id : '', label: record ? R.id + ' · ' + (R.memberName || '') : '', t: 'ประวัติรายการหุ้นหนี้', ds: [[1, '13:15', 'create', '@', 'บันทึกรายการรับชำระ']] });
  const [modal, setModal] = useState(false);

  const [issueReceipt, setIssueReceipt] = useState(record ? R.issueReceipt !== false : true);
  const [receiptDate, setReceiptDate] = useState(R.receiptDate || today);
  const [txnDate, setTxnDate] = useState(R.txnDate || today);
  const FC = window.fsrConst;
  const [txnCode, setTxnCode] = useState(R.txnCode || 'CSH');
  const [maker, setMaker] = useState(R.maker || window.SHD_MAKERS[0]);
  const [useCounter, setUseCounter] = useState(record ? R.useCounter !== false : true);
  const [counterAcct, setCounterAcct] = useState(() => record ? (R.counterAcct || '') : (FC.acctFor(R.txnCode || 'CSH') || ''));
  const [receiptName, setReceiptName] = useState(R.receiptName || '');

  const [debts, setDebts] = useState(() => (R.debts || []).map(d => ({ ...d })));
  const [shares, setShares] = useState(() => (R.shares || []).map(s => ({ ...s })));
  const [others, setOthers] = useState(() => (R.others || []).map(o => ({ ...o })));

  const [error, setError] = useState('');

  const loaded = !!member;
  // ทำรายการโดย = ผู้ใช้ที่เข้าสู่ระบบ (รายการที่รับเงินแล้วแสดงผู้รับเงินจริง)
  const curUser = window.LC_USER || 'เจ้าหน้าที่การเงิน';
  const makerShown = R.status === 'received' ? (R.receivedBy || R.maker || curUser) : curUser + ' · เคาน์เตอร์การเงิน';
  const receiptNo = record ? R.id : (loaded ? 'ออกเลขเมื่อบันทึก' : 'Auto');
  const TD = window.ThaiDateField || window.RcvThaiDate;

  const loadMember = (m) => {
    setMember(m);
    setReceiptName(m.name);
    setDebts((m.debts || []).map(d => ({ ...d, selected: true })));
    setShares(window.shdShareRows(m).map(s => ({ ...s, selected: true })));
    setOthers([]);
    setError('');
  };
  const pickMember = (m) => { setModal(false); loadMember(m); };

  // ── หนี้ ──
  const toggleDebt = (no) => { setError(''); setDebts(ds => ds.map(d => d.contractNo === no ? { ...d, selected: !d.selected } : d)); };
  const setDebtField = (no, k, v) => { setError(''); setDebts(ds => ds.map(d => d.contractNo === no ? { ...d, [k]: v === '' ? '' : Number(v) } : d)); };
  const debtRowTotal = (d) => (Number(d.payPrincipal) || 0) + (Number(d.payInterest) || 0);
  const debtRowRemain = (d) => (Number(d.principal) || 0) - (d.selected ? (Number(d.payPrincipal) || 0) : 0);
  // ── หุ้น ──
  const toggleShare = (i) => { setError(''); setShares(ss => ss.map((s, idx) => idx === i ? { ...s, selected: !s.selected } : s)); };
  const setShareField = (i, k, v) => { setError(''); setShares(ss => ss.map((s, idx) => idx === i ? { ...s, [k]: v === '' ? '' : Number(v) } : s)); };
  // ── อื่น ๆ ──
  const toggleOther = (i) => { setError(''); setOthers(os => os.map((o, idx) => idx === i ? { ...o, selected: !o.selected } : o)); };
  const setOtherField = (i, k, v) => {
    setError('');
    setOthers(os => os.map((o, idx) => {
      if (idx !== i) return o;
      if (k === 'code') { const def = FC.accounts().find(c => c.code === v); return { ...o, code: v, detail: def ? def.name : o.detail }; }
      return { ...o, [k]: k === 'amount' ? (v === '' ? '' : Number(v)) : v };
    }));
  };
  const addOtherRow = () => { const acc = FC.accounts(); const def = acc.find(a => /^4/.test(a.code)) || acc[0] || { code: '', name: '' }; setOthers(os => [...os, { code: def.code, detail: def.name, amount: '', selected: true }]); };
  const removeOtherRow = (i) => setOthers(os => os.filter((_, idx) => idx !== i));

  // ── ยอดรวม (นับเฉพาะรายการที่เลือก ทุกคอลัมน์) ──
  const selDebts = debts.filter(d => d.selected);
  const sumD = (k) => selDebts.reduce((a, d) => a + (Number(d[k]) || 0), 0);
  const debtTotal = selDebts.reduce((a, d) => a + debtRowTotal(d), 0);
  const shareTotal = shares.reduce((s, r) => s + (r.selected ? (Number(r.buyMore) || 0) : 0), 0);
  const otherTotal = others.reduce((s, o) => s + (o.selected ? (Number(o.amount) || 0) : 0), 0);
  const grandTotal = debtTotal + shareTotal + otherTotal;

  const validate = () => {
    if (!member) return 'กรุณาเลือกสมาชิก (เลขสมาชิก) ก่อนทำรายการ';
    if (!receiptDate) return 'กรุณาระบุวันที่ใบเสร็จ';
    if (!(grandTotal > 0)) return 'ยอดรวมต้องมากกว่า 0 — กรุณาระบุรายการชำระหนี้ / ซื้อหุ้น / รายการอื่น';
    if (!txnCode) return 'กรุณาเลือกประเภทเงิน';
    if (!counterAcct) return 'กรุณาเลือกคู่บัญชี';
    return '';
  };
  if (apiRef) apiRef.current = {
    check: () => { const err = validate(); setError(err); return !err; },
    collect: () => ({ ...R, memberCode: member.code, memberName: member.name, receiptName: receiptName || member.name,
      receiptDate, txnDate, txnCode, maker: curUser, useCounter: true, counterAcct, issueReceipt,
      debts: debts.map(d => ({ ...d })), shares: shares.map(s => ({ ...s })), others: others.filter(o => o.code).map(o => ({ ...o })) }),
  };

  const dis = viewOnly;      // ส่วนรับเงิน
  const DateIn = ({ v, set }) => (viewOnly || !TD)
    ? (viewOnly ? <ShdRO value={v ? fmt.date(v) : ''} mono /> : <ErpDate value={v} onChange={(v) => ((e) => set(e.target.value))({ target: { value: v } })} className="cfg-input" />)
    : <TD value={v} onChange={(x) => { set(x); setError(''); }} />;
  const MM = (n) => fmt.money(Number(n) || 0, 2);

  return (
    <div data-screen-label="ทำรายการหุ้นหนี้" className="fsr-ord">
      {error && (<div className="sr-error" style={{ marginBottom: 14 }}><Icon name="info" size={14} /> {error}</div>)}

      {/* ① การรับชำระจากสมาชิก */}
      <div className="search-card icr-sec">
        <div className="icr-sec-head">
          <span className="fsr-bar" />
          <h3>การรับชำระจากสมาชิก</h3>
          <div className="icr-sec-actions">
            <label className="fsr-check">
              <input type="checkbox" className="ch-box" checked={issueReceipt} onChange={(e) => setIssueReceipt(e.target.checked)} disabled={dis} />
              <span>ออกใบเสร็จ</span>
            </label>
          </div>
        </div>
        <div className="icr-strip">
          <ShdFld label="เลขที่ใบเสร็จ" w={150}>
            <div className="icr-ro mono sr-locked">{receiptNo}</div>
          </ShdFld>
          <ShdFld label="วันที่ใบเสร็จ" w={160} required>{DateIn({ v: receiptDate, set: setReceiptDate })}</ShdFld>
          <ShdFld label="วันที่รายการ" w={160}>{DateIn({ v: txnDate, set: setTxnDate })}</ShdFld>
          <ShdFld label="ประเภทเงิน" grow w={200}>
            <select className="cfg-input" value={txnCode} onChange={(e) => { const v = e.target.value; setTxnCode(v); const a = FC.acctFor(v); if (a) setCounterAcct(a); setError(''); }} disabled={dis}>
              {!FC.payTypes().some(p => p.v === txnCode) && <option value="">— เลือกประเภทเงิน —</option>}
              {FC.payTypes().map(p => <option key={p.v} value={p.v}>{p.l}</option>)}
            </select>
          </ShdFld>
        </div>
        {/* แถว 2–4: คอลัมน์ตรงกัน 3 ช่อง */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '11px 18px', marginTop: 11 }}>
          <ShdFld label="เลขสมาชิก" grow w={0} required>
            {lockMember ? <ShdRO value={member ? member.code : ''} mono /> : (
              <div className="icr-search-box" onClick={() => setModal(true)}>
                <input className="cfg-input mono sr-clickable" value={member ? member.code : ''} readOnly placeholder="ค้นหา…" />
                <button className="icr-search-btn" type="button"><Icon name="search" size={14} /></button>
              </div>
            )}
          </ShdFld>
          <ShdFld label="ชื่อ-ชื่อสกุล" grow w={0} required><ShdRO value={member ? member.name : ''} placeholder="(ดึงอัตโนมัติ)" /></ShdFld>
          <ShdFld label="สังกัด" grow w={0}><ShdRO value={member && window.affilMemberLabel ? window.affilMemberLabel(member) : ''} placeholder="(ดึงอัตโนมัติ)" /></ShdFld>

          <ShdFld label="ทำรายการโดย" grow w={0}><ShdRO value={makerShown} /></ShdFld>
          <ShdFld label="คู่บัญชี" grow w={0} required>
            <select className="cfg-input" value={counterAcct} onChange={(e) => { setCounterAcct(e.target.value); setError(''); }} disabled={!loaded || dis}>
              {!FC.accounts().some(a => a.code === counterAcct) && <option value="">— เลือกคู่บัญชี —</option>}
              {FC.accounts().map(a => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
            </select>
          </ShdFld>
          <ShdFld label="รวม" grow w={0}>
            <div style={{ height: 32, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 14px', borderRadius: 'var(--radius, 6px)',
              background: 'var(--primary-50, #eafef2)', border: '1px solid var(--primary-200, #a6e3c1)' }}>
              <span className="mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary, #237450)' }}>{MM(grandTotal)}</span>
              <span style={{ fontSize: 12, color: 'var(--primary, #237450)', marginLeft: 6 }}>บาท</span>
            </div>
          </ShdFld>

          <div style={{ gridColumn: 'span 2', minWidth: 0 }}>
            <ShdFld label="ออกใบเสร็จชื่อ" grow w={0}>
              <input className="cfg-input" value={receiptName} onChange={(e) => setReceiptName(e.target.value)} disabled={!loaded || dis} placeholder="ชื่อที่ปรากฏบนใบเสร็จ" />
            </ShdFld>
          </div>
        </div>
      </div>

      {/* ② รายการหนี้ */}
      <div className="search-card icr-sec">
        <div className="icr-sec-head">
          <span className="fsr-bar" />
          <h3>รายการหนี้</h3>
          <div className="icr-sec-actions"><span className="muted" style={{ fontSize: 11.5 }}><Icon name="info" size={11} /> {fromOrder ? 'ยอดชำระตามใบสั่งของทะเบียนและติดตามหนี้ — ถ้าไม่ถูกต้องให้ตีกลับ' : 'เลือกสัญญาและระบุยอดชำระ (ต้นเงิน / ดอกเบี้ย)'}</span></div>
        </div>
        {lockAmt && selDebts.length === 0 ? (
          <div className="muted" style={{ fontSize: 12.5, padding: '2px 0 4px' }}><Icon name="info" size={12} /> ไม่มีรายการชำระหนี้</div>
        ) : !loaded ? (
          <div className="muted" style={{ fontSize: 12.5, padding: '2px 0 4px' }}><Icon name="info" size={12} /> เลือกสมาชิกเพื่อแสดงรายการสัญญาหนี้</div>
        ) : debts.length === 0 ? (
          <div className="muted" style={{ fontSize: 12.5, padding: '2px 0 4px' }}><Icon name="info" size={12} /> สมาชิกรายนี้ไม่มีสัญญาหนี้คงค้าง</div>
        ) : (
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl sw-debt-tbl">
            <thead>
              <tr>
                {!lockAmt && <th rowSpan="2" style={{ width: 38 }} className="center">เลือก</th>}
                <th rowSpan="2">เลขสัญญา</th>
                <th rowSpan="2" className="num">ต้นเงิน</th>
                <th colSpan="3" className="center sw-grp">ดอกเบี้ย</th>
                <th colSpan="2" className="center sw-grp shd-grp-pay">การชำระ</th>
                <th rowSpan="2" className="num">รวมชำระ</th>
                <th rowSpan="2" className="num">ต้นเงินคงเหลือ</th>
              </tr>
              <tr>
                <th className="center sw-sub">ตั้งแต่</th>
                <th className="num sw-sub">ด/บ ค้าง</th>
                <th className="num sw-sub">ด/บ ใหม่</th>
                <th className="num sw-sub shd-grp-pay">ต้นเงิน</th>
                <th className="num sw-sub shd-grp-pay">ด/บ</th>
              </tr>
            </thead>
            <tbody>
              {(lockAmt ? selDebts : debts).map(d => (
                <tr key={d.contractNo}>
                  {!lockAmt && <td className="center"><input type="checkbox" className="ch-box" checked={d.selected} onChange={() => toggleDebt(d.contractNo)} /></td>}
                  <td className="mono">{d.contractNo}<div className="muted" style={{ fontSize: 10 }}>{d.loanType}</div></td>
                  <td className="num mono">{MM(d.principal)}</td>
                  <td className="center mono" style={{ fontSize: 11.5 }}>{fmt.date(d.interestFrom)}</td>
                  <td className="num mono" style={{ color: d.interestArrears > 0 ? 'var(--danger)' : undefined }}>{MM(d.interestArrears)}</td>
                  <td className="num mono">{MM(d.interestNew)}</td>
                  {lockAmt ? <>
                    <td className="num mono">{MM(d.payPrincipal)}</td>
                    <td className="num mono">{MM(d.payInterest)}</td>
                  </> : <>
                    <td className="num"><input className="cfg-input mono sm sw-cell-in" type="number" min="0" value={d.payPrincipal} onChange={(e) => setDebtField(d.contractNo, 'payPrincipal', e.target.value)} disabled={!d.selected} /></td>
                    <td className="num"><input className="cfg-input mono sm sw-cell-in" type="number" min="0" value={d.payInterest} onChange={(e) => setDebtField(d.contractNo, 'payInterest', e.target.value)} disabled={!d.selected} /></td>
                  </>}
                  <td className="num mono"><b>{MM(d.selected ? debtRowTotal(d) : 0)}</b></td>
                  <td className="num mono">{MM(debtRowRemain(d))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="sw-foot">
                <td colSpan={lockAmt ? 1 : 2} className="center"><b>รวมทั้งสิ้น</b></td>
                <td className="num mono"><b>{MM(sumD('principal'))}</b></td>
                <td />
                <td className="num mono"><b>{MM(sumD('interestArrears'))}</b></td>
                <td className="num mono"><b>{MM(sumD('interestNew'))}</b></td>
                <td className="num mono"><b>{MM(sumD('payPrincipal'))}</b></td>
                <td className="num mono"><b>{MM(sumD('payInterest'))}</b></td>
                <td className="num mono"><b>{MM(debtTotal)}</b></td>
                <td className="num mono"><b>{MM(selDebts.reduce((a, d) => a + debtRowRemain(d), 0))}</b></td>
              </tr>
            </tfoot>
          </table>
        </div></div>
        )}
      </div>

      {/* ③ รายการหุ้น */}
      <div className="search-card icr-sec">
        <div className="icr-sec-head">
          <span className="fsr-bar" />
          <h3>รายการหุ้น</h3>
          {!lockAmt && <div className="icr-sec-actions"><span className="muted" style={{ fontSize: 11.5 }}><Icon name="info" size={11} /> ระบุยอด “ซื้อเพิ่ม” เพื่อเพิ่มทุนเรือนหุ้น</span></div>}
        </div>
        {!loaded ? (
          <div className="muted" style={{ fontSize: 12.5, padding: '2px 0 4px' }}><Icon name="info" size={12} /> เลือกสมาชิกเพื่อแสดงรายการหุ้น</div>
        ) : lockAmt && !shares.some(s => s.selected && Number(s.buyMore) > 0) ? (
          <div className="muted" style={{ fontSize: 12.5, padding: '2px 0 4px' }}><Icon name="info" size={12} /> ไม่มีรายการซื้อหุ้นเพิ่ม</div>
        ) : (
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl sw-debt-tbl">
            <thead>
              <tr>
                {!lockAmt && <th style={{ width: 38 }} className="center">เลือก</th>}
                <th>รายละเอียด</th>
                <th className="num" style={{ width: 120 }}>งวด</th>
                <th className="num" style={{ width: 170 }}>ทุนเรือนหุ้น</th>
                <th className="num shd-grp-pay" style={{ width: 180 }}>ซื้อเพิ่ม</th>
                <th className="num" style={{ width: 190 }}>ทุนเรือนหุ้นสะสม</th>
              </tr>
            </thead>
            <tbody>
              {shares.map((s, i) => (lockAmt && !s.selected) ? null : (
                <tr key={i}>
                  {!lockAmt && <td className="center"><input type="checkbox" className="ch-box" checked={s.selected} onChange={() => toggleShare(i)} /></td>}
                  <td>{s.detail}</td>
                  <td className="num mono">{fmt.money(s.period, 0)}</td>
                  <td className="num mono">{MM(s.perMonth)}</td>
                  {lockAmt ? <td className="num mono">{MM(s.buyMore)}</td>
                    : <td className="num"><input className="cfg-input mono sm sw-cell-in" type="number" min="0" value={s.buyMore} onChange={(e) => setShareField(i, 'buyMore', e.target.value)} disabled={!s.selected} /></td>}
                  <td className="num mono"><b>{MM((Number(s.accumulated) || 0) + (s.selected ? (Number(s.buyMore) || 0) : 0))}</b></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="sw-foot">
                <td colSpan={lockAmt ? 3 : 4} className="center"><b>รวมซื้อเพิ่ม</b></td>
                <td className="num mono"><b>{MM(shareTotal)}</b></td>
                <td className="num mono"><b>{MM(shares.filter(s => s.selected).reduce((a, s) => a + (Number(s.accumulated) || 0) + (Number(s.buyMore) || 0), 0))}</b></td>
              </tr>
            </tfoot>
          </table>
        </div></div>
        )}
      </div>

      {/* ④ รายการอื่น ๆ */}
      {(!lockAmt || others.some(o => o.selected && Number(o.amount) > 0)) && (
      <div className="search-card icr-sec">
        <div className="icr-sec-head">
          <span className="fsr-bar" />
          <h3>รายการอื่น ๆ</h3>
        </div>
        {!lockAmt && others.length === 0 ? (
          <div className="muted" style={{ fontSize: 12.5, padding: '2px 0 4px' }}><Icon name="info" size={12} /> {loaded ? 'ยังไม่มีรายการอื่น — กด “เพิ่มแถว” เพื่อเพิ่มรายการ' : 'เลือกสมาชิกเพื่อเพิ่มรายการอื่น'}</div>
        ) : (
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl sw-debt-tbl">
            <thead>
              <tr>
                {!lockAmt && <th style={{ width: 38 }} className="center">เลือก</th>}
                <th style={{ width: 140 }}>รหัส</th>
                <th>รายละเอียด</th>
                <th className="num shd-grp-pay" style={{ width: 200 }}>ยอดเงินชำระ</th>
                {!lockAmt && <th style={{ width: 44 }} />}
              </tr>
            </thead>
            <tbody>
              {others.map((o, i) => lockAmt ? ((o.selected && Number(o.amount) > 0) ? (
                <tr key={i}><td className="mono">{o.code}</td><td>{o.detail}</td><td className="num mono">{MM(o.amount)}</td></tr>
              ) : null) : (
                <tr key={i}>
                  <td className="center"><input type="checkbox" className="ch-box" checked={o.selected} onChange={() => toggleOther(i)} /></td>
                  <td><select className="cfg-input sm mono" value={o.code} onChange={(e) => setOtherField(i, 'code', e.target.value)}>{!FC.accounts().some(a => a.code === o.code) && <option value="">—</option>}{FC.accounts().map(c => <option key={c.code} value={c.code}>{c.code}</option>)}</select></td>
                  <td><input className="cfg-input sm" value={o.detail} onChange={(e) => setOtherField(i, 'detail', e.target.value)} /></td>
                  <td className="num"><input className="cfg-input mono sm sw-cell-in" type="number" min="0" value={o.amount} onChange={(e) => setOtherField(i, 'amount', e.target.value)} placeholder="0.00" /></td>
                  <td className="center"><button className="btn ghost sm danger" style={{ padding: '0 6px' }} onClick={() => removeOtherRow(i)} title="ลบแถว"><Icon name="close" size={13} /></button></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="sw-foot">
                <td colSpan={lockAmt ? 2 : 3} className="center"><b>รวมทั้งสิ้น</b></td>
                <td className="num mono"><b>{MM(otherTotal)}</b></td>
                {!lockAmt && <td />}
              </tr>
            </tfoot>
          </table>
        </div></div>
        )}
        {!lockAmt && <button className="btn dashed block sm sr-addrow" onClick={addOtherRow} disabled={!loaded}><Icon name="plus" size={13} /> เพิ่มแถว</button>}
      </div>
      )}

      {modal && <window.SrfMemberSearchModal onPick={pickMember} onClose={() => setModal(false)} />}
    </div>
  );
}

// ─── ใบเสร็จรับเงิน — แบบฟอร์มพิมพ์ ─────────────────────────────────
function ShdReceiptSheet({ rec }) {
  if (!rec) return null;
  const M = (n) => fmt.money(Number(n) || 0, 2);
  const items = [
    ...(rec.debts || []).filter(d => d.selected && (Number(d.payPrincipal) || 0) + (Number(d.payInterest) || 0) > 0)
      .map(d => ({ desc: 'ชำระหนี้ ' + d.contractNo + (d.loanType ? ' (' + d.loanType + ')' : '') + ' — ต้นเงิน ' + M(d.payPrincipal) + ' · ดอกเบี้ย ' + M(d.payInterest), amount: (Number(d.payPrincipal) || 0) + (Number(d.payInterest) || 0) })),
    ...(rec.shares || []).filter(s => s.selected && Number(s.buyMore) > 0).map(s => ({ desc: 'ค่าหุ้น ' + s.detail, amount: Number(s.buyMore) })),
    ...(rec.others || []).filter(o => o.selected && Number(o.amount) > 0).map(o => ({ desc: o.code + ' ' + o.detail, amount: Number(o.amount) })),
  ];
  const t = shdTotals(rec);
  const by = window.LC_USER || 'เจ้าหน้าที่การเงิน';
  const code = window.fsrConst.payType(rec.txnCode).l;
  const sheet = (
    <div className="member-print-portal">
      <div className="mp-sheet">
        {window.CoopDocHead ? <window.CoopDocHead title="ใบเสร็จรับเงิน" meta={<>
          <span>เลขที่ {rec.id}</span><span>วันที่ {fmt.date(rec.receiptDate || rec.receivedAt)}</span>{rec.orderNo && <span>ใบสั่ง {rec.orderNo}</span>}
        </>} /> : <div className="mp-doc-head"><div className="mp-doc-title">ใบเสร็จรับเงิน</div></div>}
        <div className="mp-kv">
          <div className="mp-kv-item"><div className="mp-kv-k">ได้รับเงินจาก</div><div className="mp-kv-v">{rec.receiptName || rec.memberName}</div></div>
          <div className="mp-kv-item"><div className="mp-kv-k">เลขสมาชิก</div><div className="mp-kv-v">{rec.memberCode}</div></div>
          <div className="mp-kv-item"><div className="mp-kv-k">ประเภทเงิน</div><div className="mp-kv-v">{code}</div></div>
          <div className="mp-kv-item"><div className="mp-kv-k">ที่มา</div><div className="mp-kv-v">{rec.from || '—'}</div></div>
        </div>
        <div className="mp-sec-title">รายการรับชำระ</div>
        <table className="mp-table">
          <thead><tr><th className="center" style={{ width: 34 }}>ลำดับ</th><th>รายการ</th><th className="right" style={{ width: 140 }}>จำนวนเงิน (บาท)</th></tr></thead>
          <tbody>{items.map((l, i) => (<tr key={i}><td className="center">{i + 1}</td><td>{l.desc}</td><td className="right mono">{M(l.amount)}</td></tr>))}</tbody>
          <tfoot><tr><td colSpan="2" className="right">รวมรับชำระ</td><td className="right mono">{M(t.total)}</td></tr></tfoot>
        </table>
        <div style={{ textAlign: 'center', fontSize: 11.5, margin: '4px 0 10px' }}>จำนวนเงิน (ตัวอักษร) &nbsp;<b>( {window.bahtText ? window.bahtText(t.total) : ''} )</b></div>
        <div className="mp-sign-row">
          <div className="mp-sign-box"><div className="mp-sign-line" /><div>( {by} )</div><div>ผู้รับเงิน</div></div>
          <div className="mp-sign-box"><div className="mp-sign-line" /><div>( หัวหน้าฝ่ายการเงิน )</div><div>ผู้ตรวจสอบ</div></div>
        </div>
      </div>
    </div>
  );
  return ReactDOM.createPortal(sheet, document.body);
}

// ─── popup ตีกลับ (โทนแดง) ─────────────────────────────────────────
function ShdReturnModal({ rec, onClose, onOk }) {
  const [reason, setReason] = useState(SHD_RETURN_REASONS[0]);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const isOther = reason === SHD_RETURN_REASONS[SHD_RETURN_REASONS.length - 1];
  const RED = 'var(--danger, #cf1322)';
  const ok = () => {
    if (isOther && !note.trim()) { setErr('กรุณาระบุเหตุผล'); return; }
    onOk({ reason: isOther ? note.trim() : reason, note: isOther ? '' : note.trim() });
  };
  return ReactDOM.createPortal(<>
    <div className="modal-backdrop" onClick={onClose} />
    <div className="dep-dlg danger" role="dialog" aria-modal="true">
      <button className="dep-dlg-x" onClick={onClose} aria-label="ปิด"><Icon name="close" size={16} /></button>
      <div className="dep-dlg-ico" style={{ background: '#fff1f0', color: RED }}><Icon name="info" size={30} /></div>
      <h2 className="dep-dlg-t">ตีกลับใบสั่งชำระเงิน</h2>
      <div className="dep-dlg-d">ส่งใบสั่ง {rec.orderNo} · {rec.memberName} กลับไปให้ทะเบียนและติดตามหนี้แก้ไขแล้วส่งใหม่</div>
      <div className="dep-dlg-body">
        <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="muted" style={{ fontSize: 12 }}>เหตุผลที่ตีกลับ <span className="cfg-required">*</span></span>
            <select className="cfg-input" value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }}>
              {SHD_RETURN_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="muted" style={{ fontSize: 12 }}>{isOther ? 'ระบุเหตุผล' : 'รายละเอียดเพิ่มเติม'}{isOther && <span className="cfg-required"> *</span>}</span>
            <textarea className="cfg-input" rows={2} value={note} onChange={(e) => { setNote(e.target.value); setErr(''); }} style={{ height: 'auto', padding: '6px 10px' }} />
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

// ─── หน้ารายการรับชำระหุ้น–หนี้ ─────────────────────────────────────
function ShdListScreen({ onToast, audit }) {
  const [list, setList] = useState(() => shdLoad());
  const [view, setView] = useState({ kind: 'list' });
  const [qDraft, setQDraft] = useState(''); const [srcDraft, setSrcDraft] = useState('all'); const [stDraft, setStDraft] = useState('all');
  const [q, setQ] = useState(''); const [srcF, setSrcF] = useState('all'); const [stF, setStF] = useState('all');
  const [retFor, setRetFor] = useState(null);
  const [printRec, setPrintRec] = useState(null);
  const formApi = React.useRef({});
  const Sel = window.RcvSelect || 'select';
  const by = window.LC_USER || 'เจ้าหน้าที่การเงิน';
  const MODULE = 'การเงิน — ทำรายการหุ้นหนี้';

  const rows = list
    .filter(r => srcF === 'all' || r.source === srcF)
    .filter(r => stF === 'all' || r.status === stF)
    .filter(r => { const k = q.trim().toLowerCase(); return !k || [r.id, r.orderNo, r.memberCode, r.memberName].some(v => String(v || '').toLowerCase().includes(k)); });
  const sum = rows.reduce((s, r) => s + shdTotals(r).total, 0);

  const commit = (next) => { shdSave(next); setList(next); };
  const upsert = (rec) => {
    const cur = shdLoad();
    const i = cur.findIndex(x => x.id === rec.id);
    const next = i >= 0 ? cur.map(x => x.id === rec.id ? rec : x) : [rec, ...cur];
    commit(next); return rec;
  };
  const backToList = () => { setList(shdLoad()); setView({ kind: 'list' }); };
  const printNow = (rec) => {
    if (ReactDOM.flushSync) ReactDOM.flushSync(() => setPrintRec(rec)); else setPrintRec(rec);
    document.documentElement.classList.add('member-printing');
    const cleanup = () => { document.documentElement.classList.remove('member-printing'); window.removeEventListener('afterprint', cleanup); };
    window.addEventListener('afterprint', cleanup);
    window.print();
    onToast && onToast('กำลังเตรียมเอกสาร — เลือก “บันทึกเป็น PDF” หรือเครื่องพิมพ์ในกล่องพิมพ์');
  };
  const doReceive = (r) => {
    const today = shdToday();
    const rec = upsert({ ...r, status: 'received', receivedAt: today, receivedBy: by });
    const t = shdTotals(rec);
    // รับเป็นเงินสด → เข้าลิ้นชักเคาน์เตอร์การเงิน (เงินเข้า)
    if (window.fsrConst.isCash(rec.txnCode)) {
      try {
        const log = JSON.parse(localStorage.getItem('fin_cash_ext_v1') || '[]');
        log.push({ id: rec.id, date: today, amount: t.total, dir: 'in', label: 'รับชำระหุ้น–หนี้ ' + rec.id, by });
        localStorage.setItem('fin_cash_ext_v1', JSON.stringify(log));
      } catch (e) {}
    }
    audit && audit.log && audit.log({ action: 'update', module: MODULE, target: rec.memberCode + ' · ' + rec.memberName,
      summary: 'รับชำระ ' + rec.id + (rec.orderNo ? ' (ใบสั่ง ' + rec.orderNo + ')' : '') + ' · รวม ' + fmt.money(t.total, 2),
      changes: [{ field: 'สถานะ', before: 'รอรับเงิน', after: 'รับเงินแล้ว' }, { field: 'ชำระหนี้', before: '—', after: fmt.money(t.debt, 2) }, { field: 'ค่าหุ้น', before: '—', after: fmt.money(t.share, 2) }, { field: 'อื่น ๆ', before: '—', after: fmt.money(t.other, 2) }] });
    setView({ kind: 'list' }); setList(shdLoad());
    const ask = rec.issueReceipt !== false;
    window.depSuccess ? window.depSuccess({ ...(ask ? { next: 'ต้องการพิมพ์ใบเสร็จหรือไม่', printLabel: 'พิมพ์', closeLabel: 'ไม่พิมพ์', printPrimary: true, onPrint: () => printNow(rec) } : {}),
        title: 'รับเงินเรียบร้อยแล้ว', desc: 'รายการ ' + rec.id + ' เปลี่ยนสถานะเป็น “รับเงินแล้ว”',
        lines: [['ผู้ชำระเงิน', rec.memberName], ['รวมรับชำระ', fmt.money(t.total, 2) + ' บาท']] })
      : (onToast && onToast('รับเงิน ' + rec.id + ' เรียบร้อย'));
  };
  const askReceive = (r) => {
    const t = shdTotals(r);
    const FCx = window.fsrConst;
    const miss = !r.txnCode || !FCx.payTypes().some(p => p.v === r.txnCode) ? 'ประเภทเงิน' : !r.counterAcct ? 'คู่บัญชี' : '';
    if (miss) {
      window.depAskConfirm({ title: 'ข้อมูลการรับเงินไม่ครบ', okLabel: 'ตกลง', lines: [['เลขที่', r.id], ['ต้องระบุ', miss], ['วิธีแก้', 'เปิดรายการแล้วกด “แก้ไข” เพื่อเลือกจากค่าคงที่']], onOk: () => {} });
      return;
    }
    window.depAskConfirm({ title: 'ยืนยันรับเงิน', okLabel: 'ยืนยันรับเงิน',
      lines: [['เลขที่', r.id], ...(r.orderNo ? [['ใบสั่ง', r.orderNo]] : []), ['ผู้ชำระเงิน', r.memberName], ['ประเภทเงิน', window.fsrConst.payType(r.txnCode).l],
        ['ชำระหนี้', fmt.money(t.debt, 2) + ' บาท'], ['ค่าหุ้น', fmt.money(t.share, 2) + ' บาท'], ...(t.other ? [['อื่น ๆ', fmt.money(t.other, 2) + ' บาท']] : []), ['รวมรับชำระ', fmt.money(t.total, 2) + ' บาท']],
      onOk: () => doReceive(r) });
  };
  const saveForm = (receive) => {
    const api = formApi.current;
    if (!api.check || !api.check()) return;
    let rec = api.collect();
    const isNew = !rec.id;
    if (isNew) rec = { ...rec, id: shdNextId(shdLoad(), shdToday()), source: 'counter', from: 'การเงินบันทึกเอง', orderDate: shdToday(), status: 'wait' };
    upsert(rec);
    audit && audit.log && audit.log({ action: isNew ? 'create' : 'update', module: MODULE, target: rec.memberCode + ' · ' + rec.memberName, summary: (isNew ? 'บันทึกรายการรับชำระ ' : 'แก้ไขรายการรับชำระ ') + rec.id });
    if (receive) { askReceive(rec); setView({ kind: 'detail', id: rec.id, ro: false }); return; }
    setView({ kind: 'list' }); setList(shdLoad());
    window.depSuccess && window.depSuccess({ title: isNew ? 'บันทึกรายการเรียบร้อยแล้ว' : 'บันทึกการแก้ไขเรียบร้อยแล้ว', desc: 'เลขที่ ' + rec.id + ' · สถานะ “รอรับเงิน”',
      lines: [['รวมรับชำระ', fmt.money(shdTotals(rec).total, 2) + ' บาท']] });
  };
  const doReturn = (r, info) => {
    const rec = upsert({ ...r, status: 'returned', returnInfo: { ...info, by, ts: new Date().toISOString().slice(0, 19) } });
    audit && audit.log && audit.log({ action: 'update', module: MODULE, target: rec.memberCode + ' · ' + rec.memberName,
      summary: 'ตีกลับใบสั่งชำระเงิน ' + rec.orderNo + ' ให้ทะเบียนและติดตามหนี้', changes: [{ field: 'สถานะ', before: 'รอรับเงิน', after: 'ตีกลับ' }, { field: 'เหตุผล', before: '—', after: info.reason + (info.note ? ' · ' + info.note : '') }] });
    setRetFor(null); setView({ kind: 'list' }); setList(shdLoad());
    window.depSuccess && window.depSuccess({ title: 'ตีกลับรายการเรียบร้อยแล้ว', desc: 'ใบสั่ง ' + rec.orderNo + ' ส่งกลับให้ทะเบียนและติดตามหนี้แก้ไขแล้ว', lines: [['เหตุผล', info.reason]] });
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
  const printEl = printRec && <ShdReceiptSheet rec={printRec} />;
  const retEl = retFor && <ShdReturnModal rec={retFor} onClose={() => setRetFor(null)} onOk={(info) => doReturn(retFor, info)} />;

  if (view.kind === 'new' || view.kind === 'detail') {
    const r = view.kind === 'detail' ? list.find(x => x.id === view.id) : null;
    if (view.kind === 'detail' && !r) return null;
    const isNew = view.kind === 'new';
    const ro = !isNew && (r.status !== 'wait' || view.ro);
    const st = r ? SHD_ST[r.status] : null;
    return (
      <div data-screen-label="หน้าทำรายการหุ้นหนี้ — รายละเอียด">
        {printEl}{retEl}
        <div className="page-actions dep-open-sticky" ref={stickyRef}>
          <button className="btn sm lrq-back" data-keep-top="" style={{ marginTop: 0 }} title="กลับสู่รายการ" aria-label="กลับสู่รายการ" onClick={backToList}><Icon name="chevLeft" /></button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{isNew ? 'สร้างรายการรับชำระหุ้น–หนี้' : <>{r.orderNo ? 'ใบสั่งชำระเงิน ' : 'รายการรับชำระ '}<span className="mono">{r.orderNo || r.id}</span></>}</h1>
            {st && <span className={'pill ' + st.pill}>{st.l}</span>}
          </div>
          <span className="spacer" style={{ flex: 1 }} />
          {r && r.status === 'received' && <>
            <span className="fb-ro-note"><Icon name="lock" size={12} /> รับเงินแล้ว{r.receivedAt ? ' ' + fmt.date(r.receivedAt) : ''} — ดูข้อมูลได้อย่างเดียว</span>
            {r.issueReceipt !== false && <button className="btn sm" data-keep-top="" onClick={() => printNow(r)}><Icon name="print" size={13} /> พิมพ์ใบเสร็จ</button>}
          </>}
          {r && r.status === 'returned' && <span className="fb-ro-note"><Icon name="lock" size={12} /> ตีกลับแล้ว — รอทะเบียนและติดตามหนี้แก้ไขและส่งใหม่</span>}
          {r && r.status === 'wait' && ro && <>
            <span className="fb-ro-note"><Icon name="eye" size={12} /> โหมดดูข้อมูล — กด “แก้ไข” เพื่อแก้ไข</span>
            {r.source === 'order' && <button className="btn primary danger sm" data-keep-top="" onClick={() => setRetFor(r)}>ตีกลับ</button>}
            <button className="btn sm" data-keep-top="" onClick={() => setView(v => ({ ...v, ro: false }))}>แก้ไข</button>
            <button className="btn primary sm" data-keep-top="" onClick={() => askReceive(r)}>รับเงิน</button>
          </>}
          {(isNew || (r && r.status === 'wait' && !ro)) && <>
            <button className="btn sm" data-keep-top="" onClick={() => isNew ? backToList() : setView(v => ({ ...v, ro: true, nonce: (v.nonce || 0) + 1 }))}>ยกเลิก</button>
            <button className="btn sm" data-keep-top="" onClick={() => saveForm(false)}>{isNew ? 'บันทึก (รอรับเงิน)' : 'บันทึก'}</button>
            <button className="btn primary sm" data-keep-top="" onClick={() => saveForm(true)}><Icon name="check" /> บันทึกและรับเงิน</button>
          </>}
        </div>
        {r && r.status === 'returned' && r.returnInfo && (
          <div style={{ marginBottom: 14, padding: '6px 12px', border: '1px solid #ffccc7', background: '#fff1f0', borderRadius: 6, fontSize: 12.5, color: '#a8071a', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="info" size={13} />
            <span>ตีกลับ {fmt.date(String(r.returnInfo.ts).slice(0, 10))} โดย {r.returnInfo.by} — <b>{r.returnInfo.reason}</b>{r.returnInfo.note ? ' · ' + r.returnInfo.note : ''}</span>
          </div>
        )}
        <div className={'fb-embed' + (ro ? ' fb-readonly' : '')}>
          <ShdFormScreen key={(r ? r.id : 'new') + ':' + (view.nonce || 0)} onToast={onToast} audit={audit} record={r} viewOnly={ro} apiRef={formApi} />
        </div>
      </div>
    );
  }

  const apply = () => { setQ(qDraft); setSrcF(srcDraft); setStF(stDraft); };
  const reset = () => { setQDraft(''); setSrcDraft('all'); setStDraft('all'); setQ(''); setSrcF('all'); setStF('all'); };
  const openRow = (r) => setView({ kind: 'detail', id: r.id, ro: true });
  return (
    <div data-screen-label="หน้าทำรายการหุ้นหนี้">
      {printEl}
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ทำรายการหุ้นหนี้</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, maxWidth: 760 }}>
            รับชำระหนี้ ค่าหุ้น และรายการอื่นจากสมาชิก — ใบสั่งชำระเงินจากทะเบียนและติดตามหนี้ หรือสมาชิกมาชำระเองที่เคาน์เตอร์ · คลิกรายการเพื่อเปิดดูรายละเอียด
          </div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" onClick={() => setView({ kind: 'new' })}><Icon name="plus" /> สร้างรายการรับชำระ</button>
      </div>

      <div className="search-card fbt-card">
        <div className="rcv-list-toolbar">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <div className="dep-input" style={{ width: '100%', minWidth: 0, height: 32, boxSizing: 'border-box', background: '#fff' }}>
              <Icon name="search" size={14} />
              <input value={qDraft} onChange={(e) => setQDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} placeholder="เลขที่ / เลขที่ใบสั่ง / เลขสมาชิก / ชื่อสมาชิก" />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <Sel className="filter-select" style={{ width: '100%' }} value={srcDraft} onChange={(e) => setSrcDraft(e.target.value)}>
              <option value="all">ทุกที่มา</option>
              <option value="order">ใบสั่งชำระเงิน</option>
              <option value="counter">การเงินบันทึกเอง</option>
            </Sel>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <Sel className="filter-select" style={{ width: '100%' }} value={stDraft} onChange={(e) => setStDraft(e.target.value)}>
              <option value="all">ทุกสถานะ</option>
              <option value="wait">รอรับเงิน</option>
              <option value="received">รับเงินแล้ว</option>
              <option value="returned">ตีกลับ</option>
            </Sel>
          </div>
          <button className="btn primary rcv-tb-btn" onClick={apply}>ค้นหา</button>
          <button className="btn rcv-tb-btn" onClick={reset}>รีเซ็ต</button>
        </div>

        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1000 }}>
            <thead>
              <tr>
                <th style={{ width: 140 }}>เลขที่</th>
                <th style={{ width: 105 }}>วันที่</th>
                <th style={{ minWidth: 200 }}>สมาชิก</th>
                <th className="center" style={{ width: 120 }}>สถานะ</th>
                <th className="num" style={{ width: 130 }}>ชำระหนี้ (บาท)</th>
                <th className="num" style={{ width: 140 }}>ค่าหุ้น / อื่น ๆ (บาท)</th>
                <th className="num" style={{ width: 130 }}>รวมรับ (บาท)</th>
                <th className="center" style={{ width: 170 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan="8" className="empty-state">ยังไม่มีรายการ</td></tr>
              ) : rows.map(r => { const t = shdTotals(r); return (
                <tr key={r.id} className="clickable" onClick={() => openRow(r)}>
                  <td className="mono" style={{ fontSize: 12 }}>{r.id}{r.orderNo && <div className="muted" style={{ fontSize: 11 }}>ใบสั่ง {r.orderNo}</div>}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{fmt.date(r.receiptDate || r.orderDate)}</td>
                  <td>
                    <div className="lt-row-name">{r.memberName}</div>
                    <div className="lt-row-note muted">{r.memberCode} · {r.source === 'order' ? 'ใบสั่งชำระเงิน' : 'การเงินบันทึกเอง'} · {r.txnCode}{r.status === 'returned' && r.returnInfo ? ' · ตีกลับ: ' + r.returnInfo.reason : ''}</div>
                  </td>
                  <td className="center"><span className={'pill ' + SHD_ST[r.status].pill}>{SHD_ST[r.status].l}</span></td>
                  <td className="num mono">{fmt.money(t.debt, 2)}</td>
                  <td className="num mono">{fmt.money(t.share + t.other, 2)}</td>
                  <td className="num mono" style={{ fontWeight: 600 }}>{fmt.money(t.total, 2)}</td>
                  <td className="center" onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button className="btn sm ex-row-btn fb-act-btn" onClick={() => openRow(r)}><Icon name="eye" size={13} /> ดู</button>
                      {r.status === 'wait' && <button className="btn primary sm" onClick={() => askReceive(r)}>รับเงิน</button>}
                    </div>
                  </td>
                </tr>
              ); })}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="fb-total-row">
                  <td colSpan="6" className="right" style={{ fontWeight: 600 }}>รวมรับ</td>
                  <td className="num mono" style={{ fontWeight: 700 }}>{fmt.money(sum, 2)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div></div>
        <p className="muted" style={{ fontSize: 11, marginTop: 6 }}>
          <Icon name="info" size={11} /> รายการจากใบสั่งชำระเงิน — การเงินแก้ได้เฉพาะข้อมูลการรับเงิน ถ้ายอดไม่ถูกต้องให้เปิดรายการแล้วกด “ตีกลับ” · สมาชิกมาชำระเองกด “สร้างรายการรับชำระ”
        </p>
      </div>
    </div>
  );
}

function FinanceShareDebtPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  return <ShdListScreen onToast={onToast} audit={audit} />;
}

Object.assign(window, { FinanceShareDebtPage, ShdFormScreen, ShdListScreen });
