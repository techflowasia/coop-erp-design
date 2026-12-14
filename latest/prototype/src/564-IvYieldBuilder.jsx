// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ตัวสร้างตารางรับผลตอบแทน และตั้งค้างรับรายเดือน (ลำดับ 7)
//  อัตราดอกเบี้ย 3 แบบ (คงที่/ลอยตัว/ขั้นบันได) + วันมีผล · วันรับ + กติกาวันหยุด · วิธีรับ 4 แบบ · คิดรายวัน/รายเดือน
//  ใช้ข้อมูลตัวอย่าง (ไม่ใช่ข้อมูลจริง) — ตารางที่บันทึกเก็บที่ localStorage ‘invest_yield_tables’
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo } = React;

const YB_INV = [
  { id: 'INV-2570-0001', name: 'หุ้นกู้ตัวอย่าง ก', type: 'DEBENTURE', principal: 30000000, start: '2026-01-15', maturity: '2027-01-15', rate: 3.65 },
  { id: 'INV-2570-0002', name: 'พันธบัตรตัวอย่าง ข', type: 'GOVBOND', principal: 50000000, start: '2026-03-01', maturity: '2028-03-01', rate: 2.5 },
  { id: 'INV-2570-0003', name: 'เงินให้สหกรณ์ตัวอย่าง ค กู้', type: 'LOAN', principal: 20000000, start: '2026-02-10', maturity: '2027-02-10', rate: 4.0 },
  // รอบ 13 (BR-INV-089): หุ้นกู้ทยอยคืนเงินต้น 4 งวด (ตัวอย่างเดียวกับรายการ INV-2569-0091 · ข้อมูลสมมติ) — ดอกเบี้ยคิดจากต้นคงเหลือ
  { id: 'INV-2569-0091', name: 'หุ้นกู้ตัวอย่างทยอยคืนต้น (ข้อมูลสมมติ)', type: 'DEBENTURE', principal: 20000000, start: '2026-01-15', maturity: '2028-01-15', rate: 3.0, repay: 'INSTALLMENT',
    prin: [{ date: '2026-07-15', amount: 5000000 }, { date: '2027-01-15', amount: 5000000 }, { date: '2027-07-15', amount: 5000000 }, { date: '2028-01-15', amount: 5000000 }] },
];
// ประเภทที่รองรับการทยอยคืนเงินต้น (พันธบัตร · หุ้นกู้) — ตามค่าตั้งของประเภทสินทรัพย์
const ybCanInst = (inv) => ['DEBENTURE', 'GOVBOND'].includes(inv.type);
const YB_RATE_TYPES = [{ v: 'FIXED', l: 'คงที่' }, { v: 'FLOAT', l: 'ลอยตัว' }, { v: 'STEP', l: 'ขั้นบันได' }];
const YB_CYCLES = [{ v: 1, l: 'รายเดือน' }, { v: 3, l: 'ราย 3 เดือน' }, { v: 6, l: 'ราย 6 เดือน' }, { v: 12, l: 'รายปี' }, { v: 0, l: 'ครบกำหนดครั้งเดียว' }];
const YB_DAYRULES = [
  { v: 'NEXT', l: 'วันทำการถัดไป' }, { v: 'LASTWD', l: 'ทุกวันทำการสุดท้ายของเดือน' }, { v: 'BEFORELAST', l: 'ก่อนวันทำการสุดท้าย' },
  { v: 'EOM', l: 'ทุกสิ้นเดือน' }, { v: 'EOMNEXT', l: 'ติดวันหยุดรับก่อนสิ้นเดือน หรือวันทำการถัดไป' },
];
const YB_METHODS = [
  { v: 'BANK', l: 'โอนไปธนาคารรับดอกเบี้ย', pay: true }, { v: 'COOPSAV', l: 'โอนเข้าบัญชีออมทรัพย์ของสหกรณ์ที่รับฝาก', pay: true },
  { v: 'COMPOUND', l: 'ทบต้น', pay: false }, { v: 'COMPOUNDOUT', l: 'ทบต้นและโอนออกวันทำการถัดไป', pay: true },
];
const YB_DAYS_TH = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

// ─── วันที่ ───────────────────────────────────────────────────────────
const ybD = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const ybIso = (dt) => dt.toISOString().slice(0, 10);
const ybAddMonths = (iso, n, day) => { const d = ybD(iso); const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)); const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); t.setUTCDate(Math.min(day || d.getUTCDate(), last)); return ybIso(t); };
const ybDiff = (a, b) => Math.round((ybD(b) - ybD(a)) / 86400000);
const ybWeekend = (iso) => { const w = ybD(iso).getUTCDay(); return w === 0 || w === 6; };
const ybShift = (iso, n) => { const d = ybD(iso); d.setUTCDate(d.getUTCDate() + n); return ybIso(d); };
const ybNextWD = (iso) => { let x = iso; while (ybWeekend(x)) x = ybShift(x, 1); return x; };
const ybPrevWD = (iso) => { let x = iso; while (ybWeekend(x)) x = ybShift(x, -1); return x; };
const ybEOM = (iso) => { const d = ybD(iso); return ybIso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))); };
const ybDow = (iso) => YB_DAYS_TH[ybD(iso).getUTCDay()];
// ปรับวันรับตามกติกาวันหยุด (ตัวอย่างนับเสาร์-อาทิตย์เป็นวันหยุด · ปฏิทินวันหยุดจริงเชื่อมภายหลัง)
function ybAdjust(iso, rule) {
  const eom = ybEOM(iso);
  switch (rule) {
    case 'LASTWD': return ybPrevWD(eom);
    case 'BEFORELAST': return ybPrevWD(ybShift(ybPrevWD(eom), -1));
    case 'EOM': return eom;
    case 'EOMNEXT': { if (!ybWeekend(iso)) return iso; const n = ybNextWD(iso); return n.slice(0, 7) === iso.slice(0, 7) ? n : ybPrevWD(iso); }
    default: return ybNextWD(iso);
  }
}
const ybRateAt = (rows, iso) => { let r = 0; [...rows].sort((a, b) => a.eff.localeCompare(b.eff)).forEach(x => { if (x.eff <= iso) r = Number(x.rate) || 0; }); return r; };

// ─── สร้างตาราง ───────────────────────────────────────────────────────
function ybBuild(inv, o) {
  const dayBase = Number((ivxLoad('invest_cfg_system', () => ({})) || {}).dayBase) || 365;
  const cycle = Number(o.cycle);
  const anchorDay = o.dayMode === 'FIXED' ? Number(o.day) : ybD(inv.start).getUTCDate();
  const bounds = [inv.start];
  if (cycle === 0) bounds.push(inv.maturity);
  else { let k = 1; for (;;) { const d = ybAddMonths(inv.start, k * cycle, anchorDay); if (d >= inv.maturity) break; bounds.push(d); k++; } bounds.push(inv.maturity); }
  const rows = []; let principal = inv.principal; let carry = 0;
  const method = YB_METHODS.find(m => m.v === o.method);
  // รอบ 13 (BR-INV-089 ข): รายการทยอยคืนต้น — ดอกเบี้ยแต่ละช่วงคิดจากต้นคงเหลือ · วันคืนต้นอยู่กลางช่วง = แบ่งช่วงตามจำนวนวันจริงก่อน/หลังวันคืนต้น · คืนต้นตรงวันรับดอกเบี้ย = งวดนั้นยังคิดจากต้นก่อนคืน (ลดต้นหลังสิ้นงวด)
  const pr = o.repay === 'INSTALLMENT' ? (o.prin || []).filter(x => x.date && Number(x.amount) > 0).map(x => ({ date: x.date, amount: Number(x.amount) })) : [];
  const paidTo = (c) => pr.filter(x => x.date <= c).reduce((s, x) => s + x.amount, 0);
  for (let i = 1; i < bounds.length; i++) {
    const a = bounds[i - 1], b = bounds[i];
    const days = ybDiff(a, b);
    // แบ่งช่วงตามวันที่อัตรามีผล (และวันคืนต้นของรายการทยอยคืนต้น)
    const cuts = [a, ...o.rates.map(r => r.eff).filter(e => e > a && e < b), ...pr.map(x => x.date).filter(e => e > a && e < b), b].sort();
    const baseStart = principal - paidTo(a);
    let amt = 0, shownRate = 0;
    for (let j = 1; j < cuts.length; j++) {
      const rt = ybRateAt(o.rates, cuts[j - 1]); shownRate = rt;
      const bal = principal - paidTo(cuts[j - 1]);   // ต้นคงเหลือ ณ ต้นช่วงย่อย (ไม่ทยอยคืนต้น = เงินต้นเต็ม)
      if (o.calc === 'DAILY') amt += bal * rt / 100 * ybDiff(cuts[j - 1], cuts[j]) / dayBase;
      else amt += bal * rt / 100 / 12 * (ybDiff(cuts[j - 1], cuts[j]) / (days / Math.max(1, cycle || Math.round(days / 30.4))));
    }
    amt = ivxRound(amt, 2);
    const last = i === bounds.length - 1;
    let due = last ? b : ybAdjust(b, o.holiday);
    if (o.method === 'COMPOUNDOUT') due = ybNextWD(ybShift(b, 1));
    let paid = amt, note = '';
    if (method && !method.pay) { carry += amt; principal = ivxRound(principal + amt, 2); paid = last ? carry : 0; note = last ? 'ทบต้นสะสมรับตอนครบกำหนด' : 'ทบต้น เข้าเงินต้นงวดถัดไป'; if (last) carry = 0; }
    if (o.method === 'COMPOUNDOUT') note = 'ทบต้นแล้วโอนออกวันทำการถัดไป';
    rows.push({ n: i, from: a, to: b, due, days, rate: shownRate, base: pr.length ? baseStart : principal, interest: amt, paid, note, moved: due !== b });
  }
  return rows;
}

function IvYieldBuilderPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [tab, setTab] = useState('schedule');
  return (
    <div data-screen-label="หน้าตัวสร้างตารางรับผลตอบแทน">
      <IvxHeader title="ตารางรับผลตอบแทนและตั้งค้างรับ" sub="สร้างตารางรับดอกเบี้ย/ปันผลของรายการลงทุน (อัตรา 3 แบบ วันรับ วิธีรับ) และตั้งดอกเบี้ยค้างรับรายเดือนส่งระบบบัญชี" />
      <IvxTabs value={tab} onChange={setTab} tabs={[{ k: 'schedule', l: 'สร้างตารางรับผลตอบแทน' }, { k: 'accrual', l: 'ตั้งค้างรับรายเดือน' }]} />
      {tab === 'schedule' ? <YbSchedule onToast={onToast} audit={audit} /> : <YbAccrual onToast={onToast} audit={audit} />}
    </div>
  );
}

function YbSchedule({ onToast, audit }) {
  const [invId, setInvId] = useState(YB_INV[0].id);
  const inv = YB_INV.find(x => x.id === invId);
  const mkOpt = (i) => ({ rateType: 'FIXED', rates: [{ eff: i.start, rate: i.rate }], cycle: 6, dayMode: 'FIXED', day: ybD(i.start).getUTCDate(), holiday: 'NEXT', method: 'BANK', bank: '', acctNo: '', calc: 'DAILY',
    repay: i.repay === 'INSTALLMENT' ? 'INSTALLMENT' : 'LUMPSUM', prin: (i.prin || []).map(x => ({ date: x.date, amount: String(x.amount) })), instCount: '4', instMonths: '6' });   // รอบ 13: วิธีคืนต้น + งวดเงินต้น
  const [o, setO] = useState(() => mkOpt(YB_INV[0]));
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(() => ivxLoad('invest_yield_tables', []));
  const [ask, setAsk] = useState(false);
  const set = (k, v) => { setO(s => ({ ...s, [k]: v })); setRows(null); setErr(''); };
  const pick = (id) => { const i = YB_INV.find(x => x.id === id); setInvId(id); setO(mkOpt(i)); setRows(null); setErr(''); };
  const method = YB_METHODS.find(m => m.v === o.method);
  const setRate = (i, patch) => set('rates', o.rates.map((r, j) => j === i ? { ...r, ...patch } : r));

  // งวดเงินต้น (รอบ 13) — สร้างงวดเท่า ๆ กันย้อนจากวันครบกำหนด · ผลรวมต้องเท่าเงินต้น (หน้าตั๋ว)
  const isInst = ybCanInst(inv) && o.repay === 'INSTALLMENT';
  const prinList = isInst ? (o.prin || []).map(x => ({ date: x.date || '', amount: Number(x.amount || 0) })) : [];
  const prinSum = Math.round(prinList.reduce((s, x) => s + x.amount, 0) * 100) / 100;
  const prinSorted = prinList.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const setPrin = (i, patch) => set('prin', o.prin.map((x, k) => k === i ? { ...x, ...patch } : x));
  const genPrin = () => {
    const n = Math.max(1, Math.floor(Number(o.instCount) || 0)), m = Math.max(1, Math.floor(Number(o.instMonths) || 0));
    const ds = []; for (let i = n - 1; i >= 0; i--) ds.push(ybAddMonths(inv.maturity, -m * i, ybD(inv.maturity).getUTCDate()));
    const each = Math.round(inv.principal / n * 100) / 100; let left = inv.principal;
    set('prin', ds.map((dt, i) => { const a = i === n - 1 ? Math.round(left * 100) / 100 : each; left -= each; return { date: dt, amount: String(a) }; }));
  };
  // ข้อความตรวจงวดเงินต้น (วันที่ไม่ซ้ำ · อยู่ในช่วงลงทุน · งวดสุดท้ายตรงวันครบกำหนด · ผลรวม = เงินต้น)
  const E880 = (found) => 'บันทึกตารางเงินต้นไม่ได้ เพราะ: (ก) งวดเงินต้นสุดท้ายต้องตรงวันครบกำหนด (ข) ทุกงวดต้องอยู่ระหว่างวันลงทุนถึงวันครบกำหนด (ค) วันที่ของแต่ละงวดห้ามซ้ำกัน — ตรวจพบ: ' + found;
  const prinErr = !isInst ? ''
    : prinList.length === 0 ? 'กำหนดงวดเงินต้นอย่างน้อย 1 งวด (กด “สร้างงวดเท่า ๆ กัน” หรือ “เพิ่มงวด”)'
    : prinList.some(x => !x.date || !(x.amount > 0)) ? 'งวดเงินต้นทุกแถวต้องมีวันที่และจำนวนเงินมากกว่า 0'
    : prinList.some(x => x.date <= inv.start || x.date > inv.maturity) ? E880('มีงวดที่วันที่อยู่นอกช่วงวันลงทุนถึงวันครบกำหนด')
    : new Set(prinList.map(x => x.date)).size !== prinList.length ? E880('มีวันที่งวดเงินต้นซ้ำกัน')
    : prinSorted[prinSorted.length - 1].date !== inv.maturity ? E880('งวดเงินต้นสุดท้ายไม่ตรงวันครบกำหนด')
    : Math.abs(inv.principal - prinSum) > 0.005 ? 'ผลรวมงวดเงินต้นต้องเท่ากับเงินต้น — เงินต้น ' + ivxMoney(inv.principal) + ' · ผลรวมงวด ' + ivxMoney(prinSum) + ' · ' + (inv.principal > prinSum ? 'ยังขาด ' : 'เกิน ') + ivxMoney(Math.abs(inv.principal - prinSum)) + ' บาท' : '';
  const generate = () => {
    if (prinErr) return setErr(prinErr);
    if (o.rates.some(r => !r.eff || ivxIsBlank(r.rate) || Number(r.rate) < 0)) return setErr('กรุณากรอกวันที่มีผลและอัตราดอกเบี้ย (ไม่ติดลบ) ให้ครบทุกแถว');
    if (o.rates.some(r => r.eff < inv.start || r.eff >= inv.maturity)) return setErr('วันที่อัตรามีผลต้องอยู่ระหว่างวันลงทุนถึงก่อนวันครบกำหนด');
    if (o.dayMode === 'FIXED' && (!(Number(o.day) >= 1 && Number(o.day) <= 31))) return setErr('วันรับต้องเป็น 1–31');
    setErr(''); setRows(ybBuild(inv, o));
  };
  const total = rows ? rows.reduce((s, r) => s + r.interest, 0) : 0;
  const exist = saved.find(s => s.invId === invId && !s.revised);
  const doSave = () => {
    const rec = { id: ivxUid('YLD'), invId, invName: inv.name, opts: o, rows, prinRows: isInst ? prinSorted : [], total, createdAt: ivxToday(), createdBy: IVX_USER, revised: false };
    const next = [rec, ...saved.map(s => s.invId === invId ? { ...s, revised: true } : s)];
    setSaved(next); ivxSave('invest_yield_tables', next); setAsk(false);
    audit.log({ action: 'create', module: 'การเงินการลงทุน — ตารางรับผลตอบแทน', target: invId, summary: 'สร้างตารางรับผลตอบแทน ' + rows.length + ' งวด' + (isInst ? ' + งวดเงินต้น ' + prinSorted.length + ' งวด' : '') });
    ivSuccess('บันทึกข้อมูลเรียบร้อยแล้ว', 'บันทึกตารางรับผลตอบแทนของ ' + inv.name + ' ' + rows.length + ' งวด' + (isInst ? ' และงวดเงินต้น ' + prinSorted.length + ' งวด' : ''));
  };

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(360px, 1fr) minmax(0, 1.6fr)', gap: 12, alignItems: 'start' }}>
        <IvSection icon="shares" title="ตั้งเงื่อนไข">
          <div style={{ display: 'grid', gap: 12, padding: '4px 2px' }}>
            <IvField label="รายการลงทุน (ข้อมูลตัวอย่าง)" required>
              <select className="cfg-input" value={invId} onChange={(e) => pick(e.target.value)}>{YB_INV.map(i => <option key={i.id} value={i.id}>{i.id} · {i.name}</option>)}</select>
            </IvField>
            <div className="muted" style={{ fontSize: 12 }}>เงินต้น {ivxMoney(inv.principal)} บาท · ลงทุน {ivxDate(inv.start)} · ครบกำหนด {ivxDate(inv.maturity)}</div>

            {ybCanInst(inv) && (
              <IvField label="วิธีคืนต้น" required hint={isInst ? 'ทยอยคืนเป็นงวด: ดอกเบี้ยคิดจากต้นคงเหลือ · งวดเงินต้นสุดท้ายต้องตรงวันครบกำหนด และทำผ่านการไถ่ถอน' : 'คืนครั้งเดียว: รับเงินต้นทั้งก้อนตอนครบกำหนด'}>
                <div className="seg">{[{ v: 'LUMPSUM', l: 'คืนครั้งเดียว' }, { v: 'INSTALLMENT', l: 'ทยอยคืนเป็นงวด' }].map(t => <button key={t.v} type="button" className={"seg-btn" + (o.repay === t.v ? ' active' : '')}
                  onClick={() => set('repay', t.v)}>{t.l}</button>)}</div>
              </IvField>
            )}
            {isInst && (
              <div style={{ border: '1px solid var(--divider)', borderRadius: 4, padding: 10, display: 'grid', gap: 8 }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>งวดเงินต้น (วันที่ · จำนวนเงิน)</div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'end', flexWrap: 'wrap' }}>
                  <IvField label="จำนวนงวด"><input className="cfg-input mono" type="number" min="1" style={{ width: 70, textAlign: 'right' }} value={o.instCount} onChange={(e) => set('instCount', e.target.value)} /></IvField>
                  <IvField label="ทุกกี่เดือน"><input className="cfg-input mono" type="number" min="1" style={{ width: 70, textAlign: 'right' }} value={o.instMonths} onChange={(e) => set('instMonths', e.target.value)} /></IvField>
                  <button type="button" className="btn sm" onClick={genPrin}>สร้างงวดเท่า ๆ กัน</button>
                </div>
                {(o.prin || []).map((x, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 130px 32px', gap: 8, alignItems: 'center' }}>
                    <ThaiDateField value={x.date} onChange={(v) => setPrin(i, { date: v })} />
                    <input className="cfg-input mono" type="number" min="0" step="any" style={{ textAlign: 'right' }} aria-label={'จำนวนเงินต้นงวดที่ ' + (i + 1)} value={x.amount} onChange={(e) => setPrin(i, { amount: e.target.value })} />
                    <button type="button" className="btn sm" title="เอางวดนี้ออก" aria-label="เอางวดนี้ออก" onClick={() => set('prin', o.prin.filter((_, k) => k !== i))}><Icon name="close" size={12} /></button>
                  </div>
                ))}
                <button type="button" className="btn dashed sm" onClick={() => set('prin', [...(o.prin || []), { date: '', amount: '' }])}><Icon name="plus" size={12} /> เพิ่มงวด</button>
                <div className="muted" style={{ fontSize: 12 }}>ผลรวมงวดเงินต้น <b className="mono">{ivxMoney(prinSum)}</b> จากเงินต้น <b className="mono">{ivxMoney(inv.principal)}</b> บาท{Math.abs(inv.principal - prinSum) > 0.005 ? ' · ' + (inv.principal > prinSum ? 'ยังขาด ' : 'เกิน ') + ivxMoney(Math.abs(inv.principal - prinSum)) + ' บาท' : ' · ครบถ้วน'}</div>
              </div>
            )}

            <IvField label="อัตราดอกเบี้ย" required hint={o.rateType === 'FIXED' ? 'อัตราเดียวตลอดอายุ' : o.rateType === 'FLOAT' ? 'ลอยตัว: ใส่อัตราใหม่พร้อมวันที่มีผลทุกครั้งที่อัตราเปลี่ยน' : 'ขั้นบันได: กำหนดอัตราตามช่วงเวลาล่วงหน้า'}>
              <div className="seg">{YB_RATE_TYPES.map(t => <button key={t.v} type="button" className={"seg-btn" + (o.rateType === t.v ? ' active' : '')}
                onClick={() => { set('rateType', t.v); if (t.v === 'FIXED') setO(s => ({ ...s, rateType: 'FIXED', rates: [s.rates[0]] })); else if (o.rates.length < 2) setO(s => ({ ...s, rateType: t.v, rates: [...s.rates, { eff: ybAddMonths(inv.start, 6), rate: '' }] })); }}>{t.l}</button>)}</div>
            </IvField>
            {o.rates.map((r, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 120px 32px', gap: 8, alignItems: 'end' }}>
                <IvField label={i === 0 ? 'วันที่มีผล' : 'วันที่มีผลช่วงที่ ' + (i + 1)}>{i === 0 ? <div className="dat-read">{ivxDate(r.eff)}</div> : <ThaiDateField value={r.eff} onChange={(v) => setRate(i, { eff: v })} />}</IvField>
                <IvField label="อัตรา (% ต่อปี)"><input className="cfg-input mono" type="number" min="0" step="0.01" style={{ textAlign: 'right' }} value={r.rate} onChange={(e) => setRate(i, { rate: e.target.value })} /></IvField>
                {i > 0 ? <button type="button" className="btn sm" title="เอาช่วงนี้ออก" onClick={() => set('rates', o.rates.filter((_, j) => j !== i))}><Icon name="close" size={12} /></button> : <span />}
              </div>
            ))}
            {o.rateType !== 'FIXED' && <button type="button" className="btn dashed sm" onClick={() => set('rates', [...o.rates, { eff: ybAddMonths(inv.start, 6 * o.rates.length), rate: '' }])}><Icon name="plus" size={12} /> เพิ่มช่วงอัตรา</button>}

            <IvField label="รอบรับผลตอบแทน" required>
              <select className="cfg-input" value={o.cycle} onChange={(e) => set('cycle', Number(e.target.value))}>{YB_CYCLES.map(c => <option key={c.v} value={c.v}>{c.l}</option>)}</select>
            </IvField>
            <IvField label="วันรับ" required hint="ใช้กำหนดวันครบรอบของแต่ละงวด">
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <select className="cfg-input" style={{ flex: 1 }} value={o.dayMode} onChange={(e) => set('dayMode', e.target.value)}>
                  <option value="FIXED">ทุกวันที่… (กำหนดเอง)</option><option value="ANNIV">ตามวันที่ลงทุนของทุกเดือน</option>
                </select>
                {o.dayMode === 'FIXED' && <input className="cfg-input mono" type="number" min="1" max="31" style={{ width: 80, textAlign: 'right' }} value={o.day} onChange={(e) => set('day', e.target.value)} />}
              </div>
            </IvField>
            <IvField label="เมื่อวันรับตรงวันหยุด" hint="วันหยุดอ้างอิงปฏิทินวันหยุดกลางของระบบ (ตัวอย่างนี้นับเสาร์-อาทิตย์เป็นวันหยุด)">
              <select className="cfg-input" value={o.holiday} onChange={(e) => set('holiday', e.target.value)}>{YB_DAYRULES.map(c => <option key={c.v} value={c.v}>{c.l}</option>)}</select>
            </IvField>
            <IvField label="วิธีรับดอกเบี้ย" required>
              <select className="cfg-input" value={o.method} onChange={(e) => set('method', e.target.value)}>{YB_METHODS.map(c => <option key={c.v} value={c.v}>{c.l}</option>)}</select>
            </IvField>
            {method && method.pay && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <IvField label="ธนาคารที่รับดอกเบี้ย"><IvBankSelect value={o.bank} onChange={(v) => set('bank', v)} /></IvField>
                <IvField label="เลขที่บัญชี"><input className="cfg-input mono" value={o.acctNo} placeholder="xxx-x-xxxxx-x" onChange={(e) => set('acctNo', e.target.value)} /></IvField>
              </div>
            )}
            <IvField label="วิธีคิดดอกเบี้ย" required>
              <div className="seg">{[{ v: 'DAILY', l: 'รายวัน' }, { v: 'MONTHLY', l: 'รายเดือน' }].map(t => <button key={t.v} type="button" className={"seg-btn" + (o.calc === t.v ? ' active' : '')} onClick={() => set('calc', t.v)}>{t.l}</button>)}</div>
            </IvField>
            {err && <div className="dep-error"><Icon name="info" size={13} /> {err}</div>}
            <button type="button" className="btn primary" onClick={generate}>สร้างตารางรับผลตอบแทน</button>
          </div>
        </IvSection>

        <IvSection icon="shares" title="ตารางรับผลตอบแทน" count={rows ? rows.length + ' งวด' : null}
          right={rows ? <button type="button" className="btn primary sm" onClick={() => setAsk(true)}><Icon name="check" /> บันทึกตาราง</button> : null}>
          {!rows && <div className="empty-state" style={{ padding: 36 }}>— ตั้งเงื่อนไขทางซ้าย แล้วกด “สร้างตารางรับผลตอบแทน” —</div>}
          {rows && (
            <div className="table-wrap"><div className="table-scroll">
              <table className="tbl" style={{ minWidth: 760 }}>
                <thead><tr><th className="center" style={{ width: 50 }}>งวด</th><th>ช่วงคิดดอกเบี้ย</th><th className="center" style={{ width: 60 }}>วัน</th><th className="right" style={{ width: 70 }}>อัตรา</th><th className="right" style={{ width: 130 }}>เงินต้นที่ใช้คิด</th><th className="right" style={{ width: 120 }}>ดอกเบี้ย</th><th style={{ width: 150 }}>วันรับ</th><th className="right" style={{ width: 120 }}>ยอดรับ</th></tr></thead>
                <tbody>
                  {rows.map(r => (
                    <tr key={r.n}>
                      <td className="center">{r.n}</td>
                      <td style={{ fontSize: 12 }}>{ivxDate(r.from)} – {ivxDate(r.to)}{r.note && <div className="muted" style={{ fontSize: 11 }}>{r.note}</div>}</td>
                      <td className="center mono">{r.days}</td>
                      <td className="right mono">{r.rate.toFixed(2)}%</td>
                      <td className="right mono">{ivxMoney(r.base)}</td>
                      <td className="right mono">{ivxMoney(r.interest)}</td>
                      <td style={{ fontSize: 12 }}>{ivxDate(r.due)} ({ybDow(r.due)}){r.moved && <div className="muted" style={{ fontSize: 11 }}>ปรับจาก {ivxDate(r.to)} ({ybDow(r.to)})</div>}</td>
                      <td className="right mono">{ivxMoney(r.paid)}</td>
                    </tr>
                  ))}
                  <tr style={{ fontWeight: 600 }}><td colSpan="5" className="right">รวมดอกเบี้ยตลอดอายุ</td><td className="right mono">{ivxMoney(total)}</td><td /><td className="right mono">{ivxMoney(rows.reduce((s, r) => s + r.paid, 0))}</td></tr>
                </tbody>
              </table>
            </div></div>
          )}
          {rows && isInst && (
            <div className="table-wrap" style={{ marginTop: 12 }}><div className="table-scroll">
              <table className="tbl" style={{ minWidth: 520 }}>
                <thead><tr><th className="center" style={{ width: 50 }}>งวด</th><th>วันที่รับเงินต้น</th><th className="right" style={{ width: 150 }}>เงินต้นที่คืน</th><th className="right" style={{ width: 150 }}>ต้นคงเหลือหลังงวดนี้</th><th>หมายเหตุ</th></tr></thead>
                <tbody>
                  {prinSorted.map((x, i) => (
                    <tr key={i}>
                      <td className="center">{i + 1}</td>
                      <td style={{ fontSize: 12 }}>{ivxDate(x.date)} ({ybDow(x.date)})</td>
                      <td className="right mono">{ivxMoney(x.amount)}</td>
                      <td className="right mono">{ivxMoney(Math.round((inv.principal - prinSorted.slice(0, i + 1).reduce((s, y) => s + y.amount, 0)) * 100) / 100)}</td>
                      <td style={{ fontSize: 12 }}>{i === prinSorted.length - 1 ? 'งวดสุดท้าย — ทำผ่านการไถ่ถอน' : ''}</td>
                    </tr>
                  ))}
                  <tr style={{ fontWeight: 600 }}><td colSpan="2" className="right">รวมเงินต้น</td><td className="right mono">{ivxMoney(prinSum)}</td><td colSpan="2" className="muted" style={{ fontSize: 12 }}>ดอกเบี้ยแต่ละงวดคิดจากต้นคงเหลือ · คืนต้นตรงวันรับดอกเบี้ย งวดนั้นยังคิดจากต้นก่อนคืน</td></tr>
                </tbody>
              </table>
            </div></div>
          )}
          {exist && !rows && <div className="muted" style={{ fontSize: 12, padding: '0 4px 8px' }}>รายการนี้มีตารางที่บันทึกไว้แล้ว ({exist.rows.length} งวด · {ivxDate(exist.createdAt)}) — สร้างใหม่แล้วบันทึกจะแทนที่ด้วยตารางใหม่ (ตารางเดิมเก็บเป็นฉบับก่อนปรับปรุง)</div>}
        </IvSection>
      </div>
      {saved.length > 0 && (
        <IvSection icon="shares" title="ตารางที่บันทึกไว้" count={saved.length}>
          <div className="table-wrap"><div className="table-scroll"><table className="tbl">
            <thead><tr><th>รายการลงทุน</th><th>อัตรา</th><th className="center">งวด</th><th className="right">ดอกเบี้ยรวม</th><th>บันทึกเมื่อ</th><th className="center">สถานะ</th></tr></thead>
            <tbody>{saved.map(s => (
              <tr key={s.id} className={s.revised ? 'dat-off' : undefined}>
                <td>{s.invId} · {s.invName}{s.prinRows && s.prinRows.length > 0 && <div className="muted" style={{ fontSize: 11 }}>ทยอยคืนเงินต้น {s.prinRows.length} งวด</div>}</td><td>{(YB_RATE_TYPES.find(x => x.v === s.opts.rateType) || {}).l}</td><td className="center">{s.rows.length}</td>
                <td className="right mono">{ivxMoney(s.total)}</td><td style={{ fontSize: 12 }}>{ivxDate(s.createdAt)} โดย {s.createdBy}</td>
                <td className="center">{s.revised ? <span className="chip">ฉบับก่อนปรับปรุง</span> : <span className="chip success"><span className="dot-c" />ใช้งานอยู่</span>}</td>
              </tr>))}</tbody>
          </table></div></div>
        </IvSection>
      )}
      {ask && <IvxConfirm title="บันทึกตารางรับผลตอบแทน?" sub={inv.id + ' · ' + inv.name} okLabel="ยืนยันบันทึก" onClose={() => setAsk(false)} onOk={doSave}
        text={exist ? 'รายการนี้มีตารางเดิมอยู่แล้ว การบันทึกจะแทนที่ด้วยตารางใหม่ ตารางเดิมเก็บไว้เป็นฉบับก่อนปรับปรุง' : 'จะบันทึกตาราง ' + rows.length + ' งวด รวมดอกเบี้ย ' + ivxMoney(total) + ' บาท'} />}
    </>
  );
}

// ─── ตั้งค้างรับรายเดือน ───────────────────────────────────────────────
function YbAccrual({ onToast, audit }) {
  const [month, setMonth] = useState('2026-05');
  const [runs, setRuns] = useState(() => ivxLoad('invest_accrual_runs', []));
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState('');
  const asof = ybEOM(month + '-01');
  const dayBase = Number((ivxLoad('invest_cfg_system', () => ({})) || {}).dayBase) || 365;
  // วันเริ่มนับ = วันครบงวดก่อนหน้า (ไม่ขึ้นกับวันรับเงินจริง) · ตั้งยอดสะสมถึงสิ้นเดือน และกลับรายการยอดที่ตั้งเดือนก่อน (วิธีนี้ใช้จนกว่าฝ่ายบัญชียืนยัน)
  const prevDue = { 'INV-2570-0001': '2026-04-30', 'INV-2570-0002': '2026-03-01', 'INV-2570-0003': '2026-02-10', 'INV-2569-0091': '2026-01-15' };
  const prior = runs.filter(r => r.month < month && !r.cancelled).sort((a, b) => (a.month < b.month ? 1 : -1));
  const rows = YB_INV.map(i => {
    const reverse = prior[0] ? ((prior[0].lines.find(l => l.id === i.id) || {}).amount || 0) : 0;
    const from = prevDue[i.id] > i.start ? prevDue[i.id] : i.start;
    const days = Math.max(0, ybDiff(from, asof));
    // รอบ 13 (BR-INV-089): รายการทยอยคืนต้น — ดอกเบี้ยค้างรับคิดจากต้นคงเหลือ (หักงวดเงินต้นที่ถึงกำหนดแล้วถึงวันคิด) · ช่วงที่มีวันคืนต้นกลางช่วงแบ่งตามวันจริง
    const pr = (i.prin || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const cuts = [from, ...pr.map(x => x.date).filter(d => d > from && d < asof), asof];
    let total = 0;
    for (let j = 1; j < cuts.length; j++) total += (i.principal - pr.filter(x => x.date <= cuts[j - 1]).reduce((s, x) => s + x.amount, 0)) * i.rate / 100 * ybDiff(cuts[j - 1], cuts[j]) / dayBase;
    total = ivxRound(days > 0 ? total : 0, 2);
    const principalLeft = i.principal - pr.filter(x => x.date <= asof).reduce((s, x) => s + x.amount, 0);
    return { ...i, principal: principalLeft, from, days, total, reverse, amount: total };
  });
  const sum = rows.reduce((s, r) => s + r.amount, 0);
  const sumRev = rows.reduce((s, r) => s + r.reverse, 0);
  const done = runs.find(r => r.month === month && !r.cancelled);
  const doRun = () => {
    const rec = { id: 'ACR-' + month.replace('-', '') + '-' + (runs.length + 1), month, asof, lines: rows.map(r => ({ id: r.id, amount: r.amount })), total: sum, by: IVX_USER, at: ivxToday(), cancelled: false };
    const next = [rec, ...runs]; setRuns(next); ivxSave('invest_accrual_runs', next); setAsk(false);
    audit.log({ action: 'create', module: 'การเงินการลงทุน — ตั้งค้างรับรายเดือน', target: rec.id, summary: 'ตั้งดอกเบี้ยค้างรับ ' + month });
    ivSuccess('ตั้งค้างรับเรียบร้อยแล้ว', 'ตั้งดอกเบี้ยค้างรับเดือน ' + month + ' รวม ' + ivxMoney(sum) + ' บาท และส่งรายการไประบบบัญชีแล้ว');
  };
  return (
    <>
      <IvSection icon="shares" title="ตั้งดอกเบี้ยค้างรับประจำเดือน" right={<>
        <select className="filter-select" value={month} onChange={(e) => { setMonth(e.target.value); setErr(''); }}>
          {['2026-03', '2026-04', '2026-05', '2026-06'].map(m => <option key={m} value={m}>{IVX_MONTHS[Number(m.slice(5)) - 1]} {Number(m.slice(0, 4)) + 543}</option>)}
        </select>
        <button type="button" className="btn primary sm" disabled={!!done || sum <= 0} onClick={() => setAsk(true)} title={done ? 'เดือนนี้ตั้งค้างรับแล้ว' : undefined}><Icon name="check" /> ตั้งค้างรับและส่งบัญชี</button>
      </>}>
        {done && <div className="dat-warn" style={{ margin: '0 0 10px' }}><Icon name="info" size={14} /><span>เดือนนี้ตั้งค้างรับแล้ว ({done.id} · {ivxDate(done.at)} โดย {done.by}) — ตั้งซ้ำไม่ได้</span></div>}
        <div className="muted" style={{ fontSize: 12, margin: '0 2px 8px' }}>คิดถึงวันที่ {ivxDate(asof)} · ฐาน {dayBase} วัน · ข้อมูลตัวอย่าง</div>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 820 }}>
          <thead><tr><th>รายการลงทุน</th><th className="right">เงินต้น (ต้นคงเหลือ ณ วันคิด · ดอกเบี้ยคิดแบ่งช่วงตามวันคืนต้น)</th><th className="right">อัตรา</th><th>นับตั้งแต่ (วันครบงวดก่อนหน้า)</th><th className="center">วัน</th><th className="right">ตั้งค้างรับสะสมถึงสิ้นเดือน</th><th className="right">กลับรายการยอดเดือนก่อน</th></tr></thead>
          <tbody>
            {rows.map(r => <tr key={r.id}><td>{r.id} · {r.name}</td><td className="right mono">{ivxMoney(r.principal)}</td><td className="right mono">{r.rate.toFixed(2)}%</td><td style={{ fontSize: 12 }}>{ivxDate(r.from)}</td><td className="center mono">{r.days}</td><td className="right mono"><b>{ivxMoney(r.amount)}</b></td><td className="right mono">{r.reverse ? '− ' + ivxMoney(r.reverse) : <span className="muted">—</span>}</td></tr>)}
            <tr style={{ fontWeight: 600 }}><td colSpan="5" className="right">รวมตั้งค้างรับเดือนนี้</td><td className="right mono">{ivxMoney(sum)}</td><td className="right mono">{sumRev ? '− ' + ivxMoney(sumRev) : '—'}</td></tr>
          </tbody>
        </table></div></div>
      </IvSection>
      {runs.length > 0 && (
        <IvSection icon="shares" title="ประวัติการตั้งค้างรับ" count={runs.length}>
          <div className="table-wrap"><div className="table-scroll"><table className="tbl"><thead><tr><th>เลขที่</th><th>เดือน</th><th className="right">ยอดรวม</th><th>ผู้ทำ</th><th>วันที่</th></tr></thead>
            <tbody>{runs.map(r => <tr key={r.id}><td className="mono">{r.id}</td><td>{IVX_MONTHS[Number(r.month.slice(5)) - 1]} {Number(r.month.slice(0, 4)) + 543}</td><td className="right mono">{ivxMoney(r.total)}</td><td>{r.by}</td><td>{ivxDate(r.at)}</td></tr>)}</tbody></table></div></div>
        </IvSection>
      )}
      {ask && <IvxConfirm title="ตั้งดอกเบี้ยค้างรับ?" sub={'เดือน ' + month} okLabel="ยืนยันตั้งค้างรับ" onClose={() => setAsk(false)} onOk={doRun}
        text={'จะตั้งดอกเบี้ยค้างรับรวม ' + ivxMoney(sum) + ' บาท' + (sumRev ? ' พร้อมกลับรายการยอดที่ตั้งเดือนก่อน ' + ivxMoney(sumRev) + ' บาท' : '') + ' และส่งรายการไประบบบัญชี การตั้งแล้วแก้ไม่ได้ ต้องกลับรายการเท่านั้น'} />}
    </>
  );
}

Object.assign(window, { IvYieldBuilderPage });
})();
