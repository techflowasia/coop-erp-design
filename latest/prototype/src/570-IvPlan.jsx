// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › แผนการลงทุน (TOR ข้อ 4 · ลำดับ 9)
//  จำลองข้อมูลการลงทุนล่วงหน้า/ตามสถานการณ์ — ตั้งต้นด้วย “เงินต้นลงทุน” และ “อัตราผลตอบแทน”
//  ไม่กระทบรายการลงทุนจริง (ไม่กระทบวงเงิน/ทะเบียน) · ผลจำลองคำนวณสด ไม่เก็บ · ส่งผลไปป้อน Cash Flow ได้
//  แบบมาตรฐานทีม (v0.2) รอฝ่ายบัญชียืนยัน · ข้อมูลตัวอย่างสมมติ
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo } = React;

const PL_CYCLES = [{ v: 1, l: 'รายเดือน' }, { v: 3, l: 'ราย 3 เดือน' }, { v: 6, l: 'ราย 6 เดือน' }, { v: 12, l: 'รายปี' }, { v: 0, l: 'ครบกำหนด' }];
const PL_YEARS = [2569, 2570, 2571];
const plSc = (o) => ({ id: ivxUid('SC'), name: '', principal: '', rate: '', months: 12, cycle: 1, compound: false, assetType: '', fundSource: '', ...o });
const PL_SEED = [{
  id: 'PLN-2570-001', name: 'แผนตัวอย่าง ปีบัญชี 2570', year: 2570, startMonth: 1, months: 12, note: 'ตัวอย่างเปรียบเทียบอัตราผลตอบแทน 2 สถานการณ์', createdDate: '2026-05-20', createdBy: 'จันทร์เพ็ญ มาลี',
  scenarios: [
    plSc({ id: 'SC-A', name: 'สถานการณ์ A', principal: 100000000, rate: 3.0, months: 12, cycle: 1, compound: false }),
    plSc({ id: 'SC-B', name: 'สถานการณ์ B', principal: 100000000, rate: 2.5, months: 12, cycle: 1, compound: false }),
  ],
}];

// CALC-828: ไม่ทบต้น = เงินต้น × อัตรา ÷ 100 ÷ 12 ต่อเดือน · ทบต้น = เงินต้นต้นเดือน × อัตรา ÷ 100 ÷ 12 (เงินต้นเดือนถัดไปรวมผลตอบแทน)
// รอบรับไม่ใช่รายเดือน = สะสมผลตอบแทนแล้วรับตามรอบ (ไม่ทบต้น)
function plCalc(s) {
  const P = Number(s.principal) || 0, r = Number(s.rate) || 0, n = Math.max(0, Math.floor(Number(s.months) || 0));
  const cycle = Number(s.cycle);
  const compound = s.compound && cycle === 1;
  const rows = []; let open = P, cum = 0, pending = 0;
  for (let m = 1; m <= n; m++) {
    const base = compound ? open : P;
    const ret = ivxRound(base * r / 100 / 12, 2);
    cum = ivxRound(cum + ret, 2); pending = ivxRound(pending + ret, 2);
    const receive = cycle === 1 || (cycle === 0 ? m === n : (m % cycle === 0 || m === n));
    const got = receive ? pending : 0; if (receive) pending = 0;
    const close = compound ? ivxRound(open + ret, 2) : P;
    rows.push({ m, open, ret, cum, close, got });
    open = close;
  }
  return { rows, total: cum, last: open };
}
const plMonthName = (start, m) => IVX_MON_SHORT[(Number(start) - 1 + m - 1) % 12];

function IvPlanPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [plans, setPlans] = useState(() => ivxLoad('invest_plans', PL_SEED));
  const [openId, setOpenId] = useState(null);
  const [q, setQ] = useState('');
  const [del, setDel] = useState(null);
  const persist = (n) => { setPlans(n); ivxSave('invest_plans', n); };
  const rec = plans.find(p => p.id === openId);
  if (openId) return <PlEditor plan={rec} isNew={!rec} plans={plans} audit={audit} onBack={() => setOpenId(null)}
    onSave={(p) => { persist(rec ? plans.map(x => x.id === p.id ? p : x) : [p, ...plans]); setOpenId(p.id);
      audit.log({ action: rec ? 'update' : 'create', module: 'การเงินการลงทุน — แผนการลงทุน', target: p.id + ' · ' + p.name, summary: (rec ? 'แก้ไข' : 'สร้าง') + 'แผนการลงทุน “' + p.name + '”' });
      ivSuccess('บันทึกข้อมูลเรียบร้อยแล้ว', 'บันทึกแผน “' + p.name + '” เรียบร้อยแล้ว'); }} />;
  const shown = plans.filter(p => !q.trim() || (p.name + p.id).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="cfg-srch-std" data-screen-label="หน้าแผนการลงทุน">
      <IvxHeader title="แผนการลงทุน" sub="จำลองการลงทุนล่วงหน้าตามสถานการณ์ที่สหกรณ์กำหนด โดยใช้เงินต้นและอัตราผลตอบแทนเป็นตัวตั้ง — ไม่กระทบรายการลงทุนจริง"
        right={<button className="btn primary sm" onClick={() => setOpenId('NEW')}><Icon name="plus" /> สร้างแผนใหม่</button>} />
      <IvxDraftNote text="แบบร่างของทีมวิเคราะห์ รอฝ่ายบัญชียืนยัน — แผนและผลจำลองนี้ไม่ใช่ตัวเลขทางการ ห้ามนำเสนอคณะกรรมการจนกว่าฝ่ายบัญชียืนยัน" />
      <div className="search-card">
        <IvCfgToolbar q={q} onQ={setQ} placeholder="ค้นหาเลขที่แผน ชื่อแผน..." onSearch={() => {}} onReset={() => setQ('')} count={shown.length} total={plans.length} unit="แผน" />
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 860 }}>
          <thead><tr><th style={{ width: 130 }}>เลขที่แผน</th><th>ชื่อแผน</th><th className="center" style={{ width: 90 }}>ปีบัญชี</th><th className="center" style={{ width: 110 }}>ช่วงจำลอง</th><th className="center" style={{ width: 100 }}>สถานการณ์</th><th className="right" style={{ width: 160 }}>ผลตอบแทนรวมสูงสุด</th><th className="center" style={{ width: 170 }}>จัดการ</th></tr></thead>
          <tbody>
            {shown.map(p => { const best = Math.max(0, ...p.scenarios.map(s => plCalc(s).total)); return (
              <tr key={p.id}>
                <td className="mono">{p.id}</td><td><div className="lt-row-name">{p.name}</div>{p.note && <div className="lt-row-note muted">{p.note}</div>}</td>
                <td className="center">{p.year}</td><td className="center">{IVX_MON_SHORT[p.startMonth - 1]} · {p.months} เดือน</td><td className="center">{p.scenarios.length}</td>
                <td className="right mono">{ivxMoney(best)}</td>
                <td className="center" style={{ whiteSpace: 'nowrap' }}><IvRowViewBtn onClick={() => setOpenId(p.id)} /><button type="button" className="btn sm ex-row-btn" style={{ marginLeft: 6 }} onClick={() => setDel(p)}>ลบ</button></td>
              </tr>); })}
            {shown.length === 0 && <tr><td colSpan="7" className="empty-state" style={{ padding: 28 }}>{plans.length ? '— ไม่พบแผนตามเงื่อนไข —' : '— ยังไม่มีแผน กด “สร้างแผนใหม่” —'}</td></tr>}
          </tbody>
        </table></div></div>
      </div>
      {del && <IvxConfirm title="ลบแผน?" sub={del.id + ' · ' + del.name} text="ลบแผนนี้และสถานการณ์ทั้งหมดในแผน (ไม่กระทบรายการลงทุนจริง)" okLabel="ยืนยันลบ" danger onClose={() => setDel(null)}
        onOk={() => { persist(plans.filter(x => x.id !== del.id)); audit.log({ action: 'delete', module: 'การเงินการลงทุน — แผนการลงทุน', target: del.id, summary: 'ลบแผน “' + del.name + '”' }); setDel(null); }} />}
    </div>
  );
}

function PlEditor({ plan, isNew, plans, onBack, onSave, audit }) {
  const [f, setF] = useState(() => plan ? JSON.parse(JSON.stringify(plan)) : { id: 'PLN-' + (2570) + '-' + String(plans.length + 1).padStart(3, '0'), name: '', year: 2570, startMonth: 1, months: 12, note: '', scenarios: [plSc({ name: 'สถานการณ์ A' })], createdDate: ivxToday(), createdBy: IVX_USER });
  const [sel, setSel] = useState(0);
  const [err, setErr] = useState('');
  const [pick, setPick] = useState(false);
  const [toCf, setToCf] = useState(false);
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setErr(''); };
  const setSc = (i, patch) => { setF(s => ({ ...s, scenarios: s.scenarios.map((x, j) => j === i ? { ...x, ...patch } : x) })); setErr(''); };
  const assets = ivxAssetTypes().filter(t => t.enabled);
  const funds = ivxFundTags().filter(t => t.enabled);
  const calcs = useMemo(() => f.scenarios.map(plCalc), [f.scenarios]);
  const sc = f.scenarios[sel] || f.scenarios[0], cc = calcs[sel] || calcs[0];

  const validate = () => {
    if (!f.name.trim()) return 'กรุณาระบุชื่อแผน';
    if (!(Number(f.months) >= 1)) return 'จำนวนเดือนที่จำลองต้องไม่น้อยกว่า 1';
    for (const s of f.scenarios) {
      if (!s.name.trim()) return 'กรุณาระบุชื่อสถานการณ์ให้ครบ';
      if (!(Number(s.principal) > 0)) return 'สถานการณ์ “' + s.name + '”: เงินต้นต้องมากกว่า 0';
      if (ivxIsBlank(s.rate) || Number(s.rate) < 0) return 'สถานการณ์ “' + s.name + '”: อัตราผลตอบแทนต้องไม่ติดลบ';
      if (!(Number(s.months) >= 1)) return 'สถานการณ์ “' + s.name + '”: ระยะเวลาต้องไม่น้อยกว่า 1 เดือน';
    }
    return '';
  };
  const save = () => { const m = validate(); if (m) return setErr(m); onSave({ ...f, name: f.name.trim(), year: Number(f.year), startMonth: Number(f.startMonth), months: Number(f.months), updatedDate: ivxToday(), updatedBy: IVX_USER }); };
  const sendCf = () => {
    const m = validate(); if (m) { setToCf(false); return setErr(m); }
    ivxSave('invest_plan_to_cf', { planId: f.id, planName: f.name, startMonth: Number(f.startMonth), months: Number(f.months), scenario: sc.name, rows: cc.rows.map(r => ({ m: r.m, ret: r.ret, got: r.got })), principal: Number(sc.principal), sentAt: ivxToday(), sentBy: IVX_USER });
    audit.log({ action: 'update', module: 'การเงินการลงทุน — แผนการลงทุน', target: f.id, summary: 'ส่งผลจำลอง “' + sc.name + '” ไปป้อน Cash Flow' }); setToCf(false);
    ivSuccess('ส่งผลไป Cash Flow แล้ว', 'ส่งผลจำลองสถานการณ์ “' + sc.name + '” ไปที่หน้า Cash Flow แล้ว (แผนลงทุนใหม่ + ผลตอบแทนที่คาดรับ)');
  };
  const fromInv = (inv) => { setF(s => ({ ...s, scenarios: [...s.scenarios, plSc({ name: 'ต่อยอด ' + inv.name, principal: inv.principal, rate: inv.rate, months: 12, cycle: 6 })] })); setSel(f.scenarios.length); setPick(false); };

  const A = calcs[0];
  return (
    <div data-screen-label="หน้ารายละเอียดแผนการลงทุน">
      <div className="page-actions">
        <button className="btn sm" onClick={onBack}><Icon name="chevLeft" /> กลับสู่รายการ</button>
        <span className="spacer" />
        <button className="btn sm" onClick={() => setToCf(true)}>ส่งผลไป Cash Flow</button>
        <button className="btn primary sm" onClick={save}><Icon name="check" /> บันทึกแผน</button>
      </div>
      <IvxDraftNote text="แบบร่างของทีมวิเคราะห์ รอฝ่ายบัญชียืนยัน · ผลจำลองคำนวณสดทุกครั้ง ไม่เก็บ (เก็บเฉพาะค่าตั้งต้นของสถานการณ์) · ไม่กระทบรายการลงทุนจริง" />
      {err && <div className="dep-error" style={{ marginBottom: 10 }}><Icon name="info" size={13} /> {err}</div>}

      <IvSection icon="shares" title="หัวแผน" right={<span className="mono muted" style={{ fontSize: 12 }}>{f.id}</span>}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 12, padding: 4 }}>
          <IvField label="ชื่อแผน" required><input className="cfg-input" value={f.name} placeholder="เช่น แผนลงทุนตราสารหนี้ครึ่งปีหลัง" onChange={(e) => set('name', e.target.value)} /></IvField>
          <IvField label="ปีบัญชี (พ.ศ.)"><select className="cfg-input" value={f.year} onChange={(e) => set('year', e.target.value)}>{PL_YEARS.map(y => <option key={y} value={y}>{y}</option>)}</select></IvField>
          <IvField label="เดือนเริ่ม"><select className="cfg-input" value={f.startMonth} onChange={(e) => set('startMonth', e.target.value)}>{IVX_MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></IvField>
          <IvField label="จำนวนเดือนที่จำลอง" required><input className="cfg-input mono" type="number" min="1" max="120" style={{ textAlign: 'right' }} value={f.months} onChange={(e) => set('months', e.target.value)} /></IvField>
          <IvField label="หมายเหตุ" span={4}><input className="cfg-input" value={f.note} onChange={(e) => set('note', e.target.value)} /></IvField>
        </div>
      </IvSection>

      <IvSection icon="shares" title="สถานการณ์" count={f.scenarios.length} right={<>
        <button type="button" className="btn dashed sm" onClick={() => setPick(true)}>ดึงจากรายการใกล้ครบกำหนด</button>
        <button type="button" className="btn dashed sm" onClick={() => { set('scenarios', [...f.scenarios, plSc({ name: 'สถานการณ์ ' + String.fromCharCode(65 + f.scenarios.length) })]); setSel(f.scenarios.length); }}><Icon name="plus" size={12} /> เพิ่มสถานการณ์</button></>}>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1180 }}>
          <thead><tr><th style={{ width: 150 }}>ชื่อสถานการณ์</th><th className="right" style={{ width: 150 }}>เงินต้นลงทุน (บาท) *</th><th className="right" style={{ width: 110 }}>อัตรา % ต่อปี *</th><th className="right" style={{ width: 90 }}>ระยะเวลา (เดือน)</th><th style={{ width: 130 }}>รอบรับ</th><th style={{ width: 130 }}>วิธีคิด</th><th style={{ width: 160 }}>ประเภทสินทรัพย์</th><th style={{ width: 140 }}>แหล่งเงิน</th><th className="center" style={{ width: 60 }} /></tr></thead>
          <tbody>{f.scenarios.map((s, i) => {
            const forced = Number(s.cycle) !== 1;
            return (
              <tr key={s.id} style={i === sel ? { background: 'rgba(0,0,0,.03)' } : undefined} onClick={() => setSel(i)}>
                <td><input className="cfg-input" value={s.name} onChange={(e) => setSc(i, { name: e.target.value })} /></td>
                <td><input className="cfg-input mono" type="number" min="0" style={{ textAlign: 'right' }} value={s.principal} onChange={(e) => setSc(i, { principal: e.target.value })} /></td>
                <td><input className="cfg-input mono" type="number" min="0" step="0.01" style={{ textAlign: 'right' }} value={s.rate} onChange={(e) => setSc(i, { rate: e.target.value })} /></td>
                <td><input className="cfg-input mono" type="number" min="1" style={{ textAlign: 'right' }} value={s.months} onChange={(e) => setSc(i, { months: e.target.value })} /></td>
                <td><select className="cfg-input" value={s.cycle} onChange={(e) => setSc(i, { cycle: Number(e.target.value) })}>{PL_CYCLES.map(c => <option key={c.v} value={c.v}>{c.l}</option>)}</select></td>
                <td><select className="cfg-input" disabled={forced} title={forced ? 'รอบรับที่ไม่ใช่รายเดือน = สะสมผลตอบแทนแล้วรับตามรอบ (ไม่ทบต้น)' : undefined} value={forced ? 'N' : (s.compound ? 'Y' : 'N')} onChange={(e) => setSc(i, { compound: e.target.value === 'Y' })}><option value="N">ไม่ทบต้น</option><option value="Y">ทบต้น</option></select></td>
                <td><select className="cfg-input" value={s.assetType} onChange={(e) => setSc(i, { assetType: e.target.value })}><option value="">— ไม่ระบุ —</option>{ivxOpts(assets, 'code', t => t.code + ' · ' + t.name, s.assetType).map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select></td>
                <td><select className="cfg-input" value={s.fundSource} onChange={(e) => setSc(i, { fundSource: e.target.value })}><option value="">— ไม่ระบุ —</option>{ivxOpts(funds, 'tag', t => t.tag, s.fundSource).map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select></td>
                <td className="center">{f.scenarios.length > 1 && <button type="button" className="btn sm" title="เอาสถานการณ์นี้ออก" onClick={(e) => { e.stopPropagation(); set('scenarios', f.scenarios.filter((_, j) => j !== i)); setSel(0); }}><Icon name="close" size={12} /></button>}</td>
              </tr>);
          })}</tbody>
        </table></div></div>
        <div className="muted" style={{ fontSize: 11.5, padding: '6px 4px 0' }}>เงินต้นและอัตราผลตอบแทนเป็นตัวตั้งของการจำลอง · รอบรับที่ไม่ใช่รายเดือนจะสะสมผลตอบแทนแล้วรับตามรอบ (ไม่ทบต้น)</div>
      </IvSection>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 12, alignItems: 'start' }}>
        <IvSection icon="shares" title={'ผลจำลองรายเดือน — ' + (sc.name || 'สถานการณ์')} count={cc.rows.length + ' เดือน'}>
          <div className="table-wrap"><div className="table-scroll" style={{ maxHeight: 360 }}><table className="tbl" style={{ minWidth: 640 }}>
            <thead><tr><th className="center" style={{ width: 60 }}>เดือนที่</th><th className="right">เงินต้นต้นเดือน</th><th className="right">ผลตอบแทนเดือนนี้</th><th className="right">ผลตอบแทนสะสม</th><th className="right">เงินต้นปลายเดือน</th><th className="right">รับในเดือนนี้</th></tr></thead>
            <tbody>
              {cc.rows.map(r => <tr key={r.m}><td className="center">{r.m} <span className="muted" style={{ fontSize: 11 }}>({plMonthName(f.startMonth, r.m)})</span></td><td className="right mono">{ivxMoney(r.open)}</td><td className="right mono">{ivxMoney(r.ret)}</td><td className="right mono">{ivxMoney(r.cum)}</td><td className="right mono">{ivxMoney(r.close)}</td><td className="right mono">{r.got ? ivxMoney(r.got) : <span className="muted">—</span>}</td></tr>)}
              {cc.rows.length === 0 && <tr><td colSpan="6" className="empty-state" style={{ padding: 20 }}>— กรอกเงินต้น อัตรา และระยะเวลา —</td></tr>}
              {cc.rows.length > 0 && <tr style={{ fontWeight: 600 }}><td colSpan="2" className="right">รวมผลตอบแทน</td><td className="right mono">{ivxMoney(cc.total)}</td><td colSpan="3" /></tr>}
            </tbody>
          </table></div></div>
        </IvSection>
        <IvSection icon="shares" title="เปรียบเทียบสถานการณ์">
          <div className="table-wrap"><div className="table-scroll"><table className="tbl">
            <thead><tr><th>สถานการณ์</th><th className="right">ผลตอบแทนรวม</th><th className="right">ผลต่างจาก {f.scenarios[0] ? f.scenarios[0].name : 'A'}</th></tr></thead>
            <tbody>{f.scenarios.map((s, i) => { const t = calcs[i].total; return (
              <tr key={s.id}><td>{s.name}<div className="muted" style={{ fontSize: 11 }}>{ivxMoney(Number(s.principal) || 0, 0)} @ {Number(s.rate) || 0}% · {s.months} เดือน</div></td><td className="right mono">{ivxMoney(t)}</td>
                <td className="right mono">{i === 0 ? <span className="muted">—</span> : <span style={{ color: t - A.total < 0 ? 'var(--danger)' : 'var(--success)' }}>{(t - A.total > 0 ? '+' : '') + ivxMoney(ivxRound(t - A.total, 2))}</span>}</td></tr>); })}</tbody>
          </table></div></div>
        </IvSection>
      </div>

      {pick && (
        <IvxModal title="ดึงรายการลงทุนใกล้ครบกำหนด" sub="เป็นต้นแบบของสถานการณ์ใหม่ (อ่านข้อมูลอย่างเดียว ไม่แก้รายการจริง)" icon="search" width={620} onClose={() => setPick(false)}>
          {[{ id: 'INV-2570-0001', name: 'หุ้นกู้ตัวอย่าง ก', principal: 30000000, rate: 3.65, maturity: '2026-07-15' }, { id: 'INV-2570-0003', name: 'เงินฝากประจำตัวอย่าง ค', principal: 12000000, rate: 1.75, maturity: '2026-08-20' }].map(i => (
            <div key={i.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border, #eee)' }}>
              <div style={{ flex: 1, fontSize: 13 }}>{i.id} · {i.name}<div className="muted" style={{ fontSize: 11.5 }}>เงินต้น {ivxMoney(i.principal)} · {i.rate}% · ครบกำหนด {ivxDate(i.maturity)}</div></div>
              <button type="button" className="btn sm primary" onClick={() => fromInv(i)}>ใช้เป็นต้นแบบ</button>
            </div>))}
          <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>ข้อมูลตัวอย่าง</div>
        </IvxModal>
      )}
      {toCf && <IvxConfirm title="ส่งผลจำลองไป Cash Flow?" sub={sc.name} okLabel="ส่งผล" onClose={() => setToCf(false)} onOk={sendCf}
        text={'จะส่งแผนลงทุนใหม่ (เงินต้น ' + ivxMoney(Number(sc.principal) || 0, 0) + ' บาท) และผลตอบแทนที่คาดรับของสถานการณ์ “' + sc.name + '” ไปป้อนหน้า Cash Flow เป็นส่วนลงทุนของผลคาดการณ์ ไม่กระทบรายการลงทุนจริง'} />}
    </div>
  );
}

Object.assign(window, { IvPlanPage });
})();
