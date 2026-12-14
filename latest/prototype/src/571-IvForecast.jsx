// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ประมาณการรับ–จ่าย / กำไรสุทธิ / ดอกเบี้ยรับบัญชีธนาคาร (TOR ข้อ 5 · ลำดับ 10)
//  ตาราง A รายได้แยกตามที่มา · ตาราง B ค่าใช้จ่ายแยกตามหมวดงบประมาณรายจ่าย · ตาราง C สรุปกำไรสุทธิรายเดือน
//  ตัวเลข “จริง” และงบประมาณเป็นข้อมูลตัวอย่าง — ของจริงอ่านจากระบบบัญชี (รอเชื่อมต่อ) · แบบมาตรฐานทีม รอฝ่ายบัญชียืนยัน
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo } = React;

const FC_EXP = [
  { code: 'EXP-01', name: 'หมวดเงินเดือนและสวัสดิการ (ตัวอย่าง)', base: 14500000 },
  { code: 'EXP-02', name: 'หมวดค่าใช้สอย (ตัวอย่าง)', base: 6200000 },
  { code: 'EXP-03', name: 'หมวดค่าเสื่อมราคา (ตัวอย่าง)', base: 2100000 },
  { code: 'EXP-04', name: 'หมวดค่าใช้จ่ายอื่น (ตัวอย่าง)', base: 3800000 },
];
const fcHash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
// จริงรายเดือนตัวอย่าง (แกว่งเล็กน้อย) — deterministic
const fcActual = (code, base, i) => Math.round(base * (0.96 + ((fcHash(code) + i * 37) % 9) / 100));
const fcBase = (code) => 12000000 + (fcHash(code) % 20) * 1000000;
// ผลตอบแทนการลงทุนที่ระบบลงทุนรู้ล่วงหน้า (2 ฐาน: เลือกฐานเดียวต่อชุด เพื่อไม่นับซ้ำ)
const fcInvBase = (kind, i) => kind === 'CASH' ? [4800000, 5250000, 3900000, 6100000, 4700000, 5400000, 4300000, 5900000, 4600000, 5100000, 4400000, 6200000][i % 12]
                                               : [4950000, 4950000, 4950000, 5100000, 5100000, 5100000, 5250000, 5250000, 5250000, 5300000, 5300000, 5300000][i % 12];
const FC_YEARS = [2569, 2570];
const FC_REPORT_ROWS = [
  { n: 'ดอกเบี้ยรับเงินให้กู้', cur: 20000000, prev: 19200000, ly: 18000000 }, { n: 'ผลตอบแทนการลงทุน', cur: 5400000, prev: 4700000, ly: 4100000 },
  { n: 'รายได้อื่น', cur: 900000, prev: 1100000, ly: 700000 }, { n: 'ค่าใช้จ่ายดำเนินงาน', cur: 9200000, prev: 9500000, ly: 8800000 },
  { n: 'กำไรสุทธิ', cur: 17100000, prev: 15500000, ly: 14000000 },
];
const FC_BS_ROWS = [
  { n: 'สินทรัพย์รวม', cur: 5000000000, prev: 4950000000 }, { n: 'หนี้สินรวม', cur: 4000000000, prev: 3960000000 }, { n: 'ทุนของสหกรณ์', cur: 1000000000, prev: 990000000 },
  { n: 'รายได้รวม', cur: 400000000, prev: 380000000 }, { n: 'ค่าใช้จ่ายรวม', cur: 300000000, prev: 292000000 }, { n: 'กำไรสุทธิ', cur: 100000000, prev: 88000000 },
];
const fcPct = (cur, prev) => (!prev ? null : ivxRound((cur - prev) / Math.abs(prev) * 100, 2));

function IvForecastPage({ onToast }) {
  const [tab, setTab] = useState('plan');
  return (
    <div data-screen-label="หน้าประมาณการรับ-จ่ายและกำไรสุทธิ">
      <IvxHeader title="ประมาณการรับ–จ่ายและกำไรสุทธิ" sub="ประมาณการรายได้และค่าใช้จ่ายตั้งแต่เดือนปัจจุบันถึงสิ้นปีบัญชี แยกตามที่มาของรายได้และหมวดค่าใช้จ่าย พร้อมกำไรสุทธิและดอกเบี้ยรับบัญชีธนาคาร" />
      <IvxDraftNote text="แบบร่างของทีมวิเคราะห์ รอฝ่ายบัญชียืนยัน · ตัวเลขจริงและงบประมาณในหน้านี้เป็นข้อมูลตัวอย่าง (ของจริงจะอ่านจากระบบบัญชี) · ห้ามนำผลไปเสนอคณะกรรมการเป็นตัวเลขทางการ" />
      <IvxTabs value={tab} onChange={setTab} tabs={[{ k: 'plan', l: 'ประมาณการรายได้-ค่าใช้จ่าย-กำไรสุทธิ' }, { k: 'bank', l: 'ดอกเบี้ยรับบัญชีเงินฝากธนาคาร' }, { k: 'analysis', l: 'รายงานวิเคราะห์ข้อมูล/งบการเงิน' }]} />
      {tab === 'plan' && <FcPlan />}{tab === 'bank' && <FcBank />}{tab === 'analysis' && <FcAnalysis />}
    </div>
  );
}

function FcPlan() {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const startM = Number((ivxLoad('invest_cfg_system', () => ({})) || {}).fiscalMonth) || 1;
  const curMonth = Number(ivxToday().slice(5, 7));
  const defIdx = ((curMonth - startM + 12) % 12) + 1;           // เดือนที่ประมวลผล (ลำดับในปีบัญชี 1–12)
  const [p, setP] = useState({ name: 'ชุดประมาณการ ' + ivxToday().slice(0, 7), year: 2569, proc: defIdx, expMethod: 'AVG', invBase: 'CASH' });
  const [ov, setOv] = useState({});          // { rowCode: { monthIdx: value } }
  const [saved, setSaved] = useState(() => ivxLoad('invest_forecasts', []));
  const [err, setErr] = useState('');
  const labels = Array.from({ length: 12 }, (_, i) => IVX_MON_SHORT[(startM - 1 + i) % 12]);
  const incomeGroups = ivxLoad('invest_acct_groups', () => window.ivxLoadAcctGroups ? window.ivxLoadAcctGroups() : []).filter(g => g.type === 'INCOME' && g.enabled);
  const nAct = Number(p.proc) - 1, remain = 12 - nAct;

  const build = (code, base, budget, isInc, isInv) => {
    const act = Array.from({ length: nAct }, (_, i) => fcActual(code, base, i));
    const actSum = act.reduce((s, v) => s + v, 0);
    const avg = nAct ? actSum / nAct : base;
    const def = (i) => {
      if (isInv) return fcInvBase(p.invBase, i);
      if (!isInc && p.expMethod === 'BUDGET') return remain ? Math.max(0, (budget - actSum) / remain) : 0;
      return avg;
    };
    const cells = Array.from({ length: 12 }, (_, i) => i < nAct ? { v: act[i], act: true } : { v: ov[code] && ov[code][i] != null && ov[code][i] !== '' ? Number(ov[code][i]) : def(i), act: false, manual: !!(ov[code] && ov[code][i] != null && ov[code][i] !== '') });
    const forecastSum = cells.filter(c => !c.act).reduce((s, c) => s + c.v, 0);
    return { code, cells, actSum, forecastSum, total: actSum + forecastSum, budget };
  };
  const inc = incomeGroups.map(g => { const base = fcBase(g.code); return { ...build(g.code, base, Math.round(base * 12 * 1.03), true, g.code === 'INC-03'), name: g.name }; });
  const exp = FC_EXP.map(e => ({ ...build(e.code, e.base, Math.round(e.base * 12 * 1.02), false, false), name: e.name }));
  const sumM = (arr, i) => arr.reduce((s, r) => s + r.cells[i].v, 0);
  const rev = Array.from({ length: 12 }, (_, i) => sumM(inc, i)), cost = Array.from({ length: 12 }, (_, i) => sumM(exp, i));
  let cum = 0; const net = rev.map((r, i) => { const n = r - cost[i]; cum += n; return { n, cum, margin: r ? n / r * 100 : null }; });
  const setCell = (code, i, v) => { setOv(o => ({ ...o, [code]: { ...(o[code] || {}), [i]: v } })); setErr(''); };

  // รอบ 13 (BR-INV-089 · 090): รายการทยอยคืนเงินต้นที่ถือครองอยู่ — ประมาณการรับรายเดือนจากตารางรับผลตอบแทน
  //  เงินต้นรายงวด = เงินสดรับ (ไม่ใช่รายได้) · ดอกเบี้ย = คิดจากต้นคงเหลือ (เป็นรายได้ผลตอบแทนการลงทุน) · งวดที่รับบางส่วนนับเฉพาะยอดที่ยังไม่รับ · งวดที่ปิดพร้อมไถ่ถอน/ขายไม่นับ
  const instPorts = (window.ivLoadPort && window.ivIsInstallment ? window.ivLoadPort() : []).filter(x => window.ivIsInstallment(x) && x.status === 'active');
  const allRets = window.ivLoadReturns ? window.ivLoadReturns() : [];
  const mKey = (i) => { const m0 = startM - 1 + i; return (Number(p.year) - 543 + Math.floor(m0 / 12)) + '-' + String(m0 % 12 + 1).padStart(2, '0'); };   // เดือนปฏิทินของช่องเดือนที่ i ในปีบัญชี (ถือปีบัญชีตามปี พ.ศ. ที่เลือก)
  const leftOf = (r) => r.status === 'partial' ? Math.max(0, Number(r.expect || 0) - Number(r.actual || 0)) : Number(r.expect || 0);
  const instPlan = instPorts.map(x => {
    const rs = allRets.filter(r => r.invId === x.id && r.status !== 'received' && r.status !== 'cancelled' && !(r.status === 'partial' && r.restClosed));
    const by = (isPrin) => Array.from({ length: 12 }, (_, i) => rs.filter(r => (r.type === window.IV_PRIN) === isPrin && (r.dueDate || '').slice(0, 7) === mKey(i)).reduce((s, r) => s + leftOf(r), 0));
    return { id: x.id, name: x.securityName, balance: window.ivPrincipalState(x, allRets).balance, prin: by(true), intr: by(false) };
  });

  const save = () => {
    if (!p.name.trim()) return setErr('กรุณาระบุชื่อชุดประมาณการ');
    const rec = { id: ivxUid('FCS'), name: p.name.trim(), params: p, ov, groupCodes: inc.map(r => r.code), by: IVX_USER, at: ivxToday(), netYear: net[11].cum };
    const n = [rec, ...saved]; setSaved(n); ivxSave('invest_forecasts', n);
    audit.log({ action: 'create', module: 'การเงินการลงทุน — ประมาณการ', target: rec.name, summary: 'บันทึกชุดประมาณการ' });
    ivSuccess('บันทึกข้อมูลเรียบร้อยแล้ว', 'บันทึกชุดประมาณการ “' + rec.name + '” (ไม่เขียนทับชุดเดิม)');
  };
  const num = (v) => ivxMoney(v, 0);
  const th = { fontSize: 11.5 };
  const Cell = (row, c, i) => c.act
    ? <td key={i} className="right mono" style={{ background: 'rgba(0,0,0,.035)' }}>{num(c.v)}</td>
    : <td key={i} style={{ padding: 2, minWidth: 92 }}><input className="cfg-input mono" type="number" style={{ textAlign: 'right', width: 92, background: c.manual ? 'rgba(255,193,7,.18)' : undefined }} title={c.manual ? 'ปรับด้วยตนเอง' : 'ค่าประมาณการ'} value={c.manual ? ov[row.code][i] : Math.round(c.v)} onChange={(e) => setCell(row.code, i, e.target.value)} /></td>;

  return (
    <>
      <IvSection icon="shares" title="พารามิเตอร์" right={<button type="button" className="btn primary sm" onClick={save}><Icon name="check" /> บันทึกชุดประมาณการ</button>}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.2fr 1.4fr 1.6fr', gap: 12, padding: 4 }}>
          <IvField label="ชื่อชุดประมาณการ" required><input className="cfg-input" value={p.name} onChange={(e) => { setP({ ...p, name: e.target.value }); setErr(''); }} /></IvField>
          <IvField label="ปีบัญชี (พ.ศ.)"><select className="cfg-input" value={p.year} onChange={(e) => setP({ ...p, year: e.target.value })}>{FC_YEARS.map(y => <option key={y} value={y}>{y}</option>)}</select></IvField>
          <IvField label="เดือนที่ประมวลผล" hint="เดือนก่อนหน้า = ตัวเลขจริง">
            <select className="cfg-input" value={p.proc} onChange={(e) => setP({ ...p, proc: Number(e.target.value) })}>{labels.map((l, i) => <option key={i} value={i + 1}>{l} (เดือนที่ {i + 1})</option>)}</select></IvField>
          <IvField label="วิธีประมาณการค่าใช้จ่าย"><select className="cfg-input" value={p.expMethod} onChange={(e) => setP({ ...p, expMethod: e.target.value })}><option value="AVG">ค่าเฉลี่ยรายเดือนของจริง</option><option value="BUDGET">งบประมาณคงเหลือ ÷ เดือนที่เหลือ</option></select></IvField>
          <IvField label="ฐานประมาณการผลตอบแทนการลงทุน" hint="เลือกฐานเดียวต่อชุด ไม่รวมสองฐาน (กันนับรายได้ซ้ำ)"><select className="cfg-input" value={p.invBase} onChange={(e) => setP({ ...p, invBase: e.target.value })}><option value="CASH">เงินสดรับตามงวด</option><option value="ACCRUAL">ดอกเบี้ยค้างรับที่เกิดในเดือน</option></select></IvField>
        </div>
        {err && <div className="dep-error" style={{ margin: '8px 4px 0' }}><Icon name="info" size={13} /> {err}</div>}
      </IvSection>

      <IvSection icon="shares" title="ตาราง A — ประมาณการรายได้แยกตามที่มา (บาท)" count={inc.length + ' ที่มา'}>
        {inc.length === 0 && <div className="empty-state" style={{ padding: 24 }}>— ยังไม่มีกลุ่มรหัสบัญชีชนิด “รายได้” — ตั้งที่เมนูกลุ่มรหัสบัญชีสำหรับ Cash Flow และประมาณการ —</div>}
        {inc.length > 0 && <FcTable rows={inc} labels={labels} nAct={nAct} Cell={Cell} th={th} kind="inc" remain={remain} num={num} />}
        <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>ช่องสีเทา = จริงสะสม · ช่องกรอกได้ = ประมาณการ (ช่องสีเหลือง = ปรับด้วยตนเอง ถือเป็นค่าที่ใช้) · “ที่ต้องทำเพิ่ม” = งบรายได้ปี − (จริง + ประมาณการเดือนที่เหลือ) ถ้าเกินงบแสดง 0 และบอกส่วนเกิน</div>
      </IvSection>

      <IvSection icon="shares" title="รายการทยอยคืนเงินต้น — ประมาณการรับรายเดือน (บาท)" count={instPlan.length + ' รายการ'}>
        {instPlan.length === 0 && <div className="empty-state" style={{ padding: 24 }}>— ไม่มีรายการทยอยคืนเงินต้นที่ถือครองอยู่ —</div>}
        {instPlan.length > 0 && (
          <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1500 }}>
            <thead><tr><th style={{ minWidth: 240 }}>รายการลงทุน / ส่วนที่รับ</th>{labels.map((l, i) => <th key={i} className="right" style={th}>{l}{i < nAct ? ' (จริง)' : ''}</th>)}<th className="right" style={{ width: 120 }}>รวม 12 เดือน</th></tr></thead>
            <tbody>
              {instPlan.map(r => (
                <React.Fragment key={r.id}>
                  <tr><td>{r.name}<div className="mono muted" style={{ fontSize: 11 }}>{r.id} · ต้นคงเหลือ {ivxMoney(r.balance, 2)}</div>เงินต้นรับตามงวด (เงินสดรับ · ไม่ใช่รายได้)</td>
                    {r.prin.map((v, i) => <td key={i} className="right mono">{v ? num(v) : <span className="muted">—</span>}</td>)}<td className="right mono"><b>{num(r.prin.reduce((s, v) => s + v, 0))}</b></td></tr>
                  <tr><td style={{ paddingLeft: 24 }}>ดอกเบี้ยรับ (คิดจากต้นคงเหลือ)</td>
                    {r.intr.map((v, i) => <td key={i} className="right mono">{v ? num(v) : <span className="muted">—</span>}</td>)}<td className="right mono"><b>{num(r.intr.reduce((s, v) => s + v, 0))}</b></td></tr>
                </React.Fragment>
              ))}
              <tr style={{ fontWeight: 600 }}><td>รวมเงินต้นรับ</td>{labels.map((l, i) => <td key={i} className="right mono">{num(instPlan.reduce((s, r) => s + r.prin[i], 0))}</td>)}<td className="right mono">{num(instPlan.reduce((s, r) => s + r.prin.reduce((a, v) => a + v, 0), 0))}</td></tr>
              <tr style={{ fontWeight: 600 }}><td>รวมดอกเบี้ยรับ</td>{labels.map((l, i) => <td key={i} className="right mono">{num(instPlan.reduce((s, r) => s + r.intr[i], 0))}</td>)}<td className="right mono">{num(instPlan.reduce((s, r) => s + r.intr.reduce((a, v) => a + v, 0), 0))}</td></tr>
            </tbody>
          </table></div></div>
        )}
        <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>อ่านจากตารางรับผลตอบแทนของรายการลงทุน · เงินต้นที่ทยอยคืนเป็นเงินสดรับ ไม่นับเป็นรายได้ในตาราง A · ดอกเบี้ยของรายการเหล่านี้คิดจากต้นคงเหลือและเป็นส่วนหนึ่งของผลตอบแทนการลงทุน (แถวผลตอบแทนการลงทุนในตาราง A ของต้นแบบนี้ใช้ตัวเลขตัวอย่าง จึงแสดงส่วนนี้แยกให้ดู) · งวดที่รับบางส่วนนับเฉพาะยอดที่ยังไม่รับ</div>
      </IvSection>

      <IvSection icon="shares" title="ตาราง B — ประมาณการค่าใช้จ่ายแยกตามหมวดงบประมาณรายจ่าย (บาท)" count={exp.length + ' หมวด'}>
        <FcTable rows={exp} labels={labels} nAct={nAct} Cell={Cell} th={th} kind="exp" remain={remain} num={num} />
        <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>หมวดค่าใช้จ่ายดึงจากงานงบประมาณของระบบบัญชี (ตัวอย่าง) · “เหลืองบ” = งบ − (จริง + ประมาณการ)</div>
      </IvSection>

      <IvSection icon="shares" title="ตาราง C — สรุปกำไรสุทธิรายเดือน (บาท)">
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1100 }}>
          <thead><tr><th style={{ width: 170 }}>รายการ</th>{labels.map((l, i) => <th key={i} className="right" style={th}>{l}{i < nAct ? ' (จริง)' : ''}</th>)}</tr></thead>
          <tbody>
            <tr><td>รายได้รวม</td>{rev.map((v, i) => <td key={i} className="right mono">{num(v)}</td>)}</tr>
            <tr><td>ค่าใช้จ่ายรวม</td>{cost.map((v, i) => <td key={i} className="right mono">{num(v)}</td>)}</tr>
            <tr style={{ fontWeight: 600 }}><td>กำไรสุทธิ</td>{net.map((x, i) => <td key={i} className="right mono" style={{ color: x.n < 0 ? 'var(--danger)' : undefined }}>{num(x.n)}</td>)}</tr>
            <tr><td>กำไรสุทธิสะสม</td>{net.map((x, i) => <td key={i} className="right mono">{num(x.cum)}</td>)}</tr>
            <tr><td>อัตรากำไรสุทธิ (%)</td>{net.map((x, i) => <td key={i} className="right mono">{x.margin == null ? <span className="muted">คำนวณไม่ได้</span> : ivxMoney(x.margin, 2)}</td>)}</tr>
          </tbody>
        </table></div></div>
      </IvSection>

      {saved.length > 0 && (
        <IvSection icon="shares" title="ชุดประมาณการที่บันทึกไว้" count={saved.length}>
          <div className="table-wrap"><div className="table-scroll"><table className="tbl"><thead><tr><th>ชื่อชุด</th><th>เดือนที่ประมวลผล</th><th className="right">กำไรสุทธิสะสมสิ้นปีที่คาด</th><th>บันทึกโดย</th><th className="center" style={{ width: 120 }}>จัดการ</th></tr></thead>
            <tbody>{saved.map(s => <tr key={s.id}><td>{s.name}</td><td>{labels[s.params.proc - 1]} · {s.params.year}</td><td className="right mono">{num(s.netYear)}</td><td style={{ fontSize: 12 }}>{s.by} · {ivxDate(s.at)}</td>
              <td className="center"><IvRowViewBtn onClick={() => { setP(s.params); setOv(s.ov || {}); }} /></td></tr>)}</tbody></table></div></div>
        </IvSection>
      )}
    </>
  );
}

function FcTable({ rows, labels, nAct, Cell, th, kind, remain, num }) {
  const isInc = kind === 'inc';
  return (
    <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1750 }}>
      <thead><tr><th style={{ minWidth: 200 }}>{isInc ? 'ที่มาของรายได้' : 'หมวดค่าใช้จ่าย'}</th>
        {labels.map((l, i) => <th key={i} className="right" style={th}>{l}{i < nAct ? ' (จริง)' : ''}</th>)}
        <th className="right" style={{ width: 120 }}>รวมปีที่คาด</th><th className="right" style={{ width: 120 }}>{isInc ? 'งบประมาณรายได้ปี' : 'งบประมาณรายจ่ายปี'}</th>
        <th className="right" style={{ width: 130 }}>{isInc ? 'ที่ต้องทำเพิ่ม' : 'เหลืองบ'}</th>{isInc && <th className="right" style={{ width: 120 }}>ต่อเดือนที่เหลือ</th>}</tr></thead>
      <tbody>
        {rows.map(r => {
          const diff = r.budget - r.total;
          return (
            <tr key={r.code}><td>{r.name}<div className="mono muted" style={{ fontSize: 11 }}>{r.code}</div></td>
              {r.cells.map((c, i) => Cell(r, c, i))}
              <td className="right mono"><b>{num(r.total)}</b></td><td className="right mono">{num(r.budget)}</td>
              <td className="right mono" style={{ color: diff < 0 ? 'var(--danger)' : undefined }}>{isInc ? (diff > 0 ? num(diff) : diff === 0 ? '0' : <>0 <span className="muted" style={{ fontSize: 11 }}>(เกินงบ {num(-diff)})</span></>) : (diff >= 0 ? num(diff) : <>{num(diff)} <span style={{ fontSize: 11 }}>(เกินงบ)</span></>)}</td>
              {isInc && <td className="right mono">{remain && diff > 0 ? num(diff / remain) : <span className="muted">—</span>}</td>}
            </tr>);
        })}
        <tr style={{ fontWeight: 600 }}><td>รวม</td>{labels.map((l, i) => <td key={i} className="right mono">{num(rows.reduce((s, r) => s + r.cells[i].v, 0))}</td>)}
          <td className="right mono">{num(rows.reduce((s, r) => s + r.total, 0))}</td><td className="right mono">{num(rows.reduce((s, r) => s + r.budget, 0))}</td><td colSpan={isInc ? 2 : 1} /></tr>
      </tbody>
    </table></div></div>
  );
}

// CALC-834 ดอกเบี้ยรับบัญชีเงินฝากธนาคาร (เฉพาะบัญชีที่ลงทุนในธนาคาร) · CALC-860 เปลี่ยนตัวแปรอัตรา
const FC_BANK = [
  { id: 'INV-2570-0010', bank: 'ธนาคารตัวอย่าง ก (ออมทรัพย์)', balance: 10000000, rate: 1.0 },
  { id: 'INV-2570-0011', bank: 'ธนาคารตัวอย่าง ข (ออมทรัพย์พิเศษ)', balance: 25000000, rate: 1.5 },
  { id: 'INV-2570-0012', bank: 'ธนาคารตัวอย่าง ค (กระแสรายวัน)', balance: 4000000, rate: 0.25 },
];
function FcBank() {
  const dayBase = Number((ivxLoad('invest_cfg_system', () => ({})) || {}).dayBase) || 365;
  const [month, setMonth] = useState('2026-07');
  const [delta, setDelta] = useState('');
  const days = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
  const d = ivxIsBlank(delta) ? 0 : Number(delta);
  const rows = FC_BANK.map(b => { const a = ivxRound(b.balance * b.rate / 100 * days / dayBase, 2); const nr = Math.max(0, b.rate - d); const s = ivxRound(b.balance * nr / 100 * days / dayBase, 2); return { ...b, a, nr, s }; });
  const ta = rows.reduce((s, r) => s + r.a, 0), ts = rows.reduce((s, r) => s + r.s, 0);
  return (
    <IvSection icon="shares" title="ดอกเบี้ยรับบัญชีเงินฝากธนาคาร (เฉพาะบัญชีที่ลงทุนในธนาคาร)">
      <div style={{ display: 'grid', gridTemplateColumns: '220px 240px 1fr', gap: 12, padding: 4, alignItems: 'end' }}>
        <IvField label="เดือนที่คำนวณ"><select className="cfg-input" value={month} onChange={(e) => setMonth(e.target.value)}>{['2026-06', '2026-07', '2026-08', '2026-09'].map(m => <option key={m} value={m}>{IVX_MONTHS[Number(m.slice(5)) - 1]} {Number(m.slice(0, 4)) + 543} ({new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 0).getDate()} วัน)</option>)}</select></IvField>
        <IvField label="ตัวแปรสถานการณ์: อัตราลดลง (จุดร้อยละ)" hint="ไม่แก้ข้อมูลจริง · เว้นว่าง = ไม่ใช้"><input className="cfg-input mono" type="number" min="0" step="0.05" style={{ textAlign: 'right' }} value={delta} placeholder="เช่น 0.25" onChange={(e) => setDelta(e.target.value)} /></IvField>
        <div className="muted" style={{ fontSize: 12 }}>สูตร: ยอดคงเหลือ × อัตรา ÷ 100 × จำนวนวัน ÷ {dayBase} (ปัด 2 ตำแหน่ง) · ข้อมูลตัวอย่าง</div>
      </div>
      <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 820 }}>
        <thead><tr><th>บัญชี</th><th className="right">ยอดคงเหลือ</th><th className="right">อัตรา</th><th className="right">ดอกเบี้ยรับเดือนนี้</th>{d > 0 && <><th className="right">อัตราใหม่</th><th className="right">ดอกเบี้ยตามสถานการณ์</th><th className="right">ผลต่าง</th></>}</tr></thead>
        <tbody>
          {rows.map(r => <tr key={r.id}><td>{r.id} · {r.bank}</td><td className="right mono">{ivxMoney(r.balance)}</td><td className="right mono">{r.rate.toFixed(2)}%</td><td className="right mono">{ivxMoney(r.a)}</td>
            {d > 0 && <><td className="right mono">{r.nr.toFixed(2)}%</td><td className="right mono">{ivxMoney(r.s)}</td><td className="right mono" style={{ color: 'var(--danger)' }}>{ivxMoney(ivxRound(r.s - r.a, 2))}</td></>}</tr>)}
          <tr style={{ fontWeight: 600 }}><td>รวมดอกเบี้ยรับบัญชีเงินฝากธนาคาร</td><td /><td /><td className="right mono">{ivxMoney(ta)}</td>{d > 0 && <><td /><td className="right mono">{ivxMoney(ts)}</td><td className="right mono" style={{ color: 'var(--danger)' }}>{ivxMoney(ivxRound(ts - ta, 2))}</td></>}</tr>
        </tbody>
      </table></div></div>
    </IvSection>
  );
}

function FcAnalysis() {
  const [kind, setKind] = useState('MONTH');
  const [period, setPeriod] = useState('M');
  const [notes, setNotes] = useState({});
  const isFs = kind === 'FS';
  const rows = isFs ? FC_BS_ROWS : FC_REPORT_ROWS;
  const total = isFs ? FC_BS_ROWS[0].cur : 0;
  return (
    <IvSection icon="shares" title="รายงานวิเคราะห์ข้อมูล/งบการเงิน" right={<>
      <select className="filter-select" value={kind} onChange={(e) => setKind(e.target.value)}><option value="MONTH">วิเคราะห์ข้อมูลประจำเดือน</option><option value="YEAR">วิเคราะห์ข้อมูลประจำปี</option><option value="FS">วิเคราะห์งบการเงิน</option></select>
      {isFs && <select className="filter-select" value={period} onChange={(e) => setPeriod(e.target.value)}><option value="M">รายเดือน</option><option value="Q">รายไตรมาส</option><option value="Y">รายปี</option></select>}
    </>}>
      {isFs && <div className="dat-warn" style={{ margin: '0 0 10px' }}><Icon name="info" size={14} /><span>งบการเงินอ่านจากระบบบัญชี (อ่านอย่างเดียว) — รูปแบบงบที่ฝ่ายบัญชีใช้รอยืนยัน · ตัวเลขนี้เป็นตัวอย่าง</span></div>}
      <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 900 }}>
        <thead><tr><th>{isFs ? 'รายการงบ' : 'หัวข้อ'}</th><th className="right">{kind === 'YEAR' ? 'ปีนี้' : 'ช่วงนี้'}</th><th className="right">{kind === 'YEAR' ? 'ปีก่อน' : 'ช่วงก่อน'}</th>{!isFs && <th className="right">เดือนเดียวกันปีก่อน</th>}<th className="right">ผลต่าง</th><th className="right">ร้อยละเปลี่ยนแปลง</th>{isFs && <th className="right">สัดส่วนต่อสินทรัพย์รวม</th>}{!isFs && <th style={{ width: 240 }}>หมายเหตุ/ข้อคิดเห็น</th>}</tr></thead>
        <tbody>{rows.map(r => { const pc = fcPct(r.cur, r.prev); return (
          <tr key={r.n}><td>{r.n}</td><td className="right mono">{ivxMoney(r.cur, 0)}</td><td className="right mono">{ivxMoney(r.prev, 0)}</td>{!isFs && <td className="right mono">{ivxMoney(r.ly, 0)}</td>}
            <td className="right mono">{ivxMoney(r.cur - r.prev, 0)}</td><td className="right mono">{pc == null ? '–' : ivxMoney(pc, 2) + '%'}</td>
            {isFs && <td className="right mono">{ivxMoney(r.cur / total * 100, 2)}%</td>}
            {!isFs && <td><input className="cfg-input" value={notes[r.n] || ''} placeholder="ข้อคิดเห็น (ไม่บังคับ)" onChange={(e) => setNotes(s => ({ ...s, [r.n]: e.target.value }))} /></td>}</tr>); })}</tbody>
      </table></div></div>
      <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>ร้อยละเปลี่ยนแปลง = (ช่วงนี้ − ช่วงก่อน) ÷ |ช่วงก่อน| × 100 · ช่วงก่อน = 0 แสดง “–” · ส่งออก Excel/PDF ที่หน้ารายงานการลงทุน</div>
    </IvSection>
  );
}

Object.assign(window, { IvForecastPage });
})();
