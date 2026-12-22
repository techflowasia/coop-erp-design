// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ค่าคงที่ — กำหนดประเภทสินทรัพย์ลงทุน
//  รายการประเภทสินทรัพย์ ⇄ รายละเอียด (จัดกลุ่ม/ความเสี่ยง/เงื่อนไขการบันทึก)
// ════════════════════════════════════════════════════════════════════

let _ivtUidSeq = 0;
const ivtUid = () => 'IVT-N' + (++_ivtUidSeq);
const ivtToday = () => new Date().toISOString().slice(0, 10);
const IVT_USER = 'จันทร์เพ็ญ มาลี';

// แถวหัวข้อติดด้านบนเมื่อเลื่อน (แบบหน้าอนุมัติจ่ายสินเชื่อ)
const ivtSticky = (el) => {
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

function ivtLoad() {
  try { const s = localStorage.getItem('invest_asset_types'); if (s) return JSON.parse(s).map(ivtNormalize); } catch (e) {}
  return window.IV_ASSET_TYPE_SEED.map(r => ({ ...r }));
}
// รองรับข้อมูลเก่าใน localStorage ที่ยังไม่มีฟิลด์ใหม่
const ivtNormalize = (r) => ({ valuationMode: 'value', needTerm: false, termUnits: [],
  detailType: ((window.IV_ASSET_TYPE_SEED || []).find(x => x.code === r.code) || {}).detailType || 'BASIC',
  principalInstallment: !!((window.IV_ASSET_TYPE_SEED || []).find(x => x.code === r.code) || {}).principalInstallment, ...r });
function ivtSaveLS(list) { try { localStorage.setItem('invest_asset_types', JSON.stringify(list)); } catch (e) {} }

// ชนิดรายละเอียดของประเภท (ตรง DB DETAIL_TYPE) — กำหนดหน้าจอกรอกตอนบันทึกการลงทุน (DEC-870 ข้อ 4)
const IVT_DETAIL_TYPES = [
  { v: 'BASIC', l: 'พื้นฐาน' }, { v: 'LOAN', l: 'เงินกู้' }, { v: 'DEPOSIT', l: 'เงินฝาก' }, { v: 'SHARE', l: 'หุ้นสหกรณ์' },
  { v: 'BOND', l: 'พันธบัตร' }, { v: 'DEBENTURE', l: 'หุ้นกู้' }, { v: 'STOCK', l: 'หุ้นสามัญ' }, { v: 'FUND', l: 'กองทุน' },
];
const ivtDetailLabel = (v) => (IVT_DETAIL_TYPES.find(x => x.v === v) || {}).l || v || '—';
// กลุ่มสินทรัพย์ให้เลือก: เฉพาะที่เปิดใช้งานและไม่ถูกลบ (ถ้ามีเมนูกลุ่มสินทรัพย์) + ค่าเดิมที่บันทึกไว้แต่ปิดแล้ว แสดง "(ปิดใช้งาน)" เลือกใหม่ไม่ได้ (DEC-302)
const ivtGroupOpts = (cur) => {
  const rows = window.ivxAssetGroupRows ? window.ivxAssetGroupRows() : null;
  if (!rows) return window.IV_ASSET_GROUPS.map(g => ({ v: g, l: g }));
  const out = rows.filter(r => r.enabled !== false).map(r => ({ v: r.name, l: r.name }));
  if (cur && !out.some(o => o.v === cur)) out.push({ v: cur, l: cur + ' (ปิดใช้งาน)' });
  return out;
};
// สูตรตัดจำหน่ายให้เลือก: เฉพาะชนิด "ตัดจำหน่าย" ที่เปิดใช้งาน + ค่าเดิมที่ปิดแล้วแสดง "(ปิดใช้งาน)"
const ivtFormulaOpts = (cur) => {
  const rows = window.ivxFormulas ? window.ivxFormulas() : [];
  const out = rows.filter(r => r.enabled !== false && r.type === 'AMORTIZATION').map(r => ({ v: r.code, l: r.code + ' · ' + r.name }));
  if (cur && !out.some(o => o.v === cur)) { const r = rows.find(x => x.code === cur); out.push({ v: cur, l: (r ? r.code + ' · ' + r.name : cur) + ' (ปิดใช้งาน)' }); }
  return out;
};
const ivRiskPill = (risk) => {
  const r = window.IV_RISK[risk];
  return <span className={"pill " + (r ? r.pill : 'neutral')}>{risk}</span>;
};
const ivYesNo = (on) => on
  ? <span className="chip success"><span className="dot-c" />ต้องบันทึก</span>
  : <span className="muted">— ไม่บังคับ —</span>;

// ─── ฟิลด์ฟอร์ม ──────────────────────────────────────────────────────
function IvtField({ label, hint, children, span = 1 }) {
  return (
    <div className="dat-field" style={{ gridColumn: 'span ' + span }}>
      <label className="dat-label">{label}</label>
      {children}
      {hint && <div className="dat-hint">{hint}</div>}
    </div>
  );
}
function IvtSection({ icon, title, sub, children }) {
  return (
    <div className="search-card dat-section">
      <div className="dat-section-head">
        <span className="dat-section-ico"><Icon name={icon} size={15} /></span>
        <div>
          <div className="dat-section-title">{title}</div>
          {sub && <div className="muted" style={{ fontSize: 11.5 }}>{sub}</div>}
        </div>
      </div>
      <div className="dat-grid">{children}</div>
    </div>
  );
}
function IvtToggle({ on, onChange, disabled }) {
  return (
    <button type="button" className={"lt-switch" + (on ? ' on' : '')} role="switch" aria-checked={on}
            disabled={disabled} onClick={() => !disabled && onChange(!on)}>
      <span className="lt-switch-knob" />
    </button>
  );
}
const IvtRead = ({ children }) => <div className="dat-read">{children}</div>;

// แถวสวิตช์ + คำอธิบายสั้นในฟิลด์
function IvtFlagField({ label, hint, on, onText, offText, editing, onChange }) {
  return (
    <IvtField label={label} hint={hint}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <IvtToggle on={on} disabled={!editing} onChange={onChange} />
        <span className="muted" style={{ fontSize: 12 }}>{on ? onText : offText}</span>
      </div>
    </IvtField>
  );
}

// บันทึกการลงทุนแบบ — มูลค่า (บาท) หรือ หน่วยลงทุน
function IvtValuationField({ value, editing, onChange }) {
  const modes = window.IV_VALUATION_MODES;
  const cur = modes[value] || modes.value;
  return (
    <IvtField label="บันทึกการลงทุนแบบ" hint={cur.hint} span={2}>
      {editing
        ? <div className="seg">{Object.keys(modes).map(k => (
            <button key={k} type="button" className={"seg-btn" + (value === k ? ' active' : '')} onClick={() => onChange(k)}>{modes[k].label}</button>))}</div>
        : <IvtRead><span className={"chip " + cur.pill}><span className="dot-c" />{cur.label}</span></IvtRead>}
    </IvtField>
  );
}

// หน่วยระยะเวลาที่เลือกได้ (วัน/เดือน/ปี)
function IvtTermUnitsField({ units, editing, onChange }) {
  const all = window.IV_TERM_UNITS;
  const list = units || [];
  const toggle = (u) => {
    const has = list.includes(u);
    const next = has ? list.filter(x => x !== u) : [...list, u];
    onChange(all.filter(x => next.includes(x)));
  };
  return (
    <IvtField label="หน่วยระยะเวลาที่เลือกได้" hint="หน่วยที่ผู้บันทึกเลือกได้เมื่อกรอกระยะเวลา/อายุของตราสาร" span={2}>
      {editing
        ? <div className="ivt-unit-group">{all.map(u => {
            const on = list.includes(u);
            return <button key={u} type="button" className={"ivt-unit-chip" + (on ? ' on' : '')} onClick={() => toggle(u)}>
              <Icon name={on ? 'check' : 'plus'} size={11} /> {u}</button>;
          })}</div>
        : <IvtRead>{list.length
            ? <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{list.map(u => <span key={u} className="chip info"><span className="dot-c" />{u}</span>)}</div>
            : '— ทุกหน่วย —'}</IvtRead>}
    </IvtField>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Detail / edit — รูปแบบเดียวกับหน้าประเภทเงินฝาก
//  ‹ กลับสู่รายการ + การ์ดหัว + แถว "ชื่อช่อง ซ้าย – ค่า ขวา"
//  ตอนดู = ข้อความล้วน · ตอนแก้ไข = ช่องกรอก/สวิตช์
// ════════════════════════════════════════════════════════════════════
function IvtGroup({ title, sub, children }) {
  return (
    <div className="l2-group">
      <div className="l2-gh"><span className="l2-gh-t">{title}</span></div>
      {sub && <div className="muted" style={{ fontSize: 11, padding: '0 0 6px', lineHeight: 1.4 }}>{sub}</div>}
      {children}
    </div>
  );
}
function IvtRow({ label, hint, children }) {
  return (
    <div className="l2-row" style={{ padding: '5px 0', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)' }}>
      <div className="l2-label">{label}{hint && <div className="muted" style={{ fontSize: 11, fontWeight: 400, marginTop: 2 }}>{hint}</div>}</div>
      <div className="l2-ctrl">{children}</div>
    </div>
  );
}
const IvtVal = ({ children }) => <div className="l2-val">{children}</div>;
// แถวเงื่อนไข: ดู = ข้อความ · แก้ไข = สวิตช์ + ข้อความ
function IvtFlagRow({ label, hint, on, onText, offText, editing, onChange }) {
  return (
    <IvtRow label={label} hint={hint}>
      {editing
        ? <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, width: '100%' }}>
            <IvtToggle on={on} onChange={onChange} />
            <span className="muted" style={{ fontSize: 12, width: 64 }}>{on ? onText : offText}</span>
          </div>
        : <IvtVal>{on ? onText : <span className="muted">{offText}</span>}</IvtVal>}
    </IvtRow>
  );
}

function IvtDetail({ record, onBack, onSave, startEditing }) {
  const [editing, setEditing] = useState(!!startEditing);
  const [draft, setDraft] = useState(record);
  const [err, setErr] = useState('');
  const [askSave, setAskSave] = useState(null);
  const [askLeave, setAskLeave] = useState(null);   // 'cancel' | 'back'
  useEffect(() => { if (!editing) setDraft(record); }, [record, editing]);
  const dirty = editing && JSON.stringify(draft) !== JSON.stringify(record);

  const cur = editing ? draft : record;
  const [notice, setNotice] = useState('');
  const set = (k, v) => { setDraft(d => ({ ...d, [k]: v })); if (k === 'name') setErr(''); };
  // จำนวนรายการลงทุนที่ใช้ประเภทนี้ — ล็อกชนิดรายละเอียดเมื่อมี (DEC-870 ข้อ 4)
  const usedCount = window.ivPortRefsText(p => p.assetTypeCode === record.code).length;
  // เปลี่ยนชนิดรายละเอียดจากพันธบัตร/หุ้นกู้เป็นชนิดอื่นขณะติ๊กทยอยคืนเงินต้น → เอาติ๊กออกให้เองและแจ้งผู้ใช้
  const setDetail = (v) => {
    setDraft(d => {
      const n = { ...d, detailType: v };
      if (d.principalInstallment && !window.ivCanSetPrincipalInstallment(n)) { n.principalInstallment = false; setNotice('ชนิดนี้ไม่รองรับการทยอยคืนเงินต้น ระบบยกเลิกการติ๊กให้แล้ว'); }
      return n;
    });
  };
  const modes = window.IV_VALUATION_MODES;
  const mode = modes[cur.valuationMode] || modes.value;
  const units = cur.termUnits || [];
  const toggleUnit = (u) => {
    const next = units.includes(u) ? units.filter(x => x !== u) : [...units, u];
    set('termUnits', window.IV_TERM_UNITS.filter(x => next.includes(x)));
  };

  const IVT_LABELS = { name: 'ชื่อประเภทสินทรัพย์', group: 'กลุ่มสินทรัพย์', risk: 'ระดับความเสี่ยง', valuationMode: 'บันทึกการลงทุนแบบ', detailType: 'ชนิดรายละเอียด', formulaCode: 'สูตรตัดจำหน่าย',
    countLimit: 'นับรวมวงเงินลงทุนประจำปี', needMaturity: 'ต้องบันทึกวันครบกำหนด', needRate: 'ต้องบันทึกอัตราดอกเบี้ย',
    needMarketValue: 'ต้องบันทึกมูลค่าตลาด', needTerm: 'กำหนดระยะเวลา/อายุตราสาร', termUnits: 'หน่วยระยะเวลา', principalInstallment: 'รองรับการทยอยคืนเงินต้น', note: 'หมายเหตุ' };
  const canInst = window.ivCanSetPrincipalInstallment(cur);   // ติ๊กได้เฉพาะพันธบัตร/หุ้นกู้ (รอบ 10)
  const fmtV = (k, v) => k === 'valuationMode' ? (modes[v] || modes.value).label : k === 'detailType' ? ivtDetailLabel(v) : k === 'formulaCode' ? (v || '— ไม่ระบุ —') : typeof v === 'boolean' ? (v ? 'ใช่' : 'ไม่ใช่')
    : Array.isArray(v) ? (v.length ? v.join(' / ') : 'ทุกหน่วย') : v;
  const startEdit = () => { setDraft(record); setErr(''); setNotice(''); setEditing(true); };
  const cancel    = () => { setDraft(record); setErr(''); setNotice(''); setEditing(false); };
  const askCancel = () => { if (dirty) setAskLeave('cancel'); else cancel(); };
  const askBack   = () => { if (dirty) setAskLeave('back'); else onBack(); };
  const requestSave = () => {
    if (!String(draft.name || '').trim()) return setErr('กรุณาระบุชื่อประเภทสินทรัพย์');
    if ((draft.valuationMode || 'value') !== (record.valuationMode || 'value')) {
      const used = window.ivPortRefsText(p => p.assetTypeCode === record.code);
      if (used.length) return setErr('เปลี่ยนรูปแบบการบันทึกไม่ได้ เพราะมีรายการลงทุนใช้ประเภทนี้อยู่ ' + used.length + ' รายการ (เช่น ' + used[0].replace('รายการลงทุน ', '') + ')');
    }
    if (!(draft.group || '').trim()) return setErr('กรุณาเลือกกลุ่มสินทรัพย์');
    if ((draft.detailType || 'BASIC') !== (record.detailType || 'BASIC') && usedCount) return setErr('แก้ชนิดรายละเอียดไม่ได้ เพราะมีรายการลงทุนใช้ประเภทนี้อยู่ ' + usedCount + ' รายการ');
    if (draft.needTerm && !(draft.termUnits || []).length) return setErr('ต้องเลือกหน่วยระยะเวลาอย่างน้อย 1 หน่วย (วัน เดือน หรือ ปี) เมื่อกำหนดระยะเวลา/อายุตราสาร');
    setAskSave(ivDiff(record, { ...draft, name: draft.name.trim() }, IVT_LABELS, fmtV));
  };
  const save = () => {
    const rec = { ...draft, name: draft.name.trim(), principalInstallment: !!draft.principalInstallment && window.ivCanSetPrincipalInstallment(draft), updatedDate: ivtToday(), updatedBy: IVT_USER };
    setAskSave(null); onSave(rec); setEditing(false);
    ivSuccess('บันทึกข้อมูลเรียบร้อยแล้ว', 'บันทึกประเภทสินทรัพย์ “' + rec.code + ' · ' + rec.name + '” เรียบร้อยแล้ว');
  };

  return (
    <div data-screen-label="หน้ารายละเอียดประเภทสินทรัพย์ลงทุน">
      <div className="page-actions dep-open-sticky" ref={ivtSticky}>
        <button className="btn sm" onClick={askBack}><Icon name="chevLeft" /> กลับสู่รายการ</button>
        <span className="spacer" />
        <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
          <Icon name="clock-circle" size={11} /> แก้ไขล่าสุด: {record.updatedDate ? fmt.date(record.updatedDate) + (record.updatedBy ? ' โดย ' + record.updatedBy : '') : 'ยังไม่มีการแก้ไข'}
        </span>
        {!editing
          ? <button className="btn primary sm" data-keep-top="" onClick={startEdit}><Icon name="edit" /> แก้ไขข้อมูล</button>
          : <>
              <button className="btn sm" data-keep-top="" onClick={askCancel}>ยกเลิก</button>
              <button className="btn primary sm" data-keep-top="" onClick={requestSave}><Icon name="check" /> บันทึกข้อมูล</button>
            </>}
      </div>

      <div className="search-card lt-head-card">
        <div className="lt-head-main">
          <div className="lt-head-ico"><Icon name="shares" size={20} /></div>
          <div style={{ minWidth: 0, flex: 1 }}>
            {editing ? (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <input className="cfg-input mono" style={{ width: 110 }} value={draft.code} placeholder="รหัส" disabled />
                <input className={"cfg-input lt-name-input" + (err ? ' err' : '')} style={{ flex: 1, minWidth: 240, borderColor: err ? 'var(--danger)' : undefined }} value={draft.name} placeholder="ชื่อประเภทสินทรัพย์" onChange={(e) => set('name', e.target.value)} />
                {err && <div style={{ flexBasis: '100%', color: 'var(--danger)', fontSize: 12 }}>{err}</div>}
              </div>
            ) : (
              <h1 className="lt-head-title"><span className="mono" style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{record.code}</span> · {record.name}</h1>
            )}
            <div className="lt-head-meta">
              <span className="mono">{record.id}</span><span className="dot" />
              <span>สร้าง {fmt.date(record.createdDate)} โดย {record.createdBy}</span>
            </div>
          </div>
          {record.enabled
              ? <span className="chip success" style={{ height: 24 }}><span className="dot-c" /> เปิดใช้งาน</span>
              : <span className="chip" style={{ height: 24 }}>ปิดใช้งาน</span>}
        </div>
        <div className="lt-head-dates">
          <div className="lt-date"><span className="lt-date-k">กลุ่มสินทรัพย์</span><span className="lt-date-v">{cur.group}</span></div>
          <div className="lt-date"><span className="lt-date-k">ระดับความเสี่ยง</span><span className="lt-date-v">{cur.risk}</span></div>
          {!editing && (
            <div className="lt-date" style={{ flex: 1 }}><span className="lt-date-k">หมายเหตุ</span>
              <span className="lt-date-v" style={{ fontWeight: 400 }}>{record.note || <span className="muted">—</span>}</span></div>
          )}
        </div>
        {editing && (
          <div className="lt-head-dates" style={{ marginTop: 8, paddingTop: 8 }}>
            <div className="lt-date" style={{ flex: 1 }}><span className="lt-date-k">หมายเหตุ</span>
              <input className="cfg-input" value={draft.note || ''} onChange={(e) => set('note', e.target.value)} placeholder="คำอธิบายประกอบ (ไม่บังคับ)" /></div>
          </div>
        )}
      </div>

      {notice && (
        <div className="dat-warn" style={{ marginBottom: 8 }}>
          <Icon name="info" size={14} /><span>{notice}</span>
        </div>
      )}
      {!cur.countLimit && (
        <div className="dat-warn">
          <Icon name="info" size={14} />
          <span>สินทรัพย์ประเภทนี้ตั้งค่า <b>ไม่นับรวมวงเงินลงทุนประจำปี</b> — รายการลงทุนจะไม่ถูกนำไปตรวจสอบกับเพดานวงเงินที่ประกาศไว้</span>
        </div>
      )}

      <div className="search-card l2-card">
        <div className="l2-cols">
          <div className="l2-col">
            <IvtGroup title="การจัดประเภท" sub="กลุ่มสินทรัพย์ ระดับความเสี่ยง และรูปแบบการบันทึกมูลค่า">
              <IvtRow label="กลุ่มสินทรัพย์">
                {editing
                  ? <select className="l2-select" style={{ maxWidth: 210 }} value={cur.group} onChange={(e) => set('group', e.target.value)}>
                      {ivtGroupOpts(record.group).map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
                  : <IvtVal>{cur.group}</IvtVal>}
              </IvtRow>
              <IvtRow label="ชนิดรายละเอียด" hint={usedCount ? 'แก้ชนิดรายละเอียดไม่ได้ เพราะมีรายการลงทุนใช้ประเภทนี้อยู่ ' + usedCount + ' รายการ' : 'ชนิดที่ใช้เลือกหน้าจอกรอกตอนบันทึกการลงทุน (พันธบัตร/หุ้นกู้ทยอยคืนเงินต้นได้)'}>
                {editing
                  ? <select className="l2-select" style={{ maxWidth: 210 }} value={cur.detailType || 'BASIC'} disabled={!!usedCount} title={usedCount ? 'แก้ชนิดรายละเอียดไม่ได้ เพราะมีรายการลงทุนใช้ประเภทนี้อยู่ ' + usedCount + ' รายการ' : undefined} onChange={(e) => setDetail(e.target.value)}>
                      {IVT_DETAIL_TYPES.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
                  : <IvtVal>{ivtDetailLabel(cur.detailType || 'BASIC')}</IvtVal>}
              </IvtRow>
              <IvtRow label="สูตรตัดจำหน่าย" hint="เลือกจากสูตรชนิดตัดจำหน่ายที่เปิดใช้งาน · ไม่บังคับ">
                {editing
                  ? <select className="l2-select" style={{ maxWidth: 210 }} value={cur.formulaCode || ''} onChange={(e) => set('formulaCode', e.target.value)}>
                      <option value="">— ไม่ระบุ —</option>
                      {ivtFormulaOpts(record.formulaCode).map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
                  : <IvtVal>{cur.formulaCode ? (ivtFormulaOpts(cur.formulaCode).find(o => o.v === cur.formulaCode) || {}).l || cur.formulaCode : <span className="muted">— ไม่ระบุ —</span>}</IvtVal>}
              </IvtRow>
              <IvtRow label="ระดับความเสี่ยง">
                {editing
                  ? <select className="l2-select" style={{ maxWidth: 210 }} value={cur.risk} onChange={(e) => set('risk', e.target.value)}>
                      {Object.keys(window.IV_RISK).map(k => <option key={k} value={k}>{k}</option>)}</select>
                  : <IvtVal>{cur.risk}</IvtVal>}
              </IvtRow>
              <IvtRow label="บันทึกการลงทุนแบบ" hint="มูลค่า = กรอกจำนวนเงิน · หน่วย = จำนวนหน่วย × ราคาต่อหน่วย">
                {editing
                  ? <select className="l2-select" style={{ maxWidth: 210 }} value={cur.valuationMode || 'value'} onChange={(e) => set('valuationMode', e.target.value)}>
                      {Object.keys(modes).map(k => <option key={k} value={k}>{modes[k].label}</option>)}</select>
                  : <IvtVal>{mode.label}</IvtVal>}
              </IvtRow>
              <IvtFlagRow label="นับรวมวงเงินลงทุนประจำปี" hint="นำมูลค่าลงทุนไปตรวจสอบกับเพดานวงเงินที่ประกาศ"
                          on={cur.countLimit} onText="นับรวม" offText="ไม่นับรวม" editing={editing} onChange={(v) => set('countLimit', v)} />
            </IvtGroup>
          </div>
          <div className="l2-col">
            <IvtGroup title="เงื่อนไขการบันทึกข้อมูล" sub="ฟิลด์ที่บังคับกรอกเมื่อบันทึกรายการลงทุนประเภทนี้">
              <IvtFlagRow label="ต้องบันทึกวันครบกำหนด" hint="วันไถ่ถอน/ครบกำหนดของตราสาร"
                          on={cur.needMaturity} onText="บังคับกรอก" offText="ไม่บังคับ" editing={editing} onChange={(v) => set('needMaturity', v)} />
              <IvtFlagRow label="ต้องบันทึกอัตราดอกเบี้ย" hint="อัตราผลตอบแทน/คูปองต่อปี"
                          on={cur.needRate} onText="บังคับกรอก" offText="ไม่บังคับ" editing={editing} onChange={(v) => set('needRate', v)} />
              <IvtFlagRow label="ต้องบันทึกมูลค่าตลาด" hint="ต้องกรอกราคาตลาด / NAV ทุกครั้งที่ประเมินมูลค่า"
                          on={cur.needMarketValue} onText="บังคับกรอก" offText="ไม่บังคับ" editing={editing} onChange={(v) => set('needMarketValue', v)} />
              <IvtFlagRow label="กำหนดระยะเวลา/อายุตราสาร" hint="บัตรเงินฝาก ตั๋วสัญญาใช้เงิน เงินฝากประจำ ฯลฯ"
                          on={cur.needTerm} onText="กำหนดได้" offText="ไม่กำหนด" editing={editing} onChange={(v) => set('needTerm', v)} />
              {/* รอบ 10 (CHG-121): ช่องติ๊ก "รองรับการทยอยคืนเงินต้น" · ติ๊กได้เฉพาะพันธบัตร/หุ้นกู้ · ตั๋วและบัตรเงินฝากติ๊กไม่ได้ */}
              <IvtRow label="รองรับการทยอยคืนเงินต้น" hint={canInst
                ? 'ติ๊กแล้ว หน้าบันทึกการลงทุนจะมีช่อง “วิธีคืนต้น” ให้เลือก คืนครั้งเดียว หรือ ทยอยคืนเป็นงวด · รายการที่บันทึกไว้แล้วไม่เปลี่ยน'
                : 'ติ๊กไม่ได้ — ประเภทนี้ (ตั๋ว บัตรเงินฝาก เงินฝาก หุ้น กองทุน หรือประเภทพื้นฐาน) คืนเงินต้นครั้งเดียวเมื่อครบกำหนดเท่านั้น'}>
                {editing
                  ? <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, width: '100%', opacity: canInst ? 1 : 0.5 }}>
                      <IvtToggle on={!!cur.principalInstallment && canInst} disabled={!canInst} onChange={(v) => canInst && set('principalInstallment', v)} />
                      <span className="muted" style={{ fontSize: 12, width: 64 }}>{cur.principalInstallment && canInst ? 'รองรับ' : 'ไม่รองรับ'}</span>
                    </div>
                  : <IvtVal>{cur.principalInstallment && canInst ? 'รองรับ' : <span className="muted">ไม่รองรับ</span>}</IvtVal>}
              </IvtRow>
              {cur.needTerm && (
                <IvtRow label="หน่วยระยะเวลาที่เลือกได้" hint="หน่วยที่เลือกได้เมื่อกรอกระยะเวลา/อายุของตราสาร">
                  {editing
                    ? <div className="ivt-unit-group">{window.IV_TERM_UNITS.map(u => {
                        const on = units.includes(u);
                        return <button key={u} type="button" className={"ivt-unit-chip" + (on ? ' on' : '')} onClick={() => toggleUnit(u)}>
                          <Icon name={on ? 'check' : 'plus'} size={11} /> {u}</button>;
                      })}</div>
                    : <IvtVal>{units.length ? units.join(' / ') : 'ทุกหน่วย'}</IvtVal>}
                </IvtRow>
              )}
            </IvtGroup>
          </div>
        </div>
      </div>
      {askSave && <IvSaveConfirm subtitle={'มีผลกับการบันทึกรายการลงทุนประเภท “' + draft.name + '”'} changes={askSave} onOk={save} onClose={() => setAskSave(null)} />}
      {askLeave && <IvDiscardConfirm onKeep={() => setAskLeave(null)} onDiscard={() => { const w = askLeave; setAskLeave(null); cancel(); if (w === 'back') onBack(); }} />}
    </div>
  );
}

// ─── Add modal ───────────────────────────────────────────────────────
function IvtAddModal({ list, onClose, onCreate }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const groupOpts = ivtGroupOpts('');
  const [group, setGroup] = useState((groupOpts[0] || {}).v || '');
  const [risk, setRisk] = useState('ปานกลาง');
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!code.trim()) return setError('กรุณาระบุรหัสประเภทสินทรัพย์');
    if (!name.trim()) return setError('กรุณาระบุชื่อประเภทสินทรัพย์');
    if (list.some(r => String(r.code).toUpperCase() === code.trim().toUpperCase())) return setError('รหัสนี้ถูกใช้แล้ว');
    if (!group) return setError('กรุณาเลือกกลุ่มสินทรัพย์');
    // ประเภทใหม่เริ่มเป็น "ปิดใช้งาน" จนกว่าเจ้าหน้าที่ตั้งค่าครบและรหัสบัญชีของตราสารพร้อม แล้วเปิดเอง (DEC-870 ข้อ 2) · ค่าเริ่มต้น VALUE / BASIC
    onCreate({
      id: ivtUid(), code: code.trim().toUpperCase(), name: name.trim(), group, risk,
      countLimit: true, needMaturity: false, needRate: false, needMarketValue: false,
      valuationMode: 'value', needTerm: false, termUnits: [], detailType: 'BASIC', principalInstallment: false,
      enabled: false, createdDate: ivtToday(), createdBy: IVT_USER, note: '',
    });
  };
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 520 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="plus" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>เพิ่มประเภทสินทรัพย์ลงทุน</h2>
            <div className="muted" style={{ fontSize: 11 }}>กรอกข้อมูลหลัก แล้วตั้งเงื่อนไขการบันทึกข้อมูลต่อในขั้นถัดไป</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 10 }}>
            <div>
              <label className="lt-modal-label">รหัส <span className="cfg-required">*</span></label>
              <input className="cfg-input mono" value={code} autoFocus placeholder="เช่น REIT" onChange={(e) => { setCode(e.target.value); setError(''); }} />
            </div>
            <div>
              <label className="lt-modal-label">ชื่อประเภทสินทรัพย์ <span className="cfg-required">*</span></label>
              <input className="cfg-input" value={name} placeholder="เช่น ทรัสต์เพื่อการลงทุนในอสังหาฯ" onChange={(e) => { setName(e.target.value); setError(''); }} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
            <div>
              <label className="lt-modal-label">กลุ่มสินทรัพย์</label>
              <select className="cfg-input" value={group} onChange={(e) => setGroup(e.target.value)}>
                {groupOpts.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
            </div>
            <div>
              <label className="lt-modal-label">ระดับความเสี่ยง</label>
              <select className="cfg-input" value={risk} onChange={(e) => setRisk(e.target.value)}>
                {Object.keys(window.IV_RISK).map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
          </div>
          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}><Icon name="check" /> สร้างประเภทสินทรัพย์</button>
          </div>
        </form>
      </div>
    </>
  );
}

// ─── Main page ───────────────────────────────────────────────────────
function InvestAssetTypeConfigPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(ivtLoad);
  const [openId, setOpenId] = useState(null);
  const [startEditing, setStartEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const IVT_F0 = { q: '', group: '', status: '' };
  const [f, setF] = useState(IVT_F0);
  const [qf, setQf] = useState(IVT_F0);
  const persist = (next) => { setList(next); ivtSaveLS(next); };
  const openRec = list.find(r => r.id === openId);
  const activeCount = list.filter(r => r.enabled).length;
  // ค่าคงที่เมนูอื่นที่อ้างประเภทนี้ (ทุกสถานะที่ยังไม่ถูกลบ): ตราสาร · รหัสบัญชีของตราสาร · แถวจัดสรรวงเงินประจำปี · อำนาจอนุมัติ — ถ้ามี ห้ามปิด/ลบ (DEC-487)
  // รายการลงทุน (ธุรกรรม) ที่อ้างอยู่ไม่ขวางการปิด — รายการเดิมแสดง "(ปิดใช้งาน)" (DEC-302 · DEC-870 ข้อ 3)
  const typeRefs = (r) => {
    let lim = []; try { lim = JSON.parse(localStorage.getItem('invest_limits') || 'null') || window.IV_LIMIT_SEED || []; } catch (e) { lim = window.IV_LIMIT_SEED || []; }
    const ins = window.ivxInstruments ? window.ivxInstruments().filter(i => i.assetType === r.code).map(i => 'ตราสาร ' + i.code + ' · ' + i.name) : [];
    const acc = window.ivxAcctCodes ? window.ivxAcctCodes().filter(a => a.assetType === r.code).map(a => 'รหัสบัญชีของตราสาร ' + a.name) : [];
    const aut = window.ivxAuthorityRows ? window.ivxAuthorityRows().filter(a => (a.assetType || '') === r.code).map(a => 'ผู้มีอำนาจอนุมัติ ' + a.code + (a.note ? ' · ' + a.note : '')) : [];
    return [...lim.filter(l => !l.deleted && (l.breakdown || []).some(b => b.typeCode === r.code)).map(l => 'วงเงินลงทุนประจำปี ' + l.year), ...ins, ...acc, ...aut];
  };

  const handleCreate = (rec) => {
    persist([rec, ...list]);
    audit.log({ action: 'create', module: 'การเงินการลงทุน — ค่าคงที่ประเภทสินทรัพย์',
      target: `${rec.code} · ${rec.name}`, summary: `เพิ่มประเภทสินทรัพย์ลงทุน “${rec.name}”`,
      changes: [{ field: 'รหัส', before: '—', after: rec.code }] });
    setAdding(false); onToast && onToast(`สร้างประเภทสินทรัพย์ “${rec.name}” เรียบร้อยแล้ว · สถานะ “ปิดใช้งาน” จนกว่าจะตั้งค่าครบและกดเปิดเอง · ตั้งเงื่อนไขการบันทึกต่อได้ที่หน้านี้`);
    setStartEditing(true); setOpenId(rec.id);
  };
  const handleSave = (draft) => {
    persist(list.map(r => r.id === draft.id ? draft : r));
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ค่าคงที่ประเภทสินทรัพย์',
      target: `${draft.code} · ${draft.name}`, summary: `แก้ไขประเภทสินทรัพย์ “${draft.name}”` });
    onToast && onToast(`บันทึกประเภทสินทรัพย์ “${draft.name}” เรียบร้อยแล้ว`);
  };
  const toggle = (rec) => {
    persist(list.map(r => r.id === rec.id ? { ...r, enabled: !r.enabled } : r));
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ค่าคงที่ประเภทสินทรัพย์', target: `${rec.code} · ${rec.name}`,
      summary: (rec.enabled ? 'ปิด' : 'เปิด') + `ใช้งานประเภทสินทรัพย์ “${rec.name}”`,
      changes: [{ field: 'การใช้งาน', before: rec.enabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน', after: rec.enabled ? 'ปิดใช้งาน' : 'เปิดใช้งาน' }] });
    onToast && onToast((rec.enabled ? 'ปิด' : 'เปิด') + `ใช้งาน “${rec.name}” แล้ว`);
  };

  if (openRec) return <IvtDetail record={openRec} startEditing={startEditing}
    onBack={() => { setOpenId(null); setStartEditing(false); }} onSave={handleSave} />;

  const shown = list.filter(r => {
    if (qf.group && r.group !== qf.group) return false;
    if (qf.status === 'on' && !r.enabled) return false;
    if (qf.status === 'off' && r.enabled) return false;
    if (qf.q.trim()) { const n = qf.q.toLowerCase(); return [r.code, r.name, r.note].some(v => String(v ?? '').toLowerCase().includes(n)); }
    return true;
  });

  return (
    <div className="cfg-srch-std" data-screen-label="หน้าค่าคงที่ประเภทสินทรัพย์ลงทุน">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ค่าคงที่ประเภทสินทรัพย์ลงทุน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>กำหนดประเภทสินทรัพย์ลงทุน กลุ่มสินทรัพย์ ระดับความเสี่ยง และเงื่อนไขการบันทึกข้อมูล</div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" onClick={() => setAdding(true)}><Icon name="plus" /> เพิ่มประเภทสินทรัพย์</button>
      </div>

      <div className="lt-active-banner">
        <div className="lt-ab-ico"><Icon name="shares" /></div>
        <div>
          <div className="lt-ab-label">ประเภทสินทรัพย์ลงทุนทั้งหมด</div>
          <div className="lt-ab-name">{list.length} ประเภท
            <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}> · เปิดใช้งาน {activeCount} · ปิดใช้งาน {list.length - activeCount}</span>
          </div>
        </div>
      </div>

      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหารหัส, ชื่อประเภทสินทรัพย์, หมายเหตุ..."
          onSearch={() => setQf(f)} onReset={() => { setF(IVT_F0); setQf(IVT_F0); }}
          count={shown.length} total={list.length} unit="ประเภท">
          <select className="filter-select" value={f.group} onChange={(e) => setF(s => ({ ...s, group: e.target.value }))}>
            <option value="">ทุกกลุ่ม</option>
            {ivtGroupOpts('').map(o => <option key={o.v} value={o.v}>{o.l} ({list.filter(r => r.group === o.v).length})</option>)}
          </select>
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}>
            <option value="">ทุกสถานะ</option><option value="on">เปิดใช้งาน</option><option value="off">ปิดใช้งาน</option>
          </select>
        </IvCfgToolbar>
        <div className="table-wrap">
          <div className="table-scroll">
<table className="tbl" style={{ minWidth: 1300 }}>
            <thead>
              <tr>
                <th style={{ width: 80 }}>รหัส</th>
                <th style={{ minWidth: 220 }}>ชื่อประเภทสินทรัพย์</th>
                <th style={{ width: 110 }}>กลุ่ม</th>
                <th className="center" style={{ width: 90 }}>ความเสี่ยง</th>
                <th className="center" style={{ width: 92 }}>บันทึกแบบ</th>
                <th className="center" style={{ width: 90 }}>นับวงเงิน</th>
                <th className="center" style={{ width: 80 }}>วันครบกำหนด</th>
                <th className="center" style={{ width: 80 }}>ดอกเบี้ย</th>
                <th className="center" style={{ width: 80 }}>มูลค่าตลาด</th>
                <th className="center" style={{ width: 130 }}>ระยะเวลา</th>
                <th className="center" style={{ width: 100 }}>ทยอยคืนต้น</th>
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
                    {r.note && <div className="lt-row-note muted" title={r.note} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 300 }}>{r.note}</div>}
                  </td>
                  <td><span className="muted" style={{ fontSize: 12 }}>{r.group}</span></td>
                  <td className="center">{ivRiskPill(r.risk)}</td>
                  <td className="center">{(() => { const m = window.IV_VALUATION_MODES[r.valuationMode] || window.IV_VALUATION_MODES.value; return <span className={"chip " + m.pill}>{m.short}</span>; })()}</td>
                  <td className="center">{r.countLimit ? <Icon name="check" size={14} /> : <span className="muted">—</span>}</td>
                  <td className="center">{r.needMaturity ? <Icon name="check" size={14} /> : <span className="muted">—</span>}</td>
                  <td className="center">{r.needRate ? <Icon name="check" size={14} /> : <span className="muted">—</span>}</td>
                  <td className="center">{r.needMarketValue ? <Icon name="check" size={14} /> : <span className="muted">—</span>}</td>
                  <td className="center">{r.needTerm
                    ? <span className="mono" style={{ fontSize: 11.5 }}>{(r.termUnits && r.termUnits.length) ? r.termUnits.join(' / ') : 'ทุกหน่วย'}</span>
                    : <span className="muted">—</span>}</td>
                  <td className="center">{r.principalInstallment ? <Icon name="check" size={14} /> : <span className="muted">—</span>}</td>
                  <td className="center"><IvStatusSwitch on={r.enabled} name={r.code + ' · ' + r.name} onToggle={() => toggle(r)} usedBy={typeRefs(r)} effect="จะไม่แสดงเป็นตัวเลือกในหน้าบันทึกการลงทุน ข้อมูลเดิมยังคงอยู่" /></td>
                  <td className="center" onClick={(e) => e.stopPropagation()}>
                    <IvRowViewBtn onClick={() => { setStartEditing(false); setOpenId(r.id); }} />
                  </td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan="14" className="empty-state" style={{ padding: 28 }}>— ไม่พบประเภทสินทรัพย์ตามเงื่อนไข —</td></tr>}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> เครื่องหมาย ✓ ในคอลัมน์ “วันครบกำหนด / ดอกเบี้ย / มูลค่าตลาด” หมายถึงฟิลด์ที่บังคับกรอกเมื่อบันทึกรายการลงทุนของประเภทนั้น · คอลัมน์ “ทยอยคืนต้น” = บันทึกการลงทุนเลือกทยอยคืนเงินต้นเป็นงวดได้
      </div>

      {adding && <IvtAddModal list={list} onClose={() => setAdding(false)} onCreate={handleCreate} />}
    </div>
  );
}

Object.assign(window, { InvestAssetTypeConfigPage });
