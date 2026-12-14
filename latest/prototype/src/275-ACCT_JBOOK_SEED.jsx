// ════════════════════════════════════════════════════════════════════
//  ระบบงานบัญชี › ค่าคงที่ — ประเภทสมุดรายวัน (Journal Book Type)
//  ตารางค่าคงที่ประเภทสมุดรายวัน · กำหนด รหัสสมุดรายวัน / ชื่อสมุดรายวัน /
//  สถานะใช้งาน — เพิ่ม / แก้ไข / ลบ ได้ · ปรับ ใช้งาน-ไม่ใช้งาน จากตารางทันที
// ════════════════════════════════════════════════════════════════════

// ─── ค่าตั้งต้น (seed) ───────────────────────────────────────────────
window.ACCT_JBOOK_SEED = window.ACCT_JBOOK_SEED || [
  { id: 'JB-JV', code: 'JV', name: 'สมุดรายวันทั่วไป',      note: 'General Journal',        enabled: true },
  { id: 'JB-CR', code: 'CR', name: 'สมุดรายวันรับเงิน',      note: 'Cash Receipts Journal',  enabled: true },
  { id: 'JB-CP', code: 'CP', name: 'สมุดรายวันจ่ายเงิน',     note: 'Cash Payments Journal',  enabled: true },
  { id: 'JB-PV', code: 'PV', name: 'สมุดรายวันซื้อ',         note: 'Purchases Journal',      enabled: true },
  { id: 'JB-SV', code: 'SV', name: 'สมุดรายวันขาย',          note: 'Sales Journal',          enabled: true },
  { id: 'JB-AD', code: 'AD', name: 'สมุดรายวันปรับปรุง',      note: 'Adjusting Journal',      enabled: false },
];

// ─── localStorage ───────────────────────────────────────────────────
function jbLoad() {
  try {
    const saved = localStorage.getItem('acct_jbook_v1');
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return (window.ACCT_JBOOK_SEED || []).map(c => ({ ...c }));
}
function jbSave(list) {
  try { localStorage.setItem('acct_jbook_v1', JSON.stringify(list)); } catch (e) {}
}
let _jbSeq = 0;
const jbUid = () => 'JB-' + Date.now().toString(36) + '-' + (++_jbSeq);

// ════════════════════════════════════════════════════════════════════
//  Add / edit modal
// ════════════════════════════════════════════════════════════════════
function JBookModal({ mode, draft0, existing, onClose, onSubmit }) {
  const guard = window.useAcctCloseGuard(onClose);
  const isEdit = mode === 'edit';
  const [code, setCode]       = useState(isEdit ? draft0.code : '');
  const [name, setName]       = useState(isEdit ? draft0.name : '');
  const [note, setNote]       = useState(isEdit ? (draft0.note || '') : '');
  const [enabled, setEnabled] = useState(isEdit ? !!draft0.enabled : true);
  const [error, setError]     = useState('');

  const submit = (e) => {
    e.preventDefault();
    const c = String(code).trim().toUpperCase();
    if (!c) { setError('กรุณาระบุรหัสสมุดรายวัน'); return; }
    if (!name.trim()) { setError('กรุณาระบุชื่อสมุดรายวัน'); return; }
    const dup = (existing || []).some(x => x.code.toUpperCase() === c && (!isEdit || x.id !== draft0.id));
    if (dup) { setError(`รหัสสมุดรายวัน “${c}” มีอยู่แล้ว — กรุณาใช้รหัสอื่น`); return; }
    onSubmit({ code: c, name: name.trim(), note: note.trim(), enabled });
  };

  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 520 }} {...guard.props}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={isEdit ? 'edit' : 'plus'} /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{isEdit ? 'แก้ไขประเภทสมุดรายวัน' : 'เพิ่มประเภทสมุดรายวัน'}</h2>
            <div className="muted" style={{ fontSize: 11 }}>
              ประเภทสมุดรายวันเป็นค่าคงที่ที่เมนูลงรายวันและงานบัญชีอื่นเรียกใช้
            </div>
          </div>
          <button className="close-btn" onClick={guard.requestClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>

        <form className="modal-body" onSubmit={submit}>
          <div className="bud-form-grid">
            {/* รหัสสมุดรายวัน */}
            <div className="bud-fld">
              <label className="lt-modal-label">รหัสสมุดรายวัน <span className="cfg-required">*</span></label>
              <input className="cfg-input mono" value={code} placeholder="เช่น JV, CR, CP" disabled={isEdit}
                     maxLength={6} autoFocus={!isEdit} style={{ textTransform: 'uppercase' }}
                     onChange={(e) => { setCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()); setError(''); }} />
              <div className="bud-fld-hint">รหัสประจำสมุดรายวัน (ตัวอักษรหรือตัวเลข ไม่เกิน 6 ตัว)</div>
            </div>

            {/* สถานะใช้งาน */}
            <div className="bud-fld">
              <label className="lt-modal-label">สถานะใช้งาน</label>
              <div className="ac-status-pick">
                <button type="button"
                        className={"ac-status-opt" + (enabled ? ' active' : '')}
                        onClick={() => setEnabled(true)}>
                  <span className="ac-dot ok" /> ใช้งาน
                </button>
                <button type="button"
                        className={"ac-status-opt" + (!enabled ? ' active off' : '')}
                        onClick={() => setEnabled(false)}>
                  <span className="ac-dot off" /> ไม่ใช้งาน
                </button>
              </div>
            </div>

            {/* ชื่อสมุดรายวัน */}
            <div className="bud-fld span2">
              <label className="lt-modal-label">ชื่อสมุดรายวัน <span className="cfg-required">*</span></label>
              <input className="cfg-input" value={name}
                     placeholder="เช่น สมุดรายวันทั่วไป, สมุดรายวันรับเงิน, สมุดรายวันจ่ายเงิน"
                     onChange={(e) => { setName(e.target.value); setError(''); }} />
            </div>

            {/* หมายเหตุ */}
            <div className="bud-fld span2">
              <label className="lt-modal-label">หมายเหตุ <span className="muted" style={{ fontWeight: 400 }}>(ไม่บังคับ)</span></label>
              <input className="cfg-input" value={note} placeholder="รายละเอียดเพิ่มเติมของสมุดรายวัน"
                     onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>

          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}

          {guard.bar ? <div style={{ marginTop: 18 }}>{guard.bar}</div> : (
            <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
              <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={guard.requestClose}>ยกเลิก</button>
              <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}>
                <Icon name="check" /> {isEdit ? 'บันทึกการแก้ไข' : 'บันทึกสมุดรายวัน'}
              </button>
            </div>
          )}
        </form>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Delete confirm modal
// ════════════════════════════════════════════════════════════════════
function JBookDeleteModal({ rec, onConfirm, onClose }) {
  return (
    <window.DepStatusDialog tone="danger" title="ยืนยันการลบประเภทสมุดรายวัน" desc={<>ต้องการลบประเภทสมุดรายวัน “<span className="mono">{rec.code}</span> · {rec.name}” ใช่หรือไม่?</>}
      okLabel="ลบ" onOk={() => onConfirm(rec)} onClose={onClose} />
  );
}


// ════════════════════════════════════════════════════════════════════
//  Main page
// ════════════════════════════════════════════════════════════════════
const JB_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" width="14" height="14" aria-hidden="true">'
  + '<path d="M3.5 6.5h17" /><path d="M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5" />'
  + '<path d="M5.8 6.5l.8 12.1A2 2 0 0 0 8.6 20.5h6.8a2 2 0 0 0 2-1.9l.8-12.1" />'
  + '<path d="M10 10.5v6M14 10.5v6" /></svg>';

if (!document.getElementById('jb-tbl-style')) {
  const st = document.createElement('style');
  st.id = 'jb-tbl-style';
  st.textContent = '.ac-tbl .bud-acts { opacity: 1 !important; }'
    + '.ac-tbl .bud-act { border: 0 !important; background: transparent !important; color: var(--text-body, rgba(0,0,0,.65)); }'
    + '.ac-tbl .bud-act:hover { border: 1px solid var(--border) !important; background: #fff !important; color: var(--primary) !important; }'
    + '.ac-tbl .bud-act.danger:hover { border: 1px solid var(--border) !important; background: #fff !important; color: var(--danger) !important; }'
    + '.ac-tbl td, .ac-tbl th { white-space: normal; word-break: break-word; }';
  document.head.appendChild(st);
}

function JBookConfigPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList]   = useState(jbLoad);
  const [modal, setModal] = useState(null);
  const [del, setDel]     = useState(null);

  const persist = (next) => { setList(next); jbSave(next); };

  const sorted = React.useMemo(
    () => [...list].sort((a, b) => a.code.localeCompare(b.code)), [list]);

  const submit = (vals) => {
    const { mode, rec } = modal;
    if (mode === 'edit') {
      persist(list.map(x => x.id === rec.id ? { ...x, ...vals } : x));
      audit.log({
        action: 'update', module: 'บัญชี — ค่าคงที่ประเภทสมุดรายวัน',
        target: `${vals.code} · ${vals.name}`, summary: `แก้ไขประเภทสมุดรายวัน “${vals.name}”`,
      });
      window.acctSaved(`บันทึกการแก้ไขสมุดรายวัน “${vals.name}” เรียบร้อยแล้ว`, onToast);
    } else {
      persist([...list, { id: jbUid(), ...vals }]);
      audit.log({
        action: 'create', module: 'บัญชี — ค่าคงที่ประเภทสมุดรายวัน',
        target: `${vals.code} · ${vals.name}`, summary: `เพิ่มประเภทสมุดรายวัน “${vals.name}”`,
        changes: [
          { field: 'รหัสสมุดรายวัน', before: '—', after: vals.code },
          { field: 'ชื่อสมุดรายวัน', before: '—', after: vals.name },
        ],
      });
      window.acctSaved(`เพิ่มประเภทสมุดรายวัน “${vals.name}” เรียบร้อยแล้ว`, onToast);
    }
    setModal(null);
  };

  const toggleEnabled = (c) => {
    persist(list.map(x => x.id === c.id ? { ...x, enabled: !x.enabled } : x));
    audit.log({
      action: 'update', module: 'บัญชี — ค่าคงที่ประเภทสมุดรายวัน',
      target: `${c.code} · ${c.name}`,
      summary: `${c.enabled ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}ประเภทสมุดรายวัน “${c.name}”`,
      changes: [{ field: 'สถานะใช้งาน', before: c.enabled ? 'Active' : 'Inactive', after: c.enabled ? 'Inactive' : 'Active' }],
    });
    onToast && onToast(`${c.enabled ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}สมุดรายวัน “${c.name}” แล้ว`);
  };

  const confirmDelete = (c) => {
    persist(list.filter(x => x.id !== c.id));
    audit.log({
      action: 'delete', module: 'บัญชี — ค่าคงที่ประเภทสมุดรายวัน',
      target: `${c.code} · ${c.name}`, summary: `ลบประเภทสมุดรายวัน “${c.name}”`,
    });
    onToast && onToast(`ลบประเภทสมุดรายวัน “${c.name}” เรียบร้อยแล้ว`);
    setDel(null);
  };

  const resetSeed = () => {
    const fresh = (window.ACCT_JBOOK_SEED || []).map(c => ({ ...c }));
    persist(fresh);
    onToast && onToast('คืนค่าประเภทสมุดรายวันตั้งต้นเรียบร้อยแล้ว');
  };

  const activeCount = list.filter(c => c.enabled).length;

  const [cstQuery, setCstQuery] = React.useState('');
  const cstShown = sorted.filter(c => window.acctCstMatch([c.code, c.name, c.note], cstQuery));

  return (
    <div data-screen-label="หน้าค่าคงที่ประเภทสมุดรายวัน">
      <window.AcctCstHead title="ประเภทสมุดรายวัน" desc="กำหนดรหัสและชื่อสมุดรายวันที่ใช้บันทึกบัญชี — เมนู “ลงรายวัน” ใช้กำหนดประเภท Voucher ที่เลือกได้" addLabel="เพิ่มประเภทสมุดรายวัน"
                          onAdd={() => setModal({ mode: 'add', rec: null })} onReset={resetSeed} />

      <div className="search-card">
        <window.AcctCstSearch placeholder="ค้นหารหัส, ชื่อสมุดรายวัน" onApply={setCstQuery} />
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th style={{ width: 150 }}>รหัสสมุดรายวัน</th>
                <th style={{ minWidth: 280 }}>ชื่อสมุดรายวัน</th>
                <th className="center" style={{ width: 110 }}>สถานะ</th>
                <th className="center" style={{ width: 100 }}>ใช้งาน</th>
                <th className="center" style={{ width: 120 }}>จัดการ</th>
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
                  <td className="center"><window.ConstStatusPill on={c.enabled} /></td>
                  <td className="center">
                    <window.ConstSwitch on={c.enabled}
                        onClick={() => window.depConfirmOff(c.enabled, (c.code || '') + ' · ' + (c.name || ''), () => toggleEnabled(c),
                          'ประเภทสมุดรายวันนี้จะไม่แสดงเป็นตัวเลือกในการทำรายการบัญชี ข้อมูลเดิมยังคงอยู่', 'ปิดการใช้งานประเภทสมุดรายวัน',
                          { effectOn: 'ประเภทสมุดรายวันนี้จะแสดงเป็นตัวเลือกในการทำรายการบัญชีอีกครั้ง' })} />
                  </td>
                  <td className="center"><window.AcctCstEditBtn onClick={() => setModal({ mode: 'edit', rec: c })} /></td>
                </tr>
              ))}
              {cstShown.length === 0 && (
                <tr><td colSpan="5" className="empty-state" style={{ padding: 28 }}>— ไม่พบประเภทสมุดรายวันตามเงื่อนไข —</td></tr>
              )}
            </tbody>
          </table>
        </div></div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> ปิดใช้งานสมุดรายวันรับเงิน (CR) / จ่ายเงิน (CP) / ทั่วไป (JV) แล้ว ประเภท Voucher ที่ผูกไว้ (RV / PV / JV) จะไม่แสดงในเมนู “ลงรายวัน”
      </div>

      {modal && (modal.mode === 'add' || modal.mode === 'edit') && (
        <JBookModal mode={modal.mode}
                    draft0={modal.mode === 'edit' ? modal.rec : null}
                    existing={list}
                    onClose={() => setModal(null)} onSubmit={submit} />
      )}
      {del && <JBookDeleteModal rec={del} onConfirm={confirmDelete} onClose={() => setDel(null)} />}
    </div>
  );
}

window.acctJBookLoad = jbLoad;
Object.assign(window, { JBookConfigPage });
