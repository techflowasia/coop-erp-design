// ════════════════════════════════════════════════════════════════════
//  ระบบงานบัญชี › Map คู่บัญชี (Account Mapping)
//  ตารางจับคู่บัญชีอัตโนมัติต่อ "ประเภทการทำรายการ" ของแต่ละระบบงาน:
//   ระบบ · รหัสทำรายการ · ประเภท · Shrlontype Status ·
//   Account Id · Accint Id · Accintarr Id · Acctax Id ·
//   Sortacc/Sortint/Sortintarr/Sorttax Order
//  เพิ่ม / แก้ไขผ่านฟอร์มทีละรายการ · สวิตช์ใช้งาน · ไม่มีลบ (เหมือนหน้าค่าคงที่อื่น)
// ════════════════════════════════════════════════════════════════════

// ─── ค่าตั้งต้น (seed) ───────────────────────────────────────────────
window.ACCT_MAPCOA_SEED = window.ACCT_MAPCOA_SEED || [
  { sys: 'DEP', txn: 'DEP', type: '10', status: '1', account: '214101', accint: '510010', accintarr: '219707', acctax: '',       sortAcc: '4020', sortInt: '4021', sortIntarr: '4022', sortTax: '4999' },
  { sys: 'DEP', txn: 'DEP', type: '11', status: '1', account: '214201', accint: '510010', accintarr: '219708', acctax: '',       sortAcc: '0',    sortInt: '0',    sortIntarr: '0',    sortTax: '0' },
  { sys: 'DEP', txn: 'DEP', type: '12', status: '1', account: '214201', accint: '510010', accintarr: '219708', acctax: '',       sortAcc: '4040', sortInt: '4041', sortIntarr: '4042', sortTax: '0' },
  { sys: 'DEP', txn: 'DEP', type: '13', status: '1', account: '214302', accint: '510010', accintarr: '219702', acctax: '',       sortAcc: '4050', sortInt: '4051', sortIntarr: '4052', sortTax: '0' },
  { sys: 'DEP', txn: 'DEP', type: '14', status: '1', account: '214302', accint: '510010', accintarr: '219702', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '15', status: '1', account: '214302', accint: '510010', accintarr: '219702', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '16', status: '1', account: '214201', accint: '510010', accintarr: '219708', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '17', status: '1', account: '214201', accint: '510010', accintarr: '219708', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '18', status: '1', account: '214201', accint: '510010', accintarr: '219708', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '19', status: '1', account: '214201', accint: '510010', accintarr: '219708', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '20', status: '1', account: '214201', accint: '510010', accintarr: '219708', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '21', status: '1', account: '214301', accint: '510010', accintarr: '219703', acctax: '219301', sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '24', status: '1', account: '214301', accint: '510010', accintarr: '219703', acctax: '219301', sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '31', status: '1', account: '214301', accint: '510010', accintarr: '219703', acctax: '219301', sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '36', status: '1', account: '214301', accint: '510010', accintarr: '219703', acctax: '219301', sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '48', status: '1', account: '214301', accint: '510010', accintarr: '219703', acctax: '219301', sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '50', status: '1', account: '214302', accint: '510010', accintarr: '219702', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '52', status: '1', account: '214302', accint: '510010', accintarr: '219702', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '53', status: '1', account: '214302', accint: '510010', accintarr: '219702', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
  { sys: 'DEP', txn: 'DEP', type: '54', status: '1', account: '214302', accint: '510010', accintarr: '219702', acctax: '',       sortAcc: '',     sortInt: '',     sortIntarr: '',     sortTax: '' },
];

const MAP_COLS = [
  { key: 'txn',        label: 'รหัสทำรายการ', w: 120, mono: true },
  { key: 'type',       label: 'ประเภท',        w: 84,  mono: true, center: true },
  { key: 'status',     label: 'สถานะประเภท', w: 110, mono: true, center: true },
  { key: 'account',    label: 'บัญชีเงินต้น',    w: 150, mono: true, acct: true },
  { key: 'accint',     label: 'บัญชีดอกเบี้ย',     w: 150, mono: true, acct: true },
  { key: 'accintarr',  label: 'บัญชีดอกเบี้ยค้าง',  w: 150, mono: true, acct: true },
  { key: 'acctax',     label: 'บัญชีภาษี',     w: 150, mono: true, acct: true },
  { key: 'sortAcc',    label: 'ลำดับ (เงินต้น)', w: 120, mono: true, right: true },
  { key: 'sortInt',    label: 'ลำดับ (ดอกเบี้ย)', w: 120, mono: true, right: true },
  { key: 'sortIntarr', label: 'ลำดับ (ดอกเบี้ยค้าง)', w: 132, mono: true, right: true },
  { key: 'sortTax',    label: 'ลำดับ (ภาษี)', w: 120, mono: true, right: true },
];

const MAP_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" width="14" height="14" aria-hidden="true">' + '<path d="M3.5 6.5h17" /><path d="M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5" />' + '<path d="M5.8 6.5l.8 12.1A2 2 0 0 0 8.6 20.5h6.8a2 2 0 0 0 2-1.9l.8-12.1" />' + '<path d="M10 10.5v6M14 10.5v6" /></svg>';
if (!document.getElementById('map-trash-style')) {
  const st = document.createElement('style');
  st.id = 'map-trash-style';
  st.textContent = '[data-screen-label="หน้า Map คู่บัญชี"] .bud-act.danger:hover { border-color: var(--border) !important; }';
  document.head.appendChild(st);
}
function mapLoad() {
  try {
    const saved = localStorage.getItem('acct_mapcoa_v1');
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return (window.ACCT_MAPCOA_SEED || []).map(r => ({ ...r }));
}
function mapSave(list) {
  try { localStorage.setItem('acct_mapcoa_v1', JSON.stringify(list)); } catch (e) {}
}
let _mapSeq = 0;
const mapUid = () => 'mp-' + Date.now().toString(36) + '-' + (++_mapSeq);
// ชื่อบัญชีจากรหัส (อ้างอิงผังบัญชี)
const mapAcctName = (code) => (code && window.coaAccountName) ? (window.coaAccountName(String(code)) || '') : '';
const mapBlank = (sys) => ({
  _id: mapUid(), sys: sys || 'DEP', txn: sys || 'DEP', type: '', status: '1',
  account: '', accint: '', accintarr: '', acctax: '',
  sortAcc: '', sortInt: '', sortIntarr: '', sortTax: '',
});

if (!document.getElementById('map-v2-style')) {
  const st = document.createElement('style');
  st.id = 'map-v2-style';
  st.textContent = ''
    + '.map-scroll { overflow-x: auto; overflow-y: visible; border: 1px solid var(--border); border-radius: 6px; }'
    + '.map-scroll .tbl { min-width: 1520px; }'
    + '.map-scroll .tbl thead th { background: #FAFAFA !important; }'
    + '.map-scroll .tbl th { white-space: nowrap; }'
    + '.map-scroll td.map-acct-v { white-space: nowrap; }'
    + '.map-scroll td.map-acct-v .map-acct-name { display: block; font-size: 12px; color: var(--text-muted); white-space: nowrap; }'
    + '.map-scroll th.map-sw-h, .map-scroll td.map-sw { width: 110px; min-width: 110px; padding-right: 20px; }'
    + '.map-scroll tr.map-off td { opacity: .5; background: #FAFAFA; }'
    + '.map-scroll tr.map-off td.map-sw { opacity: 1; }'
    + '.map-scroll tr.map-new td { background: #EAFEF2; }'

    + '.map-scroll .map-cell { min-width: 0; }'
    + '.map-pager { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 12px 0 0; }'
    + '.map-pager .pgn-info { font-size: 12px; color: rgba(0,0,0,.45); }'
    + '.map-pager .pgn-nav { display: flex; align-items: center; gap: 6px; }'
    + '.map-pager .pgn-btn { min-width: 28px; height: 28px; padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid #d9d9d9; background: #fff; border-radius: 4px; cursor: pointer; font-family: inherit; font-size: 12px; color: rgba(0,0,0,.65); }'
    + '.map-pager .pgn-btn.on { background: var(--primary, #237450); border-color: var(--primary, #237450); color: #fff; }'
    + '.map-pager .pgn-btn:disabled { color: rgba(0,0,0,.25); cursor: default; }'
    + '.map-pager .pgn-size { height: 28px; border: 1px solid #d9d9d9; border-radius: 4px; background: #fff; font-family: inherit; font-size: 12px; color: rgba(0,0,0,.65); padding: 0 6px; }';
  document.head.appendChild(st);
}

// ════════════════════════════════════════════════════════════════════
//  ฟอร์มเพิ่ม / แก้ไขคู่บัญชี
// ════════════════════════════════════════════════════════════════════
function MapCoaModal({ mode, row0, systems, existing, validCodes, onClose, onSubmit }) {
  const guard = window.useAcctCloseGuard(onClose);
  const isEdit = mode === 'edit';
  const [f, setF] = useState(() => isEdit ? { ...row0 } : { ...mapBlank(systems[0] || 'DEP'), enabled: true });
  const [error, setError] = useState('');
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setError(''); };
  const submit = (e) => {
    e.preventDefault();
    if (!String(f.type).trim()) { setError('กรุณาระบุประเภท'); return; }
    if (!String(f.account).trim()) { setError('กรุณาระบุบัญชีเงินต้น'); return; }
    const dup = existing.some(r => r._id !== f._id && r.sys === f.sys && String(r.txn) === String(f.txn).trim() && String(r.type) === String(f.type).trim());
    if (dup) { setError('ระบบ ' + f.sys + ' · ' + f.txn + ' · ประเภท ' + f.type + ' มีอยู่แล้ว'); return; }
    const out = {};
    Object.keys(f).forEach(k => { out[k] = typeof f[k] === 'string' ? f[k].trim() : f[k]; });
    onSubmit(out);
  };
  const acctFld = (k, label, req) => {
    const nm = mapAcctName(f[k]);
    return (
      <div className="bud-fld">
        <label className="lt-modal-label">{label}{req && <span className="cfg-required"> *</span>}</label>
        <input className="cfg-input mono" list="map-acct-list" value={f[k] || ''} onChange={e => set(k, e.target.value)} />
        {nm ? <div className="bud-fld-hint">{nm}</div>
          : (f[k] && validCodes.size && !validCodes.has(String(f[k]).trim())) ? <div className="bud-fld-hint" style={{ color: 'var(--warning, #d48806)' }}>ยังไม่มีในผังบัญชี</div> : null}
      </div>
    );
  };
  const txtFld = (k, label, req, extra) => (
    <div className="bud-fld">
      <label className="lt-modal-label">{label}{req && <span className="cfg-required"> *</span>}</label>
      <input className="cfg-input mono" value={f[k] || ''} onChange={e => set(k, e.target.value)} {...(extra || {})} />
    </div>
  );
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 680 }} {...guard.props}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={isEdit ? 'edit' : 'plus'} /></div>
          <div style={{ minWidth: 0 }}><h2>{isEdit ? 'แก้ไขคู่บัญชี' : 'เพิ่มคู่บัญชี'}</h2></div>
          <button className="close-btn" onClick={guard.requestClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 12 }}>
            <div className="bud-fld">
              <label className="lt-modal-label">ระบบ<span className="cfg-required"> *</span></label>
              <select className="cfg-input" value={f.sys} disabled={isEdit} onChange={e => set('sys', e.target.value)}>
                {systems.map(s => <option key={s} value={s}>{s}</option>)}
                {!systems.includes(f.sys) && <option value={f.sys}>{f.sys}</option>}
              </select>
            </div>
            {txtFld('txn', 'รหัสทำรายการ', true, isEdit ? { disabled: true } : { autoFocus: true })}
            {txtFld('type', 'ประเภท', true, isEdit ? { disabled: true } : {})}
            {txtFld('status', 'สถานะประเภท', false)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 12, marginTop: 12 }}>
            {acctFld('account', 'บัญชีเงินต้น', true)}
            {acctFld('accint', 'บัญชีดอกเบี้ย')}
            {acctFld('accintarr', 'บัญชีดอกเบี้ยค้าง')}
            {acctFld('acctax', 'บัญชีภาษี')}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 12, marginTop: 12 }}>
            {txtFld('sortAcc', 'ลำดับ (เงินต้น)')}
            {txtFld('sortInt', 'ลำดับ (ดอกเบี้ย)')}
            {txtFld('sortIntarr', 'ลำดับ (ดอกเบี้ยค้าง)')}
            {txtFld('sortTax', 'ลำดับ (ภาษี)')}
          </div>
          {!isEdit && (
            <div className="bud-fld" style={{ marginTop: 12 }}>
              <label className="lt-modal-label">สถานะใช้งาน</label>
              <div className="ac-status-pick">
                <button type="button" className={"ac-status-opt" + (f.enabled !== false ? ' active' : '')} onClick={() => set('enabled', true)}><span className="ac-dot ok" /> ใช้งาน</button>
                <button type="button" className={"ac-status-opt" + (f.enabled === false ? ' active off' : '')} onClick={() => set('enabled', false)}><span className="ac-dot off" /> ปิดใช้งาน</button>
              </div>
            </div>
          )}
          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}
          {guard.bar ? <div style={{ marginTop: 18 }}>{guard.bar}</div> : (
            <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
              <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={guard.requestClose}>ยกเลิก</button>
              <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}><Icon name="check" /> {isEdit ? 'บันทึกการแก้ไข' : 'บันทึกคู่บัญชี'}</button>
            </div>
          )}
        </form>
      </div>
    </>
  );
}

function MapCoaPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(() => mapLoad().map(r => ({ _id: r._id || mapUid(), ...r })));
  const [modal, setModal] = useState(null);   // { mode, row }
  const persist = (next) => { setList(next); mapSave(next); };

  // ระบบ (ชื่อย่อระบบ) จากค่าคงที่ "กำหนดชื่อระบบ"
  const systems = React.useMemo(() => {
    const codes = (window.acctSysCodeLoad ? window.acctSysCodeLoad() : [])
      .filter(s => s.enabled !== false).map(s => s.code);
    const seen = new Set(codes);
    list.forEach(r => { if (r.sys && !seen.has(r.sys)) { seen.add(r.sys); codes.push(r.sys); } });
    if (!codes.length) codes.push('DEP');
    return codes;
  }, [list]);

  const [q, setQ] = useState('');
  const [fSysIn, setFSysIn] = useState('all');
  const [query, setQuery] = useState({ q: '', sys: 'all' });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);

  const postingAccts = React.useMemo(
    () => (window.coaFlatAccounts ? window.coaFlatAccounts() : []).filter(a => a.kind === 'posting' && a.enabled !== false), []);
  const validCodes = React.useMemo(() => new Set(postingAccts.map(a => String(a.code))), [postingAccts]);

  window.useBreadcrumb && window.useBreadcrumb([{ label: 'Map คู่บัญชี', current: true }], []);

  const rowKey = (r) => r.sys + ' · ' + (r.txn || '') + ' · ประเภท ' + (r.type || '—');
  const isOn = (r) => r.enabled !== false;
  const submit = (vals) => {
    if (modal.mode === 'edit') {
      const p = list.find(x => x._id === vals._id) || {};
      const changes = MAP_COLS.filter(c => (p[c.key] || '') !== (vals[c.key] || '')).map(c => ({ field: c.label, before: p[c.key] || '', after: vals[c.key] || '' }));
      persist(list.map(x => x._id === vals._id ? { ...x, ...vals } : x));
      audit.log && audit.log({ action: 'update', module: 'บัญชี — Map คู่บัญชี', target: rowKey(vals), summary: 'แก้ไขคู่บัญชี ' + rowKey(vals), changes });
      window.acctSaved('บันทึกการแก้ไขคู่บัญชี ' + rowKey(vals) + ' เรียบร้อยแล้ว', onToast);
    } else {
      const row = { ...vals, _id: mapUid() };
      persist([...list, row]);
      audit.log && audit.log({ action: 'create', module: 'บัญชี — Map คู่บัญชี', target: rowKey(row), summary: 'เพิ่มคู่บัญชี ' + rowKey(row),
        changes: [{ field: 'บัญชีเงินต้น', before: '—', after: row.account }] });
      window.acctSaved('เพิ่มคู่บัญชี ' + rowKey(row) + ' เรียบร้อยแล้ว', onToast);
    }
    setModal(null);
  };
  const toggleRow = (r) => {
    const apply = () => {
      persist(list.map(x => x._id === r._id ? { ...x, enabled: !isOn(x) } : x));
      audit.log && audit.log({ action: 'update', module: 'บัญชี — Map คู่บัญชี', target: rowKey(r),
        summary: (isOn(r) ? 'ปิด' : 'เปิด') + 'ใช้งานคู่บัญชี ' + rowKey(r),
        changes: [{ field: 'สถานะใช้งาน', before: isOn(r) ? 'เปิดใช้งาน' : 'ปิดใช้งาน', after: isOn(r) ? 'ปิดใช้งาน' : 'เปิดใช้งาน' }] });
      onToast && onToast((isOn(r) ? 'ปิด' : 'เปิด') + 'ใช้งานคู่บัญชี ' + rowKey(r) + ' แล้ว');
    };
    if (window.depConfirmOff) window.depConfirmOff(isOn(r), rowKey(r), apply,
      'คู่บัญชีนี้จะไม่ถูกใช้สร้างรายการบัญชีอัตโนมัติ ข้อมูลเดิมยังคงอยู่', 'ปิดการใช้งานคู่บัญชี',
      { effectOn: 'คู่บัญชีนี้จะถูกใช้สร้างรายการบัญชีอัตโนมัติอีกครั้ง' });
    else apply();
  };
  const resetSeed = () => {
    const go = () => { persist((window.ACCT_MAPCOA_SEED || []).map(r => ({ _id: mapUid(), ...r }))); onToast && onToast('คืนค่า Map คู่บัญชีตั้งต้นเรียบร้อยแล้ว'); };
    if (window.depAskConfirm) window.depAskConfirm({ title: 'คืนค่าตั้งต้น', lines: [['รายการ', 'Map คู่บัญชี'], ['ผล', 'คู่บัญชีที่เพิ่มหรือแก้ไขจะถูกแทนที่']], okLabel: 'คืนค่าตั้งต้น', onOk: go });
    else go();
  };

  const shown = React.useMemo(() => {
    let rows = query.sys === 'all' ? list : list.filter(r => r.sys === query.sys);
    const term = query.q.trim().toLowerCase();
    if (term) rows = rows.filter(r =>
      [r.txn, r.type, r.account, r.accint, r.accintarr, r.acctax].some(v => String(v || '').toLowerCase().includes(term))
      || mapAcctName(r.account).toLowerCase().includes(term));
    return rows;
  }, [list, query]);
  const pages = Math.max(1, Math.ceil(shown.length / size));
  const pg = Math.min(page, pages);
  const pageRows = shown.slice((pg - 1) * size, pg * size);

  const apply = () => { setQuery({ q, sys: fSysIn }); setPage(1); };
  const reset = () => { setQ(''); setFSysIn('all'); setQuery({ q: '', sys: 'all' }); setPage(1); };
  const pageNums = (() => {
    const out = []; for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - pg) <= 1) out.push(i); else if (out[out.length - 1] !== '…') out.push('…');
    return out;
  })();

  return (
    <div data-screen-label="หน้า Map คู่บัญชี">
      <datalist id="map-acct-list">
        {postingAccts.map(a => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
      </datalist>
      <window.AcctCstHead title="Map คู่บัญชี"
        desc="จับคู่บัญชีเงินต้น ดอกเบี้ย ดอกเบี้ยค้าง และภาษี ของแต่ละประเภทการทำรายการ เพื่อให้ระบบสร้างรายการบัญชีอัตโนมัติ"
        addLabel="เพิ่มคู่บัญชี" onAdd={() => setModal({ mode: 'add', row: null })} />

      <div className="search-card">
        <div className="toolbar" style={{ marginBottom: 12, flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="search" style={{ flex: '0 1 340px', width: 340, minWidth: 0, height: 32, boxSizing: 'border-box' }}>
            <Icon name="search" size={14} />
            <input value={q} onChange={(e) => setQ(e.target.value)} style={{ height: 32, width: '100%', minWidth: 0 }}
                   onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} placeholder="ค้นหารหัสทำรายการ, ประเภท, รหัสหรือชื่อบัญชี" />
          </div>
          <select className="filter-select" value={fSysIn} onChange={e => setFSysIn(e.target.value)} style={{ width: 160, height: 32 }}>
            <option value="all">ทุกระบบ</option>
            {systems.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn primary pa-tb-btn" onClick={apply}>ค้นหา</button>
          <button className="btn pa-tb-btn" onClick={reset}>รีเซ็ต</button>
        </div>

        <div className="map-scroll">
          <table className="tbl map-tbl" style={{ minWidth: 1760 }}>
            <thead>
              <tr>
                <th className="center" style={{ width: 80, minWidth: 80 }}>ระบบ</th>
                {MAP_COLS.map(c => (
                  <th key={c.key} className={c.center ? 'center' : c.right ? 'right' : ''} style={{ width: c.w, minWidth: c.w }}>{c.label}</th>
                ))}
                <th className="center" style={{ width: 110, minWidth: 110 }}>สถานะ</th>
                <th className="center" style={{ width: 90, minWidth: 90 }}>ใช้งาน</th>
                <th className="center" style={{ width: 70 }}>ประวัติ</th><th className="center" style={{ width: 120, minWidth: 120 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 && (
                <tr><td colSpan={MAP_COLS.length + 5} className="empty-state" style={{ padding: 28 }}>— ไม่พบคู่บัญชีตามเงื่อนไข —</td></tr>
              )}
              {pageRows.map(r => (
                <tr key={r._id} className={isOn(r) ? '' : 'dat-off'}>
                  <td className="center mono">{r.sys}</td>
                  {MAP_COLS.map(c => {
                    const val = r[c.key] || '';
                    if (c.acct) {
                      const nm = mapAcctName(val);
                      return (
                        <td key={c.key} className="map-acct-v">
                          <span className="mono">{val || '—'}</span>
                          {nm && <span className="map-acct-name">{nm}</span>}
                        </td>
                      );
                    }
                    return <td key={c.key} className={c.right ? 'right' : c.center ? 'center' : ''}><span className={c.mono ? 'mono' : ''}>{val === '' ? '—' : val}</span></td>;
                  })}
                  <td className="center">{window.ConstStatusPill && <window.ConstStatusPill on={isOn(r)} />}</td>
                  <td className="center">{window.ConstSwitch && <window.ConstSwitch on={isOn(r)} onClick={() => toggleRow(r)} />}</td>
                  <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติคู่บัญชี" module="บัญชี — Map คู่บัญชี" code={rowKey(r)} match={[rowKey(r)]} smp="เพิ่มคู่บัญชี" />}</td>
<td className="center"><window.AcctCstEditBtn onClick={() => setModal({ mode: 'edit', row: r })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="map-pager pgn-native">
          <span className="pgn-info">{shown.length === 0 ? '0 รายการ' : `${(pg - 1) * size + 1}-${Math.min(pg * size, shown.length)} จาก ${shown.length} รายการ`}</span>
          <div className="pgn-nav">
            <button className="pgn-btn" disabled={pg <= 1} onClick={() => setPage(pg - 1)}>‹</button>
            {pageNums.map((n, i) => n === '…'
              ? <span key={'g' + i} className="pgn-gap">…</span>
              : <button key={n} className={'pgn-btn' + (n === pg ? ' on' : '')} onClick={() => setPage(n)}>{n}</button>)}
            <button className="pgn-btn" disabled={pg >= pages} onClick={() => setPage(pg + 1)}>›</button>
            <select className="pgn-size" value={size} onChange={e => { setSize(Number(e.target.value)); setPage(1); }}>
              {[10, 20, 50].map(s => <option key={s} value={s}>{s} / หน้า</option>)}
            </select>
          </div>
        </div>
      </div>

      {modal && (
        <MapCoaModal mode={modal.mode} row0={modal.row} systems={systems} existing={list} validCodes={validCodes}
                     onClose={() => setModal(null)} onSubmit={submit} />
      )}
    </div>
  );
}

window.acctMapCoaLoad = mapLoad;
Object.assign(window, { MapCoaPage });

// หัวตาราง Map คู่บัญชี — เอาเส้นสีฟ้าใต้หัวตารางออก (ใช้เส้นเทาแบบตารางอื่น)
if (!document.getElementById('map-tbl-noblue')) { const st = document.createElement('style'); st.id = 'map-tbl-noblue'; st.textContent = '.map-tbl thead th { box-shadow: none !important; }'; document.head.appendChild(st); }
