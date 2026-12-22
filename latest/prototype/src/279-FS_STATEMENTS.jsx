// ════════════════════════════════════════════════════════════════════
//  ระบบงานบัญชี › ตั้งค่าระบบบัญชี — กำหนดสูตรงบการเงิน (Financial Statement Formula)
//  ต้นไม้แบบผังบัญชี · ข้อความ / ผลรวม (รวมรายการในกลุ่มอัตโนมัติ) / การคำนวณ · เลขลำดับสร้างจากตำแหน่ง · ไม่มีลบ
//  เหมือนหน้าค่าคงที่อื่น · ปิดใช้งาน = ไม่แสดงในงบ ไม่นับยอด (ห้ามปิดถ้ามีสูตรอ้างถึง)
// ════════════════════════════════════════════════════════════════════
const FS_TRASH13 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" width="13" height="13" aria-hidden="true">' + '<path d="M3.5 6.5h17" /><path d="M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5" />' + '<path d="M5.8 6.5l.8 12.1A2 2 0 0 0 8.6 20.5h6.8a2 2 0 0 0 2-1.9l.8-12.1" />' + '<path d="M10 10.5v6M14 10.5v6" /></svg>';
const FS_TRASH12 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" width="12" height="12" aria-hidden="true">' + '<path d="M3.5 6.5h17" /><path d="M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5" />' + '<path d="M5.8 6.5l.8 12.1A2 2 0 0 0 8.6 20.5h6.8a2 2 0 0 0 2-1.9l.8-12.1" />' + '<path d="M10 10.5v6M14 10.5v6" /></svg>';
const FS_BTN = { height: 32, padding: '0 12px' };
const FS_PER_PAGE = 20;

if (!document.getElementById('fs-formula-style')) {
  const st = document.createElement('style');
  st.id = 'fs-formula-style';
  st.textContent = '[data-screen-label="หน้ากำหนดสูตรงบการเงิน"] .bud-act.danger:hover { border-color: var(--border) !important; }'
    + '.fs-actionbar.app-action-bar { justify-content: flex-end; flex-wrap: nowrap; }'
    + '.fs-actionbar.app-action-bar > .muted { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }'
    + '.fs-actionbar.app-action-bar > button { flex: 0 0 auto; }'
    + '.fs-tree-wrap { overflow-x: hidden !important; max-height: none !important; }'
    + '.fs-tree-tbl { width: 100% !important; min-width: 0 !important; table-layout: fixed; }'
    + '.fs-tree-tbl td, .fs-tree-tbl th { white-space: normal !important; overflow: visible !important; text-overflow: clip !important; word-break: break-word; }'
    + '.fs-tree-tbl .fs-name { white-space: normal !important; }'
    + '.fs-tree-filters select.cfg-input.sm { padding: 0 30px 0 10px !important; min-width: 132px; text-overflow: ellipsis; }'
    + '.modal-card.fs-builder-modal { top: calc(50% + 32px) !important; max-height: calc(100vh - 112px) !important; }'
    + '.modal-card.fs-preview-modal { top: calc(50% + 32px) !important; max-height: calc(100vh - 112px) !important; overflow: hidden !important; display: flex; flex-direction: column; }'
    + '.fs-preview-modal > .modal-head, .fs-preview-modal > .fs-prev-foot { flex: 0 0 auto; }'
    + '.fs-preview-modal > .modal-body { flex: 1 1 auto; min-height: 0; overflow: auto; }'
    + '.fs-preview-modal .fs-stmt-tbl thead th { position: sticky; top: 0; z-index: 2; background: #fff; }'
    + '.fs-st-tbl td { vertical-align: middle; }'
    + '.fs-st-row.t-TX .fs-st-text { font-weight: 600; }'
    + '.fs-st-row.top td { background: #FAFAFA; }'
    + '.fs-st-row.top .fs-st-text { font-size: 14px; }'
    + '.fs-st-row.t-SM .fs-st-text { font-weight: 700; }'
    + '.fs-st-row.ctx td { opacity: .45; }'
    + '.fs-st-row.hl td { background: #DDF7E8 !important; transition: background .3s; }'
    + '.fs-st-row.is-off td { opacity: .5; }'
    + '.fs-st-no { color: var(--text-muted); font-size: 12px; }'
    + '.fs-tx-box { flex: 1 1 auto; min-height: 0; border: 1px dashed var(--border); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13.5px; color: var(--text); background: #FCFCFC; }'
    + '.fs-scroll { overflow-y: auto; overflow-x: hidden; min-height: 0; border: 1px solid var(--border); border-radius: 8px; }'
    + '.fs-scroll > table { margin: 0; }'
    + '.fs-scroll thead th { position: sticky; top: 0; z-index: 2; background: #FAFAFA; }'
    + '.fs-scroll tfoot td { position: sticky; bottom: 0; z-index: 2; background: #fff; border-top: 1px solid var(--border); }';
  document.head.appendChild(st);
}

const FS_STATEMENTS = [
  { v: 'bs', l: 'งบฐานะการเงิน' },
  { v: 'pl', l: 'งบกำไรขาดทุน' },
  { v: 'cf', l: 'งบกระแสเงินสด' },
  { v: 'nt', l: 'หมายเหตุประกอบงบการเงิน' },
  { v: 'rt', l: 'งบอัตราส่วนทางการเงิน' },
];
const fsStmtLabel = (k) => (FS_STATEMENTS.find(s => s.v === k) || {}).l || k;
const FS_STMT_STATUS = { active: 'ใช้งาน', draft: 'แบบร่าง', inactive: 'ไม่ใช้งาน' };
// ข้อความ = หัวข้อ ไม่มีตัวเลข · ผลรวม = รวมรายการระดับเดียวกันในกลุ่มอัตโนมัติ (ตรึงท้ายกลุ่ม) · การคำนวณ = เลือกองค์ประกอบมาบวก/ลบ
const FS_TYPE = { TX: { l: 'ข้อความ', tone: 'neutral' }, SM: { l: 'ผลรวม', tone: 'ok' }, FC: { l: 'คำนวณ', tone: 'info' } };
const FS_TYPE_OPTS = [{ v: 'TX', l: 'ข้อความ' }, { v: 'FC', l: 'คำนวณ' }, { v: 'SM', l: 'ผลรวม' }];
const FS_MAX_LEVEL = 5;
// แหล่งข้อมูลที่ใช้คำนวณได้จริง (แบบอื่นเก็บไว้แสดงข้อมูลเดิม)
const FS_SRC_USE = ['gl', 'group', 'range', 'fsitem'];
// ประเภทยอดตามหมวดบัญชีของรหัส: สินทรัพย์/ค่าใช้จ่าย = เดบิต · หนี้สิน/ทุน/รายได้ = เครดิต
const fsNatureOf = (code) => {
  const c = window.acctCatByCode ? window.acctCatByCode(String(code || '')) : null;
  const t = c && c.type;
  if (t) return (t === 'asset' || t === 'expense') ? 'DR' : 'CR';
  const d = String(code || '')[0];
  return d === '1' || d === '5' ? 'DR' : (d ? 'CR' : '');
};
const FS_STATUS = {
  ok:   { l: 'กำหนดสูตรแล้ว',      pill: 'ok' },
  warn: { l: 'สูตรไม่สมบูรณ์',     pill: 'warn' },
  none: { l: 'ยังไม่ได้กำหนดสูตร', pill: 'neutral' },
  bad:  { l: 'สูตรไม่ถูกต้อง',      pill: 'bad' },
};
const FS_SOURCES = [
  { v: 'gl',    l: 'บัญชีจากผังบัญชี (GL Account)' },
  { v: 'group', l: 'กลุ่มบัญชี (Account Group)' },
  { v: 'range', l: 'ช่วงรหัสบัญชี' },
  { v: 'fsitem',l: 'รายการจากงบการเงิน' },
  { v: 'sub',   l: 'ข้อมูลจากระบบงานย่อย' },
  { v: 'const', l: 'ค่าคงที่' },
  { v: 'custom',l: 'สูตรกำหนดเอง' },
];
const FS_SRC_LABEL = Object.fromEntries(FS_SOURCES.map(s => [s.v, s.l.replace(/\s*\(.*\)/, '')]));

const fsMoney = (n) => window.fmt.money(Number(n || 0), 2);
let _fsSeq = 0;
const fsUid = (p) => (p || 'n') + '-' + Date.now().toString(36) + '-' + (++_fsSeq);
const fsComp = (o) => ({ id: fsUid('c'), show: true, sign: '+', src: 'gl', code: '', name: '', cond: '', ...o });

// มูลค่าตัวอย่างสำหรับ preview งบ (hash เลขหมายเหตุ → จำนวน)
function fsPreviewAmount(note) {
  let h = 0; const s = String(note);
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
  return Math.round(((h % 90000) + 5000) / 5) * 5 * 100;
}

// ─── flatten tree → แถวเรียงพร้อม level/parent (เคารพ collapse) ──────
function fsFlatten(tree, collapsed) {
  const out = [];
  const walk = (nodes, level, parentId) => {
    nodes.forEach(n => {
      out.push({ node: n, level, parentId, hasKids: (n.children || []).length > 0 });
      if (n.children && n.children.length && !collapsed[n.id]) walk(n.children, level + 1, n.id);
    });
  };
  walk(tree, 0, null);
  return out;
}
function fsFindById(tree, id) {
  for (const n of tree) {
    if (n.id === id) return n;
    if (n.children) { const f = fsFindById(n.children, id); if (f) return f; }
  }
  return null;
}

// ════════════════════════════════════════════════════════════════════
//  Modal: เพิ่มองค์ประกอบสูตร
// ════════════════════════════════════════════════════════════════════
function FsAddCompModal({ onClose, onAdd }) {
  const [src, setSrc]   = useState('gl');
  const [sign, setSign] = useState('+');
  const [q, setQ]       = useState('');
  const [rangeA, setRangeA] = useState('');
  const [rangeB, setRangeB] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [show, setShow] = useState(true);

  const accounts = React.useMemo(() => (window.coaFlatAccounts ? window.coaFlatAccounts() : []).filter(a => a.enabled !== false), []);
  const found = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return accounts.slice(0, 30);
    return accounts.filter(a => String(a.code).includes(n) || (a.name || '').toLowerCase().includes(n)).slice(0, 40);
  }, [q, accounts]);

  const pickAcct = (a) => { setCode(String(a.code)); setName(a.name); };

  const submit = () => {
    let c = code, nm = name;
    if (src === 'range') { c = `${rangeA}-${rangeB}`; nm = nm || `ช่วงบัญชี ${rangeA} ถึง ${rangeB}`; }
    if (!c && src !== 'custom' && src !== 'const') return;
    onAdd(fsComp({ src, sign, code: c, name: nm || c, show }));
  };

  const needAcct = src === 'gl' || src === 'group';
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card fs-add-modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="plus" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>เพิ่มองค์ประกอบสูตร</h2>
            <div className="muted" style={{ fontSize: 11 }}>เลือกแหล่งข้อมูลและเครื่องหมายที่จะนำมาคำนวณในสูตร</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="fs-add-grid">
            <div className="bud-fld">
              <label className="lt-modal-label">ประเภทแหล่งข้อมูล</label>
              <select className="cfg-input" value={src} onChange={e => { setSrc(e.target.value); setCode(''); setName(''); }}>
                {FS_SOURCES.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
              </select>
            </div>
            <div className="bud-fld">
              <label className="lt-modal-label">เครื่องหมาย</label>
              <div className="fs-sign-pick">
                {['+', '-'].map(s => (
                  <button key={s} type="button" className={"fs-sign-opt" + (sign === s ? ' on' : '')} onClick={() => setSign(s)}>{s}</button>
                ))}
                <span className="fs-sign-future muted">× ÷ % (รองรับในอนาคต)</span>
              </div>
            </div>
          </div>

          {needAcct && (
            <div className="fs-acct-pick">
              <div className="search" style={{ marginBottom: 8 }}>
                <Icon name="search" size={14} />
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="ค้นหาด้วยรหัสบัญชี หรือ ชื่อบัญชี" autoFocus />
              </div>
              <div className="fs-acct-list">
                {found.length === 0 && <div className="muted center" style={{ padding: 16, fontSize: 12.5 }}>ไม่พบบัญชี</div>}
                {found.map(a => (
                  <button key={a.code} className={"fs-acct-row" + (code === String(a.code) ? ' on' : '')} onClick={() => pickAcct(a)}>
                    <span className="mono fs-acct-code">{a.code}</span>
                    <span className="fs-acct-name">{a.name}</span>
                    {code === String(a.code) && <Icon name="check" size={14} />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {src === 'range' && (
            <div className="fs-add-grid">
              <div className="bud-fld"><label className="lt-modal-label">รหัสบัญชีเริ่มต้น</label>
                <input className="cfg-input mono" value={rangeA} onChange={e => setRangeA(e.target.value)} placeholder="เช่น 1190" /></div>
              <div className="bud-fld"><label className="lt-modal-label">รหัสบัญชีสิ้นสุด</label>
                <input className="cfg-input mono" value={rangeB} onChange={e => setRangeB(e.target.value)} placeholder="เช่น 1199" /></div>
              <div className="bud-fld span2"><label className="lt-modal-label">ชื่อที่แสดง</label>
                <input className="cfg-input" value={name} onChange={e => setName(e.target.value)} placeholder="ชื่อองค์ประกอบ" /></div>
            </div>
          )}

          {(src === 'fsitem' || src === 'sub' || src === 'const' || src === 'custom') && (
            <div className="fs-add-grid">
              <div className="bud-fld"><label className="lt-modal-label">รหัส / อ้างอิง</label>
                <input className="cfg-input mono" value={code} onChange={e => setCode(e.target.value)}
                       placeholder={src === 'fsitem' ? 'เลขหมายเหตุรายการ เช่น 1.1.1' : src === 'const' ? 'รหัสค่าคงที่' : 'อ้างอิง'} /></div>
              <div className="bud-fld"><label className="lt-modal-label">ชื่อที่แสดง</label>
                <input className="cfg-input" value={name} onChange={e => setName(e.target.value)} placeholder="ชื่อองค์ประกอบ" /></div>
            </div>
          )}

          <label className="fs-show-check">
            <input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />
            <span>แสดงในรายงานงบการเงิน <span className="muted">(ไม่เลือก = ใช้คำนวณเท่านั้น)</span></span>
          </label>

          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={submit}><Icon name="plus" size={13} /> เพิ่มองค์ประกอบ</button>
          </div>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Modal: แสดงตัวอย่างงบการเงิน
// ════════════════════════════════════════════════════════════════════
function FsPreviewModal({ tree, stmtLabel, valOf, docs, onClose }) {
  const rowsFlat = React.useMemo(() => fsFlatten(tree, {}), [tree]);
  const bal = { docs };
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card fs-preview-modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="report" /></div>
          <div style={{ minWidth: 0 }}><h2>ตัวอย่างงบการเงิน</h2>
            <div className="muted" style={{ fontSize: 11 }}>{stmtLabel} — คำนวณจากรายการบัญชีที่ผ่านรายการแล้ว {bal.docs} ใบ</div></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="fs-statement">
            <div className="fs-stmt-head">
              <h3>{stmtLabel}</h3>
            </div>
            <table className="fs-stmt-tbl">
              <thead><tr><th>รายการ</th><th className="center" style={{ width: 90 }}>หมายเหตุ</th><th className="right">จำนวนเงิน (บาท)</th></tr></thead>
              <tbody>
                {rowsFlat.length === 0 && <tr><td colSpan={3} className="center muted" style={{ padding: 18 }}>ยังไม่มีโครงสร้างงบ</td></tr>}
                {rowsFlat.map(({ node: n, level, hasKids }) => {
                  const isTotal = n.type === 'SM' || (n.type === 'FC' && /สุทธิ/.test(n.name));
                  const amt = valOf(n);
                  return (
                    <tr key={n.id} className={(isTotal ? 'fs-stmt-total' : '') + (n.type === 'TX' && hasKids ? ' fs-stmt-head-row' : '')}>
                      <td style={{ paddingLeft: 14 + level * 20, fontWeight: n.type === 'TX' || isTotal ? 600 : 400 }}>{n.name}</td>
                      <td className="center mono">{n.noteRef || ''}</td>
                      <td className="right mono" style={isTotal ? { fontWeight: 700, borderTop: '1px solid #333' } : null}>{amt == null ? '' : fsMoney(amt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="fs-prev-foot">
          <button className="btn primary" onClick={onClose}>ปิด</button>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้าหลัก
// ════════════════════════════════════════════════════════════════════
// ─── แทรกรายการ + ไล่เลขใหม่ ───────────────────────────────────────
function fsFlatAll(list, level = 1, out = []) {
  (list || []).forEach(n => {
    out.push({ node: n, level });
    if (n.children && n.children.length) fsFlatAll(n.children, level + 1, out);
  });
  return out;
}
function fsRenumber(sibs, prefix) {
  return (sibs || []).map((n, i) => {
    const note = prefix ? prefix + '.' + (i + 1) : String(i + 1);
    return { ...n, note, children: fsRenumber(n.children, note) };
  });
}
function fsInsert(list, targetId, mode, newNode, prefix = '') {
  if (mode === 'end') return fsRenumber([...(list || []), newNode], prefix);
  const idx = (list || []).findIndex(n => n.id === targetId);
  if (idx >= 0) {
    if (mode === 'child') {
      const next = [...list];
      next[idx] = { ...list[idx], children: [...(list[idx].children || []), newNode] };
      return fsRenumber(next, prefix);
    }
    const next = [...list];
    next.splice(idx + 1, 0, newNode);
    return fsRenumber(next, prefix);
  }
  return (list || []).map(n => ({ ...n, children: fsInsert(n.children, targetId, mode, newNode, n.note || '') }));
}

// ─── โครงสร้างงบตั้งต้น — อ้างอิงรหัสจากผังบัญชี (6 หลัก) ───────────────
function fsNode(o) { return { id: fsUid('r'), type: 'TX', nature: '', note: '', status: 'none', comps: [], children: [], ...o }; }
function fsSeedTree() {
  const node = fsNode;
  return fsAutoStatus([
    node({ name: 'สินทรัพย์', note: '1', nature: 'DR', children: [
      node({ name: 'สินทรัพย์หมุนเวียน', note: '1.1', nature: 'DR', children: [
        node({ type: 'SM', name: 'เงินสดและเงินฝากธนาคาร', note: '1.1.1', nature: 'DR', comps: [
          fsComp({ src: 'gl', code: '110101', name: 'เงินสด' }),
          fsComp({ src: 'group', code: '110110', name: 'เงินฝากธนาคาร–ออมทรัพย์' }),
          fsComp({ src: 'gl', code: '110120', name: 'เงินฝากธนาคาร–กระแสรายวัน' }),
        ] }),
        node({ type: 'SM', name: 'เงินให้กู้ยืม', note: '1.1.2', nature: 'DR', comps: [
          fsComp({ src: 'group', code: '110200', name: 'ลูกหนี้เงินให้กู้' }),
        ] }),
        node({ type: 'SM', name: 'ดอกเบี้ยเงินให้กู้ค้างรับ', note: '1.1.3', nature: 'DR', comps: [
          fsComp({ src: 'gl', code: '110300', name: 'ดอกเบี้ยค้างรับ' }),
        ] }),
        node({ type: 'SM', name: 'รวมสินทรัพย์หมุนเวียน', note: '1.1.9', nature: 'DR', comps: [
          fsComp({ src: 'fsitem', code: '1.1.1', name: 'เงินสดและเงินฝากธนาคาร' }),
          fsComp({ src: 'fsitem', code: '1.1.2', name: 'เงินให้กู้ยืม' }),
          fsComp({ src: 'fsitem', code: '1.1.3', name: 'ดอกเบี้ยเงินให้กู้ค้างรับ' }),
        ] }),
      ] }),
      node({ name: 'สินทรัพย์ไม่หมุนเวียน', note: '1.2', nature: 'DR', children: [
        node({ type: 'SM', name: 'ที่ดิน อาคารและอุปกรณ์', note: '1.2.1', nature: 'DR', comps: [
          fsComp({ src: 'group', code: '120100', name: 'ที่ดิน อาคารและอุปกรณ์' }),
        ] }),
        node({ type: 'SM', name: 'สินทรัพย์ไม่มีตัวตน', note: '1.2.2', nature: 'DR', comps: [
          fsComp({ src: 'gl', code: '120200', name: 'สินทรัพย์ไม่มีตัวตน' }),
        ] }),
        node({ type: 'SM', name: 'รวมสินทรัพย์ไม่หมุนเวียน', note: '1.2.9', nature: 'DR', comps: [
          fsComp({ src: 'fsitem', code: '1.2.1', name: 'ที่ดิน อาคารและอุปกรณ์' }),
          fsComp({ src: 'fsitem', code: '1.2.2', name: 'สินทรัพย์ไม่มีตัวตน' }),
        ] }),
      ] }),
      node({ type: 'SM', name: 'รวมสินทรัพย์', note: '1.9', nature: 'DR', comps: [
        fsComp({ src: 'fsitem', code: '1.1.9', name: 'รวมสินทรัพย์หมุนเวียน' }),
        fsComp({ src: 'fsitem', code: '1.2.9', name: 'รวมสินทรัพย์ไม่หมุนเวียน' }),
      ] }),
    ] }),
    node({ name: 'หนี้สินและทุนของสหกรณ์', note: '2', nature: 'CR', children: [
      node({ name: 'หนี้สินหมุนเวียน', note: '2.1', nature: 'CR', children: [
        node({ type: 'SM', name: 'เงินรับฝาก', note: '2.1.1', nature: 'CR', comps: [
          fsComp({ src: 'group', code: '210100', name: 'เงินรับฝาก' }),
        ] }),
        node({ type: 'SM', name: 'เจ้าหนี้และค่าใช้จ่ายค้างจ่าย', note: '2.1.2', nature: 'CR', comps: [
          fsComp({ src: 'gl', code: '210200', name: 'เจ้าหนี้และค่าใช้จ่ายค้างจ่าย' }),
        ] }),
        node({ type: 'SM', name: 'รวมหนี้สินหมุนเวียน', note: '2.1.9', nature: 'CR', comps: [
          fsComp({ src: 'fsitem', code: '2.1.1', name: 'เงินรับฝาก' }),
          fsComp({ src: 'fsitem', code: '2.1.2', name: 'เจ้าหนี้และค่าใช้จ่ายค้างจ่าย' }),
        ] }),
      ] }),
      node({ type: 'SM', name: 'หนี้สินไม่หมุนเวียน', note: '2.2', nature: 'CR', comps: [
        fsComp({ src: 'gl', code: '220000', name: 'หนี้สินไม่หมุนเวียน' }),
      ] }),
      node({ name: 'ทุนของสหกรณ์', note: '2.3', nature: 'CR', children: [
        node({ type: 'SM', name: 'ทุนเรือนหุ้น', note: '2.3.1', nature: 'CR', comps: [fsComp({ src: 'gl', code: '310000', name: 'ทุนเรือนหุ้น' })] }),
        node({ type: 'SM', name: 'ทุนสำรอง', note: '2.3.2', nature: 'CR', comps: [fsComp({ src: 'gl', code: '320000', name: 'ทุนสำรอง' })] }),
        node({ type: 'SM', name: 'ทุนสะสมตามข้อบังคับ', note: '2.3.3', nature: 'CR', comps: [fsComp({ src: 'group', code: '330000', name: 'ทุนสะสมตามข้อบังคับ' })] }),
        node({ type: 'SM', name: 'กำไร (ขาดทุน) สะสม', note: '2.3.4', nature: 'CR', comps: [fsComp({ src: 'gl', code: '340000', name: 'กำไร (ขาดทุน) สะสม' })] }),
        node({ type: 'SM', name: 'รวมทุนของสหกรณ์', note: '2.3.9', nature: 'CR', comps: [
          fsComp({ src: 'fsitem', code: '2.3.1', name: 'ทุนเรือนหุ้น' }),
          fsComp({ src: 'fsitem', code: '2.3.2', name: 'ทุนสำรอง' }),
          fsComp({ src: 'fsitem', code: '2.3.3', name: 'ทุนสะสมตามข้อบังคับ' }),
          fsComp({ src: 'fsitem', code: '2.3.4', name: 'กำไร (ขาดทุน) สะสม' }),
        ] }),
      ] }),
      node({ type: 'SM', name: 'รวมหนี้สินและทุนของสหกรณ์', note: '2.9', nature: 'CR', comps: [
        fsComp({ src: 'fsitem', code: '2.1.9', name: 'รวมหนี้สินหมุนเวียน' }),
        fsComp({ src: 'fsitem', code: '2.2', name: 'หนี้สินไม่หมุนเวียน' }),
        fsComp({ src: 'fsitem', code: '2.3.9', name: 'รวมทุนของสหกรณ์' }),
      ] }),
    ] }),
  ]);
}
function fsSeedPL() {
  const node = fsNode;
  return fsAutoStatus([
    node({ name: 'รายได้', note: '1', nature: 'CR', children: [
      node({ type: 'SM', name: 'รายได้ดอกเบี้ยและบริการ', note: '1.1', nature: 'CR', comps: [fsComp({ src: 'group', code: '410000', name: 'รายได้ดอกเบี้ยและบริการ' })] }),
      node({ type: 'SM', name: 'รายได้อื่น', note: '1.2', nature: 'CR', comps: [fsComp({ src: 'gl', code: '420000', name: 'รายได้อื่น' })] }),
      node({ type: 'SM', name: 'รวมรายได้', note: '1.9', nature: 'CR', comps: [
        fsComp({ src: 'fsitem', code: '1.1', name: 'รายได้ดอกเบี้ยและบริการ' }), fsComp({ src: 'fsitem', code: '1.2', name: 'รายได้อื่น' }),
      ] }),
    ] }),
    node({ name: 'ค่าใช้จ่าย', note: '2', nature: 'DR', children: [
      node({ type: 'SM', name: 'ค่าใช้จ่ายดอกเบี้ย', note: '2.1', nature: 'DR', comps: [fsComp({ src: 'group', code: '510000', name: 'ค่าใช้จ่ายดอกเบี้ย' })] }),
      node({ type: 'SM', name: 'ค่าใช้จ่ายดำเนินงาน', note: '2.2', nature: 'DR', comps: [fsComp({ src: 'group', code: '520000', name: 'ค่าใช้จ่ายดำเนินงาน' })] }),
      node({ type: 'SM', name: 'ค่าใช้จ่ายสวัสดิการสมาชิก', note: '2.3', nature: 'DR', comps: [fsComp({ src: 'group', code: '530000', name: 'ค่าใช้จ่ายสวัสดิการสมาชิก' })] }),
      node({ type: 'SM', name: 'รวมค่าใช้จ่าย', note: '2.9', nature: 'DR', comps: [
        fsComp({ src: 'fsitem', code: '2.1', name: 'ค่าใช้จ่ายดอกเบี้ย' }), fsComp({ src: 'fsitem', code: '2.2', name: 'ค่าใช้จ่ายดำเนินงาน' }),
        fsComp({ src: 'fsitem', code: '2.3', name: 'ค่าใช้จ่ายสวัสดิการสมาชิก' }),
      ] }),
    ] }),
    node({ type: 'FC', name: 'กำไร (ขาดทุน) สุทธิ', note: '3', nature: 'CR', comps: [
      fsComp({ src: 'fsitem', code: '1.9', name: 'รวมรายได้' }), fsComp({ sign: '-', src: 'fsitem', code: '2.9', name: 'รวมค่าใช้จ่าย' }),
    ] }),
  ]);
}
function fsSeedCF() {
  const node = fsNode;
  return fsAutoStatus([
    node({ name: 'กระแสเงินสดจากกิจกรรมดำเนินงาน', note: '1', nature: 'CR', children: [
      node({ type: 'FC', name: 'กำไร (ขาดทุน) สุทธิ', note: '1.1', nature: 'CR', comps: [
        fsComp({ src: 'group', code: '410000', name: 'รายได้ดอกเบี้ยและบริการ' }), fsComp({ src: 'gl', code: '420000', name: 'รายได้อื่น' }),
        fsComp({ src: 'group', code: '510000', name: 'ค่าใช้จ่ายดอกเบี้ย' }), fsComp({ src: 'group', code: '520000', name: 'ค่าใช้จ่ายดำเนินงาน' }),
        fsComp({ src: 'group', code: '530000', name: 'ค่าใช้จ่ายสวัสดิการสมาชิก' }),
      ] }),
      node({ type: 'SM', name: 'เงินให้กู้ลดลง (เพิ่มขึ้น)', note: '1.2', nature: 'CR', comps: [fsComp({ src: 'group', code: '110200', name: 'ลูกหนี้เงินให้กู้' })] }),
      node({ type: 'SM', name: 'เงินรับฝากเพิ่มขึ้น (ลดลง)', note: '1.3', nature: 'CR', comps: [fsComp({ src: 'group', code: '210100', name: 'เงินรับฝาก' })] }),
      node({ type: 'SM', name: 'เงินสดสุทธิจากกิจกรรมดำเนินงาน', note: '1.9', nature: 'CR', comps: [
        fsComp({ src: 'fsitem', code: '1.1', name: 'กำไร (ขาดทุน) สุทธิ' }), fsComp({ src: 'fsitem', code: '1.2', name: 'เงินให้กู้ลดลง (เพิ่มขึ้น)' }),
        fsComp({ src: 'fsitem', code: '1.3', name: 'เงินรับฝากเพิ่มขึ้น (ลดลง)' }),
      ] }),
    ] }),
    node({ name: 'กระแสเงินสดจากกิจกรรมลงทุน', note: '2', nature: 'CR', children: [
      node({ type: 'SM', name: 'ซื้อที่ดิน อาคารและอุปกรณ์', note: '2.1', nature: 'CR', comps: [fsComp({ src: 'group', code: '120100', name: 'ที่ดิน อาคารและอุปกรณ์' })] }),
      node({ type: 'SM', name: 'เงินสดสุทธิจากกิจกรรมลงทุน', note: '2.9', nature: 'CR', comps: [fsComp({ src: 'fsitem', code: '2.1', name: 'ซื้อที่ดิน อาคารและอุปกรณ์' })] }),
    ] }),
    node({ name: 'กระแสเงินสดจากกิจกรรมจัดหาเงิน', note: '3', nature: 'CR', children: [
      node({ type: 'SM', name: 'ทุนเรือนหุ้นเพิ่มขึ้น', note: '3.1', nature: 'CR', comps: [fsComp({ src: 'gl', code: '310000', name: 'ทุนเรือนหุ้น' })] }),
      node({ type: 'SM', name: 'เงินสดสุทธิจากกิจกรรมจัดหาเงิน', note: '3.9', nature: 'CR', comps: [fsComp({ src: 'fsitem', code: '3.1', name: 'ทุนเรือนหุ้นเพิ่มขึ้น' })] }),
    ] }),
    node({ type: 'SM', name: 'เงินสดเพิ่มขึ้น (ลดลง) สุทธิ', note: '4', nature: 'CR', comps: [
      fsComp({ src: 'fsitem', code: '1.9', name: 'เงินสดสุทธิจากกิจกรรมดำเนินงาน' }), fsComp({ src: 'fsitem', code: '2.9', name: 'เงินสดสุทธิจากกิจกรรมลงทุน' }),
      fsComp({ src: 'fsitem', code: '3.9', name: 'เงินสดสุทธิจากกิจกรรมจัดหาเงิน' }),
    ] }),
  ]);
}
// หมายเหตุประกอบงบการเงิน — บรรทัดที่ผูกกับรหัสบัญชี (งบอื่นอ้างอิงยอดจากที่นี่ได้)
function fsSeedNT() {
  const node = fsNode;
  const sub = (name, nature, comps) => node({ type: 'FC', name, nature, comps });
  const tot = (name, nature) => node({ type: 'SM', name, nature });
  return fsAutoStatus([
    node({ name: 'นโยบายการบัญชีที่สำคัญ', note: '1' }),
    node({ name: 'เงินสดและเงินฝากธนาคาร', note: '2', nature: 'DR', children: [
      sub('เงินสด', 'DR', [fsComp({ src: 'gl', code: '110101', name: 'เงินสด' })]),
      sub('เงินฝากธนาคาร–ออมทรัพย์', 'DR', [fsComp({ src: 'group', code: '110110', name: 'เงินฝากธนาคาร–ออมทรัพย์' })]),
      sub('เงินฝากธนาคาร–กระแสรายวัน', 'DR', [fsComp({ src: 'gl', code: '110120', name: 'เงินฝากธนาคาร–กระแสรายวัน' })]),
      tot('รวมเงินสดและเงินฝากธนาคาร', 'DR'),
    ] }),
    node({ name: 'เงินให้กู้ยืม', note: '3', nature: 'DR', children: [
      sub('ลูกหนี้เงินให้กู้', 'DR', [fsComp({ src: 'group', code: '110200', name: 'ลูกหนี้เงินให้กู้' })]),
      tot('รวมเงินให้กู้ยืม', 'DR'),
    ] }),
    node({ name: 'ดอกเบี้ยเงินให้กู้ค้างรับ', note: '4', nature: 'DR', children: [
      sub('ดอกเบี้ยค้างรับ', 'DR', [fsComp({ src: 'gl', code: '110300', name: 'ดอกเบี้ยค้างรับ' })]),
      tot('รวมดอกเบี้ยเงินให้กู้ค้างรับ', 'DR'),
    ] }),
    node({ name: 'เงินรับฝาก', note: '5', nature: 'CR', children: [
      sub('เงินรับฝากของสมาชิก', 'CR', [fsComp({ src: 'group', code: '210100', name: 'เงินรับฝาก' })]),
      tot('รวมเงินรับฝาก', 'CR'),
    ] }),
  ]);
}
// งบอัตราส่วนทางการเงิน — ยังรอสหกรณ์ยืนยันวิธีคำนวณ (อัตราส่วนต้องใช้การหาร)
function fsSeedRT() {
  const node = fsNode;
  return fsAutoStatus([node({ name: 'อัตราส่วนทางการเงิน', note: '1' })]);
}
// เลขหมายเหตุ (อ้างอิงหมายเหตุประกอบงบ) ของบรรทัดในงบฐานะการเงินตั้งต้น
function fsSetRef(list, map) { return (list || []).map(n => ({ ...n, noteRef: map[n.name] || n.noteRef || '', children: fsSetRef(n.children, map) })); }
// แปลงข้อมูลรุ่นเดิม (คำนวณ/ผลรวมรวมกลุ่มเดียว) → บรรทัด “รวม…” = ผลรวมอัตโนมัติ, ที่เหลือ = การคำนวณ
const FS_TOTAL_RE = /^รวม|^เงินสดสุทธิจาก|^เงินสดเพิ่มขึ้น/;
function fsConvertTypes(list) {
  return (list || []).map(n => {
    let x = { ...n, children: fsConvertTypes(n.children) };
    if (x.type === 'SM') x = FS_TOTAL_RE.test(x.name || '') ? { ...x, comps: [] } : { ...x, type: 'FC' };
    return x;
  });
}
const FS_SEEDS = {
  bs: () => fsConvertTypes(fsSetRef(fsSeedTree(), { 'เงินสดและเงินฝากธนาคาร': '2', 'เงินให้กู้ยืม': '3', 'ดอกเบี้ยเงินให้กู้ค้างรับ': '4', 'เงินรับฝาก': '5' })),
  pl: () => fsConvertTypes(fsSeedPL()), cf: () => fsConvertTypes(fsSeedCF()), nt: () => fsConvertTypes(fsSeedNT()), rt: () => fsConvertTypes(fsSeedRT()),
};
// ─── ตำแหน่งในต้นไม้: ผลรวมตรึงท้ายกลุ่ม · เลขลำดับสร้างจากตำแหน่ง ─────────
function fsPinSums(list) {
  const l = (list || []).map(n => ({ ...n, children: fsPinSums(n.children) }));
  return [...l.filter(n => n.type !== 'SM'), ...l.filter(n => n.type === 'SM')];
}
function fsNoteMap(tree) { const m = {}; fsFlatAll(tree).forEach(({ node }) => { m[node.id] = node.note; }); return m; }
// ไล่เลขใหม่ทั้งงบ แล้วปรับเลขที่สูตรของทุกงบอ้างถึงให้ตรงกับตำแหน่งใหม่
function fsReflow(store, stmt, nextTree) {
  const before = fsNoteMap((store[stmt] || {}).tree || []);
  const tree = fsRenumber(fsPinSums(nextTree), '');
  const after = fsNoteMap(tree);
  const remap = {};
  Object.keys(before).forEach(id => { if (before[id] && after[id] && before[id] !== after[id]) remap[before[id]] = after[id]; });
  const fix = (list, k) => (list || []).map(n => ({ ...n,
    comps: (n.comps || []).map(c => (c.src === 'fsitem' && (c.stmt || k) === stmt && remap[c.code]) ? { ...c, code: remap[c.code] } : c),
    children: fix(n.children, k) }));
  const out = {};
  Object.keys(store).forEach(k => { out[k] = { ...store[k], tree: fix(k === stmt ? tree : store[k].tree, k) }; });
  return out;
}
function fsParentOf(list, id, parent = null) {
  for (const n of list || []) { if (n.id === id) return parent; const r = fsParentOf(n.children, id, n); if (r !== undefined) return r; }
  return undefined;
}
function fsRemove(list, id) {
  let hit = null;
  const walk = (ns) => (ns || []).filter(n => { if (n.id === id) { hit = n; return false; } return true; }).map(n => ({ ...n, children: walk(n.children) }));
  const t = walk(list);
  return [t, hit];
}
// วางรายการในกลุ่ม: pos = ลำดับในกลุ่ม (นับเฉพาะที่ไม่ใช่ผลรวม) · ผลรวมไปท้ายกลุ่มเสมอ
function fsPlace(list, parentId, node, pos) {
  const ins = (sibs) => {
    const plain = sibs.filter(x => x.type !== 'SM'), sums = sibs.filter(x => x.type === 'SM');
    if (node.type === 'SM') return [...plain, ...sums, node];
    const i = (pos === 'end' || pos == null || pos === '') ? plain.length : Math.max(0, Math.min(Number(pos), plain.length));
    plain.splice(i, 0, node);
    return [...plain, ...sums];
  };
  if (!parentId) return ins(list || []);
  return (list || []).map(n => n.id === parentId ? { ...n, children: ins(n.children || []) } : { ...n, children: fsPlace(n.children || [], parentId, node, pos) });
}
function fsCalcStatus(n) {
  if (n.type === 'TX' || n.type === 'SM') return 'ok';
  if (!n.comps || !n.comps.length) return 'none';
  if (n.comps.some(c => !c.code && c.src !== 'custom' && c.src !== 'const')) return 'warn';
  return 'ok';
}
function fsAutoStatus(list) { return (list || []).map(n => ({ ...n, status: fsCalcStatus(n), children: fsAutoStatus(n.children) })); }
function fsCloneIds(list) {
  return (list || []).map(n => ({ ...n, id: fsUid('r'), comps: (n.comps || []).map(c => ({ ...c, id: fsUid('c') })), children: fsCloneIds(n.children) }));
}
// ─── เก็บสูตรแยกตามประเภทงบ ─────────────────────────────────────────
const FS_STORE_KEY = 'acct_fs_formula_v1';
const FS_VER_KEY = 'acct_fs_formula_ver';
function fsLoadStore() {
  let s = null, ver = null;
  try { const raw = localStorage.getItem(FS_STORE_KEY); if (raw) s = JSON.parse(raw); ver = localStorage.getItem(FS_VER_KEY); } catch (e) {}
  const migrate = !!s && !ver;  // ข้อมูลก่อนรุ่น 2 (ยังไม่แยก คำนวณ/ผลรวม)
  let out = {};
  FS_STATEMENTS.map(x => x.v).forEach(k => {
    const has = s && s[k];
    const v = has ? s[k] : { tree: FS_SEEDS[k](), status: 'active', savedAt: null };
    out[k] = migrate && has ? { ...v, tree: fsConvertTypes(v.tree) } : v;
  });
  // รุ่น 3: หมายเหตุประกอบงบตั้งต้นแบบบรรทัดเดียว → หัวข้อ + รายการย่อย + รวม (เฉพาะที่ยังไม่ถูกแก้)
  if (s && ver !== '3' && s.nt && (s.nt.tree || []).length === 5 && (s.nt.tree || []).every(n => !(n.children || []).length)
      && (s.nt.tree || []).map(n => n.name).join('|') === 'นโยบายการบัญชีที่สำคัญ|เงินสดและเงินฝากธนาคาร|เงินให้กู้ยืม|ดอกเบี้ยเงินให้กู้ค้างรับ|เงินรับฝาก') {
    out.nt = { ...out.nt, tree: FS_SEEDS.nt() };
  }
  Object.keys(out).forEach(k => { out = fsReflow(out, k, out[k].tree); });
  Object.keys(out).forEach(k => { out[k] = { ...out[k], tree: fsAutoStatus(out[k].tree) }; });
  if (s && ver !== '3') fsSaveStore(out);
  try { localStorage.setItem(FS_VER_KEY, '3'); } catch (e) {}
  return out;
}
function fsSaveStore(s) { try { localStorage.setItem(FS_STORE_KEY, JSON.stringify(s)); } catch (e) {} }
window.acctFsFormulaLoad = fsLoadStore;

// ─── คำนวณยอดจากรายการบัญชีที่ผ่านรายการแล้ว (ลงรายวัน) ───────────────
function fsBalances() {
  const map = {}; let docs = 0;
  (window.jvLoad ? window.jvLoad() : []).filter(v => v.status === 'posted').forEach(v => {
    docs++;
    (v.lines || []).forEach(l => {
      const k = String(l.acct || ''); if (!k) return;
      const m = map[k] || (map[k] = { dr: 0, cr: 0 });
      m.dr += Number(l.dr || 0); m.cr += Number(l.cr || 0);
    });
  });
  return { map, docs };
}
function fsCoaCodesUnder(code) {
  const tree = (window.coaLoadTree ? window.coaLoadTree(window.COA_CURRENT_YEAR) : null) || window.COA_SEED || [];
  let hit = null;
  const find = (ns) => (ns || []).forEach(n => { if (hit) return; if (String(n.code) === String(code)) hit = n; else find(n.children); });
  find(tree);
  if (!hit) return [String(code)];
  const out = [];
  const walk = (n) => { out.push(String(n.code)); (n.children || []).forEach(walk); };
  walk(hit);
  return out;
}
function fsEvaluate(tree, bal) {
  const byNote = {};
  fsFlatAll(tree).forEach(({ node }) => { if (node.note) byNote[node.note] = node; });
  const memo = {}, busy = {};
  const accBal = (codes, nature) => codes.reduce((s, k) => {
    const m = bal.map[k]; if (!m) return s;
    return s + (nature === 'CR' ? m.cr - m.dr : m.dr - m.cr);
  }, 0);
  const evalNode = (n) => {
    if (!n) return 0;
    if (memo[n.id] != null) return memo[n.id];
    if (busy[n.id]) return 0;
    busy[n.id] = true;
    const nat = n.nature || 'DR';
    let v = 0;
    (n.comps || []).forEach(c => {
      let x = 0;
      if (c.src === 'gl') x = accBal([String(c.code)], nat);
      else if (c.src === 'group') x = accBal(fsCoaCodesUnder(c.code), nat);
      else if (c.src === 'range') {
        const [a, b] = String(c.code || '').split('-').map(s => Number(s));
        x = accBal(Object.keys(bal.map).filter(k => Number(k) >= a && Number(k) <= b), nat);
      }
      else if (c.src === 'fsitem') x = evalNode(byNote[c.code]);
      else if (c.src === 'const') x = Number(c.code) || 0;
      v += (c.sign === '-' ? -1 : 1) * x;
    });
    busy[n.id] = false;
    memo[n.id] = v;
    return v;
  };
  return (n) => (n.type === 'TX' && (!n.comps || !n.comps.length)) ? null : evalNode(n);
}

// ─── คำนวณข้ามงบ: องค์ประกอบอ้างอิงบรรทัดของงบอื่นได้ (เช่น หมายเหตุประกอบงบ) ──
//  gl / group / range ใช้ฝั่งบัญชีขององค์ประกอบ (ไม่ระบุ = ฝั่งของบรรทัด)
function fsEvalStore(store, bal) {
  const idx = {};
  Object.keys(store).forEach(k => {
    idx[k] = {};
    fsFlatAll((store[k].tree || []).filter(n => n.enabled !== false)).forEach(({ node }) => { if (node.note && node.enabled !== false) idx[k][node.note] = node; });
  });
  const sib = {};
  Object.keys(store).forEach(k => { sib[k] = {}; const w = (ns) => (ns || []).forEach(n => { sib[k][n.id] = ns; w(n.children); }); w(store[k].tree || []); });
  const memo = {}, busy = {};
  const accBal = (codes, side) => codes.reduce((s, k) => {
    const m = bal.map[k]; if (!m) return s;
    return s + (side === 'CR' ? m.cr - m.dr : m.dr - m.cr);
  }, 0);
  // ยอดของรายการเมื่อถูกนำไปรวม: หัวข้อที่มีผลรวมย่อย → ใช้ผลรวมย่อย, ไม่มี → รวมรายการข้างใน
  const grp = (k, x) => {
    if (x.type !== 'TX') return [ev(k, x), x.nature || 'DR'];
    const kids = (x.children || []).filter(c => c.enabled !== false);
    const sm = kids.filter(c => c.type === 'SM');
    if (sm.length) { const t = sm[sm.length - 1]; return [ev(k, t), t.nature || 'DR']; }
    if (!kids.length) return [null, x.nature || 'DR'];
    const nat = x.nature || (kids[0] && kids[0].nature) || 'DR';
    let v = 0, any = false;
    kids.forEach(c => { const [cv, cn] = grp(k, c); if (cv == null) return; any = true; v += cn === nat ? cv : -cv; });
    return [any ? v : null, nat];
  };
  const ev = (k, n) => {
    if (!n) return 0;
    const key = k + ':' + n.id;
    if (memo[key] != null) return memo[key];
    if (busy[key]) return 0;
    busy[key] = true;
    let v = 0;
    if (n.type === 'SM') {
      const ns = ((sib[k] || {})[String(n.id).replace(/^tmp-total-/, '')] || []).filter(x => x.type !== 'SM' && x.enabled !== false);
      const nat = n.nature || 'DR';
      ns.forEach(x => { const [xv, xn] = grp(k, x); if (xv != null) v += xn === nat ? xv : -xv; });
      busy[key] = false; memo[key] = v; return v;
    }
    (n.comps || []).forEach(c => {
      const side = c.side || n.nature || 'DR';
      let x = 0;
      if (c.src === 'gl') x = accBal([String(c.code)], side);
      else if (c.src === 'group') x = accBal(fsCoaCodesUnder(c.code), side);
      else if (c.src === 'range') {
        const [a, b] = String(c.code || '').split('-').map(t => Number(t));
        x = accBal(Object.keys(bal.map).filter(t => Number(t) >= a && Number(t) <= b), side);
      }
      else if (c.src === 'fsitem') { const sk = c.stmt || k; x = ev(sk, (idx[sk] || {})[c.code]); }
      else if (c.src === 'const') x = Number(c.code) || 0;
      v += (c.sign === '-' ? -1 : 1) * x;
    });
    busy[key] = false;
    memo[key] = v;
    return v;
  };
  const valOf = (k, n) => (n.type === 'TX' && !(n.comps || []).length) ? null : ev(k, n);
  valOf.idx = idx;
  valOf.grp = grp;
  return valOf;
}

// ═════════════════════════════════════════════════════════════════
//  Modal: เพิ่ม / แทรกรายการโครงสร้างงบ
// ═════════════════════════════════════════════════════════════════
function fsPathOf(tree, id) {
  const walk = (ns, acc) => { for (const n of ns || []) { const a = [...acc, n.name]; if (n.id === id) return a; const r = walk(n.children, a); if (r) return r; } return null; };
  return (walk(tree, []) || []).join(' › ');
}
// หมวดที่วางรายการได้ (หัวข้อ) แสดงเป็นเส้นทางเต็ม เช่น สินทรัพย์ › สินทรัพย์หมุนเวียน
function fsParentOpts(tree, excludeId) {
  const out = [{ v: '', l: 'ระดับบนสุด' }];
  const walk = (ns, level, skip, acc) => (ns || []).forEach(n => {
    const sk = skip || n.id === excludeId;
    const a = [...acc, n.name];
    if (!sk && n.type === 'TX' && level < FS_MAX_LEVEL) out.push({ v: n.id, l: a.join(' › ') });
    walk(n.children, level + 1, sk, a);
  });
  walk(tree, 1, false, []);
  return out;
}
// ─── รายการที่ปิดใช้งาน: ไม่แสดงในงบ ไม่นับในยอด (รายการย่อยถูกซ่อนตาม) ──
const fsOn = (n) => n.enabled !== false;
function fsActiveTree(list) { return (list || []).filter(fsOn).map(n => ({ ...n, children: fsActiveTree(n.children) })); }
function fsNotesUnder(n) { const out = []; const w = (x) => { if (x.note) out.push(x.note); (x.children || []).forEach(w); }; w(n); return out; }
function fsMapNode(tree, id, fn) {
  return (tree || []).map(n => n.id === id ? fn(n) : (n.children ? { ...n, children: fsMapNode(n.children, id, fn) } : n));
}
// บรรทัด (ที่ยังใช้งาน) ในทุกงบ ซึ่งสูตรอ้างถึงบรรทัดนี้หรือรายการย่อยของมัน
function fsRefsToAll(store, stmt, n) {
  const notes = new Set(fsNotesUnder(n)), self = new Set(fsFlatAll([n]).map(x => x.node.id)), out = [];
  Object.keys(store).forEach(k => {
    const walk = (ns, off) => (ns || []).forEach(x => {
      const dead = off || !fsOn(x);
      if (!dead && !self.has(x.id) && (x.comps || []).some(c => c.src === 'fsitem' && (c.stmt || k) === stmt && notes.has(String(c.code)))) out.push({ k, x });
      walk(x.children, dead);
    });
    walk(store[k].tree, false);
  });
  return out;
}
// ลำดับที่ (1..n ตามลำดับแสดงผล) ของแต่ละบรรทัด
function fsSeqMap(tree) { const m = {}; fsFlatAll(tree).forEach(({ node }) => { m[node.id] = node.note; m['n:' + node.note] = node.note; }); return m; }
const FS_PICK_SRC = [...FS_STATEMENTS, { v: 'coa', l: 'ผังบัญชี' }];

// ─── ฝั่งขวาของหน้าต่างแก้ไข: เลือกงบ / ผังบัญชี แล้วกด + เพื่อหยิบเข้าสูตร ──
function FsPicker({ store, stmt, selfId, onPick }) {
  const [src, setSrc] = useState('nt');
  const [q, setQ] = useState('');
  const accounts = React.useMemo(() => (window.coaFlatAccounts ? window.coaFlatAccounts() : []).filter(x => x.enabled !== false), []);
  const rows = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    if (src === 'coa') {
      return accounts.filter(a => !n || String(a.code).includes(n) || (a.name || '').toLowerCase().includes(n)).slice(0, 200)
        .map(a => ({ key: 'a' + a.code, seq: a.code, name: a.name, tag: a.kind === 'posting' ? 'บัญชี' : 'กลุ่ม',
          comp: fsComp({ src: a.kind === 'posting' ? 'gl' : 'group', code: String(a.code), name: a.name, side: fsNatureOf(a.code) }) }));
    }
    const tree = fsActiveTree((store[src] || {}).tree || []);
    const seq = fsSeqMap(tree);
    return fsFlatAll(tree).map(x => x.node)
      .filter(nd => nd.type !== 'TX' && nd.note && !(src === stmt && nd.id === selfId))
      .filter(nd => !n || nd.name.toLowerCase().includes(n))
      .map(nd => ({ key: nd.id, seq: seq[nd.id], name: nd.name, tag: '',
        comp: fsComp({ src: 'fsitem', stmt: src, code: nd.note, name: nd.name }) }));
  }, [src, q, store, stmt, selfId, accounts]);
  return (
    <div className="fs-picker" style={{ border: '1px solid var(--border)', borderRadius: 8, display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%', overflow: 'hidden' }}>
      <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, borderBottom: '1px solid var(--divider)', background: '#FAFAFA' }}>
        <select className="cfg-input" style={{ height: 32 }} value={src} onChange={e => { setSrc(e.target.value); setQ(''); }} aria-label="เลือกงบที่ต้องการ">
          {FS_PICK_SRC.map(x => <option key={x.v} value={x.v}>{x.l}</option>)}
        </select>
        <input className="cfg-input" value={q} onChange={e => setQ(e.target.value)} placeholder={src === 'coa' ? 'ค้นหารหัสหรือชื่อบัญชี' : 'ค้นหาชื่อรายการ'} style={{ height: 32 }} />
      </div>
      <div className="fs-scroll" style={{ flex: '1 1 auto', border: 0, borderRadius: 0 }}>
        <table className="tbl" style={{ width: '100%', minWidth: 0, tableLayout: 'fixed' }}>
          <thead><tr><th style={{ width: src === 'coa' ? 66 : 46 }}>{src === 'coa' ? 'รหัส' : 'ลำดับ'}</th><th>ชื่อ</th><th style={{ width: 40 }} /></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={3} className="center muted" style={{ padding: 16 }}>ไม่พบรายการ</td></tr>}
            {rows.map(r => (
              <tr key={r.key}>
                <td className="mono" style={{ fontSize: 12 }}>{r.seq}</td>
                <td style={{ fontSize: 13, whiteSpace: 'normal', wordBreak: 'break-word', overflow: 'visible' }}>{r.name}{r.tag && <span className="chip" style={{ marginLeft: 6, fontSize: 10.5 }}>{r.tag}</span>}</td>
                <td className="center" style={{ padding: '0 4px' }}><button className="btn sm" style={{ width: 28, padding: 0, justifyContent: 'center' }} title="เพิ่มเข้าสูตร" onClick={() => onPick(r.comp)}>+</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FinStatementFormulaPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [store, setStore] = useState(fsLoadStore);
  const [stmt, setStmt]   = useState('bs');
  const [collapsed, setCollapsed] = useState({});
  const [wk, setWk]       = useState(null);
  const [wk0, setWk0]     = useState(null);
  const [qIn, setQIn] = useState(''), [fTypeIn, setFTypeIn] = useState('all');
  const [query, setQuery] = useState({ q: '', type: 'all' });
  const [preview, setPreview]   = useState(false);
  const [validation, setValidation] = useState(null);
  const [saveErr, setSaveErr] = useState(null);
  const [hlId, setHlId] = useState(null);
  // แถวที่เพิ่ง เพิ่ม/ย้าย: เลื่อนไปหาและเน้นสีสักครู่
  React.useEffect(() => {
    if (!hlId) return;
    const t0 = setTimeout(() => { const el = document.querySelector('tr[data-fs-id="' + hlId + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120);
    const t1 = setTimeout(() => setHlId(null), 2600);
    return () => { clearTimeout(t0); clearTimeout(t1); };
  }, [hlId]);
  React.useEffect(() => { setSaveErr(null); }, [wk]);

  const cur = store[stmt];
  const tree = cur.tree;
  const stmtLabel = fsStmtLabel(stmt);
  const flat = React.useMemo(() => fsFlatten(tree, collapsed), [tree, collapsed]);
  const seq = React.useMemo(() => fsSeqMap(tree), [tree]);
  const offIds = React.useMemo(() => {
    const s = new Set(); const w = (ns, off) => (ns || []).forEach(n => { const o = off || !fsOn(n); if (o) s.add(n.id); w(n.children, o); });
    w(tree, false); return s;
  }, [tree]);
  const shown = React.useMemo(() => flat.filter(({ node: n }) => {
    if (query.type !== 'all' && n.type !== query.type) return false;
    if (query.q && !n.name.includes(query.q)) return false;
    return true;
  }), [flat, query]);

  const persist = (nextTree, log, k = stmt) => {
    const r = fsReflow(store, k, nextTree);
    const next = { ...r, [k]: { ...r[k], tree: fsAutoStatus(r[k].tree), savedAt: new Date().toISOString() } };
    setStore(next); fsSaveStore(next);
    if (log) audit.log && audit.log({ module: 'บัญชี — กำหนดสูตรงบการเงิน', target: fsStmtLabel(k), ...log });
  };
  const goTab = (v) => { if (v === stmt) return; setStmt(v); setCollapsed({}); };

  const toggleItem = (n) => {
    const on = fsOn(n);
    const kids = fsFlatAll(n.children || []).length;
    const refs = on ? fsRefsToAll(store, stmt, n) : [];
    const apply = () => {
      persist(fsMapNode(tree, n.id, x => ({ ...x, enabled: !on })), {
        action: 'update', summary: (on ? 'ปิด' : 'เปิด') + 'ใช้งานรายการ “' + n.name + '”',
        changes: [{ field: 'สถานะใช้งาน', before: on ? 'ใช้งาน' : 'ปิดใช้งาน', after: on ? 'ปิดใช้งาน' : 'ใช้งาน' }],
      });
      onToast && onToast((on ? 'ปิด' : 'เปิด') + 'ใช้งานรายการ “' + n.name + '” แล้ว');
    };
    const label = (n.note || '') + ' · ' + n.name;
    if (!window.depConfirmOff) { if (!refs.length) apply(); return; }
    window.depConfirmOff(on, label, apply,
      'รายการนี้จะไม่แสดงในงบและไม่ถูกนับในยอดรวม' + (kids ? ' รวมถึงรายการย่อย ' + kids + ' รายการ' : '') + ' ข้อมูลเดิมยังคงอยู่',
      'ปิดการใช้งานรายการ',
      { effectOn: 'รายการนี้จะกลับมาแสดงในงบและถูกนับในยอดรวม',
        blocked: refs.length ? 'มีสูตรของ ' + refs.slice(0, 3).map(r => '“' + r.x.name + '”' + (r.k !== stmt ? ' (' + fsStmtLabel(r.k) + ')' : '')).join(', ') + (refs.length > 3 ? ' และอีก ' + (refs.length - 3) + ' รายการ' : '') + ' อ้างถึงรายการนี้' : null });
  };

  // ── หน้าต่างเพิ่ม / แก้ไข (งบของรายการ = wst) ─────────────────────────
  const wst = (wk && wk._stmt) || stmt;
  const wtree = (store[wst] || cur).tree;
  const plainSibs = (pid, selfId, t = wtree) => ((pid ? (fsFindById(t, pid) || {}).children : t) || []).filter(x => x.type !== 'SM' && x.id !== selfId);
  const openItem = (n) => {
    const p = fsParentOf(wtree, n.id);
    const pid = p ? p.id : '';
    const pos = n.type === 'SM' ? 'end' : String(Math.max(0, plainSibs(pid, null).findIndex(x => x.id === n.id)));
    const c = JSON.parse(JSON.stringify({ ...n, children: undefined, _stmt: stmt, _parent: pid, _pos: pos }));
    setWk(c); setWk0(c); setValidation(null);
  };
  // เพิ่มรายการ = ป๊อปอัปเดียวกับแก้ไข (ว่างไว้ให้กรอก) เลือกประเภทแล้วกำหนดสูตรได้ทันที
  // ปุ่ม “+ เพิ่ม” ในแถว: รายการใหม่อยู่ถัดลงมาจากแถวนั้น ระดับเดียวกัน
  //  · แถวผลรวม → ต่อจากหมวดนั้น · แถวหัวข้อ → เลือกได้ว่า ต่อจากหัวข้อ / เป็นรายการแรกในหัวข้อ
  const openRowAdd = (n) => {
    const p = fsParentOf(tree, n.id);
    const pid = p ? p.id : '';
    let after;
    if (n.type === 'SM' && p) {
      const gp = fsParentOf(tree, p.id); const gpid = gp ? gp.id : '';
      after = { parent: gpid, pos: String(plainSibs(gpid, null).findIndex(x => x.id === p.id) + 1), name: p.name };
    } else if (n.type === 'SM') {
      after = { parent: '', pos: String(plainSibs('', null).length), name: n.name };
    } else {
      after = { parent: pid, pos: String(plainSibs(pid, null).findIndex(x => x.id === n.id) + 1), name: n.name };
    }
    const first = n.type === 'TX' ? { parent: n.id, name: n.name } : null;
    openNew(after.parent, { after, first, nature: n.nature });
  };
  const openNew = (pid, ins) => {
    const p = pid ? fsFindById(wtree, pid) : null;
    const c = { id: fsUid('r'), _new: true, type: 'TX', nature: ((ins && ins.nature) || (p && p.nature)) || 'DR', note: '', noteRef: '', name: '', enabled: true, status: 'ok', comps: [],
      _stmt: stmt, _parent: pid || '', _pos: ins ? ins.after.pos : String(plainSibs(pid || '', null).length), _natAuto: true,
      _ins: ins ? { after: ins.after, first: ins.first } : null };
    setWk(c); setWk0(c); setValidation(null);
  };
  const setPosMode = (m) => setWk(w => (m === 'first'
    ? { ...w, _parent: w._ins.first.parent, _pos: '0' }
    : { ...w, _parent: w._ins.after.parent, _pos: w._ins.after.pos }));
  const wkDirty = wk && JSON.stringify(wk) !== JSON.stringify(wk0);
  // กด ✕ / ยกเลิก = ปิดทันที ไม่ถามยืนยัน
  const closeItem = () => { setWk(null); setWk0(null); setValidation(null); };
  const askClose = () => (wkDirty && window.acctAskDiscard) ? window.acctAskDiscard(closeItem) : closeItem();
  const setWst = (k) => setWk(w => ({ ...w, _stmt: k, _parent: '', _pos: w.type === 'SM' ? 'end' : String(plainSibs('', w.id, store[k].tree).length), noteRef: k === 'nt' ? '' : w.noteRef }));
  const setParent = (pid) => setWk(w => {
    const p = pid ? fsFindById(wtree, pid) : null;
    return { ...w, _parent: pid, _pos: w.type === 'SM' ? 'end' : String(plainSibs(pid, w.id).length), ...(w._natAuto && p && p.nature ? { nature: p.nature } : {}) };
  });
  const setType = (t) => setWk(w => {
    const nn = { ...w, type: t };
    if (t === 'SM') nn._pos = 'end';
    else if (w.type === 'SM') nn._pos = String(plainSibs(w._parent, w.id).length);
    nn.status = fsCalcStatus(nn); return nn;
  });
  const setW = (patch) => setWk(w => { const nn = { ...w, ...patch }; nn.status = fsCalcStatus(nn); return nn; });
  const addComp = (comp) => {
    const first = wk._natAuto !== false && ['gl', 'group', 'range'].includes(comp.src) && !wk.comps.some(c => ['gl', 'group', 'range'].includes(c.src));
    setW(first && comp.side ? { comps: [...wk.comps, comp], nature: comp.side } : { comps: [...wk.comps, comp] });
  };
  const removeComp = (cid) => setW({ comps: wk.comps.filter(c => c.id !== cid) });
  const setComp = (cid, patch) => setW({ comps: wk.comps.map(c => c.id === cid ? { ...c, ...patch } : c) });
  const moveComp = (cid, dir) => {
    const l = [...wk.comps]; const i = l.findIndex(c => c.id === cid); const j = i + dir;
    if (i < 0 || j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]]; setW({ comps: l });
  };
  // ตรวจสูตรตอนบันทึก: ผิด = ไม่บันทึก (แจ้งในป๊อปอัป) · ยังไม่มีองค์ประกอบ = บันทึกได้แต่แจ้งไว้
  const checkItem = () => {
    if (!wk.name.trim()) return 'กรุณาระบุรายละเอียด';
    if (wk.type !== 'FC') return null;
    const idx = evalStore.idx || {};
    const comps = wk.comps || [];
    if (wk.note && comps.some(c => c.src === 'fsitem' && (c.stmt || wst) === wst && String(c.code) === String(wk.note))) return 'สูตรอ้างอิงรายการนี้เอง — เอาองค์ประกอบที่อ้างตัวเองออกก่อนบันทึก';
    const miss = comps.filter(c => c.src === 'fsitem' && !(idx[c.stmt || wst] || {})[c.code]);
    if (miss.length) return 'สูตรอ้างถึงรายการที่ไม่มีหรือปิดใช้งาน: ' + miss.map(c => c.name).join(', ');
    return null;
  };
  const saveItem = () => {
    const err = checkItem();
    if (err) { setSaveErr(err); return; }
    const emptyNote = wk.type === 'FC' && !(wk.comps || []).length ? ' (ยังไม่มีองค์ประกอบสูตร)' : '';
    if (wk._new) {
      const { _new, _parent: np, _pos: npos, _natAuto, _ins, ...nn } = wk;
      const node = { ...nn, name: nn.name.trim(), comps: nn.type === 'SM' ? [] : nn.comps, children: [] };
      const { _stmt: k0, ...node2 } = node;
      persist(fsPlace(wtree, np, node2, npos), { action: 'create', summary: 'เพิ่มรายการ “' + node.name + '”' }, wst);
      if (wst !== stmt) { setStmt(wst); setCollapsed({}); }
      else if (np) setCollapsed(c => ({ ...c, [np]: false }));
      setHlId(node.id);
      closeItem();
      window.acctSaved('เพิ่มรายการ “' + node.name + '” เรียบร้อยแล้ว' + emptyNote, onToast);
      return;
    }
    if (!wkDirty) { closeItem(); return; }
    const { children, _parent, _pos, _stmt, _natAuto, ...patch } = wk;
    if (patch.type === 'SM') patch.comps = [];
    const ch = [];
    if (wk0.name !== wk.name) ch.push({ field: 'ชื่อรายการ', before: wk0.name, after: wk.name });
    if (wk0.type !== wk.type) ch.push({ field: 'ประเภทแสดงผล', before: FS_TYPE[wk0.type].l, after: FS_TYPE[wk.type].l });
    if ((wk0.noteRef || '') !== (wk.noteRef || '')) ch.push({ field: 'หมายเหตุ', before: wk0.noteRef || '—', after: wk.noteRef || '—' });
    if (wk0.nature !== wk.nature) ch.push({ field: 'ฝั่งบัญชี', before: wk0.nature || '—', after: wk.nature || '—' });
    if (JSON.stringify(wk0.comps) !== JSON.stringify(wk.comps)) ch.push({ field: 'องค์ประกอบสูตร', before: wk0.comps.length + ' รายการ', after: wk.comps.length + ' รายการ' });
    let next = fsMapNode(wtree, wk.id, x => ({ ...x, ...patch, children: x.children }));
    if (_parent !== wk0._parent || _pos !== wk0._pos || wk.type !== wk0.type) {
      const [t, node] = fsRemove(next, wk.id);
      next = fsPlace(t, _parent, node, _pos);
      if (_parent !== wk0._parent || _pos !== wk0._pos) {
        const pn = _parent ? (fsFindById(wtree, _parent) || {}).name : 'ระดับบนสุด';
        ch.push({ field: 'ตำแหน่ง', before: wk0.note || '—', after: pn + (_pos === 'end' ? ' (ท้ายกลุ่ม)' : ' ลำดับที่ ' + (Number(_pos) + 1)) });
      }
      if (_parent) setCollapsed(c => ({ ...c, [_parent]: false }));
      if (_parent !== wk0._parent) setHlId(wk.id);
    }
    persist(next, { action: 'update', summary: 'แก้ไขรายการ “' + wk.name + '”', changes: ch }, wst);
    closeItem();
    window.acctSaved('บันทึกรายการ “' + wk.name + '” เรียบร้อยแล้ว' + emptyNote, onToast);
  };

  // ── ยอดเงิน (คำนวณข้ามงบ) ─────────────────────────────────────
  const bal = React.useMemo(() => fsBalances(), [wk && wk.id, preview]);
  const evalStore = React.useMemo(() => {
    const st = wk ? { ...store, [wst]: { ...store[wst], tree: fsMapNode(wtree, wk.id, x => ({ ...x, ...wk, children: x.children })) } } : store;
    return fsEvalStore(st, bal);
  }, [wk, store, wst, bal]);
  const compAmt = (c) => ['gl', 'group', 'range', 'fsitem', 'const'].includes(c.src)
    ? evalStore(wst, { id: 'tmp-' + c.id, type: 'FC', nature: wk.nature, comps: [c] }) : null;
  const wkTotal = wk && wk.type === 'FC' ? evalStore(wst, { ...wk, id: 'tmp-total-' + wk.id }) : null;
  // ผลรวม: รายการระดับเดียวกันในกลุ่มที่เลือก (ไม่นับผลรวมอื่นและรายการที่ปิดใช้งาน)
  const sumRows = wk && wk.type === 'SM' ? plainSibs(wk._parent, wk.id).filter(fsOn).map(x => {
    const [v, nat] = evalStore.grp(wst, x);
    const plus = nat === (wk.nature || 'DR');
    return { x, v, plus, signed: v == null ? 0 : (plus ? v : -v) };
  }) : [];
  const sumTotal = sumRows.reduce((a, r) => a + r.signed, 0);
  const parentOpts = React.useMemo(() => wk ? fsParentOpts(wtree, wk.id) : [], [wtree, wk && wk.id, wst]);
  // ตำแหน่งของรายการใหม่ (แสดงในป๊อปอัป)
  const posInfo = (() => {
    if (!wk) return {};
    const ins = wk._ins, same = wk._stmt === stmt;
    const isAfter = ins && same && wk._parent === ins.after.parent && wk._pos === ins.after.pos;
    const isFirst = ins && same && ins.first && wk._parent === ins.first.parent && wk._pos === '0';
    if (wk._new && (isAfter || isFirst)) {
      const opts = [{ v: 'after', l: 'ต่อจาก “' + ins.after.name + '”' }].concat(ins.first ? [{ v: 'first', l: 'เป็นรายการแรกใน “' + ins.first.name + '”' }] : []);
      return { mode: isFirst ? 'first' : 'after', opts, fixed: opts.length < 2 };
    }
    if (wk._new) return { mode: 'end', opts: [{ v: 'end', l: 'ท้ายหมวด' }], fixed: true };
    return { mode: 'keep', opts: [{ v: 'keep', l: wk._parent !== wk0._parent ? 'ท้ายหมวด' : 'ตำแหน่งเดิม' }], fixed: true };
  })();
  // อ้างอิงหมายเหตุ: เลือกจากข้อหลักในหมายเหตุประกอบงบการเงิน
  const noteOpts = React.useMemo(() => {
    const o = fsFlatAll(fsActiveTree((store.nt || {}).tree || [])).map(x => x.node).filter(n => n.note && !String(n.note).includes('.'));
    return o.map(n => ({ v: String(n.note), l: n.note + ' · ' + n.name }));
  }, [store]);
  const posOpts = wk && wk.type !== 'SM' ? (() => {
    const sb = plainSibs(wk._parent, wk.id);
    return [...sb.map((x, i) => ({ v: String(i), l: 'ลำดับที่ ' + (i + 1) + ' (ก่อน ' + x.name + ')' })), { v: String(sb.length), l: 'ลำดับที่ ' + (sb.length + 1) + ' (ท้ายกลุ่ม)' }];
  })() : [];
  const refLabel = (c) => {
    if (c.src === 'gl' || c.src === 'group' || c.src === 'range') return 'ผังบัญชี';
    if (c.src === 'fsitem') return fsStmtLabel(c.stmt || wst);
    return FS_SRC_LABEL[c.src] || c.src;
  };
  const refCode = (c) => c.code || '—';

  const validate = () => {
    let ok = 0, warn = 0, bad = 0; const issues = [];
    const idx = evalStore.idx;
    const walk = (nodes) => nodes.forEach(n => {
      const comps = n.comps || [];
      const selfRef = comps.some(c => c.src === 'fsitem' && (c.stmt || wst) === wst && c.code === n.note);
      const missing = comps.filter(c => c.src === 'fsitem' && !(idx[c.stmt || wst] || {})[c.code]);
      if (selfRef) { bad++; issues.push({ tone: 'bad', text: `“${n.name}” อ้างอิงตัวเอง` }); }
      else if (missing.length) { bad++; issues.push({ tone: 'bad', text: `“${n.name}” อ้างถึงรายการที่ไม่มีหรือปิดใช้งาน (${missing.map(c => c.name).join(', ')})` }); }
      else if (n.type === 'FC' && !comps.length) { warn++; issues.push({ tone: 'warn', text: `“${n.name}” ยังไม่มีองค์ประกอบสูตร` }); }
      else if (n.type !== 'TX') ok++;
      if (n.children) walk(n.children);
    });
    walk(fsActiveTree(wk._new ? fsPlace(wtree, wk._parent, { ...wk, children: [] }, wk._pos) : fsMapNode(wtree, wk.id, x => ({ ...x, ...wk, children: x.children }))));
    setValidation({ ok, warn, bad, issues: issues.slice(0, 8) });
  };

  const applyQ = () => setQuery({ q: qIn.trim(), type: fTypeIn });
  const resetQ = () => { setQIn(''); setFTypeIn('all'); setQuery({ q: '', type: 'all' }); };
  const collapseAll = () => { const c = {}; const walk = ns => ns.forEach(n => { if (n.children && n.children.length) { c[n.id] = true; walk(n.children); } }); walk(tree); setCollapsed(c); };
  const prevVal = React.useMemo(() => fsEvalStore(store, bal), [store, bal]);
  // แถวแบบงบจริง: เรียง/ย่อหน้าตามงบ + แถว “เพิ่มรายการในหมวดนี้” ท้ายแต่ละหมวด
  const seqNo = React.useMemo(() => { const m = {}; fsFlatAll(tree).forEach(({ node }, i) => { m[node.id] = i + 1; }); return m; }, [tree]);
  const filtering = !!query.q || query.type !== 'all';
  const stRows = React.useMemo(() => {
    const hit = (n) => (query.type === 'all' || n.type === query.type) && (!query.q || n.name.includes(query.q));
    const out = [];
    if (filtering) {
      // ค้นหา: แสดงแถวที่ตรง + หมวดแม่ (จาง) ให้รู้ว่าอยู่หมวดไหน
      const walk = (ns, level) => {
        let any = false;
        (ns || []).forEach(n => {
          const pos = out.length;
          const kid = walk(n.children, level + 1);
          if (hit(n) || kid) { out.splice(pos, 0, { node: n, level, hasKids: (n.children || []).length > 0, ctx: !hit(n) }); any = true; }
        });
        return any;
      };
      walk(tree, 0);
      return out;
    }
    const walk = (ns, level) => (ns || []).forEach(n => {
      out.push({ node: n, level, hasKids: (n.children || []).length > 0 });
      if (n.type === 'TX' && !collapsed[n.id]) walk(n.children, level + 1);
    });
    walk(tree, 0);
    return out;
  }, [tree, collapsed, filtering, query]);

  return (
    <div className="fs-page sc-page" data-screen-label="หน้ากำหนดสูตรงบการเงิน">
      <div className="page-actions dep-open-sticky" ref={window.acctStickyRef}>
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>กำหนดสูตรงบการเงิน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>โครงสร้าง รายการ และสูตรของงบการเงิน หมายเหตุประกอบงบ และงบอัตราส่วนทางการเงิน</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flex: '0 0 auto' }}>
          <button className="btn sm" data-keep-top="" onClick={() => setPreview(true)}><Icon name="report" /> แสดงตัวอย่างงบ</button>
          <button className="btn primary sm" data-keep-top="" onClick={() => openNew('')}><Icon name="plus" /> เพิ่มรายการ</button>
        </div>
      </div>

      <div className="search-card">
        <div className="toolbar" style={{ marginBottom: 12, flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="search" style={{ flex: '0 1 340px', width: 340, minWidth: 0, height: 32, boxSizing: 'border-box' }}>
            <Icon name="search" size={14} />
            <input value={qIn} onChange={e => setQIn(e.target.value)} style={{ height: 32, width: '100%', minWidth: 0 }}
                   onKeyDown={e => { if (e.key === 'Enter') applyQ(); }} placeholder="ค้นหาชื่อรายการ" />
          </div>
          <select className="filter-select" style={{ width: 160, height: 32 }} value={fTypeIn} onChange={e => setFTypeIn(e.target.value)}>
            <option value="all">ทุกประเภทแสดงผล</option>
            <option value="TX">ข้อความ</option>
            <option value="FC">คำนวณ</option>
            <option value="SM">ผลรวม</option>
          </select>
          <button className="btn primary pa-tb-btn" onClick={applyQ}>ค้นหา</button>
          <button className="btn pa-tb-btn" onClick={resetQ}>รีเซ็ต</button>
          <button className="btn pa-tb-btn" onClick={() => setCollapsed({})}>ขยายทั้งหมด</button>
          <button className="btn pa-tb-btn" onClick={collapseAll}>ย่อทั้งหมด</button>
        </div>
        <div className="tabs-bar" style={{ marginBottom: 12 }}>
          {FS_STATEMENTS.map(s => (
            <button key={s.v} className={"tab" + (s.v === stmt ? ' active' : '')} onClick={() => goTab(s.v)}>{s.l}</button>
          ))}
        </div>
        <div className="table-wrap" style={{ border: 0, overflowX: 'auto' }}>
          <table className="tbl fs-st-tbl" style={{ width: '100%', minWidth: 760 }}>
            <thead>
              <tr>
                <th className="center" style={{ width: 56 }}>ลำดับ</th>
                <th>{stmtLabel}</th>
                <th className="center" style={{ width: 104 }}>ประเภท</th>
                <th className="center" style={{ width: 84 }}>หมายเหตุ</th>
                <th className="center" style={{ width: 84 }}>ใช้งาน</th>
                <th className="center" style={{ width: 70 }}>ประวัติ</th><th className="center" style={{ width: 196 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {stRows.length === 0 && <tr><td colSpan={7} className="empty-state" style={{ padding: 28 }}>
                {tree.length === 0 ? '— ยังไม่มีรายการ —' : '— ไม่พบรายการตามเงื่อนไข —'}
              </td></tr>}
              {stRows.map((r) => {
                const n = r.node, off = offIds.has(n.id), isOpen = !collapsed[n.id];
                return (
                  <tr key={n.id} data-fs-id={n.id} className={"fs-st-row t-" + n.type + (r.level === 0 ? ' top' : '') + (off ? ' is-off' : '') + (r.ctx ? ' ctx' : '') + (hlId === n.id ? ' hl' : '')}>
                    <td className="center mono fs-st-no">{seqNo[n.id]}</td>
                    <td className="fs-st-name">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: r.level * 22 }}>
                        {r.hasKids && n.type === 'TX' && !filtering
                          ? <button className={"bud-caret" + (isOpen ? ' open' : '')} onClick={() => setCollapsed(c => ({ ...c, [n.id]: !c[n.id] }))} aria-label={isOpen ? 'ยุบ' : 'ขยาย'}><Icon name="chevRight" size={13} /></button>
                          : <span className="bud-caret leaf" />}
                        <span className="fs-st-text">{n.name}</span>
                      </div>
                    </td>
                    <td className="center"><span className={"pill " + FS_TYPE[n.type].tone}>{FS_TYPE[n.type].l}</span></td>
                    <td className="center mono">{n.noteRef || ''}</td>
                    <td className="center">{window.ConstSwitch && <window.ConstSwitch on={fsOn(n)} onClick={() => toggleItem(n)} />}</td>
                    <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติรายการงบการเงิน" module="บัญชี — กำหนดสูตรงบการเงิน" code={String(seqNo[n.id] || '')} name={n.name} match={[n.name]} smp="เพิ่มรายการงบการเงิน" />}</td>
<td>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button className="btn sm ex-row-btn add" title="เพิ่มรายการถัดลงมาจากแถวนี้" onClick={() => openRowAdd(n)}><Icon name="plus" size={13} /> เพิ่ม</button>
                        <window.AcctCstEditBtn onClick={() => openItem(n)} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {wk && (
        <>
          <div className="modal-backdrop" />
          <div className="modal-card fs-builder-modal" role="dialog" aria-modal="true"
               style={{ width: 960, maxWidth: '96vw', overflow: 'hidden', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 112px)' }}>
            <div className="modal-head" style={{ flex: '0 0 auto' }}>
              <div className="gc-modal-ico"><Icon name={wk._new ? 'plus' : 'edit'} /></div>
              <div style={{ minWidth: 0 }}>
                <h2>{wk._new ? (posInfo.mode === 'after' ? 'เพิ่มรายการต่อจาก “' + wk._ins.after.name + '”' : posInfo.mode === 'first' ? 'เพิ่มรายการแรกใน “' + wk._ins.first.name + '”' : 'เพิ่มรายการ') : 'แก้ไขรายการ'}</h2>
                {!wk._new && <div className="muted" style={{ fontSize: 11 }}>{fsStmtLabel(wst)} · {wk0.name}</div>}
              </div>
              <span className="spacer" />
              <button className="close-btn" onClick={askClose} aria-label="ปิด"><Icon name="close" /></button>
            </div>
            <div className="modal-body fs-builder-body" style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ flex: '0 0 auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.3fr) minmax(0,1.3fr)', gap: 12, marginBottom: 10 }}>
                <div className="bud-fld"><label className="lt-modal-label">งบ</label>
                  <select className="cfg-input" value={wst} disabled={!wk._new} onChange={e => setWst(e.target.value)}>
                    {FS_STATEMENTS.map(x => <option key={x.v} value={x.v}>{x.l}</option>)}
                  </select></div>
                <div className="bud-fld"><label className="lt-modal-label">หมวด</label>
                  <select className="cfg-input" value={wk._parent} onChange={e => setParent(e.target.value)}>
                    {parentOpts.map(o => <option key={o.v || 'top'} value={o.v}>{o.l}</option>)}
                  </select></div>
                <div className="bud-fld"><label className="lt-modal-label">ตำแหน่ง</label>
                  <select className="cfg-input" value={posInfo.mode} disabled={posInfo.fixed} onChange={e => setPosMode(e.target.value)}>
                    {(posInfo.opts || []).map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                  </select></div>
              </div>
              {(() => {
                const natOn = wk.type !== 'TX', noteOn = wk.type === 'FC' && wst !== 'nt' && wst !== 'rt';
                const noteHas = !wk.noteRef || noteOpts.some(o => o.v === String(wk.noteRef));
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr) minmax(0,.7fr) minmax(0,1.6fr)', gap: 12, alignItems: 'end', marginBottom: 14 }}>
                    <div className="bud-fld"><label className="lt-modal-label">รายละเอียด <span className="cfg-required">*</span></label>
                      <input className="cfg-input" value={wk.name} autoFocus={!!wk._new} onChange={e => setW({ name: e.target.value })} placeholder="ชื่อบรรทัดที่แสดงในงบ" /></div>
                    <div className="bud-fld"><label className="lt-modal-label">ประเภทแสดงผล</label>
                      <select className="cfg-input" value={wk.type} onChange={e => setType(e.target.value)}>
                        {FS_TYPE_OPTS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                      </select></div>
                    <div className="bud-fld"><label className="lt-modal-label">ฝั่งบัญชี</label>
                      <select className="cfg-input" value={natOn ? (wk.nature || 'DR') : ''} disabled={!natOn} onChange={e => setW({ nature: e.target.value, _natAuto: false })}>
                        {!natOn && <option value="">—</option>}
                        <option value="DR">DR</option><option value="CR">CR</option>
                      </select></div>
                    <div className="bud-fld"><label className="lt-modal-label">อ้างอิงหมายเหตุ</label>
                      <select className="cfg-input" value={noteOn ? (wk.noteRef || '') : ''} disabled={!noteOn} onChange={e => setW({ noteRef: e.target.value })}>
                        <option value="">{noteOn ? 'ไม่อ้างอิง' : '—'}</option>
                        {noteOn && !noteHas && <option value={wk.noteRef}>{wk.noteRef} · ไม่พบในหมายเหตุประกอบงบ</option>}
                        {noteOn && noteOpts.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                      </select></div>
                  </div>
                );
              })()}
              </div>

              {wk.type === 'TX' ? (
                <div className="fs-tx-box">ประเภทข้อความไม่ต้องกำหนดสูตร — กดบันทึกได้เลย</div>
              ) : wk.type === 'SM' ? (
                <div className="fs-comp-wrap fs-scroll" style={{ flex: '1 1 auto' }}>
                  <table className="tbl fs-comp-tbl" style={{ width: '100%', minWidth: 0, tableLayout: 'fixed' }}>
                    <thead><tr>
                      <th style={{ width: 90 }}>ลำดับที่</th>
                      <th>รายการที่นำมารวม</th>
                      <th style={{ width: 84 }} className="center">ฝั่งบัญชี</th>
                      <th style={{ width: 70 }} className="center">บวก/ลบ</th>
                      <th style={{ width: 130 }} className="right">ยอดเงิน</th>
                    </tr></thead>
                    <tbody>
                      {sumRows.length === 0 && <tr><td colSpan={5} className="center muted" style={{ padding: 18 }}>ยังไม่มีรายการในหมวดนี้</td></tr>}
                      {sumRows.map(r => (
                        <tr key={r.x.id}>
                          <td className="mono">{r.x.note}</td>
                          <td style={{ whiteSpace: 'normal' }}>{r.x.name}</td>
                          <td className="center">{r.x.nature || '—'}</td>
                          <td className="center">{r.plus ? 'บวก' : 'ลบ'}</td>
                          <td className="right mono">{r.v == null ? '—' : fsMoney(r.v)}</td>
                        </tr>
                      ))}
                    </tbody>
                    {sumRows.length > 0 && (
                      <tfoot><tr>
                        <td colSpan={4} className="right"><b>ยอดรวมรายการนี้</b></td>
                        <td className="right mono"><b>{fsMoney(sumTotal)}</b></td>
                      </tr></tfoot>
                    )}
                  </table>
                </div>
              ) : (
                <div style={{ flex: '1 1 auto', minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 280px', gap: 12, alignItems: 'stretch' }}>
                  <div style={{ minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="fs-comp-wrap fs-scroll" style={{ flex: '1 1 auto' }}>
                      <table className="tbl fs-comp-tbl" style={{ width: '100%', minWidth: 0, tableLayout: 'fixed' }}>
                        <thead>
                          <tr>
                            <th style={{ width: 42 }} className="center">แสดง</th>
                            <th style={{ width: 72 }}>ฝั่งบัญชี</th>
                            <th style={{ width: 74 }}>การกระทำ</th>
                            <th style={{ width: 128 }}>อ้างอิงจากงบ</th>
                            <th>ชื่อ</th>
                            <th style={{ width: 104 }} className="right">ยอดเงิน</th>
                            <th style={{ width: 40 }} className="center" />
                          </tr>
                        </thead>
                        <tbody>
                          {wk.comps.length === 0 && <tr><td colSpan={7} className="center muted" style={{ padding: 18 }}>เลือกรายการจากด้านขวา แล้วกด + เพื่อเพิ่มเข้าสูตร</td></tr>}
                          {wk.comps.map(c => {
                            const acct = c.src === 'gl' || c.src === 'group' || c.src === 'range';
                            const v = compAmt(c);
                            return (
                              <tr key={c.id}>
                                <td className="center"><input type="checkbox" className="ct-check" checked={c.show !== false} onChange={e => setComp(c.id, { show: e.target.checked })} /></td>
                                <td>{acct
                                  ? <select className="cfg-input sm" style={{ width: 58 }} value={c.side || wk.nature || 'DR'} onChange={e => setComp(c.id, { side: e.target.value })}><option value="DR">DR</option><option value="CR">CR</option></select>
                                  : <span className="muted">—</span>}</td>
                                <td><select className="cfg-input sm" style={{ width: 62 }} value={c.sign} onChange={e => setComp(c.id, { sign: e.target.value })}><option value="+">บวก</option><option value="-">ลบ</option></select></td>
                                <td style={{ fontSize: 12.5, whiteSpace: 'normal', wordBreak: 'break-word' }}>{refLabel(c)}</td>
                                <td style={{ fontSize: 12.5, whiteSpace: 'normal', wordBreak: 'break-word' }}><span className="mono" style={{ marginRight: 6 }}>{refCode(c)}</span>{c.name}</td>
                                <td className="right mono" style={{ whiteSpace: 'nowrap' }}>{v == null ? '—' : fsMoney(v)}</td>
                                <td className="center">
                                  <button className="acct-del-btn" title="เอาออกจากสูตร" onClick={() => removeComp(c.id)} dangerouslySetInnerHTML={{ __html: FS_TRASH12 }} />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        {wk.comps.length > 0 && (
                          <tfoot><tr>
                            <td colSpan={5} className="right"><b>ยอดรวมรายการนี้</b></td>
                            <td className="right mono"><b>{wkTotal == null ? '—' : fsMoney(wkTotal)}</b></td>
                            <td />
                          </tr></tfoot>
                        )}
                      </table>
                    </div>
                    {validation && (
                      <div className="fs-validation" style={{ flex: '0 0 auto', maxHeight: 130, overflowY: 'auto', marginTop: 0 }}>
                        <div className="fs-val-summary">
                          <span className="fs-val-chip ok"><Icon name="check" size={13} /> สูตรถูกต้อง {validation.ok} รายการ</span>
                          <span className="fs-val-chip warn"><Icon name="info" size={13} /> ต้องตรวจสอบ {validation.warn} รายการ</span>
                          <span className="fs-val-chip bad"><Icon name="close" size={13} /> ไม่ถูกต้อง {validation.bad} รายการ</span>
                        </div>
                        {validation.issues.length > 0 && (
                          <ul className="fs-val-list">
                            {validation.issues.map((it, i) => <li key={i} className={"fs-val-item " + it.tone}><Icon name={it.tone === 'bad' ? 'close' : 'info'} size={12} /> {it.text}</li>)}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                  <FsPicker store={store} stmt={wst} selfId={wk.id} onPick={addComp} />
                </div>
              )}
            </div>
            <div className="jv-actionbar fs-builder-foot" style={{ flex: '0 0 auto', position: 'static', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
              {saveErr && <div className="dep-error" style={{ margin: '0 auto 0 0', minWidth: 0, flex: '1 1 auto' }}><Icon name="info" size={13} /> {saveErr}</div>}
              <button className="btn" onClick={askClose}>ยกเลิก</button>
              <button className="btn primary" onClick={saveItem}><Icon name="check" /> บันทึก</button>
            </div>
          </div>
        </>
      )}

      {preview && prevVal && <FsPreviewModal tree={fsActiveTree(tree)} stmtLabel={stmtLabel} docs={bal.docs} valOf={(n) => prevVal(stmt, n)} onClose={() => setPreview(false)} />}
    </div>
  );
}

Object.assign(window, { FinStatementFormulaPage });
