// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › Cash Flow ตามที่สหกรณ์ต้องการ (TOR ข้อ 7 · ลำดับ 12)
//  เงินสดต้นงวด (ดึงจากระบบบัญชี) → กลุ่มแหล่งที่มา → กลุ่มแหล่งใช้ไป → กระแสเงินสดสุทธิ → เงินสดปลายงวด
//  จริงย้อนหลัง / คาดการณ์ล่วงหน้า (เปลี่ยนตัวแปรได้ ไม่แก้ข้อมูลจริง) · บันทึกชุดเป็นภาพนิ่ง · เปรียบเทียบช่วง/ย้อนหลัง
//  ยอดจากระบบบัญชีเป็นข้อมูลตัวอย่างสมมติ · แบบมาตรฐานทีม รอฝ่ายบัญชียืนยัน
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo } = React;

const CF_OPENING = 100000000;       // เงินสดและรายการเทียบเท่าต้นงวด (ตัวอย่าง — ของจริงดึงจากระบบบัญชี)
const cfHash = (s) => { let h = 11; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) % 10007; return h; };
const cfBase = (code) => 8000000 + (cfHash(code) % 12) * 5000000;
const cfDemo = (code, abs, salt) => Math.round(cfBase(code) * (0.92 + ((cfHash(code) + abs * 53 + (salt || 0) * 17) % 17) / 100));
const cfAbs = (y, m) => y * 12 + (m - 1);
const cfLabel = (abs) => IVX_MON_SHORT[abs % 12] + ' ' + String((Math.floor(abs / 12) + 543) % 100);
const cfPct = (d, b) => (!b ? null : ivxRound(d / Math.abs(b) * 100, 2));
const CF_VAR_KINDS = [{ v: 'PCT', l: 'ปรับ ± ร้อยละ' }];

function IvCashflowCoopPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const groups = ivxLoad('invest_acct_groups', () => window.ivxLoadAcctGroups ? window.ivxLoadAcctGroups() : []).filter(g => g.enabled && (g.type === 'SOURCE' || g.type === 'USE'));
  const [p, setP] = useState({ year: 2026, month: 7, months: 6, kind: 'FORECAST', withInv: false, base: 'LASTYEAR', baseSet: '' });
  const [vars, setVars] = useState([]);
  const [saved, setSaved] = useState(() => ivxLoad('invest_cashflow_sets', []));
  const [viewSet, setViewSet] = useState(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const plan = ivxLoad('invest_plan_to_cf', () => null);
  const [usePlan, setUsePlan] = useState(true);
  const setK = (k, v) => { setP(s => ({ ...s, [k]: v })); setErr(''); };

  const live = useMemo(() => {
    const n = Math.max(1, Math.min(12, Number(p.months) || 1));
    const start = cfAbs(Number(p.year), Number(p.month));
    const absList = Array.from({ length: n }, (_, i) => start + i);
    const amt = (g, abs) => {
      let v;
      if (p.kind === 'ACTUAL') v = cfDemo(g.code, abs, 0);
      else { v = Math.round([1, 2, 3].reduce((s, k) => s + cfDemo(g.code, start - k, 0), 0) / 3); vars.filter(x => x.group === g.code && !ivxIsBlank(x.value)).forEach(x => { v = v * (1 + Number(x.value) / 100); }); v = Math.round(v); }
      return v;
    };
    const rows = groups.map(g => ({ code: g.code, name: g.name, type: g.type, vals: absList.map(a => amt(g, a)) }));
    // รอบ 13 (BR-INV-089 · 090): รายการทยอยคืนเงินต้นที่ถือครองอยู่ — งวดเงินต้นที่รอรับนับเป็นเงินรับตามเดือน (งวดที่รับบางส่วนนับเฉพาะยอดที่ยังไม่รับ · งวดที่ปิดพร้อมไถ่ถอน/ขายไม่นับ)
    //  ดอกเบี้ยคิดจากต้นคงเหลือ (อ่านจากตารางรับ) · ไม่นับก้อนเงินต้นตอนครบกำหนดซ้ำ — แถว "ต้นเงินครบกำหนด" ด้านล่างไม่รวมรายการทยอยคืนต้น
    const instIds = new Set((window.ivLoadPort && window.ivIsInstallment ? window.ivLoadPort() : []).filter(x => window.ivIsInstallment(x) && x.status === 'active').map(x => x.id));
    const instPend = (window.ivLoadReturns ? window.ivLoadReturns() : []).filter(r => instIds.has(r.invId) && r.status !== 'received' && r.status !== 'cancelled' && !(r.status === 'partial' && r.restClosed));
    const mKey = (a) => Math.floor(a / 12) + '-' + String(a % 12 + 1).padStart(2, '0');
    const instSum = (isPrin, a) => instPend.filter(r => (r.type === window.IV_PRIN) === isPrin && (r.dueDate || '').slice(0, 7) === mKey(a))
      .reduce((s, r) => s + (r.status === 'partial' ? Math.max(0, Number(r.expect || 0) - Number(r.actual || 0)) : Number(r.expect || 0)), 0);
    const invRows = [
      { key: 'mat', name: 'ต้นเงินครบกำหนด (ระบบลงทุน · ไม่รวมรายการทยอยคืนต้น)', side: 'SOURCE', vals: absList.map((a, i) => (a % 12 === 8 || a % 12 === 2) ? 30000000 : 0) },
      { key: 'prin', name: 'เงินต้นทยอยคืนรายงวด (รายการทยอยคืนต้น)', side: 'SOURCE', vals: absList.map(a => instSum(true, a)) },
      { key: 'iint', name: 'ดอกเบี้ยรายการทยอยคืนต้น (คิดจากต้นคงเหลือ)', side: 'SOURCE', vals: absList.map(a => instSum(false, a)) },
      { key: 'ret', name: 'ดอกเบี้ย/ปันผลที่คาดรับ (งวดรอรับ)', side: 'SOURCE', vals: absList.map((a, i) => 4500000 + ((a * 7) % 5) * 150000 + (usePlan && plan ? ((plan.rows.find(r => ((plan.startMonth - 1 + r.m - 1) % 12) === a % 12) || {}).got || 0) : 0)) },
      { key: 'new', name: 'แผนลงทุนใหม่' + (usePlan && plan ? ' (จากแผน ' + plan.planName + ')' : ' (ไม่มีแผน)'), side: 'USE', vals: absList.map(a => (usePlan && plan && (plan.startMonth - 1) === a % 12) ? plan.principal : 0) },
    ];
    return { n, start, absList, rows, invRows };
  }, [p, vars, groups.length, usePlan]);

  const view = viewSet || { ...live, kind: p.kind, opening: CF_OPENING, withInv: p.withInv };
  const calc = (v) => {
    const n = v.absList.length, src = Array(n).fill(0), use = Array(n).fill(0);
    v.rows.forEach(r => r.vals.forEach((x, i) => { if (r.type === 'SOURCE') src[i] += x; else use[i] += x; }));
    if (v.withInv) v.invRows.forEach(r => r.vals.forEach((x, i) => { if (r.side === 'SOURCE') src[i] += x; else use[i] += x; }));
    const net = src.map((s, i) => s - use[i]); let c = v.opening ?? CF_OPENING; const open = [], close = [];
    net.forEach((x, i) => { open.push(c); c += x; close.push(c); });
    return { src, use, net, open, close };
  };
  const C = calc(view);

  // เปรียบเทียบ (CALC-861)
  const baseCalc = useMemo(() => {
    if (viewSet) return null;
    if (p.base === 'SAVED') { const s = saved.find(x => x.id === p.baseSet); return s ? { label: 'ชุด “' + s.name + '”', net: s.net, absList: s.absList } : null; }
    const shift = p.base === 'LASTYEAR' ? 12 : live.n;
    const absB = live.absList.map(a => a - shift);
    const src = absB.map(a => live.rows.filter(r => r.type === 'SOURCE').reduce((s, r) => s + cfDemo(r.code, a, p.base === 'LASTYEAR' ? 3 : 0), 0));
    const use = absB.map(a => live.rows.filter(r => r.type === 'USE').reduce((s, r) => s + cfDemo(r.code, a, p.base === 'LASTYEAR' ? 3 : 0), 0));
    return { label: p.base === 'LASTYEAR' ? 'ช่วงเดียวกันปีก่อน' : 'ช่วงก่อนหน้า (' + live.n + ' เดือน)', net: src.map((s, i) => s - use[i]), absList: absB };
  }, [p, live, saved, viewSet]);

  const save = () => {
    if (!name.trim()) return setErr('กรุณาระบุชื่อชุด Cash Flow ที่จะบันทึก');
    const rec = { id: ivxUid('CFS'), name: name.trim(), kind: p.kind, absList: live.absList, rows: live.rows, invRows: live.invRows, withInv: p.withInv, opening: CF_OPENING, vars, net: C.net, close: C.close,
      groupCodes: live.rows.map(r => r.code), by: IVX_USER, at: ivxToday() };
    const n = [rec, ...saved]; setSaved(n); ivxSave('invest_cashflow_sets', n); setName('');
    audit.log({ action: 'create', module: 'การเงินการลงทุน — Cash Flow', target: rec.name, summary: 'บันทึกชุด Cash Flow (ภาพนิ่ง ไม่เขียนทับชุดเดิม)' });
    ivSuccess('บันทึกชุดเรียบร้อยแล้ว', 'เก็บค่าทุกแถวทุกเดือนเป็นภาพนิ่ง เรียกดูภายหลังเห็นค่าเดิมแม้ข้อมูลต้นทางเปลี่ยน');
  };
  const num = (v) => ivxMoney(v, 0);
  const fcast = view.kind === 'FORECAST';

  return (
    <div data-screen-label="หน้า Cash Flow ตามที่สหกรณ์ต้องการ">
      <IvxHeader title="Cash Flow ตามที่สหกรณ์ต้องการ" sub="แหล่งที่มาและแหล่งใช้ไปของเงินทั้งสหกรณ์ ตามกลุ่มรหัสบัญชีที่ฝ่ายบัญชีกำหนด — ดูย้อนหลัง คาดการณ์ล่วงหน้า เปลี่ยนตัวแปรตามสถานการณ์ และเปรียบเทียบช่วงเวลา" />
      <IvxDraftNote text="แบบร่างของทีมวิเคราะห์ รอฝ่ายบัญชียืนยัน · ยอดจากระบบบัญชีและเงินสดต้นงวดในหน้านี้เป็นข้อมูลตัวอย่าง (ของจริงดึงจากระบบบัญชี ไม่ใช้ค่าตายตัว)" />
      {groups.length === 0 && <div className="dat-warn" style={{ marginBottom: 10 }}><Icon name="info" size={14} /><span>ยังไม่มีกลุ่มรหัสบัญชีชนิด “แหล่งที่มา/แหล่งใช้ไป” ที่เปิดใช้งาน — ตั้งที่เมนูกลุ่มรหัสบัญชีสำหรับ Cash Flow และประมาณการ</span></div>}
      {viewSet && <div className="dat-warn" style={{ marginBottom: 10 }}><Icon name="info" size={14} /><span>กำลังดูชุดที่บันทึกไว้ “{viewSet.name}” (ภาพนิ่ง บันทึกโดย {viewSet.by} · {ivxDate(viewSet.at)}) — แก้ไม่ได้</span><button type="button" className="btn sm" style={{ marginLeft: 'auto' }} onClick={() => setViewSet(null)}>กลับไปหน้าคำนวณ</button></div>}

      {!viewSet && (
        <IvSection icon="shares" title="พารามิเตอร์" right={<>
          <input className="cfg-input" style={{ width: 220 }} placeholder="ชื่อชุดที่จะบันทึก" value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} />
          <button type="button" className="btn primary sm" onClick={save}><Icon name="check" /> บันทึกชุด</button></>}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1.4fr 1.6fr', gap: 12, padding: 4 }}>
            <IvField label="ปี (พ.ศ.)"><select className="cfg-input" value={p.year} onChange={(e) => setK('year', Number(e.target.value))}>{[2025, 2026, 2027].map(y => <option key={y} value={y}>{y + 543}</option>)}</select></IvField>
            <IvField label="เดือนเริ่ม"><select className="cfg-input" value={p.month} onChange={(e) => setK('month', Number(e.target.value))}>{IVX_MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></IvField>
            <IvField label="จำนวนเดือน" hint="1–12"><input className="cfg-input mono" type="number" min="1" max="12" style={{ textAlign: 'right' }} value={p.months} onChange={(e) => setK('months', e.target.value)} /></IvField>
            <IvField label="ชนิด"><div className="seg">{[{ v: 'ACTUAL', l: 'จริงย้อนหลัง' }, { v: 'FORECAST', l: 'คาดการณ์ล่วงหน้า' }].map(t => <button key={t.v} type="button" className={"seg-btn" + (p.kind === t.v ? ' active' : '')} onClick={() => setK('kind', t.v)}>{t.l}</button>)}</div></IvField>
            <IvField label="เปรียบเทียบกับ" hint="ผลต่าง = ช่วงนี้ − ช่วงที่เทียบ">
              <div style={{ display: 'flex', gap: 6 }}>
                <select className="cfg-input" value={p.base} onChange={(e) => setK('base', e.target.value)}><option value="LASTYEAR">ช่วงเดียวกันปีก่อน</option><option value="PREV">ช่วงก่อนหน้า</option><option value="SAVED">ชุดที่บันทึกไว้</option></select>
                {p.base === 'SAVED' && <select className="cfg-input" value={p.baseSet} onChange={(e) => setK('baseSet', e.target.value)}><option value="">— เลือกชุด —</option>{saved.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
              </div></IvField>
          </div>
          {p.kind === 'FORECAST' && (
            <div style={{ padding: '4px 4px 8px' }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>ตัวแปรสถานการณ์ (ผู้ใช้ตั้งชื่อและค่าเอง — ไม่แก้ข้อมูลจริง ผลเก็บแยกเป็นชุดคาดการณ์)</div>
              {vars.map((x, i) => (
                <div key={x.id} style={{ display: 'grid', gridTemplateColumns: '1.4fr 1.6fr 140px 32px', gap: 8, marginBottom: 6 }}>
                  <input className="cfg-input" placeholder="ชื่อตัวแปร เช่น อัตราดอกเบี้ยเงินกู้ลด" value={x.name} onChange={(e) => setVars(vars.map(v => v.id === x.id ? { ...v, name: e.target.value } : v))} />
                  <select className="cfg-input" value={x.group} onChange={(e) => setVars(vars.map(v => v.id === x.id ? { ...v, group: e.target.value } : v))}><option value="">— กลุ่มที่ได้รับผล —</option>{groups.map(g => <option key={g.code} value={g.code}>{g.name}</option>)}</select>
                  <div className="lt-num-wrap"><input className="cfg-input mono" type="number" step="0.5" style={{ textAlign: 'right' }} placeholder="+/−" value={x.value} onChange={(e) => setVars(vars.map(v => v.id === x.id ? { ...v, value: e.target.value } : v))} /><span className="lt-suffix">%</span></div>
                  <button type="button" className="btn sm" title="เอาตัวแปรนี้ออก" onClick={() => setVars(vars.filter(v => v.id !== x.id))}><Icon name="close" size={12} /></button>
                </div>))}
              <button type="button" className="btn dashed sm" onClick={() => setVars([...vars, { id: ivxUid('VAR'), name: '', group: '', value: '' }])}><Icon name="plus" size={12} /> เพิ่มตัวแปร</button>
              {plan && <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginTop: 8 }}><input type="checkbox" checked={usePlan} onChange={(e) => setUsePlan(e.target.checked)} /> ใช้แผนลงทุนที่ส่งมาจากหน้าแผนการลงทุน: {plan.planName} · {plan.scenario}</label>}
            </div>)}
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '0 4px 6px' }}><input type="checkbox" checked={p.withInv} onChange={(e) => setK('withInv', e.target.checked)} /> รวมส่วนลงทุนจากระบบลงทุนเข้ายอดรวม <span className="muted" style={{ fontSize: 11.5 }}>(เลือกเมื่อกลุ่มรหัสบัญชีไม่ได้รวมรายการลงทุนไว้แล้ว — กันนับซ้ำ)</span></label>
          {err && <div className="dep-error" style={{ margin: '0 4px' }}><Icon name="info" size={13} /> {err}</div>}
        </IvSection>)}

      <IvSection icon="shares" title={'Cash Flow ' + (fcast ? 'คาดการณ์' : 'จริงย้อนหลัง') + ' (บาท)'} count={view.absList.length + ' เดือน'}>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 220 + view.absList.length * 120 }}>
          <thead><tr><th style={{ minWidth: 260 }}>รายการ</th>{view.absList.map(a => <th key={a} className="right" style={{ width: 120 }}>{cfLabel(a)}</th>)}<th className="right" style={{ width: 130 }}>รวม</th></tr></thead>
          <tbody>
            <tr style={{ fontWeight: 600 }}><td>เงินสดและรายการเทียบเท่าต้นงวด <span className="muted" style={{ fontWeight: 400, fontSize: 11 }}>(จากระบบบัญชี)</span></td>{C.open.map((v, i) => <td key={i} className="right mono">{num(v)}</td>)}<td /></tr>
            <tr><td colSpan={view.absList.length + 2} style={{ fontWeight: 600, background: 'rgba(25,135,84,.07)' }}>แหล่งที่มาของเงิน</td></tr>
            {view.rows.filter(r => r.type === 'SOURCE').map(r => <tr key={r.code}><td style={{ paddingLeft: 24 }}>{r.name}</td>{r.vals.map((v, i) => <td key={i} className="right mono">{num(v)}</td>)}<td className="right mono">{num(r.vals.reduce((s, x) => s + x, 0))}</td></tr>)}
            <tr style={{ fontWeight: 600 }}><td>รวมแหล่งที่มา</td>{C.src.map((v, i) => <td key={i} className="right mono">{num(v)}</td>)}<td className="right mono">{num(C.src.reduce((s, x) => s + x, 0))}</td></tr>
            <tr><td colSpan={view.absList.length + 2} style={{ fontWeight: 600, background: 'rgba(253,126,20,.08)' }}>แหล่งใช้ไปของเงิน</td></tr>
            {view.rows.filter(r => r.type === 'USE').map(r => <tr key={r.code}><td style={{ paddingLeft: 24 }}>{r.name}</td>{r.vals.map((v, i) => <td key={i} className="right mono">{num(v)}</td>)}<td className="right mono">{num(r.vals.reduce((s, x) => s + x, 0))}</td></tr>)}
            <tr style={{ fontWeight: 600 }}><td>รวมแหล่งใช้ไป</td>{C.use.map((v, i) => <td key={i} className="right mono">{num(v)}</td>)}<td className="right mono">{num(C.use.reduce((s, x) => s + x, 0))}</td></tr>
            <tr style={{ fontWeight: 700, background: 'rgba(0,0,0,.04)' }}><td>กระแสเงินสดสุทธิ</td>{C.net.map((v, i) => <td key={i} className="right mono" style={{ color: v < 0 ? 'var(--danger)' : undefined }}>{num(v)}</td>)}<td className="right mono">{num(C.net.reduce((s, x) => s + x, 0))}</td></tr>
            <tr style={{ fontWeight: 700 }}><td>เงินสดปลายงวด</td>{C.close.map((v, i) => <td key={i} className="right mono">{num(v)}</td>)}<td /></tr>
            {view.rows.length === 0 && <tr><td colSpan={view.absList.length + 2} className="empty-state" style={{ padding: 20 }}>— ไม่มีกลุ่มรหัสบัญชีให้รวมยอด —</td></tr>}
          </tbody>
        </table></div></div>
        <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>สุทธิ = รวมแหล่งที่มา − รวมแหล่งใช้ไป · ปลายงวด = ต้นงวด + สุทธิ · ต้นงวดเดือนถัดไป = ปลายงวดเดือนก่อน{fcast ? ' · คาดการณ์ = ค่าเฉลี่ย 3 เดือนก่อนช่วงเริ่ม ปรับด้วยตัวแปรที่ตั้ง' : ''}</div>
      </IvSection>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'start' }}>
        <IvSection icon="shares" title="ส่วนลงทุน (จากระบบลงทุนเอง)" right={<span className="muted" style={{ fontSize: 11.5 }}>{view.withInv ? 'รวมในยอดรวมแล้ว' : 'แสดงแยก ไม่รวมในยอดรวม'}</span>}>
          <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 100 + view.absList.length * 110 }}>
            <thead><tr><th>รายการ</th>{view.absList.map(a => <th key={a} className="right">{cfLabel(a)}</th>)}</tr></thead>
            <tbody>{view.invRows.map(r => <tr key={r.key}><td>{r.name}<div className="muted" style={{ fontSize: 11 }}>{r.side === 'SOURCE' ? 'แหล่งที่มา' : 'แหล่งใช้ไป'}</div></td>{r.vals.map((v, i) => <td key={i} className="right mono">{v ? num(v) : <span className="muted">—</span>}</td>)}</tr>)}</tbody>
          </table></div></div>
          <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>รายการทยอยคืนเงินต้น: งวดเงินต้นที่รอรับนับเป็นเงินรับตามเดือนของงวด (ไม่นับเงินต้นก้อนครบกำหนดซ้ำ) · งวดที่รับบางส่วนนับเฉพาะยอดที่ยังไม่รับ · ดอกเบี้ยคิดจากต้นคงเหลือ</div>
        </IvSection>
        <IvSection icon="shares" title="กระแสเงินสดสุทธิรายเดือน"><div style={{ padding: 6 }}><IvColumnChart series={view.absList.map((a, i) => ({ label: cfLabel(a), value: C.net[i] }))} height={170} /></div></IvSection>
      </div>

      {baseCalc && (
        <IvSection icon="shares" title={'เปรียบเทียบกระแสเงินสดสุทธิ — เทียบกับ ' + baseCalc.label}>
          {baseCalc.net.length !== C.net.length && <div className="dat-warn" style={{ margin: '0 0 8px' }}><Icon name="info" size={14} /><span>ชุดที่เทียบมีจำนวนเดือนไม่เท่ากัน — เทียบเฉพาะ {Math.min(baseCalc.net.length, C.net.length)} เดือนแรก</span></div>}
          <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 700 }}>
            <thead><tr><th>เดือน</th><th className="right">ช่วงนี้</th><th>เดือนที่เทียบ</th><th className="right">ช่วงที่เทียบ</th><th className="right">ผลต่าง</th><th className="right">ร้อยละ</th></tr></thead>
            <tbody>{C.net.slice(0, baseCalc.net.length).map((v, i) => { const b = baseCalc.net[i], d = v - b, pc = cfPct(d, b); return (
              <tr key={i}><td>{cfLabel(view.absList[i])}</td><td className="right mono">{num(v)}</td><td>{cfLabel(baseCalc.absList[i])}</td><td className="right mono">{num(b)}</td><td className="right mono" style={{ color: d < 0 ? 'var(--danger)' : undefined }}>{(d > 0 ? '+' : '') + num(d)}</td><td className="right mono">{pc == null ? '–' : (pc > 0 ? '+' : '') + ivxMoney(pc, 2) + '%'}</td></tr>); })}
              <tr style={{ fontWeight: 600 }}><td>รวม</td><td className="right mono">{num(C.net.reduce((s, x) => s + x, 0))}</td><td /><td className="right mono">{num(baseCalc.net.reduce((s, x) => s + x, 0))}</td>
                <td className="right mono">{num(C.net.slice(0, baseCalc.net.length).reduce((s, x) => s + x, 0) - baseCalc.net.reduce((s, x) => s + x, 0))}</td><td /></tr></tbody>
          </table></div></div>
          <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>ผลต่าง = ช่วงนี้ − ช่วงที่เทียบ · ร้อยละ = ผลต่าง ÷ |ช่วงที่เทียบ| × 100 · ช่วงที่เทียบเป็น 0 แสดง “–”</div>
        </IvSection>)}

      <IvSection icon="shares" title="ชุด Cash Flow ที่บันทึกไว้" count={saved.length}>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 760 }}>
          <thead><tr><th>ชื่อชุด</th><th>ชนิด</th><th>ช่วง</th><th className="right">เงินสดปลายงวด</th><th>บันทึกโดย</th><th className="center" style={{ width: 100 }}>จัดการ</th></tr></thead>
          <tbody>{saved.map(s => <tr key={s.id}><td>{s.name}</td><td>{s.kind === 'FORECAST' ? 'คาดการณ์' : 'จริงย้อนหลัง'}</td><td style={{ fontSize: 12 }}>{cfLabel(s.absList[0])} – {cfLabel(s.absList[s.absList.length - 1])}</td><td className="right mono">{num(s.close[s.close.length - 1])}</td><td style={{ fontSize: 12 }}>{s.by} · {ivxDate(s.at)}</td><td className="center"><IvRowViewBtn onClick={() => setViewSet({ ...s, opening: s.opening })} /></td></tr>)}
            {saved.length === 0 && <tr><td colSpan="6" className="empty-state" style={{ padding: 22 }}>— ยังไม่มีชุดที่บันทึกไว้ —</td></tr>}</tbody>
        </table></div></div>
        <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>บันทึกชุดไม่เขียนทับ (ครั้งใหม่ = ชุดใหม่) · เก็บพารามิเตอร์ ตัวแปร ผู้ทำ วันเวลา</div>
      </IvSection>
    </div>
  );
}

Object.assign(window, { IvCashflowCoopPage });
})();
