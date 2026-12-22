// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ชุดตัวช่วยกลางของหน้าใหม่ (ค่าคงที่ · แผน · ประมาณการ · อัตราส่วน · รายงาน)
//  window.IvxCrudPage      หน้าค่าคงที่แบบรายการ + ป๊อปอัพเพิ่ม/แก้ไข + เปิด/ปิด + ลบ (ถูกผูกใช้ = ปิด/ลบไม่ได้ แจ้งเหตุผล)
//  window.IvxSettingsPage  หน้าค่าตั้งชุดเดียว (ดู/แก้ไข) ไม่มีปุ่มลบ
//  window.IVX_RATIOS · IVX_RATIO_ITEMS  นิยามอัตราส่วน 21 ตัว / รายการข้อมูลนำเข้า 18 รายการ (ใช้ร่วม)
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useEffect, useMemo } = React;

const IVX_USER = 'จันทร์เพ็ญ มาลี';
const ivxToday = () => (window.ivToday ? window.ivToday() : new Date().toISOString().slice(0, 10));
const ivxLoad = (key, seed) => {
  try { const s = localStorage.getItem(key); if (s) return JSON.parse(s); } catch (e) {}
  if (typeof seed === 'function') return seed();
  if (seed && !Array.isArray(seed)) return JSON.parse(JSON.stringify(seed));
  return (seed || []).map(r => ({ ...r }));
};
const ivxSave = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} };
let _ivxSeq = 0;
const ivxUid = (p) => (p || 'X') + '-N' + (++_ivxSeq) + Date.now().toString(36).slice(-4);
const ivxNum = (v) => { const n = Number(String(v ?? '').replace(/,/g, '')); return isNaN(n) ? 0 : n; };
const ivxIsBlank = (v) => v === '' || v === null || v === undefined;
// เงินบาททุกจอแสดงทศนิยม 2 หลักเสมอ (FND-4892) — ถ้าเรียกด้วย 0 ให้ถือเป็น 2
const ivxMoney = (v, d = 2) => { d = d === 0 ? 2 : d; return (window.fmt && fmt.money) ? fmt.money(v, d) : Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: d, maximumFractionDigits: d }); };
const ivxDate = (iso) => (iso && window.fmt && fmt.date) ? fmt.date(iso) : (iso || '—');
const ivxRound = (v, d = 2) => { const m = Math.pow(10, d); return Math.round((v + Number.EPSILON) * m) / m; };
const IVX_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const IVX_MON_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

// ─── ดึงค่าคงที่เดิมของระบบ (เฉพาะที่เปิดใช้งาน) ─────────────────────
const ivxAssetTypes = () => ivxLoad('invest_asset_types', () => (window.IV_ASSET_TYPE_SEED || []).map(r => ({ ...r })));
const ivxIssuers = () => ivxLoad('invest_issuers', () => (window.IV_ISSUER_SEED || []).map(r => ({ ...r })));
const ivxFundTags = () => { try { return window.ivFundTagLoad ? window.ivFundTagLoad() : []; } catch (e) { return []; } };
const ivxGlList = () => { try { return (window.coaFlatAccounts ? window.coaFlatAccounts() : []).filter(a => a.kind === 'posting' && a.enabled !== false); } catch (e) { return []; } };
const ivxGlName = (code) => { const a = ivxGlList().find(x => x.code === String(code)); return a ? a.name : ''; };
// ตัวเลือกจากรายการ: เฉพาะเปิดใช้งาน + ค่าที่บันทึกไว้แล้ว (ถ้าถูกปิดจะแสดง "(ปิดใช้งาน)" แต่เลือกใหม่ไม่ได้)
const ivxOpts = (list, v, l, cur, isOn) => {
  const on = (r) => (isOn ? isOn(r) : r.enabled !== false);
  const out = list.filter(on).map(r => ({ v: r[v], l: l(r) }));
  if (cur && !out.some(o => o.v === cur)) { const r = list.find(x => x[v] === cur); out.push({ v: cur, l: (r ? l(r) : cur) + ' (ปิดใช้งาน)', off: true }); }
  return out;
};

// ─── นิยามอัตราส่วน 21 ตัว และรายการข้อมูลนำเข้า 18 รายการ (แบบมาตรฐานทีม ฝ่ายบัญชียังไม่ยืนยัน) ──
window.IVX_RATIO_GROUPS = ['ก. ความเพียงพอของเงินทุนต่อความเสี่ยง', 'ข. คุณภาพของสินทรัพย์', 'ค. ผลการทำกำไร', 'ง. สภาพคล่อง'];
window.IVX_RATIOS = [
  { id: 'A1', g: 0, name: 'อัตราส่วนหนี้สินต่อทุน', unit: 'เท่า', f: 'หนี้สินรวม ÷ ส่วนของทุน' },
  { id: 'A2', g: 0, name: 'อัตราส่วนทุนสำรองต่อสินทรัพย์', unit: '%', f: 'ทุนสำรอง ÷ สินทรัพย์รวม × 100' },
  { id: 'A3', g: 0, name: 'อัตราการเติบโตของทุน', unit: '%', f: '(ส่วนของทุนปีนี้ − ปีก่อน) ÷ ปีก่อน × 100' },
  { id: 'A4', g: 0, name: 'อัตราการเติบโตของหนี้', unit: '%', f: '(หนี้สินปีนี้ − ปีก่อน) ÷ ปีก่อน × 100' },
  { id: 'A5', g: 0, name: 'อัตราผลตอบแทนต่อส่วนของทุน', unit: '%', f: 'กำไรสุทธิ ÷ ส่วนของทุนเฉลี่ย × 100' },
  { id: 'B1', g: 1, name: 'อัตราการค้างชำระของลูกหนี้', unit: '%', f: 'ลูกหนี้ค้างชำระ ÷ ลูกหนี้เงินให้กู้รวม × 100' },
  { id: 'B2', g: 1, name: 'อัตราการหมุนของสินทรัพย์', unit: 'เท่า', f: 'รายได้รวม ÷ สินทรัพย์เฉลี่ย' },
  { id: 'B3', g: 1, name: 'อัตราผลตอบแทนต่อสินทรัพย์', unit: '%', f: 'กำไรสุทธิ ÷ สินทรัพย์เฉลี่ย × 100' },
  { id: 'B4', g: 1, name: 'อัตราการเติบโตของสินทรัพย์', unit: '%', f: '(สินทรัพย์ปีนี้ − ปีก่อน) ÷ ปีก่อน × 100' },
  { id: 'C1', g: 2, name: 'กำไร(ขาดทุน)ต่อสมาชิก', unit: 'บาท/คน', f: 'กำไรสุทธิ ÷ จำนวนสมาชิก' },
  { id: 'C2', g: 2, name: 'เงินออมต่อสมาชิก', unit: 'บาท/คน', f: 'เงินออม ÷ จำนวนสมาชิก' },
  { id: 'C3', g: 2, name: 'หนี้สินต่อสมาชิก', unit: 'บาท/คน', f: 'หนี้สินรวม ÷ จำนวนสมาชิก', pending: 'ความหมายรอฝ่ายบัญชียืนยัน' },
  { id: 'C4', g: 2, name: 'อัตราค่าใช้จ่ายดำเนินงานต่อกำไรก่อนหักค่าใช้จ่ายดำเนินงาน', unit: '%', f: 'ค่าใช้จ่ายดำเนินงาน ÷ กำไรก่อนหักค่าใช้จ่ายดำเนินงาน × 100' },
  { id: 'C5', g: 2, name: 'อัตราการเติบโตของทุนสำรอง', unit: '%', f: '(ทุนสำรองปีนี้ − ปีก่อน) ÷ ปีก่อน × 100' },
  { id: 'C6', g: 2, name: 'อัตราการเติบโตของทุนสะสมอื่น', unit: '%', f: '(ทุนสะสมอื่นปีนี้ − ปีก่อน) ÷ ปีก่อน × 100' },
  { id: 'C7', g: 2, name: 'อัตราการเติบโตของกำไรสุทธิ', unit: '%', f: '(กำไรสุทธิปีนี้ − ปีก่อน) ÷ |ปีก่อน| × 100' },
  { id: 'C8', g: 2, name: 'อัตรากำไร(ขาดทุน)สุทธิ', unit: '%', f: 'กำไรสุทธิ ÷ รายได้รวม × 100' },
  { id: 'D1', g: 3, name: 'อัตราส่วนทุนหมุนเวียน', unit: 'เท่า', f: 'สินทรัพย์หมุนเวียน ÷ หนี้สินหมุนเวียน' },
  { id: 'D2', g: 3, name: 'อัตราหมุนของลูกหนี้', unit: 'เท่า', f: 'ยอดรับชำระคืนเงินกู้ในงวด ÷ ลูกหนี้เงินให้กู้เฉลี่ย', pending: 'ตัวตั้งรอฝ่ายบัญชียืนยัน' },
  { id: 'D3', g: 3, name: 'อายุเฉลี่ยของลูกหนี้', unit: 'วัน', f: 'จำนวนวันในงวด (365) ÷ อัตราหมุนของลูกหนี้', pending: 'ตัวตั้งรอฝ่ายบัญชียืนยัน' },
  { id: 'D4', g: 3, name: 'อัตราลูกหนี้ระยะสั้นที่ชำระได้ตามกำหนด', unit: '%', f: 'ลูกหนี้ระยะสั้นที่ชำระตามกำหนด ÷ ลูกหนี้ระยะสั้นทั้งสิ้น × 100' },
];
// kind: bal = ยอด ณ สิ้นงวด (มีปีก่อน) · flow = ยอดสะสมในงวด · cnt = จำนวน · neg = ติดลบได้
window.IVX_RATIO_ITEMS = [
  { id: 'D-01', name: 'สินทรัพย์รวม', kind: 'bal' }, { id: 'D-02', name: 'หนี้สินรวม', kind: 'bal' },
  { id: 'D-03', name: 'ส่วนของทุน (ทุนของสหกรณ์รวม)', kind: 'bal' }, { id: 'D-04', name: 'ทุนสำรอง', kind: 'bal' },
  { id: 'D-05', name: 'ทุนสะสมอื่น', kind: 'bal' }, { id: 'D-06', name: 'เงินออม (ทุนเรือนหุ้น + เงินรับฝาก)', kind: 'bal', pending: 'ขอบเขตรอฝ่ายบัญชียืนยัน' },
  { id: 'D-07', name: 'จำนวนสมาชิก', kind: 'cnt' }, { id: 'D-08', name: 'ลูกหนี้เงินให้กู้รวม', kind: 'bal' },
  { id: 'D-09', name: 'ลูกหนี้ค้างชำระ', kind: 'bal' }, { id: 'D-10', name: 'ยอดรับชำระคืนเงินกู้ระหว่างงวด', kind: 'flow' },
  { id: 'D-11', name: 'ลูกหนี้ระยะสั้นทั้งสิ้น', kind: 'bal' }, { id: 'D-12', name: 'ลูกหนี้ระยะสั้นที่ชำระตามกำหนด', kind: 'bal' },
  { id: 'D-13', name: 'สินทรัพย์หมุนเวียน', kind: 'bal' }, { id: 'D-14', name: 'หนี้สินหมุนเวียน', kind: 'bal' },
  { id: 'D-15', name: 'รายได้รวม', kind: 'flow' }, { id: 'D-16', name: 'ค่าใช้จ่ายดำเนินงาน', kind: 'flow' },
  { id: 'D-17', name: 'กำไรก่อนหักค่าใช้จ่ายดำเนินงาน', kind: 'flow' }, { id: 'D-18', name: 'กำไร(ขาดทุน)สุทธิ', kind: 'flow', neg: true },
];
// สูตร 21 อัตรา — d = { 'D-01': {cur, prev}, ... } · คืน {ratioId: ค่า | null (คำนวณไม่ได้)}
window.ivxCalcRatios = function (d) {
  const c = (k) => { const x = d[k]; return x && !ivxIsBlank(x.cur) ? Number(x.cur) : null; };
  const p = (k) => { const x = d[k]; return x && !ivxIsBlank(x.prev) ? Number(x.prev) : null; };
  const avg = (k) => (c(k) != null && p(k) != null) ? (c(k) + p(k)) / 2 : null;
  const div = (a, b, m) => (a == null || b == null || b === 0) ? null : (a / b) * (m || 1);
  const gr = (k, abs) => (c(k) == null || p(k) == null || p(k) === 0) ? null : ((c(k) - p(k)) / (abs ? Math.abs(p(k)) : p(k))) * 100;
  const d2 = div(c('D-10'), avg('D-08'));
  return {
    A1: div(c('D-02'), c('D-03')), A2: div(c('D-04'), c('D-01'), 100), A3: gr('D-03'), A4: gr('D-02'), A5: div(c('D-18'), avg('D-03'), 100),
    B1: div(c('D-09'), c('D-08'), 100), B2: div(c('D-15'), avg('D-01')), B3: div(c('D-18'), avg('D-01'), 100), B4: gr('D-01'),
    C1: div(c('D-18'), c('D-07')), C2: div(c('D-06'), c('D-07')), C3: div(c('D-02'), c('D-07')), C4: div(c('D-16'), c('D-17'), 100),
    C5: gr('D-04'), C6: gr('D-05'), C7: gr('D-18', true), C8: div(c('D-18'), c('D-15'), 100),
    D1: div(c('D-13'), c('D-14')), D2: d2, D3: (d2 == null || d2 === 0) ? null : 365 / d2, D4: div(c('D-12'), c('D-11'), 100),
  };
};
// แสดงผลอัตราส่วน: 2 ตำแหน่ง ยกเว้นหน่วย "เท่า" ที่ต่ำกว่า 1 (B2 · D2) แสดง 4 ตำแหน่ง
window.ivxFmtRatio = function (id, v) {
  if (v == null) return 'คำนวณไม่ได้';
  const r = window.IVX_RATIOS.find(x => x.id === id);
  const four = r && r.unit === 'เท่า' && Math.abs(v) < 1 && (id === 'B2' || id === 'D2');
  return ivxMoney(v, four ? 4 : 2);
};

// ─── ส่วนประกอบเล็ก ────────────────────────────────────────────────
function IvxDraftNote({ text }) {
  return <div className="dat-warn" style={{ marginBottom: 10 }}><Icon name="info" size={14} /><span>{text || 'แบบร่างของทีมวิเคราะห์ รอฝ่ายบัญชียืนยัน — ยังไม่ใช่แบบทางการ'}</span></div>;
}
function IvxHeader({ title, sub, right }) {
  return (
    <div className="page-actions">
      <div>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title}</h1>
        {sub && <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{sub}</div>}
      </div>
      <span className="spacer" />
      {right}
    </div>
  );
}
function IvxModal({ title, sub, icon, width, onClose, children }) {
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: width || 560, maxHeight: '90vh', overflow: 'auto' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={icon || 'info'} /></div>
          <div style={{ minWidth: 0 }}><h2>{title}</h2>{sub && <div className="muted" style={{ fontSize: 11 }}>{sub}</div>}</div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </>
  );
}
// หน้าต่างแจ้งเหตุผลที่ปิด/ลบไม่ได้ + รายชื่อรายการที่ผูกใช้ (ปุ่มเดียว "ปิด")
function IvxInUseModal({ action, name, items, onClose }) {
  return (
    <IvxModal title={'ไม่สามารถ' + action + 'ได้'} sub={name} icon="info" width={480} onClose={onClose}>
      <div style={{ fontSize: 13, lineHeight: 1.6 }}>มีรายการที่ใช้ค่านี้อยู่ จึง{action}ไม่ได้ ต้องเลิกใช้ค่านี้ในรายการเหล่านั้นก่อน</div>
      <ul style={{ margin: '10px 0 0', paddingLeft: 20, maxHeight: 220, overflow: 'auto', fontSize: 12.5, lineHeight: 1.7 }}>
        {items.map((t, i) => <li key={i}>{t}</li>)}
      </ul>
      <div style={{ display: 'flex', marginTop: 16 }}>
        <button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ปิด</button>
      </div>
    </IvxModal>
  );
}
function IvxConfirm({ title, sub, text, okLabel, danger, onOk, onClose, children }) {
  return (
    <IvxModal title={title} sub={sub} icon="info" width={460} onClose={onClose}>
      {text && <div style={{ fontSize: 13, lineHeight: 1.6 }}>{text}</div>}
      {children}
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
        <button type="button" className={"btn " + (danger ? '' : 'primary')} style={{ flex: 1, justifyContent: 'center', ...(danger ? { background: 'var(--danger)', color: '#fff', borderColor: 'var(--danger)' } : null) }} onClick={onOk}>{okLabel || 'ยืนยัน'}</button>
      </div>
    </IvxModal>
  );
}
function IvxTabs({ tabs, value, onChange }) {
  return <div className="seg" style={{ marginBottom: 12 }}>{tabs.map(t => <button key={t.k} type="button" className={"seg-btn" + (value === t.k ? ' active' : '')} onClick={() => onChange(t.k)}>{t.l}</button>)}</div>;
}
function IvxSwitchBlocked({ onClick }) {
  return <button type="button" className="lt-switch on" role="switch" aria-checked="true" title="มีรายการที่ผูกใช้อยู่ ปิดไม่ได้" onClick={(e) => { e.stopPropagation(); onClick(); }}><span className="lt-switch-knob" /></button>;
}

// ─── ช่องกรอกตามชนิด ───────────────────────────────────────────────
function IvxInput({ fd, f, set, isEdit, lock }) {
  const v = f[fd.k];
  // lock = ข้อความเหตุผลที่ล็อกช่อง (เช่น มีผู้อ้างอยู่) — ช่องแก้ไม่ได้ · lockOnEdit = แก้รหัสหลังบันทึกไม่ได้
  const dis = !!(fd.lockOnEdit && isEdit) || !!lock;
  const common = { disabled: dis, title: lock ? lock : dis ? 'แก้ไขไม่ได้หลังบันทึกแล้ว' : undefined };
  if (fd.type === 'custom') return fd.render(f, (nv) => set(fd.k, nv), isEdit);
  if (fd.type === 'select') {
    const opts = (typeof fd.options === 'function' ? fd.options(f) : fd.options) || [];
    return (
      <select className="cfg-input" value={v ?? ''} onChange={(e) => set(fd.k, e.target.value)} {...common}>
        {(fd.blankLabel !== undefined) && <option value="">{fd.blankLabel}</option>}
        {opts.map(o => { const ov = typeof o === 'object' ? o.v : o; const ol = typeof o === 'object' ? o.l : o; return <option key={ov} value={ov}>{ol}</option>; })}
      </select>
    );
  }
  if (fd.type === 'textarea') return <textarea className="cfg-input" rows={3} value={v ?? ''} placeholder={fd.placeholder} onChange={(e) => set(fd.k, e.target.value)} />;
  if (fd.type === 'check') {
    return (
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
        <input type="checkbox" checked={!!v} onChange={(e) => set(fd.k, e.target.checked)} /> {fd.checkLabel || fd.label}
      </label>
    );
  }
  if (fd.type === 'multi') {
    const arr = Array.isArray(v) ? v : [];
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {fd.options.map(o => {
          const on = arr.includes(o.v);
          return <button key={o.v} type="button" className={"ivt-unit-chip" + (on ? ' on' : '')} onClick={() => set(fd.k, on ? arr.filter(x => x !== o.v) : [...arr, o.v])}><Icon name={on ? 'check' : 'plus'} size={11} /> {o.l}</button>;
        })}
      </div>
    );
  }
  if (fd.type === 'date') return window.ThaiDateField ? <window.ThaiDateField value={v || ''} onChange={(nv) => set(fd.k, nv)} /> : <input className="cfg-input" type="date" value={v || ''} onChange={(e) => set(fd.k, e.target.value)} />;
  if (fd.type === 'number' || fd.type === 'money') {
    return (
      <div className="lt-num-wrap">
        <input className="cfg-input mono" type="number" inputMode="decimal" value={v ?? ''} placeholder={fd.placeholder || ''} min={fd.min} max={fd.max} style={{ textAlign: 'right' }} onChange={(e) => set(fd.k, e.target.value)} />
        {fd.suffix && <span className="lt-suffix">{fd.suffix}</span>}
      </div>
    );
  }
  return <input className={"cfg-input" + (fd.mono ? ' mono' : '')} value={v ?? ''} placeholder={fd.placeholder || ''} onChange={(e) => set(fd.k, e.target.value)} {...common} />;
}

// ════════════════════════════════════════════════════════════════════
//  หน้าค่าคงที่แบบรายการ
//  p: { screen, title, sub, storageKey, seed, module, noun, idPrefix, codeKey='code', nameKey='name', codeLabel, nameLabel,
//       cols:[{k,label,width,cls,render(r,list)}], fields:[{k,label,type,required,options,span,hint,show(f),lockOnEdit,mono,min,max,suffix,placeholder,render}],
//       defaults, filters:[{k,all,options:[{v,l}],test(r,val)}], usedBy(rec)=>[ข้อความ], validate(f,list,isEdit)=>ข้อความ|'' ,
//       banner, foot, hideHeader, canDelete=true, noUpper, onToast, sortBy, extra(list) }
// ════════════════════════════════════════════════════════════════════
function IvxCrudPage(p) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(() => ivxLoad(p.storageKey, p.seed));
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [blocked, setBlocked] = useState(null);
  const [delAsk, setDelAsk] = useState(null);
  const [msgBox, setMsgBox] = useState(null);        // ข้อความแจ้ง (ปุ่มเดียว "ปิด") เช่น เปิดใช้งานไม่ได้เพราะช่วงวงเงินซ้อน
  const [reasonAsk, setReasonAsk] = useState(null);  // { kind: 'toggle' | 'delete', rec } — หน้าที่ต้องกรอกเหตุผลก่อนเปิด/ปิด/ลบ
  const [askReason, setAskReason] = useState('');
  const [reasonErr, setReasonErr] = useState('');
  const codeKey = p.codeKey || 'code', nameKey = p.nameKey || 'name';
  const Q0 = { q: '', status: '' }; (p.filters || []).forEach(x => { Q0[x.k] = ''; });
  const [f, setF] = useState(Q0);
  const [qf, setQf] = useState(Q0);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 220); return () => clearTimeout(t); }, []);
  const persist = (next) => { setList(next); ivxSave(p.storageKey, next); };
  const used = (r) => (p.usedBy ? (p.usedBy(r, list) || []) : []);
  const mod = 'การเงินการลงทุน — ' + (p.module || p.title);
  const label = (r) => p.hideName ? r[codeKey] : r[codeKey] + ' · ' + r[nameKey];

  const submit = (rec, isEdit, reason) => {
    if (isEdit) persist(list.map(r => r.id === rec.id ? rec : r)); else persist([...list, rec]);
    audit.log({ action: isEdit ? 'update' : 'create', module: mod, target: label(rec), summary: (isEdit ? 'แก้ไข' : 'เพิ่ม') + p.noun + ' “' + rec[nameKey] + '”' + (reason ? ' · เหตุผล: ' + reason : '') });
    // ค่าตั้งที่ต้องเก็บประวัติ (ผู้มีอำนาจอนุมัติ) — เขียนลงประวัติการทำรายการ ดูได้ที่หน้าประวัติ (รอบ 6 · FND-4878)
    if (p.needReason && window.ivaLog) window.ivaLog({ action: isEdit ? 'EDIT' : 'CREATE', invId: '', summary: (isEdit ? 'แก้ไข' : 'เพิ่ม') + p.noun + ' “' + rec[nameKey] + '”', reason: reason || '' });
    p.onToast && p.onToast((isEdit ? 'บันทึก' : 'เพิ่ม') + p.noun + ' “' + rec[nameKey] + '” เรียบร้อยแล้ว');
    setForm(null);
  };
  // ปิด/ลบไม่ได้เมื่อค่าคงที่เมนูอื่นอ้างอยู่ (DEC-487) · ธุรกรรมที่อ้างไม่ขวาง (DEC-302 · DEC-870 ข้อ 3) — usedBy ของแต่ละหน้าต้องส่งเฉพาะค่าคงที่เมนูอื่น
  const doToggle = (rec, reason) => {
    persist(list.map(r => r.id === rec.id ? { ...r, enabled: !r.enabled } : r));
    audit.log({ action: 'update', module: mod, target: label(rec), summary: (rec.enabled ? 'ปิด' : 'เปิด') + 'ใช้งาน' + p.noun + ' “' + rec[nameKey] + '”' + (reason ? ' · เหตุผล: ' + reason : '') });
    if (p.needReason && window.ivaLog) window.ivaLog({ action: 'EDIT', invId: '', summary: (rec.enabled ? 'ปิด' : 'เปิด') + 'ใช้งาน' + p.noun + ' “' + rec[nameKey] + '”', reason: reason || '' });
    p.onToast && p.onToast((rec.enabled ? 'ปิด' : 'เปิด') + 'ใช้งาน “' + rec[nameKey] + '” แล้ว');
  };
  const toggle = (rec) => {
    if (rec.enabled && used(rec).length) return setBlocked({ action: 'ปิดใช้งาน', rec });
    if (!rec.enabled && p.canEnable) { const m = p.canEnable(rec, list); if (m) return setMsgBox({ title: 'เปิดใช้งานไม่ได้', sub: label(rec), text: m }); }
    if (p.needReason) { setAskReason(''); setReasonErr(''); return setReasonAsk({ kind: 'toggle', rec }); }
    doToggle(rec, '');
  };
  const askDelete = (rec) => {
    if (used(rec).length) return setBlocked({ action: 'ลบ', rec });
    if (p.needReason) { setAskReason(''); setReasonErr(''); return setReasonAsk({ kind: 'delete', rec }); }
    setDelAsk(rec);
  };
  // ลบแบบเก็บประวัติ — แถวยังอยู่ในข้อมูล (ซ่อนจากรายการ) เพื่อให้รหัสที่ลบแล้วนำกลับมาใช้ไม่ได้ (รอบ 6 · FND-4895)
  const doDelete = (recIn, reason) => {
    const rec = recIn || delAsk; persist(list.map(r => r.id === rec.id ? { ...r, deleted: true, enabled: false, deletedAt: ivxToday(), deletedBy: window.IV_USER || IVX_USER } : r)); setDelAsk(null);
    audit.log({ action: 'delete', module: mod, target: label(rec), summary: 'ลบ' + p.noun + ' “' + rec[nameKey] + '”' + (reason ? ' · เหตุผล: ' + reason : '') });
    if (p.needReason && window.ivaLog) window.ivaLog({ action: 'EDIT', invId: '', summary: 'ลบ' + p.noun + ' “' + rec[nameKey] + '”', reason: reason || '' });
    p.onToast && p.onToast('ลบ “' + rec[nameKey] + '” แล้ว');
  };
  const confirmReason = () => {
    if (!askReason.trim()) return setReasonErr('กรุณาระบุเหตุผล');
    const a = reasonAsk; setReasonAsk(null);
    if (a.kind === 'toggle') doToggle(a.rec, askReason.trim()); else doDelete(a.rec, askReason.trim());
  };

  let shown = list.filter(r => {
    if (r.deleted) return false;
    if (qf.status === 'on' && !r.enabled) return false;
    if (qf.status === 'off' && r.enabled) return false;
    for (const x of (p.filters || [])) { if (qf[x.k] && !(x.test ? x.test(r, qf[x.k]) : r[x.k] === qf[x.k])) return false; }
    if (!qf.q.trim()) return true;
    const n = qf.q.toLowerCase();
    return (p.searchKeys || [codeKey, nameKey, 'note']).some(k => String(r[k] ?? '').toLowerCase().includes(n));
  });
  if (p.sortBy) shown = [...shown].sort((a, b) => (Number(a[p.sortBy]) || 9999) - (Number(b[p.sortBy]) || 9999));
  const nCols = (p.cols || []).length + 4;

  return (
    <div className="cfg-srch-std" data-screen-label={p.screen}>
      {!p.hideHeader && <IvxHeader title={p.title} sub={p.sub} right={<button className="btn primary sm" onClick={() => setForm({})}><Icon name="plus" /> เพิ่ม{p.noun}</button>} />}
      {p.hideHeader && <div style={{ display: 'flex', marginBottom: 8 }}><span className="spacer" /><button className="btn primary sm" onClick={() => setForm({})}><Icon name="plus" /> เพิ่ม{p.noun}</button></div>}
      {p.banner}
      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder={p.searchPlaceholder || 'ค้นหารหัส ชื่อ หมายเหตุ...'}
          onSearch={() => setQf(f)} onReset={() => { setF(Q0); setQf(Q0); }} count={shown.length} total={list.filter(r => !r.deleted).length} unit={p.unit}>
          {(p.filters || []).map(x => (
            <select key={x.k} className="filter-select" value={f[x.k]} onChange={(e) => setF(s => ({ ...s, [x.k]: e.target.value }))}>
              <option value="">{x.all}</option>{x.options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
            </select>
          ))}
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}>
            <option value="">ทุกสถานะ</option><option value="on">เปิดใช้งาน</option><option value="off">ปิดใช้งาน</option>
          </select>
        </IvCfgToolbar>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: p.minWidth || 900 }}>
            <thead><tr>
              <th style={{ width: 100 }}>{p.codeLabel || 'รหัส'}</th>
              <th style={{ minWidth: 180 }}>{p.nameLabel || 'ชื่อ'}</th>
              {(p.cols || []).map(c => <th key={c.k} className={c.cls} style={{ width: c.width }}>{c.label}</th>)}
              <th className="center" style={{ width: 80 }}>ใช้งาน</th>
              <th className="center" style={{ width: p.canDelete === false ? 90 : 150 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {loading && <tr><td colSpan={nCols} className="empty-state" style={{ padding: 28 }}>กำลังโหลดข้อมูล…</td></tr>}
              {!loading && shown.map(r => (
                <tr key={r.id} className={r.enabled ? undefined : 'dat-off'}>
                  <td className="mono">{r[codeKey]}</td>
                  {p.hideName
                    ? <td>{r.note ? <span title={r.note}>{r.note}</span> : <span className="muted">—</span>}</td>
                    : <td><div className="lt-row-name">{r[nameKey]}</div>{r.note && <div className="lt-row-note muted" title={r.note} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 320 }}>{r.note}</div>}</td>}
                  {(p.cols || []).map(c => <td key={c.k} className={c.cls}>{c.render ? c.render(r, list) : (r[c.k] ?? <span className="muted">—</span>)}</td>)}
                  <td className="center">
                    {(r.enabled && used(r).length)
                      ? <IvxSwitchBlocked onClick={() => toggle(r)} />
                      : p.needReason
                        ? <button type="button" className={"lt-switch" + (r.enabled ? ' on' : '')} role="switch" aria-checked={!!r.enabled} title={r.enabled ? 'ปิดใช้งาน (ต้องระบุเหตุผล)' : 'เปิดใช้งาน (ต้องระบุเหตุผล)'} onClick={() => toggle(r)}><span className="lt-switch-knob" /></button>
                        : <IvStatusSwitch on={r.enabled} name={label(r)} onToggle={() => toggle(r)} effect={p.effectOff} effectOn={p.effectOn} />}
                  </td>
                  <td className="center" style={{ whiteSpace: 'nowrap' }}>
                    <IvRowEditBtn onClick={() => setForm({ editRec: r })} />
                    {p.canDelete !== false && <button type="button" className="btn sm ex-row-btn" style={{ marginLeft: 6 }} onClick={() => askDelete(r)}>ลบ</button>}
                  </td>
                </tr>
              ))}
              {!loading && shown.length === 0 && <tr><td colSpan={nCols} className="empty-state" style={{ padding: 28 }}>{list.filter(r => !r.deleted).length === 0 ? '— ยังไม่มี' + p.noun + ' กด “เพิ่ม' + p.noun + '” เพื่อเริ่มตั้งค่า —' : '— ไม่พบรายการตามเงื่อนไข —'}</td></tr>}
            </tbody>
          </table>
        </div></div>
      </div>
      {p.extra && p.extra(list)}
      {p.foot && <div className="lt-list-foot muted"><Icon name="info" size={12} /> {p.foot}</div>}

      {form && <IvxCrudForm p={p} list={list} editRec={form.editRec} onClose={() => setForm(null)} onSubmit={submit} />}
      {blocked && <IvxInUseModal action={blocked.action} name={label(blocked.rec)} items={used(blocked.rec)} onClose={() => setBlocked(null)} />}
      {delAsk && <IvxConfirm title={'ลบ' + p.noun + '?'} sub={label(delAsk)} text={'ลบแล้วจะไม่แสดงในรายการ ข้อมูลเดิมที่บันทึกไว้ยังคงอยู่ ต้องการลบ “' + delAsk[nameKey] + '” ใช่หรือไม่'} okLabel="ยืนยันลบ" danger onOk={() => doDelete()} onClose={() => setDelAsk(null)} />}
      {msgBox && (
        <IvxModal title={msgBox.title} sub={msgBox.sub} icon="info" width={480} onClose={() => setMsgBox(null)}>
          <div style={{ fontSize: 13, lineHeight: 1.6 }}>{msgBox.text}</div>
          <div style={{ display: 'flex', marginTop: 16 }}><button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setMsgBox(null)}>ปิด</button></div>
        </IvxModal>
      )}
      {reasonAsk && (
        <IvxConfirm title={reasonAsk.kind === 'delete' ? 'ลบ' + p.noun + '?' : (reasonAsk.rec.enabled ? 'ปิดใช้งาน' : 'เปิดใช้งาน') + p.noun + '?'} sub={label(reasonAsk.rec)}
          text={reasonAsk.kind === 'delete' ? 'ลบแล้วจะไม่แสดงในรายการ ข้อมูลเดิมที่บันทึกไว้ยังคงอยู่ · ระบบเก็บประวัติ ใครทำ เมื่อไร พร้อมเหตุผล' : (reasonAsk.rec.enabled ? (p.effect || 'ปิดใช้งานแล้วจะไม่ถูกนำมาใช้') : 'เปิดใช้งานแล้วจะถูกนำมาใช้ตามปกติ') + ' · ระบบเก็บประวัติ ใครทำ เมื่อไร พร้อมเหตุผล'}
          okLabel={reasonAsk.kind === 'delete' ? 'ยืนยันลบ' : 'ยืนยัน'} danger={reasonAsk.kind === 'delete'} onOk={confirmReason} onClose={() => setReasonAsk(null)}>
          <label className="lt-modal-label" style={{ marginTop: 12 }}>เหตุผล<span className="cfg-required"> *</span></label>
          <textarea className="cfg-input" rows={2} value={askReason} onChange={(e) => { setAskReason(e.target.value); setReasonErr(''); }} />
          {reasonErr && <div className="dep-error" style={{ marginTop: 8 }}><Icon name="info" size={13} /> {reasonErr}</div>}
        </IvxConfirm>
      )}
    </div>
  );
}

function IvxCrudForm({ p, list, editRec, onClose, onSubmit }) {
  const isEdit = !!editRec;
  const codeKey = p.codeKey || 'code', nameKey = p.nameKey || 'name';
  const [f, setF] = useState(() => editRec ? { ...editRec } : { [codeKey]: '', [nameKey]: '', note: '', ...(p.defaults || {}) });
  const [error, setError] = useState('');
  const [reason, setReason] = useState('');
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setError(''); };
  //  autoKey(f) => { code, name } : แถวที่ไม่มีรหัส/ชื่อของตัวเอง (เช่น รหัสบัญชีของตราสาร ระบุด้วย ประเภท+ตราสาร+วัตถุประสงค์) — ซ่อนช่องรหัส/ชื่อ
  const fields = [
    ...(p.autoKey ? [] : [
      { k: codeKey, label: p.codeLabel || 'รหัส', required: true, mono: true, lockOnEdit: true, placeholder: p.codePlaceholder },
      // hideName = ไม่มีช่องชื่อ (เช่น ผู้มีอำนาจอนุมัติ ใช้ช่องหมายเหตุแทน) — ภายในใช้รหัสเป็นชื่อแสดงในข้อความ
      ...(p.hideName ? [] : [{ k: nameKey, label: p.nameLabel || 'ชื่อ', required: true, placeholder: p.namePlaceholder }]),
    ]),
    ...(p.fields || []),
  ];
  const submit = (e) => {
    e.preventDefault();
    if (p.autoKey) { const ak = p.autoKey(f); f[codeKey] = ak.code; f[nameKey] = ak.name; }
    for (const fd of fields) {
      if (fd.show && !fd.show(f)) continue;
      if (fd.required && (fd.type === 'multi' ? !(f[fd.k] || []).length : ivxIsBlank(typeof f[fd.k] === 'string' ? f[fd.k].trim() : f[fd.k]))) return setError('กรุณาระบุ' + fd.label);
    }
    const code = String(f[codeKey] || '').trim();
    if (list.some(r => String(r[codeKey]).toLowerCase() === code.toLowerCase() && (!isEdit || r.id !== editRec.id))) return setError(p.autoKey ? 'มีแถวที่ใช้ประเภท ตราสาร และวัตถุประสงค์เดียวกันนี้อยู่แล้ว' : 'รหัสนี้ถูกใช้แล้ว (รวมรหัสที่เคยลบไปแล้ว — รหัสที่เคยใช้นำกลับมาใช้ไม่ได้)');
    if (p.needReason && isEdit && !reason.trim()) return setError('กรุณาระบุเหตุผลที่แก้ไข');
    for (const fd of fields) {
      if ((fd.type === 'number' || fd.type === 'money') && !ivxIsBlank(f[fd.k])) {
        const n = Number(f[fd.k]);
        if (isNaN(n)) return setError(fd.label + ' ต้องเป็นตัวเลข');
        if (fd.min != null && n < fd.min) return setError(fd.label + ' ต้องไม่น้อยกว่า ' + fd.min);
        if (fd.max != null && n > fd.max) return setError(fd.label + ' ต้องไม่เกิน ' + fd.max);
      }
    }
    const msg = p.validate ? p.validate(f, list, isEdit) : '';
    if (msg) return setError(msg);
    const out = { ...f, [codeKey]: p.noUpper ? code : code.toUpperCase(), [nameKey]: p.hideName ? (p.noUpper ? code : code.toUpperCase()) : String(f[nameKey]).trim() };
    if (typeof out.note === 'string') out.note = out.note.trim();
    fields.forEach(fd => { if ((fd.type === 'number' || fd.type === 'money') && !ivxIsBlank(out[fd.k])) out[fd.k] = Number(out[fd.k]); });
    out.id = isEdit ? editRec.id : ivxUid(p.idPrefix || 'IVX');
    out.enabled = isEdit ? editRec.enabled : true;
    out.createdDate = isEdit ? editRec.createdDate : ivxToday();
    out.createdBy = isEdit ? editRec.createdBy : IVX_USER;
    if (isEdit) { out.updatedDate = ivxToday(); out.updatedBy = IVX_USER; }
    onSubmit(out, isEdit, reason.trim());
  };
  return (
    <IvxModal title={(isEdit ? 'แก้ไข' : 'เพิ่ม') + p.noun} sub={isEdit ? f[codeKey] + ' · ' + f[nameKey] : p.addSub} icon={isEdit ? 'edit' : 'plus'} width={p.formWidth || 600} onClose={onClose}>
      <form onSubmit={submit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {fields.map(fd => (fd.show && !fd.show(f)) ? null : (
            <div key={fd.k} style={{ gridColumn: 'span ' + (fd.span || (fd.k === nameKey || fd.type === 'textarea' || fd.type === 'custom' || fd.type === 'multi' ? 2 : 1)) }}>
              {fd.type !== 'check' && <label className="lt-modal-label">{fd.label}{fd.required && <span className="cfg-required"> *</span>}</label>}
              {(() => { const lock = isEdit && fd.lockMsg ? (fd.lockMsg(editRec, f) || '') : '';
                return <><IvxInput fd={fd} f={f} set={set} isEdit={isEdit} lock={lock} />
                  {lock && <div style={{ fontSize: 11, marginTop: 3, color: 'var(--danger)' }}>{lock}</div>}</>; })()}
              {fd.hint && <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>{fd.hint}</div>}
            </div>
          ))}
          <div style={{ gridColumn: 'span 2' }}>
            <label className="lt-modal-label">หมายเหตุ</label>
            <input className="cfg-input" value={f.note || ''} onChange={(e) => set('note', e.target.value)} />
          </div>
          {p.needReason && isEdit && (
            <div style={{ gridColumn: 'span 2' }}>
              <label className="lt-modal-label">เหตุผลที่แก้ไข<span className="cfg-required"> *</span></label>
              <textarea className="cfg-input" rows={2} value={reason} onChange={(e) => { setReason(e.target.value); setError(''); }} />
              <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>ระบบเก็บประวัติ ใครแก้ เมื่อไร ค่าก่อนและหลัง พร้อมเหตุผล — ดูได้ที่หน้าประวัติการทำรายการ</div>
            </div>
          )}
        </div>
        {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}
        <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
          <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
          <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}><Icon name="check" /> {isEdit ? 'บันทึกการแก้ไข' : 'เพิ่ม' + p.noun}</button>
        </div>
      </form>
    </IvxModal>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้าค่าตั้งชุดเดียว (ดู / แก้ไข · ไม่มีปุ่มลบ)
//  p: { screen, title, sub, storageKey, defaults, groups:[{title,sub,fields:[{k,label,hint,type,options,suffix,min,max,placeholder,empty}]}],
//       validate(draft)=>ข้อความ|'', noun, banner, side(cur)=>node, fmtView(k,v) }
// ════════════════════════════════════════════════════════════════════
function IvxSettingsPage(p) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [rec, setRec] = useState(() => ({ ...p.defaults, ...ivxLoad(p.storageKey, () => ({})) }));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(rec);
  const [err, setErr] = useState('');
  const [askSave, setAskSave] = useState(null);
  const [askLeave, setAskLeave] = useState(false);
  const fields = p.groups.flatMap(g => g.fields);
  const labels = {}; fields.forEach(x => { labels[x.k] = x.label; });
  const cur = editing ? draft : rec;
  const dirty = editing && JSON.stringify(draft) !== JSON.stringify(rec);
  const fmtV = (k, v) => {
    const fd = fields.find(x => x.k === k);
    if (ivxIsBlank(v)) return (fd && fd.empty) || '— ไม่ตั้ง —';
    if (fd && fd.type === 'select') { const o = (typeof fd.options === 'function' ? fd.options(cur) : fd.options).find(o => String(o.v) === String(v)); return o ? o.l : v; }
    if (fd && fd.type === 'money') return ivxMoney(v, 2) + ' ' + (fd.suffix || '');
    return String(v) + (fd && fd.suffix ? ' ' + fd.suffix : '');
  };
  const start = () => { setDraft(rec); setErr(''); setEditing(true); };
  const cancel = () => { setDraft(rec); setErr(''); setEditing(false); setAskLeave(false); };
  const request = () => {
    for (const fd of fields) {
      const v = draft[fd.k];
      if (fd.required && ivxIsBlank(v)) return setErr('กรุณาระบุ' + fd.label);
      if ((fd.type === 'number' || fd.type === 'money') && !ivxIsBlank(v)) {
        const n = Number(v);
        if (isNaN(n)) return setErr(fd.label + ' ต้องเป็นตัวเลข');
        if (fd.min != null && n < fd.min) return setErr(fd.label + ' ต้องไม่น้อยกว่า ' + fd.min);
        if (fd.max != null && n > fd.max) return setErr(fd.label + ' ต้องไม่เกิน ' + fd.max);
        if (fd.int && !Number.isInteger(n)) return setErr(fd.label + ' ต้องเป็นจำนวนเต็ม');
      }
    }
    const m = p.validate ? p.validate(draft) : ''; if (m) return setErr(m);
    const d = ivDiff(rec, draft, labels, fmtV);
    if (!d.length) return cancel();
    setAskSave(d);
  };
  const [saveReason, setSaveReason] = useState('');
  const [saveErr, setSaveErr] = useState('');
  // รอบ 6 (FND-4878): ต้องระบุเหตุผลที่แก้ และเก็บประวัติ ใครแก้ เมื่อไร ค่าก่อน/หลัง ลงหน้าประวัติการทำรายการ
  const save = () => {
    if (!saveReason.trim()) return setSaveErr('กรุณาระบุเหตุผลที่แก้ไข');
    const out = { ...draft }; fields.forEach(fd => { if ((fd.type === 'number' || fd.type === 'money') && !ivxIsBlank(out[fd.k])) out[fd.k] = Number(out[fd.k]); });
    out.updatedDate = ivxToday(); out.updatedBy = window.IV_USER || IVX_USER;
    const changes = askSave || [];
    setRec(out); ivxSave(p.storageKey, out); setAskSave(null); setEditing(false);
    if (window.ivaLog) window.ivaLog({ action: 'EDIT', invId: '', summary: 'แก้ไข' + p.noun + ' (' + p.title + ')', reason: saveReason.trim(), changes: changes.map(c => ({ field: c.field, before: String(c.before), after: String(c.after) })) });
    setSaveReason(''); setSaveErr('');
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ' + p.title, target: p.title, summary: 'แก้ไข' + p.noun + ' · เหตุผล: ' + saveReason.trim() });
    ivSuccess('บันทึกข้อมูลเรียบร้อยแล้ว', 'บันทึก' + p.noun + 'เรียบร้อยแล้ว');
  };
  const setK = (k, v) => { setDraft(d => ({ ...d, [k]: v })); setErr(''); };

  return (
    <div data-screen-label={p.screen}>
      <IvxHeader title={p.title} sub={p.sub} right={<>
        <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}><Icon name="clock-circle" size={11} /> แก้ไขล่าสุด: {rec.updatedDate ? ivxDate(rec.updatedDate) + ' โดย ' + rec.updatedBy : 'ยังไม่มีการแก้ไข'}</span>
        {!editing ? <button className="btn primary sm" onClick={start}><Icon name="edit" /> แก้ไขข้อมูล</button>
          : <><button className="btn sm" onClick={() => dirty ? setAskLeave(true) : cancel()}>ยกเลิก</button><button className="btn primary sm" onClick={request}><Icon name="check" /> บันทึกข้อมูล</button></>}
      </>} />
      {p.banner}
      {err && <div className="dep-error" style={{ marginBottom: 10 }}><Icon name="info" size={13} /> {err}</div>}
      <div className="search-card l2-card">
        <div className="l2-cols">
          {p.groups.map(g => (
            <div className="l2-col" key={g.title}>
              <div className="l2-group">
                <div className="l2-gh"><span className="l2-gh-t">{g.title}</span></div>
                {g.sub && <div className="muted" style={{ fontSize: 11, padding: '0 0 6px', lineHeight: 1.4 }}>{g.sub}</div>}
                {g.fields.map(fd => (
                  <div key={fd.k} className="l2-row" style={{ padding: '5px 0', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)' }}>
                    <div className="l2-label">{fd.label}{fd.required && <span className="cfg-required"> *</span>}{fd.hint && <div className="muted" style={{ fontSize: 11, fontWeight: 400, marginTop: 2 }}>{fd.hint}</div>}</div>
                    <div className="l2-ctrl">
                      {editing ? <IvxInput fd={fd} f={draft} set={setK} isEdit />
                        : <div className="l2-val">{ivxIsBlank(cur[fd.k]) ? <span className="muted">{fmtV(fd.k, cur[fd.k])}</span> : fmtV(fd.k, cur[fd.k])}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      {p.side && p.side(cur)}
      {p.foot && <div className="lt-list-foot muted"><Icon name="info" size={12} /> {p.foot}</div>}
      {askSave && (
        <IvxModal title="บันทึกการเปลี่ยนแปลง?" sub={p.title} icon="info" width={540} onClose={() => { setAskSave(null); setSaveErr(''); }}>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>รายการ</th><th>ก่อนแก้</th><th>หลังแก้</th></tr></thead>
            <tbody>{askSave.map((c, i) => <tr key={i}><td>{c.field}</td><td>{String(c.before)}</td><td><b>{String(c.after)}</b></td></tr>)}</tbody>
          </table></div>
          <label className="lt-modal-label" style={{ marginTop: 12 }}>เหตุผลที่แก้ไข<span className="cfg-required"> *</span></label>
          <textarea className="cfg-input" rows={2} value={saveReason} onChange={(e) => { setSaveReason(e.target.value); setSaveErr(''); }} />
          {saveErr && <div className="dep-error" style={{ marginTop: 8 }}><Icon name="info" size={13} /> {saveErr}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { setAskSave(null); setSaveErr(''); }}>ยกเลิก</button>
            <button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={save}>ยืนยันบันทึก</button>
          </div>
        </IvxModal>
      )}
      {askLeave && <IvDiscardConfirm onKeep={() => setAskLeave(false)} onDiscard={cancel} />}
    </div>
  );
}

// สีสถานะ (ใช้ pill ของระบบ)
const ivxPill = (cls, text) => <span className={'pill ' + cls}>{text}</span>;

Object.assign(window, {
  IvxCrudPage, IvxSettingsPage, IvxDraftNote, IvxHeader, IvxModal, IvxInUseModal, IvxConfirm, IvxTabs, IvxInput, IvxSwitchBlocked,
  ivxLoad, ivxSave, ivxUid, ivxNum, ivxIsBlank, ivxMoney, ivxDate, ivxRound, ivxToday, ivxOpts, ivxPill,
  ivxAssetTypes, ivxIssuers, ivxFundTags, ivxGlList, ivxGlName, IVX_USER, IVX_MONTHS, IVX_MON_SHORT,
});
})();
