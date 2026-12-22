// ════════════════════════════════════════════════════════════════════
//  ระบบงานบัญชี — ค่าคงที่ : ตั้งค่าระบบบัญชี (Accounting System Settings)
//  หน้ารวมศูนย์สำหรับกำหนดข้อมูลพื้นฐานที่จำเป็นต่อระบบบัญชีทั้งหมด
//   Tab 1 ตั้งค่าข้อมูลองค์กร   — ข้อมูลสหกรณ์ + รอบปีบัญชี + ผู้มีอำนาจลงนาม
//   Tab 2 ตั้งค่างวดบัญชี       — ปีบัญชี / งวดรายเดือน / เปิด-ปิด-ล็อกงวด
//   Tab 3 ตั้งค่าภาษี           — WHT / VAT / ผังบัญชีภาษี
//   Tab 4 ตั้งค่าเลขที่เอกสาร   — รูปแบบเลขที่เอกสารแต่ละประเภท
// ════════════════════════════════════════════════════════════════════
const { useState: asUseState, useMemo: asUseMemo, useRef: asUseRef } = React;

// ─── ตัวเลือกผังบัญชีสำหรับผูกภาษี ───────────────────────────────────
const AS_GL_OPTS = [
  { v: '', l: '— เลือกบัญชี —' },
  { v: '110410', l: '110410 · ภาษีซื้อ (VAT ซื้อ)' },
  { v: '210310', l: '210310 · ภาษีขาย (VAT ขาย)' },
  { v: '210301', l: '210301 · ภาษีหัก ณ ที่จ่ายค้างจ่าย' },
  { v: '210305', l: '210305 · ภาษีมูลค่าเพิ่มค้างจ่าย' },
  { v: '110101', l: '110101 · เงินสด' },
];
const AS_GL_LABEL = (v) => (AS_GL_OPTS.find(o => o.v === v) || {}).l || v || '—';

// ─── ค่าตั้งต้น ──────────────────────────────────────────────────────
const AS_ORG_EXTRA_DEFAULTS = {
  fiscalType: 'calendar',                // calendar = 1 ม.ค.–31 ธ.ค.
  periodStart: '2026-01-01',
  periodEnd: '2026-12-31',
  signatories: [
    { id: 's1', name: 'นายประสงค์ ธีรกุล', position: 'ประธานกรรมการ', order: 1 },
    { id: 's2', name: 'นางสาวสุนิสา ทองแท้', position: 'ผู้จัดการสหกรณ์', order: 2 },
    { id: 's3', name: 'นางจันทร์เพ็ญ มาลี', position: 'ผู้จัดการฝ่ายบัญชี', order: 3 },
  ],
};

const AS_PERIOD_DEFAULTS = () => ({
  fiscalYear: 2569,
  requirePendingCheck: true,
  openRoles: ['ผู้จัดการฝ่ายบัญชี', 'ผู้จัดการสหกรณ์'],
  closeRoles: ['ผู้จัดการฝ่ายบัญชี'],
  // 12 งวดรายเดือน — open | closed | locked
  months: Array.from({ length: 12 }).map((_, i) => ({
    m: i + 1,
    status: i < 7 ? 'locked' : i < 8 ? 'closed' : i < 9 ? 'open' : 'pending',
    pending: i === 9 ? 4 : i === 10 ? 0 : 0,
  })),
});

const AS_TAX_DEFAULTS = () => ({
  vatEnabled: false,
  vatRate: 7,
  vatInputAcct: '110410',
  vatOutputAcct: '210310',
  whtAcct: '210301',
  whtTypes: [
    { id: 't1', code: 'WHT-3', name: 'ค่าจ้าง / ค่าบริการ', rate: 3, enabled: true },
    { id: 't2', code: 'WHT-5', name: 'ค่าเช่าอสังหาริมทรัพย์', rate: 5, enabled: true },
    { id: 't3', code: 'WHT-1', name: 'ดอกเบี้ยเงินฝาก', rate: 1, enabled: true },
    { id: 't4', code: 'WHT-2', name: 'เงินปันผล', rate: 10, enabled: false },
  ],
});

const AS_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" width="14" height="14" aria-hidden="true">'
  + '<path d="M3.5 6.5h17" /><path d="M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5" />'
  + '<path d="M5.8 6.5l.8 12.1A2 2 0 0 0 8.6 20.5h6.8a2 2 0 0 0 2-1.9l.8-12.1" />'
  + '<path d="M10 10.5v6M14 10.5v6" /></svg>';

if (!document.getElementById('as-trash-style')) {
  const st = document.createElement('style');
  st.id = 'as-trash-style';
  st.textContent = '[data-screen-label="หน้าตั้งค่าระบบบัญชี"] .bud-act.danger:hover { border-color: var(--border) !important; }'
    + '[data-screen-label="หน้าตั้งค่าระบบบัญชี"] .section-head > .head-bar, [data-screen-label="หน้า Map คู่บัญชี"] .section-head > .head-bar, [data-screen-label="หน้าสูตรกระดาษทำการงบกระแสเงินสด"] .section-head > .head-bar, [data-screen-label="หน้าตั้งค่างวดบัญชี"] .section-head > .head-bar, [data-screen-label="หน้าเชื่อมโยงระบบย่อย"] .section-head > .head-bar, [data-screen-label="หน้านำเข้าส่งออกข้อมูล"] .section-head > .head-bar { display: none !important; }';
  document.head.appendChild(st);
}

const AS_DOCNUM_DEFAULTS = () => ([
  { id: 'rv',  name: 'ใบสำคัญรับ',                 prefix: 'RV',  pattern: 'RV-{YY}{MM}-{####}', digits: 4, reset: 'month', current: 128 },
  { id: 'pv',  name: 'ใบสำคัญจ่าย',                prefix: 'PV',  pattern: 'PV-{YY}{MM}-{####}', digits: 4, reset: 'month', current: 342 },
  { id: 'jv',  name: 'ใบสำคัญทั่วไป',              prefix: 'JV',  pattern: 'JV-{YY}{MM}-{####}', digits: 4, reset: 'month', current: 76 },
  { id: 're',  name: 'ใบเสร็จรับเงิน',             prefix: 'RE',  pattern: 'RE-{YYYY}-{#####}',  digits: 5, reset: 'year',  current: 10245 },
  { id: 'inv', name: 'ใบแจ้งหนี้',                 prefix: 'INV', pattern: 'INV-{YY}{MM}-{####}',digits: 4, reset: 'month', current: 53 },
  { id: 'tax', name: 'ใบกำกับภาษี',               prefix: 'TX',  pattern: 'TX-{YYYY}-{#####}',  digits: 5, reset: 'year',  current: 880 },
  { id: 'adj', name: 'เอกสารปรับปรุงบัญชี',       prefix: 'ADJ', pattern: 'ADJ-{YY}{MM}-{###}', digits: 3, reset: 'month', current: 12 },
  { id: 'trf', name: 'เอกสารโอนเงินระหว่างบัญชี', prefix: 'TF',  pattern: 'TF-{YY}{MM}-{###}',  digits: 3, reset: 'month', current: 27 },
]);

// localStorage helpers
const asLoad = (key, def) => {
  try { const s = localStorage.getItem(key); if (s) return JSON.parse(s); } catch (e) {}
  return typeof def === 'function' ? def() : def;
};
const asSave = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} };

if (!document.getElementById('acct-del-style')) {
  const st = document.createElement('style');
  st.id = 'acct-del-style';
  st.textContent = '.acct-del-btn { width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; padding: 0; border: 1px solid var(--border, #d9d9d9); border-radius: 4px; background: #fff; color: var(--danger, #DC2626); cursor: pointer; transition: border-color .15s, background .15s; }'
    + '.acct-del-btn:hover { border-color: var(--danger, #DC2626); background: #FEF2F2; color: var(--danger, #DC2626); }';
  document.head.appendChild(st);
}

if (!document.getElementById('as-period-style')) {
  const st = document.createElement('style');
  st.id = 'as-period-style';
  st.textContent = '.as-stat-card { flex-direction: column; align-items: flex-start; gap: 8px; background: var(--surface-card, #fff); border: 1px solid var(--border); border-radius: 6px; padding: 12px 14px; min-width: 132px; }'
    + '.as-stat-card .as-stat-lab { font-size: 12.5px; font-weight: 600; color: var(--text); }'
    + '.as-stat-card .as-stat-val { display: flex; align-items: baseline; gap: 5px; }'
    + '.as-stat-card .as-stat-num { font-size: 22px; font-weight: 700; line-height: 1; margin: 0; }'
    + '.as-stat-card .as-stat-unit { font-size: 11.5px; color: var(--text-muted); }'
    + '.as-stat-card.is-active { background: #EAFEF2; border-color: rgba(35,116,80,.35); }'
    + '.as-stat-card.is-active .as-stat-lab, .as-stat-card.is-active .as-stat-num { color: #237450; }';
  document.head.appendChild(st);
}

const AS_MONTH_TH = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
const AS_PERIOD_TONE = { locked: 'neutral', closed: 'info', open: 'ok', pending: 'warn' };
const AS_PERIOD_LABEL = { locked: 'ล็อกแล้ว', closed: 'ปิดงวด', open: 'เปิดอยู่', pending: 'ยังไม่เปิด' };

// ─── ฟิลด์ฟอร์มแบบ label/value (ใช้เฉพาะหน้านี้) ──────────────────────
function AsField({ label, required, children, hint, full }) {
  return (
    <div className="as-field" style={full ? { gridColumn: '1 / -1' } : null}>
      <label className="cfg-label">{label}{required && <span className="cfg-required">*</span>}</label>
      <div className="cfg-input-wrap">
        {children}
        {hint && <div className="cfg-hint">{hint}</div>}
      </div>
    </div>
  );
}

function AsSectionHead({ title, sub }) {
  return (
    <div className="section-head">
      <span className="head-bar" />
      <h3>{title}</h3>
      {sub && <span className="muted" style={{ fontSize: 11 }}>{sub}</span>}
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   หน้าหลัก — วางแบบเดียวกับ “ข้อกำหนดระบบเงินฝาก”                 │
// │   ปุ่มแก้ไขบนหัว → ยกเลิก / บันทึก · แถบสถานะ · แท็บในการ์ด · 2 คอลัมน์ │
// ╰─────────────────────────────────────────────────────────────────╯
const AS_MON_SHORT = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const asBeDate = (s, withYear) => {
  const p = String(s || '').split('-');
  if (p.length < 3) return '—';
  return Number(p[2]) + ' ' + AS_MON_SHORT[Number(p[1]) - 1] + (withYear ? ' ' + p[0] : '');
};
// ปีบัญชีปัจจุบันจากค่าคงที่ “ปีบัญชี” — ปีที่ครอบวันนี้ (พ.ศ.) ถ้าไม่มีใช้ปีล่าสุด
const asCurrentFiscal = () => {
  const list = window.acctFiscalYears ? window.acctFiscalYears() : [];
  if (!list.length) return null;
  const d = new Date();
  const today = (d.getFullYear() + 543) + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return list.find(y => y.start <= today && today <= y.end) || list[0];
};
function AsVal({ v, mono }) {
  return <div className={"l2-val" + (mono ? ' mono' : '')}>{v || '—'}</div>;
}
function AsRow({ label, required, children, stack }) {
  return (
    <div className={"l2-row" + (stack ? ' stack' : '')}>
      <div className="l2-label">{label}{required && <span className="cfg-required">*</span>}</div>
      <div className="l2-ctrl">{children}</div>
    </div>
  );
}

// รายการค่าที่เปลี่ยน (ใช้ในหน้าต่างยืนยันก่อนบันทึก)
function asDiffAll(o0, o1, d0, d1) {
  const out = [];
  const short = (v) => { v = String(v || '').replace(/\s+/g, ' ').trim(); return v.length > 40 ? v.slice(0, 40) + '…' : v; };
  [['name', 'ชื่อสหกรณ์'], ['registrationNo', 'เลขทะเบียนสหกรณ์'], ['taxId', 'เลขประจำตัวผู้เสียภาษี'], ['address', 'ที่อยู่']].forEach(([k, l]) => {
    if ((o0[k] || '') !== (o1[k] || '')) out.push({ field: l, before: short(o0[k]), after: short(o1[k]) });
  });
  // ผู้มีอำนาจลงนาม — สรุปเป็นจำนวน เพิ่ม / แก้ไข / ลบ
  const s0 = o0.signatories || [], s1 = (o1.signatories || []).filter(x => (x.name || '').trim() || (x.position || '').trim());
  const add = s1.filter(x => !s0.some(y => y.id === x.id)).length;
  const del = s0.filter(y => !s1.some(x => x.id === y.id)).length;
  const upd = s1.filter(x => { const y = s0.find(z => z.id === x.id); return y && ((y.name || '') !== (x.name || '') || (y.position || '') !== (x.position || '')); }).length;
  const sigParts = [add && 'เพิ่ม ' + add, upd && 'แก้ไข ' + upd, del && 'ลบ ' + del].filter(Boolean);
  if (sigParts.length) out.push({ field: 'ผู้มีอำนาจลงนาม', before: '', after: sigParts.join(' · ') });
  // เลขที่เอกสาร — ต่อประเภทเอกสาร บอกเฉพาะส่วนที่แก้
  (d1 || []).forEach(r => {
    const p = (d0 || []).find(x => x.id === r.id) || {};
    const parts = [p.prefix !== r.prefix && 'คำนำหน้า', p.pattern !== r.pattern && 'รูปแบบ', p.reset !== r.reset && 'รีเซ็ตเลข'].filter(Boolean);
    if (parts.length) out.push({ field: r.name, before: '', after: 'แก้ไข' + parts.join(', ') });
  });
  return out;
}

function AccountingSettingsPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const loadOrg = () => {
    const base = asLoad('coop_info', () => ({ ...window.COOP_INFO_DEFAULTS }));
    return { ...window.COOP_INFO_DEFAULTS, ...AS_ORG_EXTRA_DEFAULTS, ...base };
  };
  const [tab, setTab] = asUseState('org');
  const [org, setOrg] = asUseState(loadOrg);
  const [docs, setDocs] = asUseState(() => asLoad('acct_docnum', AS_DOCNUM_DEFAULTS));
  const [editing, setEditing] = asUseState(false);
  const [dOrg, setDOrg] = asUseState(org);
  const [dDocs, setDDocs] = asUseState(docs);
  const [errors, setErrors] = asUseState({});
  const [askCancel, setAskCancel] = asUseState(false);
  const [askSave, setAskSave] = asUseState(null);

  const v = editing ? dOrg : org;
  const rows = (editing ? dDocs : docs).filter(r => ['rv', 'pv', 'jv', 'adj'].includes(r.id));
  const set = (k, val) => setDOrg(d => ({ ...d, [k]: val }));
  const digits = (s, n) => (s || '').replace(/\D/g, '').slice(0, n);
  const setRow = (id, k, val) => setDDocs(ds => ds.map(r => r.id === id ? { ...r, [k]: val } : r));
  const sigs = [...(v.signatories || [])].sort((a, b) => a.order - b.order);
  const addSig = () => set('signatories', [...(dOrg.signatories || []), { id: 's' + Date.now(), name: '', position: '', order: (dOrg.signatories || []).length + 1 }]);
  const setSig = (id, k, val) => set('signatories', (dOrg.signatories || []).map(s => s.id === id ? { ...s, [k]: val } : s));
  const delSig = (id) => set('signatories', (dOrg.signatories || []).filter(s => s.id !== id));

  const startEdit = () => { setDOrg(org); setDDocs(docs); setErrors({}); setEditing(true); };
  const cancel = () => { setErrors({}); setEditing(false); setAskCancel(false); };
  const isDirty = JSON.stringify(dOrg) !== JSON.stringify(org) || JSON.stringify(dDocs) !== JSON.stringify(docs);
  const askToCancel = () => { if (isDirty && window.DepDiscardConfirm) setAskCancel(true); else cancel(); };
  const save = () => {
    const e = {};
    if (!dOrg.name?.trim()) e.name = 'กรุณาระบุชื่อสหกรณ์';
    if (!/^\d{13}$/.test(dOrg.taxId || '')) e.taxId = 'เลขประจำตัวผู้เสียภาษีต้องเป็นตัวเลข 13 หลัก';
    if (!dOrg.address?.trim()) e.address = 'กรุณาระบุที่อยู่';
    setErrors(e);
    if (Object.keys(e).length) { setTab('org'); onToast && onToast('กรุณาตรวจสอบข้อมูลที่ยังไม่ถูกต้อง'); return; }
    setAskSave(asDiffAll(org, dOrg, docs, dDocs));
  };
  const doSave = () => {
    const changes = askSave || [];
    setAskSave(null);
    const finalOrg = { ...dOrg, signatories: (dOrg.signatories || []).filter(x => (x.name || '').trim() || (x.position || '').trim()) };
    setOrg(finalOrg); asSave('coop_info', finalOrg);
    setDocs(dDocs); asSave('acct_docnum', dDocs);
    setEditing(false);
    audit.log && audit.log({ action: 'update', module: 'บัญชี — ตั้งค่าระบบบัญชี', target: 'ข้อมูลองค์กร / เลขที่เอกสาร',
      summary: changes.length ? `แก้ไขการตั้งค่าระบบบัญชี (${changes.length} รายการ)` : 'บันทึกการตั้งค่าระบบบัญชี (ไม่มีการเปลี่ยนแปลง)', changes });
    if (window.depSuccess) window.depSuccess({ title: 'บันทึกการตั้งค่าระบบบัญชีเรียบร้อยแล้ว', desc: changes.length ? 'เปลี่ยนแปลง ' + changes.length + ' รายการ' : 'ไม่มีค่าที่เปลี่ยนแปลง' });
    else onToast && onToast('บันทึกการตั้งค่าระบบบัญชีเรียบร้อยแล้ว');
  };

  const fy = asCurrentFiscal();
  const err = (k) => errors[k] && <div className="cfg-error" style={{ textAlign: 'left' }}><Icon name="info" size={11} /> {errors[k]}</div>;
  const tabs = [['org', 'ข้อมูลองค์กร'], ['docnum', 'เลขที่เอกสาร']];

  return (
    <div data-screen-label="หน้าตั้งค่าระบบบัญชี" className="sc-page">
      <div className="page-actions dep-open-sticky" ref={window.acctStickyRef}>
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ตั้งค่าระบบบัญชี</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ข้อมูลองค์กร รอบปีบัญชี ผู้มีอำนาจลงนาม และรูปแบบเลขที่เอกสาร ที่ทุกเมนูในระบบบัญชีใช้ร่วมกัน</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flex: '0 0 auto' }}>
          <span data-eb-hist-slot="" style={{ display: 'none' }} />
          {!editing
            ? <button data-keep-top="" className="btn primary sm" onClick={startEdit}><Icon name="edit" /> แก้ไขการตั้งค่า</button>
            : <>
                <button data-keep-top="" className="btn sm" onClick={askToCancel}>ยกเลิก</button>
                <button data-keep-top="" className="btn primary sm" onClick={save}><Icon name="check" /> บันทึกการตั้งค่า</button>
              </>}
        </div>
      </div>

      <div className="lt-active-banner">
        <div className="lt-ab-ico"><Icon name="cog" /></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="lt-ab-label">การกำหนดค่าระดับระบบ (System Configuration)</div>
          <div className="lt-ab-name">ระบบบัญชี
            <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}> · ใช้พิมพ์หัวเอกสาร ใบเสร็จ ใบกำกับภาษี และรายงานทางบัญชี</span>
          </div>
        </div>
        {editing
          ? <span className="chip warning"><Icon name="edit" size={11} /> กำลังแก้ไข</span>
          : <span className="chip"><Icon name="info" size={11} /> โหมดดูอย่างเดียว</span>}
      </div>

      <div className="tabs-container sc-scroll" style={{ marginTop: 12, borderRadius: 'var(--radius-lg)' }}>
        <div className="sc-scroll-inner">
          <div className="tabs-bar">
            {tabs.map(([k, l]) => (
              <button key={k} className={"tab" + (tab === k ? ' active' : '')} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>

          {tab === 'org' && (
            <div className="l2-card" style={{ background: 'transparent', border: 0, borderRadius: 0, padding: 16 }}>
              <div className="l2-cols">
                <div className="l2-col">
                  <div className="l2-group">
                    <div className="l2-gh"><span className="l2-gh-t">ข้อมูลทั่วไปของสหกรณ์</span></div>
                    <AsRow label="ชื่อสหกรณ์" required stack={editing}>
                      {editing
                        ? <div style={{ width: '100%' }}><input className={"cfg-input" + (errors.name ? ' has-error' : '')} style={{ width: '100%' }} value={v.name || ''} onChange={e => set('name', e.target.value)} placeholder="ชื่อเต็มของสหกรณ์" />{err('name')}</div>
                        : <AsVal v={v.name} />}
                    </AsRow>
                    <AsRow label="เลขทะเบียนสหกรณ์">
                      {editing ? <input className="l2-input mono" value={v.registrationNo || ''} onChange={e => set('registrationNo', e.target.value)} placeholder="กพ.0123/2520" /> : <AsVal v={v.registrationNo} mono />}
                    </AsRow>
                    <AsRow label="เลขประจำตัวผู้เสียภาษี" required>
                      {editing
                        ? <div><input className={"l2-input mono" + (errors.taxId ? ' has-error' : '')} value={v.taxId || ''} inputMode="numeric" onChange={e => set('taxId', digits(e.target.value, 13))} placeholder="ตัวเลข 13 หลัก" />{err('taxId')}</div>
                        : <AsVal v={v.taxId} mono />}
                    </AsRow>
                    <AsRow label="ที่อยู่" required stack>
                      {editing
                        ? <div style={{ width: '100%' }}><textarea className={"cfg-input" + (errors.address ? ' has-error' : '')} rows={2} style={{ width: '100%', resize: 'vertical' }} value={v.address || ''} onChange={e => set('address', e.target.value)} placeholder="บ้านเลขที่ ถนน แขวง เขต จังหวัด รหัสไปรษณีย์" />{err('address')}</div>
                        : <div className="l2-val" style={{ whiteSpace: 'pre-wrap', textAlign: 'left', minHeight: 'auto' }}>{v.address || '—'}</div>}
                    </AsRow>
                  </div>
                  <div className="l2-group">
                    <div className="l2-gh"><span className="l2-gh-t">รอบปีบัญชี</span></div>
                    <div className="muted" style={{ fontSize: 11, padding: '0 0 6px', lineHeight: 1.4 }}>ดึงจากเมนู “ปีบัญชี” — แก้ไขที่เมนูนั้น</div>
                    <AsRow label="รอบปีบัญชี"><AsVal v={fy ? asBeDate(fy.start) + ' – ' + asBeDate(fy.end) : '—'} /></AsRow>
                    <AsRow label="ปีบัญชีปัจจุบัน"><AsVal v={fy ? fy.year + ' (' + asBeDate(fy.start, 1) + ' – ' + asBeDate(fy.end, 1) + ')' : '—'} /></AsRow>
                    <AsRow label="สถานะปีบัญชี">
                      {fy ? (fy.closed ? <span className="pill neutral">ปิดปีบัญชีแล้ว</span> : <span className="pill ok">ยังไม่ปิด</span>) : <AsVal v="—" />}
                    </AsRow>
                  </div>
                </div>
                <div className="l2-col">
                  <div className="l2-group">
                    <div className="l2-gh"><span className="l2-gh-t">ผู้มีอำนาจลงนาม</span></div>
                    <div className="table-wrap" style={{ marginTop: 6 }}>
                      <table className="tbl" style={{ minWidth: 0, width: '100%' }}>
                        <thead>
                          <tr>
                            <th className="center" style={{ width: 56 }}>ลำดับ</th>
                            <th>ชื่อ–สกุล</th>
                            <th>ตำแหน่ง</th>
                            {editing && <th className="center" style={{ width: 56 }}>ลบ</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {sigs.length === 0 && (
                            <tr><td colSpan={editing ? 4 : 3} className="center muted" style={{ padding: '16px 12px' }}>ยังไม่ได้กำหนดผู้มีอำนาจลงนาม</td></tr>
                          )}
                          {sigs.map((s, i) => (
                            <tr key={s.id}>
                              <td className="center mono">{i + 1}</td>
                              <td>{editing ? <input className="cfg-input" value={s.name} onChange={e => setSig(s.id, 'name', e.target.value)} placeholder="ชื่อ–สกุล" /> : (s.name || '—')}</td>
                              <td>{editing ? <input className="cfg-input" value={s.position} onChange={e => setSig(s.id, 'position', e.target.value)} placeholder="ตำแหน่ง" /> : (s.position || '—')}</td>
                              {editing && <td className="center"><button className="acct-del-btn" title="ลบ" onClick={() => delSig(s.id)} dangerouslySetInnerHTML={{ __html: AS_TRASH }} /></td>}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {editing && <button className="btn dashed sm" style={{ marginTop: 10 }} onClick={addSig}><Icon name="plus" /> เพิ่มผู้มีอำนาจลงนาม</button>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'docnum' && (
            <div className="l2-card" style={{ background: 'transparent', border: 0, borderRadius: 0, padding: 16 }}>
              <div className="l2-group">
                <div className="l2-gh"><span className="l2-gh-t">รูปแบบเลขที่เอกสาร</span></div>
                <div className="muted" style={{ fontSize: 11, padding: '0 0 6px', lineHeight: 1.4 }}>
                  ตัวแปร <span className="mono">{`{YYYY}`}</span> ปี พ.ศ. · <span className="mono">{`{YY}`}</span> ปี 2 หลัก · <span className="mono">{`{MM}`}</span> เดือน · <span className="mono">{`{####}`}</span> เลขรันนิ่ง
                </div>
                <div className="table-wrap" style={{ marginTop: 6 }}>
                  <table className="tbl" style={{ minWidth: 760 }}>
                    <thead>
                      <tr>
                        <th style={{ minWidth: 200 }}>ประเภทเอกสาร</th>
                        <th style={{ width: 110 }}>คำนำหน้า</th>
                        <th style={{ minWidth: 200 }}>รูปแบบ</th>
                        <th className="center" style={{ width: 130 }}>รีเซ็ตเลข</th>
                        <th className="center" style={{ width: 110 }}>เลขล่าสุด</th>
                        <th style={{ minWidth: 170 }}>ตัวอย่างถัดไป</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(d => (
                        <tr key={d.id}>
                          <td style={{ fontWeight: 600 }}>{d.name}</td>
                          <td>{editing ? <input className="cfg-input mono" style={{ width: 84 }} value={d.prefix} onChange={e => setRow(d.id, 'prefix', e.target.value)} /> : <span className="mono">{d.prefix}</span>}</td>
                          <td>{editing ? <input className="cfg-input mono" value={d.pattern} onChange={e => setRow(d.id, 'pattern', e.target.value)} /> : <span className="mono">{d.pattern}</span>}</td>
                          <td className="center">
                            {editing
                              ? <select className="cfg-input" value={d.reset} onChange={e => setRow(d.id, 'reset', e.target.value)}><option value="month">รายเดือน</option><option value="year">รายปี</option><option value="never">ต่อเนื่อง</option></select>
                              : <span className="chip">{AS_RESET_LABEL[d.reset]}</span>}
                          </td>
                          <td className="center mono">{d.current}</td>
                          <td><span className="pill ok mono">{asDocPreview(d)}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> ทุกการแก้ไขบันทึกใน Audit Log · ระบบออกเลขที่เอกสารถัดไปอัตโนมัติและรีเซ็ตเลขรันนิ่งตามรอบที่กำหนด
      </div>

      {askCancel && window.DepDiscardConfirm && <window.DepDiscardConfirm onKeep={() => setAskCancel(false)} onDiscard={cancel} />}
      {askSave && window.DepChangeConfirm && (
        <window.DepChangeConfirm title="บันทึกการเปลี่ยนแปลง?"
          changes={askSave} okLabel="ยืนยันบันทึก" onOk={doSave} onClose={() => setAskSave(null)} />
      )}
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   Tab 1 — ตั้งค่าข้อมูลองค์กร                                    │
// ╰─────────────────────────────────────────────────────────────────╯
function AsOrgTab({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const load = () => {
    const base = asLoad('coop_info', () => ({ ...window.COOP_INFO_DEFAULTS }));
    return { ...window.COOP_INFO_DEFAULTS, ...AS_ORG_EXTRA_DEFAULTS, ...base };
  };
  const [form, setForm] = asUseState(load);
  const [editing, setEditing] = asUseState(false);
  const [draft, setDraft] = asUseState(form);
  const [errors, setErrors] = asUseState({});

  const startEdit = () => { setDraft(form); setErrors({}); setEditing(true); };
  const cancelEdit = () => { setErrors({}); setEditing(false); };
  const set = (k, v) => setDraft(d => ({ ...d, [k]: v }));
  const digits = (v, n) => (v || '').replace(/\D/g, '').slice(0, n);

  const validate = (d) => {
    const e = {};
    if (!d.name?.trim()) e.name = 'กรุณาระบุชื่อสหกรณ์';
    if (!/^\d{13}$/.test(d.taxId || '')) e.taxId = 'เลขประจำตัวผู้เสียภาษีต้องเป็นตัวเลข 13 หลัก';
    if (!d.address?.trim()) e.address = 'กรุณาระบุที่อยู่';
    return e;
  };

  const save = () => {
    const e = validate(draft);
    setErrors(e);
    if (Object.keys(e).length) { onToast && onToast('กรุณาตรวจสอบข้อมูลที่ยังไม่ถูกต้อง'); return; }
    setForm(draft);
    asSave('coop_info', draft);
    setEditing(false);
    audit.log && audit.log({ action: 'update', module: 'บัญชี — ตั้งค่าระบบบัญชี', target: 'ข้อมูลองค์กร', summary: 'แก้ไขข้อมูลองค์กรของสหกรณ์' });
    onToast && onToast('บันทึกข้อมูลองค์กรเรียบร้อยแล้ว');
  };

  const v = editing ? draft : form;
  const sigs = [...(v.signatories || [])].sort((a, b) => a.order - b.order);
  const addSig = () => set('signatories', [...(draft.signatories || []), { id: 's' + Date.now(), name: '', position: '', order: (draft.signatories || []).length + 1 }]);
  const setSig = (id, k, val) => set('signatories', (draft.signatories || []).map(s => s.id === id ? { ...s, [k]: val } : s));
  const delSig = (id) => set('signatories', (draft.signatories || []).filter(s => s.id !== id));

  return (
    <div>
      <div className="as-tab-head">
        <div className="muted as-tab-desc">
          ย้ายมาจาก “ค่าคงที่ข้อมูลสหกรณ์” เดิม — ข้อมูลในแท็บนี้ใช้พิมพ์หัวเอกสาร ใบเสร็จ ใบกำกับภาษี และรายงานทางบัญชี
        </div>
        <span className="spacer" />
        {!editing ? (
          <button className="btn primary sm" onClick={startEdit}><Icon name="edit" /> แก้ไขข้อมูล</button>
        ) : (
          <>
            <button className="btn sm" onClick={cancelEdit}>ยกเลิก</button>
            <button className="btn primary sm" onClick={save}><Icon name="check" /> บันทึกข้อมูล</button>
          </>
        )}
      </div>

      <div className="search-card" style={{ padding: 22 }}>
        <div className="section">
          <AsSectionHead title="ข้อมูลทั่วไปของสหกรณ์" />
          <div className="as-grid2">
            <AsField label="ชื่อสหกรณ์" required full error={errors.name}>
              {editing
                ? <input className={"cfg-input" + (errors.name ? ' has-error' : '')} value={v.name || ''} onChange={e => set('name', e.target.value)} placeholder="ชื่อเต็มของสหกรณ์" />
                : <div className="cfg-display">{v.name || <span className="muted">—</span>}</div>}
              {errors.name && <div className="cfg-error"><Icon name="info" size={11} /> {errors.name}</div>}
            </AsField>
            <AsField label="เลขทะเบียนสหกรณ์">
              {editing
                ? <input className="cfg-input mono" value={v.registrationNo || ''} onChange={e => set('registrationNo', e.target.value)} placeholder="กพ.0123/2520" />
                : <div className="cfg-display mono">{v.registrationNo || <span className="muted">—</span>}</div>}
            </AsField>
            <AsField label="เลขประจำตัวผู้เสียภาษี" required>
              {editing
                ? <input className={"cfg-input mono" + (errors.taxId ? ' has-error' : '')} value={v.taxId || ''} inputMode="numeric" onChange={e => set('taxId', digits(e.target.value, 13))} placeholder="ตัวเลข 13 หลัก" />
                : <div className="cfg-display mono">{v.taxId || <span className="muted">—</span>}</div>}
              {errors.taxId && <div className="cfg-error"><Icon name="info" size={11} /> {errors.taxId}</div>}
            </AsField>
            <AsField label="ที่อยู่" required full>
              {editing
                ? <textarea className={"cfg-input" + (errors.address ? ' has-error' : '')} rows={2} value={v.address || ''} onChange={e => set('address', e.target.value)} placeholder="บ้านเลขที่ ถนน แขวง เขต จังหวัด รหัสไปรษณีย์" />
                : <div className="cfg-display">{v.address || <span className="muted">—</span>}</div>}
              {errors.address && <div className="cfg-error"><Icon name="info" size={11} /> {errors.address}</div>}
            </AsField>
          </div>
        </div>

        <div className="section" style={{ marginTop: 18 }}>
          <AsSectionHead title="รอบปีบัญชี" sub="ใช้เป็นค่าตั้งต้นของงวดบัญชีและรายงานทางการเงิน" />
          <div className="as-grid2">
            <AsField label="รอบปีบัญชี">
              {editing ? (
                <select className="cfg-input" value={v.fiscalType} onChange={e => set('fiscalType', e.target.value)}>
                  <option value="calendar">ปีปฏิทิน (1 ม.ค. – 31 ธ.ค.)</option>
                  <option value="fiscal-oct">ปีงบประมาณ (1 ต.ค. – 30 ก.ย.)</option>
                  <option value="custom">กำหนดเอง</option>
                </select>
              ) : (
                <div className="cfg-display">{v.fiscalType === 'fiscal-oct' ? 'ปีงบประมาณ (1 ต.ค. – 30 ก.ย.)' : v.fiscalType === 'custom' ? 'กำหนดเอง' : 'ปีปฏิทิน (1 ม.ค. – 31 ธ.ค.)'}</div>
              )}
            </AsField>
            <AsField label="รูปแบบเลขที่เอกสาร" full>
              <div className="as-inline-note">
                <Icon name="info" size={12} /> กำหนดรายละเอียดได้ที่แท็บ <strong>“ตั้งค่าเลขที่เอกสาร”</strong> — เช่น <span className="mono">RV-{`{YY}{MM}`}-{`{####}`}</span>, <span className="mono">PV-{`{YY}{MM}`}-{`{####}`}</span>
              </div>
            </AsField>
          </div>
        </div>

        <div className="section" style={{ marginTop: 18 }}>
          <AsSectionHead title="ผู้มีอำนาจลงนาม" sub="พิมพ์ในช่องลงนามของเอกสารและรายงาน" />
          <div className="table-wrap" style={{ marginTop: 6 }}>
            <table className="tbl" style={{ minWidth: 560 }}>
              <thead>
                <tr>
                  <th className="center" style={{ width: 60 }}>ลำดับ</th>
                  <th style={{ minWidth: 240 }}>ชื่อ–สกุล</th>
                  <th style={{ minWidth: 200 }}>ตำแหน่ง</th>
                  {editing && <th className="center" style={{ width: 70 }}>จัดการ</th>}
                </tr>
              </thead>
              <tbody>
                {sigs.length === 0 && (
                  <tr><td colSpan={editing ? 4 : 3} className="center muted" style={{ padding: '20px 12px' }}>ยังไม่ได้กำหนดผู้มีอำนาจลงนาม</td></tr>
                )}
                {sigs.map((s, i) => (
                  <tr key={s.id}>
                    <td className="center mono">{i + 1}</td>
                    <td>{editing ? <input className="cfg-input" value={s.name} onChange={e => setSig(s.id, 'name', e.target.value)} placeholder="ชื่อ–สกุล" /> : (s.name || <span className="muted">—</span>)}</td>
                    <td>{editing ? <input className="cfg-input" value={s.position} onChange={e => setSig(s.id, 'position', e.target.value)} placeholder="ตำแหน่ง" /> : (s.position || <span className="muted">—</span>)}</td>
                    {editing && <td className="center"><button className="bud-act danger" title="ลบ" onClick={() => delSig(s.id)} dangerouslySetInnerHTML={{ __html: AS_TRASH }} /></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {editing && <button className="btn dashed sm" style={{ marginTop: 10 }} onClick={addSig}><Icon name="plus" /> เพิ่มผู้มีอำนาจลงนาม</button>}
        </div>
      </div>
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   Tab 2 — ตั้งค่างวดบัญชี                                        │
// ╰─────────────────────────────────────────────────────────────────╯
// งวดของปีบัญชี: เริ่มตามวันเริ่มปีบัญชีในค่าคงที่ “ปีบัญชี” (เช่น ต.ค.–ก.ย.) · ไม่พบ = ม.ค.–ธ.ค.
const asDmy = (y, m, d) => String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + y;
function asPeriodsOf(fy) {
  const f = (window.acctFiscalYears ? window.acctFiscalYears() : []).find(y => y.year === Number(fy));
  let sy = Number(fy), sm = 1;
  if (f && f.start) { const [y, m] = String(f.start).split('-').map(Number); if (y && m) { sy = y; sm = m; } }
  return Array.from({ length: 12 }).map((_, i) => { const k = sm - 1 + i; return { p: i + 1, m: (k % 12) + 1, y: sy + Math.floor(k / 12) }; });
}
// สถานะตั้งต้นของปี: ปีที่ปิดแล้ว = ล็อกทั้งหมด · เดือนที่ผ่านไปแล้ว = ปิดงวด · เดือนปัจจุบัน = เปิดอยู่ · อนาคต = ยังไม่เปิด
function asDefaultStatus(fy, list) {
  const closed = !!(window.acctFiscalYears ? window.acctFiscalYears() : []).find(y => y.year === Number(fy) && y.closed);
  const now = new Date(); const cur = (now.getFullYear() + 543) * 12 + now.getMonth();
  return list.map(x => { const k = x.y * 12 + (x.m - 1); return closed ? 'locked' : k < cur ? 'closed' : k === cur ? 'open' : 'pending'; });
}
// รายการค้าง = ใบสำคัญที่ยังไม่ผ่านรายการ (รออนุมัติ / ร่าง) ในเดือนนั้น
function asPendingByMonth() {
  const out = {};
  (window.jvLoad ? window.jvLoad() : []).forEach(v => {
    if (!v.docDate || v.status === 'posted' || v.status === 'cancelled' || v.status === 'void') return;
    const [y, m] = String(v.docDate).split('-').map(Number); if (!y || !m) return;
    const k = (y < 2400 ? y + 543 : y) + '-' + m; out[k] = (out[k] || 0) + 1;
  });
  return out;
}
const AS_PERIOD_KEY = 'acct_periods_v2';
const asPeriodCfgDefault = () => {
  const fys = (window.acctFiscalYears ? window.acctFiscalYears() : []).map(y => y.year);
  return { fiscalYear: fys.length ? Math.max(...fys) : 2569, requirePendingCheck: true,
    openRoles: ['ผู้จัดการฝ่ายบัญชี', 'ผู้จัดการสหกรณ์'], closeRoles: ['ผู้จัดการฝ่ายบัญชี'], years: {} };
};

function AsPeriodTab({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [cfg, setCfg] = asUseState(() => asLoad(AS_PERIOD_KEY, asPeriodCfgDefault));
  const persist = (next) => { setCfg(next); asSave(AS_PERIOD_KEY, next); };
  const fy = Number(cfg.fiscalYear);
  const list = asUseMemo(() => asPeriodsOf(fy), [fy]);
  const statuses = (cfg.years && cfg.years[fy]) || asDefaultStatus(fy, list);
  const pendMap = asUseMemo(() => asPendingByMonth(), [cfg]);
  const rows = list.map((x, i) => ({ ...x, status: statuses[i] || 'pending', pending: pendMap[x.y + '-' + x.m] || 0, label: AS_MONTH_TH[x.m - 1] + ' ' + x.y }));

  // ปีบัญชีจากค่าคงที่ “ปีบัญชี” — เลื่อนปีได้เฉพาะปีที่กำหนดไว้ · ปีที่ปิดแล้วเปิด/ปิดงวดไม่ได้
  const fyAll = window.acctFiscalYears ? window.acctFiscalYears() : [];
  const fyYears = fyAll.map(y => y.year).sort((a, b) => a - b);
  const fyMin = fyYears.length ? fyYears[0] : -Infinity, fyMax = fyYears.length ? fyYears[fyYears.length - 1] : Infinity;
  const fyClosed = !!fyAll.find(y => y.year === fy && y.closed);
  const actionLabel = (st) => st === 'pending' ? 'เปิดงวด' : st === 'open' ? 'ปิดงวด' : st === 'closed' ? 'ล็อกงวด' : 'ปลดล็อก';
  const nextOf = { pending: 'open', open: 'closed', closed: 'locked', locked: 'closed' };
  const effect = {
    pending: 'งวดนี้จะเปิดให้บันทึกรายการบัญชีได้',
    open: 'งวดนี้จะปิด บันทึกรายการเพิ่มไม่ได้ ยังล็อกงวดต่อได้',
    closed: 'งวดนี้จะถูกล็อก แก้ไขรายการไม่ได้จนกว่าจะปลดล็อก',
    locked: 'งวดนี้จะกลับเป็นสถานะปิดงวด',
  };

  const counts = { open: 0, closed: 0, locked: 0, pending: 0 };
  rows.forEach(r => counts[r.status]++);

  const handleAction = (r) => {
    if (r.status === 'open' && cfg.requirePendingCheck && r.pending > 0) {
      onToast && onToast('ปิดงวดไม่ได้ — มีรายการค้าง ' + r.pending + ' รายการ ต้องเคลียร์ก่อน'); return;
    }
    const to = nextOf[r.status];
    const apply = () => {
      const st = [...statuses]; st[r.p - 1] = to;
      persist({ ...cfg, years: { ...(cfg.years || {}), [fy]: st } });
      audit.log && audit.log({ action: 'update', module: 'บัญชี — งวดบัญชี', target: 'งวด ' + r.p + ' ' + r.label + ' (ปีบัญชี ' + fy + ')',
        summary: actionLabel(r.status) + ' ' + r.label, changes: [{ field: 'สถานะงวด', before: AS_PERIOD_LABEL[r.status], after: AS_PERIOD_LABEL[to] }] });
      onToast && onToast(actionLabel(r.status) + ' ' + r.label + ' แล้ว');
    };
    if (window.depAskConfirm) window.depAskConfirm({ title: actionLabel(r.status),
      lines: [['งวด', 'งวดที่ ' + r.p + ' · ' + r.label], ['สถานะ', AS_PERIOD_LABEL[r.status] + ' → ' + AS_PERIOD_LABEL[to]], ['ผล', effect[r.status]]],
      okLabel: actionLabel(r.status), onOk: apply });
    else apply();
  };

  return (
    <div>
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ตั้งค่างวดบัญชี</h1>
        </div>
        <span className="spacer" />
        {fyClosed && <span className="pill neutral">ปิดปีบัญชีแล้ว</span>}
        <div className="year-switcher" style={{ marginLeft: 8 }}>
          <button className="btn ghost sm" disabled={fy <= fyMin} onClick={() => persist({ ...cfg, fiscalYear: fy - 1 })}><Icon name="chevLeft" /></button>
          <div className="yr-display"><div className="yr-be">ปีบัญชี {fy}</div></div>
          <button className="btn ghost sm" disabled={fy >= fyMax} onClick={() => persist({ ...cfg, fiscalYear: fy + 1 })}><Icon name="chevRight" /></button>
        </div>
      </div>

      <div className="as-stat-row">
        {[['open', 'เปิดอยู่'], ['closed', 'ปิดงวด'], ['locked', 'ล็อกแล้ว'], ['pending', 'ยังไม่เปิด']].map(([k, l]) => (
          <div key={k} className={"as-stat as-stat-card" + (k === 'open' ? ' is-active' : '')}>
            <span className="as-stat-lab">{l}</span>
            <span className="as-stat-val"><b className="as-stat-num">{counts[k]}</b><span className="as-stat-unit">งวด</span></span>
          </div>
        ))}
      </div>

      <div className="search-card fbt-card" style={{ marginTop: 12 }}>
        <div className="section-head" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
          <h3 style={{ margin: 0 }}>งวดบัญชีรายเดือน</h3>
        </div>
        <div className="table-wrap" style={{ border: 0 }}>
          <table className="tbl" style={{ minWidth: 900 }}>
            <thead>
              <tr>
                <th className="center" style={{ width: 70 }}>งวดที่</th>
                <th style={{ minWidth: 150 }}>เดือน</th>
                <th className="center" style={{ width: 200 }}>วันที่เริ่ม – วันสิ้นงวด</th>
                <th className="center" style={{ width: 130 }}>งวดยกมา</th>
                <th className="center" style={{ width: 100 }}>รายการค้าง</th>
                <th className="center" style={{ width: 130 }}>สถานะ</th>
                <th className="center" style={{ width: 70 }}>ประวัติ</th><th className="center" style={{ width: 110 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.p}>
                  <td className="center mono">{String(r.p).padStart(2, '0')}</td>
                  <td>{r.label}</td>
                  <td className="center mono">{asDmy(r.y, r.m, 1)} – {asDmy(r.y, r.m, new Date(r.y - 543, r.m, 0).getDate())}</td>
                  <td className="center">{r.p === 1 ? <>งวด 12 · ปี {fy - 1}</> : <>งวด {r.p - 1}</>}</td>
                  <td className="center">{r.pending ? <span className="chip warning">{r.pending}</span> : '—'}</td>
                  <td className="center"><span className={"pill " + AS_PERIOD_TONE[r.status]}>{AS_PERIOD_LABEL[r.status]}</span></td>
                  <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติงวดบัญชี" module="บัญชี — งวดบัญชี" code={'งวด ' + r.p + ' ' + r.label + ' (ปีบัญชี ' + fy + ')'} match={['งวด ' + r.p + ' ' + r.label + ' (ปีบัญชี ' + fy + ')']} smp="เปิดงวดบัญชี" />}</td>
<td className="center">
                    <button className={"btn sm " + (r.status === 'open' ? 'primary' : '')} style={{ justifyContent: 'center' }}
                            disabled={fyClosed} onClick={() => handleAction(r)}>{actionLabel(r.status)}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="as-grid2" style={{ marginTop: 14, alignItems: 'start' }}>
        <div className="search-card" style={{ padding: 18 }}>
          <AsSectionHead title="สิทธิ์ผู้เปิด–ปิดงวดบัญชี" />
          <div className="as-perm">
            <div className="as-perm-row">
              <span className="as-perm-lab">ผู้มีสิทธิ์เปิดงวด</span>
              <div className="as-perm-chips">{cfg.openRoles.map(r => <span key={r} className="chip info">{r}</span>)}</div>
            </div>
            <div className="as-perm-row">
              <span className="as-perm-lab">ผู้มีสิทธิ์ปิด / ล็อกงวด</span>
              <div className="as-perm-chips">{cfg.closeRoles.map(r => <span key={r} className="chip primary">{r}</span>)}</div>
            </div>
          </div>
        </div>

        <div className="search-card" style={{ padding: 18 }}>
          <AsSectionHead title="ตรวจสอบรายการค้างก่อนปิดงวด" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {window.ConstSwitch && <window.ConstSwitch on={!!cfg.requirePendingCheck} onClick={() => {
              const on = !!cfg.requirePendingCheck;
              const apply = () => { persist({ ...cfg, requirePendingCheck: !on }); onToast && onToast((on ? 'ปิด' : 'เปิด') + 'การบังคับเคลียร์รายการค้างแล้ว'); };
              if (window.depConfirmOff) window.depConfirmOff(on, 'บังคับเคลียร์รายการค้างก่อนปิดงวด', apply, 'ปิดงวดได้แม้ยังมีใบสำคัญรอผ่านรายการ', 'ปิดการบังคับเคลียร์รายการค้าง', { effectOn: 'ปิดงวดไม่ได้ถ้ายังมีใบสำคัญรอผ่านรายการ' });
              else apply();
            }} />}
            <span style={{ fontWeight: 600 }}>บังคับเคลียร์รายการค้างก่อนปิดงวด</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   Tab 3 — ตั้งค่าภาษี                                            │
// ╰─────────────────────────────────────────────────────────────────╯
function AsTaxTab({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [cfg, setCfg] = asUseState(() => asLoad('acct_tax', AS_TAX_DEFAULTS));
  const [editing, setEditing] = asUseState(false);
  const [draft, setDraft] = asUseState(cfg);

  const startEdit = () => { setDraft(cfg); setEditing(true); };
  const cancel = () => setEditing(false);
  const save = () => {
    setCfg(draft); asSave('acct_tax', draft); setEditing(false);
    audit.log && audit.log({ action: 'update', module: 'บัญชี — ตั้งค่าภาษี', target: 'ภาษี', summary: 'แก้ไขการตั้งค่าภาษีของระบบบัญชี' });
    onToast && onToast('บันทึกการตั้งค่าภาษีเรียบร้อยแล้ว');
  };
  const set = (k, v) => setDraft(d => ({ ...d, [k]: v }));
  const v = editing ? draft : cfg;

  const addWht = () => set('whtTypes', [...draft.whtTypes, { id: 'w' + Date.now(), code: 'WHT-', name: '', rate: 0, enabled: true }]);
  const setWht = (id, k, val) => set('whtTypes', draft.whtTypes.map(t => t.id === id ? { ...t, [k]: val } : t));
  const delWht = (id) => set('whtTypes', draft.whtTypes.filter(t => t.id !== id));

  return (
    <div>
      <div className="as-tab-head">
        <div className="muted as-tab-desc">กำหนดประเภทและอัตราภาษีหัก ณ ที่จ่าย ภาษีมูลค่าเพิ่ม และผังบัญชีที่เกี่ยวข้อง</div>
        <span className="spacer" />
        {!editing ? (
          <button className="btn primary sm" onClick={startEdit}><Icon name="edit" /> แก้ไขการตั้งค่า</button>
        ) : (
          <>
            <button className="btn sm" onClick={cancel}>ยกเลิก</button>
            <button className="btn primary sm" onClick={save}><Icon name="check" /> บันทึก</button>
          </>
        )}
      </div>

      {/* ภาษีมูลค่าเพิ่ม */}
      <div className="search-card" style={{ padding: 18 }}>
        <AsSectionHead title="ภาษีมูลค่าเพิ่ม (VAT)" sub="ถ้าสหกรณ์จดทะเบียน VAT" />
        <label className="as-toggle-row" style={{ marginBottom: v.vatEnabled ? 14 : 0 }}>
          <button className={"ac-switch" + (v.vatEnabled ? ' on' : '')} disabled={!editing}
                  onClick={() => editing && set('vatEnabled', !v.vatEnabled)} aria-pressed={v.vatEnabled}>
            <span className="ac-switch-track"><span className="ac-switch-knob" /></span>
          </button>
          <div>
            <div style={{ fontWeight: 600 }}>{v.vatEnabled ? 'จดทะเบียนภาษีมูลค่าเพิ่ม' : 'ไม่ได้จดทะเบียนภาษีมูลค่าเพิ่ม'}</div>
            <div className="muted" style={{ fontSize: 11.5 }}>สหกรณ์ออมทรัพย์โดยทั่วไปได้รับยกเว้น VAT — เปิดเฉพาะกรณีมีรายได้ที่อยู่ในข่ายต้องเสียภาษี</div>
          </div>
        </label>
        {v.vatEnabled && (
          <div className="as-grid3" style={{ marginTop: 4 }}>
            <AsField label="อัตราภาษี (%)">
              {editing ? <input className="cfg-input mono" inputMode="decimal" value={v.vatRate} onChange={e => set('vatRate', e.target.value.replace(/[^\d.]/g, ''))} /> : <div className="cfg-display mono">{v.vatRate}%</div>}
            </AsField>
            <AsField label="บัญชีภาษีซื้อ">
              {editing
                ? <select className="cfg-input" value={v.vatInputAcct} onChange={e => set('vatInputAcct', e.target.value)}>{AS_GL_OPTS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
                : <div className="cfg-display mono">{AS_GL_LABEL(v.vatInputAcct)}</div>}
            </AsField>
            <AsField label="บัญชีภาษีขาย">
              {editing
                ? <select className="cfg-input" value={v.vatOutputAcct} onChange={e => set('vatOutputAcct', e.target.value)}>{AS_GL_OPTS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
                : <div className="cfg-display mono">{AS_GL_LABEL(v.vatOutputAcct)}</div>}
            </AsField>
          </div>
        )}
      </div>

      {/* ภาษีหัก ณ ที่จ่าย */}
      <div className="search-card" style={{ padding: 18, marginTop: 14 }}>
        <AsSectionHead title="ภาษีหัก ณ ที่จ่าย (WHT)" sub="ประเภทและอัตราที่ใช้ในใบสำคัญจ่าย" />
        <div className="as-grid3" style={{ marginBottom: 12 }}>
          <AsField label="บัญชีภาษีหัก ณ ที่จ่ายค้างจ่าย">
            {editing
              ? <select className="cfg-input" value={v.whtAcct} onChange={e => set('whtAcct', e.target.value)}>{AS_GL_OPTS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
              : <div className="cfg-display mono">{AS_GL_LABEL(v.whtAcct)}</div>}
          </AsField>
        </div>
        <div className="table-wrap">
          <table className="tbl" style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th style={{ width: 100 }}>รหัส</th>
                <th style={{ minWidth: 260 }}>ประเภทภาษี</th>
                <th className="center" style={{ width: 120 }}>อัตรา (%)</th>
                <th className="center" style={{ width: 110 }}>ใช้งาน</th>
                {editing && <th className="center" style={{ width: 70 }}>จัดการ</th>}
              </tr>
            </thead>
            <tbody>
              {v.whtTypes.map(t => (
                <tr key={t.id} className={t.enabled ? '' : 'is-off'} style={t.enabled ? null : { opacity: .55 }}>
                  <td>{editing ? <input className="cfg-input mono" value={t.code} onChange={e => setWht(t.id, 'code', e.target.value)} /> : <span className="mono">{t.code}</span>}</td>
                  <td>{editing ? <input className="cfg-input" value={t.name} onChange={e => setWht(t.id, 'name', e.target.value)} placeholder="ประเภทภาษี" /> : t.name}</td>
                  <td className="center">{editing ? <input className="cfg-input mono" style={{ textAlign: 'center' }} inputMode="decimal" value={t.rate} onChange={e => setWht(t.id, 'rate', e.target.value.replace(/[^\d.]/g, ''))} /> : <span className="mono">{t.rate}%</span>}</td>
                  <td className="center">
                    <button className={"ac-switch" + (t.enabled ? ' on' : '')} disabled={!editing} onClick={() => editing && setWht(t.id, 'enabled', !t.enabled)} aria-pressed={t.enabled}>
                      <span className="ac-switch-track"><span className="ac-switch-knob" /></span>
                    </button>
                  </td>
                  {editing && <td className="center"><button className="bud-act" onClick={() => delWht(t.id)} title="ลบ"><Icon name="trash" size={13} /></button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {editing && <button className="btn dashed sm" style={{ marginTop: 10 }} onClick={addWht}><Icon name="plus" /> เพิ่มประเภทภาษี</button>}
      </div>
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   Tab 4 — ตั้งค่าเลขที่เอกสาร                                    │
// ╰─────────────────────────────────────────────────────────────────╯
const AS_RESET_LABEL = { month: 'รายเดือน', year: 'รายปี', never: 'ต่อเนื่อง' };
function asDocPreview(d) {
  const now = new Date();
  const yyyy = String(now.getFullYear() + 543);
  const yy = yyyy.slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const run = String((Number(d.current) || 0) + 1).padStart(Number(d.digits) || 4, '0');
  return (d.pattern || '')
    .replace('{YYYY}', yyyy).replace('{YY}', yy).replace('{MM}', mm)
    .replace(/\{#+\}/, run);
}

function AsDocNumTab({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [rows, setRows] = asUseState(() => asLoad('acct_docnum', AS_DOCNUM_DEFAULTS));
  const [editing, setEditing] = asUseState(false);
  const [draft, setDraft] = asUseState(rows);

  const startEdit = () => { setDraft(rows); setEditing(true); };
  const cancel = () => setEditing(false);
  const save = () => {
    setRows(draft); asSave('acct_docnum', draft); setEditing(false);
    audit.log && audit.log({ action: 'update', module: 'บัญชี — เลขที่เอกสาร', target: 'รูปแบบเลขที่เอกสาร', summary: 'แก้ไขรูปแบบเลขที่เอกสาร' });
    onToast && onToast('บันทึกรูปแบบเลขที่เอกสารเรียบร้อยแล้ว');
  };
  const setRow = (id, k, val) => setDraft(draft.map(r => r.id === id ? { ...r, [k]: val } : r));
  const list = (editing ? draft : rows).filter(r => ['rv', 'pv', 'jv', 'adj'].includes(r.id));

  return (
    <div>
      <div className="as-tab-head">
        <div className="muted as-tab-desc">
          กำหนดคำนำหน้าและรูปแบบเลขที่เอกสารแต่ละประเภท · ตัวแปร <span className="mono">{`{YYYY}`}</span> ปี พ.ศ. · <span className="mono">{`{YY}`}</span> ปี 2 หลัก · <span className="mono">{`{MM}`}</span> เดือน · <span className="mono">{`{####}`}</span> เลขรันนิ่ง
        </div>
        <span className="spacer" />
        {!editing ? (
          <button className="btn primary sm" onClick={startEdit}><Icon name="edit" /> แก้ไขรูปแบบ</button>
        ) : (
          <>
            <button className="btn sm" onClick={cancel}>ยกเลิก</button>
            <button className="btn primary sm" onClick={save}><Icon name="check" /> บันทึก</button>
          </>
        )}
      </div>

      <div className="search-card fbt-card">
        <div className="section-head" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'nowrap' }}>
          <span className="head-bar" /><h3>รูปแบบเลขที่เอกสาร</h3>
          <div className="head-actions" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
            <span className="muted" style={{ fontSize: 11.5 }}>ทั้งหมด {list.length} ประเภท</span>
          </div>
        </div>
        <div className="table-wrap" style={{ border: 0 }}>
          <table className="tbl" style={{ minWidth: 920 }}>
            <thead>
              <tr>
                <th style={{ minWidth: 210 }}>ประเภทเอกสาร</th>
                <th style={{ width: 100 }}>คำนำหน้า</th>
                <th style={{ minWidth: 200 }}>รูปแบบ</th>
                <th className="center" style={{ width: 120 }}>รีเซ็ตเลข</th>
                <th className="center" style={{ width: 110 }}>เลขล่าสุด</th>
                <th style={{ minWidth: 180 }}>ตัวอย่างถัดไป</th>
              </tr>
            </thead>
            <tbody>
              {list.map(d => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 600 }}>{d.name}</td>
                  <td>{editing ? <input className="cfg-input mono" style={{ width: 80 }} value={d.prefix} onChange={e => setRow(d.id, 'prefix', e.target.value)} /> : <span className="mono">{d.prefix}</span>}</td>
                  <td>{editing ? <input className="cfg-input mono" value={d.pattern} onChange={e => setRow(d.id, 'pattern', e.target.value)} /> : <span className="mono">{d.pattern}</span>}</td>
                  <td className="center">
                    {editing
                      ? <select className="cfg-input" value={d.reset} onChange={e => setRow(d.id, 'reset', e.target.value)}><option value="month">รายเดือน</option><option value="year">รายปี</option><option value="never">ต่อเนื่อง</option></select>
                      : <span className="chip">{AS_RESET_LABEL[d.reset]}</span>}
                  </td>
                  <td className="center mono">{d.current}</td>
                  <td><span className="pill ok mono">{asDocPreview(d)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="lt-list-foot muted" style={{ marginTop: 10 }}>
        <Icon name="info" size={12} /> ระบบจะออกเลขที่เอกสารถัดไปอัตโนมัติเมื่อมีการบันทึกใบสำคัญใหม่ และรีเซ็ตเลขรันนิ่งตามรอบที่กำหนด
      </div>
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   หน้าแยก — ตั้งค่างวดบัญชี (เมนูค่าคงที่ในระบบบัญชี)             │
// ╰─────────────────────────────────────────────────────────────────╯
function AccountingPeriodPage({ onToast }) {
  return (
    <div data-screen-label="หน้าตั้งค่างวดบัญชี">
      <AsPeriodTab onToast={onToast} />
    </div>
  );
}

Object.assign(window, { AccountingSettingsPage, AccountingPeriodPage });
