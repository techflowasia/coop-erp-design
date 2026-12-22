// ════════════════════════════════════════════════════════════════════
//  ระบบการเงิน › ออกเช็ค
//  รวมหน้าจอกลุ่มออกเช็คทั้งหมด — ใช้โครง Design System กลาง
//   • ออกเช็ค 1 ใบจากหลาย Slip / …Slip cbt
//   • ออกเช็คเงินกู้ / ออกเช็คเงินฝาก
//   • เช็คหลายใบจาก 1 Slip / 1 Slip แตกเช็คหลายใบ
//   • พิมพ์เช็ค (พิมพ์ / Reprint)
//   • ยกเลิกนำส่งเช็ค / เปลี่ยนสถานะเช็ค
// ════════════════════════════════════════════════════════════════════
const { useState: ciUseState, useMemo: ciUseMemo, useContext: ciUseContext } = React;

// ประเภทเช็ค
const CI_TYPES = [
  { code: '00', label: '00 - เช็คเงินฝาก' },
  { code: '01', label: '01 - เช็คเงินกู้' },
  { code: '02', label: '02 - เช็คปันผล–เฉลี่ยคืน' },
  { code: '03', label: '03 - เช็คคืนค่าหุ้น' },
  { code: '04', label: '04 - เช็คค่าใช้จ่าย' },
];
// สถานะเช็ค (สำหรับ dropdown / เปลี่ยนสถานะ)
const CI_STATUSES = [
  { code: 'transit', label: 'เช็คระหว่างทาง', pill: 'warn' },
  { code: 'onhand',  label: 'เช็คในมือ', pill: 'info' },
  { code: 'remitted',label: 'นำส่งแล้ว', pill: 'info' },
  { code: 'cleared', label: 'ขึ้นเงินแล้ว', pill: 'ok' },
  { code: 'void',    label: 'ยกเลิก', pill: 'neutral' },
];
const CI_STATUS_MAP = Object.fromEntries(CI_STATUSES.map(s => [s.code, s]));
const CI_PRINTERS = ['Laser', 'Dot Matrix'];
const CI_SIZES = ['ใหญ่', 'เล็ก'];
const CI_CR = ['CR01 - เจ้าหนี้การค้า', 'CR02 - เจ้าหนี้อื่น', 'CR05 - เงินฝากรอจ่าย', 'CR07 - เงินกู้รอจ่าย'];

const ciToday = () => (window.DaySession && window.DaySession.todayISO ? window.DaySession.todayISO() : (typeof ivToday === 'function' ? ivToday() : '2026-07-23'));
// ─── ทะเบียนเช็คกลาง (ใช้ร่วม: ออกเช็ค · พิมพ์เช็ค · เปลี่ยนสถานะ · ยกเลิกเช็ค · ยกเลิกนำส่ง) ───
const CI_REG_KEY = 'chq_register_v1';
function ciRegSeed() {
  // รวมข้อมูลตัวอย่างเดิมของแต่ละเมนูเป็นทะเบียนเดียว (ลำดับความสำคัญ: เปลี่ยนสถานะ > นำส่ง > ยกเลิก > พิมพ์)
  const out = {};
  const put = (r, extra) => { const o = out[r.chequeNo] || {}; out[r.chequeNo] = { ...r, ...o, ...extra, ...(o.status ? { status: o.status } : {}) }; };
  ci_statusSeed0().forEach(r => put(r, {}));
  ci_remitSeed0().forEach(r => put(r, { remitBatch: r.remitBatch }));
  ci_remitVoidSeed0().forEach(r => put(r, {}));
  ci_cancelSeed0().forEach(r => put(r, { branch: r.branch }));
  ci_printSeed0().forEach(r => put({ ...r, bank: 'ธนาคารกรุงไทย', status: 'transit' }, { printed: r.printed, printedAt: r.printedAt }));
  return Object.values(out).map(r => ({ refs: [], sys: '', printed: false, ...r, seed: true }));
}
window.chqRegLoad = function () {
  try {
    const s = JSON.parse(localStorage.getItem(CI_REG_KEY));
    if (Array.isArray(s)) {
      // เพิ่มตัวอย่างชุดใหม่ (ยกเลิกนำส่งเช็ค) ให้ทะเบียนที่บันทึกไว้แล้ว — ครั้งเดียว
      if (!localStorage.getItem('chq_seed_v2')) {
        const have = new Set(s.map(r => r.chequeNo));
        const add = ciRegSeed().filter(r => !have.has(r.chequeNo));
        const next = [...s, ...add];
        localStorage.setItem(CI_REG_KEY, JSON.stringify(next)); localStorage.setItem('chq_seed_v2', '1');
        return next;
      }
      return s;
    }
  } catch (e) {}
  return ciRegSeed();
};
window.chqRegSave = function (l) { try { localStorage.setItem(CI_REG_KEY, JSON.stringify(l)); } catch (e) {} };
// แก้ไขรายการในทะเบียนตามเลขที่เช็ค
const ciRegPatch = (nos, patch) => {
  // ข้ามใบที่ยกเลิกแล้ว (เลขเดียวกันอาจมีใบเดิมที่ยกเลิกเพื่อออกใหม่อยู่ในทะเบียน)
  const l = window.chqRegLoad().map(r => nos.includes(r.chequeNo) && r.status !== 'void' ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r);
  window.chqRegSave(l); return l;
};
// อ้างอิง Slip ที่ออกเช็คแล้ว (ไม่นับเช็คที่ยกเลิก) → ไม่แสดงในรายการรอออกเช็คอีก
// ยกเลิกเพื่อออกใหม่ — เช็คที่รอออกแทน (ใช้ส่งต่อไปหน้าออกเช็ค)
const CI_REISSUE_KEY = 'chq_reissue_pending_v1';
window.chqReissueLoad = function () { try { return JSON.parse(localStorage.getItem(CI_REISSUE_KEY)) || null; } catch (e) { return null; } };
window.chqReissueSave = function (o) { try { o ? localStorage.setItem(CI_REISSUE_KEY, JSON.stringify(o)) : localStorage.removeItem(CI_REISSUE_KEY); } catch (e) {} };
const ciUsedRefs = () => new Set(window.chqRegLoad().filter(r => r.status !== 'void' || r.noReissue).flatMap(r => r.refs || []));

// บัญชีธนาคาร = ทะเบียนเมนู "รายการธนาคาร" (สถานะใช้งาน)
const ciAccounts = () => {
  let l = [];
  try { l = typeof window.baLoad === 'function' ? window.baLoad() : JSON.parse(localStorage.getItem('coop.bankAccounts.v1') || '[]'); } catch (e) {}
  return (l || []).filter(a => a.status === 'ใช้งาน');
};
const ciAcctBank = (a) => (a && (a.bankName || (window.baBankName ? window.baBankName(a.bankCode) : ''))) || '—';
const ciAcctLabel = (a) => ciAcctBank(a).replace(' จำกัด (มหาชน)', '') + ' · ' + a.acctNo;
// เล่มเช็ค (อ้าง BA-xx เดิม) → บัญชีในทะเบียน ตามชื่อธนาคาร
const ciAcctOfBook = (b) => {
  if (!b) return null;
  const list = ciAccounts();
  const direct = list.find(a => a.id === b.bankId || a.acctNo === b.accountNo);
  if (direct) return direct;
  const core = String(b.bank || '').replace(/^ธนาคาร|^ธ\.\s*/, '').trim();
  return list.find(a => core && ciAcctBank(a).includes(core)) || null;
};
const ciAcctIdOfBook = (b) => (ciAcctOfBook(b) || {}).id || '';

// เล่มเช็ค = ทะเบียนเมนู "นำเข้าเล่มเช็ค" · ใบว่าง = ใบสถานะว่างในเล่ม − ใบที่ออกเช็คแล้วในทะเบียนเช็ค
const ciBooks = () => ((window.chqLoadBooks ? window.chqLoadBooks() : window.CHQ_BOOK_SEED) || []).filter(b => b.status === 'active');
const ciLeavesOf = (b) => (typeof cbBuildLeaves === 'function' ? cbBuildLeaves(b) : (window.CHQ_LEAF_SEED || []).filter(l => l.bookId === b.id));
const ciFreeLeaves = (bookId) => {
  const used = new Set(window.chqRegLoad().filter(r => !(r.status === 'void' && r.releaseNo)).map(r => r.chequeNo));
  return ciBooks().filter(b => !bookId || b.id === bookId)
    .flatMap(b => ciLeavesOf(b).map(l => ({ ...l, bookId: b.id, accountNo: b.accountNo })))
    .filter(l => l.status === 'free' && !used.has(l.no));
};

// แหล่งรายการรอออกเช็ค (slip) แยกตามชนิดงาน
// ข้อมูลตัวอย่าง: เลื่อนวันที่ Slip ให้อิงวันทำการ (ตัวอย่างเดิมอ้าง 23/07/2569 = วันทำการ)
const ciShiftDate = (d) => {
  if (!d) return d;
  const base = Date.UTC(2026, 6, 23), t = ciToday().split('-').map(Number), x = String(d).slice(0, 10).split('-').map(Number);
  const off = Math.round((Date.UTC(x[0], x[1] - 1, x[2]) - base) / 86400000);
  const r = new Date(Date.UTC(t[0], t[1] - 1, t[2]) + off * 86400000);
  return r.toISOString().slice(0, 10);
};
function ciSourceRows(kind) {
  const used = ciUsedRefs();
  const sample = ciSourceRows0(kind).filter(r => !used.has(r.ref)).map(r => ({ ...r, date: ciShiftDate(r.date) }));
  return kind === 'deposit' ? [...ciDepChequeWithdrawals().filter(r => !used.has(r.ref)), ...sample] : sample;
}
// รายการถอนด้วยเช็ค (เคาน์เตอร์เงินฝาก: รหัสถอนเช็ค / ถอนเช็ค-ตราสาร / ปิดบัญชีด้วยเช็ค) ที่ยังไม่ได้ออกเช็ค
function ciDepChequeWithdrawals() {
  let ledger = [], accs = [];
  try { ledger = window.depTxnLoadLedger ? window.depTxnLoadLedger() : []; accs = window.depTxnLoadAccounts ? window.depTxnLoadAccounts() : []; } catch (e) {}
  const chqCodes = new Set((window.DEP_TXN_DEFS || []).filter(d => d.kind === 'CHQ' && d.side < 0).map(d => d.key).concat(['WCN', 'WCL', 'WCQ', 'CCL']));
  return ledger.filter(e => (e.type === 'withdraw' || e.type === 'close')
      && (e.payBy === 'CHQ' || chqCodes.has(String(e.channel || '').split(' ')[0])))
    .map(e => {
      const a = accs.find(x => x.accNo === e.accNo) || {};
      return { ref: e.id, memberCode: e.member || a.member || '—', name: a.name || e.member || '', date: e.date,
        detail: (e.type === 'close' ? 'ปิดบัญชีด้วยเช็ค' : 'ถอนเงินฝากด้วยเช็ค') + ' · บัญชี ' + e.accNo + (e.channel ? ' · ' + e.channel : ''),
        amount: Number(e.amount) || 0, accNo: e.accNo, real: true };
    });
}
function ciSourceRows0(kind) {
  const base = {
    deposit: [
      { ref: 'DP-2569-0451', memberCode: 'M-058241', name: 'นายสมชาย ใจดี รักษ์ออม', date: '2026-07-22', detail: 'ถอนเงินฝากออมทรัพย์พิเศษ', amount: 125000 },
      { ref: 'DP-2569-0452', memberCode: 'M-058242', name: 'นางสาวกานต์ ศิริวงศ์', date: '2026-07-22', detail: 'ถอนเงินฝากประจำครบกำหนด', amount: 300000 },
      { ref: 'DP-2569-0453', memberCode: 'M-058248', name: 'นางสาวศิริพร ใจงาม', date: '2026-07-23', detail: 'ปิดบัญชีเงินฝากออมทรัพย์', amount: 84250 },
      { ref: 'DP-2569-0454', memberCode: 'M-058250', name: 'นางอรอนงค์ บุญมาก', date: '2026-07-23', detail: 'ถอนดอกเบี้ยเงินฝากประจำ', amount: 15400 },
    ],
    loan: [
      { ref: 'LN-2569-1180', contractNo: 'SL-6512-0044', memberCode: 'M-058245', name: 'นายธีรพงษ์ ขำเพชร', date: '2026-07-22', detail: 'จ่ายเงินกู้สามัญ งวดแรก', amount: 450000 },
      { ref: 'LN-2569-1181', contractNo: 'SP-6602-0012', memberCode: 'M-058251', name: 'นายภาคภูมิ รัตนา', date: '2026-07-22', detail: 'จ่ายเงินกู้พิเศษเพื่อการเคหะ', amount: 1200000 },
      { ref: 'LN-2569-1182', contractNo: 'EM-6607-0231', memberCode: 'M-058243', name: 'นายอนุชา สุขสวัสดิ์', date: '2026-07-23', detail: 'จ่ายเงินกู้ฉุกเฉิน', amount: 50000 },
    ],
    expense: [
      { ref: 'PV-2569-0231', memberCode: '—', name: 'บจก. รักษาความปลอดภัย ไทยซีเคียว', date: '2026-07-21', detail: 'ค่าบริการ รปภ. ประจำเดือน ก.ค. 2569', amount: 86400 },
      { ref: 'PV-2569-0232', memberCode: '—', name: 'บจก. ไอที โซลูชั่น', date: '2026-07-22', detail: 'ค่าบำรุงรักษาระบบประจำปี', amount: 128400 },
      { ref: 'PV-2569-0233', memberCode: '—', name: 'การไฟฟ้านครหลวง', date: '2026-07-23', detail: 'ค่าไฟฟ้าสำนักงานใหญ่', amount: 42150 },
    ],
  };
  return base[kind] || base.deposit;
}
// สมาชิก/สัญญา สำหรับหน้า cbt (จ่ายเงินกู้แบบกลุ่ม)
function ciCbtRows() {
  const used = ciUsedRefs();
  return ciCbtRows0().filter(r => !used.has('CBT-' + r.contractNo)).map(r => ({ ...r, date: ciShiftDate(r.date) }));
}
function ciCbtRows0() {
  return [
    { seq: 1, contractNo: 'EM-6607-0231', memberCode: 'M-058243', name: 'นายอนุชา สุขสวัสดิ์', date: '2026-07-23', amount: 50000 },
    { seq: 2, contractNo: 'EM-6607-0232', memberCode: 'M-058244', name: 'นางวิภา จันทร์เพ็ญ', date: '2026-07-23', amount: 30000 },
    { seq: 3, contractNo: 'EM-6607-0233', memberCode: 'M-058252', name: 'นางสาวจุฬาลักษณ์ พัฒนกุล', date: '2026-07-23', amount: 45000 },
    { seq: 4, contractNo: 'EM-6607-0234', memberCode: 'M-058249', name: 'นายสุรชัย วงศ์ประเสริฐ', date: '2026-07-23', amount: 80000 },
    { seq: 5, contractNo: 'EM-6607-0235', memberCode: 'M-058248', name: 'นางสาวศิริพร ใจงาม', date: '2026-07-23', amount: 25000 },
  ];
}

// ─── การ์ดหัวเช็ค (ฟิลด์ร่วมของทุกหน้าออกเช็ค) ─────────────────────────
function CiChequeHeader({ f, set, showCR = true, showNote = true, showPayee = true, showDateToggle = false, title = 'ออกเช็ค' }) {
  const books = ciBooks().filter(b => !f.accountId || ciAcctIdOfBook(b) === f.accountId);
  const leaves = ciFreeLeaves(f.bookId);
  return (
    <div className="search-card">
      <div className="section-head"><Icon name="money" size={15} /> {title}</div>
      <div className="iv-form-grid c3">
        <IvField label="ประเภทเช็ค" required>
          <select className="cfg-input" value={f.type} onChange={(e) => set('type', e.target.value)}>
            {CI_TYPES.map(t => <option key={t.code} value={t.code}>{t.label}</option>)}
          </select>
        </IvField>
        <IvField label="วันที่หน้าเช็ค" required>
          {showDateToggle ? (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <label className="ci-chk" title="พิมพ์วันที่บนหน้าเช็ค">
                <input type="checkbox" checked={f.printDate} onChange={(e) => set('printDate', e.target.checked)} />
              </label>
              <ErpDate value={f.faceDate} onChange={(v) => ((e) => set('faceDate', e.target.value))({ target: { value: v } })} disabled={!f.printDate} className="cfg-input" />
            </div>
          ) : (
            <ErpDate value={f.faceDate} onChange={(v) => ((e) => set('faceDate', e.target.value))({ target: { value: v } })} className="cfg-input" />
          )}
        </IvField>
        <IvField label="เลขที่บัญชี (ตัดจาก)" required>
          <select className="cfg-input" value={f.accountId} onChange={(e) => set('accountId', e.target.value)}>
            {ciAccounts().map(a => <option key={a.id} value={a.id}>{ciAcctLabel(a)}</option>)}
          </select>
        </IvField>

        <IvField label="เล่มที่เช็ค" required>
          <select className="cfg-input mono" value={f.bookId} onChange={(e) => { set('bookId', e.target.value); set('chequeNo', ''); }}>
            {books.map(b => <option key={b.id} value={b.id}>{b.id} · {b.bank}</option>)}
          </select>
        </IvField>
        <IvField label="เลขที่เช็ค" required>
          <select className="cfg-input mono" value={f.chequeNo} onChange={(e) => set('chequeNo', e.target.value)}>
            <option value="">— เลือกใบว่าง —</option>
            {leaves.map(l => <option key={l.no} value={l.no}>{l.no}</option>)}
          </select>
        </IvField>
        <IvField label="สถานะเช็ค">
          <select className="cfg-input" value={f.status} onChange={(e) => set('status', e.target.value)}>
            {CI_STATUSES.filter(s => s.code !== 'void').map(s => <option key={s.code} value={s.code}>{s.label}</option>)}
          </select>
        </IvField>

        {showCR && (
          <IvField label="รหัสบัญชี CR">
            <select className="cfg-input" value={f.cr} onChange={(e) => set('cr', e.target.value)}>
              <option value="">— ไม่ระบุ —</option>
              {CI_CR.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </IvField>
        )}
        <IvField label="เครื่องพิมพ์">
          <select className="cfg-input" value={f.printer} onChange={(e) => set('printer', e.target.value)}>
            {CI_PRINTERS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </IvField>
        <IvField label="ขนาดเช็ค">
          <select className="cfg-input" value={f.size} onChange={(e) => set('size', e.target.value)}>
            {CI_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </IvField>

        {showPayee && (
          <IvField label="สั่งจ่าย" span={showNote ? 2 : 3}>
            <input className="cfg-input" value={f.payee} placeholder="ชื่อผู้รับเงินบนหน้าเช็ค" onChange={(e) => set('payee', e.target.value)} />
          </IvField>
        )}
        {showNote && (
          <IvField label="หมายเหตุ" span={showPayee ? 1 : 3}>
            <input className="cfg-input" value={f.note} placeholder="บันทึกเพิ่มเติม" onChange={(e) => set('note', e.target.value)} />
          </IvField>
        )}
      </div>
    </div>
  );
}

// ─── กล่องแสดงจำนวนเงินรวมตามเช็ค ──────────────────────────────────────
function CiTotalBox({ total, label = 'รวมจำนวนเงินตามเช็ค', count }) {
  return (
    <div className="iv-net-box" style={{ marginTop: 12 }}>
      {count != null && <div className="iv-net-row"><span>จำนวนรายการที่เลือก</span><span className="mono">{count} รายการ</span></div>}
      <div className="iv-net-row strong"><span>{label}</span><span className="mono"><b>{fmt.money(total, 2)}</b></span></div>
    </div>
  );
}

function ciNewForm(kind) {
  const defType = kind === 'loan' ? '01' : kind === 'expense' ? '04' : '00';
  const b = ciBooks()[0];
  return {
    type: defType, faceDate: ciToday(), printDate: true, accountId: b ? ciAcctIdOfBook(b) : (ciAccounts()[0] || {}).id,
    bookId: b ? b.id : '', chequeNo: '', status: 'transit', cr: '', printer: 'Laser', size: 'ใหญ่', payee: '', note: '',
  };
}

// ════════════════════════════════════════════════════════════════════
//  หน้า: ออกเช็ค 1 ใบ จากหลาย Slip  (เงินฝาก / เงินกู้ / ค่าใช้จ่าย)
//  รวมหลายรายการ (slip) → ออกเช็คหนึ่งใบ
// ════════════════════════════════════════════════════════════════════
function ChequeMultiSlipPage({ onToast, kind = 'deposit', title = 'ออกเช็ค 1 ใบ จากหลาย Slip', crumb }) {
  const audit = ciUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  if (typeof useBreadcrumb === 'function') useBreadcrumb(crumb || [{ label: 'ออกเช็ค' }, { label: title, current: true }], [title]);
  const [f, setF] = ciUseState(() => ciNewForm(kind));
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const rows = ciUseMemo(() => ciSourceRows(kind), [kind]);
  const [picked, setPicked] = ciUseState(() => new Set());
  const [loaded, setLoaded] = ciUseState(false);
  const [pullDate, setPullDate] = ciUseState(ciToday());

  const selRows = rows.filter(r => picked.has(r.ref));
  const total = selRows.reduce((a, r) => a + r.amount, 0);
  const allChecked = loaded && picked.size === rows.length && rows.length > 0;
  const toggle = (ref) => setPicked(s => { const n = new Set(s); n.has(ref) ? n.delete(ref) : n.add(ref); return n; });
  const toggleAll = () => setPicked(allChecked ? new Set() : new Set(rows.map(r => r.ref)));
  const canIssue = f.chequeNo && selRows.length > 0 && f.payee.trim();

  const issue = () => {
    audit.log && audit.log({ action: 'create', module: 'การเงิน — ออกเช็ค', target: `เช็ค ${f.chequeNo}`,
      summary: `${title}: รวม ${selRows.length} รายการ ${fmt.money(total, 0)} บาท` });
    onToast && onToast(`ออกเช็ค ${f.chequeNo} จำนวน ${fmt.money(total, 2)} บาท เรียบร้อย · กำลังพิมพ์เช็ค`);
  };

  return (
    <div data-screen-label={title}>
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title}</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ดึงรายการที่รอจ่าย เลือกหลายรายการ แล้วรวมออกเป็นเช็คหนึ่งใบ</div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" disabled={!canIssue} onClick={issue}><Icon name="print" /> ออกเช็ค &amp; พิมพ์</button>
      </div>

      <CiChequeHeader f={f} set={set} />
      <CiTotalBox total={total} count={selRows.length} />

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, fontSize: 13 }}>รายการรอออกเช็ค</span>
          <div className="ci-inline"><span className="ci-inline-k">วันที่</span>
            <ErpDate value={pullDate} onChange={(v) => ((e) => setPullDate(e.target.value))({ target: { value: v } })} style={{ width: 150 }} className="cfg-input" /></div>
          <button className="btn sm" onClick={() => { setLoaded(true); onToast && onToast('ดึงข้อมูลรายการรอจ่ายแล้ว'); }}><Icon name="download" /> ดึงข้อมูล</button>
          <span className="spacer" />
          {loaded && <span className="muted" style={{ fontSize: 11 }}>{rows.length} รายการ</span>}
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 860 }}>
            <thead><tr>
              <th style={{ width: 40 }} className="center"><input type="checkbox" checked={allChecked} disabled={!loaded} onChange={toggleAll} /></th>
              <th style={{ width: 130 }}>เลขที่อ้างอิง</th>
              {kind === 'loan' && <th style={{ width: 130 }}>เลขที่สัญญา</th>}
              <th style={{ width: 110 }}>เลขที่สมาชิก</th>
              <th className="center" style={{ width: 100 }}>วันที่</th>
              <th style={{ minWidth: 220 }}>รายละเอียด</th>
              <th className="right" style={{ width: 130 }}>จำนวนเงิน</th>
            </tr></thead>
            <tbody>
              {!loaded && <tr><td colSpan={kind === 'loan' ? 7 : 6} className="center muted" style={{ padding: 30 }}>กด “ดึงข้อมูล” เพื่อแสดงรายการรอออกเช็ค</td></tr>}
              {loaded && rows.map(r => (
                <tr key={r.ref} className={picked.has(r.ref) ? 'selected' : ''}>
                  <td className="center"><input type="checkbox" checked={picked.has(r.ref)} onChange={() => toggle(r.ref)} /></td>
                  <td className="mono">{r.ref}</td>
                  {kind === 'loan' && <td className="mono" style={{ fontSize: 12 }}>{r.contractNo}</td>}
                  <td className="mono" style={{ fontSize: 12 }}>{r.memberCode}</td>
                  <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(r.date)}</td>
                  <td><div className="lt-row-name">{r.name}</div><div className="lt-row-note muted">{r.detail}</div></td>
                  <td className="right mono">{fmt.money(r.amount, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      </div>

      <div className="lt-list-foot muted"><Icon name="info" size={12} /> รายการที่เลือกทั้งหมดจะถูกรวมเป็นยอดเช็คใบเดียว และส่งเข้าระบบบัญชีเมื่อออกเช็ค</div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้า: ออกเช็ค 1 ใบ จากหลาย Slip (cbt)
//  จ่ายเงินกู้แบบกลุ่ม — เลือกกลุ่มเงินกู้ + ตัดจากบัญชีธนาคาร + CBT
// ════════════════════════════════════════════════════════════════════
function ChequeMultiSlipCbtPage({ onToast }) {
  const audit = ciUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  if (typeof useBreadcrumb === 'function') useBreadcrumb([{ label: 'ออกเช็ค' }, { label: 'ออกเช็ค 1 ใบ จากหลาย Slip cbt', current: true }], []);
  const [f, setF] = ciUseState(() => ciNewForm('loan'));
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const rows = ciUseMemo(ciCbtRows, []);
  const [picked, setPicked] = ciUseState(() => new Set());
  const [loaded, setLoaded] = ciUseState(false);
  const [group, setGroup] = ciUseState('เงินกู้ฉุกเฉิน');
  const [withDividend, setWithDividend] = ciUseState(false);
  const [drawFromId, setDrawFromId] = ciUseState((window.COOP_BANK_ACCOUNTS[0] || {}).id);
  const [pullDate, setPullDate] = ciUseState(ciToday());

  const selRows = rows.filter(r => picked.has(r.contractNo));
  const total = selRows.reduce((a, r) => a + r.amount, 0);
  const allChecked = loaded && picked.size === rows.length && rows.length > 0;
  const toggle = (id) => setPicked(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => setPicked(allChecked ? new Set() : new Set(rows.map(r => r.contractNo)));
  const canIssue = f.chequeNo && selRows.length > 0 && f.payee.trim();

  return (
    <div data-screen-label="ออกเช็ค 1 ใบ จากหลาย Slip cbt">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ออกเช็ค 1 ใบ จากหลาย Slip cbt</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>รวมรายการจ่ายเงินกู้แบบกลุ่มออกเป็นเช็คหนึ่งใบ พร้อมกำหนดบัญชีที่ตัดจ่าย (CBT)</div>
        </div>
        <span className="spacer" />
        <button className="btn primary" disabled={!canIssue}
                onClick={() => { audit.log && audit.log({ action: 'create', module: 'การเงิน — ออกเช็ค (cbt)', target: `เช็ค ${f.chequeNo}`, summary: `รวม ${selRows.length} รายการ ${fmt.money(total, 0)} บาท` }); onToast && onToast(`ออกเช็ค ${f.chequeNo} ${fmt.money(total, 2)} บาท เรียบร้อย`); }}>
          <Icon name="print" /> ออกเช็ค &amp; พิมพ์
        </button>
      </div>

      <CiChequeHeader f={f} set={set} />

      <div className="dayopen-cols">
        <div className="search-card">
          <div className="section-head"><Icon name="bank" size={15} /> ตัดจากบัญชีธนาคาร</div>
          <div className="iv-form-grid c1" style={{ gridTemplateColumns: '1fr' }}>
            <IvField label="บัญชีที่ตัดจ่าย">
              <select className="cfg-input" value={drawFromId} onChange={(e) => setDrawFromId(e.target.value)}>
                {window.COOP_BANK_ACCOUNTS.map(b => <option key={b.id} value={b.id}>{b.bank} · {b.branch} · {b.accountNo}</option>)}
              </select>
            </IvField>
          </div>
        </div>
        <CiTotalBox total={total} count={selRows.length} />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, fontSize: 13 }}>รายการ</span>
          <div className="ci-inline"><span className="ci-inline-k">วันที่</span>
            <ErpDate value={pullDate} onChange={(v) => ((e) => setPullDate(e.target.value))({ target: { value: v } })} style={{ width: 150 }} className="cfg-input" /></div>
          <div className="ci-inline"><span className="ci-inline-k">กลุ่มเงินกู้</span>
            <select className="cfg-input" value={group} onChange={(e) => setGroup(e.target.value)} style={{ width: 170 }}>
              <option>เงินกู้ฉุกเฉิน</option><option>เงินกู้สามัญ</option><option>เงินกู้พิเศษ</option>
            </select></div>
          <label className="ci-chk-lbl"><input type="checkbox" checked={withDividend} onChange={(e) => setWithDividend(e.target.checked)} /> จ่ายปันผลและเฉลี่ยคืน</label>
          <button className="btn sm" onClick={() => { setLoaded(true); onToast && onToast('ดึงข้อมูลรายการแล้ว'); }}><Icon name="download" /> ดึงข้อมูล</button>
          <button className="btn sm" onClick={() => onToast && onToast('เชื่อมต่อ CBT — ดึงยอดจากธนาคาร')}>CBT</button>
          <span className="spacer" />
          {loaded && <span className="muted" style={{ fontSize: 11 }}>เลือก {selRows.length}/{rows.length} รายการ</span>}
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 880 }}>
            <thead><tr>
              <th style={{ width: 40 }} className="center"><input type="checkbox" checked={allChecked} disabled={!loaded} onChange={toggleAll} /></th>
              <th className="center" style={{ width: 50 }}>ลำดับ</th>
              <th style={{ width: 140 }}>เลขที่สัญญา</th>
              <th style={{ width: 110 }}>เลขที่สมาชิก</th>
              <th className="center" style={{ width: 100 }}>วันที่</th>
              <th style={{ minWidth: 200 }}>ชื่อ – สกุล</th>
              <th className="right" style={{ width: 130 }}>จำนวนเงิน</th>
            </tr></thead>
            <tbody>
              {!loaded && <tr><td colSpan="7" className="center muted" style={{ padding: 30 }}>กด “ดึงข้อมูล” เพื่อแสดงรายการจ่ายเงินกู้ตามกลุ่ม</td></tr>}
              {loaded && rows.map(r => (
                <tr key={r.contractNo} className={picked.has(r.contractNo) ? 'selected' : ''}>
                  <td className="center"><input type="checkbox" checked={picked.has(r.contractNo)} onChange={() => toggle(r.contractNo)} /></td>
                  <td className="center mono">{r.seq}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{r.contractNo}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{r.memberCode}</td>
                  <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(r.date)}</td>
                  <td>{r.name}</td>
                  <td className="right mono">{fmt.money(r.amount, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้า: เช็คหลายใบ จาก 1 Slip  /  1 Slip แตกเช็คหลายใบ
//  เลือก slip ต้นทาง → แตกเป็นหลายเช็ค (หลายผู้รับ) พร้อมยอดรวม
// ════════════════════════════════════════════════════════════════════
function ChequeSplitPage({ onToast, variant = 'many-from-one' }) {
  const title = variant === 'split' ? '1 Slip แตกเช็คหลายใบ' : 'เช็คหลายใบ จาก 1 Slip';
  const audit = ciUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  if (typeof useBreadcrumb === 'function') useBreadcrumb([{ label: 'ออกเช็ค' }, { label: title, current: true }], [title]);
  const [f, setF] = ciUseState(() => ({ ...ciNewForm('expense'), type: '04' }));
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const source = ciUseMemo(() => ciSourceRows('expense'), []);
  const [srcRef, setSrcRef] = ciUseState('');
  const [lines, setLines] = ciUseState([{ id: 1, payee: '', amount: '' }, { id: 2, payee: '', amount: '' }]);
  const nextId = React.useRef(3);

  const srcRow = source.find(r => r.ref === srcRef);
  const total = lines.reduce((a, l) => a + (Number(l.amount) || 0), 0);
  const addLine = () => setLines(ls => [...ls, { id: nextId.current++, payee: '', amount: '' }]);
  const delLine = (id) => setLines(ls => ls.filter(l => l.id !== id));
  const setLine = (id, k, v) => setLines(ls => ls.map(l => l.id === id ? { ...l, [k]: v } : l));
  const validLines = lines.filter(l => l.payee.trim() && Number(l.amount) > 0);
  const canIssue = f.chequeNo && validLines.length > 0;

  return (
    <div data-screen-label={title}>
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title}</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>เลือกรายการ Slip ต้นทาง แล้วแตกยอดออกเป็นเช็คหลายใบตามผู้รับเงิน</div>
        </div>
        <span className="spacer" />
        <button className="btn primary" disabled={!canIssue}
                onClick={() => { audit.log && audit.log({ action: 'create', module: 'การเงิน — ' + title, target: srcRef || '—', summary: `แตก ${validLines.length} เช็ค รวม ${fmt.money(total, 0)} บาท` }); onToast && onToast(`ออกเช็ค ${validLines.length} ใบ รวม ${fmt.money(total, 2)} บาท เรียบร้อย`); }}>
          <Icon name="print" /> ออกเช็ค &amp; พิมพ์
        </button>
      </div>

      <CiChequeHeader f={f} set={set} showPayee={false} showDateToggle={variant === 'split'} />

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="toolbar"><span style={{ fontWeight: 600, fontSize: 13 }}>รายการ Slip ต้นทาง</span><span className="spacer" /><span className="muted" style={{ fontSize: 11 }}>เลือก 1 รายการ</span></div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 760 }}>
            <thead><tr>
              <th style={{ width: 40 }} className="center" />
              <th className="center" style={{ width: 50 }}>ลำดับ</th>
              <th className="center" style={{ width: 100 }}>วันที่</th>
              <th style={{ minWidth: 220 }}>สั่งจ่าย / รายละเอียด</th>
              <th className="right" style={{ width: 140 }}>จำนวนเงิน</th>
            </tr></thead>
            <tbody>
              {source.map((r, i) => (
                <tr key={r.ref} className={srcRef === r.ref ? 'selected' : ''} style={{ cursor: 'pointer' }} onClick={() => setSrcRef(r.ref)}>
                  <td className="center"><input type="radio" name="ci-src" checked={srcRef === r.ref} onChange={() => setSrcRef(r.ref)} /></td>
                  <td className="center mono">{i + 1}</td>
                  <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(r.date)}</td>
                  <td><div className="lt-row-name">{r.name}</div><div className="lt-row-note muted">{r.detail}</div></td>
                  <td className="right mono">{fmt.money(r.amount, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="toolbar"><span style={{ fontWeight: 600, fontSize: 13 }}>รายการแตกเช็ค</span>
          <button className="btn sm" onClick={addLine}><Icon name="plus" /> เพิ่มแถว</button>
          <span className="spacer" />{srcRow && <span className="muted" style={{ fontSize: 11 }}>จาก {srcRow.ref} · {fmt.money(srcRow.amount, 2)}</span>}</div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 640 }}>
            <thead><tr>
              <th className="center" style={{ width: 60 }}>ลำดับ</th>
              <th style={{ minWidth: 300 }}>สั่งจ่าย</th>
              <th className="right" style={{ width: 160 }}>จำนวนเงิน</th>
              <th style={{ width: 56 }} />
            </tr></thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={l.id}>
                  <td className="center mono">{i + 1}</td>
                  <td><input className="cfg-input" value={l.payee} placeholder="ชื่อผู้รับเงิน" onChange={(e) => setLine(l.id, 'payee', e.target.value)} /></td>
                  <td><IvMoneyInput value={l.amount} onChange={(v) => setLine(l.id, 'amount', v)} /></td>
                  <td className="center"><button className="bud-act danger" title="ลบแถว" disabled={lines.length <= 1} onClick={() => delLine(l.id)}><Icon name="trash" size={13} /></button></td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan="2" className="right" style={{ fontWeight: 600 }}>รวมจ่ายทั้งหมด</td>
              <td className="right mono"><b>{fmt.money(total, 2)}</b></td><td /></tr></tfoot>
          </table>
        </div></div>
      </div>
      {srcRow && Math.abs(total - srcRow.amount) > 0.005 && validLines.length > 0 && (
        <div className="lt-list-foot" style={{ color: 'var(--danger, #c0392b)' }}><Icon name="info" size={12} /> ยอดแตกเช็ครวม {fmt.money(total, 2)} ไม่เท่ากับยอด Slip ต้นทาง {fmt.money(srcRow.amount, 2)}</div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้า: พิมพ์เช็ค (พิมพ์ / Reprint)
// ════════════════════════════════════════════════════════════════════
function ci_printSeed0() {
  return [
    { chequeNo: '06700143', date: '2026-07-23', payee: 'นายสมชาย ใจดี รักษ์ออม', amount: 125000, printed: false },
    { chequeNo: '06700144', date: '2026-07-23', payee: 'บจก. ไอที โซลูชั่น', amount: 128400, printed: true, printedAt: '2026-07-23 10:14' },
    { chequeNo: '06700145', date: '2026-07-23', payee: 'การไฟฟ้านครหลวง', amount: 42150, printed: false },
    { chequeNo: '06700146', date: '2026-07-22', payee: 'นายธีรพงษ์ ขำเพชร', amount: 450000, printed: true, printedAt: '2026-07-22 15:40' },
  ];
}
// มุมมองจากทะเบียนเช็คกลาง
const ci_printSeed = () => window.chqRegLoad().filter(r => r.status !== 'void').map(r => ({ ...r, date: r.date }));
const ci_remitSeed = () => window.chqRegLoad().filter(r => r.status === 'remitted');
const ci_statusSeed = () => window.chqRegLoad().filter(r => r.status !== 'void');
const ci_cancelSeed = () => window.chqRegLoad().filter(r => r.status === 'onhand' || r.status === 'transit');
function ChequePrintPage({ onToast }) {
  if (typeof useBreadcrumb === 'function') useBreadcrumb([{ label: 'ออกเช็ค' }, { label: 'พิมพ์เช็ค', current: true }], []);
  const [f, setF] = ciUseState(() => ({ ...ciNewForm('expense'), type: '04' }));
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const [rows, setRows] = ciUseState(ci_printSeed);
  const [picked, setPicked] = ciUseState(() => new Set());
  const [loaded, setLoaded] = ciUseState(false);
  const [pullDate, setPullDate] = ciUseState(ciToday());

  const allChecked = loaded && picked.size === rows.length && rows.length > 0;
  const toggle = (no) => setPicked(s => { const n = new Set(s); n.has(no) ? n.delete(no) : n.add(no); return n; });
  const toggleAll = () => setPicked(allChecked ? new Set() : new Set(rows.map(r => r.chequeNo)));
  const sel = rows.filter(r => picked.has(r.chequeNo));
  const hasReprint = sel.some(r => r.printed);

  const doPrint = () => {
    const now = (typeof ivNow === 'function' ? ivNow() : '2026-07-23 12:00');
    setRows(rs => rs.map(r => picked.has(r.chequeNo) ? { ...r, printed: true, printedAt: now } : r));
    ciRegPatch([...picked], { printed: true, printedAt: now });
    onToast && onToast(`${hasReprint ? 'พิมพ์ซ้ำ (Reprint)' : 'พิมพ์'}เช็ค ${sel.length} ใบ เรียบร้อย`);
    setPicked(new Set());
  };

  return (
    <div data-screen-label="พิมพ์เช็ค">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>พิมพ์เช็ค</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>เลือกเช็คที่ต้องการพิมพ์ — เช็คที่พิมพ์แล้วสามารถสั่งพิมพ์ซ้ำ (Reprint) ได้</div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" disabled={sel.length === 0} onClick={doPrint}>
          <Icon name={hasReprint ? 'refresh' : 'print'} /> {hasReprint ? 'พิมพ์ซ้ำ (Reprint)' : 'พิมพ์เช็ค'} {sel.length > 0 ? `(${sel.length})` : ''}
        </button>
      </div>

      <CiChequeHeader f={f} set={set} showPayee={false} showNote={false} showDateToggle />

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="section-head" style={{ marginBottom: 12 }}><span className="head-bar" /><h3>รายการเช็ค</h3></div>
        <div className="toolbar" style={{ marginBottom: 12, gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="ci-inline"><span className="ci-inline-k">วันที่</span>
            <input className="cfg-input" type="date" value={pullDate} onChange={(e) => setPullDate(e.target.value)} style={{ width: 160, height: 32, minHeight: 32, boxSizing: 'border-box' }} /></div>
          <button className="btn primary pa-tb-btn" onClick={() => { setLoaded(true); onToast && onToast('ดึงข้อมูลเช็คที่รอพิมพ์แล้ว'); }}><Icon name="download" /> ดึงข้อมูล</button>
          <span className="spacer" />
          {loaded && <span className="muted" style={{ fontSize: 12 }}>เลือก {sel.length}/{rows.length}</span>}
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 720 }}>
            <thead><tr>
              <th style={{ width: 40 }} className="center"><input type="checkbox" checked={allChecked} disabled={!loaded} onChange={toggleAll} /></th>
              <th className="center" style={{ width: 50 }}>ลำดับ</th>
              <th style={{ width: 120 }}>เลขที่เช็ค</th>
              <th className="center" style={{ width: 100 }}>วันที่</th>
              <th style={{ minWidth: 220 }}>สั่งจ่าย</th>
              <th className="right" style={{ width: 130 }}>จำนวนเงิน</th>
              <th className="center" style={{ width: 130 }}>สถานะพิมพ์</th>
            </tr></thead>
            <tbody>
              {!loaded && <tr><td colSpan="7" className="center muted" style={{ padding: '32px 12px' }}>กด “ดึงข้อมูล” เพื่อแสดงเช็คที่รอพิมพ์</td></tr>}
              {loaded && rows.map((r, i) => (
                <tr key={r.chequeNo} className={picked.has(r.chequeNo) ? 'selected' : ''}>
                  <td className="center"><input type="checkbox" checked={picked.has(r.chequeNo)} onChange={() => toggle(r.chequeNo)} /></td>
                  <td className="center mono">{i + 1}</td>
                  <td className="mono"><b>{r.chequeNo}</b></td>
                  <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(r.date)}</td>
                  <td>{r.payee}</td>
                  <td className="right mono">{fmt.money(r.amount, 2)}</td>
                  <td className="center">{r.printed
                    ? <><span className="chip success">พิมพ์แล้ว</span><div className="muted" style={{ fontSize: 10, marginTop: 2 }}>{r.printedAt}</div></>
                    : <span className="chip">ยังไม่พิมพ์</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> การพิมพ์ซ้ำจะไม่กินเลขเช็คใหม่ — ใช้กรณีเครื่องพิมพ์ขัดข้องหรือกระดาษเสีย</div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้า: ยกเลิกนำส่งเช็ค  — ดึงเช็คที่ “นำส่งแล้ว” กลับมาเป็น “เช็คในมือ”
// ════════════════════════════════════════════════════════════════════
function ci_remitSeed0() {
  return [
    { chequeNo: '06700140', bank: 'ธนาคารกรุงไทย', branch: 'สาขาแจ้งวัฒนะ', date: '2026-07-20', payee: 'การไฟฟ้าฝ่ายผลิตแห่งประเทศไทย', amount: 25050000, remitBatch: 'RM-2569-0088', status: 'remitted', remitAt: '2026-07-20' },
    { chequeNo: '02055041', bank: 'ธนาคารออมสิน', branch: 'สาขาบางเขน', date: '2026-07-21', payee: 'บจก. รักษาความปลอดภัย ไทยซีเคียว', amount: 86400, remitBatch: 'RM-2569-0089', status: 'remitted', remitAt: '2026-07-21' },
    { chequeNo: '01200333', bank: 'ธนาคารกสิกรไทย', branch: 'สาขาแจ้งวัฒนะ', date: '2026-07-22', payee: 'นายสมชาย ใจดี รักษ์ออม', amount: 250000, remitBatch: 'RM-2569-0090', status: 'remitted', remitAt: '2026-07-22' },
    { chequeNo: '06700131', bank: 'ธนาคารกรุงไทย', branch: 'สาขาหลักสี่', date: '2026-07-03', payee: 'บจก. ไทยออฟฟิศ ซัพพลาย', amount: 18560, remitBatch: 'RM-2569-0081', status: 'remitted', remitAt: '2026-07-04' },
    { chequeNo: '06700133', bank: 'ธนาคารกรุงไทย', branch: 'สาขาแจ้งวัฒนะ', date: '2026-07-06', payee: 'นางสาวกานต์ ศิริวงศ์', amount: 300000, remitBatch: 'RM-2569-0082', status: 'remitted', remitAt: '2026-07-07' },
    { chequeNo: '02055033', bank: 'ธนาคารออมสิน', branch: 'สาขาบางเขน', date: '2026-07-08', payee: 'การประปานครหลวง', amount: 12480.5, remitBatch: 'RM-2569-0083', status: 'remitted', remitAt: '2026-07-09' },
    { chequeNo: '01200321', bank: 'ธนาคารกสิกรไทย', branch: 'สาขาแจ้งวัฒนะ', date: '2026-07-10', payee: 'นายธีรพงษ์ ขำเพชร', amount: 450000, remitBatch: 'RM-2569-0084', status: 'remitted', remitAt: '2026-07-11' },
    { chequeNo: '03310572', bank: 'ธนาคารกรุงเทพ', branch: 'สาขาสีลม', date: '2026-07-13', payee: 'บมจ. ทีโอที (สำนักงานใหญ่)', amount: 64200, remitBatch: 'RM-2569-0085', status: 'remitted', remitAt: '2026-07-14' },
    { chequeNo: '03310575', bank: 'ธนาคารกรุงเทพ', branch: 'สาขาสีลม', date: '2026-07-15', payee: 'ชุมนุมสหกรณ์ออมทรัพย์แห่งประเทศไทย จำกัด', amount: 1500000, remitBatch: 'RM-2569-0086', status: 'remitted', remitAt: '2026-07-16' },
    { chequeNo: '06700137', bank: 'ธนาคารกรุงไทย', branch: 'สาขาหลักสี่', date: '2026-07-17', payee: 'นางอรอนงค์ บุญมาก', amount: 15400, remitBatch: 'RM-2569-0087', status: 'remitted', remitAt: '2026-07-18' },
  ];
}
// ตัวอย่างประวัติ “ยกเลิกนำส่งแล้ว” (ใบเดิม void + ใบใหม่ที่ออกแทน)
function ci_remitVoidSeed0() {
  return [
    { chequeNo: '06700128', bank: 'ธนาคารกรุงไทย', branch: 'สาขาแจ้งวัฒนะ', date: '2026-07-01', payee: 'บจก. ไอที โซลูชั่น', amount: 96300, remitBatch: 'RM-2569-0079', remitAt: '2026-07-02',
      status: 'void', voidFrom: 'remit', voidMode: 'reissue', voidAt: '2026-07-05', voidReason: '010 ลายมือชื่อผู้สั่งจ่ายไม่เหมือนตัวอย่างที่ให้ไว้', reissuedBy: '06700134', printed: true },
    { chequeNo: '06700134', bank: 'ธนาคารกรุงไทย', branch: 'สาขาแจ้งวัฒนะ', date: '2026-07-05', payee: 'บจก. ไอที โซลูชั่น', amount: 96300, status: 'cleared', reissueOf: '06700128', printed: true },
    { chequeNo: '02055029', bank: 'ธนาคารออมสิน', branch: 'สาขาบางเขน', date: '2026-07-02', payee: 'นายอนุชา สุขสวัสดิ์', amount: 50000, remitBatch: 'RM-2569-0080', remitAt: '2026-07-03',
      status: 'void', voidFrom: 'remit', voidMode: 'reissue', voidAt: '2026-07-08', voidReason: '999 อื่นๆ: ผู้รับเงินแจ้งชื่อสะกดผิด', reissuedBy: '02055035', printed: true },
    { chequeNo: '02055035', bank: 'ธนาคารออมสิน', branch: 'สาขาบางเขน', date: '2026-07-08', payee: 'นายอนุชา สุขสวัสดิ์', amount: 50000, status: 'remitted', remitAt: '2026-07-09', remitBatch: 'RM-2569-0083', reissueOf: '02055029', printed: true },
  ];
}
// ยกเลิกนำส่งเช็ค — เช็คที่นำส่ง/ส่งให้ผู้รับแล้วแต่ถูกตีกลับ (เช่น ส่งเลขผิด)
//   ปุ่มเดียว [ยกเลิกนำส่ง] → ป๊อปอัป: เหตุผล + เช็คใบใหม่ → ยกเลิกใบเดิม + ออกเลขใหม่ทันที → ตัวอย่าง/พิมพ์
function ChequeCancelRemitPage({ onToast }) {
  const audit = ciUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  if (typeof useBreadcrumb === 'function') useBreadcrumb([{ label: 'จัดการเช็ค' }, { label: 'ยกเลิกนำส่งเช็ค', current: true }], []);
  const [ver, setVer] = ciUseState(0);
  const all = ciUseMemo(() => window.chqRegLoad().filter(r => r.status === 'remitted' || (r.status === 'void' && r.voidFrom === 'remit')), [ver]);
  const remitDate = (r) => r.remitAt || r.date || '';
  const dates = all.map(remitDate).filter(Boolean).sort();
  const blank = { from: dates[0] || '', to: dates[dates.length - 1] || '', acct: '', q: '', view: 'active' };
  const [f, setF] = ciUseState(blank);
  const [qf, setQf] = ciUseState(blank);
  const [ask, setAsk] = ciUseState(null);
  const [printNos, setPrintNos] = ciUseState(null);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const accts = ciAccounts();
  const acctOf = (id) => accts.find(a => a.id === id);
  const matchAcct = (r, a) => !a || r.accountId === a.id || (r.acctNo && r.acctNo === a.acctNo) || (!r.accountId && !r.acctNo && r.bank && ciAcctBank(a).indexOf(r.bank.replace('ธนาคาร', '').trim()) >= 0);
  const isVoid = qf.view === 'void';
  const kw = qf.q.trim().toLowerCase();
  const shown = all.filter(r => (isVoid ? r.status === 'void' : r.status === 'remitted')
    && (!qf.from || remitDate(r) >= qf.from) && (!qf.to || remitDate(r) <= qf.to)
    && matchAcct(r, acctOf(qf.acct))
    && (!kw || [r.chequeNo, r.payee].some(v => String(v || '').toLowerCase().includes(kw))));
  const doSearch = () => setQf(f);
  const doReset = () => { setF(blank); setQf(blank); };
  const doConfirm = (rec, reason, nw) => {
    const newNo = ciDoCancel('reissue', rec, reason, nw, audit);
    // ทำเครื่องหมายว่าใบเดิมยกเลิกจากเมนูนี้ (แสดงในประวัติของหน้านี้)
    const reg = window.chqRegLoad();
    const i = reg.findIndex(r => r.chequeNo === rec.chequeNo && r.status === 'void' && r.reissuedBy === newNo);
    if (i >= 0) { reg[i] = { ...reg[i], voidFrom: 'remit' }; window.chqRegSave(reg); }
    setAsk(null); setVer(v => v + 1);
    onToast && onToast(`ยกเลิกนำส่งเช็ค ${rec.chequeNo} และออกใบใหม่ ${newNo} แล้ว`);
    if (window.ChequeReprintModal) setPrintNos([newNo]);
  };
  const DateIn = ({ v, onChange }) => window.ThaiDateField
    ? <window.ThaiDateField value={v} onChange={onChange} />
    : <ErpDate value={v} onChange={(v) => ((e) => onChange(e.target.value))({ target: { value: v } })} style={{ height: 32 }} className="cfg-input" />;

  return (
    <div data-screen-label="ยกเลิกนำส่งเช็ค">
      <div className="page-actions">
        <div style={{ flex: '1 1 320px', minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ยกเลิกนำส่งเช็ค</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>เช็คที่นำส่งให้ผู้รับแล้วแต่ถูกตีกลับ (เช่น ส่งเลขผิด) — ยกเลิกใบเดิมและออกเช็คเลขใหม่แทน</div>
        </div>
      </div>

      <div className="search-card">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, alignItems: 'center' }}>
          <div className="dep-input" style={{ width: '100%', minWidth: 0, height: 32, marginTop: 0, boxSizing: 'border-box', background: '#fff' }}>
            <Icon name="search" size={14} />
            <input value={f.q} placeholder="เลขที่เช็ค / ผู้รับเงิน" onChange={(e) => set('q', e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }} title="วันที่นำส่ง">
            <div style={{ flex: 1, minWidth: 0 }}><DateIn v={f.from} onChange={(v) => set('from', v)} /></div>
            <span className="muted">–</span>
            <div style={{ flex: 1, minWidth: 0 }}><DateIn v={f.to} onChange={(v) => set('to', v)} /></div>
          </div>
          <select className="filter-select" aria-label="บัญชีที่นำส่งเช็ค" style={{ width: '100%' }} value={f.acct} onChange={(e) => set('acct', e.target.value)}>
            <option value="">ทุกบัญชีที่นำส่งเช็ค</option>{accts.map(a => <option key={a.id} value={a.id}>{ciAcctLabel(a)}</option>)}
          </select>
          <select className="filter-select" aria-label="สถานะ" style={{ width: '100%' }} value={f.view} onChange={(e) => set('view', e.target.value)}>
            <option value="active">นำส่งแล้ว</option>
            <option value="void">ยกเลิกแล้ว (ดูประวัติ)</option>
          </select>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn primary pa-tb-btn" onClick={doSearch}>ค้นหา</button>
            <button className="btn pa-tb-btn" onClick={doReset}>รีเซ็ต</button>
          </div>
        </div>
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="section-head" style={{ marginBottom: 12 }}>
          <span className="head-bar" /><h3>{isVoid ? 'เช็คที่ยกเลิกนำส่งแล้ว' : 'เช็คที่นำส่งแล้ว'}</h3>
          <span className="spacer" style={{ flex: 1 }} />
          <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>{shown.length} รายการ · รวม {fmt.money(shown.reduce((a, r) => a + (Number(r.amount) || 0), 0), 2)} บาท</span>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1000 }}>
            <thead><tr>
              <th style={{ width: 100 }}>เลขที่เช็ค</th>
              <th className="center" style={{ width: 105 }}>วันที่หน้าเช็ค</th>
              <th className="center" style={{ width: 105 }}>วันที่นำส่ง</th>
              <th style={{ width: 140 }}>ธนาคาร / สาขา</th>
              <th style={{ minWidth: 200 }}>ผู้รับเงิน</th>
              <th style={{ width: 110 }}>อ้างอิง</th>
              <th className="right" style={{ width: 130 }}>จำนวนเงิน</th>
              <th className="center" style={{ width: 70 }}>ประวัติ</th>
              {isVoid ? <th style={{ width: 210 }}>เหตุผล / ใบใหม่</th> : <th className="center" style={{ width: 130 }}>จัดการ</th>}
            </tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={9} className="center muted" style={{ padding: '32px 12px' }}>ไม่พบข้อมูล</td></tr>}
              {shown.map(r => {
                const refs = r.refs || [];
                return (
                  <tr key={r.chequeNo + (r.createdAt || '') + r.status}>
                    <td className="mono"><b>{r.chequeNo}</b></td>
                    <td className="center mono">{fmt.date(r.date)}</td>
                    <td className="center mono">{r.remitAt ? fmt.date(r.remitAt) : <span className="muted">—</span>}</td>
                    <td style={{ fontSize: 12 }}>{r.bank || '—'}{r.branch ? <div className="muted" style={{ fontSize: 11 }}>{r.branch}</div> : null}</td>
                    <td>{r.payee}</td>
                    <td className="mono" style={{ fontSize: 11 }} title={refs.join(', ')}>{refs.length ? refs[0] + (refs.length > 1 ? ' +' + (refs.length - 1) : '') : (r.remitBatch || <span className="muted">—</span>)}</td>
                    <td className="right mono">{fmt.money(r.amount, 2)}</td>
                    <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติเช็ค" module={['การเงิน — ออกเช็ค', 'การเงิน — ออกเช็ค (cbt)', 'การเงิน — ยกเลิกเช็ค', 'การเงิน — เปลี่ยนสถานะเช็ค', 'การเงิน — ยกเลิกนำส่งเช็ค']} code={r.chequeNo} name={r.payee} match={[r.chequeNo]} smp={'ออกเช็คเลขที่ ' + r.chequeNo} />}</td>
                    {isVoid
                      ? <td style={{ fontSize: 12 }}>{r.voidReason || '—'}<div className="muted" style={{ fontSize: 11 }}>{r.reissuedBy ? 'ออกแทนด้วย ' + r.reissuedBy : ''}{r.voidAt ? ' · ' + fmt.date(r.voidAt) : ''}</div></td>
                      : <td className="center"><button className="btn sm" style={{ color: 'var(--danger, #cf1322)', borderColor: '#ffa39e' }} onClick={() => setAsk(r)}><Icon name="close" size={13} /> ยกเลิกนำส่ง</button></td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> ยกเลิกนำส่ง = เช็คใบเดิมใช้ไม่ได้อีก และออกเช็คเลขใหม่แทน (ยอดเดิม) · ใบใหม่รอพิมพ์และนำส่งรอบใหม่ · บันทึกในประวัติการใช้งาน (Audit Log)</div>

      {ask && <CiCancelAskModal key={ask.chequeNo} mode="reissue" list={[{ ...ask, printed: true }]} onClose={() => setAsk(null)}
                                title={'ยกเลิกนำส่งเช็ค ' + ask.chequeNo}
                                effect="เช็คใบนี้จะถูกยกเลิก (ใช้ไม่ได้อีก) และออกเช็คใบใหม่แทน — จากนั้นแสดงตัวอย่างให้พิมพ์ แล้วนำส่งรอบใหม่"
                                okLabel="ยืนยันยกเลิกและออกใบใหม่"
                                onOk={(reason, nw) => doConfirm(ask, reason, nw)} />}
      {printNos && window.ChequeReprintModal && <window.ChequeReprintModal onToast={onToast} initialNos={printNos} onClose={() => { setPrintNos(null); setVer(v => v + 1); }} />}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้า: เปลี่ยนสถานะเช็ค
// ════════════════════════════════════════════════════════════════════
function ci_statusSeed0() {
  return [
    { chequeNo: '06700143', bank: 'ธนาคารกรุงไทย', date: '2026-07-23', payee: 'นายสมชาย ใจดี รักษ์ออม', amount: 125000, status: 'transit' },
    { chequeNo: '06700144', bank: 'ธนาคารกรุงไทย', date: '2026-07-23', payee: 'บจก. ไอที โซลูชั่น', amount: 128400, status: 'onhand' },
    { chequeNo: '02055041', bank: 'ธนาคารออมสิน', date: '2026-07-21', payee: 'บจก. รักษาความปลอดภัย ไทยซีเคียว', amount: 86400, status: 'remitted' },
    { chequeNo: '06700140', bank: 'ธนาคารกรุงไทย', date: '2026-07-20', payee: 'การไฟฟ้าฝ่ายผลิตแห่งประเทศไทย', amount: 25050000, status: 'cleared' },
  ];
}
// ════════════════════════════════════════════════════════════════════
//  หน้า: เปลี่ยนสถานะเช็ค — ตามระบบเดิม (กรองตามวันที่เช็ค → เปลี่ยนสถานะทีละใบ)
//  · สถานะ 4 ค่า: ระหว่างทาง / ในมือ / นำส่งแล้ว / ขึ้นเงินแล้ว (ยกเลิก → ทำที่เมนูยกเลิกเช็คเท่านั้น)
//  · แท็บนับ ทั้งหมด / ค้างดำเนินการ (ยังไม่ขึ้นเงิน) / ขึ้นเงินแล้ว ตามช่วงวันที่ที่เลือก
//  · เปลี่ยนสถานะ → popup ยืนยัน + วันที่ (นำส่ง/ขึ้นเงิน) · บันทึกวันทำรายการ + ผู้ทำรายการ
// ════════════════════════════════════════════════════════════════════
const CI_ST_EDIT = CI_STATUSES.filter(s => s.code !== 'void');
const ciUserName = () => (window.depOpsUser ? window.depOpsUser() : '') || window.LC_USER || 'มนตรี ศรีสุข';
const ciMonthRange = (iso) => {
  const d = String(iso || ciToday()).slice(0, 7);
  const [y, m] = d.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: d + '-01', to: d + '-' + String(last).padStart(2, '0') };
};
function ChequeStatusPage({ onToast }) {
  const audit = ciUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  if (typeof useBreadcrumb === 'function') useBreadcrumb([{ label: 'จัดการเช็ค' }, { label: 'เปลี่ยนสถานะเช็ค', current: true }], []);
  const [rows, setRows] = ciUseState(ci_statusSeed);
  // ช่วงตั้งต้น = เดือนปัจจุบัน (ถ้าเดือนนี้ไม่มีเช็ค → เดือนของเช็คล่าสุด)
  const blank = ciUseMemo(() => {
    let rg = ciMonthRange(ciToday());
    if (!rows.some(r => r.date >= rg.from && r.date <= rg.to)) {
      const last = rows.map(r => r.date).filter(Boolean).sort().pop();
      if (last) rg = ciMonthRange(last);
    }
    return { q: '', bank: '', ...rg };
  }, []);
  const [f, setF] = ciUseState(blank);
  const [qf, setQf] = ciUseState(blank);
  const [tab, setTab] = ciUseState('all');      // all | pending | cleared
  const [ask, setAsk] = ciUseState(null);       // { rec, next, date }
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const doSearch = () => setQf(f);
  const doReset = () => { setF(blank); setQf(blank); setTab('all'); };
  const banks = [...new Set(rows.map(r => r.bank).filter(Boolean))];
  const kw = qf.q.trim().toLowerCase();
  const base = rows.filter(r => (!qf.from || r.date >= qf.from) && (!qf.to || r.date <= qf.to)
    && (!qf.bank || r.bank === qf.bank)
    && (!kw || [r.chequeNo, r.payee].some(v => String(v || '').toLowerCase().includes(kw))));
  const cnt = { all: base.length, pending: base.filter(r => r.status !== 'cleared').length, cleared: base.filter(r => r.status === 'cleared').length };
  const shown = base.filter(r => tab === 'all' || (tab === 'cleared' ? r.status === 'cleared' : r.status !== 'cleared'));
  const TABS = [{ v: 'all', l: 'ทั้งหมด' }, { v: 'pending', l: 'ค้างดำเนินการ' }, { v: 'cleared', l: 'ขึ้นเงินแล้ว' }];
  const dateLabel = (next) => next === 'remitted' ? 'วันที่นำส่ง' : next === 'cleared' ? 'วันที่ขึ้นเงิน' : 'วันที่ทำรายการ';

  const doChange = () => {
    const { rec, next, date } = ask;
    const by = ciUserName();
    const patch = { status: next, statusAt: date, statusBy: by,
      ...(next === 'remitted' ? { remitAt: date } : {}), ...(next === 'cleared' ? { clearedAt: date } : {}) };
    ciRegPatch([rec.chequeNo], patch);
    setRows(rs => rs.map(r => r.chequeNo === rec.chequeNo ? { ...r, ...patch } : r));
    audit.log && audit.log({ action: 'update', module: 'การเงิน — เปลี่ยนสถานะเช็ค', target: `เช็ค ${rec.chequeNo}`,
      summary: `เปลี่ยนสถานะเป็น ${CI_STATUS_MAP[next].label} (${dateLabel(next)} ${fmt.date(date)})`,
      changes: [{ field: 'สถานะ', before: (CI_STATUS_MAP[rec.status] || {}).label || rec.status, after: CI_STATUS_MAP[next].label }] });
    setAsk(null);
    onToast && onToast(`เปลี่ยนสถานะเช็ค ${rec.chequeNo} เป็น “${CI_STATUS_MAP[next].label}” แล้ว`);
  };
  const DateIn = ({ v, onChange }) => window.ThaiDateField
    ? <window.ThaiDateField value={v} onChange={onChange} />
    : <ErpDate value={v} onChange={(v) => ((e) => onChange(e.target.value))({ target: { value: v } })} style={{ height: 32 }} className="cfg-input" />;

  return (
    <div data-screen-label="เปลี่ยนสถานะเช็ค">
      <div className="page-actions">
        <div><h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>เปลี่ยนสถานะเช็ค</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>เลือกช่วงวันที่เช็ค แล้วปรับสถานะทีละใบ — ระหว่างทาง → ในมือ → นำส่งแล้ว → ขึ้นเงินแล้ว (การยกเลิกเช็คทำที่เมนูยกเลิกเช็ค)</div></div>
      </div>

      <div className="search-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="dep-input" style={{ flex: '0 1 340px', minWidth: 300, height: 32, marginTop: 0, boxSizing: 'border-box', background: '#fff', borderRadius: 2 }}>
            <Icon name="search" size={14} />
            <input value={f.q} placeholder="เลขที่เช็ค / ผู้รับเงิน" onChange={(e) => set('q', e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }} />
          </div>
          <span className="muted" style={{ fontSize: 12, marginLeft: 4 }}>วันที่เช็ค</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: '0 1 340px', minWidth: 280 }}>
            <div style={{ flex: 1, minWidth: 0 }}><DateIn v={f.from} onChange={(v) => set('from', v)} /></div>
            <span className="muted">–</span>
            <div style={{ flex: 1, minWidth: 0 }}><DateIn v={f.to} onChange={(v) => set('to', v)} /></div>
          </div>
          <select className="filter-select" aria-label="ธนาคาร" style={{ width: 200, height: 32, borderRadius: 2 }} value={f.bank} onChange={(e) => set('bank', e.target.value)}>
            <option value="">ทุกธนาคาร</option>{banks.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <button className="btn primary pa-tb-btn" onClick={doSearch}>ค้นหา</button>
          <button className="btn pa-tb-btn" onClick={doReset}>รีเซ็ต</button>
        </div>
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="section-head" style={{ marginBottom: 10 }}><span className="head-bar" /><h3>รายการเช็ค</h3>
          <span className="spacer" style={{ flex: 1 }} />
          <span className="muted" style={{ fontSize: 12 }}>วันที่เช็ค {qf.from ? fmt.date(qf.from) : '—'} – {qf.to ? fmt.date(qf.to) : '—'}</span>
        </div>
        <div className="pc-tabs" style={{ marginBottom: 12 }}>
          {TABS.map(t => (
            <button key={t.v} className={'pc-tab' + (tab === t.v ? ' active' : '')} onClick={() => setTab(t.v)}>
              {t.l} <span className="pc-tab-count">{cnt[t.v]}</span>
            </button>
          ))}
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1100 }}>
            <thead><tr>
              <th className="center" style={{ width: 56 }}>ลำดับ</th>
              <th style={{ width: 110 }}>เลขที่เช็ค</th>
              <th className="center" style={{ width: 110 }}>วันที่หน้าเช็ค</th>
              <th style={{ width: 150 }}>ธนาคาร</th>
              <th style={{ minWidth: 200 }}>สั่งจ่าย</th>
              <th className="right" style={{ width: 130 }}>จำนวนเงิน</th>
              <th style={{ width: 185 }}>สถานะเช็ค</th>
              <th className="center" style={{ width: 110 }}>วันทำรายการ</th>
              <th style={{ width: 140 }}>ผู้ทำรายการ</th>
            </tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan="9" className="center muted" style={{ padding: '32px 12px' }}>ไม่พบเช็คในช่วงวันที่ที่เลือก</td></tr>}
              {shown.map((r, i) => (
                <tr key={r.chequeNo}>
                  <td className="center mono">{i + 1}</td>
                  <td className="mono"><b>{r.chequeNo}</b></td>
                  <td className="center mono" style={{ fontSize: 12 }}>{fmt.date(r.date)}</td>
                  <td style={{ fontSize: 12 }}>{r.bank}{r.branch ? <div className="muted" style={{ fontSize: 11 }}>{r.branch}</div> : null}</td>
                  <td>{r.payee}</td>
                  <td className="right mono">{fmt.money(r.amount, 2)}</td>
                  <td>
                    <select className="cfg-input" style={{ height: 32, minHeight: 32, boxSizing: 'border-box' }} value={r.status}
                            onChange={(e) => { const next = e.target.value; if (next !== r.status) setAsk({ rec: r, next, date: ciToday() }); }}>
                      {CI_ST_EDIT.map(s => <option key={s.code} value={s.code}>{s.label}</option>)}
                    </select>
                  </td>
                  <td className="center mono" style={{ fontSize: 12 }}>{r.statusAt ? fmt.date(r.statusAt) : '—'}</td>
                  <td style={{ fontSize: 12 }}>{r.statusBy || <span className="muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> “ค้างดำเนินการ” = เช็คที่ยังไม่ขึ้นเงิน · เช็คที่นำส่งแล้วจะแสดงในเมนูยกเลิกนำส่งเช็ค · การเปลี่ยนสถานะบันทึกในประวัติการใช้งาน (Audit Log)</div>

      {ask && (
        <>
          <div className="modal-backdrop" onClick={() => setAsk(null)} />
          <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 480, maxWidth: '94vw' }}>
            <div className="modal-head">
              <div className="gc-modal-ico"><Icon name="refresh" /></div>
              <div style={{ minWidth: 0 }}>
                <h2>ยืนยันเปลี่ยนสถานะเช็ค</h2>
                <div className="muted" style={{ fontSize: 11 }}>เช็ค {ask.rec.chequeNo} · {fmt.money(ask.rec.amount, 2)} บาท</div>
              </div>
              <button className="close-btn" onClick={() => setAsk(null)} aria-label="ปิด"><Icon name="close" /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '6px 12px', fontSize: 13, marginBottom: 14 }}>
                <span className="muted">สั่งจ่าย</span><span>{ask.rec.payee}</span>
                <span className="muted">สถานะเดิม</span><span>{(CI_STATUS_MAP[ask.rec.status] || {}).label || ask.rec.status}</span>
                <span className="muted">สถานะใหม่</span><b>{CI_STATUS_MAP[ask.next].label}</b>
              </div>
              <div className="ap-field">
                <span className="ap-label">{dateLabel(ask.next)} <span className="cfg-required">*</span></span>
                <DateIn v={ask.date} onChange={(v) => setAsk(a => ({ ...a, date: v }))} />
              </div>
            </div>
            <div className="bp-save-bar" style={{ borderTop: '1px solid var(--divider, var(--border))', display: 'flex', gap: 8, padding: '12px 16px' }}>
              <span className="spacer" style={{ flex: 1 }} />
              <button className="btn" onClick={() => setAsk(null)}>ยกเลิก</button>
              <button className="btn primary" disabled={!ask.date} onClick={doChange}><Icon name="check" /> ยืนยันเปลี่ยนสถานะ</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้า: ยกเลิกเช็ค — ค้นหาเช็คที่ออกแล้วตามช่วงวันที่ / เลขเช็ค / ธนาคาร / สาขา
//  ติ๊กเลือก → ระบุเหตุผล (ค่าคงที่ “เหตุผลการยกเลิกเช็ค”) + วิธียกเลิก → ยืนยัน
// ════════════════════════════════════════════════════════════════════
const CI_CX_MODES = [{ v: 'void', l: 'ยกเลิกทิ้ง' }, { v: 'reissue', l: 'ยกเลิกเพื่อออกใหม่' }];
function ci_cancelSeed0() {
  return [
    { chequeNo: '10070837', bank: 'ธนาคารกรุงไทย', branch: 'สาขาแจ้งวัฒนะ', date: '2026-02-25', payee: 'บริษัท บัตรกรุงไทย จำกัด (มหาชน)', amount: 34186.25, status: 'onhand' },
    { chequeNo: '10070838', bank: 'ธนาคารกรุงไทย', branch: 'สาขาแจ้งวัฒนะ', date: '2026-02-25', payee: 'นายสรายุทธิ์ สมถะธัญกรณ์', amount: 132827.66, status: 'onhand' },
    { chequeNo: '06700144', bank: 'ธนาคารกรุงไทย', branch: 'สาขาหลักสี่', date: '2026-07-23', payee: 'บจก. ไอที โซลูชั่น', amount: 128400, status: 'onhand' },
    { chequeNo: '02055041', bank: 'ธนาคารออมสิน', branch: 'สาขาบางเขน', date: '2026-07-21', payee: 'บจก. รักษาความปลอดภัย ไทยซีเคียว', amount: 45000, status: 'onhand' },
    { chequeNo: '01200333', bank: 'ธนาคารกสิกรไทย', branch: 'สาขาแจ้งวัฒนะ', date: '2026-07-22', payee: 'นายสมชาย ใจดี รักษ์ออม', amount: 250000, status: 'onhand' },
  ];
}
function ciCancelReasons() {
  // ค่าคงที่การเงิน › เหตุผลการยกเลิกเช็คจ่าย (รหัส + ชื่อ เช่น "001 เงินในบัญชีไม่พอจ่าย")
  try { if (typeof gcLoad === 'function' && typeof ttCat === 'function' && ttCat('chqcancelpay')) { const l = gcLoad(ttCat('chqcancelpay')).filter(r => r.enabled !== false).map(r => (r.code ? r.code + ' ' : '') + r.name); if (l.length) return l; } } catch (e) {}
  return ['001 เงินในบัญชีไม่พอจ่าย', '002 โปรดติดต่อผู้สั่งจ่าย', '004 บัญชีปิดแล้ว', '999 อื่นๆ'];
}
// ยกเลิกเช็ค — ทีละใบ: ปุ่ม [ออกใหม่] / [ยกเลิกทิ้ง] ท้ายแถว → ป๊อปอัป → ยืนยัน
//   ออกใหม่จบในป๊อปอัป: เลือกเลขเช็คใหม่ + เหตุผล → ยกเลิกใบเดิม + ออกใบใหม่พร้อมกัน → เปิดตัวอย่างให้พิมพ์ (ปิดได้ = พิมพ์ภายหลัง)
//   ยกเลิกได้เฉพาะเช็คที่ยังไม่นำส่ง/ยังไม่ขึ้นเงิน (ระหว่างทาง · ในมือ) · ดูประวัติเช็คที่ยกเลิกแล้วได้ (ดูอย่างเดียว)
const CI_CX_INFO = {
  reissue: { l: 'ยกเลิกเพื่อออกใหม่', effect: 'ใบเดิมเปลี่ยนเป็น “ยกเลิก” และออกเช็คใบใหม่ทันที (ยอดเดิม · รายการต้นทางเดิม) — จากนั้นแสดงตัวอย่างให้พิมพ์ หรือพิมพ์ภายหลังจากปุ่ม “พิมพ์เช็ค / พิมพ์ซ้ำ”' },
  void:    { l: 'ยกเลิกทิ้ง', effect: 'ไม่ออกใบใหม่ — รายการต้นทาง (Slip / ใบสำคัญ) กลับไปรอออกเช็ค' },
  cancel:  { l: 'ยกเลิกเช็ค', effect: 'ยกเลิกใบนี้ — แถวจะเปลี่ยนเป็น “ยกเลิกแล้ว · รอออกใหม่” แล้วกดปุ่ม [ออกใหม่] ได้ทันทีหรือภายหลัง' },
  later:   { l: 'ออกเช็คใบใหม่', effect: 'ออกเช็คใบใหม่แทนใบที่ยกเลิกไว้ (ยอดเดิม · รายการต้นทางเดิม) — จากนั้นแสดงตัวอย่างให้พิมพ์ หรือพิมพ์ภายหลังจากปุ่ม “พิมพ์เช็ค / พิมพ์ซ้ำ”' },
};
// ใบที่ยกเลิกแล้วและรอออกใหม่ (ยังไม่ออกแทน · ไม่ได้ปิดงาน · รายการต้นทางยังไม่ถูกออกเช็คจากเมนูออกเช็ค)
const ciAwaitReissue = (r, used) => r.status === 'void' && r.voidFrom !== 'remit' && r.voidMode !== 'reissue' && !r.reissuedBy && !r.noReissue
  && !((r.refs || []).length && r.refs.every(x => used.has(x)));
const ciIsOther = (r) => /^(999\s|อื่น)/.test(String(r || '').trim()) || /^\d+\s+อื่น/.test(String(r || '').trim());
// เลขเช็คที่ใช้ออกใหม่ได้: ใบเดิมยังไม่พิมพ์ → ใช้เลขเดิมได้ · ตามด้วยใบว่างของเล่มเดิม → บัญชีเดิม → ทุกเล่ม
function ciReissueLeaves(old) {
  const out = [];
  if (!old.printed) out.push({ no: old.chequeNo, bookId: old.bookId || '', same: true });
  let free = old.bookId ? ciFreeLeaves(old.bookId) : [];
  if (!free.length && old.accountId) free = ciFreeLeaves().filter(l => ciAcctIdOfBook(ciBooks().find(b => b.id === l.bookId) || {}) === old.accountId);
  if (!free.length) free = ciFreeLeaves();
  free.filter(l => l.no !== old.chequeNo).slice(0, 30).forEach(l => out.push({ no: l.no, bookId: l.bookId }));
  return out;
}

function CiCancelAskModal({ mode, list, onClose, onOk, title, okLabel, effect }) {
  const reasons = ciCancelReasons();
  const [reason, setReason] = ciUseState('');
  const [note, setNote] = ciUseState('');
  const [reNow, setReNow] = ciUseState(false);        // mode 'cancel': ออกเช็คใบใหม่ทันที
  const isLater = mode === 'later';
  const isRe = mode === 'reissue' || isLater || (mode === 'cancel' && reNow);
  const needReason = !isLater;
  const old = list[0] || {};
  const leaves = ciUseMemo(() => (isRe ? ciReissueLeaves(old) : []), [isRe, old.chequeNo]);
  const [newNo, setNewNo] = ciUseState(() => (leaves[0] ? leaves[0].no : ''));
  React.useEffect(() => { if (isRe && !newNo && leaves[0]) setNewNo(leaves[0].no); }, [isRe, leaves]);
  const [newDate, setNewDate] = ciUseState(ciToday());
  const [newPayee, setNewPayee] = ciUseState(old.payee || '');
  const info = mode === 'cancel' && reNow ? { l: 'ยกเลิกเพื่อออกใหม่', effect: CI_CX_INFO.reissue.effect } : CI_CX_INFO[mode];
  const total = list.reduce((a, r) => a + (Number(r.amount) || 0), 0);
  const needNote = needReason && ciIsOther(reason);
  const ok = (!needReason || !!reason) && (!needNote || note.trim()) && (!isRe || (newNo && newPayee.trim() && newDate));
  const danger = mode === 'void' || (mode === 'cancel' && !reNow);
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 520, maxWidth: '94vw' }}>
        <div className="modal-head">
          <div className="gc-modal-ico" style={danger ? { background: 'var(--danger-50, #fff1f0)', color: 'var(--danger, #cf1322)' } : undefined}>
            <Icon name={danger ? 'close' : 'refresh'} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h2>{title || info.l}</h2>
            <div className="muted" style={{ fontSize: 11 }}>{list.length === 1 ? 'เช็ค ' + list[0].chequeNo : list.length + ' ใบ'} · {fmt.money(total, 2)} บาท</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '6px 12px', fontSize: 13, marginBottom: 14 }}>
            <span className="muted">เลขที่เช็ค</span><b className="mono" style={{ wordBreak: 'break-word' }}>{list.map(r => r.chequeNo).join(', ')}</b>
            {list.length === 1 && <><span className="muted">สั่งจ่าย</span><span>{list[0].payee}</span></>}
            <span className="muted">จำนวนเงินรวม</span><b className="mono">{fmt.money(total, 2)} บาท</b>
          </div>
          {needReason ? (
          <div className="ap-field">
            <span className="ap-label">เหตุผลการยกเลิก <span className="cfg-required">*</span></span>
            <select className="cfg-input" autoFocus value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">— เลือกเหตุผล —</option>
              {reasons.map(x => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>
          ) : (old.voidReason ? <div className="muted" style={{ fontSize: 12 }}>เหตุผลที่ยกเลิกไว้: {old.voidReason}{old.voidAt ? ' · ' + fmt.date(old.voidAt) : ''}</div> : null)}
          {isRe && (
            <div className="search-card" style={{ margin: '14px 0 0', padding: 12, background: 'var(--surface-2, #f7f9f8)' }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>เช็คใบใหม่</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                <div className="ap-field">
                  <span className="ap-label">เลขที่เช็คใหม่ <span className="cfg-required">*</span></span>
                  {leaves.length
                    ? <select className="cfg-input mono" value={newNo} onChange={(e) => setNewNo(e.target.value)}>
                        {leaves.map(l => <option key={l.no} value={l.no}>{l.no}{l.same ? ' (เลขเดิม)' : ''}</option>)}
                      </select>
                    : <input className="cfg-input mono" value={newNo} placeholder="ไม่มีใบว่าง — ระบุเลขเช็ค" onChange={(e) => setNewNo(e.target.value.trim())} />}
                </div>
                <div className="ap-field">
                  <span className="ap-label">วันที่หน้าเช็ค <span className="cfg-required">*</span></span>
                  {window.ThaiDateField ? <window.ThaiDateField value={newDate} onChange={setNewDate} />
                    : <ErpDate value={newDate} onChange={(v) => ((e) => setNewDate(e.target.value))({ target: { value: v } })} className="cfg-input" />}
                </div>
                <div className="ap-field" style={{ gridColumn: '1 / -1' }}>
                  <span className="ap-label">สั่งจ่าย <span className="cfg-required">*</span> <span className="muted" style={{ fontWeight: 400 }}>(แก้ได้กรณีชื่อผิด)</span></span>
                  <input className="cfg-input" value={newPayee} onChange={(e) => setNewPayee(e.target.value)} />
                </div>
                <div className="ap-field">
                  <span className="ap-label">จำนวนเงิน</span>
                  <div className="cfg-input mono" style={{ display: 'flex', alignItems: 'center', background: '#f5f5f5' }}>{fmt.money(old.amount, 2)}</div>
                </div>
                <div className="ap-field">
                  <span className="ap-label">ธนาคาร</span>
                  <div className="cfg-input" style={{ display: 'flex', alignItems: 'center', background: '#f5f5f5' }}>{old.bank || '—'}</div>
                </div>
              </div>
            </div>
          )}
          {needNote && (
            <div className="ap-field" style={{ marginTop: 10 }}>
              <span className="ap-label">ระบุเหตุผลอื่นๆ <span className="cfg-required">*</span></span>
              <input className="cfg-input" autoFocus value={note} maxLength={200} placeholder="พิมพ์เหตุผลการยกเลิกเช็ค" onChange={(e) => setNote(e.target.value)} />
            </div>
          )}
          <div className={danger ? 'dep-error' : 'dat-warn'} style={{ marginTop: 14 }}>
            <Icon name="info" size={13} /> {effect || info.effect}
          </div>
        </div>
        <div className="bp-save-bar" style={{ borderTop: '1px solid var(--divider, var(--border))', display: 'flex', gap: 8, padding: '12px 16px' }}>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>ยกเลิก</button>
          <button className={'btn ' + (danger ? 'primary danger' : 'primary')} disabled={!ok}
                  onClick={() => onOk(needNote ? reason + ': ' + note.trim() : reason,
                    isRe ? { no: newNo, bookId: (leaves.find(l => l.no === newNo) || {}).bookId || old.bookId || '', date: newDate, payee: newPayee.trim() } : null)}>
            <Icon name="check" /> {okLabel || (isLater ? 'ออกเช็คใบใหม่' : 'ยืนยัน' + info.l)}
          </button>
        </div>
      </div>
    </>
  );
}

// ยกเลิกเช็ค 1 ใบ (ใช้ร่วม: หน้ายกเลิกเช็ค · จ่ายเงินด้วยเช็ค) — คืนเลขเช็คใบใหม่เมื่อเป็น "ยกเลิกเพื่อออกใหม่"
function ciDoCancel(mode, rec, reason, nw, audit) {
  const re = mode === 'reissue';
  const by = window.depOpsUser ? window.depOpsUser() : '';
  // 1) ใบเดิม → ยกเลิก (ยังไม่พิมพ์ → คืนเลขให้ใช้ซ้ำได้) · ทำก่อนเพิ่มใบใหม่ (กรณีใช้เลขเดิม)
  ciRegPatch([rec.chequeNo], (r) => ({ status: 'void', prevStatus: r.status, voidAt: ciToday(), voidReason: reason,
    voidMode: re ? 'reissue' : 'void', releaseNo: re && !r.printed, reissuePending: false, ...(re ? { reissuedBy: nw.no } : {}) }));
  if (re) {
    // 2) ออกใบใหม่ทันที — ยอด/รายการต้นทางเดิม · ยังไม่พิมพ์
    const { printed, printedAt, printCount, voidAt, voidReason, voidMode, releaseNo, reissuePending, reissuedBy, prevStatus, clearDate, remitBatch, remitAt, ...base } = rec;
    const nr = { ...base, chequeNo: nw.no, bookId: nw.bookId, date: nw.date, payee: nw.payee, status: 'transit', printed: false,
      mode: 'reissue', reissueOf: rec.chequeNo, ...(nw.payee !== rec.payee ? { oldPayee: rec.payee } : {}), by, createdAt: new Date().toISOString() };
    window.chqRegSave([nr, ...window.chqRegLoad()]);
    audit && audit.log && audit.log({ action: 'create', module: 'การเงิน — ยกเลิกเช็ค', target: 'เช็ค ' + rec.chequeNo + ' → ' + nw.no,
      summary: 'ยกเลิกเพื่อออกใหม่ เช็ค ' + rec.chequeNo + ' → ออกใบใหม่ ' + nw.no + ' · ' + fmt.money(rec.amount, 2) + ' บาท · เหตุผล: ' + reason });
    return nw.no;
  }
  audit && audit.log && audit.log({ action: 'delete', module: 'การเงิน — ยกเลิกเช็ค', target: 'เช็ค ' + rec.chequeNo,
    summary: 'ยกเลิกทิ้ง เช็ค ' + rec.chequeNo + ' · ' + fmt.money(rec.amount, 2) + ' บาท · เหตุผล: ' + reason });
  return null;
}

// ออกใหม่ภายหลัง — ใบที่ยกเลิกไว้ (รอออกใหม่) → ออกเช็คใบใหม่ (ยอด/รายการต้นทางเดิม)
function ciDoReissueLater(rec, nw, audit) {
  const by = window.depOpsUser ? window.depOpsUser() : '';
  const reg = window.chqRegLoad().map(r => (r.chequeNo === rec.chequeNo && r.status === 'void' && !r.reissuedBy && (r.voidAt || '') === (rec.voidAt || ''))
    ? { ...r, reissuedBy: nw.no, reissueAt: ciToday() } : r);
  const { printed, printedAt, printCount, voidAt, voidReason, voidMode, releaseNo, reissuePending, reissuedBy, prevStatus, clearDate, remitBatch, remitAt, noReissue, statusAt, statusBy, ...base } = rec;
  const nr = { ...base, chequeNo: nw.no, bookId: nw.bookId, date: nw.date, payee: nw.payee, status: 'transit', printed: false,
    mode: 'reissue', reissueOf: rec.chequeNo, ...(nw.payee !== rec.payee ? { oldPayee: rec.payee } : {}), by, createdAt: new Date().toISOString() };
  window.chqRegSave([nr, ...reg]);
  audit && audit.log && audit.log({ action: 'create', module: 'การเงิน — ยกเลิกเช็ค', target: 'เช็ค ' + rec.chequeNo + ' → ' + nw.no,
    summary: 'ออกเช็คใบใหม่แทนใบที่ยกเลิก ' + rec.chequeNo + ' → ' + nw.no + ' · ' + fmt.money(rec.amount, 2) + ' บาท' });
  return nw.no;
}
function ciMarkNoReissue(rec, audit) {
  const by = window.depOpsUser ? window.depOpsUser() : '';
  const reg = window.chqRegLoad().map(r => (r.chequeNo === rec.chequeNo && r.status === 'void' && !r.reissuedBy && (r.voidAt || '') === (rec.voidAt || ''))
    ? { ...r, noReissue: true, noReissueAt: ciToday(), noReissueBy: by } : r);
  window.chqRegSave(reg);
  audit && audit.log && audit.log({ action: 'update', module: 'การเงิน — ยกเลิกเช็ค', target: 'เช็ค ' + rec.chequeNo,
    summary: 'ไม่ต้องออกเช็คใหม่แทนใบที่ยกเลิก ' + rec.chequeNo + ' · ' + fmt.money(rec.amount, 2) + ' บาท (ปิดงาน)' });
}

function ChequeCancelPage({ onToast }) {
  const audit = ciUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  if (typeof useBreadcrumb === 'function') useBreadcrumb([{ label: 'จัดการเช็ค' }, { label: 'ยกเลิกเช็ค', current: true }], []);
  const [ver, setVer] = ciUseState(0);
  // เช็คที่ยกเลิกได้ = ระหว่างทาง / ในมือ · รอออกใหม่ = ยกเลิกแล้วยังไม่ออกแทน · ยกเลิกแล้ว = ดูประวัติ
  const all = ciUseMemo(() => window.chqRegLoad().filter(r => r.status === 'onhand' || r.status === 'transit' || (r.status === 'void' && r.voidFrom !== 'remit')), [ver]);
  const used = ciUseMemo(() => ciUsedRefs(), [ver]);
  const allDates = all.map(r => r.date).filter(Boolean).sort();
  const blank = { q: '', from: allDates[0] || '', to: allDates[allDates.length - 1] || '', bank: '', branch: '', view: 'active' };
  const [f, setF] = ciUseState(blank);
  const [qf, setQf] = ciUseState(blank);
  const [ask, setAsk] = ciUseState(null);   // { mode: 'cancel' | 'later', rec }
  const [done, setDone] = ciUseState(null); // ยกเลิกสำเร็จ → ถามออกใหม่ตอนนี้
  const set = (k, v) => setF(p => ({ ...p, [k]: v, ...(k === 'bank' ? { branch: '' } : {}) }));
  const banks = [...new Set(all.map(r => r.bank).filter(Boolean))];
  const branches = [...new Set(all.filter(r => !f.bank || r.bank === f.bank).map(r => r.branch).filter(Boolean))];
  const isVoidView = qf.view === 'void';
  const isPendView = qf.view === 'pending';
  const kw = qf.q.trim().toLowerCase();
  const inView = (r, v) => v === 'all' ? true : v === 'void' ? r.status === 'void' : v === 'pending' ? ciAwaitReissue(r, used) : r.status !== 'void';
  const pendCount = all.filter(r => ciAwaitReissue(r, used)).length;
  const shown = all.filter(r => inView(r, qf.view)
    && (!qf.from || r.date >= qf.from) && (!qf.to || r.date <= qf.to)
    && (!qf.bank || r.bank === qf.bank) && (!qf.branch || r.branch === qf.branch)
    && (!kw || [r.chequeNo, r.payee].some(v => String(v || '').toLowerCase().includes(kw))));
  const doSearch = () => setQf(f);
  const doReset = () => { setF(blank); setQf(blank); };

  const [printNos, setPrintNos] = ciUseState(null);   // เปิดตัวอย่างพิมพ์เช็คใบใหม่หลังออกใหม่
  const doCancel = (mode, rec, reason, nw) => {
    if (mode === 'later') {
      const no = ciDoReissueLater(rec, nw, audit);
      setAsk(null); setVer(v => v + 1);
      onToast && onToast(`ออกเช็คใบใหม่ ${no} แทนใบที่ยกเลิก ${rec.chequeNo} แล้ว`);
      if (window.ChequeReprintModal) setPrintNos([no]);
      return;
    }
    if (mode === 'cancel') mode = nw ? 'reissue' : 'void';
    const newNo = ciDoCancel(mode, rec, reason, nw, audit);
    setAsk(null); setVer(v => v + 1);
    if (newNo) {
      onToast && onToast(`ยกเลิกเช็ค ${rec.chequeNo} และออกใบใหม่ ${newNo} แล้ว`);
      if (window.ChequeReprintModal) setPrintNos([newNo]);
      return;
    }
    setDone(window.chqRegLoad().find(r => r.chequeNo === rec.chequeNo && r.status === 'void' && !r.reissuedBy) || null);
  };

  const DateIn = ({ v, onChange }) => window.ThaiDateField
    ? <window.ThaiDateField value={v} onChange={onChange} />
    : <ErpDate value={v} onChange={(v) => ((e) => onChange(e.target.value))({ target: { value: v } })} style={{ height: 32 }} className="cfg-input" />;
  const fmtVoid = (r) => (r.voidMode === 'reissue' ? 'ยกเลิกเพื่อออกใหม่' : 'ยกเลิกทิ้ง');
  const voidState = (r) => r.reissuedBy ? 'ยกเลิกแล้ว · ออกใหม่เป็น ' + r.reissuedBy
    : r.noReissue ? 'ยกเลิกแล้ว · ไม่ต้องออกใหม่'
    : ciAwaitReissue(r, used) ? 'ยกเลิกแล้ว · รอออกใหม่' : 'ยกเลิกแล้ว · ออกใหม่จากเมนูออกเช็ค';
  const [noRe, setNoRe] = ciUseState(null);
  const doNoRe = () => { ciMarkNoReissue(noRe, audit); onToast && onToast('ปิดงานเช็ค ' + noRe.chequeNo + ' — ไม่ต้องออกใหม่'); setNoRe(null); setVer(v => v + 1); };

  return (
    <div data-screen-label="ยกเลิกเช็ค">
      <div className="page-actions">
        <div style={{ flex: '1 1 320px', minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ยกเลิกเช็ค</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ยกเลิกเช็คที่ยังไม่นำส่งธนาคาร (ระหว่างทาง / ในมือ) ทีละใบ — กด “ยกเลิกและออกใหม่” → ใส่เหตุผล + เช็คใบใหม่ → ยกเลิกใบเดิมและออกเลขใหม่ทันที แล้วแสดงตัวอย่างให้พิมพ์</div>
        </div>
      </div>

      <div className="search-card">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, alignItems: 'center' }}>
          <div className="dep-input" style={{ width: '100%', minWidth: 0, height: 32, marginTop: 0, boxSizing: 'border-box', background: '#fff' }}>
            <Icon name="search" size={14} />
            <input value={f.q} placeholder="เลขที่เช็ค / ผู้รับเงิน" onChange={(e) => set('q', e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <div style={{ flex: 1, minWidth: 0 }}><DateIn v={f.from} onChange={(v) => set('from', v)} /></div>
            <span className="muted">–</span>
            <div style={{ flex: 1, minWidth: 0 }}><DateIn v={f.to} onChange={(v) => set('to', v)} /></div>
          </div>
          <select className="filter-select" aria-label="ธนาคาร" style={{ width: '100%' }} value={f.bank} onChange={(e) => set('bank', e.target.value)}>
            <option value="">ทุกธนาคาร</option>{banks.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select className="filter-select" aria-label="สาขา" style={{ width: '100%' }} value={f.branch} onChange={(e) => set('branch', e.target.value)}>
            <option value="">ทุกสาขา</option>{branches.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select className="filter-select" aria-label="สถานะ" style={{ width: '100%' }} value={f.view} onChange={(e) => set('view', e.target.value)}>
            <option value="active">ยกเลิกได้</option>
            <option value="void">ยกเลิกแล้ว (ดูประวัติ){pendCount ? ' · รอออกใหม่ ' + pendCount : ''}</option>
          </select>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn primary pa-tb-btn" onClick={doSearch}>ค้นหา</button>
            <button className="btn pa-tb-btn" onClick={doReset}>รีเซ็ต</button>
          </div>
        </div>
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="section-head" style={{ marginBottom: 12 }}>
          <span className="head-bar" /><h3>{isVoidView ? 'เช็คที่ยกเลิกแล้ว' : 'เช็คที่ยกเลิกได้'}</h3>
          <span className="spacer" style={{ flex: 1 }} />
          <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>
            {shown.length + ' รายการ'}
          </span>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 960 }}>
            <thead><tr>
              <th style={{ width: 100 }}>เลขที่เช็ค</th>
              <th className="center" style={{ width: 105 }}>วันที่หน้าเช็ค</th>
              <th style={{ width: 140 }}>ธนาคาร</th>
              <th style={{ minWidth: 160 }}>สั่งจ่าย</th>
              <th style={{ width: 105 }}>อ้างอิง</th>
              <th className="right" style={{ width: 120 }}>จำนวนเงิน</th>
              <th style={{ width: 230 }}>สถานะ / เหตุผล</th>
              <th className="center" style={{ width: 105 }}>วันที่ยกเลิก</th>
              <th className="center" style={{ width: 70 }}>ประวัติ</th>
              <th className="center" style={{ width: 220 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={10} className="center muted" style={{ padding: '32px 12px' }}>ไม่พบข้อมูล</td></tr>}
              {shown.map((r, i) => {
                const refs = r.refs || [];
                return (
                  <tr key={r.chequeNo + (r.createdAt || '')}>
                    <td className="mono"><b>{r.chequeNo}</b></td>
                    <td className="center mono">{fmt.date(r.date)}</td>
                    <td style={{ fontSize: 12 }}>{r.bank}{r.branch ? <div className="muted" style={{ fontSize: 11 }}>{r.branch}</div> : null}</td>
                    <td>{r.payee}</td>
                    <td className="mono" style={{ fontSize: 11 }} title={refs.join(', ')}>{refs.length ? refs[0] + (refs.length > 1 ? ' +' + (refs.length - 1) : '') : <span className="muted">—</span>}</td>
                    <td className="right mono">{fmt.money(r.amount, 2)}</td>
                    {r.status === 'void'
                      ? <td style={{ fontSize: 12 }}><b style={{ fontWeight: 600, color: ciAwaitReissue(r, used) ? 'var(--warning-700, #ad6800)' : undefined }}>{voidState(r)}</b>
                          <div className="muted" style={{ fontSize: 11 }}>{r.voidReason || '—'}</div></td>
                      : <td style={{ fontSize: 12 }}>{(CI_STATUS_MAP[r.status] || {}).label || r.status}
                          <span style={{ marginLeft: 6 }}>{r.printed ? <span className="chip success">พิมพ์แล้ว</span> : <span className="chip">ยังไม่พิมพ์</span>}</span></td>}
                    <td className="center mono" style={{ fontSize: 12 }}>{r.status === 'void' && r.voidAt ? fmt.date(r.voidAt) : '—'}</td>
                    <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติเช็ค" module={['การเงิน — ออกเช็ค', 'การเงิน — ออกเช็ค (cbt)', 'การเงิน — ยกเลิกเช็ค', 'การเงิน — เปลี่ยนสถานะเช็ค', 'การเงิน — ยกเลิกนำส่งเช็ค']} code={r.chequeNo} name={r.payee} match={[r.chequeNo]} smp={'ออกเช็คเลขที่ ' + r.chequeNo} />}</td>
                    <td className="center" style={{ whiteSpace: 'nowrap' }}>
                      {r.status !== 'void' && (
                        <button className="btn sm" style={{ color: 'var(--danger, #cf1322)', borderColor: '#ffa39e' }} title="ยกเลิกใบนี้และออกเช็คใบใหม่ทันที (ยอดเดิม)"
                                onClick={() => setAsk({ mode: 'reissue', rec: r })}><Icon name="close" size={13} /> ยกเลิกและออกใหม่</button>
                      )}
                      {ciAwaitReissue(r, used) && <>
                        <button className="btn primary sm" title="ออกเช็คใบใหม่แทนใบที่ยกเลิก (ยอดเดิม)"
                                onClick={() => setAsk({ mode: 'later', rec: r })}><Icon name="refresh" size={13} /> ออกใหม่</button>
                      </>}
                      {r.status === 'void' && !ciAwaitReissue(r, used) && <span className="muted">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> เช็คที่นำส่งธนาคารแล้วหรือขึ้นเงินแล้วยกเลิกในหน้านี้ไม่ได้ · ทุกการยกเลิกบันทึกในประวัติการใช้งาน (Audit Log)</div>
      {ask && <CiCancelAskModal key={ask.mode + ask.rec.chequeNo} mode={ask.mode} list={[ask.rec]} onClose={() => setAsk(null)}
        title={ask.mode === 'reissue' ? 'ยกเลิกเช็ค ' + ask.rec.chequeNo : undefined}
        okLabel={ask.mode === 'reissue' ? 'ยืนยันยกเลิกและออกใหม่' : undefined}
        onOk={(reason, nw) => doCancel(ask.mode, ask.rec, reason, nw)} />}
      {done && window.DepStatusDialog && (
        <window.DepStatusDialog tone="confirm" icon="check" title="ยกเลิกเช็คสำเร็จ"
          desc={<>เช็ค <b className="mono">{done.chequeNo}</b> · {fmt.money(done.amount, 2)} บาท — สถานะ “ยกเลิกแล้ว · รอออกใหม่”<br />ต้องการออกเช็คใบใหม่ตอนนี้เลยหรือไม่?</>}
          cancelLabel="ปิด (ออกใหม่ภายหลัง)" okLabel="ออกใหม่ตอนนี้"
          onOk={() => { const d = done; setDone(null); setAsk({ mode: 'later', rec: d }); }} onClose={() => setDone(null)} />
      )}
      {noRe && (window.DepStatusDialog
        ? <window.DepStatusDialog tone="danger" title="ไม่ต้องออกเช็คใหม่?"
            desc={<>เช็ค <b className="mono">{noRe.chequeNo}</b> · {noRe.payee} · {fmt.money(noRe.amount, 2)} บาท จะปิดงาน ไม่ออกใบใหม่ และรายการต้นทางจะไม่กลับไปรอออกเช็ค</>}
            okLabel="ยืนยัน ไม่ต้องออกใหม่" onOk={doNoRe} onClose={() => setNoRe(null)} />
        : (window.confirm('ไม่ต้องออกเช็คใหม่แทนเช็ค ' + noRe.chequeNo + ' ?') ? (setTimeout(doNoRe, 0), null) : (setTimeout(() => setNoRe(null), 0), null)))}
      {printNos && window.ChequeReprintModal && <window.ChequeReprintModal onToast={onToast} initialNos={printNos} onClose={() => { setPrintNos(null); setVer(v => v + 1); }} />}
    </div>
  );
}
Object.assign(window, {
  ChequeMultiSlipPage, ChequeMultiSlipCbtPage, ChequeSplitPage,
  ChequePrintPage, ChequeCancelRemitPage, ChequeStatusPage, ChequeCancelPage,
  CiCancelAskModal, chqCancelDo: ciDoCancel, chqFreeLeaves: ciFreeLeaves,
  chqAccounts: ciAccounts, chqAcctBank: ciAcctBank, chqAcctOfBook: ciAcctOfBook, chqBooks: ciBooks, chqRegPatch: ciRegPatch, chqToday: ciToday,
});
