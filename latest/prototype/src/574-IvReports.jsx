// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › รายงานการลงทุน 6 รายงาน (TOR ข้อ 8 · ลำดับ 13) + ทะเบียนรายงาน (ลำดับ 36)
//  8.1 รายละเอียดตามประเภท · 8.2 สรุปตามแหล่งที่ลงทุน (สถาบัน) + ตารางเสริมเพดานแหล่งเงิน · 8.3 รายละเอียดตามแหล่งที่ลงทุน
//  8.4 Cash Flow · 8.5 อัตราส่วนทางการเงิน · 8.6 รายงานอื่นตามทะเบียนรายงาน
//  ตัวกรองมีผลเมื่อกด “ค้นหา” มีปุ่ม “รีเซ็ต” · ส่งออก Excel/PDF/พิมพ์ · ข้อมูลในรายงานเป็นข้อมูลตัวอย่างสมมติ
//  แบบรายงานเป็นแบบมาตรฐานของทีม รอฝ่ายบัญชียืนยัน
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo } = React;

// ─── ข้อมูลตัวอย่างสมมติ ───────────────────────────────────────────────
const RP_INV = [
  { id: 'INV-2570-0001', issuer: 'PTT', name: 'หุ้นกู้ตัวอย่าง ก', type: 'DEBENTURE', start: '2026-01-15', maturity: '2027-01-15', rate: 3.65, invest: 30000000, current: 30150000, accrued: 90000, unreal: 150000, fund: 'ทุนดำเนินงาน', status: 'ACTIVE' },
  { id: 'INV-2570-0002', issuer: 'MOF', name: 'พันธบัตรตัวอย่าง ข', type: 'GOVBOND', start: '2026-03-01', maturity: '2028-03-01', rate: 2.5, invest: 50000000, current: 50400000, accrued: 359589.04, unreal: 400000, fund: 'ทุนดำเนินงาน', status: 'ACTIVE' },
  { id: 'INV-2570-0003', issuer: 'KTB', name: 'เงินฝากประจำตัวอย่าง ค', type: 'DEPOSITBANK', start: '2026-02-20', maturity: '2026-12-20', rate: 1.75, invest: 12000000, current: 12000000, accrued: 65589.04, unreal: 0, fund: 'ทุนสำรอง', status: 'ACTIVE' },
  { id: 'INV-2570-0004', issuer: 'KBANK', name: 'เงินฝากออมทรัพย์ตัวอย่าง ง', type: 'DEPOSITBANK', start: '2026-05-15', maturity: '', rate: 1.0, invest: 10000000, current: 10000000, accrued: 8219.18, unreal: 0, fund: 'ทุนสำรอง', status: 'ACTIVE' },
  { id: 'INV-2570-0005', issuer: 'GSB', name: 'สลากออมทรัพย์ตัวอย่าง จ', type: 'BILLBANK', start: '2026-04-01', maturity: '2027-04-01', rate: 1.5, invest: 20000000, current: 20000000, accrued: 74794.52, unreal: 0, fund: 'ทุนสำรอง', status: 'ACTIVE' },
  { id: 'INV-2570-0006', issuer: 'KBANK', name: 'กองทุนรวมตัวอย่าง ฉ', type: 'MUTUALFUND', start: '2026-02-02', maturity: '', rate: null, invest: 8000000, current: 8240000, accrued: 0, unreal: 240000, fund: 'ทุนดำเนินงาน', status: 'ACTIVE' },
  { id: 'INV-2570-0007', issuer: 'EGAT', name: 'พันธบัตรรัฐวิสาหกิจตัวอย่าง ช', type: 'SOEBOND', start: '2026-03-20', maturity: '2029-03-20', rate: 3.1, invest: 25000000, current: 25100000, accrued: 168000, unreal: 100000, fund: 'ทุนดำเนินงาน', status: 'ACTIVE' },
  { id: 'INV-2569-0020', issuer: 'PTT', name: 'หุ้นกู้ตัวอย่าง ซ (ครบกำหนดแล้ว)', type: 'DEBENTURE', start: '2025-05-30', maturity: '2026-05-30', rate: 3.2, invest: 15000000, current: 15000000, accrued: 0, unreal: 0, fund: 'ทุนดำเนินงาน', status: 'MATURED' },
];
const RP_STATUS = { ACTIVE: 'ถือครอง', MATURED: 'ครบกำหนดแล้ว', SOLD: 'ขายแล้ว' };
const RP_COLS = [
  { k: 'id', l: 'เลขที่รายการ' }, { k: 'issuer', l: 'ผู้ออก' }, { k: 'name', l: 'ชื่อหลักทรัพย์' }, { k: 'start', l: 'วันที่ลงทุน' }, { k: 'maturity', l: 'วันครบกำหนด' }, { k: 'rate', l: 'อัตรา' },
  { k: 'invest', l: 'เงินลงทุน' }, { k: 'current', l: 'มูลค่าปัจจุบัน' }, { k: 'accrued', l: 'ดอกเบี้ยค้างรับ ณ วันที่' }, { k: 'unreal', l: 'กำไร/ขาดทุนที่ยังไม่เกิดขึ้น' }, { k: 'fund', l: 'แหล่งเงิน' }, { k: 'status', l: 'สถานะ' },
];
const RP_FILTERS = [{ k: 'asOf', l: 'ณ วันที่' }, { k: 'type', l: 'ประเภท' }, { k: 'issuer', l: 'ผู้ออก' }, { k: 'fund', l: 'แหล่งเงิน' }, { k: 'status', l: 'สถานะ' }, { k: 'range', l: 'ช่วงวันครบกำหนด' }];
const RP_NUM = ['invest', 'current', 'accrued', 'unreal'];
const RP_MAIN = [
  { k: '8.1', l: '8.1 รายละเอียดการลงทุน แยกตามประเภท' }, { k: '8.2', l: '8.2 สรุปการลงทุน แยกตามแหล่งที่ลงทุน' }, { k: '8.3', l: '8.3 รายละเอียดการลงทุน แยกตามแหล่งที่ลงทุน' },
  { k: '8.4', l: '8.4 Cash Flow รูปแบบตามที่สหกรณ์กำหนด' }, { k: '8.5', l: '8.5 อัตราส่วนทางการเงิน รูปแบบตามที่สหกรณ์กำหนด' }, { k: '8.6', l: '8.6 รายงานอื่น ๆ ตามที่สหกรณ์กำหนดภายหลัง' },
];
const RP_REG_SEED = [
  ...RP_MAIN.slice(0, 5).map((r, i) => ({ id: 'RGR-0' + (i + 1), code: 'RPT-' + r.k, name: r.l.slice(4), description: 'รายงานหลักตาม TOR ข้อ ' + r.k + ' — ปิด/ลบไม่ได้', builtin: true, filters: [], columns: [], permission: 'ผู้ใช้ระบบลงทุนทุกคน', enabled: true, note: '', createdDate: '2026-01-05', createdBy: 'ประภาส ทองสุข' })),
  { id: 'RGR-06', code: 'RPT-X01', name: 'รายการลงทุนใกล้ครบกำหนด (ตัวอย่าง)', description: 'ตัวอย่างรายงานที่สหกรณ์เพิ่มภายหลัง โดยไม่แก้โครงรายงานหลัก', builtin: false, filters: ['asOf', 'type', 'range'], columns: ['id', 'name', 'maturity', 'invest', 'status'], permission: 'ผู้จัดการฝ่ายการเงิน', enabled: true, note: '', createdDate: '2026-05-10', createdBy: 'จันทร์เพ็ญ มาลี' },
];
const rpTypeInfo = (code) => { const t = ivxAssetTypes().find(x => x.code === code); return t || { code, name: code, group: 'อื่น ๆ' }; };
const rpIssuerName = (code) => { const i = ivxIssuers().find(x => x.code === code); return i ? i.name : code; };
const rpFmt = (r, k) => {
  const v = r[k];
  if (k === 'rate') return v == null ? '—' : Number(v).toFixed(2) + '%';
  if (RP_NUM.includes(k)) return ivxMoney(v, 2);
  if (k === 'start' || k === 'maturity') return v ? ivxDate(v) : '—';
  if (k === 'issuer') return rpIssuerName(v);
  if (k === 'status') return RP_STATUS[v] || v;
  return v ?? '—';
};
const rpApply = (rows, f) => rows.filter(r => {
  if (r.start > f.asOf) return false;
  if (r.status !== 'ACTIVE' && !f.closed) return false;       // ค่าเริ่มต้น: เฉพาะที่ยังถือครอง · เลือก “รวมที่ปิดแล้ว” จึงเห็นครบกำหนด/ขายแล้ว
  if (f.type && r.type !== f.type) return false;
  if ((f.issuers || []).length && !f.issuers.includes(r.issuer)) return false;
  if (f.issuer && r.issuer !== f.issuer) return false;
  if (f.fund && r.fund !== f.fund) return false;
  if (f.from && (!r.maturity || r.maturity < f.from)) return false;
  if (f.to && (!r.maturity || r.maturity > f.to)) return false;
  return true;
});

function RpHeader({ title, cond, onExport }) {
  return (
    <div style={{ borderBottom: '2px solid var(--border, #ddd)', padding: '10px 4px', marginBottom: 10, display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: 280 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>สหกรณ์ออมทรัพย์ตัวอย่าง จำกัด</div>
        <div style={{ fontWeight: 600, fontSize: 13 }}>{title}</div>
        <div className="muted" style={{ fontSize: 12 }}>เงื่อนไข: {cond || '—'}</div>
        <div className="muted" style={{ fontSize: 11.5 }}>พิมพ์วันที่ {ivxDate(ivxToday())} · ผู้พิมพ์ {IVX_USER} · หน้า 1/1</div>
        <div style={{ fontSize: 11.5, color: 'var(--warning, #b8860b)' }}>แบบมาตรฐานของทีม รอฝ่ายบัญชียืนยัน</div>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <button type="button" className="btn sm" onClick={() => onExport('Excel')}>ส่งออก Excel</button>
        <button type="button" className="btn sm" onClick={() => onExport('PDF')}>ส่งออก PDF</button>
        <button type="button" className="btn sm" onClick={() => { onExport('พิมพ์'); }}>พิมพ์</button>
      </div>
    </div>
  );
}

const F0 = () => ({ asOf: ivxToday(), type: '', issuer: '', issuers: [], fund: '', status: '', closed: false, from: '', to: '' });

function IvReportsPage({ onToast }) {
  const registry = ivxLoad('invest_report_registry', RP_REG_SEED);
  const [tab, setTab] = useState('8.1');
  const [f, setF] = useState(F0); const [qf, setQf] = useState(null);
  const [custom, setCustom] = useState('');
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const go = (k) => { setTab(k); setF(F0()); setQf(null); setCustom(''); };
  const exp = (kind) => { audit.log({ action: 'read', module: 'การเงินการลงทุน — รายงาน', target: tab, summary: 'ส่งออก/พิมพ์รายงาน ' + tab + ' (' + kind + ')' }); if (kind === 'พิมพ์' && window.print) window.print(); else ivSuccess('ส่งออกเรียบร้อยแล้ว', 'ส่งออกรายงาน ' + tab + ' เป็น ' + kind + ' (ตัวอย่าง)'); };
  const types = ivxAssetTypes().filter(t => t.enabled), issuers = ivxIssuers().filter(i => i.enabled);
  const funds = Array.from(new Set(RP_INV.map(r => r.fund)));
  const needsInv = ['8.1', '8.2', '8.3', '8.6'].includes(tab);
  const customRep = registry.find(r => r.code === custom);
  const shownFilters = tab === '8.6' ? (customRep ? customRep.filters : []) : tab === '8.1' ? ['asOf', 'type', 'issuer', 'fund', 'status'] : tab === '8.2' ? ['asOf', 'type'] : tab === '8.3' ? ['asOf', 'type'] : [];
  const search = () => { setQf({ ...f }); };
  const ivxErr = (m) => { if (window.depError) window.depError({ title: 'ตรวจสอบเงื่อนไข', desc: m }); else alert(m); };
  const rows = qf ? rpApply(RP_INV, qf) : [];
  const cond = qf ? ['ณ วันที่ ' + ivxDate(qf.asOf), qf.type && 'ประเภท ' + qf.type, qf.issuer && 'ผู้ออก ' + qf.issuer, (qf.issuers || []).length && 'ผู้ออก ' + qf.issuers.join(', '), qf.fund && 'แหล่งเงิน ' + qf.fund, qf.closed && 'รวมที่ปิดแล้ว'].filter(Boolean).join(' · ') : '';

  return (
    <div data-screen-label="หน้ารายงานการลงทุน">
      <IvxHeader title="รายงานการลงทุน" sub="6 รายงานตามขอบเขตงาน — เลือกรายงาน ตั้งเงื่อนไข แล้วกด “ค้นหา” · ส่งออก Excel/PDF หรือพิมพ์ได้" />
      <IvxDraftNote text="แบบรายงานเป็นแบบมาตรฐานของทีม รอฝ่ายบัญชียืนยัน — ข้อมูลในรายงานเป็นข้อมูลตัวอย่างสมมติ" />
      <div className="seg" style={{ marginBottom: 12, flexWrap: 'wrap' }}>{RP_MAIN.map(r => <button key={r.k} type="button" className={"seg-btn" + (tab === r.k ? ' active' : '')} onClick={() => go(r.k)}>{r.l}</button>)}</div>

      {/* ตัวกรอง */}
      {(shownFilters.length > 0 || tab === '8.6') && (
        <div className="search-card" style={{ padding: 12, marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            {tab === '8.6' && <div style={{ minWidth: 300 }}><label className="lt-modal-label">รายงานที่สหกรณ์กำหนด</label>
              <select className="cfg-input" value={custom} onChange={(e) => { setCustom(e.target.value); setQf(null); }}><option value="">— เลือกรายงาน —</option>{registry.filter(r => !r.builtin && r.enabled).map(r => <option key={r.code} value={r.code}>{r.code} · {r.name}</option>)}</select></div>}
            {shownFilters.includes('asOf') && <div><label className="lt-modal-label">ณ วันที่</label><ThaiDateField value={f.asOf} onChange={(v) => setF({ ...f, asOf: v })} /></div>}
            {shownFilters.includes('type') && <div style={{ minWidth: 200 }}><label className="lt-modal-label">ประเภทสินทรัพย์</label><select className="cfg-input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="">ทุกประเภท</option>{types.map(t => <option key={t.code} value={t.code}>{t.code} · {t.name}</option>)}</select></div>}
            {shownFilters.includes('issuer') && <div style={{ minWidth: 200 }}><label className="lt-modal-label">ผู้ออก</label><select className="cfg-input" value={f.issuer} onChange={(e) => setF({ ...f, issuer: e.target.value })}><option value="">ทุกผู้ออก</option>{issuers.map(i => <option key={i.code} value={i.code}>{i.code} · {i.name}</option>)}</select></div>}
            {shownFilters.includes('fund') && <div style={{ minWidth: 160 }}><label className="lt-modal-label">แหล่งเงิน</label><select className="cfg-input" value={f.fund} onChange={(e) => setF({ ...f, fund: e.target.value })}><option value="">ทุกแหล่งเงิน</option>{funds.map(x => <option key={x} value={x}>{x}</option>)}</select></div>}
            {shownFilters.includes('range') && <><div><label className="lt-modal-label">ครบกำหนดตั้งแต่</label><ThaiDateField value={f.from} onChange={(v) => setF({ ...f, from: v })} /></div><div><label className="lt-modal-label">ถึง</label><ThaiDateField value={f.to} onChange={(v) => setF({ ...f, to: v })} /></div></>}
            {(shownFilters.includes('status') || tab === '8.6') && <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, paddingBottom: 8 }}><input type="checkbox" checked={f.closed} onChange={(e) => setF({ ...f, closed: e.target.checked })} /> รวมที่ปิดแล้ว (ครบกำหนด/ขายแล้ว)</label>}
            <span style={{ display: 'inline-flex', gap: 8 }}><button className="btn primary pa-tb-btn" onClick={search}>ค้นหา</button><button className="btn pa-tb-btn" onClick={() => { setF(F0()); setQf(null); }}>รีเซ็ต</button></span>
          </div>
          {tab === '8.3' && (
            <div style={{ marginTop: 10 }}>
              <label className="lt-modal-label">ผู้ออก (ไม่เลือก = ทุกราย)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{issuers.map(i => { const on = f.issuers.includes(i.code); return <button key={i.code} type="button" className={"ivt-unit-chip" + (on ? ' on' : '')} onClick={() => setF({ ...f, issuers: on ? f.issuers.filter(x => x !== i.code) : [...f.issuers, i.code] })}><Icon name={on ? 'check' : 'plus'} size={11} /> {i.code}</button>; })}</div>
            </div>)}
        </div>)}

      <div className="search-card" style={{ padding: 12 }}>
        {tab === '8.1' && (qf ? <RpTable81 title={RP_MAIN[0].l} cond={cond} rows={rows} onExport={exp} /> : <RpEmpty />)}
        {tab === '8.2' && (qf ? <RpSummary title={RP_MAIN[1].l} cond={cond} rows={rows} onExport={exp} /> : <RpEmpty />)}
        {tab === '8.3' && (qf ? <RpTable83 title={RP_MAIN[2].l} cond={cond} rows={rows} onExport={exp} /> : <RpEmpty text="เลือกผู้ออก (หรือไม่เลือกเพื่อดูทุกราย) แล้วกด “ค้นหา”" />)}
        {tab === '8.4' && <Rp84 onExport={exp} />}
        {tab === '8.5' && <Rp85 onExport={exp} />}
        {tab === '8.6' && (!customRep ? <RpEmpty text={registry.filter(r => !r.builtin && r.enabled).length ? 'เลือกรายงานที่สหกรณ์กำหนด แล้วกด “ค้นหา”' : 'ยังไม่มีรายงานอื่นในทะเบียนรายงาน — เพิ่มที่เมนู “ทะเบียนรายงาน”'} /> : (qf ? <Rp86 rep={customRep} cond={cond} rows={rows} onExport={exp} /> : <RpEmpty />))}
      </div>
    </div>
  );
}
const RpEmpty = ({ text }) => <div className="empty-state" style={{ padding: 36 }}>{text || '— ตั้งเงื่อนไข แล้วกด “ค้นหา” —'}</div>;

// จัดกลุ่ม: กลุ่มสินทรัพย์ > ประเภท
function RpTable81({ title, cond, rows, onExport }) {
  const total = rows.reduce((s, r) => s + r.invest, 0);
  const groups = {}; rows.forEach(r => { const t = rpTypeInfo(r.type); (groups[t.group] = groups[t.group] || {})[t.code] = (groups[t.group][t.code] || []).concat(r); });
  const sum = (arr, k) => arr.reduce((s, r) => s + (r[k] || 0), 0);
  return (
    <>
      <RpHeader title={title} cond={cond} onExport={onExport} />
      <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1400 }}>
        <thead><tr><th>เลขที่รายการ</th><th>ผู้ออก</th><th>ชื่อหลักทรัพย์</th><th>วันที่ลงทุน</th><th>ครบกำหนด</th><th className="right">อัตรา</th><th className="right">เงินลงทุน</th><th className="right">มูลค่าปัจจุบัน</th><th className="right">ดอกเบี้ยค้างรับ ณ วันที่</th><th className="right">กำไร/ขาดทุนที่ยังไม่เกิดขึ้น</th><th>แหล่งเงิน</th><th>สถานะ</th><th className="right">% ต่อพอร์ต</th></tr></thead>
        <tbody>
          {Object.keys(groups).map(g => (
            <React.Fragment key={g}>
              <tr><td colSpan="13" style={{ fontWeight: 700, background: 'rgba(0,0,0,.05)' }}>กลุ่มสินทรัพย์: {g}</td></tr>
              {Object.keys(groups[g]).map(tc => { const arr = groups[g][tc]; const ti = rpTypeInfo(tc); return (
                <React.Fragment key={tc}>
                  <tr><td colSpan="13" style={{ fontWeight: 600, paddingLeft: 18 }}>{ti.code} · {ti.name}</td></tr>
                  {arr.map(r => <tr key={r.id}><td className="mono">{r.id}</td><td>{r.issuer}</td><td>{r.name}</td><td>{rpFmt(r, 'start')}</td><td>{rpFmt(r, 'maturity')}</td><td className="right mono">{rpFmt(r, 'rate')}</td>
                    <td className="right mono">{rpFmt(r, 'invest')}</td><td className="right mono">{rpFmt(r, 'current')}</td><td className="right mono">{rpFmt(r, 'accrued')}</td><td className="right mono">{rpFmt(r, 'unreal')}</td><td>{r.fund}</td><td>{rpFmt(r, 'status')}</td><td className="right mono">{total ? ivxMoney(r.invest / total * 100, 2) : '–'}</td></tr>)}
                  <tr style={{ fontWeight: 600 }}><td colSpan="6" className="right">รวม {ti.name}</td>{RP_NUM.map(k => <td key={k} className="right mono">{ivxMoney(sum(arr, k), 2)}</td>)}<td colSpan="2" /><td className="right mono">{total ? ivxMoney(sum(arr, 'invest') / total * 100, 2) : '–'}</td></tr>
                </React.Fragment>); })}
            </React.Fragment>))}
          {rows.length === 0 && <tr><td colSpan="13" className="empty-state" style={{ padding: 28 }}>— ไม่พบรายการตามเงื่อนไข —</td></tr>}
          {rows.length > 0 && <tr style={{ fontWeight: 700, background: 'rgba(0,0,0,.05)' }}><td colSpan="6" className="right">รวมทั้งสิ้น ({rows.length} รายการ)</td>{RP_NUM.map(k => <td key={k} className="right mono">{ivxMoney(sum(rows, k), 2)}</td>)}<td colSpan="2" /><td className="right mono">100.00</td></tr>}
        </tbody>
      </table></div></div>
    </>
  );
}

function RpSummary({ title, cond, rows, onExport }) {
  const total = rows.reduce((s, r) => s + r.invest, 0);
  const by = {}; rows.forEach(r => { const o = by[r.issuer] = by[r.issuer] || { issuer: r.issuer, n: 0, invest: 0, accrued: 0 }; o.n++; o.invest += r.invest; o.accrued += r.accrued; });
  const list = Object.values(by).sort((a, b) => b.invest - a.invest);
  const tags = ivxFundTags();
  const fundRows = Array.from(new Set(rows.map(r => r.fund))).map(fn => { const tag = tags.find(t => t.tag === fn); const used = rows.filter(r => r.fund === fn).reduce((s, r) => s + r.invest, 0); const cap = (tag && window.ivFundTagCap) ? window.ivFundTagCap(tag, Number(ivToday().slice(0, 4)) + 543) : null;   // เพดานของปีบัญชีปัจจุบัน จากเมนูแหล่งเงิน (ไม่มีแถว = ยังไม่ตั้งเพดาน)
    return cap == null ? { fn, cap: null, used, left: null, pct: null } : { fn, cap, used, left: cap - used, pct: cap ? used / cap * 100 : null }; });
  const t81 = rows.reduce((s, r) => s + r.invest, 0);
  return (
    <>
      <RpHeader title={title} cond={cond} onExport={onExport} />
      <div style={{ fontWeight: 600, fontSize: 13, margin: '0 4px 6px' }}>แหล่งที่ลงทุน = สถาบัน (ผู้ออก) — เรียงจากมากไปน้อย</div>
      <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 760 }}>
        <thead><tr><th>ผู้ออก (สถาบัน)</th><th className="right">จำนวนรายการ</th><th className="right">เงินลงทุนรวม</th><th className="right">% ของพอร์ต</th><th className="right">ดอกเบี้ยค้างรับรวม</th></tr></thead>
        <tbody>{list.map(o => <tr key={o.issuer}><td>{o.issuer} · {rpIssuerName(o.issuer)}</td><td className="right mono">{o.n}</td><td className="right mono">{ivxMoney(o.invest)}</td><td className="right mono">{total ? ivxMoney(o.invest / total * 100, 2) : '–'}</td><td className="right mono">{ivxMoney(o.accrued)}</td></tr>)}
          {list.length === 0 && <tr><td colSpan="5" className="empty-state" style={{ padding: 24 }}>— ไม่พบรายการตามเงื่อนไข —</td></tr>}
          {list.length > 0 && <tr style={{ fontWeight: 700 }}><td>รวมทั้งสิ้น</td><td className="right mono">{rows.length}</td><td className="right mono">{ivxMoney(total)}</td><td className="right mono">100.00</td><td className="right mono">{ivxMoney(rows.reduce((s, r) => s + r.accrued, 0))}</td></tr>}</tbody>
      </table></div></div>
      {list.length > 0 && <div className="muted" style={{ fontSize: 12, padding: '4px 4px 10px' }}>ยอดรวมเงินลงทุนตรงกับรายงาน 8.1 ที่เงื่อนไขเดียวกัน: {ivxMoney(t81)} บาท ✓</div>}
      <div style={{ fontWeight: 600, fontSize: 13, margin: '10px 4px 6px' }}>ตารางเสริม — การใช้เพดานแหล่งเงิน (ปีบัญชีปัจจุบัน)</div>
      <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 640 }}>
        <thead><tr><th>แหล่งเงิน</th><th className="right">เพดานปีนี้</th><th className="right">ใช้ไป</th><th className="right">คงเหลือ</th><th className="right">%</th></tr></thead>
        <tbody>{fundRows.map(x => <tr key={x.fn}><td>{x.fn}</td><td className="right mono">{x.cap == null ? <span className="muted">ยังไม่ตั้งเพดาน</span> : ivxMoney(x.cap)}</td><td className="right mono">{ivxMoney(x.used)}</td><td className="right mono" style={{ color: x.left != null && x.left < 0 ? 'var(--danger)' : undefined }}>{x.left == null ? '—' : ivxMoney(x.left)}</td><td className="right mono">{x.pct == null ? '—' : ivxMoney(x.pct, 2)}</td></tr>)}
          {fundRows.length === 0 && <tr><td colSpan="5" className="empty-state" style={{ padding: 18 }}>—</td></tr>}</tbody>
      </table></div></div>
    </>
  );
}

function RpTable83({ title, cond, rows, onExport }) {
  const by = {}; rows.forEach(r => { (by[r.issuer] = by[r.issuer] || []).push(r); });
  const total = rows.reduce((s, r) => s + r.invest, 0);
  const cols = ['id', 'name', 'type', 'start', 'maturity', 'rate', 'invest', 'current', 'accrued', 'unreal', 'fund', 'status'];
  return (
    <>
      <RpHeader title={title} cond={cond} onExport={onExport} />
      <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1300 }}>
        <thead><tr><th>เลขที่รายการ</th><th>ชื่อหลักทรัพย์</th><th>ประเภท</th><th>วันที่ลงทุน</th><th>ครบกำหนด</th><th className="right">อัตรา</th><th className="right">เงินลงทุน</th><th className="right">มูลค่าปัจจุบัน</th><th className="right">ดอกเบี้ยค้างรับ</th><th className="right">กำไร/ขาดทุนที่ยังไม่เกิดขึ้น</th><th>แหล่งเงิน</th><th>สถานะ</th></tr></thead>
        <tbody>
          {Object.keys(by).map(is => (
            <React.Fragment key={is}>
              <tr><td colSpan="12" style={{ fontWeight: 700, background: 'rgba(0,0,0,.05)' }}>ผู้ออก: {is} · {rpIssuerName(is)}</td></tr>
              {by[is].map(r => <tr key={r.id}>{cols.map(k => <td key={k} className={(RP_NUM.includes(k) || k === 'rate') ? 'right mono' : (k === 'id' ? 'mono' : undefined)}>{k === 'type' ? r.type : rpFmt(r, k)}</td>)}</tr>)}
              <tr style={{ fontWeight: 600 }}><td colSpan="6" className="right">รวม {is} ({by[is].length} รายการ) — {ivxMoney(by[is].reduce((s, r) => s + r.invest, 0) / (total || 1) * 100, 2)}% ของพอร์ต</td>{RP_NUM.map(k => <td key={k} className="right mono">{ivxMoney(by[is].reduce((s, r) => s + r[k], 0))}</td>)}<td colSpan="2" /></tr>
            </React.Fragment>))}
          {rows.length === 0 && <tr><td colSpan="12" className="empty-state" style={{ padding: 28 }}>— ไม่พบรายการของผู้ออกที่เลือก —</td></tr>}
        </tbody>
      </table></div></div>
      {rows.length > 0 && <div className="muted" style={{ fontSize: 12, padding: '6px 4px 0' }}>ยอดรวมต่อผู้ออกตรงกับบรรทัดของผู้ออกนั้นในรายงาน 8.2</div>}
    </>
  );
}

function Rp84({ onExport }) {
  const sets = ivxLoad('invest_cashflow_sets', []);
  const [id, setId] = useState(''); const [shown, setShown] = useState(null);
  const s = sets.find(x => x.id === shown);
  const lab = (abs) => IVX_MON_SHORT[abs % 12] + ' ' + String((Math.floor(abs / 12) + 543) % 100);
  return (
    <>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 10, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 320 }}><label className="lt-modal-label">ชุด Cash Flow ที่บันทึกไว้</label><select className="cfg-input" value={id} onChange={(e) => { setId(e.target.value); setShown(null); }}><option value="">— เลือกชุด —</option>{sets.map(x => <option key={x.id} value={x.id}>{x.name} ({x.kind === 'FORECAST' ? 'คาดการณ์' : 'จริงย้อนหลัง'})</option>)}</select></div>
        <button className="btn primary pa-tb-btn" disabled={!id} onClick={() => setShown(id)}>ค้นหา</button><button className="btn pa-tb-btn" onClick={() => { setId(''); setShown(null); }}>รีเซ็ต</button>
      </div>
      {sets.length === 0 && <div className="empty-state" style={{ padding: 30 }}>— ยังไม่มีชุด Cash Flow ที่บันทึกไว้ — บันทึกชุดที่หน้า “Cash Flow ตามที่สหกรณ์ต้องการ” ก่อน —</div>}
      {s && (<>
        <RpHeader title={RP_MAIN[3].l + ' — ' + s.name} cond={(s.kind === 'FORECAST' ? 'คาดการณ์' : 'จริงย้อนหลัง') + ' · ' + lab(s.absList[0]) + ' – ' + lab(s.absList[s.absList.length - 1])} onExport={onExport} />
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 200 + s.absList.length * 110 }}>
          <thead><tr><th>รายการ</th>{s.absList.map(a => <th key={a} className="right">{lab(a)}</th>)}</tr></thead>
          <tbody>
            {s.rows.map(r => <tr key={r.code}><td>{r.type === 'SOURCE' ? 'รับ — ' : 'จ่าย — '}{r.name}</td>{r.vals.map((v, i) => <td key={i} className="right mono">{ivxMoney(v, 0)}</td>)}</tr>)}
            <tr style={{ fontWeight: 700 }}><td>กระแสเงินสดสุทธิ</td>{s.net.map((v, i) => <td key={i} className="right mono">{ivxMoney(v, 0)}</td>)}</tr>
            <tr style={{ fontWeight: 700 }}><td>เงินสดปลายงวด</td>{s.close.map((v, i) => <td key={i} className="right mono">{ivxMoney(v, 0)}</td>)}</tr>
          </tbody>
        </table></div></div>
        <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>เป็นภาพนิ่งของชุดที่บันทึก — เห็นค่าเดิมแม้ข้อมูลต้นทางเปลี่ยน</div></>)}
    </>
  );
}

function Rp85({ onExport }) {
  const runs = (window.ivxRtRuns ? window.ivxRtRuns() : []);
  const [id, setId] = useState(''); const [shown, setShown] = useState(null);
  const run = runs.find(r => r.id === shown);
  const prev = run ? runs.filter(r => r.coop === run.coop && r.id !== run.id && r.period < run.period).sort((a, b) => b.period.localeCompare(a.period))[0] : null;
  return (
    <>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 10, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 380 }}><label className="lt-modal-label">ผลวิเคราะห์ที่บันทึกไว้ (สหกรณ์ · งวด · ครั้งที่)</label><select className="cfg-input" value={id} onChange={(e) => { setId(e.target.value); setShown(null); }}><option value="">— เลือกผลวิเคราะห์ —</option>{runs.map(r => <option key={r.id} value={r.id}>{r.coopName} · {ivxDate(r.period)} · ครั้งที่ {r.no}</option>)}</select></div>
        <button className="btn primary pa-tb-btn" disabled={!id} onClick={() => setShown(id)}>ค้นหา</button><button className="btn pa-tb-btn" onClick={() => { setId(''); setShown(null); }}>รีเซ็ต</button>
      </div>
      {runs.length === 0 && <div className="empty-state" style={{ padding: 30 }}>— ยังไม่มีผลวิเคราะห์อัตราส่วนที่บันทึกไว้ — บันทึกผลที่หน้า “วิเคราะห์อัตราส่วนทางการเงิน” ก่อน —</div>}
      {run && (<>
        <RpHeader title={RP_MAIN[4].l + ' — ' + run.coopName} cond={'งวด ' + ivxDate(run.period) + ' · ครั้งที่ ' + run.no + (prev ? ' · เปรียบเทียบกับงวด ' + ivxDate(prev.period) : '')} onExport={onExport} />
        <window.IvRtResultTable results={run.results} prevResults={prev ? prev.results : null} />
        {(run.comment || (run.resolution && run.resolution.detail)) && <div style={{ fontSize: 13, marginTop: 8, lineHeight: 1.7 }}>{run.comment && <div><b>ข้อคิดเห็น:</b> {run.comment}</div>}{run.resolution && run.resolution.detail && <div><b>มติที่ประชุม:</b> {run.resolution.meetingNo} {run.resolution.agenda} — {run.resolution.detail}</div>}</div>}</>)}
    </>
  );
}

function Rp86({ rep, cond, rows, onExport }) {
  const cols = RP_COLS.filter(c => rep.columns.includes(c.k));
  return (
    <>
      <RpHeader title={rep.name} cond={cond} onExport={onExport} />
      {rep.description && <div className="muted" style={{ fontSize: 12, margin: '0 4px 8px' }}>{rep.description}</div>}
      <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 640 }}>
        <thead><tr>{cols.map(c => <th key={c.k} className={RP_NUM.includes(c.k) || c.k === 'rate' ? 'right' : undefined}>{c.l}</th>)}</tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}>{cols.map(c => <td key={c.k} className={RP_NUM.includes(c.k) || c.k === 'rate' ? 'right mono' : undefined}>{rpFmt(r, c.k)}</td>)}</tr>)}
          {rows.length === 0 && <tr><td colSpan={cols.length || 1} className="empty-state" style={{ padding: 24 }}>— ไม่พบรายการตามเงื่อนไข —</td></tr>}</tbody>
      </table></div></div>
    </>
  );
}

// ═══ 36 ทะเบียนรายงาน ═══════════════════════════════════════════════════
function IvReportRegistryPage({ onToast }) {
  return (
    <IvxCrudPage screen="หน้าทะเบียนรายงาน" title="ทะเบียนรายงาน" noun="รายงาน" module="ทะเบียนรายงาน"
      sub="เพิ่มรายงานใหม่ที่สหกรณ์ต้องการภายหลัง โดยไม่ต้องแก้โครงรายงานหลัก — ตั้งชื่อ คำอธิบาย ตัวกรอง คอลัมน์ และผู้ที่ดูได้"
      storageKey="invest_report_registry" seed={RP_REG_SEED} idPrefix="RGR" unit="รายงาน" onToast={onToast} minWidth={1050} formWidth={680}
      banner={<IvxDraftNote text="รายงานหลัก 8.1–8.5 อยู่ในทะเบียนและปิด/ลบไม่ได้ · รายงานที่เพิ่มใหม่จะไปแสดงในรายงาน 8.6 · ตัวกรอง/คอลัมน์เลือกจากรายการที่ระบบรองรับ" />}
      codeLabel="รหัสรายงาน" nameLabel="ชื่อรายงาน" codePlaceholder="เช่น RPT-X02"
      defaults={{ description: '', builtin: false, filters: ['asOf'], columns: ['id', 'name', 'invest'], permission: '' }}
      filters={[{ k: 'builtin', all: 'ทุกชนิด', options: [{ v: 'main', l: 'รายงานหลัก' }, { v: 'custom', l: 'รายงานที่เพิ่มภายหลัง' }], test: (r, v) => v === 'main' ? r.builtin : !r.builtin }]}
      fields={[
        { k: 'description', label: 'คำอธิบาย', type: 'textarea' },
        { k: 'filters', label: 'ตัวกรองที่ตั้งได้', type: 'multi', options: RP_FILTERS.map(x => ({ v: x.k, l: x.l })), show: (f) => !f.builtin },
        { k: 'columns', label: 'คอลัมน์ที่แสดง', type: 'multi', options: RP_COLS.map(x => ({ v: x.k, l: x.l })), show: (f) => !f.builtin, hint: 'เลือกอย่างน้อย 1 คอลัมน์' },
        { k: 'permission', label: 'ผู้ที่ดูรายงานได้', type: 'text', placeholder: 'เช่น ผู้จัดการฝ่ายการเงิน', hint: 'บทบาทหรือกลุ่มผู้ใช้ที่เห็นรายงานนี้ในเมนู' },
      ]}
      cols={[
        { k: 'builtin', label: 'ชนิด', width: 130, render: (r) => r.builtin ? <span className="chip primary"><span className="dot-c" />รายงานหลัก</span> : <span className="chip info"><span className="dot-c" />เพิ่มภายหลัง</span> },
        { k: 'filters', label: 'ตัวกรอง', width: 100, cls: 'center', render: (r) => r.builtin ? <span className="muted">ตามแบบ</span> : (r.filters || []).length },
        { k: 'columns', label: 'คอลัมน์', width: 90, cls: 'center', render: (r) => r.builtin ? <span className="muted">ตามแบบ</span> : (r.columns || []).length },
        { k: 'permission', label: 'ผู้ที่ดูได้', width: 190, render: (r) => r.permission || <span className="muted">ยังไม่กำหนด</span> },
      ]}
      validate={(f) => (!f.builtin && !(f.columns || []).length) ? 'กรุณาเลือกคอลัมน์อย่างน้อย 1 คอลัมน์' : ''}
      usedBy={(r) => r.builtin ? ['รายงานหลักของระบบ (' + r.code + ') — เมนูรายงานการลงทุนอ้างอิงอยู่'] : []}
      effect="รายงานนี้จะไม่แสดงในรายงาน 8.6 ข้อมูลเดิมยังคงอยู่"
      foot="รายงานหลักปิดหรือลบไม่ได้ · เพิ่มรายงานใหม่ได้โดยไม่แก้โครงรายงานหลัก" />
  );
}

Object.assign(window, { IvReportsPage, IvReportRegistryPage });
})();
