// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ค่าคงที่ — กำหนดผู้ออกหลักทรัพย์ / คู่สัญญา
//  รายการผู้ออก/คู่สัญญา → เพิ่ม/แก้ไข (ป๊อบอัพ) · เปิด/ปิดการใช้งาน
// ════════════════════════════════════════════════════════════════════

let _issUidSeq = 0;
const issUid = () => 'ISS-N' + (++_issUidSeq);
const issToday = () => new Date().toISOString().slice(0, 10);
const ISS_USER = 'จันทร์เพ็ญ มาลี';

function issLoad() {
  try { const s = localStorage.getItem('invest_issuers'); if (s) return JSON.parse(s); } catch (e) {}
  return window.IV_ISSUER_SEED.map(r => ({ ...r }));
}
function issSaveLS(list) { try { localStorage.setItem('invest_issuers', JSON.stringify(list)); } catch (e) {} }

const issTypePill = (t) => <span className={"chip " + (window.IV_ISSUER_TYPE_PILL[t] || 'neutral')}><span className="dot-c" />{t}</span>;

// ประเภทผู้ออกให้เลือก: ดึงจากเมนูค่าคงที่ประเภทผู้ออก เฉพาะที่เปิดใช้งานและไม่ถูกลบ (DEC-302) · ค่าเดิมที่ปิดแล้วแสดง "(ปิดใช้งาน)" เลือกใหม่ไม่ได้
// (ถ้ายังไม่มีเมนูประเภทผู้ออก ใช้รายการตั้งต้นของต้นแบบเป็นทางสำรอง)
const issTypeOpts = (cur) => {
  const rows = window.ivxIssuerTypes ? window.ivxIssuerTypes() : null;
  if (!rows) return window.IV_ISSUER_TYPES.map(t => ({ v: t, l: t }));
  const out = rows.filter(r => r.enabled !== false).map(r => ({ v: r.name, l: r.name }));
  if (cur && !out.some(o => o.v === cur)) out.push({ v: cur, l: cur + ' (ปิดใช้งาน)' });
  return out;
};
const issDigits = (s) => String(s || '').replace(/[-\s]/g, '');
// คำเตือน (ไม่บล็อกการบันทึก): เบอร์โทรผิดรูปแบบ (ตัวเลข ขีด เว้นวรรค ยาว 9–20) · เลขทะเบียนซ้ำกับผู้ออกรายอื่น (DEC-870 ข้อ 5)
const issWarnings = (f, list, selfId, keys) => {
  const out = [];
  if (keys.includes('phone') && f.phone.trim() && !/^[0-9\-\s]{9,20}$/.test(f.phone.trim())) out.push('เบอร์โทรไม่ตรงรูปแบบ (ตัวเลข ขีด หรือเว้นวรรค ยาว 9–20 ตัวอักษร) — บันทึกได้ แต่ควรตรวจอีกครั้ง');
  if (keys.includes('regNo') && /^\d{13}$/.test(issDigits(f.regNo))) {
    const hit = list.find(r => !r.deleted && r.id !== selfId && issDigits(r.regNo) === issDigits(f.regNo));
    if (hit) out.push('เลขทะเบียนนิติบุคคลนี้ซ้ำกับผู้ออก “' + hit.code + ' · ' + hit.name + '” — บันทึกได้ (เช่น หลายสาขาเป็นนิติบุคคลเดียวกัน) แต่ควรตรวจให้แน่ใจ');
  }
  return out;
};

// ════════════════════════════════════════════════════════════════════
//  Add / Edit modal
// ════════════════════════════════════════════════════════════════════
function IssFormModal({ list, editRec, onClose, onSubmit }) {
  const isEdit = !!editRec;
  const [init] = useState(() => editRec ? { ...editRec } : {
    code: '', name: '', issuerType: (issTypeOpts('')[0] || {}).v || '', regNo: '',
    rating: '', contact: '', phone: '', email: '',
  });
  const [f, setF] = useState(init);
  const [error, setError] = useState('');
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setError(''); };
  // ระหว่างกรอก: เตือนเฉพาะช่องที่เพิ่งแก้ไข (เทียบค่าตอนเปิดหน้าต่าง) · ตอนกดบันทึก: ตรวจทุกช่อง (BR-INV-ISS-008)
  const liveWarns = issWarnings(f, list, isEdit ? editRec.id : null, ['phone', 'regNo'].filter(k => f[k] !== init[k]));

  const submit = (e) => {
    e.preventDefault();
    if (!f.code.trim()) return setError('กรุณาระบุรหัสผู้ออกหลักทรัพย์');
    if (!f.name.trim()) return setError('กรุณาระบุชื่อบริษัท / ธนาคาร / หน่วยงาน');
    if (!f.issuerType) return setError('กรุณาเลือกประเภทผู้ออก');
    const dup = list.some(r => String(r.code).toUpperCase() === f.code.trim().toUpperCase() && (!isEdit || r.id !== editRec.id));
    if (dup) return setError('รหัสผู้ออกหลักทรัพย์นี้ถูกใช้แล้ว (รวมรหัสที่เคยลบไปแล้ว)');
    //  กดบันทึกตรวจทุกช่อง: เลขทะเบียนและอีเมลผิดรูปแบบ = บันทึกไม่ได้ · เบอร์โทรผิดรูปแบบและเลขทะเบียนซ้ำ = เตือน ไม่บล็อก
    if (f.regNo.trim() && !/^\d{13}$/.test(issDigits(f.regNo))) return setError('เลขทะเบียนนิติบุคคลต้องเป็นตัวเลข 13 หลัก');
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return setError('รูปแบบอีเมลไม่ถูกต้อง');
    const warns = issWarnings(f, list, isEdit ? editRec.id : null, ['phone', 'regNo']);
    const rec = ({
      id: isEdit ? editRec.id : issUid(),
      code: f.code.trim().toUpperCase(), name: f.name.trim(), issuerType: f.issuerType,
      regNo: f.regNo.trim(), rating: f.rating.trim(), contact: f.contact.trim(),
      phone: f.phone.trim(), email: f.email.trim(),
      enabled: isEdit ? editRec.enabled : true,
      createdDate: isEdit ? editRec.createdDate : issToday(),
      createdBy: isEdit ? editRec.createdBy : ISS_USER,
    });
    onSubmit(rec, warns);
  };

  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={isEdit ? 'edit' : 'plus'} /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{isEdit ? 'แก้ไขผู้ออกหลักทรัพย์ / คู่สัญญา' : 'เพิ่มผู้ออกหลักทรัพย์ / คู่สัญญา'}</h2>
            <div className="muted" style={{ fontSize: 11 }}>
              {isEdit ? `${editRec.code} · ${editRec.name}` : 'บันทึกข้อมูลผู้ออกตราสาร/คู่สัญญาสำหรับอ้างอิงเมื่อบันทึกการลงทุน'}
            </div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 10 }}>
            <div>
              <label className="lt-modal-label">รหัสผู้ออก <span className="cfg-required">*</span></label>
              <input className="cfg-input mono" value={f.code} autoFocus={!isEdit} disabled={isEdit} title={isEdit ? 'รหัสแก้ไขไม่ได้หลังบันทึกแล้ว' : undefined} placeholder="เช่น TMB" onChange={(e) => set('code', e.target.value)} />
            </div>
            <div>
              <label className="lt-modal-label">ชื่อบริษัท / ธนาคาร / หน่วยงาน <span className="cfg-required">*</span></label>
              <input className="cfg-input" value={f.name} placeholder="เช่น ธนาคารกรุงเทพ จำกัด (มหาชน)" onChange={(e) => set('name', e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
            <div>
              <label className="lt-modal-label">ประเภทผู้ออก</label>
              <select className="cfg-input" value={f.issuerType} onChange={(e) => set('issuerType', e.target.value)}>
                {issTypeOpts(init.issuerType).map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
            </div>
            <div>
              <label className="lt-modal-label">เลขทะเบียนนิติบุคคล</label>
              <input className="cfg-input mono" value={f.regNo} placeholder="0xxxxxxxxxxxx (13 หลัก)" maxLength={17} onChange={(e) => set('regNo', e.target.value)} />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label className="lt-modal-label">Rating / Credit Rating</label>
            <input className="cfg-input" value={f.rating} placeholder="เช่น AAA (tris) / AA+ / A" onChange={(e) => set('rating', e.target.value)} />
          </div>

          <div className="dat-section-head" style={{ background: 'transparent', borderBottom: '1px solid var(--divider)', padding: '12px 0 8px', marginTop: 8 }}>
            <span className="dat-section-ico"><Icon name="user" size={14} /></span>
            <div className="dat-section-title">ข้อมูลผู้ติดต่อ</div>
          </div>
          <div style={{ marginTop: 10 }}>
            <label className="lt-modal-label">ผู้ติดต่อ</label>
            <input className="cfg-input" value={f.contact} placeholder="เช่น ฝ่ายบริหารเงิน / นักลงทุนสัมพันธ์" onChange={(e) => set('contact', e.target.value)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
            <div>
              <label className="lt-modal-label">เบอร์โทร</label>
              <input className="cfg-input mono" value={f.phone} placeholder="0-2xxx-xxxx" onChange={(e) => set('phone', e.target.value)} />
            </div>
            <div>
              <label className="lt-modal-label">อีเมล</label>
              <input className="cfg-input" type="email" value={f.email} placeholder="contact@example.com" onChange={(e) => set('email', e.target.value)} />
            </div>
          </div>

          {liveWarns.map((w, i) => <div key={i} className="dat-warn" style={{ marginTop: 10 }}><Icon name="info" size={14} /><span>{w}</span></div>)}
          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}

          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}>
              <Icon name="check" /> {isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มผู้ออกหลักทรัพย์'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Main page
// ════════════════════════════════════════════════════════════════════
function InvestIssuerConfigPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(issLoad);
  const [form, setForm] = useState(null);
  const ISS_F0 = { q: '', type: '', status: '' };
  const [f, setF] = useState(ISS_F0);
  const [qf, setQf] = useState(ISS_F0);

  const persist = (next) => { setList(next); issSaveLS(next); };
  const activeCount = list.filter(r => r.enabled).length;

  const handleSubmit = (rec, warns) => {
    const exists = list.some(r => r.id === rec.id);
    const warnTxt = (warns && warns.length) ? ' · คำเตือน: ' + warns.join(' · ') : '';
    if (exists) {
      persist(list.map(r => r.id === rec.id ? rec : r));
      audit.log({ action: 'update', module: 'การเงินการลงทุน — ค่าคงที่ผู้ออกหลักทรัพย์',
        target: `${rec.code} · ${rec.name}`, summary: `แก้ไขผู้ออกหลักทรัพย์ “${rec.name}”` });
      onToast && onToast(`บันทึกผู้ออกหลักทรัพย์ “${rec.name}” เรียบร้อยแล้ว` + warnTxt);
    } else {
      persist([rec, ...list]);
      audit.log({ action: 'create', module: 'การเงินการลงทุน — ค่าคงที่ผู้ออกหลักทรัพย์',
        target: `${rec.code} · ${rec.name}`, summary: `เพิ่มผู้ออกหลักทรัพย์ “${rec.name}” (${rec.issuerType})`,
        changes: [{ field: 'รหัสผู้ออก', before: '—', after: rec.code }] });
      onToast && onToast(`เพิ่มผู้ออกหลักทรัพย์ “${rec.name}” เรียบร้อยแล้ว` + warnTxt);
    }
    setForm(null);
  };

  const toggle = (rec) => {
    persist(list.map(r => r.id === rec.id ? { ...r, enabled: !r.enabled } : r));
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ค่าคงที่ผู้ออกหลักทรัพย์', target: `${rec.code} · ${rec.name}`,
      summary: (rec.enabled ? 'ปิด' : 'เปิด') + `ใช้งานผู้ออกหลักทรัพย์ “${rec.name}”`,
      changes: [{ field: 'การใช้งาน', before: rec.enabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน', after: rec.enabled ? 'ปิดใช้งาน' : 'เปิดใช้งาน' }] });
    onToast && onToast((rec.enabled ? 'ปิด' : 'เปิด') + `ใช้งาน “${rec.name}” แล้ว`);
  };

  const shown = list.filter(r => {
    if (qf.type && r.issuerType !== qf.type) return false;
    if (qf.status === 'on' && !r.enabled) return false;
    if (qf.status === 'off' && r.enabled) return false;
    if (qf.q.trim()) {
      const n = qf.q.toLowerCase();
      return [r.code, r.name, r.regNo, r.rating, r.contact].some(v => String(v ?? '').toLowerCase().includes(n));
    }
    return true;
  });

  return (
    <div className="cfg-srch-std" data-screen-label="หน้าค่าคงที่ผู้ออกหลักทรัพย์">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ค่าคงที่ผู้ออกหลักทรัพย์ / คู่สัญญา</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            ทะเบียนผู้ออกตราสาร ธนาคาร และคู่สัญญา สำหรับอ้างอิงเมื่อบันทึกรายการลงทุน — เพิ่ม, แก้ไข และเปิด/ปิดการใช้งาน
          </div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" onClick={() => setForm({})}>
          <Icon name="plus" /> เพิ่มผู้ออกหลักทรัพย์
        </button>
      </div>

      <div className="lt-active-banner">
        <div className="lt-ab-ico"><Icon name="shield" /></div>
        <div>
          <div className="lt-ab-label">ผู้ออกหลักทรัพย์ / คู่สัญญาทั้งหมด</div>
          <div className="lt-ab-name">{list.length} ราย
            <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}> · เปิดใช้งาน {activeCount} · ปิดใช้งาน {list.length - activeCount}</span>
          </div>
        </div>
      </div>

      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหารหัส, ชื่อ, เลขทะเบียน, เรตติ้ง..."
          onSearch={() => setQf(f)} onReset={() => { setF(ISS_F0); setQf(ISS_F0); }}
          count={shown.length} total={list.length} unit="ราย">
          <select className="filter-select" value={f.type} onChange={(e) => setF(s => ({ ...s, type: e.target.value }))}>
            <option value="">ทุกประเภทผู้ออก</option>
            {issTypeOpts('').map(o => <option key={o.v} value={o.v}>{o.l} ({list.filter(r => r.issuerType === o.v).length})</option>)}
          </select>
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}>
            <option value="">ทุกสถานะ</option><option value="on">เปิดใช้งาน</option><option value="off">ปิดใช้งาน</option>
          </select>
        </IvCfgToolbar>
        <div className="table-wrap">
          <div className="table-scroll">
<table className="tbl" style={{ minWidth: 1100 }}>
            <thead>
              <tr>
                <th style={{ width: 84 }}>รหัส</th>
                <th style={{ minWidth: 250 }}>ชื่อบริษัท / ธนาคาร / หน่วยงาน</th>
                <th className="center" style={{ width: 110 }}>ประเภทผู้ออก</th>
                <th style={{ width: 140 }}>เลขทะเบียน</th>
                <th className="center" style={{ width: 110 }}>Rating</th>
                <th style={{ minWidth: 170 }}>ผู้ติดต่อ</th>
                <th className="center" style={{ width: 70 }}>ประวัติ</th>
                <th className="center" style={{ width: 80 }}>ใช้งาน</th>
                <th className="center" style={{ width: 90 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(r => (
                <tr key={r.id} className={r.enabled ? undefined : 'dat-off'}>
                  <td className="mono">{r.code}</td>
                  <td>
                    <div className="lt-row-name">{r.name}</div>
                    {(r.phone || r.email) && (
                      <div className="lt-row-note muted">{[r.phone, r.email].filter(Boolean).join(' · ')}</div>
                    )}
                  </td>
                  <td className="center">{issTypePill(r.issuerType)}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{r.regNo || <span className="muted">—</span>}</td>
                  <td className="center">{r.rating ? <span className="chip"><span className="dot-c" />{r.rating}</span> : <span className="muted">—</span>}</td>
                  <td>{r.contact || <span className="muted">—</span>}</td>
                  <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติการแก้ไขผู้ออกหลักทรัพย์" module="การเงินการลงทุน — ค่าคงที่ผู้ออกหลักทรัพย์" code={r.code} name={r.name} />}</td>
                  <td className="center"><IvStatusSwitch on={r.enabled} name={r.code + ' · ' + r.name} onToggle={() => toggle(r)} effect="จะไม่แสดงเป็นตัวเลือกเมื่อบันทึกการลงทุนใหม่ ข้อมูลเดิมยังคงอยู่ (รายการเดิมแสดง “(ปิดใช้งาน)”)"
                    usedBy={window.ivxInstruments ? window.ivxInstruments().filter(i => i.issuer === r.code).map(i => 'ตราสาร ' + i.code + ' · ' + i.name) : []} /></td>
                  <td className="center">
                    <IvRowEditBtn onClick={() => setForm({ editRec: r })} />
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td colSpan="9" className="empty-state" style={{ padding: 28 }}>— ไม่พบผู้ออกหลักทรัพย์ตามเงื่อนไข —</td></tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> เฉพาะผู้ออกหลักทรัพย์/คู่สัญญาที่ “เปิดใช้งาน” เท่านั้นที่จะแสดงเป็นตัวเลือกเมื่อบันทึกรายการลงทุน · ผู้ออกที่มีตราสารอ้างอยู่ปิดหรือลบไม่ได้ (รายการลงทุนเดิมไม่ขวางการปิด)
      </div>

      {form && <IssFormModal list={list} editRec={form.editRec} onClose={() => setForm(null)} onSubmit={handleSubmit} />}
    </div>
  );
}

Object.assign(window, { InvestIssuerConfigPage });
