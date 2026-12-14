// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › สหกรณ์อื่น › บันทึกรับชำระรายงวด + ใบเสร็จรับเงิน
//  (ข้อ 15 ลำดับ 27 + 28 · REQ-871 · 872 · 873)
//  อยู่ในระบบลงทุนเท่านั้น ไม่รวมกับระบบเงินกู้ — ใช้ตัวช่วยกลาง iclXxx จากไฟล์ 450
//  ข้อมูลตัวอย่างทั้งหมดเป็นข้อมูลสมมติ
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo, useEffect } = React;

const ICP_TYPES = { INSTALLMENT: 'รับตามงวดที่ถึงกำหนด', ADVANCE: 'รับล่วงหน้า', PAYOFF: 'ปิดหนี้ก่อนกำหนด' };
const ICP_METHODS = { TRANSFER: 'โอนเข้าบัญชีธนาคารของสหกรณ์', TRANSFERSAVING: 'โอนเข้าบัญชีเงินฝากออมทรัพย์ของสหกรณ์', OTHER: 'อื่น ๆ' };
const ICP_PAGE = 10;

// โหลดข้อมูลร่วม (มีสถานะกำลังโหลด / ผิดพลาด)
function icpUseData() {
  const [d, setD] = useState({ state: 'loading', loans: [], pays: [], setting: null, msg: '' });
  const load = () => {
    setD(x => ({ ...x, state: 'loading' }));
    setTimeout(() => {
      try { setD({ state: 'ok', loans: window.iclLoadLoans(), pays: window.iclLoadPays(), setting: window.iclLoadSetting(), msg: '' }); }
      catch (e) { setD(x => ({ ...x, state: 'error', msg: e.message })); }
    }, 250);
  };
  useEffect(load, []);
  return [d, setD, load];
}
const icpNextSeq = (pays) => pays.reduce((m, p) => Math.max(m, Number(String(p.paymentNo).split('-').pop()) || 0, Number(String(p.receiptNo).split('-').pop()) || 0), 0) + 1;

// แบ่งยอดที่รับ: ค่าปรับของทุกงวด → ดอกเบี้ยของทุกงวด → เงินต้นของทุกงวด (ข้ามงวด · เรียงตามลำดับงวด)
function icpAllocate(amount, targets, setting) {
  let rest = window.iclR2(amount);
  const lines = targets.map(t => ({ scheduleId: t.row.id, installmentNo: t.row.no, principal: 0, interest: 0, penalty: 0 }));
  [['pen', 'penalty'], ['int', 'interest'], ['pri', 'principal']].forEach(([c, field]) => {
    targets.forEach((t, i) => {
      const take = window.iclR2(Math.min(rest, t[c]));
      if (take > 0) { lines[i][field] = take; rest = window.iclR2(rest - take); }
    });
  });
  return { lines: lines.filter(l => l.principal + l.interest + l.penalty > 0), rest };
}

// ─── หน้าบันทึกรับชำระ ────────────────────────────────────────────────
function CoopLoanPaymentPage({ onToast, onNavigate, canEdit = true, denied = false }) {
  const [d, setD, reload] = icpUseData();
  const today = window.iclToday();
  const E0 = { loanNo: '', type: 'INSTALLMENT', date: today, amount: '', method: 'TRANSFER', bank: '', acct: '', ref: '', note: '', adjust: '' };
  const [f, setF] = useState(E0);
  const [amtTouched, setAmtTouched] = useState(false);
  const [penOv, setPenOv] = useState({});
  const [err, setErr] = useState({});
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(null);
  const [printing, setPrinting] = useState(false);
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setErr(e => ({ ...e, [k]: undefined })); if (k === 'amount') setAmtTouched(true); if (k === 'type' || k === 'date' || k === 'loanNo') { setAmtTouched(false); setPenOv({}); } };

  useEffect(() => {
    if (d.state !== 'ok') return;
    let pre = null; try { pre = localStorage.getItem('invest_coop_pay_prefill'); localStorage.removeItem('invest_coop_pay_prefill'); } catch (e) {}
    if (pre && d.loans.some(l => l.investmentNo === pre && l.contractStatus === 'ISSUED')) setF(s => ({ ...s, loanNo: pre }));
  }, [d.state]);

  const loan = d.loans.find(l => l.investmentNo === f.loanNo) || null;
  const calc = useMemo(() => {
    if (!loan) return null;
    const rows = window.iclRows(loan, d.pays).filter(r => r.status !== 'PAID');
    let sel;
    if (f.type === 'INSTALLMENT') sel = rows.filter(r => r.dueDate <= f.date);
    else sel = rows;
    const isPay = f.type === 'PAYOFF';
    const targets = sel.map(r => {
      const future = isPay && r.dueDate > f.date;
      const penAuto = window.iclPenaltyDue(loan, r, f.date, d.setting);
      const pen = penOv[r.id] !== undefined && penOv[r.id] !== '' ? window.iclNum(penOv[r.id]) : penAuto;
      return { row: r, pen, penAuto, int: future ? 0 : r.leftI, pri: r.leftP, future };
    });
    // ปิดหนี้ก่อนกำหนด: ดอกเบี้ยนับถึงวันรับเงิน (วันจริง ÷ 365 · นับวันเริ่ม ไม่นับวันสิ้นสุด) บนเงินต้นของงวดที่ยังไม่ถึงกำหนด
    // เริ่มนับจากวันครบงวดล่าสุดที่ผ่านมา (ไม่มี = วันเริ่มคิดดอกเบี้ย) · ไม่มีค่าปรับปิดหนี้ในรอบแรก
    const prepay = 0;
    if (isPay) {
      const fut = targets.filter(t => t.future);
      if (fut.length) {
        const past = (loan.schedule || []).filter(r => r.dueDate <= f.date).map(r => r.dueDate).sort();
        const from = past.length ? past[past.length - 1] : loan.startDate;
        const base = fut.reduce((a, t) => a + t.pri, 0);
        fut[0].int = window.iclInterestBetween(loan, base, from, f.date);   // แบ่งช่วงเมื่ออัตราเปลี่ยน (รอบ 7 · FND-4904)
      }
    }
    const total = window.iclR2(targets.reduce((a, t) => a + t.pen + t.int + t.pri, 0));
    const dueNow = targets.filter(t => t.row.dueDate <= f.date);
    const defTotal = isPay ? total : window.iclR2((dueNow.length ? dueNow : targets.slice(0, 1)).reduce((a, t) => a + t.pen + t.int + t.pri, 0));
    return { targets, total, defTotal, prepay, isPay };
  }, [loan, d.pays, f.type, f.date, JSON.stringify(penOv), d.setting]);

  if (denied) return <div className="cfg-srch-std"><window.IclStateBox kind="denied" /></div>;
  if (d.state === 'loading') return <div className="cfg-srch-std"><window.IclStateBox kind="loading" /></div>;
  if (d.state === 'error') return <div className="cfg-srch-std"><window.IclStateBox kind="error" text={d.msg} onRetry={reload} /></div>;

  const issued = d.loans.filter(l => l.contractStatus === 'ISSUED');
  const amount = amtTouched || !calc ? f.amount : (calc.defTotal ? String(calc.defTotal) : '');
  const amtNum = window.iclNum(amount);
  const alloc = calc ? icpAllocate(amtNum, calc.targets, d.setting) : { lines: [], rest: 0 };
  const needBank = f.method !== 'OTHER';
  const lineOf = (id) => alloc.lines.find(l => l.scheduleId === id) || { principal: 0, interest: 0, penalty: 0 };

  const validate = () => {
    const e = {};
    if (!loan) e.loanNo = 'กรุณาเลือกสัญญา';
    if (!f.date) e.date = 'กรุณาระบุวันที่รับเงิน';
    else if (f.date > today) e.date = 'วันที่รับเงินต้องไม่เกินวันนี้';
    else if (loan && f.date < loan.contractDate) e.date = 'วันที่รับเงินต้องไม่ก่อนวันที่ทำสัญญา';
    if (calc && calc.targets.length === 0) e.type = f.type === 'INSTALLMENT' ? 'ไม่มีงวดที่ถึงกำหนด ณ วันที่เลือก — ลองเลือก “รับล่วงหน้า”' : 'สัญญานี้ไม่มีงวดค้างรับ';
    if (!(amtNum > 0)) e.amount = 'จำนวนเงินที่รับต้องมากกว่า 0';
    else if (calc && alloc.rest > 0.005) e.amount = 'รับเกินยอดที่ต้องชำระ ' + window.iclMoney(alloc.rest) + ' บาท — ลดจำนวนเงินลง';
    else if (calc && calc.isPay && Math.abs(amtNum - calc.total) > 0.005) e.amount = 'ปิดหนี้ก่อนกำหนดต้องรับเต็มจำนวน ' + window.iclMoney(calc.total) + ' บาท';
    if (f.type === 'ADVANCE' && !f.adjust) e.adjust = 'กรุณาเลือกวิธีปรับตารางงวดที่เหลือ (ลดจำนวนงวด หรือ ลดจำนวนเงินต่องวด)';
    Object.keys(penOv).forEach(k => { if (penOv[k] !== '' && window.iclNum(penOv[k]) < 0) e['pen' + k] = 'ค่าปรับต้องไม่ติดลบ'; });
    return e;
  };
  const askSave = () => { const e = validate(); setErr(e); if (Object.keys(e).length) { onToast && onToast('ยังบันทึกไม่ได้ — กรุณาแก้ช่องที่มีข้อความสีแดง'); return; } setConfirm(true); };
  const doSave = () => {
    const P = window.iclR2(alloc.lines.reduce((a, l) => a + l.principal, 0)), I = window.iclR2(alloc.lines.reduce((a, l) => a + l.interest, 0)), N = window.iclR2(alloc.lines.reduce((a, l) => a + l.penalty, 0));
    const seq = icpNextSeq(d.pays);
    const rec = { paymentNo: 'LP-2569-' + window.iclPad(seq, 5), receiptNo: 'RC-2569-' + window.iclPad(seq, 5), investmentNo: loan.investmentNo, type: f.type, date: f.date,
      principal: P, interest: I, penalty: N, total: window.iclR2(P + I + N), method: f.method, bank: f.bank, acct: f.acct, ref: f.ref, receiver: window.IV_USER || 'ผู้ใช้',
      status: 'ACTIVE', lines: alloc.lines, note: f.note, createdAt: today };
    const pays = d.pays.concat([rec]); window.iclSavePays(pays);
    let loans = d.loans;
    if (f.type === 'PAYOFF') {      // ปิดหนี้ก่อนกำหนด: ดอกเบี้ยตามตารางของงวดที่ยังไม่ถึงกำหนดถูกแทนด้วยดอกเบี้ยถึงวันรับ
      const futureIds = calc.targets.filter(t => t.future).map(t => t.row.id);
      loans = d.loans.map(l => l.investmentNo !== loan.investmentNo ? l : { ...l, schedule: l.schedule.map(r => futureIds.includes(r.id) ? { ...r, waived: true, waivedBy: rec.paymentNo } : r) });
      window.iclSaveLoans(loans);
    }
    if (f.type === 'ADVANCE' && f.adjust && P > 0) {
      // รอบ 10 (CHG-121 · DEC-854): ชำระพิเศษ (รับล่วงหน้า) — ปรับตารางงวดที่เหลือตามวิธีที่เลือก
      //  คงเฉพาะงวดที่ชำระครบแล้ว · งวดที่ยังไม่ชำระและงวดที่ชำระบางส่วนถูกแทนที่ด้วยงวดใหม่ (ต้นที่รับในงวดบางส่วนนับเป็นต้นที่รับแล้ว) · ดอกเบี้ยคิดจากเงินต้นคงเหลือใหม่ (DEC-859 (7))
      const L = loans.find(l => l.investmentNo === loan.investmentNo);
      const rowsNow = window.iclRows(L, pays);
      const keepRows = rowsNow.filter(r => r.status === 'PAID').map(r => ({ id: r.id, no: r.no, dueDate: r.dueDate, principal: r.paidP, interest: r.paidI, waived: false }));
      const firstPend = rowsNow.find(r => r.status !== 'PAID');
      const bal = window.iclR2(window.iclNum(L.amount) - rowsNow.reduce((a, r) => a + (r.paidP || 0), 0));
      const n0 = Math.floor(window.iclNum(L.installmentCount));
      let newSched, newCount = n0;
      if (bal <= 0.005 || !firstPend) { newSched = keepRows; newCount = keepRows.length; }
      else if (f.adjust === 'REDUCETERM') {
        // เกณฑ์เศษ (CALC-867): k = ตัดเศษ(ต้นคงเหลือ ÷ ต้นต่องวดเดิม) · เศษ R = ต้นคงเหลือ − ต้นต่องวด × k · R ≤ 0.005 × k ⇒ รวมเศษเข้างวดสุดท้าย (k งวด) ไม่งั้น k + 1 งวด · ไม่เกินจำนวนงวดที่ยังไม่ชำระเดิม · คิดเป็นสตางค์กันเศษทศนิยม
        const pC = Math.max(1, Math.round(firstPend.principal * 100)), balC = Math.round(bal * 100);
        const k = Math.floor(balC / pC), Rc = balC - pC * k;
        const nRem = k === 0 ? 1 : (Rc <= 0.5 * k ? k : k + 1);
        const nPend = rowsNow.filter(r => r.status !== 'PAID').length;
        newCount = keepRows.length + Math.max(1, Math.min(nRem, nPend));
        newSched = window.iclBuildSchedule({ ...L, installmentCount: newCount }, keepRows);
      } else newSched = window.iclBuildSchedule(L, keepRows);
      rec.schedBefore = L.schedule; rec.countBefore = n0; rec.adjust = f.adjust;   // เก็บไว้คืนเมื่อยกเลิกใบเสร็จ
      pays[pays.length - 1] = rec; window.iclSavePays(pays);
      loans = loans.map(l => l.investmentNo !== loan.investmentNo ? l : { ...l, schedule: newSched, installmentCount: newCount });
      window.iclSaveLoans(loans);
    }
    setD(x => ({ ...x, pays, loans }));
    setConfirm(false); setDone(rec);
    onToast && onToast('บันทึกรับชำระแล้ว · ออกใบเสร็จเลขที่ ' + rec.receiptNo);
  };

  if (done) {
    const dl = d.loans.find(l => l.investmentNo === done.investmentNo);
    return (
      <div className="cfg-srch-std" data-screen-label="บันทึกรับชำระสำเร็จ">
        <div className="search-card" style={{ textAlign: 'center', padding: '36px 16px' }}>
          <div className="gc-modal-ico" style={{ margin: '0 auto 10px' }}><Icon name="check" /></div>
          <div style={{ fontWeight: 600, fontSize: 16 }}>บันทึกรับชำระเรียบร้อยแล้ว</div>
          <div style={{ marginTop: 6, fontSize: 13 }}>ใบเสร็จเลขที่ <b className="mono">{done.receiptNo}</b> · รวม <b className="mono">{window.iclMoney(done.total)}</b> บาท</div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{window.iclCoopName(dl.coopCode)} · สัญญา {dl.contractNo}</div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16 }}>
            <button className="btn primary" onClick={() => setPrinting(true)}><Icon name="print" size={14} /> พิมพ์ใบเสร็จ</button>
            <button className="btn" onClick={() => { setDone(null); setF({ ...E0, loanNo: dl.investmentNo }); setAmtTouched(false); setPenOv({}); }}>บันทึกรับชำระอีกรายการ</button>
            {onNavigate && <button className="btn" onClick={() => onNavigate('coop-loan-receipt')}>ไปที่ใบเสร็จรับเงิน</button>}
          </div>
        </div>
        {printing && <window.IclPrintModal kind="RECEIPT" loan={dl} pay={done} onClose={() => setPrinting(false)} onPrinted={() => { setPrinting(false); onToast && onToast('บันทึกประวัติการพิมพ์ใบเสร็จแล้ว'); }} />}
      </div>
    );
  }

  const Err = ({ k }) => err[k] ? <div className="dep-error" style={{ marginTop: 4 }}><Icon name="info" size={12} /> {err[k]}</div> : null;
  const ord = 'ค่าปรับ → ดอกเบี้ย → เงินต้น (ข้ามงวด)';
  const sum = loan ? window.iclSummary(loan, d.pays) : null;

  return (
    <div className="cfg-srch-std" data-screen-label="บันทึกรับชำระเงินให้สหกรณ์อื่นกู้">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>บันทึกรับชำระเงินให้สหกรณ์อื่นกู้</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>รับชำระรายงวด รับล่วงหน้า หรือปิดหนี้ก่อนกำหนด — ออกใบเสร็จทุกครั้งที่บันทึก · เป็นเมนูของระบบลงทุนโดยเฉพาะ</div>
        </div>
      </div>
      {!canEdit && <div className="dep-error" style={{ marginBottom: 10 }}><Icon name="info" size={13} /> คุณมีสิทธิ์ดูอย่างเดียว บันทึกรับชำระไม่ได้</div>}

      <IvSection title="1. เลือกสัญญาและวันที่รับเงิน">
        <div className="iv-form-grid c3">
          <IvField label="สัญญาเงินให้สหกรณ์อื่นกู้" required span={2}>
            <select className="cfg-input" value={f.loanNo} onChange={(e) => set('loanNo', e.target.value)}>
              <option value="">— เลือกสัญญา —</option>
              {issued.map(l => <option key={l.investmentNo} value={l.investmentNo}>{l.contractNo} · {window.iclCoopName(l.coopCode)}</option>)}
            </select><Err k="loanNo" />
            {issued.length === 0 && <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>ยังไม่มีสัญญาที่ออกแล้ว — ออกสัญญาที่เมนู “สัญญาเงินให้สหกรณ์อื่นกู้” ก่อน</div>}
          </IvField>
          <IvField label="วันที่รับเงิน" required><ThaiDateField value={f.date} max={today} onChange={(v) => set('date', v)} /><Err k="date" /></IvField>
          <IvField label="ประเภทการรับ" required span={2}>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', paddingTop: 4 }}>
              {Object.entries(ICP_TYPES).map(([k, v]) => <label key={k} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="radio" name="icp-type" checked={f.type === k} onChange={() => set('type', k)} /> {v}</label>)}
            </div><Err k="type" />
          </IvField>
        </div>
        {loan && sum && (
          <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 12 }}>
            <IvStat label="สหกรณ์ผู้กู้" value={<span style={{ fontSize: 13 }}>{window.iclCoopName(loan.coopCode)}</span>} />
            <IvStat label="วงเงินกู้" value={window.iclMoney(loan.amount)} sub={loan.installmentCount + ' งวด'} />
            <IvStat label="เงินต้นคงเหลือ" value={window.iclMoney(sum.leftP)} />
            <IvStat label="ค้างชำระเกินกำหนด" value={sum.overdueCount + ' งวด'} sub={window.iclMoney(sum.overdueAmt) + ' บาท'} tone={sum.overdueCount ? 'danger' : undefined} />
          </div>
        )}
      </IvSection>

      {loan && calc && (
        <IvSection title="2. งวดที่รับ ณ วันที่เลือก" count={calc.targets.length + ' งวด'}
          right={<span className="muted" style={{ fontSize: 12 }}>ลำดับการหัก: {ord} (ตามค่าตั้ง)</span>}>
          <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 900 }}>
            <thead><tr><th className="center" style={{ width: 56 }}>งวด</th><th className="center">วันครบกำหนด</th><th className="right">เงินต้นค้าง</th><th className="right">ดอกเบี้ยค้าง</th><th className="right" style={{ width: 150 }}>ค่าปรับ</th><th className="right">รวมต้องชำระ</th><th className="right">จะหักครั้งนี้</th><th className="center">สถานะงวด</th></tr></thead>
            <tbody>
              {calc.targets.length === 0 && <tr><td colSpan="8" className="empty-state" style={{ padding: 22 }}>— ไม่มีงวดที่ต้องรับตามเงื่อนไขนี้ —</td></tr>}
              {calc.targets.map(t => {
                const a = lineOf(t.row.id); const got = a.principal + a.interest + a.penalty; const need = t.pen + t.int + t.pri;
                const st = got <= 0 ? t.row.status : (got >= need - 0.005 ? 'PAID' : 'PARTIAL');
                return (
                  <tr key={t.row.id}>
                    <td className="center">{t.row.no}</td>
                    <td className="center mono">{window.fmt.date(t.row.dueDate)}{t.row.overdue && <div><span className="pill bad" style={{ height: 18, padding: '0 6px' }}>เกินกำหนด</span></div>}</td>
                    <td className="right mono">{window.iclMoney(t.pri)}</td>
                    <td className="right mono">{window.iclMoney(t.int)}{t.future && <div className="muted" style={{ fontSize: 10 }}>นับถึงวันรับเงิน</div>}</td>
                    <td className="right">
                      <input className="cfg-input mono" type="number" min="0" step="0.01" style={{ textAlign: 'right', width: 120 }} value={penOv[t.row.id] !== undefined ? penOv[t.row.id] : (t.penAuto || '')} placeholder="0.00"
                        onChange={(e) => { setPenOv(o => ({ ...o, [t.row.id]: e.target.value })); setErr(x => ({ ...x, ['pen' + t.row.id]: undefined })); setAmtTouched(false); }} />
                      <Err k={'pen' + t.row.id} />
                    </td>
                    <td className="right mono">{window.iclMoney(need)}</td>
                    <td className="right mono"><b>{window.iclMoney(got)}</b>{got > 0 && <div className="muted" style={{ fontSize: 10 }}>ต้น {window.iclMoney(a.principal)} · ดอก {window.iclMoney(a.interest)} · ปรับ {window.iclMoney(a.penalty)}</div>}</td>
                    <td className="center"><span className={"pill " + window.ICL_SCHED_ST[st].pill}>{window.ICL_SCHED_ST[st].l}</span></td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr><td colSpan="5" className="right"><b>รวมที่ต้องชำระ</b></td><td className="right mono"><b>{window.iclMoney(calc.total)}</b></td><td className="right mono"><b>{window.iclMoney(amtNum - alloc.rest)}</b></td><td /></tr></tfoot>
          </table></div></div>
          <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
            ค่าปรับคำนวณจากเงินต้นที่ค้างของงวดตามอัตราชำระล่าช้าของสัญญา (ถ้าไม่ได้ตั้งอัตราจะเป็น 0) — เจ้าหน้าที่แก้ตัวเลขค่าปรับเองได้
            {calc.isPay && ' · ปิดหนี้ก่อนกำหนด: คิดดอกเบี้ยถึงวันที่รับเงิน (ตามจำนวนวันจริง ÷ 365) · ยังไม่มีค่าปรับปิดหนี้ก่อนกำหนดในรอบแรก'}
          </div>
          {f.type === 'ADVANCE' && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>วิธีปรับตารางงวดที่เหลือหลังชำระพิเศษ <span style={{ color: 'var(--danger)' }}>*</span></div>
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="radio" name="icp-adj" checked={f.adjust === 'REDUCETERM'} onChange={() => set('adjust', 'REDUCETERM')} /> ลดจำนวนงวด (เงินต่องวดเท่าเดิม ผ่อนจบเร็วขึ้น)</label>
                <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="radio" name="icp-adj" checked={f.adjust === 'REDUCEINSTALLMENT'} onChange={() => set('adjust', 'REDUCEINSTALLMENT')} /> ลดจำนวนเงินต่องวด (จำนวนงวดเท่าเดิม)</label>
              </div>
              <Err k="adjust" />
              <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>เมื่อบันทึก ระบบคำนวณงวดที่ยังไม่ได้รับใหม่ตามวิธีที่เลือก โดยดอกเบี้ยคิดจากเงินต้นคงเหลือใหม่ · งวดที่รับแล้วไม่เปลี่ยน · ยกเลิกใบเสร็จแล้วตารางกลับเป็นเดิม</div>
            </div>
          )}
        </IvSection>
      )}

      {loan && (
        <IvSection title="3. จำนวนเงินและวิธีรับ">
          <div className="iv-form-grid c3">
            <IvField label="จำนวนเงินที่รับ (บาท)" required hint={calc && !calc.isPay ? 'รับบางส่วนได้ — ระบบหักตามลำดับที่ตั้งไว้' : 'ปิดหนี้ต้องรับเต็มจำนวน'}>
              <IvMoneyInput value={amount} disabled={calc && calc.isPay} onChange={(v) => set('amount', v)} /><Err k="amount" />
            </IvField>
            <IvField label="วิธีรับเงิน" required><select className="cfg-input" value={f.method} onChange={(e) => set('method', e.target.value)}>{Object.entries(ICP_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></IvField>
            <IvField label="ธนาคารที่รับเงิน">
              <IvBankSelect value={f.bank} onChange={(v) => set('bank', v)} /><Err k="bank" />
            </IvField>
            <IvField label="เลขที่บัญชีที่รับ"><input className="cfg-input mono" value={f.acct} onChange={(e) => set('acct', e.target.value)} /></IvField>
            <IvField label="เลขที่อ้างอิง / หลักฐานการโอน"><input className="cfg-input mono" value={f.ref} onChange={(e) => set('ref', e.target.value)} /></IvField>
            <IvField label="หมายเหตุ"><input className="cfg-input" value={f.note} onChange={(e) => set('note', e.target.value)} /></IvField>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => { setF(E0); setErr({}); setPenOv({}); setAmtTouched(false); }}>ล้างข้อมูล</button>
            <button className="btn primary" disabled={!canEdit} title={canEdit ? undefined : 'ไม่มีสิทธิ์บันทึก'} onClick={askSave}><Icon name="check" size={14} /> บันทึกรับชำระ</button>
          </div>
        </IvSection>
      )}
      {!loan && <div className="muted" style={{ fontSize: 12, padding: '8px 4px' }}>เลือกสัญญาเพื่อดูงวดที่ต้องรับ</div>}

      {confirm && <window.IclConfirmModal title="ยืนยันบันทึกรับชำระ?" sub={loan.contractNo + ' · ' + window.iclCoopName(loan.coopCode)} okLabel="ยืนยันบันทึกและออกใบเสร็จ" onOk={doSave} onClose={() => setConfirm(false)}>
        <div>{ICP_TYPES[f.type]} วันที่ {window.fmt.date(f.date)}</div>
        <div style={{ marginTop: 6 }}>เงินต้น <b className="mono">{window.iclMoney(alloc.lines.reduce((a, l) => a + l.principal, 0))}</b> · ดอกเบี้ย <b className="mono">{window.iclMoney(alloc.lines.reduce((a, l) => a + l.interest, 0))}</b> · ค่าปรับ <b className="mono">{window.iclMoney(alloc.lines.reduce((a, l) => a + l.penalty, 0))}</b></div>
        <div style={{ marginTop: 6 }}>รวม <b className="mono">{window.iclMoney(amtNum)}</b> บาท</div>
        <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>ใบเสร็จออกทันทีและส่งรายการรับเงินไประบบการเงินและบัญชี — แก้ไขภายหลังไม่ได้ ต้องใช้การยกเลิกใบเสร็จ (กลับรายการ) พร้อมเหตุผลและผู้อนุมัติ</div>
      </window.IclConfirmModal>}
    </div>
  );
}

// ─── หน้าใบเสร็จรับเงิน ───────────────────────────────────────────────
function CoopLoanReceiptPage({ onToast, canEdit = true, denied = false }) {
  const [d, setD, reload] = icpUseData();
  const F0 = { q: '', status: '', coop: '' };
  const [f, setF] = useState(F0); const [qf, setQf] = useState(F0);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ k: 'receiptNo', dir: 'desc' });
  const [modal, setModal] = useState(null);

  if (denied) return <div className="cfg-srch-std"><window.IclStateBox kind="denied" /></div>;
  if (d.state === 'loading') return <div className="cfg-srch-std"><window.IclStateBox kind="loading" /></div>;
  if (d.state === 'error') return <div className="cfg-srch-std"><window.IclStateBox kind="error" text={d.msg} onRetry={reload} /></div>;

  const loanOf = (p) => d.loans.find(l => l.investmentNo === p.investmentNo) || {};
  const shown = d.pays.filter(p => {
    if (qf.status && p.status !== qf.status) return false;
    if (qf.coop && loanOf(p).coopCode !== qf.coop) return false;
    if (!qf.q.trim()) return true;
    const n = qf.q.toLowerCase();
    return [p.receiptNo, p.paymentNo, loanOf(p).contractNo, window.iclCoopName(loanOf(p).coopCode)].some(v => String(v ?? '').toLowerCase().includes(n));
  }).sort((a, b) => {
    const g = (x) => sort.k === 'total' ? x.total : sort.k === 'date' ? x.date : x.receiptNo;
    return (g(a) < g(b) ? -1 : g(a) > g(b) ? 1 : 0) * (sort.dir === 'asc' ? 1 : -1);
  });
  const pages = Math.max(1, Math.ceil(shown.length / ICP_PAGE)); const pg = Math.min(page, pages);
  const rowsView = shown.slice((pg - 1) * ICP_PAGE, pg * ICP_PAGE);
  const act = d.pays.filter(p => p.status === 'ACTIVE');
  const sortTh = (k, label, cls) => <th className={cls} style={{ cursor: 'pointer' }} onClick={() => setSort(s => ({ k, dir: s.k === k && s.dir === 'desc' ? 'asc' : 'desc' }))}>{label}{sort.k === k ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}</th>;

  // รอบ 6 (FND-4860): "ขอยกเลิกใบเสร็จ" ส่งคำขอกลับรายการเข้าคิวรออนุมัติ — ใบเสร็จยังมีผลจนกว่าผู้อนุมัติ (ผู้ใช้อีกคน) จะอนุมัติ
  const reverse = ({ reason }) => {
    const p = modal.pay;
    const r = window.ivaSubmitApv({ type: 'REVERSAL', invId: p.investmentNo, title: 'ยกเลิกใบเสร็จ ' + p.receiptNo, amount: p.total, reason,
      payload: { src: 'LOANPAY', kind: 'LOANPAY', paymentNo: p.paymentNo } });
    if (!r.ok) { setModal(null); onToast && onToast('ใบเสร็จนี้มีคำขอยกเลิกรออนุมัติอยู่แล้ว'); return; }
    const pays = d.pays.map(x => x.paymentNo === p.paymentNo ? { ...x, revPending: true } : x);
    window.iclSavePays(pays);
    setD(x => ({ ...x, pays })); setModal(null);
    window.ivaLog && window.ivaLog({ action: 'SUBMIT', invId: p.investmentNo, refNo: p.receiptNo, summary: 'ส่งคำขอยกเลิกใบเสร็จ ' + p.receiptNo + ' เพื่ออนุมัติ', reason });
    onToast && onToast('ส่งคำขอยกเลิกใบเสร็จ ' + p.receiptNo + ' ไปรออนุมัติแล้ว — ใบเสร็จยังมีผลจนกว่าจะอนุมัติ');
  };

  return (
    <div className="cfg-srch-std" data-screen-label="ใบเสร็จรับเงินให้สหกรณ์อื่นกู้">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ใบเสร็จรับเงิน (เงินให้สหกรณ์อื่นกู้)</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ดู พิมพ์ และยกเลิกใบเสร็จของการรับชำระ — เลขที่เรียงต่อเนื่องไม่ซ้ำ เลขที่ที่ยกเลิกแล้วไม่นำกลับมาใช้</div>
        </div>
      </div>
      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
        <IvStat label="ใบเสร็จที่มีผล" value={act.length + ' ใบ'} accent />
        <IvStat label="รับรวม (ที่มีผล)" value={window.iclMoney(act.reduce((a, p) => a + p.total, 0)) + ' บาท'} tone="success" />
        <IvStat label="ยกเลิกแล้ว" value={d.pays.length - act.length + ' ใบ'} />
      </div>
      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาเลขที่ใบเสร็จ, เลขที่สัญญา, ชื่อสหกรณ์..."
          onSearch={() => { setQf(f); setPage(1); }} onReset={() => { setF(F0); setQf(F0); setPage(1); }} count={shown.length} total={d.pays.length}>
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}>
            <option value="">ทุกสถานะ</option><option value="ACTIVE">มีผล</option><option value="REVERSED">ยกเลิกแล้ว</option>
          </select>
          <select className="filter-select" value={f.coop} onChange={(e) => setF(s => ({ ...s, coop: e.target.value }))}>
            <option value="">ทุกสหกรณ์</option>{window.iclCoops().map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </IvCfgToolbar>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1080 }}>
          <thead><tr>{sortTh('receiptNo', 'เลขที่ใบเสร็จ')}{sortTh('date', 'วันที่รับ', 'center')}<th>สหกรณ์ผู้ชำระ</th><th>เลขที่สัญญา</th><th>ประเภท</th><th className="right">เงินต้น</th><th className="right">ดอกเบี้ย</th><th className="right">ค่าปรับ</th>{sortTh('total', 'รวม', 'right')}<th className="center">สถานะ</th><th className="center" style={{ width: 230 }}>จัดการ</th></tr></thead>
          <tbody>
            {d.pays.length === 0 && <tr><td colSpan="11" className="empty-state" style={{ padding: 28 }}>— ยังไม่มีใบเสร็จ ใบเสร็จจะเกิดขึ้นเมื่อบันทึกรับชำระ —</td></tr>}
            {d.pays.length > 0 && rowsView.length === 0 && <tr><td colSpan="11" className="empty-state" style={{ padding: 28 }}>— ไม่พบใบเสร็จตามเงื่อนไข —</td></tr>}
            {rowsView.map(p => {
              const l = loanOf(p); const cnt = window.iclPrintCount('RECEIPT', p.paymentNo);
              return (
                <tr key={p.paymentNo} className={p.status === 'REVERSED' ? 'dat-off' : undefined}>
                  <td className="mono">{p.receiptNo}</td><td className="center mono">{window.fmt.date(p.date)}</td>
                  <td>{window.iclCoopName(l.coopCode)}</td><td className="mono">{l.contractNo || p.investmentNo}</td>
                  <td style={{ fontSize: 12 }}>{ICP_TYPES[p.type]}</td>
                  <td className="right mono">{window.iclMoney(p.principal)}</td><td className="right mono">{window.iclMoney(p.interest)}</td><td className="right mono">{window.iclMoney(p.penalty)}</td>
                  <td className="right mono"><b>{window.iclMoney(p.total)}</b></td>
                  <td className="center">{p.status === 'ACTIVE' ? <span className="pill ok">มีผล</span> : <><span className="pill bad">ยกเลิก</span><div className="muted" style={{ fontSize: 10, maxWidth: 160 }}>{p.revReason}</div></>}</td>
                  <td className="center" style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn sm ex-row-btn" onClick={() => setModal({ k: 'print', pay: p })}><Icon name="print" size={13} /> {cnt ? 'พิมพ์ซ้ำ' : 'พิมพ์'}</button>{' '}
                    <button className="btn sm ex-row-btn" onClick={() => setModal({ k: 'hist', pay: p })}><Icon name="history" size={13} /> ประวัติ</button>{' '}
                    {p.status === 'ACTIVE' && p.revPending && <span className="pill warn">รออนุมัติยกเลิก</span>}
                    {p.status === 'ACTIVE' && !p.revPending && canEdit && <button className="btn sm ex-row-btn" style={{ color: 'var(--danger)' }} onClick={() => setModal({ k: 'rev', pay: p })}>ขอยกเลิกใบเสร็จ</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12 }}>
          <span className="muted">แสดง {shown.length ? (pg - 1) * ICP_PAGE + 1 : 0}–{Math.min(pg * ICP_PAGE, shown.length)} จาก {shown.length} รายการ · หน้าละ {ICP_PAGE} รายการ</span>
          <span style={{ flex: 1 }} />
          <button className="btn sm" disabled={pg <= 1} onClick={() => setPage(pg - 1)}>‹ ก่อนหน้า</button><span>หน้า {pg} / {pages}</span>
          <button className="btn sm" disabled={pg >= pages} onClick={() => setPage(pg + 1)}>ถัดไป ›</button>
        </div>
      </div>

      {modal && modal.k === 'print' && <window.IclPrintModal kind="RECEIPT" loan={loanOf(modal.pay)} pay={modal.pay} onClose={() => setModal(null)} onPrinted={() => { setModal(null); onToast && onToast('บันทึกประวัติการพิมพ์ใบเสร็จแล้ว'); }} />}
      {modal && modal.k === 'hist' && <window.IclPrintHistoryModal type="RECEIPT" refNo={modal.pay.paymentNo} title={modal.pay.receiptNo} onClose={() => setModal(null)} />}
      {modal && modal.k === 'rev' && <window.IclReasonModal title="ขอยกเลิกใบเสร็จ (กลับรายการรับชำระ)" sub={modal.pay.receiptNo + ' · ' + window.iclMoney(modal.pay.total) + ' บาท'} danger okLabel="ส่งคำขอยกเลิกใบเสร็จ"
        desc="คำขอจะไปรออนุมัติที่หน้า “รออนุมัติ” ผู้อนุมัติต้องเป็นผู้ใช้อีกคนที่ไม่ใช่ผู้ขอ เมื่ออนุมัติแล้วงวดที่เกี่ยวข้องจะกลับเป็นยอดก่อนรับ ระบบสร้างรายการกลับบัญชี และเลขที่ใบเสร็จนี้จะไม่ถูกนำกลับมาใช้" onClose={() => setModal(null)} onOk={reverse} />}
    </div>
  );
}

Object.assign(window, { CoopLoanPaymentPage, CoopLoanReceiptPage });
})();
