// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › ข้อมูลพื้นฐาน — ตั้งค่าการหักเงิน ฌปท / ฌาปนกิจ
//  ตั้งค่าหักอัตโนมัติแยกกองทุน · แก้ไขยอดรายสมาชิก · ประมวลผลหัก/แจ้งเตือน
// ════════════════════════════════════════════════════════════════════

const FNL_USER = 'จันทร์เพ็ญ มาลี';
// บัญชีที่ใช้หักได้ของสมาชิก — บัญชีใช้งาน · ไม่ใช่เงินฝากประจำ · ประเภท 14 (เงินฝากสำหรับหัก ฌปท/ฌาปนกิจ) ก่อน แล้วออมทรัพย์
function fnlEligibleAccounts(member, accounts) {
  const fixed = (c) => !!(window.depIsFixedType && window.depIsFixedType(c));
  const rank = (a) => String(a.typeCode) === '14' ? 0 : String(a.typeCode) === '10' ? 1 : 2;
  return (accounts || []).filter(a => String(a.member) === String(member) && a.status === 'active' && !fixed(a.typeCode))
    .sort((x, y) => rank(x) - rank(y));
}
// ผูกรายการหักกับบัญชีเงินฝากจริง (ข้อมูลเดิมที่เลขบัญชีไม่มีในระบบ → เลือกบัญชีที่เหมาะสมของสมาชิกให้)
function fnlBind(list, accounts) {
  return list.map(r => {
    if ((accounts || []).some(a => a.accNo === r.accNo && a.status === 'active')) return r;
    const el = fnlEligibleAccounts(r.member, accounts);
    const tail = String(r.accNo || '').replace(/\D/g, '').slice(-6);
    const hit = el.find(a => a.accNo.replace(/\D/g, '').slice(-6) === tail) || el[0];
    return hit ? { ...r, accNo: hit.accNo } : r;
  });
}
function fnlLoad() {
  let list = null;
  try { const s = localStorage.getItem('dep_funeral'); if (s) list = JSON.parse(s); } catch (e) {}
  if (!list) list = window.DEP_FUNERAL_SEED.map(r => ({ ...r }));
  return fnlBind(list, window.depTxnLoadAccounts ? window.depTxnLoadAccounts() : []);
}
function fnlSaveLS(list) { try { localStorage.setItem('dep_funeral', JSON.stringify(list)); } catch (e) {} }
// รอบการหักรายงวด (เดือน) — กันหักซ้ำในงวดเดียวกัน
function fnlRunsLoad() { try { const s = localStorage.getItem('dep_funeral_runs'); if (s) return JSON.parse(s); } catch (e) {} return []; }
function fnlRunsSave(l) { try { localStorage.setItem('dep_funeral_runs', JSON.stringify(l)); } catch (e) {} }
const FNL_TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const fnlPeriodLabel = (p) => p ? FNL_TH_M[Number(p.slice(5, 7)) - 1] + ' ' + (Number(p.slice(0, 4)) + 543) : '—';
function fnlPeriodOptions(today) {
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  const out = [];
  for (let k = 0; k >= -6; k--) { const d = new Date(Date.UTC(y, m - 1 + k, 1)); out.push(d.toISOString().slice(0, 7)); }
  return out;
}

const FNL_STATUS = {
  active: { label: 'หักอยู่',   pill: 'ok' },
  paused: { label: 'พักการหัก', pill: 'neutral' },
};

// ─── แก้ไขยอดเฉพาะราย ────────────────────────────────────────────────
function FnlEditModal({ rec, accounts, onClose, onSubmit }) {
  const [amount, setAmount] = useState(rec.amount);
  const accOpts = fnlEligibleAccounts(rec.member, accounts);
  const [accNo, setAccNo] = useState(accOpts.some(a => a.accNo === rec.accNo) ? rec.accNo : (accOpts[0] ? accOpts[0].accNo : ''));
  const [reason, setReason] = useState(rec.editedReason || '');
  const [approver, setApprover] = useState(rec.approver || '');
  const [status, setStatus] = useState(rec.status);
  const [error, setError] = useState('');
  const FUNDS = window.DEP_FUNERAL_FUNDS;
  const changed = Number(amount) !== Number(rec.baseAmount);
  const submit = (e) => {
    e.preventDefault();
    if (changed && !reason.trim()) return setError('การแก้ไขยอดต่างจากค่ามาตรฐานต้องระบุเหตุผล');
    if (changed && !approver.trim()) return setError('การแก้ไขยอดต้องระบุผู้อนุมัติ');
    if (!accNo) return setError('สมาชิกไม่มีบัญชีเงินฝากที่ใช้หักได้');
    onSubmit({ ...rec, accNo, amount: Number(amount), editedReason: changed ? reason.trim() : '', approver: changed ? approver.trim() : '', status });
  };
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 480 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="edit" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>แก้ไขยอดนำส่งรายสมาชิก</h2>
            <div className="muted" style={{ fontSize: 11 }}>{rec.member} · {rec.name} · {FUNDS[rec.fund]?.code}</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          <label className="lt-modal-label">บัญชีที่ใช้หัก <span className="cfg-required">*</span></label>
          <select className="cfg-input mono" value={accNo} onChange={(e) => { setAccNo(e.target.value); setError(''); }} style={{ marginBottom: 12 }}>
            {accOpts.length === 0 && <option value="">— ไม่มีบัญชีที่ใช้หักได้ —</option>}
            {accOpts.map(a => <option key={a.accNo} value={a.accNo}>{a.accNo} · {a.type} · คงเหลือ {fmt.money(a.balance, 2)}</option>)}
          </select>
          <div className="fee-form-grid">
            <div>
              <label className="lt-modal-label">ยอดมาตรฐานกองทุน</label>
              <div className="cfg-display mono">{fmt.money(rec.baseAmount, 2)} ฿</div>
            </div>
            <div>
              <label className="lt-modal-label">ยอดที่หักจริง (บาท) <span className="cfg-required">*</span></label>
              <input className="cfg-input mono" type="number" step="0.01" value={amount} autoFocus onChange={(e) => { setAmount(e.target.value); setError(''); }} />
            </div>
          </div>
          {changed && (
            <>
              <label className="lt-modal-label" style={{ marginTop: 12 }}>เหตุผลการแก้ไขยอด <span className="cfg-required">*</span></label>
              <input className="cfg-input" value={reason} onChange={(e) => { setReason(e.target.value); setError(''); }} placeholder="เช่น ปรับเพิ่มตามมติที่ประชุม" />
              <label className="lt-modal-label" style={{ marginTop: 12 }}>ผู้อนุมัติ <span className="cfg-required">*</span></label>
              <input className="cfg-input" value={approver} onChange={(e) => { setApprover(e.target.value); setError(''); }} placeholder="ชื่อผู้อนุมัติ" />
            </>
          )}
          <label className="lt-modal-label" style={{ marginTop: 12 }}>สถานะการหัก</label>
          <div className="seg">
            {Object.entries(FNL_STATUS).map(([k, v]) => (
              <button key={k} type="button" className={"seg-btn" + (status === k ? ' active' : '')} onClick={() => setStatus(k)}>{v.label}</button>
            ))}
          </div>
          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}><Icon name="check" /> บันทึก</button>
          </div>
        </form>
      </div>
    </>
  );
}

function DepFuneralConfigPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(fnlLoad);
  const [accounts, setAccounts] = useState(window.depTxnLoadAccounts);
  const [runs, setRuns] = useState(fnlRunsLoad);
  const today = String(window.DEP_OPS_TODAY || new Date().toISOString()).slice(0, 10);
  const periods = useMemo(() => fnlPeriodOptions(today), [today]);
  const [period, setPeriod] = useState(today.slice(0, 7));
  const run = runs.find(x => x.period === period) || null;
  const itemOf = (r) => run ? (run.items || []).find(i => i.id === r.id) : null;
  const accOf = (no) => accounts.find(a => a.accNo === no);
  const [fund, setFund] = useState('all');
  const [editRec, setEditRec] = useState(null);
  const persist = (next) => { setList(next); fnlSaveLS(next); };
  const FUNDS = window.DEP_FUNERAL_FUNDS;

  const rows = fund === 'all' ? list : list.filter(r => r.fund === fund);
  const activeRows = list.filter(r => r.status === 'active');
  const totalAmount = activeRows.reduce((a, r) => a + r.amount, 0);
  const successCount = run ? run.ok : 0;
  const failCount = run ? run.ng : 0;

  const submitEdit = (rec) => {
    persist(list.map(r => r.id === rec.id ? rec : r));
    audit.log({ action: 'update', module: 'เงินฝาก — หักเงิน ฌปท/ฌาปนกิจ', target: `${rec.member} · ${rec.name}`,
      summary: `แก้ไขยอดหัก ${FUNDS[rec.fund]?.code} เป็น ${fmt.money(rec.amount, 2)} บาท`,
      changes: [{ field: 'ยอดหัก', before: fmt.money(rec.baseAmount, 2), after: fmt.money(rec.amount, 2) }] });
    onToast && onToast(`บันทึกยอดหักของ ${rec.name} เรียบร้อยแล้ว`);
    setEditRec(null);
  };

  // ประมวลผลการหักงวดนี้ — หักจากบัญชีเงินฝากจริง (ตัดยอด + ลงรายการถอนในสมุดบัญชี)
  // ตรวจ: บัญชีใช้งาน · อายัดห้ามถอน · ยอดถอนได้ (หลังหักยอดขั้นต่ำ/ยอดอายัด) พอทั้งจำนวน — ไม่พอไม่หักเลย
  const runDeduction = () => {
    if (run) return;
    const accs = window.depTxnLoadAccounts().map(a => ({ ...a }));
    const ledger = window.depTxnLoadLedger();
    const newLedger = [], items = [];
    const orderOf = (r) => r.fund === 'CHPT' ? 0 : 1;
    activeRows.slice().sort((a, b) => orderOf(a) - orderOf(b)).forEach(r => {
      const idx = accs.findIndex(a => a.accNo === r.accNo);
      const amt = Number(r.amount) || 0;
      let reason = '';
      if (idx < 0) reason = 'ไม่พบบัญชีเงินฝาก';
      else if (accs[idx].status !== 'active') reason = 'บัญชีปิดแล้ว / ไม่ใช้งาน';
      else {
        const bal = window.depAtmBalances ? window.depAtmBalances(accs[idx]) : { withdrawable: accs[idx].balance, frzOut: false };
        if (bal.frzOut) reason = 'บัญชีถูกอายัด (ห้ามถอน)';
        else if (bal.withdrawable < amt) reason = 'ยอดถอนได้ไม่พอ (ถอนได้ ' + fmt.money(bal.withdrawable, 2) + ' บาท)';
      }
      if (reason) { items.push({ id: r.id, accNo: r.accNo, amount: amt, result: 'fail', reason }); return; }
      const nb = Math.round((accs[idx].balance - amt) * 100) / 100;
      accs[idx] = { ...accs[idx], balance: nb };
      newLedger.unshift({ id: window.depTxnNextId(), date: today, accNo: r.accNo, member: r.member, type: 'withdraw',
        channel: 'หักเงิน ' + (FUNDS[r.fund]?.code || r.fund), amount: amt, fee: 0, balance: nb,
        ref: 'FNL-' + period + ' · ' + (FUNDS[r.fund]?.code || r.fund), by: window.DEP_OPS_USER || FNL_USER });
      items.push({ id: r.id, accNo: r.accNo, amount: amt, result: 'success', reason: '' });
    });
    window.depTxnSaveAccounts(accs); setAccounts(accs);
    window.depTxnSaveLedger([...newLedger, ...ledger]);
    const ok = items.filter(i => i.result === 'success').length, ng = items.length - ok;
    const total = items.filter(i => i.result === 'success').reduce((s, i) => s + i.amount, 0);
    const rec = { period, date: today, by: window.DEP_OPS_USER || FNL_USER, ok, ng, total, items };
    const nextRuns = [rec, ...runs]; setRuns(nextRuns); fnlRunsSave(nextRuns);
    persist(list.map(r => { const it = items.find(i => i.id === r.id); return it ? { ...r, lastResult: it.result, lastPeriod: period } : r; }));
    audit.log({ action: 'process', module: 'เงินฝาก — หักเงิน ฌปท/ฌาปนกิจ', target: 'งวด ' + fnlPeriodLabel(period),
      summary: `ประมวลผลการหักกองทุนงวด ${fnlPeriodLabel(period)} — สำเร็จ ${ok} ราย (${fmt.money(total, 2)} บาท), ไม่สำเร็จ ${ng} ราย`,
      changes: [{ field: 'ผลการหัก', before: '—', after: `สำเร็จ ${ok} / ไม่สำเร็จ ${ng}` }] });
    onToast && onToast(`ประมวลผลการหักงวด ${fnlPeriodLabel(period)} เสร็จสิ้น — หักสำเร็จ ${ok} ราย ${fmt.money(total, 2)} บาท${ng ? `, หักไม่สำเร็จ ${ng} ราย (ไม่หักเงิน)` : ''}`);
  };

  return (
    <div data-screen-label="หน้าตั้งค่าการหักเงิน ฌปท/ฌาปนกิจ">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ตั้งค่าการหักเงิน ฌปท / ฌาปนกิจ</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>หักเงินจากบัญชีเงินฝากเข้ากองทุนสวัสดิการอัตโนมัติ — แก้ไขยอดรายสมาชิกได้ กรณีหักไม่ได้จะแจ้งเตือนและไม่หักเงิน</div>
        </div>
        <span className="spacer" />
        <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap' }}>งวดการหัก</span>
        <select className="cfg-input" value={period} onChange={(e) => setPeriod(e.target.value)} style={{ width: 170, height: 32 }} aria-label="งวดการหัก">
          {periods.map(p => <option key={p} value={p}>{fnlPeriodLabel(p)}{runs.some(x => x.period === p) ? ' (หักแล้ว)' : ''}</option>)}
        </select>
        <span data-eb-hist-slot="" style={{ display: 'contents' }} />
        <button className="btn primary" style={{ height: 32 }} onClick={runDeduction} disabled={!!run || !activeRows.length}
                title={run ? 'งวดนี้ประมวลผลแล้ว' : ''}>ประมวลผลการหักงวดนี้</button>
      </div>
      {run && (
        <div className="dat-warn" style={{ marginBottom: 12 }}>
          <Icon name="info" size={14} /><span>งวด {fnlPeriodLabel(period)} ประมวลผลแล้วเมื่อ {fmt.date(run.date)} โดย {run.by} — หักสำเร็จ {run.ok} ราย {fmt.money(run.total, 2)} บาท · ไม่สำเร็จ {run.ng} ราย · ประมวลผลซ้ำในงวดเดียวกันไม่ได้</span>
        </div>
      )}

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <IvStat label="ยอดหักรวมต่อรอบ" value={fmt.money(totalAmount, 2)} sub={'บาท · ' + activeRows.length + ' รายการหักที่ใช้งาน'} accent />
        <IvStat label={'หักสำเร็จ · งวด ' + fnlPeriodLabel(period)} value={run ? successCount : '—'} sub={run ? 'รายการ · ' + fmt.money(run.total, 2) + ' บาท' : 'ยังไม่ประมวลผลงวดนี้'} tone="success" />
        <IvStat label={'หักไม่สำเร็จ · งวด ' + fnlPeriodLabel(period)} value={run ? failCount : '—'} sub={run ? 'รายการ · แจ้งเตือนและไม่หักเงิน' : 'ยังไม่ประมวลผลงวดนี้'} tone={failCount ? 'danger' : undefined} />
      </div>

      <div className="section" style={{ marginTop: 16 }}>
        <div className="tabs-container" style={{ marginTop: 0, borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div className="tabs-bar" style={{ paddingTop: 8 }}>
            {[['all', 'ทั้งหมด'], ['CHPT', 'ฌปท.'], ['CHAPA', 'ฌาปนกิจ']].map(([v, label]) => (
              <button key={v} type="button" className={"tab" + (fund === v ? ' active' : '')} onClick={() => setFund(v)}>
                {label} <span className="tab-count">{v === 'all' ? list.length : list.filter(r => r.fund === v).length}</span>
              </button>
            ))}
          </div>
          <div className="table-wrap" style={{ margin: '12px 16px 16px', overflowX: 'auto' }}>
            <table className="tbl" style={{ width: '100%', minWidth: 980 }}>
              <thead>
                <tr>
                  <th style={{ width: 110 }}>กองทุน</th>
                  <th style={{ width: 90 }}>รหัสสมาชิก</th>
                  <th style={{ minWidth: 160 }}>ชื่อสมาชิก</th>
                  <th style={{ width: 130 }}>บัญชีที่ใช้หัก</th>
                  <th className="right" style={{ width: 110 }}>ยอดหัก</th>
                  <th className="center" style={{ width: 90 }}>ความถี่</th>
                  <th className="center" style={{ width: 70 }}>ประวัติ</th>
                  <th className="center" style={{ width: 100 }}>สถานะ</th>
                  <th className="center" style={{ width: 150 }}>ผลหักงวด {fnlPeriodLabel(period)}</th>
                  <th className="center" style={{ width: 100 }}>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => {
                  const st = FNL_STATUS[r.status] || FNL_STATUS.active;
                  return (
                    <tr key={r.id}>
                      <td><span className="chip info"><span className="dot-c" />{FUNDS[r.fund]?.code}</span></td>
                      <td className="mono">{r.member}</td>
                      <td>{r.name}</td>
                      <td>{(() => { const a = accOf(r.accNo); return a && a.status === 'active'
                        ? <><div className="mono">{r.accNo}</div><div className="muted" style={{ fontSize: 11 }}>{a.type}</div></>
                        : <><div className="mono">{r.accNo || '—'}</div><div style={{ fontSize: 11, color: 'var(--danger)' }}>ไม่พบบัญชี — กดแก้ไขเพื่อเลือกบัญชี</div></>; })()}</td>
                      <td className="right mono">
                        <b>{fmt.money(r.amount, 2)}</b>
                      </td>
                      <td className="center">{r.freq}</td>
                      <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติการหักเงิน ฌปท / ฌาปนกิจ" module="หักเงิน ฌปท/ฌาปนกิจ" code={r.member} name={r.name} smp={'ลงทะเบียนหักเงิน ' + ((FUNDS[r.fund] && FUNDS[r.fund].code) || '')} />}</td>
                      <td className="center"><span className={"pill " + st.pill}>{st.label}</span></td>
                      <td className="center">
                        {(() => { const it = itemOf(r);
                          if (!it) return r.status !== 'active' ? <span className="muted">—</span> : <span className="pill neutral">{run ? 'ไม่ได้หัก' : 'รอหัก'}</span>;
                          return it.result === 'success' ? <span className="pill ok">สำเร็จ</span>
                            : <><span className="pill bad">ไม่สำเร็จ</span><div style={{ fontSize: 10.5, color: 'var(--danger)', marginTop: 2 }}>{it.reason}</div></>; })()}
                      </td>
                      <td className="center"><button className="btn sm ex-row-btn" onClick={() => setEditRec(r)}><Icon name="edit" size={13} /> แก้ไข</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lt-list-foot muted">
          <Icon name="info" size={12} /> ประมวลผลเดือนละครั้งต่องวด — หักจากบัญชีเงินฝากจริงและลงรายการถอนในสมุดบัญชี · ตรวจยอดถอนได้ (หลังหักยอดขั้นต่ำและยอดอายัด) กรณีไม่พอจะไม่หักเงินเลยและแสดงเหตุผล
        </div>
      </div>

      {editRec && <FnlEditModal rec={editRec} accounts={accounts} onClose={() => setEditRec(null)} onSubmit={submitEdit} />}
    </div>
  );
}

Object.assign(window, { DepFuneralConfigPage });
