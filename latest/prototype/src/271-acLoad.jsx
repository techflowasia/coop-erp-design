// ════════════════════════════════════════════════════════════════════
//  ระบบงานบัญชี › ค่าคงที่ — หมวดบัญชี (Account Category)
//  ตารางหมวดบัญชีหลัก · กำหนด รหัส / ชื่อไทย-อังกฤษ / ประเภทหมวดบัญชี /
//  ลำดับการแสดงผล / สถานะใช้งาน / หมายเหตุ — เป็นค่าคงที่ให้ "ผังบัญชี"
//  และเมนูบัญชีอื่นเรียกใช้ · ปรับสถานะใช้งานจากตารางได้ทันที + แก้ไข
// ════════════════════════════════════════════════════════════════════

// ─── localStorage (v2 — โครงสร้างฟิลด์ใหม่) ─────────────────────────
function acLoad() {
  try {
    const saved = localStorage.getItem('acct_categories_v2');
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return (window.ACCT_CAT_SEED || []).map(c => ({ ...c }));
}
function acSave(list) {
  try { localStorage.setItem('acct_categories_v2', JSON.stringify(list)); } catch (e) {}
}
let _acSeq = 0;
const acUid = () => 'AC-' + Date.now().toString(36) + '-' + (++_acSeq);

// ════════════════════════════════════════════════════════════════════
//  Add / edit modal
// ════════════════════════════════════════════════════════════════════
function AcctCatModal({ mode, draft0, existing, nextOrder, onClose, onSubmit }) {
  const guard = window.useAcctCloseGuard(onClose);
  const isEdit = mode === 'edit';
  const [code, setCode]   = useState(isEdit ? draft0.code : '');
  const [name, setName]   = useState(isEdit ? draft0.name : '');
  const [en, setEn]       = useState(isEdit ? (draft0.en || '') : '');
  const [type, setType]   = useState(isEdit ? draft0.type : 'asset');
  const [order, setOrder] = useState(isEdit ? String(draft0.order ?? '') : String(nextOrder));
  const [note, setNote]   = useState(isEdit ? (draft0.note || '') : '');
  const enabled = isEdit ? !!draft0.enabled : true;   // เพิ่มใหม่ = ใช้งาน · ปิด/เปิดที่สวิตช์ในตาราง
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const c = String(code).trim();
    if (!c) { setError('กรุณาระบุรหัสหมวดบัญชี'); return; }
    if (!name.trim()) { setError('กรุณาระบุชื่อหมวดบัญชี'); return; }
    const dup = (existing || []).some(x => x.code === c && (!isEdit || x.id !== draft0.id));
    if (dup) { setError(`รหัสหมวด “${c}” มีอยู่แล้ว — กรุณาใช้รหัสอื่น`); return; }
    onSubmit({
      code: c, name: name.trim(), en: en.trim(), type,
      order: Number(order) || 0, note: note.trim(), enabled,
    });
  };

  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560 }} {...guard.props}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={isEdit ? 'edit' : 'plus'} /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{isEdit ? 'แก้ไขหมวดบัญชี' : 'เพิ่มหมวดบัญชี'}</h2>
            <div className="muted" style={{ fontSize: 11 }}>
              หมวดบัญชีเป็นค่าคงที่ที่ผังบัญชีและเมนูบัญชีอื่นเรียกใช้
            </div>
          </div>
          <button className="close-btn" onClick={guard.requestClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>

        <form className="modal-body" onSubmit={submit}>
          <div className="bud-form-grid">
            {/* รหัสหมวด */}
            <div className="bud-fld">
              <label className="lt-modal-label">รหัสหมวดบัญชี <span className="cfg-required">*</span></label>
              <input className="cfg-input mono" value={code} placeholder="เช่น 1" disabled={isEdit}
                     maxLength={4}
                     onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setError(''); }} />
              <div className="bud-fld-hint">รหัสประจำหมวด ใช้เป็นหลักนำหน้าเลขที่บัญชีในผังบัญชี</div>
            </div>

            {/* ลำดับการแสดงผล */}
            <div className="bud-fld">
              <label className="lt-modal-label">ลำดับการแสดงผล</label>
              <input className="cfg-input mono" type="number" min="0" value={order}
                     onChange={(e) => setOrder(e.target.value)} />
              <div className="bud-fld-hint">ใช้เรียงลำดับในรายงานและหน้าผังบัญชี</div>
            </div>

            {/* ชื่อหมวด */}
            <div className="bud-fld span2">
              <label className="lt-modal-label">ชื่อหมวดบัญชี <span className="cfg-required">*</span></label>
              <input className="cfg-input" value={name} autoFocus
                     placeholder="เช่น สินทรัพย์, หนี้สิน, ทุน, รายได้, ค่าใช้จ่าย"
                     onChange={(e) => { setName(e.target.value); setError(''); }} />
            </div>

            {/* ชื่อภาษาอังกฤษ */}
            <div className="bud-fld span2">
              <label className="lt-modal-label">ชื่อภาษาอังกฤษ <span className="muted" style={{ fontWeight: 400 }}>(ไม่บังคับ)</span></label>
              <input className="cfg-input" value={en} placeholder="เช่น Assets, Liabilities, Equity, Revenue, Expenses"
                     onChange={(e) => setEn(e.target.value)} />
            </div>

            {/* ประเภทหมวดบัญชี */}
            <div className="bud-fld span2">
              <label className="lt-modal-label">
                ประเภทหมวดบัญชี <span className="cfg-required">*</span>
              </label>
              <select className="filter-select" style={{ width: '100%' }} value={type}
                      onChange={(e) => setType(e.target.value)}>
                {window.ACCT_CAT_OPTS.type.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
              <div className="bud-fld-hint">ระบุว่าเป็นหมวดหลักของบัญชีประเภทใด</div>
            </div>

            {/* หมายเหตุ */}
            <div className="bud-fld span2">
              <label className="lt-modal-label">หมายเหตุ</label>
              <input className="cfg-input" value={note} placeholder="รายละเอียดเพิ่มเติมของหมวดบัญชี (ไม่บังคับ)"
                     onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>

          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}

          {guard.bar ? <div style={{ marginTop: 18 }}>{guard.bar}</div> : (
            <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
              <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={guard.requestClose}>ยกเลิก</button>
              <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}>
                <Icon name="check" /> {isEdit ? 'บันทึกการแก้ไข' : 'บันทึกหมวดบัญชี'}
              </button>
            </div>
          )}
        </form>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  ส่วนกลางหน้าค่าคงที่ระบบบัญชี — หน้าตาเดียวกับค่าคงที่เงินฝาก / การเงิน
//  หัวข้อติดด้านบน · ค้นหา + ค้นหา/รีเซ็ต · ตาราง สถานะ / ใช้งาน / แก้ไข
// ════════════════════════════════════════════════════════════════════
window.acctStickyRef = (el) => {
  if (!el || el.__stk) return; el.__stk = true;
  const sc = el.closest('.main') || window;
  const bc = sc.querySelector ? sc.querySelector('.breadcrumb-bar') : null;
  const topPx = (bc ? bc.offsetHeight : 0) - 16;
  el.style.top = topPx + 'px';
  const on = () => {
    const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect ? sc.getBoundingClientRect() : { top: 0 };
    el.classList.toggle('stuck', (sc.scrollTop || 0) > 4 && Math.abs(r.top - (s.top + topPx + 16)) < 2);
  };
  sc.addEventListener('scroll', on, { passive: true }); on();
};
window.AcctCstHead = function AcctCstHead({ title, desc, addLabel, onAdd, onReset }) {
  return (
    <div className="page-actions dep-open-sticky" ref={window.acctStickyRef}>
      <div>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title}</h1>
        <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{desc}</div>
      </div>
      <span className="spacer" />
      {onReset && <button className="btn sm" onClick={onReset}>คืนค่าตั้งต้น</button>}
      <button className="btn primary sm" onClick={onAdd}><Icon name="plus" /> {addLabel}</button>
    </div>
  );
};
window.AcctCstSearch = function AcctCstSearch({ placeholder, onApply }) {
  const [q, setQ] = React.useState('');
  return (
    <div className="toolbar" style={{ marginBottom: 12, flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
      <div className="search" style={{ flex: '0 1 340px', width: 340, minWidth: 0, height: 32, boxSizing: 'border-box' }}>
        <Icon name="search" size={14} />
        <input value={q} onChange={(e) => setQ(e.target.value)} style={{ height: 32, width: '100%', minWidth: 0 }}
               onKeyDown={(e) => { if (e.key === 'Enter') onApply(q.trim()); }} placeholder={placeholder} />
      </div>
      <button className="btn primary pa-tb-btn" onClick={() => onApply(q.trim())}>ค้นหา</button>
      <button className="btn pa-tb-btn" onClick={() => { setQ(''); onApply(''); }}>รีเซ็ต</button>
    </div>
  );
};
window.acctCstMatch = (vals, query) => {
  if (!query) return true;
  const n = query.toLowerCase();
  return vals.some(v => String(v ?? '').toLowerCase().includes(n));
};
// ─── popup แก้ไข: กดยกเลิก / ✕ ตอนมีการแก้ไข → แถบเตือนในตัว popup (ไม่เปิด popup ซ้อน) ──
//  const guard = window.useAcctCloseGuard(onClose[, dirty]) · ใส่ {...guard.props} ที่ modal-card
//  ปุ่มยกเลิก / ✕ เรียก guard.requestClose · แสดง {guard.bar || ปุ่มเดิม} ที่ท้าย popup
if (!document.getElementById('acct-guard-style')) {
  const st = document.createElement('style');
  st.id = 'acct-guard-style';
  st.textContent = '.acct-guard-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 12px; border: 1px solid #FFD591; background: #FFF7E6; border-radius: 8px; font-size: 13px; color: #874D00; }'
    + '.acct-guard-bar .acct-guard-txt { flex: 1 1 auto; display: inline-flex; align-items: center; gap: 6px; font-weight: 500; }';
  document.head.appendChild(st);
}
// ถามก่อนทิ้งการแก้ไข (หน้าต่างเล็กซ้อนบน popup · popup แรกจางลง) — เรียกแบบคำสั่ง ไม่ต้องวางใน JSX
window.acctAskDiscard = function (onDiscard, onKeep) {
  const host = document.createElement('div'); document.body.appendChild(host);
  const done = () => { try { ReactDOM.unmountComponentAtNode(host); } catch (e) {} host.remove(); };
  const C = window.DepDiscardConfirm;
  if (!C) { onDiscard && onDiscard(); host.remove(); return; }
  ReactDOM.render(<C onKeep={() => { done(); onKeep && onKeep(); }} onDiscard={() => { done(); onDiscard && onDiscard(); }} />, host);
};
// popup ค่าคงที่: ไม่ได้แก้ไข → ปิดทันที · แก้ไขแล้ว → ถาม “ทิ้งการแก้ไข?” (แก้ไขต่อ / ละทิ้ง)
//  ใช้ ref จำว่ามีการแก้ไข (ไม่ setState ตอนพิมพ์ → ตัวอักษรแรกไม่หาย)
window.useAcctCloseGuard = function useAcctCloseGuard(onClose, dirtyExplicit) {
  const touched = React.useRef(false);
  const mark = () => { touched.current = true; };
  const requestClose = () => {
    const dirty = dirtyExplicit === undefined ? touched.current : !!dirtyExplicit;
    if (dirty) window.acctAskDiscard(onClose); else onClose();
  };
  const props = {
    onInputCapture: mark, onChangeCapture: mark,
    onClickCapture: (e) => { if (e.target && e.target.closest && e.target.closest('.ac-status-opt, [data-guard-dirty], [role="switch"], .const-switch')) mark(); },
  };
  return { requestClose, bar: null, props, ask: false };
};
// บันทึกใน popup สำเร็จ → ปิด popup แล้วแสดง "เสร็จสิ้น"
window.acctSaved = function (title, onToast) {
  if (window.depSuccess) window.depSuccess({ title });
  else if (onToast) onToast(title);
};
window.AcctCstEditBtn = ({ onClick }) => (
  <button className="btn sm ex-row-btn" style={{ justifyContent: 'center' }} onClick={onClick}>
    <Icon name="edit" size={13} /> แก้ไข
  </button>
);

// ════════════════════════════════════════════════════════════════════
//  Main page
// ════════════════════════════════════════════════════════════════════
const AC_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" width="14" height="14" aria-hidden="true">'
  + '<path d="M3.5 6.5h17" /><path d="M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5" />'
  + '<path d="M5.8 6.5l.8 12.1A2 2 0 0 0 8.6 20.5h6.8a2 2 0 0 0 2-1.9l.8-12.1" />'
  + '<path d="M10 10.5v6M14 10.5v6" /></svg>';

if (!document.getElementById('ac-cat-style')) {
  const st = document.createElement('style');
  st.id = 'ac-cat-style';
  st.textContent = '[data-screen-label="หน้าค่าคงที่หมวดบัญชี"] .bud-act.danger:hover { border-color: var(--border) !important; }'
    + '.fs-tree-card > .section-head > .head-bar { display: none; }'
    + '.ac-tbl td, .ac-tbl th { white-space: normal; word-break: break-word; }'
    + '.ac-tbl .bud-acts { opacity: 1 !important; }'
    + '.ac-tbl .bud-act { border: 0 !important; background: transparent !important; color: var(--text-body, rgba(0,0,0,.65)); }'
    + '.ac-tbl .bud-act:hover { border: 1px solid var(--border) !important; background: #fff !important; color: var(--primary) !important; }'
    + '.ac-tbl .bud-act.danger:hover { border: 1px solid var(--border) !important; background: #fff !important; color: var(--danger) !important; }';
  document.head.appendChild(st);
}

function AccountCategoryConfigPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(acLoad);
  const [modal, setModal] = useState(null);   // {mode, cat}

  const persist = (next) => { setList(next); acSave(next); };

  const delCat = (c) => {
    persist(list.filter(x => x.id !== c.id));
    audit.log({
      action: 'delete', module: 'บัญชี — ค่าคงที่หมวดบัญชี',
      target: `${c.code} · ${c.name}`, summary: `ลบหมวดบัญชี “${c.name}”`,
    });
    onToast && onToast(`ลบหมวดบัญชี “${c.name}” เรียบร้อยแล้ว`);
  };

  // เรียงตามลำดับการแสดงผล แล้วจึงรหัส
  const sorted = React.useMemo(
    () => [...list].sort((a, b) =>
      (Number(a.order) - Number(b.order)) ||
      (Number(a.code) - Number(b.code)) ||
      a.code.localeCompare(b.code)),
    [list]);

  const nextOrder = React.useMemo(
    () => (list.reduce((mx, c) => Math.max(mx, Number(c.order) || 0), 0) + 1), [list]);

  const submit = (vals) => {
    const { mode, cat } = modal;
    if (mode === 'edit') {
      persist(list.map(x => x.id === cat.id ? { ...x, ...vals } : x));
      audit.log({
        action: 'update', module: 'บัญชี — ค่าคงที่หมวดบัญชี',
        target: `${vals.code} · ${vals.name}`, summary: `แก้ไขหมวดบัญชี “${vals.name}”`,
      });
      window.acctSaved(`บันทึกการแก้ไขหมวด “${vals.name}” เรียบร้อยแล้ว`, onToast);
    } else {
      persist([...list, { id: acUid(), ...vals }]);
      audit.log({
        action: 'create', module: 'บัญชี — ค่าคงที่หมวดบัญชี',
        target: `${vals.code} · ${vals.name}`, summary: `เพิ่มหมวดบัญชี “${vals.name}”`,
        changes: [
          { field: 'รหัสหมวดบัญชี', before: '—', after: vals.code },
          { field: 'ประเภทหมวดบัญชี', before: '—', after: window.acctCatLabel('type', vals.type) },
        ],
      });
      window.acctSaved(`เพิ่มหมวดบัญชี “${vals.name}” เรียบร้อยแล้ว`, onToast);
    }
    setModal(null);
  };

  const toggleEnabled = (c) => {
    persist(list.map(x => x.id === c.id ? { ...x, enabled: !x.enabled } : x));
    audit.log({
      action: 'update', module: 'บัญชี — ค่าคงที่หมวดบัญชี',
      target: `${c.code} · ${c.name}`,
      summary: `${c.enabled ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}หมวดบัญชี “${c.name}”`,
      changes: [{ field: 'สถานะใช้งาน', before: c.enabled ? 'Active' : 'Inactive', after: c.enabled ? 'Inactive' : 'Active' }],
    });
    onToast && onToast(`${c.enabled ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}หมวด “${c.name}” แล้ว`);
  };

  const resetSeed = () => {
    const fresh = (window.ACCT_CAT_SEED || []).map(c => ({ ...c }));
    persist(fresh);
    onToast && onToast('คืนค่าหมวดบัญชีตั้งต้นเรียบร้อยแล้ว');
  };

  const activeCount = list.filter(c => c.enabled).length;

  const [cstQuery, setCstQuery] = React.useState('');
  const cstShown = sorted.filter(c => window.acctCstMatch([c.code, c.name, c.en, c.note, window.acctCatLabel('type', c.type)], cstQuery));

  return (
    <div data-screen-label="หน้าค่าคงที่หมวดบัญชี">
      <window.AcctCstHead title="หมวดบัญชี" desc="กำหนดหมวดบัญชีหลักของระบบ — รหัส ชื่อหมวด ประเภทหมวดบัญชี และลำดับการแสดงผล ซึ่งเมนู “ผังบัญชี” ใช้จัดกลุ่มบัญชี" addLabel="เพิ่มหมวดบัญชี"
                          onAdd={() => setModal({ mode: 'add', cat: null })} />

      <div className="search-card">
        <window.AcctCstSearch placeholder="ค้นหารหัส, ชื่อหมวดบัญชี, ประเภท" onApply={setCstQuery} />
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th style={{ width: 150 }}>รหัส</th>
                <th style={{ minWidth: 280 }}>ชื่อหมวดบัญชี</th>
                <th style={{ width: 150 }}>ประเภทหมวดบัญชี</th>
                <th className="center" style={{ width: 110 }}>สถานะ</th>
                <th className="center" style={{ width: 100 }}>ใช้งาน</th>
                <th className="center" style={{ width: 70 }}>ประวัติ</th><th className="center" style={{ width: 120 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {cstShown.map(c => (
                <tr key={c.id} className={c.enabled ? '' : 'dat-off'}>
                  <td className="mono">{c.code}</td>
                  <td>
                    <div className="lt-row-name">{c.name}{c.en && <span className="muted" style={{ fontWeight: 400, marginLeft: 6 }}>{c.en}</span>}</div>
                    {c.note && <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{c.note}</div>}
                  </td>
                  <td><span className={"ac-type-chip " + window.acctCatTypeTone(c.type)}><span className="ac-type-dot" />{window.acctCatLabel('type', c.type)}</span></td>
                  <td className="center"><window.ConstStatusPill on={c.enabled} /></td>
                  <td className="center">
                    <window.ConstSwitch on={c.enabled}
                          onClick={() => window.depConfirmOff(c.enabled, (c.code || '') + ' · ' + (c.name || ''), () => toggleEnabled(c),
                            'หมวดบัญชีนี้จะไม่แสดงเป็นตัวเลือกในการทำรายการบัญชี ข้อมูลเดิมยังคงอยู่', 'ปิดการใช้งานหมวดบัญชี',
                            { effectOn: 'หมวดบัญชีนี้จะแสดงเป็นตัวเลือกในการทำรายการบัญชีอีกครั้ง' })} />
                  </td>
                  <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติหมวดบัญชี" module="บัญชี — ค่าคงที่หมวดบัญชี" code={c.code} name={c.name} />}</td>
<td className="center"><window.AcctCstEditBtn onClick={() => setModal({ mode: 'edit', cat: c })} /></td>
                </tr>
              ))}
              {cstShown.length === 0 && (
                <tr><td colSpan="7" className="empty-state" style={{ padding: 28 }}>— ไม่พบหมวดบัญชีตามเงื่อนไข —</td></tr>
              )}
            </tbody>
          </table>
        </div></div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> หมวดบัญชีที่ “เปิดใช้งาน” จะแสดงในเมนู “ผังบัญชี” ตามรหัสหลักแรกของเลขบัญชี และเรียงตามลำดับการแสดงผล
      </div>

      {modal && (modal.mode === 'add' || modal.mode === 'edit') && (
        <AcctCatModal mode={modal.mode}
                      draft0={modal.mode === 'edit' ? modal.cat : null}
                      existing={list} nextOrder={nextOrder}
                      onClose={() => setModal(null)} onSubmit={submit} />
      )}
    </div>
  );
}

// เปิดให้เมนู "ผังบัญชี" เรียกอ่านหมวดบัญชีล่าสุดได้
window.acctCatLoad = acLoad;
Object.assign(window, { AccountCategoryConfigPage });
