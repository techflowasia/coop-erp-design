// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › ดอกเบี้ย — ประมาณการดอกเบี้ย (Interest Projection)
//  ดูข้อมูลการประมาณการดอกเบี้ยจ่าย แยกตามประเภทเงินฝากแต่ละประเภท
//  • ภาพรวม: สรุปประมาณการทั้งระบบ + ตารางรายประเภท
//  • เรียกดูรายการประมาณการรายบัญชีของแต่ละประเภทได้ (drill-down)
// ════════════════════════════════════════════════════════════════════

// ช่วงประมาณการ — คิดจากวันทำการ (ไม่นับวันที่ผ่านไปแล้ว / ไม่ fix ปี)
function depProjPeriods() {
  const today = String(window.DEP_OPS_TODAY || window.DEPOSIT_WORKING_DATE || new Date().toISOString()).slice(0, 10);
  const y = Number(today.slice(0, 4)), be = (n) => n + 543;
  const half = today.slice(5) <= '06-30' ? y + '-06-30' : y + '-12-31';
  return [
    { id: 'round', label: 'คงเหลือถึงสิ้นงวดนี้ (' + (half.slice(5) === '06-30' ? '30 มิ.ย. ' : '31 ธ.ค. ') + be(y) + ')', from: today, to: half },
    { id: 'rest',  label: 'คงเหลือถึงสิ้นปี ' + be(y), from: today, to: y + '-12-31' },
    { id: 'next',  label: 'ทั้งปี ' + be(y + 1), from: (y + 1) + '-01-01', to: (y + 1) + '-12-31' },
    { id: 'custom', label: 'กำหนดช่วงเอง', from: '', to: '' },
  ];
}
const depProjNextDay = (iso) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
// จุดเปลี่ยนอัตราในช่วง (วันที่มีผล / วันถัดจากวันสิ้นสุด ของทุกแถวในตารางอัตรา)
function depProjBreaks(from, to) {
  const set = new Set([from]);
  try {
    (window.depIntTables ? window.depIntTables() : []).forEach(t => (t.rows || []).forEach(r => {
      if (r.effectiveDate && r.effectiveDate > from && r.effectiveDate <= to) set.add(r.effectiveDate);
      if (r.endDate) { const n = depProjNextDay(r.endDate); if (n > from && n <= to) set.add(n); }
    }));
  } catch (e) {}
  return [...set].sort();
}

// สร้างบรรทัดประมาณการรายบัญชี (ยอดคงเหลือ × อัตรา% × วัน ÷ ฐานวัน, หักภาษี)
// อัตรา/ภาษี/ฐานวัน ใช้กฎเดียวกับหน้าคำนวณ–จ่ายดอกเบี้ย (depIntRuleOf) — แยกคิดตามช่วงที่อัตราเปลี่ยน (เช่น โปรโมชัน / อัตราใหม่กลางงวด)
function depProjLine(a, from, to, breaks) {
  const ruleAt = (d) => (typeof window.depIntRuleOf === 'function') ? window.depIntRuleOf(a, d)
    : { rate: Number(a.rate) || 0, taxRate: window.depTaxRate(a.typeCode), dayBase: 365 };
  let days = 0, gross = 0, tax = 0, rateDays = 0, taxRate = 0, dayBase = 365;
  if (from && to && to >= from) {
    const bs = breaks || [from];
    bs.forEach((st, i) => {
      const en = i < bs.length - 1 ? bs[i + 1] : depProjNextDay(to);   // ไม่รวมวัน en
      const d = window.depDaysBetween(st, en);
      if (d <= 0) return;
      const r = ruleAt(st);
      const g = a.balance * (r.rate / 100) * d / (r.dayBase || 365);
      days += d; gross += g; tax += g * r.taxRate; rateDays += r.rate * d;
      taxRate = Math.max(taxRate, r.taxRate); dayBase = r.dayBase || 365;
    });
  }
  return { accNo: a.accNo, member: a.member, name: a.name, dept: a.dept, type: a.type, typeCode: a.typeCode,
    balance: a.balance, rate: days ? rateDays / days : (ruleAt(from || to).rate || 0), days, taxRate, dayBase, gross, tax, net: gross - tax,
    projectName: a.projectCode ? (a.projectName || a.projectCode) : '' };
}
// ป้ายภาษีจากค่าจริงของบัญชีในกลุ่ม
const depProjTaxLabel = (rows) => {
  const rs = [...new Set(rows.filter(r => r.tax > 0 || r.taxRate > 0).map(r => +(r.taxRate * 100).toFixed(2)))].sort((x, y) => x - y);
  return rs.length ? 'หักภาษี ณ ที่จ่าย ' + rs.join(' / ') + '%' : '';
};
const depProjSum = (rows, k) => rows.reduce((s, x) => s + (x[k] || 0), 0);

// รอบจ่ายดอกเบี้ยถัดไป — งวดครึ่งปี (1 ม.ค.–30 มิ.ย. / 1 ก.ค.–31 ธ.ค.) · วันทำการเดียวกับหน้าคำนวณ/จ่ายดอกเบี้ย
function depNextPayRound() {
  const today = String(window.DEP_OPS_TODAY || window.DEPOSIT_WORKING_DATE || new Date().toISOString()).slice(0, 10);
  const y = Number(today.slice(0, 4)), md = today.slice(5);
  const first = md <= '06-30';
  return { today, from: first ? y + '-01-01' : y + '-07-01', to: first ? y + '-06-30' : y + '-12-31' };
}
// ประมาณการจ่ายดอกเบี้ยล่วงหน้า — ยอดที่ต้องจ่ายในรอบ = ชุดที่คำนวณแล้วรอจ่าย + ประมาณการส่วนที่ยังไม่ได้คำนวณ
// • ไม่นับซ้ำช่วงที่จ่ายแล้ว / คำนวณแล้ว (ดูจากชุดคำนวณดอกเบี้ย และวันจ่ายดอกเบี้ยล่าสุดของบัญชี)
// • เงินฝากประจำนับเฉพาะบัญชีที่ครบกำหนดภายในรอบ · ประเภทที่ไม่ให้ดอกเบี้ยไม่นับ
function depAdvPlan(accounts, from, to, today) {
  let runs = window.depIntLoad ? window.depIntLoad() : [];
  try { if (typeof depFreezeRuns === 'function') runs = depFreezeRuns(runs, accounts); } catch (e) {}
  const scopeOf = (r) => { try { return typeof depScopeFilter === 'function' ? depScopeFilter(accounts, r.scopeCode || r.scope) : []; } catch (e) { return []; } };
  const cover = {}, pend = {};
  runs.forEach(r => {
    if (!r.toDate || (r.status !== 'posted' && r.status !== 'calculated')) return;
    const ls = r.acctLines || scopeOf(r).map(a => ({ accNo: a.accNo }));
    ls.forEach(l => {
      if (!cover[l.accNo] || r.toDate > cover[l.accNo]) cover[l.accNo] = r.toDate;
      if (r.status === 'calculated' && r.toDate >= from && r.toDate <= to) {
        const p = pend[l.accNo] || { gross: 0, tax: 0, net: 0, runs: [] };
        p.gross += l.gross || 0; p.tax += l.tax || 0; p.net += l.net || 0; if (!p.runs.includes(r.id)) p.runs.push(r.id);
        pend[l.accNo] = p;
      }
    });
  });
  const skip = { term: 0, noint: 0 };
  const lines = [];
  accounts.forEach(a => {
    let end = to;
    let rule = null;
    try { rule = window.dpcRules ? window.dpcRules(a, { type: 'deposit', date: to, amt: 0, moves: [] }) : null; } catch (e) {}
    const isTerm = rule ? rule.isTerm : !!(window.depIsFixedType && window.depIsFixedType(a.typeCode));
    if (isTerm) {
      const m = rule ? rule.maturity : a.maturityDate;
      if (!m || m < today || m > to) { skip.term++; return; }
      end = m;
    }
    let st = from;
    if (cover[a.accNo]) { const n = depProjNextDay(cover[a.accNo]); if (n > st) st = n; }
    if (a.lastIntDate) { const n = depProjNextDay(a.lastIntDate); if (n > st) st = n; }
    const proj = st <= end ? depProjLine(a, st, end, depProjBreaks(st, end)) : { ...depProjLine(a, end, end, [end]), days: 0, gross: 0, tax: 0, net: 0 };
    const p = pend[a.accNo] || { gross: 0, tax: 0, net: 0, runs: [] };
    if (proj.net + p.net <= 0) { skip.noint++; return; }
    lines.push({ ...proj, from: st <= end ? st : '', end, pendNet: p.net, pendRuns: p.runs, projNet: proj.net,
      gross: proj.gross + p.gross, tax: proj.tax + p.tax, net: proj.net + p.net });
  });
  return { lines, skip, runs: [...new Set(Object.values(pend).flatMap(p => p.runs))] };
}
function DepInterestProjectionPage({ onToast, mode }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const adv = mode === 'advance';
  const PJ_MODULE = adv ? 'เงินฝาก — ประมาณการจ่ายดอกเบี้ยล่วงหน้า' : 'เงินฝาก — ประมาณการดอกเบี้ย';
  const nxt = adv ? depNextPayRound() : null;
  const [accounts] = useState(window.depTxnLoadAccounts);
  const PERIODS = useMemo(depProjPeriods, []);
  const [periodId, setPeriodId] = useState(adv ? 'custom' : 'rest');
  const period = PERIODS.find(p => p.id === periodId);
  const [fromDate, setFromDate] = useState(adv ? nxt.from : PERIODS[1].from);
  const today = adv ? nxt.today : String(window.DEP_OPS_TODAY || '').slice(0, 10);
  const [toDate, setToDate] = useState(adv ? nxt.to : PERIODS[1].to);
  // ตัวกรองแบบระบบเดิม (เฉพาะประมาณการจ่ายล่วงหน้า): สาขา · ช่วงวันที่ · ช่วงประเภท → กด "ประมวลผล"
  const allTypes = useMemo(() => (window.datLoad ? window.datLoad() : (window.DEP_ACCTYPE_SEED || [])).filter(t => t.enabled !== false), []);
  const [branch, setBranch] = useState('สำนักงานใหญ่');
  const [appliedBranch, setAppliedBranch] = useState('สำนักงานใหญ่'); // สาขาที่ใช้กรองจริง (หลังกด "ประมวลผล")
  const [dFrom, setDFrom] = useState(adv ? nxt.from : '');
  const [dTo, setDTo] = useState(adv ? nxt.to : '');
  const [tFrom, setTFrom] = useState(allTypes[0] ? allTypes[0].code : '');
  const [tTo, setTTo] = useState(allTypes.length ? allTypes[allTypes.length - 1].code : '');
  const [range, setRange] = useState(() => ({ a: 0, b: allTypes.length - 1 }));
  // สาขา — แสดงเมื่อระบบมีข้อมูลหลายสาขาเท่านั้น
  const branches = window.DEP_BRANCHES || [...new Set(accounts.map(a => a.branch).filter(Boolean))];
  const hasBranch = branches.length > 1;
  const runAdv = () => {
    let a = allTypes.findIndex(t => t.code === tFrom), b = allTypes.findIndex(t => t.code === tTo);
    if (a > b) { const x = a; a = b; b = x; }
    setFromDate(dFrom); setToDate(dTo); setRange({ a, b }); setAppliedBranch(branch);
    onToast && onToast('ประมวลผลประมาณการจ่ายดอกเบี้ยล่วงหน้าแล้ว');
    audit.log({ action: 'process', module: PJ_MODULE, target: 'ช่วง ' + (dFrom ? fmt.date(dFrom) : '—') + ' – ' + (dTo ? fmt.date(dTo) : '—'),
      summary: 'ประมวลผลประมาณการ · สาขา ' + branch + ' · ประเภท ' + tFrom + '–' + tTo });
  };
  const exportCsv = () => {
    const head = ['ประเภท', 'เลขที่บัญชี', 'สมาชิก', 'ชื่อบัญชี', 'ยอดคงเหลือ', 'อัตรา%', 'ประมาณการตั้งแต่', 'วัน', 'คำนวณแล้ว (รอจ่าย)', 'ประมาณการเพิ่ม', 'ดอกเบี้ย', 'ภาษี', 'สุทธิ'];
    const rows = byType.flatMap(t => t.rows.map(l => [t.name, l.accNo, l.member, l.name, l.balance.toFixed(2), l.rate.toFixed(2), l.from || '', l.days, (l.pendNet || 0).toFixed(2), (l.projNet || 0).toFixed(2), l.gross.toFixed(2), l.tax.toFixed(2), l.net.toFixed(2)]));
    const csv = '\ufeff' + [head, ...rows].map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const el = document.createElement('a'); el.href = url; el.download = 'ประมาณการจ่ายดอกเบี้ยล่วงหน้า_' + toDate + '.csv';
    document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast && onToast('ส่งออกประมาณการจ่ายดอกเบี้ยล่วงหน้า ' + rows.length + ' บัญชี');
    audit.log({ action: 'export', module: PJ_MODULE, target: 'ไฟล์ Excel ถึง ' + (toDate ? fmt.date(toDate) : '—'), summary: 'ส่งออกประมาณการ ' + rows.length + ' บัญชี' });
  };
  const [openType, setOpenType] = useState(null); // typeCode ที่กำลังดูรายละเอียด

  // ช่วงวันจริงที่ใช้คำนวณ
  const from = periodId === 'custom' ? fromDate : period.from;
  const to = periodId === 'custom' ? toDate : period.to;
  // นับรวมวันแรกและวันสุดท้าย — ตรงกับหน้า "คำนวณดอกเบี้ย" (เลือกวันเดียวกัน = 1 วัน)
  const days = (from && to && to >= from) ? window.depDaysBetween(from, to) + 1 : 0;
  const breaks = useMemo(() => (days ? depProjBreaks(from, to) : [from]), [from, to, days]);

  // บัญชีใช้งานอยู่ + บรรทัดประมาณการ
  const plan = useMemo(() => {
    const act = accounts.filter(a => a.status === 'active')
      // กรองสาขา (เฉพาะประมาณการจ่ายล่วงหน้า) — บัญชีที่ไม่ระบุสาขาถือเป็นสำนักงานใหญ่
      .filter(a => !adv || !hasBranch || (a.branch || 'สำนักงานใหญ่') === appliedBranch);
    if (adv) return depAdvPlan(act, from, to, today);
    return { lines: act.map(a => depProjLine(a, from, to, breaks)), skip: null, runs: [] };
  }, [accounts, breaks, adv, appliedBranch, from, to]);
  const lines = plan.lines;

  // จัดกลุ่มตามประเภทเงินฝาก — อิงประเภทที่เปิดใช้งานทั้งหมด (แสดงทุกประเภท)
  const byType = useMemo(() => {
    const types = adv ? allTypes.slice(range.a, range.b + 1) : allTypes;
    const seen = new Set(adv ? allTypes.map(t => t.code) : []);
    const out = types.map(t => {
      seen.add(t.code);
      const rows = lines.filter(l => l.typeCode === t.code);
      const bal = depProjSum(rows, 'balance');
      const wAvgRate = bal > 0 ? rows.reduce((s, r) => s + r.balance * r.rate, 0) / bal : (() => { try { return window.depIntRuleOf({ typeCode: t.code, type: t.name, balance: 0, status: 'active' }, to || from).rate || 0; } catch (e) { return t.interest?.rate || 0; } })();
      return { code: t.code, name: t.name, n: rows.length, balance: bal, avgRate: wAvgRate,
        gross: depProjSum(rows, 'gross'), tax: depProjSum(rows, 'tax'), net: depProjSum(rows, 'net'),
        pendNet: depProjSum(rows, 'pendNet'), projNet: depProjSum(rows, 'projNet'),
        taxLabel: depProjTaxLabel(rows), rows };
    });
    // ประเภทที่มีในบัญชีแต่ไม่มีใน seed (กันพลาด)
    lines.forEach(l => {
      if (seen.has(l.typeCode)) return;
      seen.add(l.typeCode);
      const rows = lines.filter(x => x.typeCode === l.typeCode);
      const bal = depProjSum(rows, 'balance');
      out.push({ code: l.typeCode, name: l.type, n: rows.length, balance: bal,
        avgRate: bal > 0 ? rows.reduce((s, r) => s + r.balance * r.rate, 0) / bal : 0,
        gross: depProjSum(rows, 'gross'), tax: depProjSum(rows, 'tax'), net: depProjSum(rows, 'net'),
        pendNet: depProjSum(rows, 'pendNet'), projNet: depProjSum(rows, 'projNet'),
        taxLabel: depProjTaxLabel(rows), rows });
    });
    return out;
  }, [lines, range.a, range.b, allTypes]);
  const dayBases = [...new Set(lines.map(l => l.dayBase || 365))].sort();
  const rateBreaks = breaks.length - 1;

  const totals = {
    n: depProjSum(byType, 'n'),
    balance: depProjSum(byType, 'balance'),
    gross: depProjSum(byType, 'gross'),
    tax: depProjSum(byType, 'tax'),
    net: depProjSum(byType, 'net'),
    pendNet: depProjSum(byType, 'pendNet'),
    projNet: depProjSum(byType, 'projNet'),
  };
  const daysLeft = adv && today && to >= today ? window.depDaysBetween(today, to) : 0;

  // ─── รายละเอียดรายบัญชีของประเภทที่เลือก ──────────────────────────
  if (openType) {
    const grp = byType.find(t => t.code === openType);
    if (!grp) { setOpenType(null); return null; }
    return (
      <div data-screen-label="หน้ารายละเอียดประมาณการดอกเบี้ยรายประเภท">
        <div className="page-actions">
          <button className="btn sm" onClick={() => setOpenType(null)}><Icon name="chevLeft" /> กลับสู่รายการ</button>
        </div>
        <div className="search-card dat-section">
          <div className="dat-section-head is-bar"><span className="head-bar" />
            <div><div className="dat-section-title">ประมาณการดอกเบี้ย — {grp.name} <span className="pill neutral mono" style={{ marginLeft: 6 }}>{grp.code}</span></div>
              <div className="muted" style={{ fontSize: 11.5 }}>{adv ? 'รอบจ่าย ' + fmt.date(from) + ' – ' + fmt.date(to) + ' · ชุดคำนวณแล้วรอจ่าย + ประมาณการส่วนที่ยังไม่ได้คำนวณ' : 'ช่วงประมาณการ ' + fmt.date(from) + ' – ' + fmt.date(to) + ' · ' + days + ' วัน'}{grp.taxLabel ? ' · ' + grp.taxLabel : ''}</div></div>
          </div>
        </div>
        <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 12 }}>
          <IvStat label="ยอดคงเหลือรวม" value={fmt.money(grp.balance, 2)} sub="บาท" accent />
          <IvStat label="อัตราเฉลี่ย (ถ่วงน้ำหนัก)" value={grp.avgRate.toFixed(2) + '%'} sub="ต่อปี" />
          <IvStat label={adv ? 'ดอกเบี้ยสุทธิที่ต้องจ่าย' : 'ดอกเบี้ยสุทธิ (ประมาณการ)'} value={fmt.money(grp.net, 2)} sub={adv ? 'คำนวณแล้ว ' + fmt.money(grp.pendNet, 2) + ' · ประมาณการ ' + fmt.money(grp.projNet, 2) : 'บาท'} tone="success" />
          <IvStat label="จำนวนบัญชี" value={grp.n} sub="บัญชี" />
        </div>

        <div className="search-card dat-section" style={{ marginTop: 12 }}>
          <div className="dat-section-head is-bar"><span className="head-bar" />
            <div className="dat-section-title">รายการประมาณการรายบัญชี</div>
            <span className="spacer" />
            <span className="muted" style={{ fontSize: 11.5 }}>{grp.rows.length} รายการ</span>
          </div>
          <div className="table-wrap" style={{ margin: '12px 16px 16px', overflowX: 'auto' }}>
            <table className="tbl" style={{ width: '100%', minWidth: 760 }}>
              <thead><tr>
                <th className="mono">เลขที่บัญชี</th><th>สมาชิก</th>
                <th className="right">ยอดคงเหลือ</th><th className="center">อัตรา</th><th className="center">{adv ? 'ประมาณการ (วัน)' : 'วัน'}</th>
                {adv && <><th className="right">คำนวณแล้ว (รอจ่าย)</th><th className="right">ประมาณการเพิ่ม</th></>}
                <th className="right">{adv ? 'ดอกเบี้ยรวม' : 'ดอกเบี้ยประมาณการ'}</th><th className="right">ภาษี</th><th className="right">สุทธิ</th>
              </tr></thead>
              <tbody>
                {grp.rows.length === 0 && <tr><td colSpan={adv ? 10 : 8} className="center muted" style={{ padding: 24 }}>ไม่มีบัญชีในประเภทนี้</td></tr>}
                {grp.rows.map(l => (
                  <tr key={l.accNo}>
                    <td className="mono">{l.accNo}</td>
                    <td><div className="lt-row-name">{l.name}</div><div className="lt-row-note muted mono">{l.member}{l.projectName ? <span style={{ fontFamily: 'inherit' }}> · โครงการ {l.projectName}</span> : null}</div></td>
                    <td className="right mono">{fmt.money(l.balance, 2)}</td>
                    <td className="center mono">{l.rate.toFixed(2)}%</td>
                    <td className="center mono">{adv ? (l.days ? <>{l.days}<div className="muted" style={{ fontSize: 10.5 }}>ตั้งแต่ {fmt.date(l.from)}</div></> : <span className="muted">—</span>) : l.days}</td>
                    {adv && <>
                      <td className="right mono">{l.pendNet ? <>{fmt.money(l.pendNet, 2)}<div className="muted" style={{ fontSize: 10.5 }}>{(l.pendRuns || []).join(', ')}</div></> : <span className="muted">—</span>}</td>
                      <td className="right mono">{l.projNet ? fmt.money(l.projNet, 2) : <span className="muted">—</span>}</td>
                    </>}
                    <td className="right mono">{fmt.money(l.gross, 2)}</td>
                    <td className="right mono" style={{ color: l.tax ? 'var(--danger)' : undefined }}>{l.tax ? fmt.money(l.tax, 2) : '—'}</td>
                    <td className="right mono"><b>{fmt.money(l.net, 2)}</b></td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr>
                <td colSpan="5" className="right">รวมประเภท {grp.name}</td>
                {adv && <><td className="right mono">{fmt.money(grp.pendNet, 2)}</td><td className="right mono">{fmt.money(grp.projNet, 2)}</td></>}
                <td className="right mono">{fmt.money(grp.gross, 2)}</td>
                <td className="right mono">{fmt.money(grp.tax, 2)}</td>
                <td className="right mono"><b>{fmt.money(grp.net, 2)}</b></td>
              </tr></tfoot>
            </table>
          </div>
        </div>
        <div className="lt-list-foot muted"><Icon name="info" size={12} /> ตัวเลขเป็น<b>ประมาณการ</b>จากยอดคงเหลือปัจจุบันและอัตราที่มีผลในแต่ละช่วง · ยอดจริงขึ้นกับการฝาก-ถอนระหว่างงวด</div>
      </div>
    );
  }

  // ─── ภาพรวม + ตารางรายประเภท ──────────────────────────────────────
  return (
    <div data-screen-label="หน้าประมาณการดอกเบี้ย">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{adv ? 'ประมาณการจ่ายดอกเบี้ยล่วงหน้า' : 'ประมาณการดอกเบี้ยเงินฝาก'}</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{adv
            ? 'ยอดดอกเบี้ยที่ต้องจ่ายในรอบจ่ายถัดไป แยกตามประเภทเงินฝาก — ใช้เตรียมเงินก่อนวันจ่าย'
            : 'ประมาณการดอกเบี้ยจ่ายตามช่วงเวลา แยกตามประเภทเงินฝากแต่ละประเภท — คลิกประเภทเพื่อดูรายการประมาณการรายบัญชี'}</div>
        </div>
        {adv && <>
          <span className="spacer" />
          <button className="btn sm" onClick={exportCsv} disabled={!lines.length}><Icon name="download" size={13} /> ส่งออก Excel</button>
        </>}
      </div>

      {adv ? (
      <div className="search-card" style={{ padding: 14 }}>
        <div className="dep-int-controls" style={{ gridTemplateColumns: 'repeat(' + (hasBranch ? 5 : 4) + ', minmax(0, 1fr)) auto', alignItems: 'end' }}>
          {hasBranch && (
            <DatFieldLite label="สาขา">
              <select className="cfg-input" value={branch} onChange={(e) => setBranch(e.target.value)}>
                {branches.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </DatFieldLite>
          )}
          <DatFieldLite label="งวดตั้งแต่วันที่"><window.ThaiDateField value={dFrom} max={dTo} onChange={(v) => setDFrom(v)} /></DatFieldLite>
          <DatFieldLite label="วันจ่าย (ถึงวันที่)"><window.ThaiDateField value={dTo} min={dFrom} onChange={(v) => setDTo(v)} /></DatFieldLite>
          <DatFieldLite label="ตั้งแต่ประเภท">
            <select className="cfg-input" value={tFrom} onChange={(e) => setTFrom(e.target.value)}>
              {allTypes.map(t => <option key={t.code} value={t.code}>{t.name}</option>)}
            </select>
          </DatFieldLite>
          <DatFieldLite label="ถึงประเภท">
            <select className="cfg-input" value={tTo} onChange={(e) => setTTo(e.target.value)}>
              {allTypes.map(t => <option key={t.code} value={t.code}>{t.name}</option>)}
            </select>
          </DatFieldLite>
          <button className="btn primary" style={{ height: 32 }} disabled={!dFrom || !dTo} onClick={runAdv}>ประมวลผล</button>
        </div>
        <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>
          <Icon name="info" size={11} /> ยอดที่ต้องจ่าย = ชุดคำนวณที่รอจ่าย{plan.runs.length ? ' (' + plan.runs.join(', ') + ')' : ''} + ประมาณการช่วงที่ยังไม่ได้คำนวณ ถึง {fmt.date(to)} · ไม่นับช่วงที่จ่ายแล้ว
          {plan.skip && (plan.skip.term || plan.skip.noint) ? ' · ไม่นับ: ' + [plan.skip.term ? 'เงินฝากประจำที่ยังไม่ครบกำหนดในรอบ ' + plan.skip.term + ' บัญชี' : '', plan.skip.noint ? 'ไม่มีดอกเบี้ยต้องจ่าย ' + plan.skip.noint + ' บัญชี' : ''].filter(Boolean).join(' · ') : ''}
        </div>
      </div>
      ) : (
      <div className="search-card" style={{ padding: 14 }}>
        <div className="dep-int-controls" style={{ gridTemplateColumns: periodId === 'custom' ? 'repeat(3, minmax(0, 1fr))' : 'minmax(0, 1fr)', maxWidth: periodId === 'custom' ? 'none' : 360 }}>
          <DatFieldLite label={adv ? 'รอบจ่าย' : 'ช่วงประมาณการ'}>
            <select className="cfg-input" value={periodId} onChange={(e) => setPeriodId(e.target.value)}>
              {PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </DatFieldLite>
          {periodId === 'custom' && (
            <>
              <DatFieldLite label="ตั้งแต่วันที่"><window.ThaiDateField value={fromDate} max={toDate} onChange={(v) => setFromDate(v)} /></DatFieldLite>
              <DatFieldLite label="ถึงวันที่"><window.ThaiDateField value={toDate} min={fromDate} onChange={(v) => setToDate(v)} /></DatFieldLite>
            </>
          )}
        </div>
        <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>
          <Icon name="info" size={11} /> สูตร: ยอดคงเหลือ × อัตรา% × จำนวนวัน ÷ {dayBases.length ? dayBases.join(' / ') : 365} · ช่วง {fmt.date(from)} – {fmt.date(to)} = {days} วัน (นับรวมวันแรกและวันสุดท้าย){adv ? ' · สาขา ' + appliedBranch : ''}{rateBreaks > 0 ? ' · มีการเปลี่ยนอัตราในช่วง ' + rateBreaks + ' ครั้ง (แยกคิดตามช่วง)' : ''} · ภาษี ณ ที่จ่ายตามประเภทเงินฝากและประเภทสมาชิก
        </div>
      </div>
      )}

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 12 }}>
        {adv ? <>
          <IvStat label="ดอกเบี้ยสุทธิที่ต้องจ่าย" value={fmt.money(totals.net, 2)} sub={'คำนวณแล้ว ' + fmt.money(totals.pendNet, 2) + ' · ประมาณการ ' + fmt.money(totals.projNet, 2)} accent tone="success" />
          <IvStat label="บัญชีที่ถึงรอบจ่าย" value={totals.n} sub="บัญชี" />
          <IvStat label="ภาษีหัก ณ ที่จ่าย" value={fmt.money(totals.tax, 2)} sub="บาท" tone="danger" />
          <IvStat label="วันจ่าย" value={fmt.date(to)} sub={daysLeft ? 'อีก ' + daysLeft + ' วัน' : 'วันนี้'} tone="warning" />
        </> : <>
          <IvStat label="บัญชีที่ประมาณการ" value={totals.n} sub="บัญชี" accent />
          <IvStat label="ดอกเบี้ยประมาณการ (Gross)" value={fmt.money(totals.gross, 2)} sub="บาท" />
          <IvStat label="ภาษีหัก ณ ที่จ่าย" value={fmt.money(totals.tax, 2)} sub="บาท" tone="danger" />
          <IvStat label="ดอกเบี้ยสุทธิ (ประมาณการ)" value={fmt.money(totals.net, 2)} sub="บาท" tone="success" />
        </>}
      </div>

      <div className="search-card dat-section" style={{ marginTop: 12 }}>
        <div className="dat-section-head is-bar"><span className="head-bar" />
          <div className="dat-section-title">{adv ? 'ยอดจ่ายดอกเบี้ยรายประเภทเงินฝาก' : 'ประมาณการดอกเบี้ยรายประเภทเงินฝาก'}</div>
        </div>
        <div className="table-wrap" style={{ margin: '12px 16px 16px', overflowX: 'auto' }}>
          <table className="tbl" style={{ width: '100%', minWidth: 760 }}>
            <thead><tr>
              <th style={{ width: 70 }}>รหัส</th><th>ประเภทเงินฝาก</th>
              <th className="center">บัญชี</th><th className="right">ยอดคงเหลือรวม</th><th className="center">อัตราเฉลี่ย</th>
              {adv && <><th className="right">คำนวณแล้ว (รอจ่าย)</th><th className="right">ประมาณการเพิ่ม</th></>}
              <th className="right">{adv ? 'ดอกเบี้ยรวม' : 'ดอกเบี้ยประมาณการ'}</th><th className="right">ภาษี</th><th className="right">สุทธิ</th>
              <th className="center" style={{ width: 90 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {byType.map(t => {
                const has = t.n > 0;
                return (
                  <tr key={t.code}>
                    <td className="mono">{t.code}</td>
                    <td>
                      <div className="lt-row-name">{t.name}</div>
                      {t.taxLabel && <div className="lt-row-note muted">{t.taxLabel}</div>}
                    </td>
                    <td className="center mono">{has ? t.n : <span className="muted">—</span>}</td>
                    <td className="right mono">{has ? fmt.money(t.balance, 2) : <span className="muted">—</span>}</td>
                    <td className="center mono">{has ? t.avgRate.toFixed(2) + '%' : <span className="muted">{(t.avgRate || 0).toFixed(2)}%</span>}</td>
                    {adv && <>
                      <td className="right mono">{has && t.pendNet ? fmt.money(t.pendNet, 2) : <span className="muted">—</span>}</td>
                      <td className="right mono">{has && t.projNet ? fmt.money(t.projNet, 2) : <span className="muted">—</span>}</td>
                    </>}
                    <td className="right mono">{has ? fmt.money(t.gross, 2) : <span className="muted">—</span>}</td>
                    <td className="right mono" style={{ color: has && t.tax ? 'var(--danger)' : undefined }}>{has ? (t.tax ? fmt.money(t.tax, 2) : '—') : <span className="muted">—</span>}</td>
                    <td className="right mono">{has ? <b>{fmt.money(t.net, 2)}</b> : <span className="muted">—</span>}</td>
                    <td className="center">{has ? <button className="btn sm ex-row-btn fb-act-btn" onClick={() => setOpenType(t.code)}><Icon name="eye" size={13} /> ดู</button> : <span className="muted" style={{ fontSize: 11 }}>{adv ? 'ไม่มีบัญชีถึงรอบ' : 'ไม่มีบัญชี'}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr>
              <td colSpan="3" className="right">รวมทุกประเภท</td>
              <td className="right mono">{fmt.money(totals.balance, 2)}</td>
              <td />
              {adv && <><td className="right mono">{fmt.money(totals.pendNet, 2)}</td><td className="right mono">{fmt.money(totals.projNet, 2)}</td></>}
              <td className="right mono">{fmt.money(totals.gross, 2)}</td>
              <td className="right mono">{fmt.money(totals.tax, 2)}</td>
              <td className="right mono"><b>{fmt.money(totals.net, 2)}</b></td>
              <td />
            </tr></tfoot>
          </table>
        </div>
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> ตัวเลขเป็น<b>ประมาณการ</b>จากยอดคงเหลือปัจจุบันและอัตราที่มีผลในแต่ละช่วง มิใช่ยอดที่ลงบัญชีจริง · ใช้เพื่อวางแผน/ตั้งประมาณการดอกเบี้ยจ่าย</div>
    </div>
  );
}

Object.assign(window, { DepInterestProjectionPage });
