// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › งานหลัก — ฝากต่อ และปิดบัญชี (เมื่อครบกำหนด)
//  ฝากต่อ: สร้างรายการลงทุนใหม่ (ยอดเท่าเดิม/เปลี่ยนยอด · เปลี่ยนอัตราได้ · อ้างรายการเดิม) → ผ่านอนุมัติตามปกติ
//         รายการเดิมคง "ถือครอง" จนรายการใหม่อนุมัติ → เดิม "ครบกำหนด" + ใหม่ "ถือครอง" พร้อมกัน
//         ไม่อนุมัติ/ยกเลิก → รายการเดิมรอประมวลผลครบกำหนดตามปกติ
//  ปิดบัญชี: เลือกวิธีรับเงินคืน (โอน · โอนเข้าออมทรัพย์สหกรณ์ · เงินสด · เช็ค · อื่น ๆ) → ส่งอนุมัติ
//  ข้อมูลเคลื่อนไหวเก็บใน localStorage key: invest_movements · ต้องโหลดหลัง 442
// ════════════════════════════════════════════════════════════════════

const IRV_PAYOUT = [['TRANSFER', 'โอนเข้าบัญชีธนาคาร'], ['TRANSFERSAVING', 'โอนเข้าบัญชีออมทรัพย์ของสหกรณ์'], ['CASH', 'เงินสด'], ['CHEQUE', 'เช็ค'], ['OTHER', 'อื่น ๆ (ระบุในหมายเหตุ)']];
const IRV_MV_TYPE = { ROLLOVER: 'ฝากต่อ', CLOSEACCOUNT: 'ปิดบัญชี' };
const IRV_MV_STATUS = { PENDING: ['รออนุมัติ', 'warn'], COMPLETED: ['เสร็จสมบูรณ์', 'ok'], REJECTED: ['ไม่อนุมัติ', 'bad'], CANCELLED: ['ยกเลิก', 'neutral'] };

// ─── หน้าต่างฝากต่อ ──────────────────────────────────────────────────
function IrvRolloverModal({ rec, onClose, onDone }) {
  const [mode, setMode] = useState('same');           // same | change
  const [amount, setAmount] = useState(String(rec.investAmount || 0));
  const [rate, setRate] = useState(String(rec.couponRate || 0));
  const start = rec.maturityDate || ivToday();
  const [maturity, setMaturity] = useState('');
  const [payout, setPayout] = useState('TRANSFER');
  const [bank, setBank] = useState(''); const [acct, setAcct] = useState('');
  const [cashNo, setCashNo] = useState(''); const [chqNo, setChqNo] = useState(''); const [chqBank, setChqBank] = useState(''); const [chqDate, setChqDate] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const newAmt = mode === 'same' ? Number(rec.investAmount || 0) : Number(amount || 0);
  const diff = newAmt - Number(rec.investAmount || 0);
  const needPayout = diff < 0;
  // ส่วนที่เพิ่มของการฝากต่อนับวงเงิน — ตรวจวงเงิน 2 มิติเฉพาะส่วนเพิ่ม (รอบ 6 · FND-4870)
  const chk = window.ivLimitCheck({ assetTypeCode: rec.assetTypeCode, fundTag: rec.fundTag, fundTagCode: rec.fundTagCode, investDate: start, amount: Math.max(0, diff), selfId: rec.id });
  const sysCfg = window.ivCfgSystem ? window.ivCfgSystem() : { limitBlock: 'WARN' };
  const submit = () => {
    if (!(newAmt > 0)) return setErr('ยอดฝากต่อต้องมากกว่า 0');
    if (rate === '' || Number(rate) < 0) return setErr('กรุณาระบุอัตราดอกเบี้ยใหม่ (ไม่ติดลบ)');
    if (!maturity) return setErr('กรุณาระบุวันครบกำหนดใหม่');
    if (maturity <= start) return setErr('วันครบกำหนดใหม่ต้องหลังวันที่เริ่มฝากต่อ (' + fmt.date(start) + ')');
    if (diff > 0 && !chk.limit) return setErr('เพิ่มยอดฝากต่อต้องมีวงเงินลงทุนประจำปี ' + chk.year + ' ที่อนุมัติแล้ว — ยังไม่มี จึงส่งอนุมัติไม่ได้');
    if (diff > 0 && chk.limit && chk.limit.status === 'ปิดปี') return setErr('ปีวงเงิน ' + chk.year + ' ปิดแล้ว — เพิ่มยอดฝากต่อและส่งอนุมัติไม่ได้');
    if (diff > 0 && sysCfg.limitBlock === 'BLOCK' && chk.over) return setErr('ส่วนที่เพิ่มเกินวงเงิน และค่าตั้งระบบกำหนดให้ห้ามส่งอนุมัติ — ลดยอดที่เพิ่ม หรือขอเพิ่มวงเงินก่อน');
    if (needPayout) {
      if (payout === 'CASH' && !cashNo.trim()) return setErr('วิธีรับเงินสด ต้องระบุเลขที่ใบเสร็จรับเงิน');
      if (payout === 'CHEQUE' && (!chqNo.trim() || !chqBank.trim() || !chqDate)) return setErr('วิธีรับเงินแบบเช็ค ต้องระบุเลขที่เช็ค ธนาคารผู้ออกเช็ค และวันที่หน้าเช็ค ให้ครบ');
    }
    onDone({ mode, newAmt, diff, rate: Number(rate), start, maturity, note: note.trim(),
      payout: needPayout ? { method: payout, bank, acct, cashNo, chqNo, chqBank, chqDate } : null });
  };
  const R = (k, v) => <label style={{ marginRight: 16 }}><input type="radio" name="irv-mode" checked={mode === k} onChange={() => { setMode(k); setErr(''); }} /> {v}</label>;
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 600, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="refresh" /></div>
          <div style={{ minWidth: 0 }}><h2>ฝากต่อ</h2><div className="muted" style={{ fontSize: 11 }}>{rec.id} · {rec.securityName}</div></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflow: 'auto' }}>
          <div className="dat-read" style={{ fontSize: 12.5, marginBottom: 12 }}>
            รายการเดิม: เงินต้น <b>{ivaMoney(rec.investAmount, 2)}</b> บาท · อัตรา {rec.couponRate || 0}% · ครบกำหนด {rec.maturityDate ? fmt.date(rec.maturityDate) : '—'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="lt-modal-label">รูปแบบการฝากต่อ <span className="cfg-required">*</span></div>
              {R('same', 'ฝากต่อยอดเท่าเดิม')}{R('change', 'เปลี่ยนยอด')}
            </div>
            <IvField label="ยอดฝากต่อใหม่" required hint={mode === 'same' ? 'ยอดเท่าเดิม' : undefined}>
              <IvMoneyInput value={mode === 'same' ? String(rec.investAmount || 0) : amount} disabled={mode === 'same'} onChange={(v) => { setAmount(v); setErr(''); }} />
            </IvField>
            <IvField label="อัตราดอกเบี้ยใหม่" required hint="เปลี่ยนจากอัตราเดิมได้">
              <IvMoneyInput value={rate} suffix="% ต่อปี" onChange={(v) => { setRate(v); setErr(''); }} />
            </IvField>
            <IvField label="วันที่เริ่มฝากต่อ" hint="= วันครบกำหนดของรายการเดิม"><div className="dat-read">{fmt.date(start)}</div></IvField>
            <IvField label="วันครบกำหนดใหม่" required><IvaDate value={maturity} min={start} onChange={(v) => { setMaturity(v); setErr(''); }} /></IvField>
          </div>

          <div className="muted" style={{ fontSize: 12, margin: '10px 0' }}>
            {diff === 0 && 'ยอดเท่าเดิม — ไม่นับเป็นวงเงินลงทุนใหม่'}
            {diff > 0 && <>เพิ่มยอด {ivaMoney(diff, 2)} บาท — วงเงินนับเฉพาะ<b>ส่วนที่เพิ่ม</b>
              {!chk.limit && <div className="dep-error" style={{ marginTop: 6 }}><Icon name="info" size={13} /> ยังไม่มีวงเงินลงทุนประจำปี {chk.year} ที่อนุมัติแล้ว — ส่งอนุมัติไม่ได้</div>}
              {chk.limit && chk.over && <div className="ivl-result bad" role="alert" style={{ marginTop: 6 }}><Icon name="info" size={16} /><div><b>ส่วนที่เพิ่มเกินวงเงิน</b>{chk.overs.map((s, i) => <div key={i} className="muted" style={{ fontSize: 11 }}>{s}</div>)}</div></div>}
              {chk.limit && !chk.over && chk.totalRow && <div style={{ marginTop: 4 }}>วงเงินรวมปี {chk.year} คงเหลือหลังเพิ่ม {ivaMoney(chk.totalRow.remain, 2)} บาท</div>}</>}
            {diff < 0 && <>ลดยอด {ivaMoney(-diff, 2)} บาท — ส่วนที่ลดต้องรับคืน ระบุวิธีรับเงินด้านล่าง</>}
          </div>

          {needPayout && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, borderTop: '1px solid var(--border, #e5e5e5)', paddingTop: 12 }}>
              <IvField label="วิธีรับเงินส่วนที่ลดยอด" required span={2}>
                <select className="cfg-input" value={payout} onChange={(e) => { setPayout(e.target.value); setErr(''); }}>{IRV_PAYOUT.map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select>
              </IvField>
              {['TRANSFER', 'TRANSFERSAVING'].includes(payout) && (<>
                <IvField label="ธนาคาร"><IvBankSelect value={bank} onChange={setBank} /></IvField>
                <IvField label="เลขที่บัญชีรับเงิน"><input className="cfg-input mono" value={acct} onChange={(e) => { setAcct(e.target.value); setErr(''); }} /></IvField>
              </>)}
              {payout === 'CASH' && <IvField label="เลขที่ใบเสร็จรับเงิน" required span={2}><input className="cfg-input mono" value={cashNo} onChange={(e) => { setCashNo(e.target.value); setErr(''); }} /></IvField>}
              {payout === 'CHEQUE' && (<>
                <IvField label="เลขที่เช็ค" required><input className="cfg-input mono" value={chqNo} onChange={(e) => { setChqNo(e.target.value); setErr(''); }} /></IvField>
                <IvField label="ธนาคารผู้ออกเช็ค" required><IvBankSelect value={chqBank} onChange={(v) => { setChqBank(v); setErr(''); }} /></IvField>
                <IvField label="วันที่หน้าเช็ค" required><IvaDate value={chqDate} onChange={(v) => { setChqDate(v); setErr(''); }} /></IvField>
              </>)}
            </div>
          )}

          <div style={{ marginTop: 12 }}>
            <label className="lt-modal-label" htmlFor="irv-note">หมายเหตุ</label>
            <textarea id="irv-note" className="cfg-input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>การฝากต่อสร้างเป็น<b>รายการลงทุนใหม่</b>ที่ต้องผ่านอนุมัติตามปกติ — รายการเดิมยังเป็น "ถือครอง" จนกว่ารายการใหม่จะได้รับอนุมัติ</div>
          {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ปิด</button>
            <button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={submit}><Icon name="check" /> บันทึกและส่งอนุมัติ</button>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── หน้าต่างปิดบัญชี ────────────────────────────────────────────────
function IrvCloseModal({ rec, onClose, onDone }) {
  const [date, setDate] = useState(ivToday());
  const [method, setMethod] = useState('TRANSFER');
  const [bank, setBank] = useState(''); const [acct, setAcct] = useState('');
  const [cashNo, setCashNo] = useState(''); const [chqNo, setChqNo] = useState(''); const [chqBank, setChqBank] = useState(''); const [chqDate, setChqDate] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const submit = () => {
    if (!date) return setErr('กรุณาระบุวันที่ปิดบัญชี');
    if (method === 'CASH' && !cashNo.trim()) return setErr('วิธีรับเงินสด ต้องระบุเลขที่ใบเสร็จรับเงิน');
    if (method === 'CHEQUE' && (!chqNo.trim() || !chqBank.trim() || !chqDate)) return setErr('วิธีรับเงินแบบเช็ค ต้องระบุเลขที่เช็ค ธนาคารผู้ออกเช็ค และวันที่หน้าเช็ค ให้ครบ');
    onDone({ date, early, note: note.trim(), payout: { method, bank, acct, cashNo, chqNo, chqBank, chqDate } });
  };
  // ปิดบัญชีไม่ฝากต่อ ณ/หลังวันครบกำหนด = เสร็จทันที · ก่อนวันครบกำหนด = ถอนก่อนกำหนด ต้องส่งอนุมัติ · รายการไม่มีวันครบกำหนด = ปิดได้ทันที ไม่ต้องอนุมัติ (DEC-847 (ก) · DEC-854)
  // รอบ 10 (CHG-121 · DEC-854): บัญชีที่ไม่มีวันครบกำหนด (เช่น ออมทรัพย์) ปิดได้ทันที ไม่ต้องอนุมัติ (ยังห้ามเมื่อมีภาระค้ำ) · มีวันครบกำหนดและปิดก่อนวันนั้น = ยังต้องอนุมัติ
  const early = !!rec.maturityDate && date < rec.maturityDate;
  const enc = window.ivEncumbranceText ? window.ivEncumbranceText(rec.id) : '';
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="close" /></div>
          <div style={{ minWidth: 0 }}><h2>ปิดบัญชี</h2><div className="muted" style={{ fontSize: 11 }}>{rec.id} · {rec.securityName} · เงินต้น {ivaMoney(rec.investAmount, 2)} บาท</div></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <IvField label="วันที่ปิดบัญชี" required><IvaDate value={date} onChange={(v) => { setDate(v); setErr(''); }} /></IvField>
            <IvField label="วิธีรับเงินคืน" required>
              <select className="cfg-input" value={method} onChange={(e) => { setMethod(e.target.value); setErr(''); }}>{IRV_PAYOUT.map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select>
            </IvField>
            {['TRANSFER', 'TRANSFERSAVING'].includes(method) && (<>
              <IvField label="ธนาคาร"><IvBankSelect value={bank} onChange={setBank} /></IvField>
              <IvField label="เลขที่บัญชีรับเงิน"><input className="cfg-input mono" value={acct} onChange={(e) => { setAcct(e.target.value); setErr(''); }} /></IvField>
            </>)}
            {method === 'CASH' && <IvField label="เลขที่ใบเสร็จรับเงิน" required span={2}><input className="cfg-input mono" value={cashNo} onChange={(e) => { setCashNo(e.target.value); setErr(''); }} /></IvField>}
            {method === 'CHEQUE' && (<>
              <IvField label="เลขที่เช็ค" required><input className="cfg-input mono" value={chqNo} onChange={(e) => { setChqNo(e.target.value); setErr(''); }} /></IvField>
              <IvField label="ธนาคารผู้ออกเช็ค" required><IvBankSelect value={chqBank} onChange={(v) => { setChqBank(v); setErr(''); }} /></IvField>
              <IvField label="วันที่หน้าเช็ค" required><IvaDate value={chqDate} onChange={(v) => { setChqDate(v); setErr(''); }} /></IvField>
            </>)}
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="lt-modal-label" htmlFor="irv-cn">หมายเหตุ</label>
              <textarea id="irv-cn" className="cfg-input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
          <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>{early
            ? <><b>ถอนก่อนกำหนด</b> — วันที่เลือกอยู่ก่อนวันครบกำหนด ({fmt.date(rec.maturityDate)}) ต้องส่งให้ผู้อนุมัติอนุมัติก่อน รายการจึงจะเป็น "ครบกำหนด"</>
            : <>{rec.maturityDate ? 'ปิดบัญชี ณ/หลังวันครบกำหนด' : 'บัญชีนี้ไม่มีวันครบกำหนด (เช่น เงินฝากออมทรัพย์)'} ไม่ต้องอนุมัติ — ปิดบัญชีมีผลทันทีที่บันทึก รายการเป็น "ครบกำหนด"</>} ระบบลงทุนเก็บวิธีรับเงินเป็นข้อมูลอ้างอิงเท่านั้น ไม่ติดตามสถานะเช็ค</div>
          {enc && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {enc} — มีภาระค้ำประกัน ปิดบัญชีไม่ได้ ต้องปลดภาระค้ำก่อน</div>}
          {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ปิด</button>
            <button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }} disabled={!!enc} onClick={submit}><Icon name="check" /> {early ? 'บันทึกและส่งอนุมัติ' : 'ปิดบัญชี'}</button>
          </div>
        </div>
      </div>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
function IvRolloverPage({ onToast }) {
  const [port, setPort] = useState(window.ivLoadPort);
  const [mvs, setMvs] = useState(() => window.ivaLoad('invest_movements', () => []));
  const [tab, setTab] = useState('due');          // due | done
  const [win, setWin] = useState('90');           // all | overdue | 30 | 90
  const [q, setQ] = useState('');
  const [qD, setQD] = useState('');
  const [winD, setWinD] = useState('90');
  const [dlg, setDlg] = useState(null);           // { kind: 'roll'|'close'|'cancel', rec|mv }

  const saveMvs = (n) => { setMvs(n); window.ivaSave('invest_movements', n); };
  const savePort = (n) => { setPort(n); window.ivSavePort(n); };
  const busy = (id) => mvs.find(m => m.invId === id && m.status === 'PENDING');

  const days = (p) => window.ivDaysToMaturity(p.maturityDate);
  // รายการที่แสดง: ถือครองที่มีวันครบกำหนด + เงินฝากที่ไม่มีวันครบกำหนด (เช่น ออมทรัพย์ — ปิดบัญชีมีผลทันที ไม่ต้องอนุมัติ · DEC-854 · รอบ 7 FND-4901 · รอบ 12 FND-4932)
  const listable = (p) => p.status === 'active' && (p.maturityDate || window.ivIsDepositType(p.assetTypeCode));
  const inWin = (p, w) => {
    if (!p.maturityDate) return w === 'all' || w === 'nodue';
    if (w === 'nodue') return false;
    return w === 'all' || (w === 'overdue' ? days(p) < 0 : days(p) <= Number(w));
  };
  const due = port.filter(listable).filter(p => {
    if (!inWin(p, win)) return false;
    if (!q.trim()) return true;
    const n = q.trim().toLowerCase();
    return p.id.toLowerCase().includes(n) || (p.securityName || '').toLowerCase().includes(n) || (p.securityCode || '').toLowerCase().includes(n);
  }).sort((a, b) => ((a.maturityDate || '9999') < (b.maturityDate || '9999') ? -1 : 1));
  const cntWin = (w) => port.filter(p => listable(p) && inWin(p, w)).length;

  const doRoll = (rec, v) => {
    const id = window.ivNextInvNo(port);
    const sameFace = rec.faceValue && rec.faceValue === rec.investAmount;
    const nrec = { ...rec, id, status: 'pending', prevInvId: rec.id, investDate: v.start, startDate: v.start, maturityDate: v.maturity,
      investAmount: v.newAmt, currentValue: v.newAmt, faceValue: sameFace ? v.newAmt : rec.faceValue, couponRate: v.rate, yieldRate: v.rate,
      nextCouponDate: v.maturity, accrued: 0, approver: '', approvedAt: '', approvalRef: '', rejectReason: '', note: v.note, docs: [],
      submittedBy: window.ivaUser(), submittedAt: window.ivaStamp(), cnclBy: undefined, cnclAt: undefined, cnclReason: undefined };
    savePort([nrec, ...port]);
    const mv = { id: window.ivaNextNo('MV-2569-', mvs), type: 'ROLLOVER', invId: rec.id, newInvId: id, date: v.start, principal: rec.investAmount, newAmount: v.newAmt, mode: v.mode,
      rate: v.rate, payout: v.payout, status: 'PENDING', createdBy: window.ivaUser(), createdAt: window.ivaStamp() };
    saveMvs([mv, ...mvs]);
    window.ivaLog({ action: 'MOVEMENT', invId: rec.id, refNo: mv.id, summary: 'ขอฝากต่อ (' + (v.mode === 'same' ? 'ยอดเท่าเดิม' : 'เปลี่ยนยอด') + ') สร้างรายการใหม่ ' + id + ' รออนุมัติ — รายการเดิมคงถือครองจนรายการใหม่อนุมัติ',
      changes: [{ field: 'ยอดฝากต่อ', before: ivaMoney(rec.investAmount, 2), after: ivaMoney(v.newAmt, 2) }, { field: 'อัตราดอกเบี้ย', before: (rec.couponRate || 0) + '%', after: v.rate + '%' }] });
    window.ivaLog({ action: 'CREATE', invId: id, summary: 'สร้างรายการลงทุนใหม่จากการฝากต่อของ ' + rec.id });
    window.ivaLog({ action: 'SUBMIT', invId: id, summary: 'ส่งอนุมัติรายการฝากต่อ' });
    setDlg(null); onToast && onToast('สร้างรายการฝากต่อ ' + id + ' และส่งอนุมัติแล้ว — รายการเดิม ' + rec.id + ' คงถือครองจนกว่ารายการใหม่จะอนุมัติ');
  };
  const doClose = (rec, v) => {
    if (!v.early) {
      // ณ/หลังครบกำหนด หรือไม่มีวันครบกำหนด: ปิดทันที ไม่ผ่านคิวอนุมัติ
      savePort(port.map(p => p.id === rec.id ? { ...p, status: 'matured' } : p));
      saveMvs([{ id: window.ivaNextNo('MV-2569-', mvs), type: 'CLOSEACCOUNT', invId: rec.id, newInvId: '', date: v.date, principal: rec.investAmount, newAmount: 0, payout: v.payout, status: 'COMPLETED',
        createdBy: window.ivaUser(), createdAt: window.ivaStamp() }, ...mvs]);
      window.ivaLog({ action: 'MOVEMENT', invId: rec.id, summary: 'ปิดบัญชี ณ/หลังวันครบกำหนด รับเงินคืนโดย' + (IRV_PAYOUT.find(x => x[0] === v.payout.method) || ['', ''])[1] + ' — เสร็จทันที', reason: v.note });
      setDlg(null); return onToast && onToast('ปิดบัญชี ' + rec.id + ' แล้ว — รายการเป็น "ครบกำหนด"');
    }
    const r = window.ivaSubmitApv({ type: 'MOVEMENT', invId: rec.id, title: 'ถอนก่อนกำหนด ' + rec.securityName, amount: rec.investAmount, reason: v.note || 'ถอนก่อนกำหนด',
      payload: { kind: 'CLOSEACCOUNT', date: v.date, payout: v.payout } });
    if (!r.ok) { setDlg(null); return onToast && onToast('มีคำขอเคลื่อนไหวของรายการนี้รออนุมัติอยู่แล้ว'); }
    saveMvs([{ id: window.ivaNextNo('MV-2569-', mvs), type: 'CLOSEACCOUNT', invId: rec.id, newInvId: '', date: v.date, principal: rec.investAmount, newAmount: 0, payout: v.payout, status: 'PENDING', apvId: r.row.id,
      createdBy: window.ivaUser(), createdAt: window.ivaStamp() }, ...mvs]);
    window.ivaLog({ action: 'MOVEMENT', invId: rec.id, summary: 'ขอปิดบัญชี รับเงินคืนโดย' + (IRV_PAYOUT.find(x => x[0] === v.payout.method) || ['', ''])[1] + ' — ส่งอนุมัติ', reason: v.note });
    setDlg(null); onToast && onToast('ส่งคำขอปิดบัญชี ' + rec.id + ' เพื่ออนุมัติแล้ว — ดูได้ที่เมนู "รออนุมัติ"');
  };
  const doCancel = (mv, reason) => {
    if (mv.type === 'ROLLOVER') {
      savePort(port.map(p => p.id === mv.newInvId ? { ...p, status: 'cancelled', cnclBy: window.ivaUser(), cnclAt: ivToday(), cnclReason: reason } : p));
    } else {
      window.ivaSaveApv(window.ivaLoadApv().map(a => a.id === mv.apvId && a.result === 'PENDING' ? { ...a, result: 'WITHDRAWN', decidedBy: window.ivaUser(), decidedAt: ivToday(), resultNote: reason } : a));
    }
    saveMvs(mvs.map(m => m.id === mv.id ? { ...m, status: 'CANCELLED', cnclReason: reason } : m));
    window.ivaLog({ action: mv.type === 'ROLLOVER' ? 'CANCEL' : 'RETRACT', invId: mv.type === 'ROLLOVER' ? mv.newInvId : mv.invId, refNo: mv.id, summary: 'ยกเลิก' + IRV_MV_TYPE[mv.type] + ' (' + mv.id + ') — รายการเดิม ' + mv.invId + ' รอประมวลผลครบกำหนดตามปกติ', reason });
    setDlg(null); onToast && onToast('ยกเลิก' + IRV_MV_TYPE[mv.type] + ' ' + mv.id + ' แล้ว — รายการเดิมรอประมวลผลครบกำหนดตามปกติ');
  };

  // ฝากต่อได้เฉพาะประเภทเงินฝากที่มีวันครบกำหนด · รายการที่มีภาระค้ำห้ามฝากต่อ/ปิดบัญชี
  //  อ่านจากรูปแบบรายละเอียดของประเภทสินทรัพย์ (เงินฝาก) ไม่ฝังรหัสประเภท (รอบ 7 · FND-4905)
  const rollable = (p) => window.ivIsDepositType(p.assetTypeCode) && !!p.maturityDate;
  const encText = (p) => (window.ivEncumbranceText ? window.ivEncumbranceText(p.id) : '');
  const dRec = dlg && dlg.rec;
  const nameOf = (id) => { const p = port.find(x => x.id === id); return p ? p.securityName : id; };

  const mvsQ = mvs.filter(m => !q.trim() || [m.id, m.invId, m.newInvId, nameOf(m.invId)].some(x => String(x || '').toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <div className="cfg-srch-std" data-screen-label="หน้าฝากต่อและปิดบัญชี">
      <div className="page-actions dep-open-sticky">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ฝากต่อ / ปิดบัญชี</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>รายการที่ถึงหรือใกล้ครบกำหนด — เลือกฝากต่อ (ยอดเท่าเดิม/เปลี่ยนยอด เปลี่ยนอัตราได้) หรือปิดบัญชีพร้อมเลือกวิธีรับเงินคืน</div>
        </div>
      </div>
      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label="เลยกำหนดแล้ว" value={cntWin('overdue') + ' รายการ'} tone={cntWin('overdue') ? 'danger' : undefined} accent />
        <IvStat label="ครบกำหนดภายใน 30 วัน" value={cntWin('30') + ' รายการ'} tone="warning" />
        <IvStat label="รออนุมัติ (ฝากต่อ/ปิดบัญชี)" value={mvs.filter(m => m.status === 'PENDING').length + ' รายการ'} />
        <IvStat label="ทำแล้ว" value={mvs.filter(m => m.status === 'COMPLETED').length + ' รายการ'} />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <IvCfgToolbar q={qD} onQ={setQD} placeholder="ค้นหาเลขที่ / ชื่อ / รหัสหลักทรัพย์…"
          onSearch={() => { setQ(qD); setWin(winD); }} onReset={() => { setQD(''); setWinD('90'); setQ(''); setWin('90'); }}>
          <select className="filter-select" aria-label="ช่วงครบกำหนด" value={winD} onChange={(e) => setWinD(e.target.value)}>
            {[['overdue', 'เลยกำหนด'], ['30', 'ครบกำหนดภายใน 30 วัน'], ['90', 'ครบกำหนดภายใน 90 วัน'], ['nodue', 'ไม่มีวันครบกำหนด'], ['all', 'ทุกช่วงครบกำหนด']].map(([v, l]) => (
              <option key={v} value={v}>{l} ({cntWin(v)})</option>
            ))}
          </select>
        </IvCfgToolbar>
        <div className="pc-tabs" style={{ margin: '0 0 12px' }}>
          <button className={'pc-tab' + (tab === 'due' ? ' active' : '')} onClick={() => setTab('due')}>ถึง/ใกล้ครบกำหนด <span className="pc-tab-count">{due.length}</span></button>
          <button className={'pc-tab' + (tab === 'done' ? ' active' : '')} onClick={() => setTab('done')}>ประวัติฝากต่อ/ปิดบัญชี <span className="pc-tab-count">{mvsQ.length}</span></button>
        </div>

        {tab === 'due' && (<>
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 960 }}>
              <thead><tr>
                <th style={{ width: 110 }}>เลขที่ลงทุน</th><th style={{ minWidth: 220 }}>หลักทรัพย์</th><th className="right" style={{ width: 120 }}>เงินต้น</th>
                <th className="center" style={{ width: 80 }}>อัตรา</th><th style={{ width: 170 }}>ครบกำหนด</th><th className="center" style={{ width: 220 }}>จัดการ</th>
              </tr></thead>
              <tbody>
                {due.length === 0 && <tr><td colSpan="6" className="center muted" style={{ padding: 32 }}>ไม่มีรายการในช่วงที่เลือก</td></tr>}
                {due.map(p => {
                  const b = busy(p.id);
                  return (
                    <tr key={p.id}>
                      <td className="mono">{p.id}</td>
                      <td><div className="lt-row-name">{p.securityName}</div><div className="lt-row-note muted mono">{p.securityCode}</div></td>
                      <td className="right mono">{ivaMoney(p.investAmount, 2)}</td>
                      <td className="center mono">{p.couponRate ? p.couponRate + '%' : '—'}</td>
                      <td>{p.maturityDate ? <IvMaturityTag iso={p.maturityDate} /> : <span className="muted">ไม่มีวันครบกำหนด</span>}</td>
                      <td className="center">
                        {b ? <span className="pill warn" title={b.id}>{IRV_MV_TYPE[b.type]}รออนุมัติ</span> : (
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button className="btn sm primary" disabled={!rollable(p) || !!encText(p)} title={encText(p) ? encText(p) + ' — มีภาระค้ำ ฝากต่อไม่ได้' : (rollable(p) ? '' : 'ฝากต่อได้เฉพาะเงินฝากที่มีวันครบกำหนด')} onClick={() => setDlg({ kind: 'roll', rec: p })}>ฝากต่อ</button>
                            <button className="btn sm" disabled={!!encText(p)} title={encText(p) ? encText(p) + ' — มีภาระค้ำ ปิดบัญชีไม่ได้' : ''} onClick={() => setDlg({ kind: 'close', rec: p })}>ปิดบัญชี</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div></div>
        </>)}

        {tab === 'done' && (
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 960 }}>
              <thead><tr>
                <th style={{ width: 110 }}>เลขที่</th><th style={{ width: 90 }}>ประเภท</th><th style={{ minWidth: 200 }}>รายการเดิม</th><th style={{ width: 120 }}>รายการใหม่</th>
                <th className="right" style={{ width: 120 }}>ยอดใหม่</th><th className="center" style={{ width: 100 }}>วันที่</th><th className="center" style={{ width: 110 }}>สถานะ</th><th className="center" style={{ width: 90 }}>จัดการ</th>
              </tr></thead>
              <tbody>
                {mvsQ.length === 0 && <tr><td colSpan="8" className="center muted" style={{ padding: 32 }}>ยังไม่มีรายการฝากต่อ/ปิดบัญชี</td></tr>}
                {mvsQ.map(m => (
                  <tr key={m.id}>
                    <td className="mono">{m.id}</td><td>{IRV_MV_TYPE[m.type]}</td>
                    <td><div className="lt-row-name">{nameOf(m.invId)}</div><div className="lt-row-note muted mono">{m.invId}</div></td>
                    <td className="mono">{m.newInvId || '—'}</td>
                    <td className="right mono">{m.type === 'ROLLOVER' ? ivaMoney(m.newAmount, 2) : '—'}</td>
                    <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(m.date)}</td>
                    <td className="center"><span className={'pill ' + IRV_MV_STATUS[m.status][1]}>{IRV_MV_STATUS[m.status][0]}</span></td>
                    <td className="center">{m.status === 'PENDING' && m.createdBy === window.ivaUser() && <button className="btn sm danger" onClick={() => setDlg({ kind: 'cancel', mv: m })}>ยกเลิก</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        )}
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> ฝากต่อสร้างเป็นรายการลงทุนใหม่ที่ต้องอนุมัติ · ไม่อนุมัติหรือยกเลิก รายการเดิมจะรอประมวลผลครบกำหนดตามปกติ</div>

      {dlg && dlg.kind === 'roll' && <IrvRolloverModal rec={dRec} onClose={() => setDlg(null)} onDone={(v) => doRoll(dRec, v)} />}
      {dlg && dlg.kind === 'close' && <IrvCloseModal rec={dRec} onClose={() => setDlg(null)} onDone={(v) => doClose(dRec, v)} />}
      {dlg && dlg.kind === 'cancel' && (
        <IvaReasonModal title={'ยกเลิก' + IRV_MV_TYPE[dlg.mv.type]} subtitle={dlg.mv.id + ' · ' + nameOf(dlg.mv.invId)} label="เหตุผลที่ยกเลิก" confirmText="ยืนยันยกเลิก" danger
          extra={<div className="dat-read" style={{ marginBottom: 10, fontSize: 12.5 }}>รายการเดิมจะกลับไปรอประมวลผลครบกำหนดตามปกติ</div>}
          onClose={() => setDlg(null)} onDone={(r) => doCancel(dlg.mv, r)} />
      )}
    </div>
  );
}

Object.assign(window, { IvRolloverPage });
