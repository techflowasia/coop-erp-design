// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › การทำงาน — บันทึกรับผลตอบแทน
//  ตารางรับดอกเบี้ย/เงินปันผล + บันทึกรับจริง + เทียบคาด vs จริง +
//  แจ้งเตือนใกล้กำหนด + ส่งข้อมูลเข้าบัญชี
// ════════════════════════════════════════════════════════════════════

// แถวหัวข้อ + ปุ่มติดด้านบนเมื่อเลื่อน
const rcSticky = (el) => {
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

// ─── ส่งเข้าบัญชี: สร้าง "ใบสำคัญรับ (ร่าง)" ในระบบบัญชี ให้ฝ่ายบัญชีตรวจ/ผ่านรายการ ──
//  Dr ธนาคาร (สุทธิ) · Dr ภาษีถูกหัก ณ ที่จ่าย · Dr ค่าธรรมเนียม · Cr รายได้จากเงินลงทุน (รับจริง)
//  รหัสบัญชีที่ยังไม่มีในผังบัญชีปล่อยว่าง ให้ฝ่ายบัญชีเลือกก่อนผ่านรายการ
const RC_GL = { bank: '110120', cash: '110101', cheque: '', income: '420000' };
// ─── วิธีรับเงิน (ใช้ร่วมกับหน้าประมวลผลวันครบกำหนด) ─────────────────────
const IV_RECV_METHODS = ['โอนเข้าบัญชี', 'เงินสด', 'เช็ค'];
// บัญชีฝั่งเดบิตตามวิธีรับเงิน — เช็ครอเรียกเก็บยังไม่มีในผังบัญชี ปล่อยว่างให้ฝ่ายบัญชีเลือก
const ivRecvDebitAcct = (m) => m === 'เงินสด' ? RC_GL.cash : m === 'เช็ค' ? RC_GL.cheque : RC_GL.bank;
const ivRecvRefText = (r) => {
  const m = r.method || 'โอนเข้าบัญชี';
  if (m === 'เงินสด') return 'เงินสด' + (r.receiptNo ? ' · ใบเสร็จ ' + r.receiptNo : '');
  if (m === 'เช็ค') return 'เช็ค ' + (r.chequeBank || '') + ' ' + (r.chequeNo || '') + (r.chequeDate ? ' ลว. ' + fmt.date(r.chequeDate) : '');
  return r.bank || '';
};
const ivRecvDefaults = (r) => ({
  method: (r && r.method) || 'โอนเข้าบัญชี',
  bank: (r && r.bank) || '',   // ไม่ตั้งต้นบัญชีแรก — ให้เจ้าหน้าที่เลือกเอง
  transferRef: (r && r.transferRef) || '', receiptNo: (r && r.receiptNo) || '',
  chequeNo: (r && r.chequeNo) || '', chequeBank: (r && r.chequeBank) || '', chequeDate: (r && r.chequeDate) || '',
});
//  โอนเข้าบัญชี → ต้องเลือกบัญชีที่รับ · เงินสด → เลขที่ใบเสร็จ (ไม่บังคับ) · เช็ค → เลขที่เช็ค ธนาคารผู้ออก วันที่หน้าเช็ค (บังคับ)
const ivRecvValid = (v) => v.method === 'เช็ค' ? !!(v.chequeNo.trim() && v.chequeBank.trim() && v.chequeDate) : v.method === 'โอนเข้าบัญชี' ? !!v.bank : true;
function IvRecvMethodFields({ v, onChange }) {
  const set = (k, val) => onChange({ ...v, [k]: val });
  const DateF = window.ThaiDateField;
  return (
    <>
      <IvField label="วิธีรับเงิน" required span={2}>
        <div className="cu-modes" role="radiogroup" aria-label="วิธีรับเงิน" style={{ width: '100%', flexWrap: 'nowrap' }}>
          {IV_RECV_METHODS.map(m => (
            <button key={m} type="button" role="radio" aria-checked={v.method === m} className={'cu-mode' + (v.method === m ? ' active' : '')} style={{ flex: 1, justifyContent: 'center', textAlign: 'center' }} onClick={() => set('method', m)}>{m}</button>
          ))}
        </div>
      </IvField>
      {v.method === 'โอนเข้าบัญชี' && <>
        <IvField label="บัญชีธนาคารสหกรณ์ที่รับโอน" required>
          <select className="cfg-input" value={v.bank} onChange={(e) => set('bank', e.target.value)}>
            <option value="">— เลือกบัญชี —</option>
            {window.COOP_BANK_ACCOUNTS.map(b => <option key={b.id} value={b.short + ' ' + b.accountNo}>{b.bank} · {b.accountNo}</option>)}
          </select>
        </IvField>
        <IvField label="เลขอ้างอิงการโอน"><input className="cfg-input mono" value={v.transferRef} placeholder="ถ้ามี" onChange={(e) => set('transferRef', e.target.value)} /></IvField>
      </>}
      {v.method === 'เงินสด' && (
        <IvField label="เลขที่ใบเสร็จ" span={2}><input className="cfg-input mono" value={v.receiptNo} placeholder="ถ้ามี" onChange={(e) => set('receiptNo', e.target.value)} /></IvField>
      )}
      {v.method === 'เช็ค' && <>
        <IvField label="เลขที่เช็ค" required><input className="cfg-input mono" value={v.chequeNo} onChange={(e) => set('chequeNo', e.target.value)} /></IvField>
        <IvField label="ธนาคารผู้ออกเช็ค" required><input className="cfg-input" value={v.chequeBank} placeholder="เช่น ธนาคารกรุงไทย" onChange={(e) => set('chequeBank', e.target.value)} /></IvField>
        <IvField label="วันที่หน้าเช็ค" required>
          {DateF ? <DateF value={v.chequeDate} onChange={(x) => set('chequeDate', x)} /> : <input className="cfg-input" type="date" value={v.chequeDate} onChange={(e) => set('chequeDate', e.target.value)} />}
        </IvField>
      </>}
    </>
  );
}

function rcBuildJvLines(row) {
  const p = window.ivPortById(row.invId);
  const name = p ? p.securityName : row.invId;
  if (row.type === window.IV_PRIN) {
    // รอบ 10 · รับเงินต้นรายงวด: บัญชีเงินลงทุนลดลง ไม่ใช่รายได้ · ไม่มีภาษีหัก ณ ที่จ่าย · ผ่านบัญชี 1 รายการต่อการรับ 1 ครั้ง
    //  ส่วนต่างระหว่างราคาทุนที่ลดกับเงินต้นที่รับ (กรณีซื้อสูง/ต่ำกว่าหน้าตั๋ว) = ส่วนต่างที่ตัดจำหน่ายตามอัตราผลตอบแทนที่แท้จริงตลอดอายุ (DEC-857 · CALC-866) ไม่ขึ้นเป็นกำไร/ขาดทุนตอนรับ
    const pl = [{ acct: ivRecvDebitAcct(row.method), desc: 'รับเงินต้นรายงวด ' + name + ' (' + (row.method || 'โอนเข้าบัญชี') + ')', ref: ivRecvRefText(row), dr: Math.round(Number(row.net || 0) * 100) / 100, cr: 0 }];
    if (row.fee > 0) pl.push({ acct: '', desc: 'ค่าธรรมเนียม', ref: row.id, dr: row.fee, cr: 0 });
    pl.push({ acct: '113000', desc: 'รับคืนเงินต้นเงินลงทุน ' + name + ' (งวดเงินต้น)', ref: row.invId, dr: 0, cr: row.actual });
    return pl;
  }
  const prin = Number(row.principal || 0);   // ลดต้นลดดอก: เงินต้นคืนงวดนี้รับมาพร้อมดอกเบี้ย
  const lines = [{ acct: ivRecvDebitAcct(row.method), desc: 'รับ' + row.type + (prin ? '+เงินต้น' : '') + ' ' + name + ' (' + (row.method || 'โอนเข้าบัญชี') + ')', ref: ivRecvRefText(row), dr: Math.round((Number(row.net || 0) + prin) * 100) / 100, cr: 0 }];
  if (row.wht > 0) lines.push({ acct: '', desc: 'ภาษีถูกหัก ณ ที่จ่าย', ref: row.id, dr: row.wht, cr: 0 });
  if (row.fee > 0) lines.push({ acct: '', desc: 'ค่าธรรมเนียม', ref: row.id, dr: row.fee, cr: 0 });
  lines.push({ acct: RC_GL.income, desc: row.type + 'รับจากเงินลงทุน ' + name, ref: row.invId, dr: 0, cr: row.actual });
  if (prin) lines.push({ acct: '113000', desc: 'รับคืนเงินต้นเงินลงทุน ' + name, ref: row.invId, dr: 0, cr: prin });
  return lines;
}
// สร้าง/อัปเดตใบสำคัญ (ร่าง) — คืนเลขที่ใบสำคัญ หรือ null ถ้าระบบบัญชีไม่พร้อม
function rcUpsertJv(row) {
  if (!window.jvLoad || !window.jvSave) return null;
  const list = window.jvLoad();
  const lines = rcBuildJvLines(row);
  const desc = 'รับ' + row.type + 'จากเงินลงทุน ' + rcPortName(row.invId) + ' (' + row.id + ')';
  const i = row.jvId ? list.findIndex(v => v.id === row.jvId) : -1;
  if (i >= 0) {
    if (list[i].status === 'posted') return { id: row.jvId, posted: true };
    list[i] = { ...list[i], docDate: row.receivedDate, ref: row.ref, desc, lines };
    window.jvSave(list); return { id: row.jvId };
  }
  const id = window.jvNextNo(list, row.receivedDate, 'RV');
  list.unshift({ id, vtype: 'RV', mtype: 'TRN', docDate: row.receivedDate, createdBy: IV_USER, branch: 'สำนักงานใหญ่',
    ref: row.ref, desc, note: 'สร้างอัตโนมัติจากระบบการลงทุน — บันทึกรับผลตอบแทน', status: 'draft', lines });
  window.jvSave(list); return { id };
}
// ยกเลิกใบสำคัญ (ร่าง) — ผ่านรายการแล้วยกเลิกไม่ได้ (ต้องให้ฝ่ายบัญชียกเลิก)
function rcCancelJv(jvId) {
  if (!jvId || !window.jvLoad) return { ok: true };
  const list = window.jvLoad();
  const v = list.find(x => x.id === jvId);
  if (!v) return { ok: true };
  if (v.status === 'posted') return { ok: false, posted: true };
  window.jvSave(list.map(x => x.id === jvId ? { ...x, status: 'cancelled', note: (x.note || '') + ' · ยกเลิกจากระบบการลงทุน' } : x));
  return { ok: true };
}
const rcJvStatus = (jvId) => { try { const v = (window.jvLoad ? window.jvLoad() : []).find(x => x.id === jvId); return v ? v.status : null; } catch (e) { return null; } };

function rcPortName(invId) {
  const p = window.ivPortById(invId);
  return p ? p.securityName : invId;
}

// ─── โมดัลบันทึกรับจริง ───────────────────────────────────────────────
function ReceiveModal({ row, onClose, onSave, onCancelReceive, onToast }) {
  const p = window.ivPortById(row.invId);
  const isEdit = row.status === 'received';
  const jvSt = isEdit ? rcJvStatus(row.jvId) : null;
  const locked = jvSt === 'posted' || ((row.status === 'partial' || (row.jvIds || []).length > 1) && (row.jvIds && row.jvIds.length ? row.jvIds : [row.jvId]).some(j => rcJvStatus(j) === 'posted'));
  // รอบ 11 (DEC-859): งวดเงินต้นที่รับบางส่วนแล้ว (partial) — ค่าตั้งต้นของช่องยอด = ยอดคาดที่ยังไม่รับของงวด
  // รอบ 13 (FND-4933 · BR-INV-069): งวดดอกเบี้ย/ปันผลก็รับบางส่วน/หลายครั้งได้ แบบเดียวกับงวดเงินต้น
  const isPart = row.status === 'partial';
  const multi = row.type !== window.IV_PRIN && isEdit && (row.jvIds || []).length > 1;   // งวดดอกเบี้ย/ปันผลที่รับหลายครั้งจนครบ — แก้ไขรายครั้งไม่ได้ ดู/ยกเลิกทั้งงวดเท่านั้น
  const prevGot = isPart ? Number(row.actual || 0) : 0;
  const [actual, setActual] = useState(String(isEdit ? row.actual : isPart ? Math.max(0, Math.round((Number(row.expect || 0) - prevGot) * 100) / 100) : row.expect));
  const [wht, setWht] = useState(String(isPart ? 0 : (row.wht || 0)));   // รับส่วนที่เหลือ: ภาษีหัก ณ ที่จ่ายเป็นของการรับครั้งนี้
  const [fee, setFee] = useState(String(isPart ? 0 : (row.fee || 0)));   // รับส่วนที่เหลือ: ค่าธรรมเนียมเป็นของการรับครั้งนี้
  const [receivedDate, setReceivedDate] = useState(isEdit && row.receivedDate ? row.receivedDate : ivToday());
  const [pay, setPay] = useState(() => ivRecvDefaults(isEdit ? row : null));
  const [ref, setRef] = useState(isEdit ? (row.ref || '') : '');
  const [askCancel, setAskCancel] = useState(false);

  // รอบ 10 (CHG-121): งวดชนิด "เงินต้น" ของรายการทยอยคืนต้น — ไม่มีภาษีหัก ณ ที่จ่าย · รับครบแล้วแก้ไม่ได้ ทำได้เฉพาะยกเลิกการรับ (ล่าสุดก่อน)
  // รอบ 11 (DEC-859): รับบางส่วนได้ (ช่องยอดแก้ได้ · ค่าตั้งต้น = ยอดคาดของงวด) · รับเกินต้นคงเหลือไม่ได้ · ยกเลิกการรับต้องยกเลิกใบรับเงินต้นและใบรับดอกเบี้ยที่ใหม่กว่าก่อน
  const isPrin = row.type === window.IV_PRIN;
  const allRets = window.ivLoadReturns();
  const stNow = isPrin ? window.ivPrincipalState(p, allRets) : null;
  const lastPrin = isPrin ? window.ivLastPrincipalReceived(row.invId, allRets) : null;
  const viewOnly = (isPrin && isEdit) || multi;
  const canCancelPrin = isPrin && (isEdit || isPart);
  const laterRecv = canCancelPrin ? window.ivLaterReceiptAfter(row.invId, row, allRets) : null;
  const cancelBlock = !canCancelPrin ? '' : (p && p.status !== 'active') ? 'รายการนี้' + ((window.IV_PORT_STATUS[p.status] || {}).l ? 'อยู่ในสถานะ “' + window.IV_PORT_STATUS[p.status].l + '”' : 'ไม่ได้ถือครองอยู่') + ' — ต้องกลับรายการขาย/ไถ่ถอนก่อน จึงยกเลิกการรับเงินต้นได้'
    : (!lastPrin || lastPrin.id !== row.id) ? 'ต้องยกเลิกการรับงวดเงินต้นที่ใหม่กว่า' + (lastPrin ? ' (' + lastPrin.id + ' · ' + fmt.date(lastPrin.dueDate) + ')' : '') + ' ก่อน'
    : laterRecv ? 'ยกเลิกการรับเงินต้นไม่ได้ — มีใบรับ' + laterRecv.type + ' ' + laterRecv.id + ' (วันที่รับ ' + fmt.date(laterRecv.receivedDate) + ') ที่บันทึกหลังใบนี้ ต้องยกเลิกใบนั้นก่อน (ยกเลิกจากใบที่บันทึกทีหลังสุดไปก่อน เพราะดอกเบี้ยช่วงหลังคิดจากต้นคงเหลือที่ลดแล้ว)' : '';
  // งวดดอกเบี้ย/ปันผลที่ส่วนที่เหลือถูกปิดพร้อมการไถ่ถอน/ขาย — ยกเลิกการรับที่หน้านี้ไม่ได้ ต้องกลับรายการที่เมนูกลับรายการ
  const cancelBlockAll = cancelBlock || (!isPrin && isPart && row.restClosed ? 'ส่วนที่เหลือของงวดนี้ถูกปิดพร้อมการ' + (row.viaSale ? 'ขาย' : 'ไถ่ถอน') + ' — ต้องกลับรายการที่เมนูกลับรายการ' : '');

  const a = Number(actual || 0), w = isPrin ? 0 : Number(wht || 0), f = Number(fee || 0);
  const net = a - w - f;
  const diff = a - (row.expect - prevGot);
  // ผลต่อต้นคงเหลือ/ราคาทุน (ก่อนบันทึกรับ): ราคาทุนที่ลด = ราคาทุนคงเหลือก่อนรับ × เงินต้นที่รับ ÷ ต้นคงเหลือก่อนรับ
  const costCut = isPrin && !viewOnly && stNow.balance > 0 ? window.ivpR2(stNow.costLeft * a / stNow.balance) : (isPrin ? Number(row.costCut || 0) : 0);
  const balAfter = isPrin ? window.ivpR2((viewOnly ? stNow.balance + Number(row.actual || 0) : stNow.balance) - a) : 0;
  const prinBlock = isPrin && !isEdit ? window.ivPrincipalRecvBlock(p, a, allRets) : '';
  // ตรวจก่อนบันทึก: ไม่ติดลบ · ต้องมีวันที่รับ · ยอดสุทธิไม่ติดลบ · วันที่รับไม่เป็นอนาคต
  const inErr = a <= 0 ? 'จำนวนเงินที่รับจริงต้องมากกว่า 0' : (w < 0 || f < 0) ? 'ภาษี/ค่าธรรมเนียมต้องไม่ติดลบ'
    : !receivedDate ? 'กรุณาระบุวันที่รับเงิน' : receivedDate > ivToday() ? 'วันที่รับเงินต้องไม่เป็นวันในอนาคต'
    : net < 0 ? 'ภาษี + ค่าธรรมเนียม มากกว่าจำนวนที่รับจริง (ยอดสุทธิติดลบ)'
    : (isPrin && !isEdit && (!p || p.status !== 'active' || row.restClosed)) ? 'รับเงินต้นไม่ได้ — รายการนี้ไม่ได้ถือครองอยู่แล้ว (ไถ่ถอน/ขายไปแล้ว) ส่วนที่เหลือของงวดนี้ถูกปิดพร้อมการไถ่ถอน/ขาย'
    : (!isPrin && isPart && row.restClosed) ? 'รับต่อไม่ได้ — ส่วนที่เหลือของงวดนี้ถูกปิดพร้อมการ' + (row.viaSale ? 'ขาย' : 'ไถ่ถอน') + 'แล้ว'
    : (isPrin && !isEdit && a > Math.max(0, Number(row.expect || 0) - prevGot) + 0.005) ? 'จำนวนเงินต้นที่รับ ' + fmt.money(a, 2) + ' บาท เกินยอดค้างรับของงวดนี้ (' + fmt.money(Math.max(0, Number(row.expect || 0) - prevGot), 2) + ' บาท) กรุณากรอกไม่เกินยอดค้างของงวด หากต้องการคืนต้นมากกว่านี้ให้ทำผ่านการไถ่ถอน/ขาย'
    : (isPrin && !isEdit && a > stNow.balance + 0.005) ? 'จำนวนเงินต้นที่รับ ' + fmt.money(a, 2) + ' บาท เกินเงินต้นคงเหลือ ณ วันที่รับ (' + fmt.money(stNow.balance, 2) + ' บาท)'
    : (isPrin && !isEdit && stNow.balance - a <= 0.005) ? 'การรับเงินต้นครั้งนี้จะทำให้เงินต้นคงเหลือเป็นศูนย์ กรุณาใช้เมนูไถ่ถอนแทน'
    : prinBlock;

  const submit = () => {
    onSave({ ...row, actual: a, wht: w, fee: f, net, receivedDate, ...pay, bank: pay.method === 'โอนเข้าบัญชี' ? pay.bank : '',
      ref: ref || ((isPrin ? 'CR-PR-' : 'CR-IN-') + receivedDate.replace(/-/g, '').slice(2)), status: 'received' });
  };

  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 540, top: 'calc(50% + 32px)', maxHeight: 'calc(100vh - 112px)', overflowY: 'auto' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="money" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{isPrin ? (isEdit ? 'รายการรับเงินต้นรายงวด' : 'บันทึกรับเงินต้นรายงวด') : multi ? 'รายการรับผลตอบแทน (รับหลายครั้ง)' : isPart ? 'บันทึกรับส่วนที่เหลือของผลตอบแทน' : isEdit ? 'แก้ไขการรับผลตอบแทน' : 'บันทึกรับผลตอบแทนจริง'}</h2>
            <div className="muted" style={{ fontSize: 11 }}>{row.id} · {row.type} · {p ? p.securityName : row.invId}</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="iv-recv-head">
            <div><span className="iv-recv-k">รอบวันที่รับ</span><span className="iv-recv-v">{fmt.date(row.dueDate)}</span></div>
            <div><span className="iv-recv-k">จำนวนที่คาดว่าจะรับ</span><span className="iv-recv-v mono">{fmt.money(row.expect, 2)}</span></div>
          </div>

          {isPrin && (
            <div className="iv-recv-head" style={{ marginTop: 8 }}>
              <div><span className="iv-recv-k">หน้าตั๋วทั้งฉบับ</span><span className="iv-recv-v mono">{fmt.money(stNow.face, 2)}</span></div>
              <div><span className="iv-recv-k">ต้นคงเหลือ{viewOnly ? 'ปัจจุบัน' : 'ก่อนรับ'}</span><span className="iv-recv-v mono">{fmt.money(stNow.balance, 2)}</span></div>
              <div><span className="iv-recv-k">ราคาทุนคงเหลือ{viewOnly ? 'ปัจจุบัน' : 'ก่อนรับ'}</span><span className="iv-recv-v mono">{fmt.money(stNow.costLeft, 2)}</span></div>
            </div>
          )}
          {isPart && <div className="dat-warn" style={{ marginTop: 8 }}><Icon name="info" size={13} /> งวดนี้รับไปแล้ว <b className="mono">{fmt.money(prevGot, 2)}</b> บาท · ยังเหลือที่คาดว่าจะรับ <b className="mono">{fmt.money(Math.max(0, row.expect - prevGot), 2)}</b> บาท</div>}
          {isPrin && <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>รับเงินต้นแล้ว วงเงินลงทุนประจำปีที่ใช้ไปไม่ถูกคืน (ยังนับตามเงินลงทุนทั้งฉบับ)</div>}
          {viewOnly ? (
            <div className="iv-net-box" style={{ marginTop: 10 }}>
              <div className="iv-net-row"><span>{isPrin ? 'เงินต้นที่รับ' : 'ยอดที่รับรวมทุกครั้ง'}</span><span className="mono"><b>{fmt.money(row.actual, 2)}</b></span></div>
              {!isPrin && <div className="iv-net-row"><span>ส่วนต่างจากที่คาด</span><span className="mono">{fmt.money(Number(row.actual || 0) - Number(row.expect || 0), 2)}</span></div>}
              <div className="iv-net-row"><span>{isPrin ? 'วันที่รับเงิน' : 'วันที่รับล่าสุด'}</span><span className="mono">{fmt.date(row.receivedDate)}</span></div>
              <div className="iv-net-row"><span>วิธีรับเงิน</span><span>{ivRecvRefText(row) || '—'}</span></div>
              {isPrin && <div className="iv-net-row"><span>ราคาทุนที่ลดจากการรับงวดนี้</span><span className="mono">{fmt.money(row.costCut || 0, 2)}</span></div>}
            </div>
          ) : (
          <div className="iv-form-grid c2" style={{ marginTop: 10 }}>
            <IvField label={isPrin ? 'จำนวนเงินต้นที่รับ' : 'จำนวนเงินที่รับจริง'} required hint={isPrin ? 'ตั้งต้นเท่ายอดที่คาดว่าจะรับของงวด · แก้ให้น้อยกว่าได้ (รับบางส่วน แล้วมารับส่วนที่เหลือภายหลัง) แต่ห้ามเกินยอดค้างของงวดนี้' : 'แก้ให้น้อยกว่ายอดที่คาดได้ (รับบางส่วน แล้วมารับส่วนที่เหลือภายหลัง) · รับมากกว่ายอดที่คาดก็ได้ ระบบบันทึกส่วนต่างให้'}><IvMoneyInput value={actual} onChange={setActual} /></IvField>
            <IvField label="วันที่รับเงิน" required>
              {window.ThaiDateField ? <window.ThaiDateField value={receivedDate} onChange={setReceivedDate} />
                : <input className="cfg-input" type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} />}
            </IvField>
            {!isPrin && <IvField label="ภาษีหัก ณ ที่จ่าย"><IvMoneyInput value={wht} onChange={setWht} /></IvField>}
            <IvField label="ค่าธรรมเนียม"><IvMoneyInput value={fee} onChange={setFee} /></IvField>
            <IvRecvMethodFields v={pay} onChange={setPay} />
            <IvField label="เอกสารอ้างอิง" span={2}>
              <input className="cfg-input mono" value={ref} placeholder="อัตโนมัติหากเว้นว่าง" onChange={(e) => setRef(e.target.value)} />
            </IvField>
          </div>
          )}

          {!viewOnly && (
          <div className="iv-net-box">
            <div className="iv-net-row"><span>ยอดสุทธิที่รับ</span><span className="mono"><b>{fmt.money(net, 2)}</b></span></div>
            {isPrin ? (<>
              <div className="iv-net-row"><span>ต้นคงเหลือหลังรับ</span><span className="mono">{fmt.money(balAfter, 2)}</span></div>
              <div className="iv-net-row"><span>ราคาทุนที่ลด (ตามสัดส่วนเงินต้นที่รับ)</span><span className="mono">{fmt.money(costCut, 2)}</span></div>
              <div className="iv-net-row"><span>ราคาทุนคงเหลือหลังรับ</span><span className="mono">{fmt.money(window.ivpR2(stNow.costLeft - costCut), 2)}</span></div>
              <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>ส่วนต่างระหว่างราคาทุนที่ลดกับเงินต้นที่รับ ({fmt.money(window.ivpR2(costCut - a), 2)} บาท) ไม่ขึ้นเป็นกำไร/ขาดทุนตอนรับ · เป็นส่วนต่างที่ทยอยตัดจำหน่ายตามอัตราผลตอบแทนที่แท้จริงตลอดอายุของรายการ · วงเงินลงทุนประจำปีไม่คืนเมื่อรับเงินต้น</div>
            </>) : (
            <div className="iv-net-row"><span>ส่วนต่างจากที่คาด</span>
              <span className={"mono " + (diff === 0 ? '' : diff > 0 ? 'iv-pos' : 'iv-neg')}>{diff === 0 ? '0.00' : (diff > 0 ? '+' : '−') + ' ' + fmt.money(Math.abs(diff), 2)}</span></div>
            )}
          </div>
          )}

          {isEdit && (
            <div className={"iv-check-line " + (locked ? 'bad' : 'ok')} style={{ marginTop: 12 }}>
              <Icon name={locked ? 'info' : 'check'} size={15} />
              <div><b>ใบสำคัญรับ {row.jvId || '—'}</b>
                <div className="muted" style={{ fontSize: 11 }}>{locked ? 'ฝ่ายบัญชีผ่านรายการแล้ว — แก้ไข/ยกเลิกไม่ได้ ต้องให้ฝ่ายบัญชียกเลิกรายการก่อน' : 'ยังเป็นร่าง — แก้ไขแล้วระบบจะปรับใบสำคัญให้ตาม'}</div></div>
            </div>
          )}

          {!viewOnly && inErr && <div className="dep-error" style={{ marginTop: 10 }} role="alert"><Icon name="info" size={13} /> {inErr}</div>}
          {!viewOnly && !inErr && !ivRecvValid(pay) && <div className="dep-error" style={{ marginTop: 10 }} role="alert"><Icon name="info" size={13} /> {pay.method === 'เช็ค' ? 'กรอกเลขที่เช็ค ธนาคารผู้ออกเช็ค และวันที่หน้าเช็คให้ครบ' : 'เลือกบัญชีธนาคารสหกรณ์ที่รับโอน'}</div>}
          {(isEdit || isPart) && cancelBlockAll && <div className="dep-error" style={{ marginTop: 10 }} role="alert"><Icon name="info" size={13} /> {cancelBlockAll}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            {(isEdit || isPart) && <button className="btn" style={{ justifyContent: 'center', color: 'var(--danger)', borderColor: 'var(--danger)' }} disabled={locked || !!cancelBlockAll} onClick={() => setAskCancel(true)}>{isPart ? 'ยกเลิกการรับที่ผ่านมาของงวดนี้' : 'ยกเลิกการรับ'}</button>}
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ปิด</button>
            {!viewOnly && <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} disabled={!!inErr || (locked && !isPart) || !ivRecvValid(pay)} onClick={submit}><Icon name="check" /> {isEdit ? 'บันทึกการแก้ไข' : isPart ? 'บันทึกรับส่วนที่เหลือ' : 'บันทึกรับเงิน'}</button>}
          </div>
          {askCancel && window.DepStatusDialog && (
            <window.DepStatusDialog tone="warn" title="ยกเลิกการรับเงินงวดนี้?"
              desc={'งวด ' + row.id + ' จะกลับเป็น "รอรับ" และใบสำคัญรับ (ร่าง) ' + ((row.jvIds && row.jvIds.length ? row.jvIds : [row.jvId]).filter(Boolean).join(', ')) + ' จะถูกยกเลิก' + (isPrin ? ' · ต้นคงเหลือและราคาทุนคงเหลือจะคืนกลับ' : '')}
              cancelLabel="ไม่ยกเลิก" okLabel="ยกเลิกการรับ" onClose={() => setAskCancel(false)}
              onOk={() => { setAskCancel(false); onCancelReceive(row); }} />
          )}
        </div>
      </div>
    </>
  );
}

// ─── บันทึกรับงวด (ใช้ร่วมกับหน้าประมวลผลวันครบกำหนด) ───────────────────
// อัปเดตทะเบียนพอร์ต: ดอกเบี้ยค้างรับ + วันรับดอกเบี้ยครั้งถัดไป (= งวดรอรับที่ใกล้ที่สุด)
function rcSyncPort(invId, rets, accruedFn) {
  const port = window.ivLoadPort();
  const nextDue = rets.filter(r => r.invId === invId && r.status !== 'received' && r.type !== window.IV_PRIN && !(r.status === 'partial' && r.restClosed)).map(r => r.dueDate).sort()[0] || null;   // วันรับดอกเบี้ยครั้งถัดไป (ไม่นับงวดเงินต้น · ไม่นับงวดที่ส่วนที่เหลือถูกปิดพร้อมไถ่ถอน/ขาย)
  window.ivSavePort(port.map(x => x.id === invId
    ? { ...x, accrued: Math.max(0, Math.round(accruedFn(Number(x.accrued || 0)) * 100) / 100), nextCouponDate: nextDue }
    : x));
}
// บันทึกรับ/แก้ไขการรับ 1 งวด → คืนรายการงวดชุดใหม่ + ใบสำคัญ
function rcDoReceive(row, returns, audit) {
  const old = returns.find(r => r.id === row.id) || {};
  const wasRecv = old.status === 'received';
  if (row.type === window.IV_PRIN) {
    // รอบ 10 (CHG-121) · รับเงินต้นรายงวด: ต้นคงเหลือและราคาทุนคงเหลือลด (ราคาทุนลดตามสัดส่วน) · ไม่ตัดดอกเบี้ยค้างรับ · ไม่คืนวงเงินลงทุนประจำปี · ผ่านบัญชี 1 รายการ
    const port0 = window.ivLoadPort();
    const p = port0.find(x => x.id === row.invId) || {};
    const st = window.ivPrincipalState(p, returns);
    // รอบ 11 (DEC-859): รับบางส่วนได้ · row.actual = ยอดที่รับครั้งนี้ → งวดเก็บยอดสะสม (actual) · สะสมครบยอดคาด = รับแล้ว ไม่ครบ = รับบางส่วน · ใบสำคัญรับ 1 ใบต่อการรับ 1 ครั้ง
    const thisA = Number(row.actual || 0);
    const wasPart = old.status === 'partial';
    const costCutThis = st.balance > 0 ? window.ivpR2(st.costLeft * thisA / st.balance) : 0;
    const jv = rcUpsertJv({ ...row, jvId: null });
    const cumA = window.ivpR2((wasPart ? Number(old.actual || 0) : 0) + thisA);
    const costCut = window.ivpR2((wasPart ? Number(old.costCut || 0) : 0) + costCutThis);
    const jvIds = (wasPart ? (old.jvIds || [old.jvId]) : []).concat(jv ? [jv.id] : []).filter(Boolean);
    const saved = { ...row, actual: cumA, net: window.ivpR2((wasPart ? Number(old.net || 0) : 0) + Number(row.net || 0)), fee: window.ivpR2((wasPart ? Number(old.fee || 0) : 0) + Number(row.fee || 0)),
      status: cumA >= Number(old.expect != null ? old.expect : row.expect) - 0.005 ? 'received' : 'partial', wht: 0, jvId: jv ? jv.id : old.jvId || null, jvIds, costCut, recvLog: (wasPart ? (old.recvLog || []) : []).concat([{ d: row.receivedDate || '', net: Number(row.net || 0) }]),
      balBefore: wasPart ? old.balBefore : st.balance, curBefore: wasPart ? old.curBefore : Number(p.currentValue || 0), receivedAt: ivNow(), recordedAt: window.ivStamp() };
    const next = returns.map(r => r.id === row.id ? saved : r);
    window.ivSaveReturns(next);
    const nextDue = next.filter(r => r.invId === row.invId && r.status !== 'received' && r.type !== window.IV_PRIN).map(r => r.dueDate).sort()[0] || null;
    window.ivSavePort(port0.map(x => x.id === row.invId ? { ...x, currentValue: st.balance > 0 ? window.ivpR2(Number(x.currentValue || 0) * (st.balance - Number(row.actual || 0)) / st.balance) : x.currentValue, nextCouponDate: nextDue } : x));
    audit && audit.log({ action: 'update', module: 'การเงินการลงทุน — รับผลตอบแทน', target: `${row.id} · ${rcPortName(row.invId)}`,
      summary: `บันทึกรับเงินต้นรายงวด ${fmt.money(row.actual, 2)} บาท · ต้นคงเหลือ ${fmt.money(window.ivpR2(st.balance - Number(row.actual || 0)), 2)}${jv ? ' · ใบสำคัญรับ ' + jv.id : ''}`,
      changes: [{ field: 'ต้นคงเหลือ', before: fmt.money(st.balance, 2), after: fmt.money(window.ivpR2(st.balance - Number(row.actual || 0)), 2) }, { field: 'ราคาทุนคงเหลือ', before: fmt.money(st.costLeft, 2), after: fmt.money(window.ivpR2(st.costLeft - costCut), 2) }] });
    return { next, msg: `บันทึกรับเงินต้น ${row.id} เรียบร้อย · ต้นคงเหลือ ${fmt.money(window.ivpR2(st.balance - Number(row.actual || 0)), 2)} บาท` + (jv ? ` · ใบสำคัญรับ (ร่าง) ${jv.id} รอฝ่ายบัญชีตรวจ` : '') };
  }
  // รอบ 13 (FND-4933 · BR-INV-069): งวดดอกเบี้ย/ปันผลรับบางส่วนและหลายครั้งได้ · row.actual/wht/fee/net = ยอดของการรับครั้งนี้ → งวดเก็บยอดสะสม
  //  สะสมครบยอดคาดหรือเกิน = รับแล้ว (เกินได้ ส่วนต่างแสดงในตาราง) · ไม่ครบ = รับบางส่วน · ใบสำคัญรับ 1 ใบต่อการรับ 1 ครั้ง · แก้ไขการรับของงวดที่รับครั้งเดียว (wasRecv) แทนยอดเดิม
  const wasPart = old.status === 'partial';
  const thisA = Number(row.actual || 0);
  const jv = rcUpsertJv({ ...row, jvId: wasPart ? null : old.jvId });
  const base = Number((window.ivLoadPort().find(x => x.id === row.invId) || {}).accrued || 0) + (wasRecv ? Number(old.accruedCut || 0) : 0);
  const cut = Math.min(base, thisA);
  const exp = Number(old.expect != null ? old.expect : row.expect);
  const sumPrev = (k) => (wasPart ? Number(old[k] || 0) : 0);
  const cumA = window.ivpR2(sumPrev('actual') + thisA);
  const jvIds = (wasPart ? (old.jvIds && old.jvIds.length ? old.jvIds : [old.jvId]) : []).concat(jv ? [jv.id] : []).filter(Boolean);
  const saved = { ...row, actual: cumA, wht: window.ivpR2(sumPrev('wht') + Number(row.wht || 0)), fee: window.ivpR2(sumPrev('fee') + Number(row.fee || 0)), net: window.ivpR2(sumPrev('net') + Number(row.net || 0)),
    status: cumA >= exp - 0.005 ? 'received' : 'partial', jvId: jv ? jv.id : old.jvId || null, jvIds, accruedCut: window.ivpR2(sumPrev('accruedCut') + cut), recvLog: (wasPart ? (old.recvLog || []) : []).concat([{ d: row.receivedDate || '', net: Number(row.net || 0) }]), recordedAt: window.ivStamp() };   // recordedAt = ลำดับเวลาที่บันทึก ใช้ตรวจ "ใบรับที่ใหม่กว่า" (DEC-860 (2))
  const next = returns.map(r => r.id === row.id ? saved : r);
  window.ivSaveReturns(next);
  rcSyncPort(row.invId, next, () => base - cut);
  const verb = wasRecv ? 'แก้ไขการรับ' : wasPart ? 'บันทึกรับส่วนที่เหลือของ' : 'บันทึกรับ';
  const left = window.ivpR2(exp - cumA);
  audit && audit.log({ action: 'update', module: 'การเงินการลงทุน — รับผลตอบแทน',
    target: `${row.id} · ${rcPortName(row.invId)}`,
    summary: `${verb}${row.type} ${fmt.money(row.net, 2)} บาท${saved.status === 'partial' ? ' (รับบางส่วน คงเหลือรอรับ ' + fmt.money(left, 2) + ')' : ''}${jv ? ' · ใบสำคัญรับ ' + jv.id : ''}`,
    changes: [{ field: 'ยอดรับสุทธิ', before: wasRecv || wasPart ? fmt.money(old.net, 2) : '—', after: fmt.money(saved.net, 2) }] });
  const msg = `${verb}${row.type} ${row.id} เรียบร้อย` + (saved.status === 'partial' ? ` · รับบางส่วน คงเหลือรอรับ ${fmt.money(left, 2)} บาท` : left < -0.005 ? ` · รับเกินที่คาด ${fmt.money(-left, 2)} บาท` : '') + (jv ? ` · ใบสำคัญรับ (ร่าง) ${jv.id} รอฝ่ายบัญชีตรวจ` : '');
  return { next, msg };
}

// รอบ 14 (FND-4935): ยกเลิก/กลับรายการการรับ 1 งวด — ยกเลิกใบสำคัญรับทุกใบของงวด · งวดกลับเป็นรอรับ · คืนดอกเบี้ยค้างรับที่ตัดไว้ · งวดเงินต้นคืนมูลค่าปัจจุบัน
//  ใช้ร่วมกันทั้งปุ่ม "ยกเลิกการรับ" และการกลับรายการที่ผ่านขั้นอนุมัติ (442) · ใบสำคัญผ่านรายการแล้ว → blocked (ไม่ทำอะไร)
//  extra = ค่าเพิ่มที่ใส่ในแถวงวด (เช่น ผู้กลับรายการ/เหตุผล) · คืน { blocked } หรือ { next }
// รอบ 15 (FND-4939): ตรวจอย่างเดียว ไม่เขียนข้อมูล — งวดนี้มีใบสำคัญรับที่ผ่านรายการแล้วหรือไม่ (ใช้ก่อนบันทึกผลอนุมัติ/ก่อนยื่นคำขอกลับรายการ)
function rcReverseBlocked(row) {
  if (!row) return false;
  const jvList = row.jvIds && row.jvIds.length ? row.jvIds : [row.jvId];
  return jvList.some(j => rcJvStatus(j) === 'posted');
}
function rcReverseReceive(row, returns, extra) {
  if (rcReverseBlocked(row)) return { blocked: true };
  const jvList = row.jvIds && row.jvIds.length ? row.jvIds : [row.jvId];   // งวดที่รับบางส่วน/หลายครั้ง มีใบสำคัญหลายใบ
  jvList.forEach(j => rcCancelJv(j));
  const back = { ...row, actual: null, net: null, receivedDate: null, bank: '', ref: '', jvId: null, accruedCut: 0, recordedAt: '', recvLog: [], wht: 0, fee: 0, status: 'pending', ...(extra || {}),
    ...(row.type === window.IV_PRIN ? { costCut: 0, balBefore: 0, curBefore: 0, receivedAt: '', jvIds: [] } : { jvIds: [] }) };
  const next = returns.map(r => r.id === row.id ? back : r);
  window.ivSaveReturns(next);
  rcSyncPort(row.invId, next, (a) => a + Number(row.accruedCut || 0));   // คืนดอกเบี้ยค้างรับ
  if (row.type === window.IV_PRIN && Number(row.curBefore || 0) > 0) window.ivSavePort(window.ivLoadPort().map(x => x.id === row.invId ? { ...x, currentValue: Number(row.curBefore) } : x));
  return { next };
}

function ReceiveReturnPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [returns, setReturns] = useState(window.ivLoadReturns);
  const [recv, setRecv] = useState(null);
  const RC_F0 = { q: '', status: 'all', type: 'all' };
  const [f, setF] = useState(RC_F0);
  const [qf, setQf] = useState(RC_F0);
  // สถานะที่แสดง: รอรับที่เลยวันกำหนดแล้ว = เกินกำหนด (คำนวณจากวันที่)
  const stOf = (r) => r.status === 'pending' && r.dueDate && r.dueDate < ivToday() ? 'overdue' : r.status;
  // รอบ 10 (CHG-121): ต้นคงเหลือหลังงวดเงินต้นแต่ละงวด = หน้าตั๋ว − (ที่รับแล้วตามจริง · งวดที่ยังไม่รับตามยอดคาด) ตั้งแต่งวดแรกถึงงวดนี้
  const balAfterOf = (r) => {
    const p = window.ivPortById(r.invId); if (!p) return null;
    let bal = Number(p.faceValue || 0);
    for (const x of window.ivPrincipalRows(r.invId, returns)) { bal -= (x.status === 'received' || (x.status === 'partial' && x.restClosed)) ? Number(x.actual || 0) : x.status === 'cancelled' ? 0 : Number(x.expect || 0); if (x.id === r.id) break; }
    return window.ivpR2(bal);
  };
  const instPorts = window.ivLoadPort().filter(p => window.ivIsInstallment(p) && p.status === 'active');

  const persist = (next) => { setReturns(next); window.ivSaveReturns(next); };
  // อัปเดตทะเบียนพอร์ต: ดอกเบี้ยค้างรับ + วันรับดอกเบี้ยครั้งถัดไป (= งวดรอรับที่ใกล้ที่สุด)
  //  accruedFn(ยอดค้างรับปัจจุบัน) → ยอดใหม่ · ตัดค้างรับได้ไม่เกินยอดที่มี และจำยอดที่ตัดไว้ในงวด (accruedCut) เพื่อคืนตอนยกเลิก
  const syncPort = rcSyncPort;
  const handleSave = (row) => {
    const res = rcDoReceive(row, returns, audit);
    setReturns(res.next);
    setRecv(null);
    onToast && onToast(res.msg);
  };
  const handleCancelReceive = (row) => {
    const res = rcReverseReceive(row, returns);   // ตัวช่วยร่วม (ใช้กับกลับรายการผ่านขั้นอนุมัติด้วย)
    if (res.blocked) { onToast && onToast('ใบสำคัญรับผ่านรายการแล้ว — ต้องให้ฝ่ายบัญชียกเลิกก่อน'); return; }
    persist(res.next);
    audit.log({ action: 'update', module: 'การเงินการลงทุน — รับผลตอบแทน', target: `${row.id} · ${rcPortName(row.invId)}`,
      summary: `ยกเลิกการรับ${row.type} ${fmt.money(row.net, 2)} บาท` + (row.jvId ? ` · ยกเลิกใบสำคัญ ${row.jvId}` : ''),
      changes: [{ field: 'สถานะ', before: 'รับแล้ว', after: 'รอรับ' }] });
    setRecv(null);
    onToast && onToast(`ยกเลิกการรับ ${row.id} แล้ว · กลับเป็นรอรับ`);
  };

  const filtered = returns.filter(r => {
    if (qf.status !== 'all' && stOf(r) !== qf.status) return false;
    if (qf.type !== 'all' && r.type !== qf.type) return false;
    if (qf.q.trim()) { const n = qf.q.toLowerCase(); return [r.id, r.invId, rcPortName(r.invId)].some(v => String(v || '').toLowerCase().includes(n)); }
    return true;
  }).sort((a, b) => {   // งวดที่ยังไม่รับขึ้นก่อน (เก่าสุดก่อน) · งวดที่รับแล้วอยู่ท้าย (ใหม่สุดก่อน)
    const ra = a.status === 'received' ? 1 : 0, rb = b.status === 'received' ? 1 : 0;
    if (ra !== rb) return ra - rb;
    return ra ? (a.dueDate < b.dueDate ? 1 : -1) : (a.dueDate < b.dueDate ? -1 : 1);
  });

  const pending = returns.filter(r => stOf(r) === 'pending');
  const overdue = returns.filter(r => stOf(r) === 'overdue');
  const partRows = returns.filter(r => r.status === 'partial' && !r.restClosed);   // งวดเงินต้นที่รับบางส่วน — นับยอดที่ยังไม่รับเป็นรอรับ (ไม่นับงวดที่ปิดส่วนที่เหลือพร้อมไถ่ถอน/ขายแล้ว · FND-4928)
  const pendingSum = pending.reduce((a, r) => a + r.expect, 0) + overdue.reduce((a, r) => a + r.expect, 0) + partRows.reduce((a, r) => a + Math.max(0, r.expect - Number(r.actual || 0)), 0);
  const curMonth = ivToday().slice(0, 7);
  const recvThisMonth = returns.filter(r => (r.status === 'received' || r.status === 'partial') && (r.receivedDate || '').startsWith(curMonth));   // รวมงวดที่รับบางส่วนแล้ว (ยอดสะสมที่รับ)
  // รอบ 14 (FND-4935): นับเฉพาะยอดที่รับในเดือนนี้ — รายครั้งจากประวัติการรับของงวด (recvLog) · งวดเดิมที่ไม่มีประวัติใช้ยอดสุทธิทั้งงวดตามวันที่รับ
  const recvSum = recvThisMonth.reduce((a, r) => a + (Array.isArray(r.recvLog) && r.recvLog.length
    ? r.recvLog.filter(e => (e.d || '').startsWith(curMonth)).reduce((s, e) => s + (e.net || 0), 0)
    : (r.net || 0)), 0);
  // ใกล้ถึงกำหนด: งวดที่ยังไม่รับและเหลือไม่เกิน 15 วัน รวมงวดที่เลยกำหนดแล้ว
  const near = returns.filter(r => { const d = window.ivDaysToMaturity(r.dueDate); return (stOf(r) === 'pending' || stOf(r) === 'overdue' || (r.status === 'partial' && !r.restClosed)) && d != null && d <= 15; });

  return (
    <div className="cfg-srch-std" data-screen-label="หน้าบันทึกรับผลตอบแทน">
      <div className="page-actions dep-open-sticky" ref={rcSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>บันทึกรับผลตอบแทน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            ดอกเบี้ย · เงินปันผล · กำไรจากการขาย — บันทึกรับจริง เทียบกับยอดที่คาดไว้ และส่งข้อมูลเข้าบัญชี
          </div>
        </div>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label="รอรับทั้งหมด" value={fmt.money(pendingSum, 2) + ' บาท'} sub={(pending.length + overdue.length + partRows.length) + ' งวด'} />
        <IvStat label="เกินกำหนดรับ" value={overdue.length + ' งวด'} sub={fmt.money(overdue.reduce((a, r) => a + r.expect, 0), 2) + ' บาท'} tone={overdue.length ? 'danger' : undefined} />
        <IvStat label="รับแล้วเดือนนี้ (สุทธิ)" value={fmt.money(recvSum, 2) + ' บาท'} sub={recvThisMonth.length + ' งวด'} tone="success" />
        <IvStat label="ใกล้/เลยกำหนด (≤15 วัน)" value={near.length + ' งวด'} sub="ควรเตรียมรับ" tone={near.length ? 'warning' : undefined} />
      </div>

      {near.length > 0 && (
        <div className="dat-warn" style={{ marginTop: 12 }}>
          <Icon name="bell" size={14} /><span>มี <b>{near.length} งวด</b>ที่ใกล้ถึงหรือเลยกำหนดรับ (ภายใน 15 วัน): {near.map(r => rcPortName(r.invId)).join(', ')}</span>
        </div>
      )}

      {instPorts.length > 0 && (
        <div className="search-card" style={{ marginTop: 12 }}>
          <div className="section-head" style={{ marginBottom: 8 }}><span className="head-bar" /><h3>รายการทยอยคืนเงินต้น · ต้นคงเหลือ</h3></div>
          <div className="table-wrap"><table className="tbl">
            <thead><tr>
              <th style={{ minWidth: 200 }}>รายการลงทุน</th><th className="right" style={{ width: 140 }}>หน้าตั๋วทั้งฉบับ</th><th className="right" style={{ width: 140 }}>รับเงินต้นแล้ว</th>
              <th className="right" style={{ width: 140 }}>ต้นคงเหลือ</th><th className="right" style={{ width: 150 }}>ราคาทุนคงเหลือ</th><th className="center" style={{ width: 120 }}>งวดต้นที่เหลือ</th>
            </tr></thead>
            <tbody>{instPorts.map(p => { const s = window.ivPrincipalState(p, returns); return (
              <tr key={p.id}><td><div className="lt-row-name">{p.securityName}</div><div className="lt-row-note muted mono">{p.id}</div></td>
                <td className="right mono">{fmt.money(s.face, 2)}</td><td className="right mono">{fmt.money(s.received, 2)}</td>
                <td className="right mono"><b>{fmt.money(s.balance, 2)}</b></td><td className="right mono">{fmt.money(s.costLeft, 2)}</td><td className="center mono">{s.pending.length} งวด</td></tr>); })}</tbody>
          </table></div>
          <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>รับเงินต้นแล้วต้นคงเหลือและราคาทุนลดลง · ดอกเบี้ยคิดจากต้นคงเหลือ · งวดเงินต้นสุดท้ายทำผ่านเมนู “ประมวลผลวันครบกำหนด” · ยกเลิกการรับต้องทำจากงวดล่าสุดก่อน</div>
        </div>
      )}

      <div className="search-card" style={{ marginTop: 12 }}>
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาเลขที่, ชื่อหลักทรัพย์, เลขที่รายการลงทุน..."
          onSearch={() => setQf(f)} onReset={() => { setF(RC_F0); setQf(RC_F0); }} count={filtered.length} total={returns.length} unit="งวด">
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}>
            <option value="all">ทุกสถานะ</option>
            <option value="pending">รอรับ</option>
            <option value="overdue">เกินกำหนด</option>
            <option value="partial">รับบางส่วน</option>
            <option value="cancelled">ยกเลิก</option>
            <option value="received">รับแล้ว</option>
          </select>
          <select className="filter-select" value={f.type} onChange={(e) => setF(s => ({ ...s, type: e.target.value }))}>
            <option value="all">ทุกประเภท</option>
            <option value="ดอกเบี้ย">ดอกเบี้ย</option>
            <option value="เงินปันผล">เงินปันผล</option>
            <option value="กำไรจากการขาย">กำไรจากการขาย</option>
            <option value="เงินต้น">เงินต้น (ทยอยคืนเป็นงวด)</option>
          </select>
        </IvCfgToolbar>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1180 }}>
            <thead><tr>
              <th style={{ width: 120 }}>เลขที่</th>
              <th style={{ minWidth: 190 }}>รายการลงทุน</th>
              <th style={{ width: 92 }}>ประเภท</th>
              <th className="center" style={{ width: 110 }}>รอบวันที่รับ</th>
              <th className="right" style={{ width: 120 }}>คาดว่าจะรับ</th>
              <th className="right" style={{ width: 130 }}>ต้นคงเหลือหลังงวดนี้</th>
              <th className="right" style={{ width: 120 }}>รับจริง (สุทธิ)</th>
              <th className="right" style={{ width: 110 }}>ส่วนต่าง</th>
              <th className="center" style={{ width: 96 }}>สถานะ</th>
              <th className="center" style={{ width: 70 }}>ประวัติ</th>
              <th className="center" style={{ width: 120 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan="11" className="empty-state" style={{ padding: 28 }}>— ไม่พบรายการตามเงื่อนไข —</td></tr>}
              {filtered.map(r => {
                const diff = r.actual != null ? (r.actual - r.expect) : null;
                const isPrin = r.type === window.IV_PRIN;
                const balAfter = isPrin ? balAfterOf(r) : null;
                return (
                  <tr key={r.id}>
                    <td className="mono">{r.id}</td>
                    <td><div className="lt-row-name">{rcPortName(r.invId)}</div><div className="lt-row-note muted mono">{r.invId}</div></td>
                    <td>{r.type}{isPrin && r.final && <div className="muted" style={{ fontSize: 10.5 }}>งวดสุดท้าย</div>}</td>
                    <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(r.dueDate)}</td>
                    <td className="right mono">{fmt.money(r.expect, 2)}{r.status === 'partial' && <div className="muted" style={{ fontSize: 10.5 }}>{r.restClosed ? 'ปิดงวดแล้ว' : 'คงเหลือรอรับ ' + fmt.money(Math.max(0, r.expect - Number(r.actual || 0)), 2)}</div>}</td>
                    <td className="right mono">{balAfter == null ? <span className="muted">—</span> : fmt.money(balAfter, 2)}</td>
                    <td className="right mono">{r.net != null ? fmt.money(r.net, 2) : '—'}</td>
                    <td className="right mono">{diff == null ? '—' : <span className={diff === 0 ? '' : diff > 0 ? 'iv-pos' : 'iv-neg'}>{(diff > 0 ? '+' : diff < 0 ? '−' : '') + fmt.money(Math.abs(diff), 2)}</span>}</td>
                    <td className="center">
                      {r.status === 'received' ? <span className="pill ok">รับแล้ว</span>
                        : r.status === 'cancelled' ? <span className="pill" title={[r.cancelReason, r.cancelledBy, r.cancelledAt && fmt.date(r.cancelledAt)].filter(Boolean).join(' · ')}>ยกเลิก</span>
                        : r.status === 'partial' ? <span className="pill info" title={r.restClosed ? 'ส่วนที่เหลือของงวดถูกปิดพร้อม' + (r.viaSale ? 'การขาย' : 'การไถ่ถอน') : ''}>{r.restClosed ? 'รับบางส่วน · ปิดงวด' : 'รับบางส่วน'}</span>
                        : stOf(r) === 'overdue' ? <span className="pill bad">เกินกำหนด</span>
                        : <span className="pill warn">รอรับ</span>}
                    </td>
                    <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติรายการรับผลตอบแทน" module={['การเงินการลงทุน — รับผลตอบแทน']} code={r.id} name={rcPortName(r.invId)} smp={'ตั้งงวดรับ' + r.type + ' ' + fmt.money(r.expect, 2) + ' บาท'} />}</td>
                    <td className="center">
                      {r.status === 'cancelled'
                        ? <span className="muted" style={{ fontSize: 12 }} title="เงินต้นที่เหลือรวมอยู่ในยอดไถ่ถอน/ขายแล้ว">{r.cancelReason || 'ยกเลิก'}</span>
                        : r.status === 'received' && (r.viaRedeem || r.viaSale)
                        ? <span style={{ fontSize: 12 }} title={'ใบสำคัญรับ ' + (r.jvId || '—')}>{r.viaSale ? 'รับพร้อมขาย' : 'รับพร้อมไถ่ถอน'}</span>
                        : isPrin && r.status === 'received' && r.opening
                        ? <span style={{ fontSize: 12 }} title="เงินต้นที่รับคืนก่อนวันตัดยอดของรายการที่ย้ายข้อมูล">ยอดยกมา</span>
                        : r.status === 'partial' && (r.restClosed || (window.ivPortById(r.invId) || {}).status !== 'active')
                        ? <span className="muted" style={{ fontSize: 12 }} title={'รับแล้ว ' + fmt.money(r.actual, 2) + ' บาท · ส่วนที่เหลือของงวดปิดพร้อม' + (r.viaSale ? 'การขาย' : 'การไถ่ถอน') + ' — กลับรายการที่เมนูกลับรายการ'}>ปิดงวดแล้ว</span>
                        : r.status === 'partial'
                        ? <button className="btn primary sm" style={{ width: 96, justifyContent: 'center', gap: 4 }} title={'รับแล้ว ' + fmt.money(r.actual, 2) + ' บาท'} onClick={() => setRecv(r)}><Icon name="check" size={13} /> รับส่วนที่เหลือ</button>
                        : isPrin && r.status !== 'received' && r.final
                        ? <span className="pill info" style={{ fontSize: 11 }} title="งวดเงินต้นสุดท้ายตรงวันครบกำหนด — ทำผ่านเมนู “ประมวลผลวันครบกำหนด” (ไถ่ถอน)">ทำผ่านไถ่ถอน</span>
                        : (isPrin || (r.jvIds || []).length > 1) && r.status === 'received'
                        ? <button className="btn sm ex-row-btn" style={{ width: 84, justifyContent: 'center', gap: 4 }} title={'รับเมื่อ ' + fmt.date(r.receivedDate)} onClick={() => setRecv(r)}><Icon name="search" size={13} /> ดู / ยกเลิก</button>
                        : r.status === 'received'
                        ? <button className="btn sm ex-row-btn" style={{ width: 84, justifyContent: 'center', gap: 4 }} title={'รับเมื่อ ' + fmt.date(r.receivedDate)} onClick={() => setRecv(r)}><Icon name="edit" size={13} /> แก้ไข</button>
                        : <button className="btn primary sm" style={{ width: 84, justifyContent: 'center', gap: 4 }} onClick={() => setRecv(r)}><Icon name="check" size={13} /> บันทึกรับ</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> เมื่อบันทึกรับจริง ระบบจะเปรียบเทียบกับยอดที่คาดไว้ สร้างใบสำคัญรับ (ร่าง) ในระบบบัญชีให้ฝ่ายบัญชีตรวจ และอัปเดตดอกเบี้ยค้างรับ/วันรับครั้งถัดไปในทะเบียนพอร์ต · ทุกงวด (ดอกเบี้ย เงินปันผล เงินต้น) รับน้อยกว่ายอดที่คาดได้ งวดจะเป็น “รับบางส่วน” แล้วกด “รับส่วนที่เหลือ” ภายหลังได้หลายครั้ง · งวดดอกเบี้ย/เงินปันผลรับมากกว่ายอดที่คาดได้ ระบบบันทึกส่วนต่างให้
      </div>

      {recv && <ReceiveModal row={recv} onClose={() => setRecv(null)} onSave={handleSave} onCancelReceive={handleCancelReceive} onToast={onToast} />}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  รายงานผลตอบแทน (เมนูรายงาน) — คาดว่าจะรับ vs รับจริง · สรุปตามหลักทรัพย์ / รายละเอียดรายงวด
// ════════════════════════════════════════════════════════════════════
function InvestReturnReportPage({ onToast }) {
  if (typeof document !== 'undefined' && !document.getElementById('ivr-print-css')) {
    const st = document.createElement('style'); st.id = 'ivr-print-css';
    st.textContent = '.ivr-print-head{display:none}@media print{html.ivr-printing body *{visibility:hidden!important}html.ivr-printing .ivr-print-area,html.ivr-printing .ivr-print-area *{visibility:visible!important}html.ivr-printing .ivr-print-area{position:absolute;left:0;top:0;width:100%;padding:0 8px}html.ivr-printing .ivr-print-head{display:block;margin-bottom:10px}html.ivr-printing .table-scroll{overflow:visible!important}}';
    document.head.appendChild(st);
  }
  const returns = useMemo(() => window.ivLoadReturns(), []);
  const today = ivToday();
  const monthEnd = today.slice(0, 8) + String(new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0).getDate()).padStart(2, '0');
  const [f, setF] = useState({ from: today.slice(0, 7) + '-01', to: monthEnd, basis: 'due', type: 'all', asset: '', fund: '', view: 'summary' });
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  const DateF = window.ThaiDateField;
  const Fld = window.DatFieldLite || (({ label, children }) => <div><label className="iv-flabel">{label}</label>{children}</div>);
  const SecHead = window.DepSecHead;
  const m0 = (v) => fmt.money(v, 2);
  const rangeErr = f.from && f.to && f.from > f.to ? 'วันที่เริ่มต้องไม่หลังวันที่สิ้นสุด' : '';
  const dateBox = (k) => DateF ? <DateF value={f[k]} onChange={(v) => v && set(k, v)} /> : <input className="cfg-input" type="date" value={f[k]} onChange={(e) => set(k, e.target.value)} />;

  // เลือกงวดตามเงื่อนไข — นับตามวันที่ครบกำหนดรับ หรือวันที่รับเงินจริง
  const rows = returns.filter(r => {
    const d = f.basis === 'recv' ? r.receivedDate : r.dueDate;
    if (!d || (f.from && d < f.from) || (f.to && d > f.to)) return false;
    if (f.type !== 'all' && r.type !== f.type) return false;
    const p = window.ivPortById(r.invId) || {};
    if (f.asset && p.assetTypeCode !== f.asset) return false;
    if (f.fund) { const fr = window.ivFundTags().find(x => x.code === f.fund); if (!fr || !window.ivFundTagMatch(p, fr)) return false; }
    return true;
  }).sort((a, b) => ((f.basis === 'recv' ? a.receivedDate : a.dueDate) < (f.basis === 'recv' ? b.receivedDate : b.dueDate) ? -1 : 1));
  const recvd = (r) => r.status === 'received';
  const byInv = {};
  rows.forEach(r => {
    const g = byInv[r.invId] || (byInv[r.invId] = { invId: r.invId, p: window.ivPortById(r.invId) || {}, n: 0, expect: 0, actual: 0, ded: 0, net: 0, out: 0 });
    g.n += 1; g.expect += Number(r.expect || 0);
    if (recvd(r)) { g.actual += Number(r.actual || 0); g.ded += Number(r.wht || 0) + Number(r.fee || 0); g.net += Number(r.net || 0); }
    else g.out += Number(r.expect || 0);
  });
  const groups = Object.values(byInv).sort((a, b) => b.expect - a.expect);
  const T = groups.reduce((a, g) => { ['n', 'expect', 'actual', 'ded', 'net', 'out'].forEach(k => { a[k] += g[k]; }); return a; }, { n: 0, expect: 0, actual: 0, ded: 0, net: 0, out: 0 });
  const recvExpect = rows.filter(recvd).reduce((a, r) => a + Number(r.expect || 0), 0);
  const diff = T.actual - recvExpect;
  const period = fmt.date(f.from) + ' – ' + fmt.date(f.to);
  const title = (f.view === 'summary' ? 'สรุปตามหลักทรัพย์' : 'รายละเอียดรายงวด') + ' · ' + (f.basis === 'recv' ? 'วันที่รับเงิน ' : 'รอบวันที่ครบกำหนด ') + period;
  const stTxt = (r) => recvd(r) ? 'รับแล้ว' : (r.dueDate < today ? 'เกินกำหนด' : 'รอรับ');

  const exportCsv = () => {
    const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const lines = f.view === 'summary'
      ? [['เลขที่รายการลงทุน', 'หลักทรัพย์', 'ประเภทสินทรัพย์', 'แหล่งเงิน', 'จำนวนงวด', 'คาดว่าจะรับ', 'รับจริง', 'ภาษี+ค่าธรรมเนียม', 'สุทธิ', 'ค้างรับ'],
         ...groups.map(g => [g.invId, g.p.securityName || '', g.p.assetTypeCode || '', g.p.fundTag || '', g.n, g.expect, g.actual, g.ded, g.net, g.out]),
         ['รวม', '', '', '', T.n, T.expect, T.actual, T.ded, T.net, T.out]]
      : [['เลขที่งวด', 'หลักทรัพย์', 'ประเภท', 'วันครบกำหนด', 'วันที่รับ', 'คาดว่าจะรับ', 'รับจริง', 'ภาษี+ค่าธรรมเนียม', 'สุทธิ', 'สถานะ'],
         ...rows.map(r => { const p = window.ivPortById(r.invId) || {}; return [r.id, p.securityName || r.invId, r.type, r.dueDate, r.receivedDate || '', r.expect, recvd(r) ? r.actual : '', recvd(r) ? Number(r.wht || 0) + Number(r.fee || 0) : '', recvd(r) ? r.net : '', stTxt(r)]; })];
    const blob = new Blob(['﻿' + lines.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'รายงานผลตอบแทน_' + f.from + '_' + f.to + '.csv'; a.click(); URL.revokeObjectURL(a.href);
    onToast && onToast('ส่งออกรายงานผลตอบแทนเป็น Excel (CSV) แล้ว');
  };
  // พิมพ์จากหน้าเดิม — แสดงเฉพาะส่วนรายงาน (หัวกระดาษ + การ์ดสรุป + ตาราง)
  const printIt = () => {
    document.documentElement.classList.add('ivr-printing');
    const done = () => { document.documentElement.classList.remove('ivr-printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 60);
  };

  return (
    <div data-screen-label="หน้ารายงานผลตอบแทน">
      <div className="page-actions dep-open-sticky" ref={rcSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>รายงานผลตอบแทน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>สรุปผลตอบแทนที่คาดว่าจะได้รับเทียบกับที่ได้รับจริง แยกตามหลักทรัพย์หรือรายงวด</div>
        </div>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" onClick={exportCsv} disabled={!rows.length || !!rangeErr}><Icon name="download" size={13} /> ส่งออก Excel</button>
        <button className="btn sm" data-keep-top="" onClick={printIt} disabled={!rows.length}><Icon name="print" size={13} /> พิมพ์</button>
      </div>

      <div className="search-card" style={{ padding: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
          <Fld label="รอบวันที่ (จาก – ถึง)">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ flex: 1, minWidth: 0 }}>{dateBox('from')}</div><span className="muted">–</span><div style={{ flex: 1, minWidth: 0 }}>{dateBox('to')}</div>
            </div>
          </Fld>
          <Fld label="นับตาม">
            <select className="cfg-input" value={f.basis} onChange={(e) => set('basis', e.target.value)}>
              <option value="due">วันที่ครบกำหนดรับ</option><option value="recv">วันที่รับเงินจริง</option>
            </select>
          </Fld>
          <Fld label="ประเภทผลตอบแทน">
            <select className="cfg-input" value={f.type} onChange={(e) => set('type', e.target.value)}>
              <option value="all">ทุกประเภท</option><option value="ดอกเบี้ย">ดอกเบี้ย</option><option value="เงินปันผล">เงินปันผล</option><option value="กำไรจากการขาย">กำไรจากการขาย</option><option value="เงินต้น">เงินต้น (ทยอยคืนเป็นงวด)</option>
            </select>
          </Fld>
          <Fld label="รูปแบบรายงาน">
            <select className="cfg-input" value={f.view} onChange={(e) => set('view', e.target.value)}>
              <option value="summary">สรุปตามหลักทรัพย์</option><option value="detail">รายละเอียดรายงวด</option>
            </select>
          </Fld>
          <Fld label="ประเภทสินทรัพย์">
            <select className="cfg-input" value={f.asset} onChange={(e) => set('asset', e.target.value)}>
              <option value="">ทุกประเภท</option>
              {window.ivAssetTypes().map(t => <option key={t.code} value={t.code}>{t.name}{t.enabled === false ? ' (ปิดใช้งาน)' : ''}</option>)}
            </select>
          </Fld>
          <Fld label="แหล่งเงิน">
            <select className="cfg-input" value={f.fund} onChange={(e) => set('fund', e.target.value)}>
              <option value="">ทุกแหล่งเงิน</option>
              {window.ivFundTags().map(t => <option key={t.code || t.tag} value={t.code}>{t.tag}{t.enabled === false ? ' (ปิดใช้งาน)' : ''}</option>)}
            </select>
          </Fld>
        </div>
        {rangeErr && <div className="dep-error" style={{ marginTop: 8 }}><Icon name="info" size={13} /> {rangeErr}</div>}
      </div>

      <div className="ivr-print-area">
        <div className="ivr-print-head">
          <div style={{ fontSize: 16, fontWeight: 700 }}>{window.COOP_NAME_FULL || 'สหกรณ์ออมทรัพย์'}</div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>รายงานผลตอบแทนเงินลงทุน</div>
          <div style={{ fontSize: 12 }}>{title}</div>
        </div>

        <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 12 }}>
          <IvStat label="คาดว่าจะรับ" value={m0(T.expect) + ' บาท'} sub={T.n + ' งวด'} />
          <IvStat label="รับจริง (สุทธิ)" value={m0(T.net) + ' บาท'} sub={'รับจริง ' + m0(T.actual) + ' · หักภาษี/ค่าธรรมเนียม ' + m0(T.ded)} tone="success" />
          <IvStat label="ส่วนต่าง (รับจริง − คาด)" value={(diff < 0 ? '−' : diff > 0 ? '+' : '') + m0(Math.abs(diff)) + ' บาท'} sub="เฉพาะงวดที่รับแล้ว · ยอดรับจริงก่อนหักภาษี/ค่าธรรมเนียม เทียบกับยอดที่คาด" tone={diff < 0 ? 'danger' : diff > 0 ? 'success' : undefined} />
          <IvStat label="ยังค้างรับ" value={m0(T.out) + ' บาท'} sub="งวดที่ยังไม่บันทึกรับ" tone={T.out ? 'warning' : undefined} />
        </div>

        <div className="search-card dat-section" style={{ marginTop: 12 }}>
          {SecHead ? <SecHead bar icon="report" title={title} /> : <div className="section-head"><span className="head-bar" /><h3>{title}</h3></div>}
          <div className="table-wrap" style={{ margin: '12px 16px 16px' }}><div className="table-scroll">
            {f.view === 'summary' ? (
              <table className="tbl cc-ledger-tbl" style={{ minWidth: 1060 }}>
                <thead><tr>
                  <th style={{ minWidth: 220 }}>หลักทรัพย์</th>
                  <th style={{ width: 90 }}>ประเภท</th>
                  <th style={{ width: 130 }}>แหล่งเงิน</th>
                  <th className="right" style={{ width: 60 }}>งวด</th>
                  <th className="right" style={{ width: 120 }}>คาดว่าจะรับ</th>
                  <th className="right" style={{ width: 120 }}>รับจริง</th>
                  <th className="right" style={{ width: 130 }}>ภาษี + ค่าธรรมเนียม</th>
                  <th className="right" style={{ width: 120 }}>สุทธิ</th>
                  <th className="right" style={{ width: 120 }}>ค้างรับ</th>
                </tr></thead>
                <tbody>
                  {groups.length === 0 && <tr><td colSpan="9" className="empty-state" style={{ padding: 28 }}>— ไม่มีผลตอบแทนในช่วงที่เลือก —</td></tr>}
                  {groups.map(g => (
                    <tr key={g.invId}>
                      <td><div className="lt-row-name">{g.p.securityName || g.invId}</div><div className="lt-row-note muted mono">{g.invId}</div></td>
                      <td>{g.p.assetTypeCode ? <IvAssetBadge code={g.p.assetTypeCode} showName={false} /> : '—'}</td>
                      <td>{g.p.fundTag ? <IvFundChip tag={g.p.fundTag} /> : '—'}</td>
                      <td className="right mono">{g.n}</td>
                      <td className="right mono">{m0(g.expect)}</td>
                      <td className="right mono">{g.actual ? m0(g.actual) : '—'}</td>
                      <td className="right mono">{g.ded ? m0(g.ded) : '—'}</td>
                      <td className="right mono"><b>{g.net ? m0(g.net) : '—'}</b></td>
                      <td className="right mono">{g.out ? m0(g.out) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
                {groups.length > 0 && (
                  <tfoot><tr>
                    <td colSpan="3" className="right">รวม {groups.length} หลักทรัพย์</td>
                    <td className="right mono">{T.n}</td>
                    <td className="right mono"><b>{m0(T.expect)}</b></td>
                    <td className="right mono"><b>{m0(T.actual)}</b></td>
                    <td className="right mono"><b>{m0(T.ded)}</b></td>
                    <td className="right mono"><b>{m0(T.net)}</b></td>
                    <td className="right mono"><b>{m0(T.out)}</b></td>
                  </tr></tfoot>
                )}
              </table>
            ) : (
              <table className="tbl cc-ledger-tbl" style={{ minWidth: 1120 }}>
                <thead><tr>
                  <th style={{ width: 120 }}>เลขที่งวด</th>
                  <th style={{ minWidth: 200 }}>หลักทรัพย์</th>
                  <th style={{ width: 90 }}>ประเภท</th>
                  <th className="center" style={{ width: 110 }}>วันครบกำหนด</th>
                  <th className="center" style={{ width: 110 }}>วันที่รับ</th>
                  <th className="right" style={{ width: 115 }}>คาดว่าจะรับ</th>
                  <th className="right" style={{ width: 115 }}>รับจริง</th>
                  <th className="right" style={{ width: 120 }}>ภาษี + ค่าธรรมเนียม</th>
                  <th className="right" style={{ width: 115 }}>สุทธิ</th>
                  <th className="center" style={{ width: 96 }}>สถานะ</th>
                </tr></thead>
                <tbody>
                  {rows.length === 0 && <tr><td colSpan="10" className="empty-state" style={{ padding: 28 }}>— ไม่มีผลตอบแทนในช่วงที่เลือก —</td></tr>}
                  {rows.map(r => {
                    const p = window.ivPortById(r.invId) || {};
                    const st = stTxt(r);
                    return (
                      <tr key={r.id}>
                        <td className="mono">{r.id}</td>
                        <td><div className="lt-row-name">{p.securityName || r.invId}</div><div className="lt-row-note muted mono">{r.invId}</div></td>
                        <td>{r.type}</td>
                        <td className="center mono" style={{ fontSize: 12 }}>{fmt.date(r.dueDate)}</td>
                        <td className="center mono" style={{ fontSize: 12 }}>{r.receivedDate ? fmt.date(r.receivedDate) : '—'}</td>
                        <td className="right mono">{m0(r.expect)}</td>
                        <td className="right mono">{recvd(r) ? m0(r.actual) : '—'}</td>
                        <td className="right mono">{recvd(r) && (Number(r.wht || 0) + Number(r.fee || 0)) ? m0(Number(r.wht || 0) + Number(r.fee || 0)) : '—'}</td>
                        <td className="right mono"><b>{recvd(r) ? m0(r.net) : '—'}</b></td>
                        <td className="center"><span className={'pill ' + (st === 'รับแล้ว' ? 'ok' : st === 'เกินกำหนด' ? 'bad' : 'warn')}>{st}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
                {rows.length > 0 && (
                  <tfoot><tr>
                    <td colSpan="5" className="right">รวม {rows.length} งวด</td>
                    <td className="right mono"><b>{m0(T.expect)}</b></td>
                    <td className="right mono"><b>{m0(T.actual)}</b></td>
                    <td className="right mono"><b>{m0(T.ded)}</b></td>
                    <td className="right mono"><b>{m0(T.net)}</b></td>
                    <td />
                  </tr></tfoot>
                )}
              </table>
            )}
          </div></div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { rcReverseReceive, rcReverseBlocked, ReceiveReturnPage, InvestReturnReportPage, ReceiveModal, rcDoReceive, IvRecvMethodFields, IV_RECV_METHODS, ivRecvDebitAcct, ivRecvRefText, ivRecvDefaults, ivRecvValid });
