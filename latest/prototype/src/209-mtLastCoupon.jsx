// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › การทำงาน — ประมวลผลวันครบกำหนด
//  รายการครบกำหนด + เงินต้น + ดอกเบี้ยงวดสุดท้าย (จากตารางรับดอกเบี้ย) +
//  บันทึกการไถ่ถอน + ปิดสถานะ + ใบสำคัญรับ (ร่าง) ส่งฝ่ายบัญชี
// ════════════════════════════════════════════════════════════════════

const mtSticky = (el) => {
  if (!el || el.__stk) return; el.__stk = true;
  const sc = el.closest('.main') || window;
  const bc = sc.querySelector ? sc.querySelector('.breadcrumb-bar') : null;
  const topPx = (bc ? bc.offsetHeight : 0) - 16;
  el.style.top = topPx + 'px';
  const on = () => {
    const r = el.getBoundingClientRect(), s2 = sc.getBoundingClientRect ? sc.getBoundingClientRect() : { top: 0 };
    el.classList.toggle('stuck', (sc.scrollTop || 0) > 4 && Math.abs(r.top - (s2.top + topPx + 16)) < 2);
  };
  sc.addEventListener('scroll', on, { passive: true }); on();
};

const MT_GL = { invest: '113000', income: '420000' };
const mtFreqMonths = (f) => f === 'รายเดือน' ? 1 : f === 'ราย 3 เดือน' ? 3 : f === 'ราย 6 เดือน' ? 6 : 12;

// ประมาณดอกเบี้ยงวดสุดท้าย (ใช้เมื่อไม่มีตารางรับดอกเบี้ย)
function mtLastCoupon(p) {
  const principal = window.ivIsInstallment(p) ? window.ivPrincipalState(p).balance : (p.faceValue || p.investAmount || 0);   // รอบ 10: ทยอยคืนต้น = ดอกคิดจากต้นคงเหลือ
  return Math.round(principal * (Number(p.couponRate || 0) / 100) * (mtFreqMonths(p.couponFreq) / 12) * 100) / 100;
}
// งวดดอกเบี้ยสุดท้ายในตารางรับดอกเบี้ย (ยังไม่รับ) — งวดที่ตรง/ใกล้วันครบกำหนดที่สุด
function mtLastRet(p, rets) {
  const mine = rets.filter(r => r.invId === p.id && r.status !== 'received' && r.type === 'ดอกเบี้ย' && r.dueDate <= p.maturityDate)
    .sort((a, b) => (a.dueDate < b.dueDate ? 1 : -1));
  if (!mine.length) return null;
  const d = new Date(p.maturityDate); d.setMonth(d.getMonth() - mtFreqMonths(p.couponFreq));
  return mine[0].dueDate > d.toISOString().slice(0, 10) ? mine[0] : null;
}
// เงินต้นที่จะได้รับคืนตอนครบกำหนด — ลดต้นลดดอก = เงินต้นคงเหลือ (รวมงวดที่ยังไม่รับ)
//  รอบ 10 (CHG-121): รายการทยอยคืนเงินต้น = ต้นคงเหลือ (หน้าตั๋วทั้งฉบับ − เงินต้นที่รับแล้ว) · ต้นทุน = ราคาทุนคงเหลือ
const mtPrincipalLeft = (p, rets) => window.ivIsInstallment(p) ? window.ivPrincipalState(p, rets).balance : p.amortize
  ? Math.round((rets || window.ivLoadReturns()).filter(r => r.invId === p.id && r.status !== 'received').reduce((a, r) => a + Number(r.principal || 0), 0) * 100) / 100
  : (p.faceValue || p.investAmount || 0);
// ยอดที่ยังรอรับของงวดผลตอบแทน — งวดที่รับบางส่วนแล้ว (รอบ 13 · FND-4933) นับเฉพาะส่วนที่เหลือ
const mtRemOf = (r) => Math.max(0, Math.round((Number(r.expect || 0) - (r.status === 'partial' ? Number(r.actual || 0) : 0)) * 100) / 100);
const mtCouponOf = (p, rets) => { const r = mtLastRet(p, rets); return r ? mtRemOf(r) : mtLastCoupon(p); };

// ใบสำคัญรับ (ร่าง): Dr เงินรับ (ตามวิธีรับ) · Dr ภาษีถูกหัก · Dr ค่าธรรมเนียม · Cr เงินลงทุน (ทุน) · Cr ดอกเบี้ยรับ · Cr/Dr กำไร(ขาดทุน)จากการไถ่ถอน
function mtBuildJvLines(p, c) {
  const name = p.securityName;
  const debit = window.ivRecvDebitAcct ? window.ivRecvDebitAcct(c.method) : '110120';
  const refTxt = window.ivRecvRefText ? window.ivRecvRefText(c) : (c.bank || '');
  const lines = [{ acct: debit, desc: 'รับเงินไถ่ถอน ' + name + ' (' + c.method + ')', ref: refTxt, dr: c.net, cr: 0 }];
  if (c.tax > 0) lines.push({ acct: '', desc: 'ภาษีถูกหัก ณ ที่จ่าย', ref: p.id, dr: c.tax, cr: 0 });
  if (c.fee > 0) lines.push({ acct: '', desc: 'ค่าธรรมเนียมไถ่ถอน', ref: p.id, dr: c.fee, cr: 0 });
  if (c.gain < 0) lines.push({ acct: '', desc: 'ขาดทุนจากการไถ่ถอนเงินลงทุน', ref: p.id, dr: -c.gain, cr: 0 });
  lines.push({ acct: MT_GL.invest, desc: 'ไถ่ถอนเงินลงทุน ' + name, ref: p.id, dr: 0, cr: c.cost });
  if (c.coupon > 0) lines.push({ acct: MT_GL.income, desc: 'ผลตอบแทนรับพร้อมไถ่ถอน ' + name, ref: p.id, dr: 0, cr: c.coupon });
  if (c.gain > 0) lines.push({ acct: '', desc: 'กำไรจากการไถ่ถอนเงินลงทุน', ref: p.id, dr: 0, cr: c.gain });
  return lines;
}
function mtCreateJv(p, c) {
  if (!window.jvLoad || !window.jvSave || !window.jvNextNo) return null;
  const list = window.jvLoad();
  const id = window.jvNextNo(list, c.redeemDate, 'RV');
  list.unshift({ id, vtype: 'RV', mtype: 'TRN', docDate: c.redeemDate, createdBy: IV_USER, branch: 'สำนักงานใหญ่',
    ref: c.ref, desc: 'รับเงินไถ่ถอนเงินลงทุนครบกำหนด ' + p.securityName + ' (' + p.id + ')',
    note: 'สร้างอัตโนมัติจากระบบการลงทุน — ประมวลผลวันครบกำหนด', status: 'draft', lines: mtBuildJvLines(p, c) });
  window.jvSave(list);
  return id;
}

// ─── โมดัลบันทึกการไถ่ถอน ─────────────────────────────────────────────
function RedeemModal({ p, rets, onClose, onSave }) {
  const isInst = window.ivIsInstallment(p);
  const pst = window.ivPrincipalState(p, rets);
  const principal = mtPrincipalLeft(p, rets);
  // รอบ 12 (FND-4930 · DEC-859 (4)): รายการทยอยคืนต้น กำไร/ขาดทุนคิดจากมูลค่าตามบัญชีหลังตัดจำหน่าย — ณ ครบกำหนดเท่ากับต้นคงเหลือ จึงเป็น 0 (ต้นแบบยังไม่ตัดจำหน่ายรายงวด ส่วนต่างราคาทุนคงเหลือกับต้นคงเหลือถือว่าตัดจำหน่ายครบแล้ว)
  const cost = isInst ? principal : p.amortize ? principal : (p.investAmount || 0);
  const lastRet = mtLastRet(p, rets);
  // งวดผลตอบแทนที่ยังค้างรับทั้งหมดของรายการนี้ — เลือกรับรวมพร้อมไถ่ถอนได้ (ไม่รวมงวดเงินต้น: งวดเงินต้นที่เหลือปิดพร้อมไถ่ถอนทั้งหมด)
  const pend = rets.filter(r => r.invId === p.id && r.status !== 'received' && r.type !== window.IV_PRIN).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const pendPrin = isInst ? pst.pending.concat((pst.part || []).filter(r => !r.restClosed)) : [];   // งวดรอรับ + งวดที่รับบางส่วน (ส่วนที่เหลือเป็นยกเลิก · ส่วนที่รับแล้วคงไว้ — FND-4928)
  const partCnt = isInst ? (pst.part || []).filter(r => !r.restClosed).length : 0;
  const [sel, setSel] = useState(() => pend.map(r => r.id));
  const selRows = pend.filter(r => sel.includes(r.id));
  const sumSel = (ids) => Math.round(pend.filter(r => ids.includes(r.id)).reduce((a, r) => a + mtRemOf(r), 0) * 100) / 100;   // งวดที่รับบางส่วนแล้ว = นับเฉพาะส่วนที่เหลือ
  const [coupon, setCoupon] = useState(String(pend.length ? sumSel(pend.map(r => r.id)) : mtLastCoupon(p)));
  const toggle = (id) => { const ids = sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]; setSel(ids); setCoupon(String(sumSel(ids))); };
  const [tax, setTax] = useState('0');
  const [fee, setFee] = useState('0');
  const [redeemDate, setRedeemDate] = useState(p.maturityDate && p.maturityDate < ivToday() ? p.maturityDate : ivToday());
  const [pay, setPay] = useState(() => (window.ivRecvDefaults ? window.ivRecvDefaults(null) : { method: 'โอนเข้าบัญชี', bank: '' }));
  const [note, setNote] = useState('');

  const c = Number(coupon || 0), tx = Number(tax || 0), f = Number(fee || 0);
  const net = principal + c - tx - f;
  const gain = Math.round((principal - cost) * 100) / 100;
  const inErr = !redeemDate ? 'กรุณาระบุวันที่รับเงิน' : redeemDate > ivToday() ? 'วันที่รับเงินต้องไม่เป็นวันในอนาคต'
    : (tx < 0 || f < 0 || c < 0) ? 'ผลตอบแทน ภาษี และค่าธรรมเนียมต้องไม่ติดลบ' : net <= 0 ? 'ยอดรับสุทธิต้องมากกว่า 0' : '';
  const valid = !inErr && (!window.ivRecvValid || window.ivRecvValid(pay));
  const DateF = window.ThaiDateField;
  const Pay = window.IvRecvMethodFields;
  const sign = (v) => (v > 0 ? '+ ' : v < 0 ? '− ' : '') + fmt.money(Math.abs(v), 2);

  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 580, top: 'calc(50% + 32px)', maxHeight: 'calc(100vh - 112px)', overflowY: 'auto' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="calendar" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>บันทึกการไถ่ถอน (ครบกำหนด)</h2>
            <div className="muted" style={{ fontSize: 11 }}>{p.id} · {p.securityName}</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="iv-recv-head">
            <div><span className="iv-recv-k">วันที่ครบกำหนด</span><span className="iv-recv-v">{fmt.date(p.maturityDate)}</span></div>
            <div><span className="iv-recv-k">{isInst ? 'เงินต้นที่ได้รับคืน (ต้นคงเหลือ)' : 'เงินต้นที่ได้รับคืน'}</span><span className="iv-recv-v mono">{fmt.money(principal, 2)}</span></div>
            <div><span className="iv-recv-k">{isInst ? 'มูลค่าตามบัญชี ณ ครบกำหนด' : 'ต้นทุนตามบัญชี'}</span><span className="iv-recv-v mono">{fmt.money(cost, 2)}</span></div>
          </div>
          {isInst && (
            <div className="dat-read" style={{ marginTop: 10, fontSize: 12.5 }}>
              รายการทยอยคืนเงินต้น · หน้าตั๋วทั้งฉบับ {fmt.money(pst.face, 2)} · รับเงินต้นมาแล้ว {fmt.money(pst.received, 2)} ({pst.done.length} งวด) · เงินต้นที่ได้รับคืนวันนี้ = ต้นคงเหลือ (งวดเงินต้นสุดท้าย){pendPrin.length > 1 ? ' · งวดเงินต้นที่ยังไม่ได้บันทึกรับ ' + pendPrin.length + ' งวดจะถูกยกเลิก เพราะเงินต้นที่เหลือรวมอยู่ในยอดไถ่ถอนนี้แล้ว' : ''}{partCnt > 0 ? ' · มี ' + partCnt + ' งวดที่รับบางส่วนไว้ — ส่วนที่รับแล้วคงไว้ ส่วนที่เหลือของงวดเป็นยกเลิก' : ''}
              <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>กำไร/ขาดทุนคิดจากมูลค่าตามบัญชีหลังตัดจำหน่าย ณ ครบกำหนด (= ต้นคงเหลือ จึงเป็น 0.00) · ราคาทุนคงเหลือ {fmt.money(pst.costLeft, 2)} บาท ต่างจากต้นคงเหลือ {fmt.money(Math.round((pst.costLeft - principal) * 100) / 100, 2)} บาท ถือว่าตัดจำหน่ายครบแล้ว — ต้นแบบนี้ยังไม่ตัดจำหน่ายรายงวด</div>
            </div>
          )}
          <div className="iv-form-grid c2" style={{ marginTop: 10 }}>
            <IvField label="วันที่รับเงิน" required>
              {DateF ? <DateF value={redeemDate} onChange={setRedeemDate} /> : <input className="cfg-input" type="date" value={redeemDate} onChange={(e) => setRedeemDate(e.target.value)} />}
            </IvField>
            <IvField label={pend.length ? 'ผลตอบแทนที่รับ (' + selRows.length + ' งวด)' : 'ดอกเบี้ยงวดสุดท้าย (ประมาณการ)'}><IvMoneyInput value={coupon} onChange={setCoupon} /></IvField>
            <IvField label="ภาษีหัก ณ ที่จ่าย"><IvMoneyInput value={tax} onChange={setTax} /></IvField>
            <IvField label="ค่าธรรมเนียม"><IvMoneyInput value={fee} onChange={setFee} /></IvField>
            {Pay && <Pay v={pay} onChange={setPay} />}
            <IvField label="หมายเหตุ" span={2}>
              <input className="cfg-input" value={note} placeholder="เช่น ไถ่ถอนครบกำหนดตามปกติ" onChange={(e) => setNote(e.target.value)} />
            </IvField>
          </div>
          {pend.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <label className="iv-flabel">งวดผลตอบแทนที่ค้างรับ — เลือกงวดที่รับพร้อมไถ่ถอน</label>
              <div className="table-wrap"><table className="tbl">
                <thead><tr><th style={{ width: 36 }} /><th>เลขที่งวด</th><th>ประเภท</th><th className="center">รอบวันที่รับ</th><th className="right">คาดว่าจะรับ</th></tr></thead>
                <tbody>
                  {pend.map(r => (
                    <tr key={r.id} className="clickable" onClick={() => toggle(r.id)}>
                      <td className="center"><input type="checkbox" checked={sel.includes(r.id)} readOnly /></td>
                      <td className="mono">{r.id}</td><td>{r.type}</td>
                      <td className="center mono" style={{ fontSize: 12 }}>{fmt.date(r.dueDate)}</td>
                      <td className="right mono">{fmt.money(mtRemOf(r), 2)}{r.status === 'partial' && <div className="muted" style={{ fontSize: 10.5 }}>รับบางส่วนแล้ว {fmt.money(r.actual, 2)}</div>}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>
          )}
          <div className="iv-net-box">
            <div className="iv-net-row"><span>เงินต้น + ผลตอบแทน</span><span className="mono">{fmt.money(principal + c, 2)}</span></div>
            <div className="iv-net-row"><span>หัก ภาษี / ค่าธรรมเนียม</span><span className="mono">{fmt.money(tx + f, 2)}</span></div>
            <div className="iv-net-row"><span>ยอดรับสุทธิ</span><span className="mono"><b>{fmt.money(net, 2)}</b></span></div>
            <div className="iv-net-row"><span>กำไร/ขาดทุนจากการไถ่ถอน (เงินต้น − ต้นทุน)</span>
              <span className={'mono ' + (gain > 0 ? 'iv-pos' : gain < 0 ? 'iv-neg' : '')}>{sign(gain)}</span></div>
          </div>
          {inErr && <div className="dep-error" style={{ marginTop: 10 }} role="alert"><Icon name="info" size={13} /> {inErr}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} disabled={!valid}
                    onClick={() => onSave(p, { principal, cost, coupon: c, tax: tx, fee: f, net, gain, redeemDate, note, retIds: sel, prinIds: pendPrin.map(r => r.id), ...pay,
                      bank: pay.method === 'โอนเข้าบัญชี' ? pay.bank : '', ref: pay.transferRef || pay.receiptNo || pay.chequeNo || ('RD-' + redeemDate.replace(/-/g, '').slice(2)) })}>
              <Icon name="check" /> บันทึกไถ่ถอน & ปิดสถานะ
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function MaturityProcessPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [port, setPort] = useState(window.ivLoadPort);
  const [rets, setRets] = useState(window.ivLoadReturns);
  const [redeem, setRedeem] = useState(null);
  const [recvRow, setRecvRow] = useState(null);
  const plusDays = (n) => { const d = new Date(ivToday()); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const MT_F0 = { q: '', from: '', to: plusDays(90), status: 'all' };
  const [f, setF] = useState(MT_F0);
  const [qf, setQf] = useState(MT_F0);

  const matItems = port.filter(p => p.maturityDate && (p.status === 'active' || p.status === 'matured'))
    .sort((a, b) => (a.maturityDate < b.maturityDate ? -1 : 1));
  const rows = matItems.filter(p => {
    const d = window.ivDaysToMaturity(p.maturityDate);
    if (qf.from && p.maturityDate < qf.from) return false;
    if (qf.to && p.maturityDate > qf.to) return false;
    if (qf.status === 'overdue') { if (!(d < 0 && p.status === 'active')) return false; }
    else if (qf.status !== 'all' && p.status !== qf.status) return false;
    const q = qf.q.trim().toLowerCase();
    if (q && !((p.id + ' ' + p.securityName + ' ' + (p.securityCode || '')).toLowerCase().includes(q))) return false;
    return true;
  });

  const handleRedeem = (p, c) => {
    const jvId = mtCreateJv(p, c);
    const nextPort = port.map(x => x.id === p.id ? { ...x, status: 'matured', accrued: 0, nextCouponDate: null, currentValue: 0,
      redeem: { date: c.redeemDate, principal: c.principal, coupon: c.coupon, tax: c.tax, fee: c.fee, net: c.net, gain: c.gain, method: c.method, ref: c.ref, jvId, note: c.note } } : x);
    setPort(nextPort); window.ivSavePort(nextPort);
    let nextRets = rets;
    if (c.retIds && c.retIds.length) {
      // กระจายยอดที่รับจริงตามงวด — ส่วนต่าง/ภาษีลงงวดสุดท้ายที่เลือก
      const picked = rets.filter(r => c.retIds.includes(r.id)).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
      const lastId = picked[picked.length - 1].id;
      const restSum = picked.slice(0, -1).reduce((a, r) => a + mtRemOf(r), 0);
      nextRets = nextRets.map(r => {
        if (!c.retIds.includes(r.id)) return r;
        const isLast = r.id === lastId;
        const wasP = r.status === 'partial';   // รอบ 13: งวดที่รับบางส่วนแล้ว — รับส่วนที่เหลือพร้อมไถ่ถอน ยอดที่รับไปแล้วและใบสำคัญเดิมคงไว้
        const share = isLast ? Math.round((c.coupon - restSum) * 100) / 100 : mtRemOf(r);
        const actual = wasP ? Math.round((Number(r.actual || 0) + share) * 100) / 100 : share;
        const wht = isLast ? c.tax : 0;
        const jvIds = wasP ? (r.jvIds && r.jvIds.length ? r.jvIds : [r.jvId]).concat(jvId ? [jvId] : []).filter(Boolean) : undefined;
        return { ...r, status: 'received', actual, wht: wasP ? Math.round((Number(r.wht || 0) + wht) * 100) / 100 : wht, fee: wasP ? Number(r.fee || 0) : 0,
          net: wasP ? Math.round((Number(r.net || 0) + share - wht) * 100) / 100 : actual - wht,
          receivedDate: c.redeemDate, method: c.method, bank: c.bank, chequeNo: c.chequeNo, chequeBank: c.chequeBank, chequeDate: c.chequeDate,
          receiptNo: c.receiptNo, transferRef: c.transferRef, ref: c.ref, jvId, ...(jvIds ? { jvIds } : {}), viaRedeem: true };
      });
    }
    // รอบ 13 (FND-4933): งวดดอกเบี้ย/ปันผลที่รับบางส่วนไว้และไม่ได้เลือกรับพร้อมไถ่ถอน — ปิดส่วนที่เหลือของงวด (ยอดที่รับแล้วคงไว้) · กลับรายการไถ่ถอน ⇒ คืนเป็น "รับบางส่วน" ตามเดิม
    {
      const partOpen = nextRets.filter(r => r.invId === p.id && r.type !== window.IV_PRIN && r.status === 'partial' && !r.restClosed).map(r => r.id);
      if (partOpen.length) nextRets = nextRets.map(r => partOpen.includes(r.id) ? window.ivCancelPrincipalRow(r, window.IV_USER, c.redeemDate, 'viaRedeem') : r);
    }
    // รอบ 11 (CHG-121 · DEC-859 · FND-4918): รายการทยอยคืนต้น — งวดเงินต้นที่ยังรอรับ (รวมงวดสุดท้าย) เปลี่ยนเป็น "ยกเลิก" (เหตุผลอัตโนมัติ "ไถ่ถอนแล้ว") ไม่ใช่ "รับแล้ว"
    //  เพราะเงินต้นที่เหลือทั้งหมด = ต้นคงเหลือ รวมอยู่ในยอดไถ่ถอนครั้งนี้แล้ว (กันนับเงินต้นซ้ำ)
    if (c.prinIds && c.prinIds.length) {
      nextRets = nextRets.map(r => !c.prinIds.includes(r.id) ? r : window.ivCancelPrincipalRow(r, window.IV_USER, c.redeemDate, 'viaRedeem'));
    }
    if (nextRets !== rets) { setRets(nextRets); window.ivSaveReturns(nextRets); }
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ประมวลผลครบกำหนด',
      target: `${p.id} · ${p.securityName}`,
      summary: `ไถ่ถอนครบกำหนด รับสุทธิ ${fmt.money(c.net, 2)} บาท (${c.method})${jvId ? ' · ใบสำคัญรับ ' + jvId : ''}`,
      changes: [{ field: 'สถานะ', before: 'ถือครอง', after: 'ครบกำหนด' }] });
    setRedeem(null);
    onToast && onToast(`ไถ่ถอน ${p.id} เรียบร้อย · ปิดสถานะการลงทุน` + (jvId ? ` · ใบสำคัญรับ (ร่าง) ${jvId} รอฝ่ายบัญชีตรวจ` : ''));
  };

  const exportCsv = () => {
    const head = ['เลขที่', 'หลักทรัพย์', 'รหัส', 'วันครบกำหนด', 'เงินต้น', 'ดอกเบี้ยงวดสุดท้าย', 'ยอดรับ (ประมาณ)', 'สถานะ'];
    const lines = [head, ...rows.map(p => { const pr = mtPrincipalLeft(p, rets), cp = p.redeem ? p.redeem.coupon : mtCouponOf(p, rets);
      return [p.id, p.securityName, p.securityCode || '', p.maturityDate, pr, cp, p.redeem ? p.redeem.net : pr + cp, p.status === 'matured' ? 'ครบกำหนด' : 'ถือครอง']; })]
      .map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(','));
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'รายการครบกำหนด_' + ivToday() + '.csv'; a.click(); URL.revokeObjectURL(a.href);
    onToast && onToast('ส่งออกรายการครบกำหนดเป็น Excel (CSV) แล้ว');
  };

  const activeRows = rows.filter(p => p.status === 'active');
  const principalSum = activeRows.reduce((a, p) => a + mtPrincipalLeft(p, rets), 0);
  const couponSum = activeRows.reduce((a, p) => a + mtCouponOf(p, rets), 0);
  const overdueCnt = activeRows.filter(p => window.ivDaysToMaturity(p.maturityDate) < 0).length;

  return (
    <div className="cfg-srch-std" data-screen-label="หน้าประมวลผลวันครบกำหนด">
      <div className="page-actions dep-open-sticky" ref={mtSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ประมวลผลวันครบกำหนด</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            รายการลงทุนที่ครบกำหนด — รับเงินต้นและดอกเบี้ยงวดสุดท้าย ปิดสถานะ และส่งใบสำคัญรับให้ฝ่ายบัญชี
          </div>
        </div>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" onClick={exportCsv}><Icon name="download" /> Export Excel</button>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label="รายการถือครอง" value={activeRows.length + ' รายการ'} sub="ในช่วงที่เลือก" />
        <IvStat label="เงินต้นรวม" value={fmt.money(principalSum, 2) + ' บาท'} sub="ที่จะได้รับคืน" />
        <IvStat label="ดอกเบี้ยงวดสุดท้ายรวม" value={fmt.money(couponSum, 2) + ' บาท'} sub="ตามตารางรับดอกเบี้ย" tone="warning" />
        <IvStat label="เลยกำหนดแล้ว" value={overdueCnt + ' รายการ'} sub="ต้องเร่งประมวลผล" tone={overdueCnt ? 'danger' : undefined} />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาเลขที่, ชื่อหลักทรัพย์, รหัส..."
          onSearch={() => setQf(f)} onReset={() => { setF(MT_F0); setQf(MT_F0); }} count={rows.length} total={matItems.length}>
          <div style={{ width: 150 }} title="วันครบกำหนด ตั้งแต่">{window.ThaiDateField ? <window.ThaiDateField value={f.from} onChange={(v) => setF(s => ({ ...s, from: v }))} /> : null}</div>
          <span className="muted">–</span>
          <div style={{ width: 150 }} title="วันครบกำหนด ถึง">{window.ThaiDateField ? <window.ThaiDateField value={f.to} onChange={(v) => setF(s => ({ ...s, to: v }))} /> : null}</div>
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}>
            <option value="all">ทุกสถานะ</option>
            <option value="active">ถือครอง</option>
            <option value="overdue">ถือครอง · เลยกำหนดแล้ว</option>
            <option value="matured">ครบกำหนด</option>
          </select>
        </IvCfgToolbar>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 960 }}>
            <thead><tr>
              <th style={{ width: 116 }}>เลขที่</th>
              <th style={{ minWidth: 150 }}>หลักทรัพย์</th>
              <th style={{ width: 130 }}>วันครบกำหนด</th>
              <th className="right" style={{ width: 115 }}>เงินต้น</th>
              <th className="right" style={{ width: 115 }}>ดอกเบี้ยงวดสุดท้าย</th>
              <th className="right" style={{ width: 120 }}>ยอดรับ</th>
              <th className="center" style={{ width: 100 }}>สถานะ</th>
              <th className="center" style={{ width: 70 }}>ประวัติ</th>
              <th className="center" style={{ width: 184 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan="9" className="empty-state" style={{ padding: 28 }}>— ไม่มีรายการครบกำหนดตามเงื่อนไข —</td></tr>}
              {rows.map(p => {
                const principal = p.status === 'matured' && p.redeem ? p.redeem.principal : mtPrincipalLeft(p, rets);
                const coupon = p.redeem ? p.redeem.coupon : mtCouponOf(p, rets);
                const dueRet = p.status === 'active' ? rets.filter(r => r.invId === p.id && r.status !== 'received' && r.dueDate <= ivToday() && r.dueDate < p.maturityDate).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))[0] : null;
                return (
                  <tr key={p.id}>
                    <td className="mono">{p.id}</td>
                    <td><div className="lt-row-name">{p.securityName}</div><div className="lt-row-note muted mono">{p.securityCode}</div></td>
                    <td>{p.status === 'matured' ? <span className="mono" style={{ fontSize: 12 }}>{fmt.date(p.maturityDate)}</span> : <IvMaturityTag iso={p.maturityDate} />}</td>
                    <td className="right mono">{fmt.money(principal, 2)}</td>
                    <td className="right mono">{fmt.money(coupon, 2)}</td>
                    <td className="right mono"><b>{fmt.money(p.redeem ? p.redeem.net : principal + coupon, 2)}</b></td>
                    <td className="center">{p.status === 'matured' ? <span className="pill neutral">ครบกำหนด</span> : <span className="pill ok">ถือครอง</span>}</td>
                    <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติรายการลงทุน" module={['การเงินการลงทุน — ประมวลผลครบกำหนด', 'การเงินการลงทุน — รับผลตอบแทน', 'การเงินการลงทุน — บันทึกการลงทุน']} code={p.id} name={p.securityName} match={[p.id]} smp={'บันทึกการลงทุน ' + p.id} />}</td>
                    <td className="center">
                      {p.status === 'matured'
                        ? <span className="mono" style={{ fontSize: 12 }} title="ใบสำคัญรับ">{(p.redeem && p.redeem.jvId) || '—'}</span>
                        : <div style={{ display: 'inline-grid', gridTemplateColumns: '84px 84px', gap: 6 }}>
                            {dueRet ? <button className="btn sm ex-row-btn" style={{ width: 84, justifyContent: 'center', gap: 4 }} title={'งวด ' + dueRet.id + ' ถึงกำหนด ' + fmt.date(dueRet.dueDate)} onClick={() => setRecvRow(dueRet)}><Icon name="money" size={13} /> รับงวด</button> : <span />}
                            <button className="btn primary sm" style={{ width: 84, justifyContent: 'center', gap: 4 }}
                                    disabled={p.maturityDate > ivToday() || !!(window.ivEncumbrances && window.ivEncumbrances(p.id).length)}
                                    title={(window.ivEncumbranceText && window.ivEncumbranceText(p.id)) ? window.ivEncumbranceText(p.id) : p.maturityDate > ivToday() ? 'ยังไม่ถึงวันครบกำหนด ' + fmt.date(p.maturityDate) : undefined}
                                    onClick={() => setRedeem(p)}><Icon name="check" size={13} /> ไถ่ถอน</button>
                          </div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
      </div>

      {recvRow && window.ReceiveModal && <window.ReceiveModal row={recvRow} onClose={() => setRecvRow(null)} onCancelReceive={() => {}} onToast={onToast}
        onSave={(row) => { const res = window.rcDoReceive(row, rets, audit); setRets(res.next); setPort(window.ivLoadPort()); setRecvRow(null); onToast && onToast(res.msg); }} />}
      {redeem && <RedeemModal p={redeem} rets={rets} onClose={() => setRedeem(null)} onSave={handleRedeem} />}
    </div>
  );
}

Object.assign(window, { MaturityProcessPage });
