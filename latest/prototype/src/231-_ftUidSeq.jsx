// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ค่าคงที่ — กำหนดแหล่งเงิน / Tagging
//  แหล่งเงินที่ใช้ลงทุน + วงเงินประจำปี + GL + สี Tag
//  เพิ่ม/แก้ไข (โมดัล) · เปิด/ปิดการใช้งาน · แสดงสัดส่วนการใช้วงเงิน
// ════════════════════════════════════════════════════════════════════

let _ftUidSeq = 0;
const ftUid = () => 'FT-N' + (++_ftUidSeq);
const FT_USER = 'จันทร์เพ็ญ มาลี';
// สีของแต่ละ Tag (ใช้แสดงสถานะ "เลือกแล้ว" ตามสีของตัวเอง)
const ftColorVar = { primary: 'var(--primary)', info: 'var(--info)', warning: 'var(--warning)', success: 'var(--success)', danger: 'var(--danger)', neutral: '#8c8c8c' };
// รายการบัญชีจากผังบัญชี (เฉพาะบัญชีบันทึกรายการ + เปิดใช้งาน)
const ftGlList = () => { try { return (window.coaFlatAccounts ? window.coaFlatAccounts() : []).filter(a => a.kind === 'posting' && a.enabled !== false); } catch (e) { return []; } };
const ftGlName = (code) => { if (!code) return ''; const a = ftGlList().find(x => x.code === String(code)); return a ? a.name : (window.coaAccountName ? (n => n && n !== String(code) ? n : '')(window.coaAccountName(code)) : ''); };
// สีป้ายแหล่งเงิน — ระบบกำหนดให้อัตโนมัติตามลำดับเมื่อเพิ่มใหม่ (ผู้ใช้ไม่ต้องเลือก)
const FT_AUTO_COLORS = ['primary', 'info', 'warning', 'danger', 'neutral'];
const ftColorLabel = { primary: 'เขียว', info: 'น้ำเงิน', warning: 'ส้ม', success: 'เขียวอ่อน', danger: 'แดง', neutral: 'เทา' };

function FtFormModal({ list, editRec, onClose, onSubmit }) {
  const isEdit = !!editRec;
  const [init] = useState(() => editRec ? { ...editRec, capRows: Object.keys(editRec.caps || {}).sort().map(y => ({ year: y, cap: String(editRec.caps[y]) })) } : {
    code: '', tag: '', color: 'primary', capRows: [], glCode: '', note: '',
  });
  const [f, setF] = useState(init);
  const [error, setError] = useState('');
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setError(''); };
  const setCap = (i, k, v) => set('capRows', f.capRows.map((r, j) => j === i ? { ...r, [k]: v } : r));
  const curYearBE = Number(ivToday().slice(0, 4)) + 543;

  const submit = (e) => {
    e.preventDefault();
    if (!f.code.trim()) return setError('กรุณาระบุรหัสแหล่งเงิน');
    if (!f.tag.trim()) return setError('กรุณาระบุชื่อแหล่งเงิน / Tag');
    const dup = list.some(r => String(r.code).toUpperCase() === f.code.trim().toUpperCase() && (!isEdit || r.id !== editRec.id));
    if (dup) return setError('รหัสแหล่งเงินนี้ถูกใช้แล้ว');
    const caps = {};
    for (const r of f.capRows) {
      const y = String(r.year).trim();
      if (!/^\d{4}$/.test(y)) return setError('ปีของเพดานต้องเป็นเลข พ.ศ. 4 หลัก เช่น ' + curYearBE);
      if (caps[y] !== undefined) return setError('ปี ' + y + ' ซ้ำกัน — แต่ละปีมีเพดานได้ 1 ค่า');
      if (r.cap === '' || Number(r.cap) < 0) return setError('เพดานของปี ' + y + ' ต้องเป็นจำนวนเงินตั้งแต่ 0 ขึ้นไป');
      caps[y] = Number(r.cap);
    }
    const rec = ({
      id: isEdit ? editRec.id : ftUid(),
      code: f.code.trim().toUpperCase(), tag: f.tag.trim(), color: isEdit ? (editRec.color || f.color) : FT_AUTO_COLORS[list.length % FT_AUTO_COLORS.length],
      caps,
      glCode: String(f.glCode || '').trim(), note: f.note.trim(),
      enabled: isEdit ? editRec.enabled : true,
      createdDate: isEdit ? editRec.createdDate : new Date().toISOString().slice(0, 10),
      createdBy: isEdit ? editRec.createdBy : FT_USER,
    });
    onSubmit(rec);
  };

  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 600, maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={isEdit ? 'edit' : 'plus'} /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{isEdit ? 'แก้ไขแหล่งเงิน / Tag' : 'เพิ่มแหล่งเงิน / Tag'}</h2>
            <div className="muted" style={{ fontSize: 11 }}>{isEdit ? `${editRec.code} · ${editRec.tag}` : 'กำหนดแหล่งเงินสำหรับจับคู่กับรายการลงทุน'}</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 10 }}>
            <div>
              <label className="lt-modal-label">รหัสแหล่งเงิน <span className="cfg-required">*</span></label>
              <input className="cfg-input mono" value={f.code} autoFocus={!isEdit} disabled={isEdit} title={isEdit ? 'รหัสแก้ไขไม่ได้หลังบันทึกแล้ว' : undefined} placeholder="เช่น OPR" onChange={(e) => set('code', e.target.value)} />
            </div>
            <div>
              <label className="lt-modal-label">ชื่อแหล่งเงิน / Tag <span className="cfg-required">*</span></label>
              <input className="cfg-input" value={f.tag} placeholder="เช่น ทุนดำเนินงาน" onChange={(e) => set('tag', e.target.value)} />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label className="lt-modal-label">เพดานวงเงินรายปี (บาท)</label>
            <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>แต่ละปีมีเพดานของตัวเอง (ปีวงเงิน 1 ม.ค. – 31 ธ.ค.) · ปีที่ไม่ได้ตั้ง = ไม่ตรวจเพดานของแหล่งเงินนี้ · เกินเพดานเป็นคำเตือน ไม่ล็อกการทำงาน · เพดาน 0 บาท = เตือนทุกครั้งที่ใช้แหล่งเงินนี้</div>
            {f.capRows.map((r, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '110px 1fr 34px', gap: 8, marginBottom: 6, alignItems: 'center' }}>
                <input className="cfg-input mono" inputMode="numeric" maxLength={4} placeholder={'ปี พ.ศ. เช่น ' + curYearBE} aria-label="ปี พ.ศ. ของเพดาน" value={r.year} onChange={(e) => setCap(i, 'year', e.target.value)} />
                <input className="cfg-input mono" type="number" min="0" step="any" style={{ textAlign: 'right' }} placeholder="เพดาน (บาท)" aria-label="เพดานวงเงินของปีนี้ (บาท)" value={r.cap} onChange={(e) => setCap(i, 'cap', e.target.value)} />
                <button type="button" className="btn ghost sm" aria-label="ลบเพดานปีนี้" onClick={() => set('capRows', f.capRows.filter((_, j) => j !== i))}><Icon name="close" size={12} /></button>
              </div>
            ))}
            <button type="button" className="btn dashed sm" onClick={() => set('capRows', [...f.capRows, { year: String(curYearBE), cap: '' }])}><Icon name="plus" size={13} /> เพิ่มเพดานรายปี</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10, marginTop: 12 }}>
            <div>
              <label className="lt-modal-label">รหัสบัญชี GL</label>
              {(() => {
                const gl = ftGlList();
                if (!gl.length) return <input className="cfg-input mono" value={f.glCode} placeholder="เช่น 11030101" onChange={(e) => set('glCode', e.target.value)} />;
                const hit = gl.find(a => a.code === String(f.glCode || ''));
                return (
                  <select className="cfg-input" value={f.glCode || ''} onChange={(e) => set('glCode', e.target.value)} title="อ้างอิงจากผังบัญชี">
                    <option value="">— เลือกรหัสบัญชี —</option>
                    {f.glCode && !hit && <option value={f.glCode}>{f.glCode} (ไม่พบในผังบัญชี)</option>}
                    {gl.map(a => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
                  </select>
                );
              })()}
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label className="lt-modal-label">หมายเหตุ</label>
            <input className="cfg-input" value={f.note} placeholder="คำอธิบายการใช้แหล่งเงินนี้" onChange={(e) => set('note', e.target.value)} />
          </div>

          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}

          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}>
              <Icon name="check" /> {isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มแหล่งเงิน'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

function InvestFundTagConfigPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(window.ivFundTagLoad);
  const [form, setForm] = useState(null);
  const FT_F0 = { q: '', status: '' };
  const [f, setF] = useState(FT_F0);
  const [qf, setQf] = useState(FT_F0);

  const persist = (next) => { setList(next); window.ivFundTagSave(next); };
  const [port] = useState(() => window.ivLoadPort ? window.ivLoadPort() : []);
  const curYearBE = Number(ivToday().slice(0, 4)) + 543;
  const yearOpts = Array.from(new Set([curYearBE - 1, curYearBE, curYearBE + 1, ...list.flatMap(r => Object.keys(r.caps || {}).map(Number))])).sort((a, b) => b - a);
  const [year, setYear] = useState(curYearBE);

  const handleSubmit = (rec) => {
    const exists = list.some(r => r.id === rec.id);
    if (exists) {
      persist(list.map(r => r.id === rec.id ? rec : r));
      audit.log({ action: 'update', module: 'การเงินการลงทุน — ค่าคงที่แหล่งเงิน', target: `${rec.code} · ${rec.tag}`, summary: `แก้ไขแหล่งเงิน “${rec.tag}”` });
      onToast && onToast(`บันทึกแหล่งเงิน “${rec.tag}” เรียบร้อยแล้ว`);
    } else {
      persist([rec, ...list]);
      audit.log({ action: 'create', module: 'การเงินการลงทุน — ค่าคงที่แหล่งเงิน', target: `${rec.code} · ${rec.tag}`,
        summary: `เพิ่มแหล่งเงิน “${rec.tag}”`, changes: [{ field: 'รหัสแหล่งเงิน', before: '—', after: rec.code }] });
      onToast && onToast(`เพิ่มแหล่งเงิน “${rec.tag}” เรียบร้อยแล้ว`);
    }
    setForm(null);
  };

  const toggle = (rec) => {
    persist(list.map(r => r.id === rec.id ? { ...r, enabled: !r.enabled } : r));
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ค่าคงที่แหล่งเงิน', target: `${rec.code} · ${rec.tag}`,
      summary: (rec.enabled ? 'ปิด' : 'เปิด') + `ใช้งานแหล่งเงิน “${rec.tag}”` });
    onToast && onToast((rec.enabled ? 'ปิด' : 'เปิด') + `ใช้งาน “${rec.tag}” แล้ว`);
  };

  const shown = list.filter(r => {
    if (qf.status === 'on' && !r.enabled) return false;
    if (qf.status === 'off' && r.enabled) return false;
    if (!qf.q.trim()) return true;
    const n = qf.q.toLowerCase();
    return [r.code, r.tag, r.glCode, r.note].some(v => String(v ?? '').toLowerCase().includes(n));
  });

  return (
    <div className="cfg-srch-std" data-screen-label="หน้าค่าคงที่แหล่งเงิน Tagging">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ค่าคงที่แหล่งเงิน / Tagging</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            กำหนดแหล่งเงินที่ใช้ลงทุน (Fund Source) พร้อมเพดานวงเงินรายปีและบัญชี GL — ยอด "ใช้ไป" คำนวณจากรายการลงทุนจริง เกินเพดานเป็นคำเตือนในแผงตรวจวงเงิน
          </div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" onClick={() => setForm({})}><Icon name="plus" /> เพิ่มแหล่งเงิน</button>
      </div>

      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหารหัส, ชื่อแหล่งเงิน, GL..."
          onSearch={() => setQf(f)} onReset={() => { setF(FT_F0); setQf(FT_F0); }}
          count={shown.length} total={list.length}>
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}>
            <option value="">ทุกสถานะ</option><option value="on">เปิดใช้งาน</option><option value="off">ปิดใช้งาน</option>
          </select>
          <select className="filter-select" value={year} aria-label="ปีที่แสดงเพดานและยอดใช้ไป" onChange={(e) => setYear(Number(e.target.value))}>
            {yearOpts.map(y => <option key={y} value={y}>ปี {y} (1 ม.ค. – 31 ธ.ค. {y})</option>)}
          </select>
        </IvCfgToolbar>
        <div className="table-wrap">
          <div className="table-scroll">
<table className="tbl" style={{ minWidth: 1040 }}>
            <thead><tr>
              <th style={{ width: 70 }}>รหัส</th><th style={{ minWidth: 160 }}>แหล่งเงิน / Tag</th>
              <th style={{ width: 170 }}>รหัสบัญชี GL</th>
              <th className="right" style={{ width: 130 }}>เพดานปี {year}</th>
              <th className="right" style={{ width: 120 }}>ใช้ไป</th>
              <th className="right" style={{ width: 120 }}>คงเหลือ</th>
              <th style={{ width: 150 }}>สัดส่วนการใช้</th>
              <th className="center" style={{ width: 70 }}>ประวัติ</th>
              <th className="center" style={{ width: 80 }}>ใช้งาน</th>
              <th className="center" style={{ width: 90 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {shown.map(r => {
                const cap = window.ivFundTagCap(r, year);
                const used = window.ivFundTagUsed(r, year);
                const pct = cap ? used / cap * 100 : 0;
                // ไม่มีเมนูค่าคงที่ผูกใช้แหล่งเงิน (แถวเพดานเป็นแถวย่อยของเมนูเดียวกัน) จึงปิดได้เสมอ · รายการลงทุนที่อ้างไม่ขวางการปิด แสดง "(ปิดใช้งาน)" ในรายการเดิม (DEC-870 ข้อ 3)
                const refs = [];
                return (
                  <tr key={r.id} className={r.enabled ? undefined : 'dat-off'}>
                    <td className="mono">{r.code}</td>
                    <td>
                      <span className={"chip " + r.color}><span className="dot-c" />{r.tag}</span>
                      {r.note && <div className="lt-row-note muted" style={{ marginTop: 3 }}>{r.note}</div>}
                    </td>
                    <td style={{ fontSize: 12 }}>{r.glCode ? <><span className="mono">{r.glCode}</span>{ftGlName(r.glCode) && <div className="muted" style={{ fontSize: 11 }}>{ftGlName(r.glCode)}</div>}</> : <span className="muted">—</span>}</td>
                    <td className="right mono">{cap == null ? <span className="muted" title="ไม่ได้ตั้งเพดานปีนี้ จึงไม่ตรวจ">ไม่ได้ตั้ง</span> : fmt.money(cap, 2)}</td>
                    <td className="right mono">{fmt.money(used, 2)}</td>
                    <td className="right mono">{cap == null ? '—' : cap === 0 ? <span className="muted">—</span> : <span style={{ color: cap - used < 0 ? 'var(--danger)' : undefined }}>{(cap - used < 0 ? '−' : '') + fmt.money(Math.abs(cap - used), 2)}</span>}</td>
                    <td>
                      {/* เพดาน 0 บาท = เตือนทุกครั้งที่ใช้แหล่งนี้ (ไม่ใช่ห้ามลงทุน) — DEC-870 ข้อ 7 */}
                      {cap === 0 ? <span className="pill warn" title="เพดาน 0 บาท: ระบบเตือนทุกครั้งที่เลือกแหล่งเงินนี้ ผู้ส่งอนุมัติต่อได้ ผู้อนุมัติใส่เหตุผล">เตือนทุกครั้ง</span> : cap == null ? <span className="muted">—</span> : <>
                        <IvBar pct={pct} />
                        <div className="muted mono" style={{ fontSize: 11, marginTop: 3 }}>{pct.toFixed(1)}%{used > cap ? ' · เกินเพดาน' : ''}</div>
                      </>}
                    </td>
                    <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติการแก้ไขแหล่งเงิน" module="การเงินการลงทุน — ค่าคงที่แหล่งเงิน" code={r.code} name={r.tag} />}</td>
                    <td className="center"><IvStatusSwitch on={r.enabled} name={r.code + ' · ' + r.tag} onToggle={() => toggle(r)} usedBy={refs} effect="จะไม่แสดงเป็นตัวเลือกเมื่อบันทึกการลงทุนใหม่ ข้อมูลเดิมยังคงอยู่ (รายการเดิมแสดง “(ปิดใช้งาน)”)" /></td>
                    <td className="center"><IvRowEditBtn onClick={() => setForm({ editRec: r })} /></td>
                  </tr>
                );
              })}
              {shown.length === 0 && <tr><td colSpan="10" className="empty-state" style={{ padding: 28 }}>— ไม่พบแหล่งเงินตามเงื่อนไข —</td></tr>}
            </tbody>
          </table>
          </div>
        </div>
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> เฉพาะแหล่งเงินที่ “เปิดใช้งาน” เท่านั้นที่จะแสดงเป็นตัวเลือกเมื่อบันทึกรายการลงทุน</div>

      {form && <FtFormModal list={list} editRec={form.editRec} onClose={() => setForm(null)} onSubmit={handleSubmit} />}
    </div>
  );
}

Object.assign(window, { InvestFundTagConfigPage });
