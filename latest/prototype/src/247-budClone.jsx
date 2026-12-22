// ════════════════════════════════════════════════════════════════════
//  ระบบงานบัญชี › ค่าคงที่ — กำหนดโครงสร้างงบประมาณ
//  ผังต้นไม้ 3 ระดับ · เพิ่ม / แทรก / แก้ไข / ลบ · ผูกรหัสผังบัญชี (GL)
//  รวมยอดจากหมวดย่อยขึ้นหมวดใหญ่อัตโนมัติ — ใช้เป็นค่าคงที่งบประมาณประจำปี
// ════════════════════════════════════════════════════════════════════

// ─── localStorage ───────────────────────────────────────────────────
function budClone(list) {
  return (list || []).map(n => ({ ...n, children: budClone(n.children) }));
}
function budLoad() {
  try {
    const saved = localStorage.getItem('budget_structure_v2');
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return budClone(window.BUDGET_SEED);
}
function budSave(list) {
  try { localStorage.setItem('budget_structure_v2', JSON.stringify(list)); } catch (e) {}
}
function budCfgLoad() {
  try {
    const s = localStorage.getItem('budget_codecfg');
    if (s) return { ...window.BUD_CODECFG_DEFAULT, ...JSON.parse(s) };
  } catch (e) {}
  return { ...window.BUD_CODECFG_DEFAULT };
}
function budCfgSave(cfg) {
  try { localStorage.setItem('budget_codecfg', JSON.stringify(cfg)); } catch (e) {}
}

// ─── tree helpers ───────────────────────────────────────────────────
let _budSeq = 0;
const budUid = () => 'BN-' + Date.now().toString(36) + '-' + (++_budSeq);

function budRemove(list, id) {
  return list.filter(n => n.id !== id).map(n => ({ ...n, children: budRemove(n.children || [], id) }));
}
function budUpdate(list, id, patch) {
  return list.map(n => n.id === id
    ? { ...n, ...patch }
    : { ...n, children: budUpdate(n.children || [], id, patch) });
}
function budAddChild(list, parentId, child) {
  return list.map(n => n.id === parentId
    ? { ...n, children: [...(n.children || []), child] }
    : { ...n, children: budAddChild(n.children || [], parentId, child) });
}
function budInsertAfter(list, siblingId, node) {
  const idx = list.findIndex(n => n.id === siblingId);
  if (idx >= 0) { const c = [...list]; c.splice(idx + 1, 0, node); return c; }
  return list.map(n => ({ ...n, children: budInsertAfter(n.children || [], siblingId, node) }));
}
function budFind(list, id, parent = null, level = 1) {
  for (const n of list) {
    if (n.id === id) return { node: n, parent, level };
    const r = budFind(n.children || [], id, n, level + 1);
    if (r) return r;
  }
  return null;
}
function budCountLeaves(list) {
  let c = 0;
  const walk = (ns) => ns.forEach(n => (n.children && n.children.length) ? walk(n.children) : c++);
  walk(list);
  return c;
}

// ─── auto-code generation ───────────────────────────────────────────
function budNextRootCode(list, cfg) {
  const nums = list.map(n => parseInt(n.code, 10)).filter(x => !isNaN(x));
  const mx = nums.length ? Math.max(...nums) : 0;
  return String(mx + 1).padStart(cfg.rootLen, '0');
}
function budNextChildCode(parent, cfg, childLevel) {
  const append = childLevel === 2 ? cfg.lvl2Append : cfg.lvl3Append;
  const sibs = parent.children || [];
  let mx = 0;
  sibs.forEach(s => {
    const tail = String(s.code).slice(String(parent.code).length).replace(/\D/g, '');
    const n = parseInt(tail, 10);
    if (!isNaN(n) && n > mx) mx = n;
  });
  return String(parent.code) + (cfg.separator || '') + String(mx + 1).padStart(append, '0');
}

// ════════════════════════════════════════════════════════════════════
//  Node editor modal — add-root / add-child / insert / edit
// ════════════════════════════════════════════════════════════════════
function BudgetNodeModal({ mode, parent: parent0, level: level0, cfg, draft0, onClose, onSubmit, onDelete, parentOpts }) {
  const isEdit = mode === 'edit';
  // ปุ่ม "เพิ่มหมวด" ด้านบน: เลือกหมวดแม่ได้ (ไม่เลือก = หมวดหลักระดับ 1)
  const pickParent = mode === 'add-any';
  const [pid, setPid] = useState('');
  const pickOpt = pickParent && pid ? (parentOpts || []).find(o => o.node.id === pid) : null;
  const parent = pickParent ? (pickOpt ? pickOpt.node : null) : parent0;
  const level = pickParent ? (pickOpt ? pickOpt.level + 1 : 1) : level0;

  const [code, setCode]   = useState(isEdit ? draft0.code : '');
  const auto = !isEdit;   // เพิ่มใหม่: ระบบเติมรหัสถัดไปให้เสมอ (แก้ในช่องได้)
  const [name, setName]   = useState(isEdit ? draft0.name : '');
  const [type, setType]   = useState(isEdit ? draft0.type : (parent ? parent.type : 'operating'));
  const [nature, setNat]  = useState(isEdit ? draft0.nature : (parent ? parent.nature : 'expense'));
  const [gl, setGl]       = useState(isEdit ? (draft0.gl || '') : '');
  const [note, setNote]   = useState(isEdit ? (draft0.note || '') : '');
  const [enabled, setEn]  = useState(isEdit ? !!draft0.enabled : true);
  const [error, setError] = useState('');

  // รหัสที่ระบบเสนอให้ (auto)
  const suggested = React.useMemo(() => {
    if (level === 1) return budNextRootCode(window.__budListRef || [], cfg);
    if (parent) return budNextChildCode(parent, cfg, level);
    return '';
  }, [level, parent, cfg]);

  useEffect(() => { if (auto && !isEdit) setCode(suggested); }, [auto, suggested, isEdit]);
  // เปลี่ยนหมวดแม่ → ประเภท/ลักษณะตามหมวดแม่
  useEffect(() => { if (pickParent && parent) { setType(parent.type); setNat(parent.nature); } }, [pid]);

  const glGroups = React.useMemo(() => {
    // ดึงบัญชีจากค่าคงที่ "ผังบัญชี" (data-coa.js) จัดกลุ่มตามหมวดบัญชี
    const by = {};
    (window.coaFlatAccounts ? window.coaFlatAccounts() : []).forEach(a => {
      const label = window.acctCatLabel('type', a.catType);
      (by[label] = by[label] || []).push(a);
    });
    Object.keys(by).forEach(k => by[k].sort((x, y) => x.code.localeCompare(y.code)));
    const order = (window.ACCT_CAT_OPTS && window.ACCT_CAT_OPTS.type ? window.ACCT_CAT_OPTS.type : []).map(o => window.acctCatLabel('type', o.v));
    const ordered = {};
    order.forEach(lbl => { if (by[lbl]) ordered[lbl] = by[lbl]; });
    Object.keys(by).forEach(lbl => { if (!ordered[lbl]) ordered[lbl] = by[lbl]; });
    return ordered;
  }, []);

  const titleMap = {
    'add-root': 'เพิ่มหัวข้อหลัก',
    'add-child': (level === 2 ? 'เพิ่มหัวข้อย่อยใต้ ' : 'เพิ่มรายการใต้ ') + (parent ? parent.code + ' · ' + parent.name : ''),
    'insert': `แทรกหมวดระดับเดียวกัน (ระดับ ${level})`,
    'edit': 'แก้ไขหมวดงบประมาณ',
    'add-any': level === 1 ? 'เพิ่มหมวดงบประมาณ (ระดับ 1)' : `เพิ่มหมวดงบประมาณ (ระดับ ${level})`,
  };

  const submit = (e) => {
    e.preventDefault();
    if (!String(code).trim()) { setError('กรุณาระบุรหัสหมวดงบประมาณ'); return; }
    if (!name.trim()) { setError('กรุณาระบุชื่อหมวดงบประมาณ'); return; }
    if (pickParent && pid && !parent) { setError('กรุณาเลือกหมวดแม่'); return; }
    onSubmit({
      parentId: pickParent ? (pid || null) : undefined,
      code: String(code).trim(),
      name: name.trim(),
      type, nature,
      gl: gl || null,
      note: note.trim(),
      enabled,
    });
  };

  const parentLabel = level === 1
    ? 'ไม่มี — เป็นหมวดหลักสูงสุด'
    : (parent ? `${parent.code} · ${parent.name}` : '—');

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={isEdit ? 'edit' : 'plus'} /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{titleMap[mode]}</h2>
            {isEdit && <div className="muted" style={{ fontSize: 11 }}>
              หมวดระดับเหนือกว่า: {parentLabel}
            </div>}
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>

        <form className="modal-body" onSubmit={submit}>
          <div className="bud-form-grid">
            {pickParent && (
              <div className="bud-fld span2">
                <label className="lt-modal-label">หมวดแม่</label>
                <select className="filter-select" style={{ width: '100%' }} value={pid} onChange={(e) => { setPid(e.target.value); setError(''); }}>
                  <option value="">ไม่มี — เป็นหมวดหลัก (ระดับ 1)</option>
                  {(parentOpts || []).map(o => (
                    <option key={o.node.id} value={o.node.id}>{'\u00A0'.repeat((o.level - 1) * 4) + o.node.code + ' · ' + o.node.name}</option>
                  ))}
                </select>
              </div>
            )}
            {/* รหัส */}
            <div className="bud-fld">
              <label className="lt-modal-label">รหัสหมวดงบประมาณ <span className="cfg-required">*</span></label>
              <input className="cfg-input mono" value={code} disabled={isEdit}
                     placeholder="เช่น 5101"
                     onChange={(e) => { setCode(e.target.value); setError(''); }} />
            </div>

            {/* ชื่อ — เต็มแถว */}
            <div className="bud-fld span2">
              <label className="lt-modal-label">ชื่อหมวดงบประมาณ <span className="cfg-required">*</span></label>
              <input className="cfg-input" value={name} autoFocus
                     placeholder="เช่น ค่าใช้จ่ายพนักงาน, งบลงทุนไอที, สวัสดิการสมาชิก"
                     onChange={(e) => { setName(e.target.value); setError(''); }} />
            </div>

            {/* ประเภทงบประมาณ */}
            <div className="bud-fld">
              <label className="lt-modal-label">ประเภทงบประมาณ</label>
              <select className="filter-select" style={{ width: '100%' }} value={type}
                      onChange={(e) => setType(e.target.value)}>
                {window.BUD_OPTS.type.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
            </div>

            {/* ลักษณะรายการ */}
            <div className="bud-fld">
              <label className="lt-modal-label">ลักษณะรายการ</label>
              <select className="filter-select" style={{ width: '100%' }} value={nature}
                      onChange={(e) => setNat(e.target.value)}>
                {window.BUD_OPTS.nature.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
            </div>

            {/* GL Account Mapping — เต็มแถว, เน้น */}
            <div className="bud-fld span2">
              <label className="lt-modal-label">
                รหัสผังบัญชีที่ผูกพัน (GL Account Mapping)
                <span className="bud-key-tag">สำคัญ</span>
              </label>
              <select className="filter-select bud-gl-select" style={{ width: '100%' }} value={gl}
                      onChange={(e) => setGl(e.target.value)}>
                <option value="">— ยังไม่ผูกผังบัญชี —</option>
                {Object.keys(glGroups).map(cls => (
                  <optgroup key={cls} label={cls}>
                    {glGroups[cls].map(a => (
                      <option key={a.code} value={a.code}>{a.code} · {a.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div className="bud-fld-hint">
                ผูกหมวดงบประมาณกับรหัสผังบัญชี เพื่อให้เวลาเบิกจ่าย ระบบบัญชีและระบบงบประมาณตัดยอดตรงกัน
              </div>
            </div>

            {/* หมายเหตุ */}
            <div className="bud-fld span2">
              <label className="lt-modal-label">หมายเหตุ</label>
              <input className="cfg-input" value={note} placeholder="หมายเหตุประกอบ (ไม่บังคับ)"
                     onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>

          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}

          <div style={{ display: 'flex', gap: 8, marginTop: 18, justifyContent: 'flex-end' }}>
            {isEdit && onDelete && <button type="button" className="btn" style={{ marginRight: 'auto', color: 'var(--danger, #cf1322)', borderColor: '#ffa39e' }} onClick={onDelete}><Icon name="close" /> ลบหมวดนี้</button>}
            <button type="button" className="btn" onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="btn primary">
              <Icon name="check" /> {isEdit ? 'บันทึกการแก้ไข' : 'บันทึกหมวดงบประมาณ'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Code-format config modal — รูปแบบรหัสอัตโนมัติ
// ════════════════════════════════════════════════════════════════════
function BudgetCodeCfgModal({ cfg, onClose, onSave }) {
  const [d, setD] = useState({ ...cfg });
  const set = (k, v) => setD(p => ({ ...p, [k]: v }));
  const sep = d.separator || '';
  const sample1 = String(5).padStart(d.rootLen, '0');
  const sample2 = sample1 + sep + String(1).padStart(d.lvl2Append, '0');
  const sample3 = sample2 + sep + String(1).padStart(d.lvl3Append, '0');

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 480 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="cog" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>ตั้งค่ารูปแบบรหัสอัตโนมัติ</h2>
            <div className="muted" style={{ fontSize: 11 }}>ระบบจะสร้างรหัสหมวดให้ตามลำดับชั้นที่กำหนด</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <label className="bud-auto-toggle" style={{ marginTop: 0, marginBottom: 12 }}>
            <input type="checkbox" checked={!!d.auto} onChange={(e) => set('auto', e.target.checked)} />
            เปิดใช้การสร้างรหัสอัตโนมัติเมื่อเพิ่มหมวดใหม่
          </label>

          <div className="bud-form-grid">
            <div className="bud-fld">
              <label className="lt-modal-label">จำนวนหลักระดับ 1</label>
              <input className="cfg-input mono" type="number" min="1" max="4" value={d.rootLen}
                     onChange={(e) => set('rootLen', Math.max(1, Number(e.target.value || 1)))} />
            </div>
            <div className="bud-fld">
              <label className="lt-modal-label">ตัวคั่นระหว่างระดับ</label>
              <select className="filter-select" style={{ width: '100%' }} value={d.separator}
                      onChange={(e) => set('separator', e.target.value)}>
                <option value="">ไม่มี (5101)</option>
                <option value="-">ขีดกลาง (5-1-01)</option>
                <option value=".">จุด (5.1.01)</option>
              </select>
            </div>
            <div className="bud-fld">
              <label className="lt-modal-label">หลักต่อท้ายระดับ 2</label>
              <input className="cfg-input mono" type="number" min="1" max="4" value={d.lvl2Append}
                     onChange={(e) => set('lvl2Append', Math.max(1, Number(e.target.value || 1)))} />
            </div>
            <div className="bud-fld">
              <label className="lt-modal-label">หลักต่อท้ายระดับ 3</label>
              <input className="cfg-input mono" type="number" min="1" max="4" value={d.lvl3Append}
                     onChange={(e) => set('lvl3Append', Math.max(1, Number(e.target.value || 1)))} />
            </div>
          </div>

          <div className="bud-sample">
            <div className="bud-sample-t">ตัวอย่างรหัสที่สร้าง</div>
            <div className="bud-sample-row">
              <span className="bud-lvl-badge l1">ระดับ 1</span><span className="mono">{sample1}</span>
              <span className="bud-sample-arrow">→</span>
              <span className="bud-lvl-badge l2">ระดับ 2</span><span className="mono">{sample2}</span>
              <span className="bud-sample-arrow">→</span>
              <span className="bud-lvl-badge l3">ระดับ 3</span><span className="mono">{sample3}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => onSave(d)}>
              <Icon name="check" /> บันทึกรูปแบบรหัส
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Delete confirm modal
// ════════════════════════════════════════════════════════════════════
function BudgetDeleteModal({ node, onClose, onConfirm }) {
  const childCount = (() => { let c = 0; const w = (ns) => ns.forEach(n => { c++; w(n.children || []); }); w(node.children || []); return c; })();
  return (
    <window.DepStatusDialog tone="danger" title="ยืนยันการลบหมวดงบประมาณ" desc={<>ต้องการลบ “<span className="mono">{node.code}</span> · {node.name}” ใช่หรือไม่?</>}
      okLabel="ลบ" onOk={onConfirm} onClose={onClose}>
      {childCount > 0 && <div className="sr-warn" style={{ margin: 0, fontSize: 12.5 }}><Icon name="info" size={13} /> หมวดนี้มีหมวดย่อยอีก {childCount} รายการ ซึ่งจะถูกลบไปพร้อมกัน</div>}
    </window.DepStatusDialog>
  );
}


// ════════════════════════════════════════════════════════════════════
//  Tree row (recursive)
// ════════════════════════════════════════════════════════════════════
const BUD_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" width="14" height="14" aria-hidden="true">'
  + '<path d="M3.5 6.5h17" /><path d="M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5" />'
  + '<path d="M5.8 6.5l.8 12.1A2 2 0 0 0 8.6 20.5h6.8a2 2 0 0 0 2-1.9l.8-12.1" />'
  + '<path d="M10 10.5v6M14 10.5v6" /></svg>';
const BUD_INSERT_BELOW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" width="13" height="13" aria-hidden="true">' + '<path d="M6 3.5v10.5a2 2 0 0 0 2 2h10" /><path d="M14 12l4 4-4 4" />' + '</svg>';

if (!document.getElementById('bud-tbl-style')) {
  const st = document.createElement('style');
  st.id = 'bud-tbl-style';
  st.textContent = '.bud-tbl .bud-acts { opacity: 1 !important; }'
    + '.bud-tbl .bud-act { border: 0 !important; background: transparent !important; color: var(--text-body, rgba(0,0,0,.65)); }'
    + '.bud-tbl .bud-act:hover { border: 1px solid var(--border) !important; background: #fff !important; color: var(--primary) !important; }'
    + '.bud-tbl .bud-act.danger:hover { border: 1px solid var(--border) !important; background: #fff !important; color: var(--danger) !important; }'
    + '.bud-tbl .bud-act-cell { text-align: center; }'
    + '.bud-tbl .bud-acts { display: inline-flex; justify-content: flex-start; width: 108px; }';
  document.head.appendChild(st);
}


// รหัสหมวดงบประมาณ — สีเข้มทุกแถว ระดับ 1–2 ตัวหนา (แบบเดียวกับผังบัญชี)
if (!document.getElementById('bud-code-dark')) {
  const st = document.createElement('style');
  st.id = 'bud-code-dark';
  st.textContent = '[data-screen-label="หน้าค่าคงที่โครงสร้างงบประมาณ"] .bud-code { color: var(--text, #1F2328) !important; }'
    + '[data-screen-label="หน้าค่าคงที่โครงสร้างงบประมาณ"] .bud-row.lvl1 .bud-code, [data-screen-label="หน้าค่าคงที่โครงสร้างงบประมาณ"] .bud-row.lvl1 .bud-name,'
    + '[data-screen-label="หน้าค่าคงที่โครงสร้างงบประมาณ"] .bud-row.lvl2 .bud-code, [data-screen-label="หน้าค่าคงที่โครงสร้างงบประมาณ"] .bud-row.lvl2 .bud-name { font-weight: 600; }';
  document.head.appendChild(st);
}
// จำนวนระดับสูงสุดของโครงสร้างงบประมาณ
const BUD_MAX_LEVEL = 3;   // 1 หัวข้อหลัก · 2 หัวข้อย่อย · 3 รายการ

function BudgetRow({ node, level, expanded, onToggle, onAct, forceOpen }) {
  const kids = node.children || [];
  const hasKids = kids.length > 0;
  const glName = node.gl ? window.glLabel(node.gl) : null;
  const isOpen = forceOpen || expanded.has(node.id);

  return (
    <>
      <tr className={"bud-row lvl" + level + (node.enabled ? '' : ' is-off')}>
        <td className="bud-name-cell">
          <div className="bud-name-wrap" style={{ paddingLeft: (level - 1) * 22 }}>
            {hasKids ? (
              <button className={"bud-caret" + (isOpen ? ' open' : '')} onClick={() => onToggle(node.id)}
                      aria-label={isOpen ? 'ยุบ' : 'ขยาย'}>
                <Icon name="chevRight" size={13} />
              </button>
            ) : (
              <span className="bud-caret leaf" />
            )}
            <span className="bud-code mono">{node.code}</span>
            <span className="bud-name">{node.name}</span>
            {node.note && <span className="bud-note-ico" title={node.note}><Icon name="info" size={12} /></span>}
          </div>
        </td>
        <td className="center">
          <span className={"chip " + (node.type === 'capital' ? 'info' : 'primary')} style={{ height: 20 }}>
            {window.budLabel('type', node.type)}
          </span>
        </td>
        <td className="center">
          <span className={"bud-nat " + node.nature}>{window.budLabel('nature', node.nature)}</span>
        </td>
        <td className="bud-gl-cell">
          {node.gl
            ? <span><span className="mono bud-code">{node.gl}</span> <span className="bud-gl-name">{glName}</span></span>
            : <span className="bud-unmapped"><Icon name="info" size={11} /> ยังไม่ผูกผังบัญชี</span>}
        </td>
        <td className="center">
          {window.ConstSwitch && <window.ConstSwitch on={node.enabled !== false} onClick={() => onAct('toggle', node, level)} />}
        </td>
        <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติหมวดงบประมาณ" module="บัญชี — ค่าคงที่โครงสร้างงบประมาณ" code={node.code} name={node.name} />}</td>
<td className="center">
          <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'center' }}>
            {/* ทุกแถวมีปุ่มเพิ่ม (ระดับสุดท้ายซ่อนไว้แต่กันที่) — ปุ่มแก้ไขตรงแนวเดียวกันทั้งคอลัมน์ */}
            <button className="btn sm ex-row-btn add" title="เพิ่มรายการ" disabled={level >= BUD_MAX_LEVEL}
                    style={level >= BUD_MAX_LEVEL ? { visibility: 'hidden' } : undefined}
                    onClick={() => onAct('add-child', node, level + 1)}>
              <Icon name="plus" size={13} /> เพิ่มรายการ
            </button>
            <button className="btn sm ex-row-btn" onClick={() => onAct('edit', node, level)}>
              <Icon name="edit" size={13} /> แก้ไข
            </button>
          </div>
        </td>
      </tr>
      {hasKids && isOpen && kids.map(c => (
        <BudgetRow key={c.id} node={c} level={level + 1} expanded={expanded} forceOpen={forceOpen}
                   onToggle={onToggle} onAct={onAct} />
      ))}
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Main page
// ════════════════════════════════════════════════════════════════════
function BudgetStructureConfigPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(budLoad);
  const [cfg, setCfg] = useState(budCfgLoad);
  const [expanded, setExpanded] = useState(() => {
    // เปิดระดับ 1 + 2 ไว้ตั้งต้น
    const s = new Set();
    const walk = (ns, lvl) => ns.forEach(n => { if (lvl <= 2) { s.add(n.id); walk(n.children || [], lvl + 1); } });
    walk(budLoad(), 1);
    return s;
  });
  const [modal, setModal] = useState(null);   // {mode, node, level}
  const [cfgOpen, setCfgOpen] = useState(false);
  const [qIn, setQIn] = useState('');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  // ค้นหา: เหลือหมวดที่ตรง + หมวดแม่ของมัน
  const budFilterTree = (ns) => (ns || []).map(n => {
    const kids = budFilterTree(n.children);
    const hit = String(n.code || '').toLowerCase().includes(q) || String(n.name || '').toLowerCase().includes(q);
    return (hit || kids.length) ? { ...n, children: hit && !kids.length ? (n.children || []) : kids } : null;
  }).filter(Boolean);
  const shown = q ? budFilterTree(list) : list;

  // ให้ modal เข้าถึง list ปัจจุบันได้สำหรับสร้างรหัสระดับ 1
  window.__budListRef = list;

  const persist = (next) => { setList(next); budSave(next); };

  const toggle = (id) => setExpanded(s => {
    const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n;
  });
  const allIds = () => { const s = new Set(); const w = (ns) => ns.forEach(n => { if (n.children && n.children.length) { s.add(n.id); w(n.children); } }); w(list); return s; };
  const expandAll = () => setExpanded(allIds());
  const collapseAll = () => setExpanded(new Set());

  // ปิด/เปิดหมวดแม่ → หมวดย่อยทั้งหมดปิด/เปิดตาม
  const budSubCount = (n) => (n.children || []).reduce((s, c) => s + 1 + budSubCount(c), 0);
  const budSetTree = (ns, id, on, inside) => (ns || []).map(x => {
    const hit = inside || x.id === id;
    return { ...x, ...(hit ? { enabled: on } : {}), children: budSetTree(x.children, id, on, hit) };
  });
  const toggleNode = (n) => {
    persist(budSetTree(list, n.id, n.enabled === false, false));
    audit.log({
      action: 'update', module: 'บัญชี — ค่าคงที่โครงสร้างงบประมาณ',
      target: `${n.code} · ${n.name}`, summary: `${n.enabled === false ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}หมวดงบประมาณ “${n.name}”`,
      changes: [{ field: 'สถานะใช้งาน', before: n.enabled === false ? 'ปิดใช้งาน' : 'ใช้งาน', after: n.enabled === false ? 'ใช้งาน' : 'ปิดใช้งาน' }],
    });
    onToast && onToast(`${n.enabled === false ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}หมวด “${n.name}” แล้ว`);
  };
  const handleAct = (mode, node, level) => {
    if (mode === 'toggle') {
      const sub = budSubCount(node);
      if (window.depConfirmOff) window.depConfirmOff(node.enabled !== false, (node.code || '') + ' · ' + (node.name || ''), () => toggleNode(node),
        'หมวดงบประมาณนี้จะไม่แสดงเป็นตัวเลือกในการเบิกจ่าย ข้อมูลเดิมยังคงอยู่' + (sub ? ' — หมวดย่อยอีก ' + sub + ' รายการจะปิดใช้งานตามด้วย' : ''), 'ปิดการใช้งานหมวดงบประมาณ',
        { effectOn: 'หมวดงบประมาณนี้จะแสดงเป็นตัวเลือกในการเบิกจ่ายอีกครั้ง' + (sub ? ' — หมวดย่อยอีก ' + sub + ' รายการจะเปิดใช้งานตามด้วย' : '') });
      else toggleNode(node);
      return;
    }
    if (mode === 'delete') { setModal({ mode, node, level }); return; }
    setModal({ mode, node, level });
  };

  const confirmDelete = () => {
    const n = modal.node;
    persist(budRemove(list, n.id));
    audit.log({
      action: 'delete', module: 'บัญชี — ค่าคงที่โครงสร้างงบประมาณ',
      target: `${n.code} · ${n.name}`, summary: `ลบหมวดงบประมาณ “${n.name}”`,
      changes: [{ field: 'รหัสหมวดงบประมาณ', before: n.code, after: '—' }],
    });
    onToast && onToast(`ลบหมวดงบประมาณ “${n.name}” เรียบร้อยแล้ว`);
    setModal(null);
  };

  const submitNode = (vals) => {
    const { mode, node, level } = modal;
    if (mode === 'edit') {
      const { parentId: _p, ...ve } = vals;
      persist(budUpdate(list, node.id, ve));
      audit.log({
        action: 'update', module: 'บัญชี — ค่าคงที่โครงสร้างงบประมาณ',
        target: `${vals.code} · ${vals.name}`, summary: `แก้ไขหมวดงบประมาณ “${vals.name}”`,
      });
      onToast && onToast(`บันทึกการแก้ไข “${vals.name}” เรียบร้อยแล้ว`);
    } else {
      const { parentId, ...v0 } = vals;
      const newNode = { id: budUid(), ...v0, children: [] };
      if (mode === 'add-any') {
        if (parentId) { persist(budAddChild(list, parentId, newNode)); setExpanded(s => new Set(s).add(parentId)); }
        else persist([...list, newNode]);
      } else if (mode === 'add-root') {
        persist([...list, newNode]);
      } else if (mode === 'add-child') {
        persist(budAddChild(list, node.id, newNode));
        setExpanded(s => new Set(s).add(node.id));
      } else if (mode === 'insert') {
        persist(budInsertAfter(list, node.id, newNode));
      }
      audit.log({
        action: 'create', module: 'บัญชี — ค่าคงที่โครงสร้างงบประมาณ',
        target: `${vals.code} · ${vals.name}`, summary: `เพิ่มหมวดงบประมาณ “${vals.name}”`,
        changes: [
          { field: 'รหัสหมวดงบประมาณ', before: '—', after: vals.code },
          { field: 'ผังบัญชีที่ผูกพัน', before: '—', after: vals.gl || 'ยังไม่ผูก' },
        ],
      });
      onToast && onToast(`เพิ่มหมวดงบประมาณ “${vals.name}” เรียบร้อยแล้ว`);
    }
    setModal(null);
  };

  const resetSeed = () => {
    const fresh = budClone(window.BUDGET_SEED);
    persist(fresh);
    onToast && onToast('คืนค่าโครงสร้างงบประมาณตั้งต้นเรียบร้อยแล้ว');
  };

  // ตัวเลือกหมวดแม่ (ระดับ 1–2 ที่เปิดใช้งาน) สำหรับปุ่ม "เพิ่มหมวด" ด้านบน
  const budParentOpts = [];
  const budOptWalk = (ns, lv) => (ns || []).forEach(n => {
    if (n.enabled === false || lv >= BUD_MAX_LEVEL) return;
    budParentOpts.push({ node: n, level: lv });
    budOptWalk(n.children, lv + 1);
  });
  budOptWalk(list, 1);

  const modalParent = modal && (modal.mode === 'add-child'
    ? modal.node
    : modal.mode === 'insert'
      ? budFind(list, modal.node.id)?.parent || null
      : modal.mode === 'edit'
        ? budFind(list, modal.node.id)?.parent || null
        : null);

  return (
    <div data-screen-label="หน้าค่าคงที่โครงสร้างงบประมาณ">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>กำหนดโครงสร้างงบประมาณ</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            จัดหมวดหมู่รายการรายรับ–รายจ่ายเป็นผังต้นไม้สูงสุด 5 ระดับ ผูกกับรหัสผังบัญชี (GL) — เป็นโครงสร้างเท่านั้น ไม่มีตัวเลข/ปีงบประมาณ ใช้เป็นค่าคงที่ให้เมนู “กำหนดงบประมาณ” เรียกใช้
          </div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" onClick={() => setModal({ mode: 'add-root', node: null, level: 1 })}>
          <Icon name="plus" /> เพิ่มหัวข้อหลัก
        </button>
      </div>

      <div className="search-card fbt-card">
        <div className="toolbar" style={{ flexWrap: 'wrap', padding: 0, border: 0, marginBottom: 10, background: 'transparent' }}>
          <div className="search" style={{ flex: '0 1 340px', width: 340, minWidth: 0, height: 32, boxSizing: 'border-box' }}>
            <Icon name="search" size={14} />
            <input type="text" value={qIn} placeholder="ค้นหารหัส หรือชื่อหมวดงบประมาณ"
                   onChange={(e) => setQIn(e.target.value)}
                   onKeyDown={(e) => { if (e.key === 'Enter') setQuery(qIn); }} />
          </div>
          <button className="btn primary pa-tb-btn" onClick={() => setQuery(qIn)}>ค้นหา</button>
          <button className="btn pa-tb-btn" onClick={() => { setQIn(''); setQuery(''); }}>รีเซ็ต</button>
          <button className="btn pa-tb-btn" onClick={expandAll}>ขยายทั้งหมด</button>
          <button className="btn pa-tb-btn" onClick={collapseAll}>ยุบทั้งหมด</button>
        </div>

        <div className="table-wrap" style={{ border: 0, overflowX: 'auto' }}>
          <table className="tbl bud-tbl" style={{ minWidth: 960 }}>
            <thead>
              <tr>
                <th style={{ minWidth: 360 }}>รหัส / ชื่อหมวดงบประมาณ</th>
                <th className="center" style={{ width: 120 }}>ประเภท</th>
                <th className="center" style={{ width: 90 }}>ลักษณะ</th>
                <th style={{ width: 240 }}>ผังบัญชีที่ผูกพัน (GL)</th>
                <th className="center" style={{ width: 90 }}>ใช้งาน</th><th className="center" style={{ width: 70 }}>ประวัติ</th><th className="center" style={{ width: 200 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={7} className="center muted" style={{ padding: '32px 12px' }}>
                  ยังไม่มีหมวดงบประมาณ — กดปุ่ม “เพิ่มหมวดหลัก” เพื่อเริ่มสร้างโครงสร้าง
                </td></tr>
              )}
              {shown.map(n => (
                <BudgetRow key={n.id} node={n} level={1} expanded={expanded} forceOpen={!!q}
                           onToggle={toggle} onAct={handleAct} />
              ))}
            </tbody>
          </table>
        </div>
      </div>


      {modal && modal.mode === 'delete' && (
        <BudgetDeleteModal node={modal.node} onClose={() => setModal(null)} onConfirm={confirmDelete} />
      )}
      {modal && modal.mode !== 'delete' && (
        <BudgetNodeModal mode={modal.mode}
                         parent={modalParent}
                         level={modal.level}
                         cfg={cfg}
                         draft0={modal.mode === 'edit' ? modal.node : null}
                         parentOpts={budParentOpts}
                         onClose={() => setModal(null)}
                         onSubmit={submitNode} />
      )}
      {cfgOpen && (
        <BudgetCodeCfgModal cfg={cfg} onClose={() => setCfgOpen(false)}
                            onSave={(d) => { setCfg(d); budCfgSave(d); setCfgOpen(false); onToast && onToast('บันทึกรูปแบบรหัสอัตโนมัติเรียบร้อยแล้ว'); }} />
      )}
    </div>
  );
}

// เปิดให้เมนู "กำหนดงบประมาณ" เรียกอ่านโครงสร้างล่าสุดได้
window.budLoadStructure = budLoad;
Object.assign(window, { BudgetStructureConfigPage });