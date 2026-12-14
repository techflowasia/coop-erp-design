// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › การทำงาน — ประมวลผลตัดยอดเงินฝาก (DepCutoffProcessPage)
//  ดึงยอดเงินฝากคงเหลือรายบัญชีของหน่วยงาน/งวดที่เลือก มาปรับปรุงและ
//  โอนยอดออก (ตัดยอด) แล้วผ่านรายการ + บันทึกเข้าระบบบัญชี
// ════════════════════════════════════════════════════════════════════

const DEP_CO_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

// หน่วยงาน = ค่าคงที่ "สังกัดสมาชิก" (ระบบประมวลผล) — ใช้รายการเดียวกับฝั่งประมวลผลถ้ามี
const DEP_CO_ORGS_SEED = [
  { code: '001', name: 'บริษัท ไปรษณีย์ไทย จำกัด' },
  { code: '002', name: 'บริษัท โทรคมนาคมแห่งชาติ จำกัด (มหาชน)' },
  { code: '003', name: 'สหกรณ์ออมทรัพย์การสื่อสารแห่งประเทศไทย จำกัด' },
  { code: '004', name: 'สำนักงาน กสทช.' },
];
const depCoOrgs = () => {
  const src = window.pcMemberAffilOptions ? window.pcMemberAffilOptions() : DEP_CO_ORGS_SEED;
  return src.filter(o => o.enabled !== false && o.code !== '999').map(o => ({ code: o.code, label: o.code + ' — ' + o.name }));
};
// รหัสหน่วยงานเดิมของบัญชี (1 สนญ. · 2 ทีโอที · 3 กสท · 4 ไปรษณีย์) → รหัสสังกัดสมาชิก
const DEP_CO_LEGACY = { '1': '003', '2': '002', '3': '002', '4': '001' };
const depCoOrgOf = (a) => { const c = String(a.orgCode || '3'); return DEP_CO_LEGACY[c] || c; };
const depCoClosedOf = (a) => a.closedDate || a.closeDate || a.closedAt || '';

// ยอดเงินฝากที่ส่งเรียกเก็บในรอบ (เดือน + สังกัด) — ข้อมูลจริงมาจากประมวลผล › ขึ้นแผ่นจัดเก็บ
//  (window.pcDiskRoundDeposit) · ต้นแบบนี้ยังไม่มีประมวลผล → สร้างจากยอดฝากรายเดือนของบัญชี
//  ซึ่งเป็นยอดเดียวกับที่ประมวลผลใช้ขึ้นแผ่น · บัญชีที่ปิดหลังส่งแผ่น = ยังอยู่ในรอบ แต่ปรับยอดโอนเป็น 0
function depCoPull(org, period) {
  if (window.pcDiskRoundDeposit) {
    const r = window.pcDiskRoundDeposit(org, period);
    if (r) return { rows: r.map(x => ({ reg: x.member, accNo: x.accNo, name: x.name, amount: Number(x.amount) || 0, adjust: 0, closed: x.closed || '' })), skip: {} };
  }
  const accs = window.depTxnLoadAccounts ? window.depTxnLoadAccounts() : [];
  const rows = [], skip = { expired: 0, notStarted: 0, frozen: 0, gone: 0 };
  const pStart = (Number(period.slice(0, 4)) - 543) + '-' + period.slice(4, 6) + '-01';
  accs.forEach(a => {
    if (depCoOrgOf(a) !== String(org)) return;
    if (a.status !== 'active') {
      const cd = depCoClosedOf(a);
      if (a.status === 'closed' && cd && cd >= pStart && Number(a.monthlyDeposit) > 0) {
        rows.push({ reg: a.member, accNo: a.accNo, name: a.name, amount: Number(a.monthlyDeposit), adjust: 0, closed: cd });
      }
      return;
    }
    const st = window.depMonthlyState ? window.depMonthlyState(a, period) : { active: Number(a.monthlyDeposit) > 0, amt: Number(a.monthlyDeposit) || 0 };
    if (!(st.amt > 0)) return;
    if (st.notStarted) { skip.notStarted++; return; }
    if (!st.active) { skip.expired++; return; }
    const frz = window.dpcFreezeOf ? window.dpcFreezeOf(a.accNo) : null;
    if (frz && window.dpcFreezeRule && window.dpcFreezeRule(frz).in) { skip.frozen++; return; }
    const live = window.depMemberLive ? window.depMemberLive(a.member) : null;
    const status = (live && live.status) || a.memberStatus || '';
    if (window.depMemberGone && window.depMemberGone(status)) { skip.gone++; return; }
    rows.push({ reg: a.member, accNo: a.accNo, name: (live && live.name) || a.name, amount: st.amt, adjust: 0 });
  });
  return { rows, skip };
}
// ผลการหักจากต้นสังกัด (ประมวลผล › ตัดแผ่นจัดเก็บ) — ยอดเงินฝากที่หักไม่ได้รายสมาชิก
//  ข้อมูลจริง: window.pcDiskResult(org, period) → { imported, notDeducted: { [member]: ยอด } }
//  ต้นแบบ: สร้างผลตัวอย่าง (สังกัด 004 = ยังไม่นำเข้าผล)
function depCoResult(org, period, rows) {
  if (window.pcDiskResult) { const r = window.pcDiskResult(org, period); if (r) return r; }
  if (org === '004') return { imported: false, notDeducted: {} };
  // ผลตัวอย่างรายสมาชิก: ~1 ใน 8 หักไม่ได้ทั้งหมด · ~1 ใน 8 หักได้ครึ่งเดียว (ส่วนเงินฝาก)
  const tot = {}, nd = {};
  rows.forEach(r => { if (!r.closed) tot[r.reg] = (tot[r.reg] || 0) + r.amount; });
  Object.keys(tot).forEach(m => {
    const h = (Number(String(m).replace(/\D/g, '')) * 7 + Number(period)) % 8;
    if (h === 3) nd[m] = tot[m];
    else if (h === 6) nd[m] = Math.round(tot[m] / 2);
  });
  return { imported: true, notDeducted: nd, sample: true };
}
const depCoAdjFill = (rows, res) => {
  const left = { ...(res.notDeducted || {}) };
  return rows.map(r => {
    let adj = 0;
    if (r.closed) adj = -r.amount;
    else if (left[r.reg] > 0) { adj = -Math.min(r.amount, left[r.reg]); left[r.reg] -= -adj; }
    return { ...r, adjust: adj, transfer: Math.round((r.amount + adj) * 100) / 100 };
  });
};
const depCoEsc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const depCoRunsLoad = () => { try { return JSON.parse(localStorage.getItem('dep_cutoff_runs') || '{}'); } catch (e) { return {}; } };

function DepCutoffProcessPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));

  const today = window.DEP_OPS_TODAY || '2026-07-20';
  const now = new Date(today);
  const [year, setYear] = useState(now.getFullYear() + 543);
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-based (07)
  const ORGS = depCoOrgs();
  const [org, setOrg] = useState(() => (ORGS.find(o => o.code === '002') || ORGS[0] || { code: '' }).code);
  const [resInfo, setResInfo] = useState(null);
  const [txnDate, setTxnDate] = useState(today);
  const [rows, setRows] = useState(null);
  const [posted, setPosted] = useState(false);
  const [sel, setSel] = useState([]);
  const [ask, setAsk] = useState(false);

  const orgLabel = (ORGS.find(o => o.code === org) || {}).label || org;
  const period = String(year) + String(month).padStart(2, '0');
  const runKey = org + '/' + period;
  const [runs, setRuns] = useState(depCoRunsLoad);
  const doneRun = runs[runKey] || null;
  const opsUser = window.depOpsUser ? window.depOpsUser() : (window.DEP_OPS_USER || '');

  const pull = () => {
    const { rows: raw, skip } = depCoPull(org, period);
    const res = depCoResult(org, period, raw);
    // ยอดปรับปรุง = ส่วนเงินฝากที่หักไม่ได้ (ติดลบ) · ยอดโอน = จำนวนเงิน + ยอดปรับปรุง
    const found = depCoAdjFill(raw.map((a, i) => ({ seq: i + 1, ...a })), res);
    setResInfo(res);
    setRows(found); setSel(doneRun ? [] : found.filter(r => r.transfer > 0).map(r => r.accNo));
    setPosted(!!doneRun);
    const tot = found.reduce((s, x) => s + x.transfer, 0);
    const skipTxt = [skip.expired && `หมดงวด ${skip.expired}`, skip.notStarted && `ยังไม่ถึงงวดเริ่มหัก ${skip.notStarted}`, skip.frozen && `อายัดห้ามฝาก ${skip.frozen}`, skip.gone && `ลาออก/พ้นสภาพ ${skip.gone}`].filter(Boolean).join(' · ');
    onToast && onToast(`ดึงข้อมูลยอดฝากรายเดือน ${orgLabel} งวด ${DEP_CO_MONTHS[month - 1]} ${year} — ${found.length} ราย รวม ${fmt.money(tot, 2)} บาท` + (skipTxt ? ` (ข้าม: ${skipTxt})` : '') + (doneRun ? ' · งวดนี้ผ่านรายการแล้ว' : ''));
    audit.log({ action: 'process', module: 'เงินฝาก — ประมวลผลตัดยอดเงินฝาก',
      target: `${orgLabel} · ${DEP_CO_MONTHS[month - 1]} ${year}`,
      summary: `ดึงข้อมูลยอดตัด ${found.length} บัญชี รวม ${fmt.money(tot, 2)} บาท` });
  };

  const postTxn = () => {
    setAsk(false);
    if (!rows) { onToast && onToast('กรุณาดึงข้อมูลก่อนผ่านรายการ'); return; }
    if (doneRun) { onToast && onToast('งวดนี้ผ่านรายการไปแล้ว'); return; }
    // ฝากเข้าบัญชีตามยอดฝากรายเดือน + บันทึกรายการเคลื่อนไหว · กันผ่านรายการซ้ำงวดเดิม
    const pick = rows.filter(r => sel.includes(r.accNo));
    const amtOf = {}; pick.forEach(r => { amtOf[r.accNo] = r.transfer; });
    const accs = window.depTxnLoadAccounts();
    const nextAccs = accs.map(a => amtOf[a.accNo] ? { ...a, balance: Math.round((Number(a.balance) + amtOf[a.accNo]) * 100) / 100 } : a);
    window.depTxnSaveAccounts(nextAccs);
    const ledger = window.depTxnLoadLedger();
    const add = nextAccs.filter(a => amtOf[a.accNo]).map(a => ({ id: window.depTxnNextId(), date: txnDate, accNo: a.accNo, member: a.member, type: 'deposit',
      channel: 'ฝากรายเดือน (หักเงินเดือน) งวด ' + DEP_CO_MONTHS[month - 1] + ' ' + year, amount: amtOf[a.accNo], balance: a.balance, ref: 'MONTHLY-' + period, by: opsUser }));
    window.depTxnSaveLedger([...add, ...ledger]);
    const nr = { ...runs, [runKey]: { date: txnDate, count: pick.length, total: pick.reduce((s, r) => s + r.transfer, 0), by: opsUser, at: new Date().toISOString() } };
    setRuns(nr); try { localStorage.setItem('dep_cutoff_runs', JSON.stringify(nr)); } catch (e) {}
    setPosted(true);
    onToast && onToast(`ผ่านรายการตัดยอดเงินฝาก ${pick.length} รายการเรียบร้อย — ฝากเข้าบัญชีแล้ว`);
    audit.log({ action: 'update', module: 'เงินฝาก — ประมวลผลตัดยอดเงินฝาก', user: opsUser,
      target: `ผ่านรายการ ${DEP_CO_MONTHS[month - 1]} ${year}`,
      summary: `ผ่านรายการตัดยอด ${pick.length} บัญชี` });
  };

  const saveTxn = (force) => {
    if (!rows) { onToast && onToast('กรุณาดึงข้อมูลก่อนบันทึกรายการ'); return; }
    if (!posted && force !== true) { onToast && onToast('กรุณาผ่านรายการก่อนบันทึก'); return; }
    const sr = rows.filter(r => sel.includes(r.accNo));
    const tot = sr.reduce((s, x) => s + x.transfer, 0);
    onToast && onToast(`บันทึกรายการตัดยอดเงินฝาก ${sr.length} รายการ รวม ${fmt.money(tot, 2)} บาท เข้าระบบบัญชีเรียบร้อย`);
    audit.log({ action: 'create', module: 'เงินฝาก — ประมวลผลตัดยอดเงินฝาก', user: opsUser,
      target: `บันทึกรายการ ${DEP_CO_MONTHS[month - 1]} ${year}`,
      summary: `บันทึกตัดยอดเงินฝาก ${sr.length} บัญชี รวม ${fmt.money(tot, 2)} บาท ลงวันที่ ${fmt.date(txnDate)}` });
  };

  const printReport = () => {
    if (!rows) return;
    const adj = rows.filter(r => r.adjust !== 0);
    const tr = adj.map((r, i) => '<tr><td class="c">' + (i + 1) + '</td><td>' + depCoEsc(r.reg) + '</td><td>' + depCoEsc(r.accNo) + '</td><td>' + depCoEsc(r.name) + '</td><td class="r">' + fmt.money(r.amount, 2) + '</td><td class="r">' + fmt.money(r.adjust, 2) + '</td><td class="r">' + fmt.money(r.transfer, 2) + '</td><td class="c">' + (r.closed ? depCoEsc(fmt.date(r.closed)) : '') + '</td></tr>').join('');
    const sum = (k) => fmt.money(adj.reduce((s, r) => s + r[k], 0), 2);
    const html = '<html><head><meta charset="utf-8"><title>รายงานการปรับยอด ' + depCoEsc(org) + ' ' + period + '</title><style>'
      + 'body{font-family:Sarabun,"TH Sarabun New",sans-serif;font-size:13px;margin:16mm}h1{font-size:18px;margin:0 0 4px;text-align:center}.m{text-align:center;margin-bottom:12px}'
      + 'table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:4px 6px}th{background:#eee}.r{text-align:right}.c{text-align:center}tfoot td{font-weight:bold}</style></head><body>'
      + '<h1>รายงานการปรับยอดเงินฝาก</h1><div class="m">' + depCoEsc(orgLabel) + ' · งวด ' + DEP_CO_MONTHS[month - 1] + ' ' + year + ' · รายการลงวันที่ ' + depCoEsc(fmt.date(txnDate)) + '</div>'
      + '<table><thead><tr><th>ลำดับ</th><th>ทะเบียน</th><th>เลขที่บัญชี</th><th>ชื่อบัญชี</th><th>จำนวนเงิน</th><th>ยอดปรับปรุง</th><th>ยอดโอน</th><th>วันที่ปิดบัญชี</th></tr></thead><tbody>'
      + (tr || '<tr><td colspan="8" class="c">ไม่มีรายการปรับยอด</td></tr>')
      + '</tbody><tfoot><tr><td colspan="4" class="r">รวม ' + adj.length + ' ราย</td><td class="r">' + sum('amount') + '</td><td class="r">' + sum('adjust') + '</td><td class="r">' + sum('transfer') + '</td><td></td></tr></tfoot></table></body></html>';
    const fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(fr);
    const d = fr.contentWindow.document; d.open(); d.write(html); d.close();
    setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} setTimeout(() => fr.remove(), 1500); }, 300);
  };

  const totAmount = rows ? rows.reduce((s, x) => s + x.amount, 0) : 0;
  const totAdjust = rows ? rows.reduce((s, x) => s + x.adjust, 0) : 0;
  const totTransfer = rows ? rows.reduce((s, x) => s + x.transfer, 0) : 0;

  return (
    <div data-screen-label="หน้าประมวลผลตัดยอดเงินฝาก">
      <div className="page-actions dep-open-sticky" ref={(el) => { if (!el || el.__stk) return; el.__stk = true; const sc = el.closest('.main') || window; const bc = sc.querySelector ? sc.querySelector('.breadcrumb-bar') : null; el.style.top = ((bc ? bc.offsetHeight : 0) - 16) + 'px'; }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ประมวลผลตัดยอดเงินฝาก</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ดึงยอดฝากรายเดือนที่หักผ่านหน่วยงานตามงวด ตรวจยอดปรับปรุง แล้วผ่านรายการฝากเข้าบัญชีเงินฝากของสมาชิก</div>
        </div>
        <span className="spacer" style={{ flex: 1 }} />
        <button className="btn sm" data-keep-top="" disabled={!rows} onClick={printReport}><Icon name="print" /> พิมพ์รายงานการปรับยอด</button>
        <button className="btn primary sm" data-keep-top="" disabled={!rows || posted || sel.length === 0} onClick={() => setAsk(true)}>{posted ? 'ผ่านรายการแล้ว' : 'ผ่านรายการ' + (rows && sel.length ? ' (' + sel.length + ' ราย)' : '')}</button>
      </div>

      <div className="search-card" style={{ padding: 14 }}>
        <div className="dep-int-controls dep-co-controls" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr)) auto', alignItems: 'end' }}>
          <DatFieldLite label="ปี (พ.ศ.)">
            <input className="cfg-input mono" type="number" value={year} onChange={(e) => { setYear(parseInt(e.target.value, 10) || year); setRows(null); }} />
          </DatFieldLite>
          <DatFieldLite label="เดือน">
            <select className="cfg-input" value={month} onChange={(e) => { setMonth(parseInt(e.target.value, 10)); setRows(null); }}>
              {DEP_CO_MONTHS.map((m, i) => <option key={m} value={i + 1}>{String(i + 1).padStart(2, '0')} — {m}</option>)}
            </select>
          </DatFieldLite>
          <DatFieldLite label="หน่วยงาน">
            <select className="cfg-input" value={org} onChange={(e) => { setOrg(e.target.value); setRows(null); }}>
              {ORGS.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
            </select>
          </DatFieldLite>
          <DatFieldLite label="รายการลงวันที่">
            <window.ThaiDateField value={txnDate} onChange={(v) => setTxnDate(v)} />
          </DatFieldLite>
          <button className="btn" style={{ height: 32 }} onClick={pull}><Icon name="download" /> ดึงข้อมูล</button>
        </div>
      </div>

      {rows && (
          <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 12 }}>
            <IvStat label="จำนวนราย" value={rows.length + ' ราย'} accent />
            <IvStat label="รวมจำนวนเงิน" value={'฿ ' + fmt.money(totAmount, 2)} />
            <IvStat label="รวมยอดปรับปรุง" value={'฿ ' + fmt.money(totAdjust, 2)} />
            <IvStat label="รวมยอดโอน" value={'฿ ' + fmt.money(totTransfer, 2)} tone="ok" />
          </div>
      )}
          <div className="search-card" style={{ padding: 0, overflow: 'hidden', marginTop: 12 }}>
            <div className="dat-section-head is-bar"><span className="head-bar" />
              <div className="dat-section-title">รายงานการปรับยอด · {orgLabel} · {DEP_CO_MONTHS[month - 1]} {year}</div>
              <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                {resInfo && (resInfo.imported ? <span className="pill info">นำเข้าผลการหักแล้ว</span> : <span className="pill warn">ยังไม่ได้นำเข้าผลการหัก</span>)}
                {posted && <span className="pill ok">ผ่านรายการแล้ว{doneRun ? ' · ' + fmt.date(doneRun.date) : ''}</span>}
              </span>
            </div>
            <div className="table-wrap" style={{ margin: '12px 16px 16px', overflowX: 'auto' }}>
              <table className="tbl" style={{ minWidth: 960 }}>
                <thead><tr>
                  <th className="center" style={{ width: 40 }}><input type="checkbox" className="ct-check" disabled={posted || !rows || !rows.length} checked={!!rows && rows.length > 0 && sel.length === rows.length} onChange={() => setSel(sel.length === rows.length ? [] : rows.map(r => r.accNo))} /></th>
                  <th className="center" style={{ width: 54 }}>ลำดับ</th>
                  <th className="mono" style={{ width: 92 }}>ทะเบียน</th>
                  <th className="mono" style={{ width: 128 }}>เลขที่บัญชี</th>
                  <th>ชื่อบัญชี</th>
                  <th className="right" style={{ width: 120 }}>จำนวนเงิน</th>
                  <th className="right" style={{ width: 120 }}>ยอดปรับปรุง</th>
                  <th className="right" style={{ width: 120 }}>ยอดโอน</th>
                  <th className="center" style={{ width: 116 }}>วันที่ปิดบัญชี</th>
                </tr></thead>
                <tbody>
                  {!rows && <tr><td colSpan="9" className="center muted" style={{ padding: '28px 12px' }}>กำหนดเงื่อนไขแล้วกด “ดึงข้อมูล” เพื่อแสดงรายการตัดยอดเงินฝากของงวดที่เลือก</td></tr>}
                  {(rows || []).map(r => (
                    <tr key={r.accNo}>
                    <td className="center"><input type="checkbox" className="ct-check" disabled={posted} checked={sel.includes(r.accNo)} onChange={() => setSel(s => s.includes(r.accNo) ? s.filter(x => x !== r.accNo) : [...s, r.accNo])} /></td>
                      <td className="center mono">{r.seq}</td>
                      <td className="mono">{r.reg}</td>
                      <td className="mono">{r.accNo}</td>
                      <td>{r.name}</td>
                      <td className="right mono">{fmt.money(r.amount, 2)}</td>
                      <td className="right mono" style={r.adjust < 0 ? { color: 'var(--danger, #cf1322)' } : undefined}>{fmt.money(r.adjust, 2)}</td>
                      <td className="right mono">{fmt.money(r.transfer, 2)}</td>
                      <td className="center mono">{r.closed ? fmt.date(r.closed) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
                {rows && <tfoot><tr>
                  <td colSpan="5" className="right">รวมทั้งสิ้น</td>
                  <td className="right mono"><b>{fmt.money(totAmount, 2)}</b></td>
                  <td className="right mono"><b>{fmt.money(totAdjust, 2)}</b></td>
                  <td className="right mono"><b>{fmt.money(totTransfer, 2)}</b></td>
                  <td></td>
                </tr></tfoot>}
              </table>
            </div>
          </div>
          {rows && ask && window.DepConfirmModal && <window.DepConfirmModal title="ยืนยันผ่านรายการตัดยอดเงินฝาก"
            lines={[['งวด', DEP_CO_MONTHS[month - 1] + ' ' + year], ['หน่วยงาน', orgLabel], ['ผ่านรายการ', sel.length + ' ราย'],
              ['ยอดโอนรวม', fmt.money(rows.filter(r => sel.includes(r.accNo)).reduce((s, r) => s + (r.transfer || 0), 0), 2) + ' บาท']]}
            okLabel="ยืนยันผ่านรายการ" onOk={() => { postTxn(); setTimeout(() => saveTxn(true), 0); }} onClose={() => setAsk(false)} />}
    </div>
  );
}

Object.assign(window, { DepCutoffProcessPage });
