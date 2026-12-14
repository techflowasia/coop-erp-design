// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › วิเคราะห์อัตราส่วนทางการเงิน (TOR ข้อ 6)
//  • ข้อมูลสหกรณ์อื่นเพื่อวิเคราะห์ (ลำดับ 33)  → IvRatioCoopPage   (วิเคราะห์เฉพาะสหกรณ์อื่น ไม่ดึงข้อมูลสหกรณ์ของเรา)
//  • วิเคราะห์อัตราส่วน 21 อัตรา (ลำดับ 11)      → IvRatioAnalysisPage
//  • ค่ามาตรฐาน ขนาด ค่าเบี่ยงเบน (ลำดับ 34)     → IvRatioStdPage    (ไม่มีตัวเลขตั้งต้น)
//  สูตรและแบบเป็นแบบมาตรฐานของทีม รอฝ่ายบัญชียืนยัน · ข้อมูลตัวอย่างสมมติ
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo } = React;

const RT_SIZES_KEY = 'invest_ratio_sizes', RT_COOPS_KEY = 'invest_ratio_coops', RT_DATA_KEY = 'invest_ratio_data', RT_STD_KEY = 'invest_ratio_standards', RT_RUNS_KEY = 'invest_ratio_runs';
const rtSizes = () => ivxLoad(RT_SIZES_KEY, []);
const rtCoops = () => ivxLoad(RT_COOPS_KEY, RT_COOP_SEED);
const rtRuns = () => ivxLoad(RT_RUNS_KEY, []);
const rtData = () => ivxLoad(RT_DATA_KEY, RT_DATA_SEED);
const M = 1000000;
const RT_COOP_SEED = [{ id: 'RTC-01', code: 'COOP-001', name: 'สหกรณ์ตัวอย่าง ข', issuer: '', size: '', yEndMonth: '9', yEndDay: 30, enabled: true, note: 'ข้อมูลสมมติ', createdDate: '2026-05-01', createdBy: 'จันทร์เพ็ญ มาลี' }];
const RT_DATA_SEED = { 'COOP-001|2026-03-31': {
  'D-01': { cur: 5000 * M, prev: 4800 * M }, 'D-02': { cur: 4000 * M, prev: 3900 * M }, 'D-03': { cur: 1000 * M, prev: 900 * M }, 'D-04': { cur: 300 * M, prev: 270 * M }, 'D-05': { cur: 50 * M, prev: 45 * M },
  'D-06': { cur: 3600 * M, prev: '' }, 'D-07': { cur: 12000, prev: '' }, 'D-08': { cur: 4200 * M, prev: 4000 * M }, 'D-09': { cur: 126 * M, prev: '' }, 'D-10': { cur: 3280 * M, prev: '' },
  'D-11': { cur: 800 * M, prev: '' }, 'D-12': { cur: 744 * M, prev: '' }, 'D-13': { cur: 2000 * M, prev: '' }, 'D-14': { cur: 1600 * M, prev: '' }, 'D-15': { cur: 400 * M, prev: '' },
  'D-16': { cur: 120 * M, prev: '' }, 'D-17': { cur: 220 * M, prev: '' }, 'D-18': { cur: 100 * M, prev: 90 * M } } };

// ─── ค่ามาตรฐาน ณ วันที่ · สถานะเทียบมาตรฐาน (CALC-856) ──────────────
function rtGetStd(sizeCode, ratioId, onDate) {
  const rows = ivxLoad(RT_STD_KEY, []).filter(r => r.sizeCode === sizeCode && r.ratioId === ratioId && r.from <= onDate);
  rows.sort((a, b) => a.from.localeCompare(b.from)); return rows.length ? rows[rows.length - 1] : null;
}
function rtStatus(value, std) {
  if (value == null) return { k: 'NA', l: 'คำนวณไม่ได้', c: 'neutral', diff: null };
  if (!std || ivxIsBlank(std.standard)) return { k: 'NOSTD', l: 'ยังไม่ตั้งเกณฑ์', c: 'neutral', diff: null };
  const diff = ivxRound(value - Number(std.standard), 4); const lo = Number(std.devLow) || 0, hi = Number(std.devHigh) || 0;
  if (diff < -lo) return { k: 'LOW', l: 'ต่ำกว่าเกณฑ์', c: 'warn', diff };
  if (diff > hi) return { k: 'HIGH', l: 'สูงกว่าเกณฑ์', c: 'info', diff };
  return { k: 'IN', l: 'อยู่ในช่วง', c: 'ok', diff };
}
const rtFmt = (id, v) => window.ivxFmtRatio(id, v);
const rtSizeName = (c) => { const s = rtSizes().find(x => x.code === c); return s ? s.name : 'ยังไม่ระบุขนาด'; };

// ═══ 33 ข้อมูลสหกรณ์อื่นเพื่อวิเคราะห์ ═════════════════════════════════
function IvRatioCoopPage({ onToast }) {
  const [tab, setTab] = useState('coops');
  return (
    <div data-screen-label="หน้าข้อมูลสหกรณ์ที่วิเคราะห์อัตราส่วน">
      <IvxHeader title="ข้อมูลสหกรณ์อื่นเพื่อวิเคราะห์อัตราส่วน" sub="วิเคราะห์เฉพาะสหกรณ์อื่น (ที่สหกรณ์ให้กู้/ฝาก/ลงทุน) — เจ้าหน้าที่กรอกข้อมูลรายสหกรณ์เอง ไม่ดึงข้อมูลสหกรณ์ของเรา" />
      <IvxDraftNote text="แบบกรอกนี้เป็นข้อเสนอของทีม รอฝ่ายบัญชีตรวจก่อนใช้ — ข้อมูลในรายการเป็นข้อมูลสมมติ" />
      <IvxTabs value={tab} onChange={setTab} tabs={[{ k: 'coops', l: 'ทะเบียนสหกรณ์ที่วิเคราะห์' }, { k: 'data', l: 'ข้อมูลรายงวด (18 รายการ)' }]} />
      {tab === 'coops' ? <RtCoops onToast={onToast} /> : <RtData />}
    </div>
  );
}
function RtCoops({ onToast }) {
  return (
    <IvxCrudPage hideHeader screen="แท็บทะเบียนสหกรณ์ที่วิเคราะห์" title="สหกรณ์ที่วิเคราะห์" noun="สหกรณ์ที่วิเคราะห์" module="สหกรณ์ที่วิเคราะห์อัตราส่วน"
      storageKey={RT_COOPS_KEY} seed={RT_COOP_SEED} idPrefix="RTC" unit="สหกรณ์" onToast={onToast} minWidth={1000} formWidth={620}
      codeLabel="รหัสสหกรณ์" nameLabel="ชื่อสหกรณ์" codePlaceholder="เช่น COOP-002"
      defaults={{ issuer: '', size: '', yEndMonth: '9', yEndDay: 30 }}
      fields={[
        { k: 'issuer', label: 'เชื่อมผู้ออก/คู่สัญญา', type: 'select', blankLabel: '— ไม่เชื่อม —', options: (f) => ivxOpts(ivxIssuers(), 'code', i => i.code + ' · ' + i.name, f.issuer), hint: 'ไม่บังคับ' },
        { k: 'size', label: 'ขนาดสหกรณ์', type: 'select', blankLabel: '— ยังไม่ระบุขนาด —', options: (f) => ivxOpts(rtSizes(), 'code', s => s.name, f.size), hint: 'เลือกจากเกณฑ์ขนาดที่ตั้งในเมนูค่ามาตรฐาน' },
        { k: 'yEndMonth', label: 'เดือนสิ้นปีบัญชีของสหกรณ์นั้น', type: 'select', required: true, options: IVX_MONTHS.map((m, i) => ({ v: String(i + 1), l: m })) },
        { k: 'yEndDay', label: 'วันที่สิ้นปีบัญชี', type: 'number', min: 1, max: 31, required: true },
      ]}
      cols={[
        { k: 'issuer', label: 'ผู้ออก/คู่สัญญา', width: 110, cls: 'mono', render: (r) => r.issuer || <span className="muted">—</span> },
        { k: 'size', label: 'ขนาด', width: 150, render: (r) => r.size ? rtSizeName(r.size) : <span className="muted">ยังไม่ระบุขนาด</span> },
        { k: 'ye', label: 'สิ้นปีบัญชี', width: 130, render: (r) => r.yEndDay + ' ' + IVX_MON_SHORT[Number(r.yEndMonth) - 1] },
        { k: 'runs', label: 'ผลวิเคราะห์', width: 100, cls: 'center', render: (r) => { const n = rtRuns().filter(x => x.coop === r.code).length; return n ? n + ' ครั้ง' : <span className="muted">—</span>; } },
      ]}
      validate={(f) => { const m = Number(f.yEndMonth), d = Number(f.yEndDay); return d > [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] ? 'เดือน' + IVX_MONTHS[m - 1] + 'มีไม่เกิน ' + [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] + ' วัน' : ''; }}
      usedBy={(r) => []}
      effect="จะไม่แสดงเป็นตัวเลือกในหน้าวิเคราะห์อัตราส่วน ผลวิเคราะห์ที่บันทึกไว้เดิมยังคงอยู่ และแสดงชื่อสหกรณ์พร้อม “(ปิดใช้งาน)”"
      foot="ผลวิเคราะห์ที่บันทึกไว้ไม่ขวางการปิดสหกรณ์ · ปิดหรือลบไม่ได้เฉพาะเมื่อมีเมนูค่าคงที่อื่นอ้างอยู่" />
  );
}
function RtData() {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const coops = rtCoops();
  const [coop, setCoop] = useState(coops[0] ? coops[0].code : '');
  const [period, setPeriod] = useState('2026-03-31');
  const [all, setAll] = useState(rtData);
  const key = coop + '|' + period;
  const [vals, setVals] = useState(() => all[coop + '|' + '2026-03-31'] || {});
  const [msgs, setMsgs] = useState(null);
  const load = (c, p) => { setVals(all[c + '|' + p] || {}); setMsgs(null); };
  const periods = Object.keys(all).filter(k => k.startsWith(coop + '|')).map(k => k.split('|')[1]);
  const setV = (id, f, v) => { setVals(s => ({ ...s, [id]: { cur: '', prev: '', ...(s[id] || {}), [f]: v } })); setMsgs(null); };
  const g = (id, f) => { const x = vals[id]; return x && !ivxIsBlank(x[f]) ? Number(x[f]) : null; };
  const check = () => {
    const errs = [], warns = [];
    window.IVX_RATIO_ITEMS.forEach(it => ['cur', 'prev'].forEach(f => { const v = g(it.id, f); if (v != null && v < 0 && !it.neg) errs.push(it.name + ' (' +(f === 'cur' ? 'ปีนี้' : 'ปีก่อน') + ') ต้องไม่ติดลบ'); }));
    if (g('D-09', 'cur') != null && g('D-08', 'cur') != null && g('D-09', 'cur') > g('D-08', 'cur')) errs.push('ลูกหนี้ค้างชำระ ต้องไม่เกินลูกหนี้เงินให้กู้รวม');
    if (g('D-12', 'cur') != null && g('D-11', 'cur') != null && g('D-12', 'cur') > g('D-11', 'cur')) errs.push('ลูกหนี้ระยะสั้นที่ชำระตามกำหนด ต้องไม่เกินลูกหนี้ระยะสั้นทั้งสิ้น');
    if (g('D-04', 'cur') != null && g('D-03', 'cur') != null && g('D-04', 'cur') > g('D-03', 'cur')) errs.push('ทุนสำรอง ต้องไม่เกินส่วนของทุน');
    const a = g('D-01', 'cur'), l = g('D-02', 'cur'), e = g('D-03', 'cur');
    if (a != null && l != null && e != null && Math.abs(a - (l + e)) > 1) warns.push('สินทรัพย์รวม ไม่ตรงกับหนี้สินรวม + ส่วนของทุน (ต่าง ' + ivxMoney(a - l - e, 2) + ' บาท) — เตือนเท่านั้น บันทึกได้');
    return { errs, warns };
  };
  const save = () => {
    if (!coop) return setMsgs({ errs: ['กรุณาเลือกสหกรณ์'], warns: [] });
    if (!period) return setMsgs({ errs: ['กรุณาระบุวันที่สิ้นงวด'], warns: [] });
    const r = check(); setMsgs(r); if (r.errs.length) return;
    const next = { ...all, [key]: vals }; setAll(next); ivxSave(RT_DATA_KEY, next);
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ข้อมูลสหกรณ์ที่วิเคราะห์', target: key, summary: 'บันทึกข้อมูลรายงวด' });
    ivSuccess('บันทึกข้อมูลเรียบร้อยแล้ว', 'บันทึกข้อมูลรายงวดของ ' + coop + ' ณ ' + ivxDate(period));
  };
  const filled = window.IVX_RATIO_ITEMS.filter(it => g(it.id, 'cur') != null).length;
  return (
    <IvSection icon="shares" title="ข้อมูลรายงวด" right={<button type="button" className="btn primary sm" onClick={save}><Icon name="check" /> บันทึกข้อมูล</button>}>
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: 12, padding: 4, alignItems: 'end' }}>
        <IvField label="สหกรณ์" required><select className="cfg-input" value={coop} onChange={(e) => { setCoop(e.target.value); load(e.target.value, period); }}>
          {ivxOpts(coops, 'code', c => c.code + ' · ' + c.name, coop).map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select></IvField>
        <IvField label="วันที่สิ้นงวด" required><ThaiDateField value={period} onChange={(v) => { setPeriod(v); load(coop, v); }} /></IvField>
        <IvField label="งวดที่เคยบันทึก">
          <select className="cfg-input" value="" onChange={(e) => { if (e.target.value) { setPeriod(e.target.value); load(coop, e.target.value); } }}><option value="">— เลือกงวดเดิม ({periods.length}) —</option>{periods.map(p => <option key={p} value={p}>{ivxDate(p)}</option>)}</select></IvField>
      </div>
      {msgs && msgs.errs.length > 0 && <div className="dep-error" style={{ margin: '8px 4px' }}><Icon name="info" size={13} /> <div>{msgs.errs.map((e, i) => <div key={i}>{e}</div>)}</div></div>}
      {msgs && msgs.warns.length > 0 && <div className="dat-warn" style={{ margin: '8px 4px' }}><Icon name="info" size={14} /><span>{msgs.warns.join(' · ')}</span></div>}
      <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 820 }}>
        <thead><tr><th style={{ width: 70 }}>รหัส</th><th>รายการข้อมูล</th><th style={{ width: 150 }}>ชนิด</th><th className="right" style={{ width: 190 }}>ยอดสิ้นงวด / ในงวด (ปีนี้)</th><th className="right" style={{ width: 190 }}>ยอดงวดก่อน (ปีก่อน)</th></tr></thead>
        <tbody>{window.IVX_RATIO_ITEMS.map(it => (
          <tr key={it.id}><td className="mono">{it.id}</td><td>{it.name}{it.pending && <div className="muted" style={{ fontSize: 11 }}>{it.pending}</div>}</td>
            <td className="muted" style={{ fontSize: 12 }}>{it.kind === 'cnt' ? 'จำนวน ณ สิ้นงวด (คน)' : it.kind === 'flow' ? 'ยอดสะสมในงวด (บาท)' : 'ยอด ณ สิ้นงวด (บาท)'}{it.neg ? ' · ติดลบได้' : ''}</td>
            <td><input className="cfg-input mono" type="number" style={{ textAlign: 'right' }} value={(vals[it.id] || {}).cur ?? ''} onChange={(e) => setV(it.id, 'cur', e.target.value)} /></td>
            <td><input className="cfg-input mono" type="number" style={{ textAlign: 'right' }} value={(vals[it.id] || {}).prev ?? ''} onChange={(e) => setV(it.id, 'prev', e.target.value)} /></td></tr>))}</tbody>
      </table></div></div>
      <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>กรอกแล้ว {filled}/18 รายการ · ตรวจ: ยอดต้องไม่ติดลบ (ยกเว้นกำไร(ขาดทุน)สุทธิ) · ลูกหนี้ค้างชำระ ≤ ลูกหนี้รวม · ทุนสำรอง ≤ ส่วนของทุน · สินทรัพย์รวมควรใกล้เคียงหนี้สิน + ส่วนของทุน (เตือน ไม่บล็อก) · ไม่มีข้อมูลปีก่อน อัตราที่ใช้ปีก่อนจะ “คำนวณไม่ได้”</div>
    </IvSection>
  );
}

// ═══ ตารางผล 21 อัตรา (ใช้ทั้งหน้าวิเคราะห์ ดูย้อนหลัง และรายงาน) ═══════
function RtResultTable({ results, prevResults }) {
  return (
    <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 900 }}>
      <thead><tr><th style={{ width: 60 }}>อัตรา</th><th>ชื่ออัตราส่วน</th><th className="center" style={{ width: 80 }}>หน่วย</th><th className="right" style={{ width: 130 }}>ค่าที่คำนวณ</th><th className="right" style={{ width: 120 }}>ครั้งก่อนหน้า</th><th className="right" style={{ width: 110 }}>ค่ามาตรฐาน</th><th className="right" style={{ width: 100 }}>ผลต่าง</th><th className="center" style={{ width: 130 }}>สถานะ</th></tr></thead>
      <tbody>{window.IVX_RATIO_GROUPS.map((gn, gi) => (
        <React.Fragment key={gi}>
          <tr><td colSpan="8" style={{ fontWeight: 600, background: 'rgba(0,0,0,.04)' }}>{gn}</td></tr>
          {window.IVX_RATIOS.filter(r => r.g === gi).map(r => { const x = results[r.id] || {}; const st = rtStatus(x.value ?? null, x.std); const pv = prevResults ? (prevResults[r.id] || {}).value : null; return (
            <tr key={r.id}><td className="mono">{r.id}</td><td>{r.name}{r.pending && <div className="muted" style={{ fontSize: 11 }}>{r.pending}</div>}<div className="muted" style={{ fontSize: 11 }}>{r.f}</div></td><td className="center">{r.unit}</td>
              <td className="right mono"><b>{x.value == null ? <span className="muted">คำนวณไม่ได้</span> : rtFmt(r.id, x.value)}</b></td>
              <td className="right mono">{pv == null ? <span className="muted">—</span> : rtFmt(r.id, pv)}</td>
              <td className="right mono">{x.std && !ivxIsBlank(x.std.standard) ? ivxMoney(Number(x.std.standard), 2) : <span className="muted">—</span>}</td>
              <td className="right mono">{st.diff == null ? <span className="muted">—</span> : (st.diff > 0 ? '+' : '') + ivxMoney(st.diff, 2)}</td>
              <td className="center">{ivxPill(st.c, st.l)}</td></tr>); })}
        </React.Fragment>))}</tbody>
    </table></div></div>
  );
}

// ═══ 11 วิเคราะห์อัตราส่วน ═════════════════════════════════════════════
function IvRatioAnalysisPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const coops = rtCoops();
  const [coop, setCoop] = useState(coops[0] ? coops[0].code : '');
  const [period, setPeriod] = useState('2026-03-31');
  const [runs, setRuns] = useState(rtRuns);
  const [res, setRes] = useState(null);
  const [cmt, setCmt] = useState(''); const [rs, setRs] = useState({ meetingNo: '', date: '', agenda: '', detail: '' });
  const [err, setErr] = useState('');
  const [sel, setSel] = useState([]); const [view, setView] = useState(null); const [cmp, setCmp] = useState(false);
  const data = rtData();
  const periods = Object.keys(data).filter(k => k.startsWith(coop + '|')).map(k => k.split('|')[1]);
  const coopRec = coops.find(c => c.code === coop);
  const myRuns = runs.filter(r => r.coop === coop).sort((a, b) => b.at.localeCompare(a.at) || b.no - a.no);

  const run = () => {
    setErr('');
    if (!coop) return setErr('กรุณาเลือกสหกรณ์');
    const d = data[coop + '|' + period]; if (!d) return setErr('ยังไม่มีข้อมูลรายงวดของงวดนี้ — กรอกที่เมนู “ข้อมูลสหกรณ์อื่นเพื่อวิเคราะห์อัตราส่วน” ก่อน');
    const v = window.ivxCalcRatios(d); const out = {};
    window.IVX_RATIOS.forEach(r => { out[r.id] = { value: v[r.id] == null ? null : ivxRound(v[r.id], 6), std: coopRec && coopRec.size ? rtGetStd(coopRec.size, r.id, ivxToday()) : null }; });
    setRes(out);
  };
  const save = () => {
    if (!res) return;
    const no = runs.filter(r => r.coop === coop && r.period === period).length + 1;
    const rec = { id: ivxUid('RUN'), coop, coopName: coopRec.name, period, no, size: coopRec.size || '', by: IVX_USER, at: ivxToday(), results: res, comment: cmt.trim(), resolution: rs };
    const n = [rec, ...runs]; setRuns(n); ivxSave(RT_RUNS_KEY, n); setRes(null); setCmt(''); setRs({ meetingNo: '', date: '', agenda: '', detail: '' });
    audit.log({ action: 'create', module: 'การเงินการลงทุน — วิเคราะห์อัตราส่วน', target: coop + ' ครั้งที่ ' + no, summary: 'บันทึกผลวิเคราะห์อัตราส่วน (ไม่เขียนทับครั้งเดิม)' });
    ivSuccess('บันทึกผลเรียบร้อยแล้ว', 'บันทึกผลวิเคราะห์ครั้งที่ ' + no + ' ของ ' + coopRec.name + ' ค่ามาตรฐาน ณ วันนี้ถูกเก็บเป็นภาพนิ่ง');
  };
  const avg = (id) => { const vs = myRuns.map(r => (r.results[id] || {}).value).filter(v => v != null); return vs.length ? vs.reduce((s, v) => s + v, 0) / vs.length : null; };
  const toggleSel = (id) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const prevRun = myRuns.find(r => r.period < period) || null;

  return (
    <div data-screen-label="หน้าวิเคราะห์อัตราส่วนทางการเงิน">
      <IvxHeader title="วิเคราะห์อัตราส่วนทางการเงิน" sub="ประมวลผล 21 อัตราส่วน 4 กลุ่ม ของสหกรณ์อื่น เทียบค่ามาตรฐานตามขนาด บันทึกผลทุกครั้งเพื่อเปรียบเทียบย้อนหลัง" />
      <IvxDraftNote text="สูตร 21 อัตราและแบบนี้เป็นข้อเสนอของทีม รอฝ่ายบัญชียืนยัน — อัตราที่ความหมายกำกวม (หนี้สินต่อสมาชิก · อัตราหมุนของลูกหนี้ · อายุเฉลี่ยของลูกหนี้) มีหมายเหตุกำกับ · ห้ามนำผลไปเสนอเป็นตัวเลขทางการจนกว่าฝ่ายบัญชียืนยัน" />
      <IvSection icon="shares" title="เลือกสหกรณ์และงวด" right={<button type="button" className="btn primary sm" onClick={run}>ประมวลผล</button>}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1.2fr', gap: 12, padding: 4, alignItems: 'end' }}>
          <IvField label="สหกรณ์ที่วิเคราะห์" required><select className="cfg-input" value={coop} onChange={(e) => { setCoop(e.target.value); setRes(null); setSel([]); }}>
            {ivxOpts(coops, 'code', c => c.code + ' · ' + c.name, coop).map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select></IvField>
          <IvField label="วันที่สิ้นงวด" required>{periods.length ? <select className="cfg-input" value={period} onChange={(e) => { setPeriod(e.target.value); setRes(null); }}>{!periods.includes(period) && <option value={period}>{ivxDate(period)} (ยังไม่มีข้อมูล)</option>}{periods.map(p => <option key={p} value={p}>{ivxDate(p)}</option>)}</select> : <ThaiDateField value={period} onChange={(v) => { setPeriod(v); setRes(null); }} />}</IvField>
          <IvField label="ขนาดสหกรณ์ที่ใช้เทียบมาตรฐาน"><div className="dat-read">{coopRec ? rtSizeName(coopRec.size) : '—'}</div></IvField>
        </div>
        {err && <div className="dep-error" style={{ margin: '6px 4px 0' }}><Icon name="info" size={13} /> {err}</div>}
      </IvSection>

      {!res && <div className="search-card" style={{ padding: 28 }}><div className="empty-state">— เลือกสหกรณ์และงวด แล้วกด “ประมวลผล” —</div></div>}
      {res && (
        <IvSection icon="shares" title={'ผลวิเคราะห์ (ยังไม่บันทึก) — ' + (coopRec ? coopRec.name : '') + ' · งวด ' + ivxDate(period)} right={<button type="button" className="btn primary sm" onClick={save}><Icon name="check" /> บันทึกผล</button>}>
          <RtResultTable results={res} prevResults={prevRun ? prevRun.results : null} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: '12px 4px 4px' }}>
            <IvField label="ข้อคิดเห็น" span={2}><textarea className="cfg-input" rows={3} value={cmt} onChange={(e) => setCmt(e.target.value)} /></IvField>
            <IvField label="มติที่ประชุม — ครั้งที่ประชุม"><input className="cfg-input" value={rs.meetingNo} onChange={(e) => setRs({ ...rs, meetingNo: e.target.value })} /></IvField>
            <IvField label="วันที่ประชุม"><ThaiDateField value={rs.date} onChange={(v) => setRs({ ...rs, date: v })} /></IvField>
            <IvField label="วาระ"><input className="cfg-input" value={rs.agenda} onChange={(e) => setRs({ ...rs, agenda: e.target.value })} /></IvField>
            <IvField label="รายละเอียดมติ" span={2}><textarea className="cfg-input" rows={2} value={rs.detail} onChange={(e) => setRs({ ...rs, detail: e.target.value })} /></IvField>
          </div>
          <div className="muted" style={{ fontSize: 11.5, padding: '4px 4px 0' }}>บันทึกผลแล้วไม่เขียนทับครั้งเดิม — คำนวณใหม่ = บันทึกเป็นครั้งใหม่ · ค่ามาตรฐาน ณ วันนี้ถูกเก็บเป็นภาพนิ่ง แก้ค่ามาตรฐานภายหลังไม่กระทบผลเก่า</div>
        </IvSection>
      )}

      <IvSection icon="shares" title="ผลที่บันทึกไว้ของสหกรณ์นี้" count={myRuns.length} right={<button type="button" className="btn sm" disabled={sel.length < 2} title={sel.length < 2 ? 'เลือกอย่างน้อย 2 ครั้งเพื่อเปรียบเทียบ' : undefined} onClick={() => setCmp(true)}>เปรียบเทียบที่เลือก ({sel.length})</button>}>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 800 }}>
          <thead><tr><th className="center" style={{ width: 50 }}>เลือก</th><th className="center" style={{ width: 80 }}>ครั้งที่</th><th>งวด</th><th>ขนาดที่ใช้</th><th>ผู้ทำ / วันที่</th><th>มติที่ประชุม</th><th className="center" style={{ width: 90 }}>จัดการ</th></tr></thead>
          <tbody>{myRuns.map(r => (
            <tr key={r.id}><td className="center"><input type="checkbox" checked={sel.includes(r.id)} onChange={() => toggleSel(r.id)} /></td><td className="center">{r.no}</td><td>{ivxDate(r.period)}</td><td>{r.size ? rtSizeName(r.size) : 'ไม่ระบุ'}</td>
              <td style={{ fontSize: 12 }}>{r.by} · {ivxDate(r.at)}</td><td style={{ fontSize: 12 }}>{r.resolution && r.resolution.meetingNo ? r.resolution.meetingNo + (r.resolution.agenda ? ' · ' + r.resolution.agenda : '') : <span className="muted">—</span>}</td>
              <td className="center"><IvRowViewBtn onClick={() => setView(r)} /></td></tr>))}
            {myRuns.length === 0 && <tr><td colSpan="7" className="empty-state" style={{ padding: 24 }}>— ยังไม่มีผลที่บันทึกไว้ —</td></tr>}</tbody>
        </table></div></div>
      </IvSection>

      {view && <IvxModal title={'ผลวิเคราะห์ครั้งที่ ' + view.no} sub={view.coopName + ' · งวด ' + ivxDate(view.period)} icon="eye" width={1000} onClose={() => setView(null)}>
        <RtResultTable results={view.results} />
        {(view.comment || (view.resolution && view.resolution.detail)) && <div style={{ fontSize: 13, marginTop: 10, lineHeight: 1.7 }}>
          {view.comment && <div><b>ข้อคิดเห็น:</b> {view.comment}</div>}
          {view.resolution && view.resolution.detail && <div><b>มติที่ประชุม:</b> {view.resolution.meetingNo} {view.resolution.date ? '(' + ivxDate(view.resolution.date) + ')' : ''} {view.resolution.agenda} — {view.resolution.detail}</div>}</div>}
        <div style={{ display: 'flex', marginTop: 14 }}><button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setView(null)}>ปิด</button></div>
      </IvxModal>}
      {cmp && (() => { const picked = myRuns.filter(r => sel.includes(r.id)).sort((a, b) => a.period.localeCompare(b.period) || a.no - b.no); return (
        <IvxModal title="เปรียบเทียบผลวิเคราะห์ย้อนหลัง" sub={(coopRec || {}).name + ' · ' + picked.length + ' ครั้ง'} icon="search" width={1000} onClose={() => setCmp(false)}>
          <div className="table-wrap"><div className="table-scroll" style={{ maxHeight: 460 }}><table className="tbl" style={{ minWidth: 700 }}>
            <thead><tr><th style={{ width: 60 }}>อัตรา</th><th>ชื่ออัตราส่วน</th>{picked.map(r => <th key={r.id} className="right">{ivxDate(r.period)}<div className="muted" style={{ fontWeight: 400, fontSize: 11 }}>ครั้งที่ {r.no}</div></th>)}<th className="right">เฉลี่ยย้อนหลังทุกครั้ง</th></tr></thead>
            <tbody>{window.IVX_RATIOS.map(r => <tr key={r.id}><td className="mono">{r.id}</td><td>{r.name} <span className="muted" style={{ fontSize: 11 }}>({r.unit})</span></td>
              {picked.map(p => { const v = (p.results[r.id] || {}).value; return <td key={p.id} className="right mono">{v == null ? <span className="muted">คำนวณไม่ได้</span> : rtFmt(r.id, v)}</td>; })}
              <td className="right mono"><b>{avg(r.id) == null ? '—' : rtFmt(r.id, avg(r.id))}</b></td></tr>)}</tbody>
          </table></div></div>
          <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>ค่าเฉลี่ย = ผลรวมของผลที่บันทึกไว้ ÷ จำนวนครั้งที่คำนวณได้ (ไม่นับ “คำนวณไม่ได้”)</div>
          <div style={{ display: 'flex', marginTop: 12 }}><button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setCmp(false)}>ปิด</button></div>
        </IvxModal>); })()}
    </div>
  );
}

// ═══ 34 ค่ามาตรฐาน ขนาดสหกรณ์ ค่าเบี่ยงเบน ════════════════════════════
function IvRatioStdPage({ onToast }) {
  const [tab, setTab] = useState('sizes');
  return (
    <div data-screen-label="หน้าค่ามาตรฐานและขนาดสหกรณ์">
      <IvxHeader title="ค่ามาตรฐาน ขนาดสหกรณ์ และค่าเบี่ยงเบน" sub="ฝ่ายบัญชีตั้งเองทั้งหมด — ไม่มีตัวเลขตั้งต้น แก้แล้วมีผลกับการวิเคราะห์ครั้งต่อไป ผลเก่าไม่เปลี่ยน" />
      <IvxDraftNote text="ยังไม่มีเกณฑ์ขนาด ค่ามาตรฐาน และค่าเบี่ยงเบนตั้งต้น รอฝ่ายบัญชีกำหนด — ระบบแสดงสถานะ “ยังไม่ตั้งเกณฑ์” จนกว่าจะตั้งค่า" />
      <IvxTabs value={tab} onChange={setTab} tabs={[{ k: 'sizes', l: 'เกณฑ์ขนาดสหกรณ์' }, { k: 'std', l: 'ค่ามาตรฐานและค่าเบี่ยงเบน' }]} />
      {tab === 'sizes' ? <RtSizes onToast={onToast} /> : <RtStd />}
    </div>
  );
}
function RtSizes({ onToast }) {
  return (
    <IvxCrudPage hideHeader screen="แท็บเกณฑ์ขนาดสหกรณ์" title="เกณฑ์ขนาดสหกรณ์" noun="ขนาดสหกรณ์" module="เกณฑ์ขนาดสหกรณ์"
      storageKey={RT_SIZES_KEY} seed={[]} idPrefix="RTS" unit="ขนาด" onToast={onToast} minWidth={860} codeLabel="รหัสขนาด" nameLabel="ชื่อขนาด" codePlaceholder="เช่น S1"
      fields={[
        { k: 'from', label: 'สินทรัพย์รวมตั้งแต่ (บาท)', type: 'money', min: 0, suffix: 'บาท', hint: 'เว้นว่าง = ไม่กำหนดขั้นต่ำ' },
        { k: 'to', label: 'ถึง (บาท)', type: 'money', min: 0, suffix: 'บาท', hint: 'เว้นว่าง = ไม่กำหนดขั้นสูง' },
      ]}
      cols={[
        { k: 'from', label: 'สินทรัพย์รวมตั้งแต่', width: 160, cls: 'right mono', render: (r) => ivxIsBlank(r.from) ? <span className="muted">—</span> : ivxMoney(r.from, 0) },
        { k: 'to', label: 'ถึง', width: 160, cls: 'right mono', render: (r) => ivxIsBlank(r.to) ? <span className="muted">—</span> : ivxMoney(r.to, 0) },
        { k: 'cnt', label: 'สหกรณ์ที่ใช้ขนาดนี้', width: 140, cls: 'center', render: (r) => { const n = rtCoops().filter(c => c.size === r.code).length; return n ? n + ' แห่ง' : <span className="muted">—</span>; } },
      ]}
      validate={(f) => (!ivxIsBlank(f.from) && !ivxIsBlank(f.to) && Number(f.to) < Number(f.from)) ? 'สินทรัพย์รวม “ถึง” ต้องไม่น้อยกว่า “ตั้งแต่”' : ''}
      usedBy={(r) => [...rtCoops().filter(c => c.size === r.code).map(c => 'สหกรณ์ที่วิเคราะห์ ' + c.code + ' · ' + c.name), ...ivxLoad(RT_STD_KEY, []).filter(s => s.sizeCode === r.code).length ? ['ค่ามาตรฐานที่ตั้งไว้ของขนาดนี้'] : []]}
      effect="จะไม่แสดงเป็นตัวเลือกขนาดในทะเบียนสหกรณ์ที่วิเคราะห์ ข้อมูลเดิมยังคงอยู่"
      foot="ขนาดที่มีสหกรณ์หรือค่ามาตรฐานอ้างอยู่ ปิดหรือลบไม่ได้ · ฝ่ายบัญชีกำหนดจำนวนขนาดและช่วงเอง" />
  );
}
function RtStd() {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const sizes = rtSizes().filter(s => s.enabled);
  const [size, setSize] = useState(sizes[0] ? sizes[0].code : '');
  const [all, setAll] = useState(() => ivxLoad(RT_STD_KEY, []));
  const [eff, setEff] = useState(ivxToday());
  const [draft, setDraft] = useState({});
  const [err, setErr] = useState('');
  if (!sizes.length) return <div className="search-card" style={{ padding: 28 }}><div className="empty-state">— ยังไม่มีเกณฑ์ขนาดสหกรณ์ที่เปิดใช้งาน — ตั้งที่แท็บ “เกณฑ์ขนาดสหกรณ์” ก่อน —</div></div>;
  const cur = (rid) => { const rows = all.filter(r => r.sizeCode === size && r.ratioId === rid && r.from <= ivxToday()).sort((a, b) => a.from.localeCompare(b.from)); return rows.length ? rows[rows.length - 1] : null; };
  const val = (rid, f) => { const d = draft[rid]; if (d && d[f] !== undefined) return d[f]; const c = cur(rid); return c && !ivxIsBlank(c[f]) ? c[f] : ''; };
  const setD = (rid, f, v) => { setDraft(s => ({ ...s, [rid]: { ...(s[rid] || {}), [f]: v } })); setErr(''); };
  const changed = Object.keys(draft).filter(rid => ['standard', 'devLow', 'devHigh'].some(f => draft[rid][f] !== undefined && String(draft[rid][f]) !== String((cur(rid) || {})[f] ?? '')));
  const save = () => {
    if (!eff) return setErr('กรุณาระบุวันที่เริ่มใช้');
    if (!changed.length) return setErr('ยังไม่มีค่าที่เปลี่ยน');
    for (const rid of changed) for (const f of ['standard', 'devLow', 'devHigh']) { const v = val(rid, f); if (!ivxIsBlank(v) && (isNaN(Number(v)) || (f !== 'standard' && Number(v) < 0))) return setErr('อัตรา ' + rid + ': ค่า' + (f === 'standard' ? 'มาตรฐาน' : 'เบี่ยงเบน') + 'ไม่ถูกต้อง (เบี่ยงเบนต้องไม่ติดลบ)'); }
    const rows = changed.map(rid => ({ id: ivxUid('STD'), sizeCode: size, ratioId: rid, standard: val(rid, 'standard') === '' ? '' : Number(val(rid, 'standard')), devLow: val(rid, 'devLow') === '' ? '' : Number(val(rid, 'devLow')), devHigh: val(rid, 'devHigh') === '' ? '' : Number(val(rid, 'devHigh')), from: eff, by: IVX_USER }));
    const n = [...all, ...rows]; setAll(n); ivxSave(RT_STD_KEY, n); setDraft({});
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ค่ามาตรฐานอัตราส่วน', target: size, summary: 'ตั้ง/แก้ค่ามาตรฐาน ' + rows.length + ' อัตรา เริ่มใช้ ' + eff });
    ivSuccess('บันทึกค่ามาตรฐานเรียบร้อยแล้ว', 'เริ่มใช้ ' + ivxDate(eff) + ' — การวิเคราะห์ครั้งต่อไปใช้ค่าใหม่ ผลที่บันทึกไว้แล้วไม่เปลี่ยน');
  };
  const hist = all.filter(r => r.sizeCode === size).sort((a, b) => b.from.localeCompare(a.from));
  return (
    <>
      <IvSection icon="shares" title="ค่ามาตรฐานต่ออัตราส่วนต่อขนาด" right={<button type="button" className="btn primary sm" onClick={save}><Icon name="check" /> บันทึกค่า</button>}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: 12, padding: 4, alignItems: 'end' }}>
          <IvField label="ขนาดสหกรณ์"><select className="cfg-input" value={size} onChange={(e) => { setSize(e.target.value); setDraft({}); }}>{sizes.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}</select></IvField>
          <IvField label="วันที่เริ่มใช้ค่าใหม่" required><ThaiDateField value={eff} onChange={setEff} /></IvField>
          <div className="muted" style={{ fontSize: 12 }}>แก้ได้เฉพาะแถวที่ต้องการ — บันทึกแล้วเป็นค่าใหม่ตั้งแต่วันที่เริ่มใช้ ค่าเดิมเก็บเป็นประวัติ · สถานะ: ผลต่าง &lt; −(เบี่ยงเบนต่ำ) = ต่ำกว่าเกณฑ์ · &gt; +(เบี่ยงเบนสูง) = สูงกว่าเกณฑ์ · อื่น ๆ = อยู่ในช่วง (ไม่ตัดสินดี/ไม่ดี)</div>
        </div>
        {err && <div className="dep-error" style={{ margin: '6px 4px' }}><Icon name="info" size={13} /> {err}</div>}
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 820 }}>
          <thead><tr><th style={{ width: 60 }}>อัตรา</th><th>ชื่ออัตราส่วน</th><th className="center" style={{ width: 70 }}>หน่วย</th><th className="right" style={{ width: 130 }}>ค่ามาตรฐาน</th><th className="right" style={{ width: 130 }}>เบี่ยงเบนต่ำกว่าได้ถึง</th><th className="right" style={{ width: 130 }}>เบี่ยงเบนมากกว่าได้ถึง</th><th style={{ width: 110 }}>เริ่มใช้</th></tr></thead>
          <tbody>{window.IVX_RATIO_GROUPS.map((gn, gi) => (
            <React.Fragment key={gi}><tr><td colSpan="7" style={{ fontWeight: 600, background: 'rgba(0,0,0,.04)' }}>{gn}</td></tr>
              {window.IVX_RATIOS.filter(r => r.g === gi).map(r => (
                <tr key={r.id} style={changed.includes(r.id) ? { background: 'rgba(255,193,7,.12)' } : undefined}><td className="mono">{r.id}</td><td>{r.name}</td><td className="center">{r.unit}</td>
                  {['standard', 'devLow', 'devHigh'].map(f => <td key={f}><input className="cfg-input mono" type="number" step="0.01" style={{ textAlign: 'right' }} placeholder="ไม่ตั้ง" min={f === 'standard' ? undefined : 0} value={val(r.id, f)} onChange={(e) => setD(r.id, f, e.target.value)} /></td>)}
                  <td style={{ fontSize: 12 }}>{cur(r.id) ? ivxDate(cur(r.id).from) : <span className="muted">—</span>}</td></tr>))}</React.Fragment>))}</tbody>
        </table></div></div>
      </IvSection>
      <IvSection icon="shares" title="ประวัติการเปลี่ยนค่า" count={hist.length}>
        <div className="table-wrap"><div className="table-scroll" style={{ maxHeight: 260 }}><table className="tbl"><thead><tr><th>เริ่มใช้</th><th>อัตรา</th><th className="right">ค่ามาตรฐาน</th><th className="right">เบี่ยงเบนต่ำ</th><th className="right">เบี่ยงเบนสูง</th><th>ผู้ตั้ง</th></tr></thead>
          <tbody>{hist.map(h => <tr key={h.id}><td>{ivxDate(h.from)}</td><td className="mono">{h.ratioId}</td><td className="right mono">{ivxIsBlank(h.standard) ? '—' : h.standard}</td><td className="right mono">{ivxIsBlank(h.devLow) ? '—' : h.devLow}</td><td className="right mono">{ivxIsBlank(h.devHigh) ? '—' : h.devHigh}</td><td style={{ fontSize: 12 }}>{h.by}</td></tr>)}
            {hist.length === 0 && <tr><td colSpan="6" className="empty-state" style={{ padding: 20 }}>— ยังไม่เคยตั้งค่ามาตรฐานของขนาดนี้ —</td></tr>}</tbody></table></div></div>
      </IvSection>
    </>
  );
}

window.IvRtResultTable = RtResultTable;
window.ivxRtRuns = rtRuns; window.ivxRtCoops = rtCoops; window.ivxRtStatus = rtStatus;
Object.assign(window, { IvRatioCoopPage, IvRatioAnalysisPage, IvRatioStdPage });
})();
