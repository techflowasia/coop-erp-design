// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › งานหลัก — หน้ารวมรออนุมัติ (ทุกชนิด)
//  ชนิดคำขอ: ลงทุนใหม่ (INVEST) · ยกเลิก (CANCEL) · ขาย/เคลื่อนไหว (MOVEMENT) · กลับรายการ (REVERSAL)
//  ไฟล์นี้ยังเป็นที่รวม helper ที่หน้า 443–446 ใช้ร่วมกัน (ตัวแปรขึ้นต้น iva… / Iva…)
//  ข้อมูลตัวอย่างเป็นข้อมูลสมมติ · เก็บใน localStorage: invest_approvals · invest_history · invest_movements
// ════════════════════════════════════════════════════════════════════

// ─── ชนิดคำขออนุมัติ ──────────────────────────────────────────────────
const IVA_TYPES = {
  INVEST:   { l: 'ลงทุนใหม่',          pill: 'info' },
  CANCEL:   { l: 'ยกเลิกรายการ',       pill: 'bad' },
  MOVEMENT: { l: 'ขาย / เคลื่อนไหว',   pill: 'warn' },
  REVERSAL: { l: 'กลับรายการ',         pill: 'neutral' },
};
const IVA_TYPE_ORDER = ['INVEST', 'CANCEL', 'MOVEMENT', 'REVERSAL'];

// ─── ชนิดการกระทำในประวัติ (ตรงกับค่าของประวัติการทำรายการใน DB) ──────
const IVA_ACTIONS = {
  CREATE: 'สร้างรายการ', EDIT: 'แก้ไขรายการ', SUBMIT: 'ส่งอนุมัติ', APPROVE: 'อนุมัติ', REJECT: 'ไม่อนุมัติ',
  CANCEL: 'ยกเลิกรายการ', RECEIVE: 'บันทึกรับผลตอบแทน', MOVEMENT: 'ไถ่ถอน / ขาย / ฝากต่อ / ปิดบัญชี',
  PRICE: 'ราคาตลาด', LIMITSET: 'ตั้งวงเงิน', LIMITEDIT: 'แก้วงเงิน', LIMITCLOSE: 'ปิดปีวงเงิน',
  IMPORT: 'นำเข้าจาก Excel', REVERSE: 'กลับรายการ', IMPORTCANCEL: 'ยกเลิกรอบนำเข้า',
  REOPEN: 'เปิดกลับมาแก้ไข', RETRACT: 'ถอนคำขอ',
};
const IVA_ACTION_PILL = { CREATE: 'info', EDIT: 'warn', SUBMIT: 'info', APPROVE: 'ok', REJECT: 'bad', CANCEL: 'bad', RECEIVE: 'ok', MOVEMENT: 'warn', REVERSE: 'bad', RETRACT: 'neutral' };

// ─── สถานะรายการลงทุน (ใช้ในหน้ากลุ่มนี้ — รวม "ไม่อนุมัติ" และ "ยกเลิก") ──
const IVA_STATUS = {
  draft: { l: 'ร่าง', pill: 'neutral' }, pending: { l: 'รออนุมัติ', pill: 'warn' }, rejected: { l: 'ไม่อนุมัติ', pill: 'bad' },
  approved: { l: 'อนุมัติแล้ว', pill: 'info' }, active: { l: 'ถือครอง', pill: 'ok' }, matured: { l: 'ครบกำหนด', pill: 'neutral' },
  sold: { l: 'ขายแล้ว', pill: 'bad' }, cancelled: { l: 'ยกเลิก', pill: 'bad' },
};
function IvaStatusPill({ status }) {
  const s = IVA_STATUS[status] || { l: status || '—', pill: 'neutral' };
  return <span className={'pill ' + s.pill}>{s.l}</span>;
}

// ─── ช่วยโหลด/บันทึก localStorage ─────────────────────────────────────
const ivaLoad = (key, seedFn) => {
  try { const s = localStorage.getItem(key); if (s) return JSON.parse(s); } catch (e) {}
  const seed = seedFn ? seedFn() : [];
  try { localStorage.setItem(key, JSON.stringify(seed)); } catch (e) {}
  return seed;
};
const ivaSave = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} };
const ivaStamp = () => ivToday() + ' ' + new Date().toTimeString().slice(0, 5);
const ivaMoney = (n, d = 2) => fmt.money(Number(n || 0), d === 0 ? 2 : d);   // เงินบาทแสดงทศนิยม 2 หลักเสมอ (FND-4892)
const ivaUser = () => (window.IV_USER || 'เจ้าหน้าที่ลงทุน');
const ivaNextNo = (prefix, list) => {
  const nums = list.filter(x => String(x.id).startsWith(prefix)).map(x => parseInt(String(x.id).split('-').pop(), 10) || 0);
  return prefix + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(4, '0');
};

// ─── ประวัติการทำรายการ (หน้า 445 อ่านจากที่นี่) ──────────────────────
const ivaHistSeed = () => ([
  { id: 'H-2569-0001', action: 'CREATE', invId: 'INV-2569-0012', summary: 'บันทึกรายการลงทุนใหม่ พันธบัตรรัฐบาล LB29DA', reason: '', by: 'ประภาส ทองสุข', at: '2026-05-16 09:12', changes: [] },
  { id: 'H-2569-0002', action: 'SUBMIT', invId: 'INV-2569-0012', summary: 'ส่งอนุมัติรายการลงทุน', reason: '', by: 'ประภาส ทองสุข', at: '2026-05-16 09:20', changes: [] },
  { id: 'H-2569-0003', action: 'APPROVE', invId: 'INV-2569-0012', summary: 'อนุมัติรายการลงทุน (คณะกรรมการดำเนินการ มติ 9/2569)', reason: '', by: 'สมชาย ใจดี (ตัวอย่าง)', at: '2026-05-17 14:05', changes: [] },
  { id: 'H-2569-0004', action: 'EDIT', invId: 'INV-2569-0012', summary: 'แก้ไขอัตราดอกเบี้ยและผู้รับผิดชอบ', reason: 'แก้ตามใบยืนยันการซื้อจากธนาคาร', by: 'จันทร์เพ็ญ มาลี', at: '2026-05-20 10:31',
    changes: [{ field: 'อัตราดอกเบี้ย', before: '3.20%', after: '3.25%' }, { field: 'ผู้รับผิดชอบ', before: 'จันทร์เพ็ญ มาลี', after: 'ประภาส ทองสุข' }] },
  { id: 'H-2569-0005', action: 'RECEIVE', invId: 'INV-2569-0011', summary: 'บันทึกรับดอกเบี้ย งวดวันที่ 02/11/2568', reason: '', by: 'จันทร์เพ็ญ มาลี', at: '2025-11-03 11:00', changes: [] },
  { id: 'H-2569-0006', action: 'CANCEL', invId: 'INV-2569-0003', summary: 'ยกเลิกรายการ (ผู้บันทึกยกเลิกเอง — ร่าง)', reason: 'บันทึกซ้ำ', by: 'ประภาส ทองสุข', at: '2026-03-02 15:42', changes: [] },
]);
const ivaLoadHist = () => ivaLoad('invest_history', ivaHistSeed);
// entry: { action, invId, refNo, summary, reason, changes:[{field,before,after}] }
const ivaLog = (entry) => {
  const list = ivaLoadHist();
  const row = { id: ivaNextNo('H-2569-', list), by: ivaUser(), at: ivaStamp(), reason: '', changes: [], ...entry };
  ivaSave('invest_history', [row, ...list]);
  return row;
};

// ─── คำขออนุมัติ (ไม่รวม "ลงทุนใหม่ที่รออนุมัติ" ซึ่งดึงจากทะเบียนพอร์ตโดยตรง) ──
const ivaApvSeed = () => {
  const rets = (window.ivLoadReturns ? window.ivLoadReturns() : []).filter(r => r.status === 'received');
  const out = [
    { id: 'APV-2569-0001', type: 'CANCEL', invId: 'INV-2569-0009', title: 'ยกเลิกรายการ พันธบัตร กฟผ. EGAT296A', amount: 25050000,
      submittedBy: 'ประภาส ทองสุข', submittedAt: '2026-06-12 10:15', result: 'PENDING', reason: 'ผู้ออกเปลี่ยนเงื่อนไขก่อนวันส่งมอบ ยังไม่มีงวดรับผลตอบแทน (ข้อมูลตัวอย่าง)', payload: {} },
    { id: 'APV-2569-0002', type: 'MOVEMENT', invId: 'INV-2569-0007', title: 'ขายบางส่วน หุ้นสามัญ ปตท. (PTT) 100,000 หุ้น', amount: 3600000,
      submittedBy: 'จันทร์เพ็ญ มาลี', submittedAt: '2026-06-13 13:40', result: 'PENDING', reason: 'ปรับสัดส่วนพอร์ตตามมติคณะกรรมการ (ข้อมูลตัวอย่าง)', payload: { kind: 'SELLPARTIAL', full: false, units: 100000 } },
  ];
  if (rets[0]) out.push({ id: 'APV-2569-0003', type: 'REVERSAL', invId: rets[0].invId, title: 'กลับรายการรับผลตอบแทน ' + rets[0].id, amount: rets[0].actual || rets[0].expect,
    submittedBy: 'จันทร์เพ็ญ มาลี', submittedAt: '2026-06-13 16:02', result: 'PENDING', reason: 'บันทึกรับผิดงวด (ข้อมูลตัวอย่าง)', payload: { kind: 'RETURN', returnId: rets[0].id } });
  return out;
};
const ivaLoadApv = () => ivaLoad('invest_approvals', ivaApvSeed);
const ivaSaveApv = (l) => ivaSave('invest_approvals', l);
// สร้างคำขอใหม่ (ใช้จากหน้า 443/444/446) — คำขอรออนุมัติของเรื่องเดียวกันมีได้ 1 รายการ
const ivaSubmitApv = (req) => {
  const list = ivaLoadApv();
  const dup = list.find(a => a.result === 'PENDING' && a.type === req.type && a.invId === req.invId && (a.payload || {}).returnId === (req.payload || {}).returnId && (a.payload || {}).kind === (req.payload || {}).kind);
  if (dup) return { ok: false, dup };
  const row = { id: ivaNextNo('APV-2569-', list), submittedBy: ivaUser(), submittedAt: ivaStamp(), result: 'PENDING', payload: {}, ...req };
  ivaSaveApv([row, ...list]);
  return { ok: true, row };
};

// ─── คำขอของรายการสหกรณ์อื่น (รอบ 6 · FND-4859/4860/4863/4864/4866) ─────────────
//  payload.src: COOPLOAN เงินให้สหกรณ์อื่นกู้ · COOPDEP เงินฝากสหกรณ์อื่น · COOPSHARE หุ้นสหกรณ์อื่น · LOANPAY ใบเสร็จรับชำระเงินให้กู้
//  คำขอยังไม่มีผลกับรายการจนกว่าจะอนุมัติ — อนุมัติแล้วจึงปรับสถานะ/บันทึกรายการเคลื่อนไหว/ยกเลิกใบเสร็จ
const IVA_COOP_KEY = { COOPLOAN: 'invest_coop_loans', COOPDEP: 'invest_coop_deposits', COOPSHARE: 'invest_coop_shares', LOANPAY: 'invest_coop_loan_payments' };
function ivaApplyCoop(a, approve, v, authText) {
  const pl = a.payload || {};
  const key = IVA_COOP_KEY[pl.src];
  const list = ivaLoad(key, () => []);
  const upd = (match, fn) => ivaSave(key, list.map(r => match(r) ? fn(r) : r));
  const byNo = (r) => r.investmentNo === a.invId;
  const future = (d) => d && d > ivToday();
  if (pl.src === 'LOANPAY') {
    upd(r => r.paymentNo === pl.paymentNo, r => approve
      ? { ...r, status: 'REVERSED', revAt: v.decidedAt, revBy: a.submittedBy, revReason: a.reason, revApprover: v.approver, revPending: false }
      : { ...r, revPending: false });
    if (approve) {   // งวดที่ถูกยกเว้นดอกเบี้ยเพราะปิดหนี้ก่อนกำหนดกลับเป็นเรียกเก็บตามเดิม
      const loans = ivaLoad(IVA_COOP_KEY.COOPLOAN, () => []);
      const payRec = list.find(r => r.paymentNo === pl.paymentNo) || {};   // รอบ 10: รับล่วงหน้าที่ปรับตารางที่เหลือ — ยกเลิกใบเสร็จแล้วคืนตารางและจำนวนงวดเดิม
      ivaSave(IVA_COOP_KEY.COOPLOAN, loans.map(l => l.investmentNo !== a.invId ? l : payRec.schedBefore
        ? { ...l, schedule: payRec.schedBefore, installmentCount: payRec.countBefore || l.installmentCount }
        : { ...l, schedule: (l.schedule || []).map(r => r.waivedBy === pl.paymentNo ? { ...r, waived: false, waivedBy: undefined } : r) }));
    }
    return approve ? 'อนุมัติยกเลิกใบเสร็จแล้ว — งวดกลับเป็นยอดก่อนรับ' : 'ไม่อนุมัติการยกเลิกใบเสร็จ — ใบเสร็จยังมีผลเหมือนเดิม';
  }
  if (a.type === 'INVEST') {
    const inv = list.find(byNo) || {};
    upd(byNo, r => approve
      ? { ...r, invStatus: future(inv.investDate || inv.startDate) ? 'approved' : 'active', approver: v.approver, approvedAt: v.decidedAt, approvalRef: authText,
          overLimitReason: v.overReason || '', rejectReason: '' }
      : { ...r, invStatus: 'rejected', approver: v.approver, approvedAt: v.decidedAt, rejectReason: v.reason });
    return approve ? 'อนุมัติรายการ ' + a.invId + ' แล้ว' : 'ไม่อนุมัติรายการ ' + a.invId + ' แล้ว';
  }
  if (a.type === 'CANCEL') {
    // ยกเลิกสัญญาเงินให้สหกรณ์อื่นกู้ (DEC-848 (1)): อนุมัติแล้วสัญญาเป็น "ยกเลิกสัญญา" และรายการลงทุนเป็น "ยกเลิก" ในขั้นเดียวกัน (รอบ 7 · FND-4899)
    const isContract = pl.kind === 'CANCELCONTRACT';
    upd(byNo, r => approve
      ? { ...r, cancelled: true, invStatus: 'cancelled', cnclBy: a.submittedBy, cnclAt: v.decidedAt, cnclReason: a.reason, cnclPending: false,
          ...(isContract ? { contractStatus: 'CANCELLED', changeLog: (r.changeLog || []).concat([{ at: ivToday(), by: a.submittedBy, what: 'ยกเลิกสัญญา (อนุมัติโดย ' + v.approver + ')', reason: a.reason }]) } : {}) }
      : { ...r, cnclPending: false });
    return approve ? (isContract ? 'อนุมัติยกเลิกสัญญาของ ' + a.invId + ' แล้ว — สัญญาและรายการลงทุนเป็น "ยกเลิก"' : 'อนุมัติยกเลิกรายการ ' + a.invId + ' แล้ว')
      : (isContract ? 'ไม่อนุมัติการยกเลิกสัญญา ' + a.invId + ' — สัญญาและรายการลงทุนคงสถานะเดิม' : 'ไม่อนุมัติการยกเลิก ' + a.invId + ' — รายการคงสถานะเดิม');
  }
  if (a.type === 'MOVEMENT' && pl.src === 'COOPSHARE') {
    // ขายหุ้น (ทั้งหมด/บางส่วน) และซื้อหุ้นเพิ่ม (BUYMORE) — บันทึกรายการเคลื่อนไหวเมื่ออนุมัติแล้วเท่านั้น (รอบ 7 · FND-4900)
    upd(byNo, r => approve
      ? { ...r, moves: (r.moves || []).concat([{ ...pl.move, approvedBy: v.approver, approvedAt: v.decidedAt }]), ...(pl.full ? { invStatus: 'sold' } : {}) }
      : r);
    const buy = pl.kind === 'BUYMORE';
    return approve ? (buy ? 'อนุมัติการซื้อหุ้นเพิ่มของ ' : 'อนุมัติการขายหุ้นของ ') + a.invId + ' แล้ว' : (buy ? 'ไม่อนุมัติการซื้อหุ้นเพิ่มของ ' : 'ไม่อนุมัติการขายหุ้นของ ') + a.invId;
  }
  if (a.type === 'REVERSAL' && pl.src === 'COOPSHARE') {
    // กลับรายการเคลื่อนไหวหุ้น (ยกเลิกรายการเคลื่อนไหวที่อนุมัติแล้ว) — ผ่านขั้นอนุมัติเหมือนกลับรายการอื่น (BR-INV-070 · รอบ 7 · FND-4900)
    upd(byNo, r => {
      const target = (r.moves || []).find(m => m.id === pl.moveId);
      const moves = (r.moves || []).map(m => m.id !== pl.moveId ? m
        : approve ? { ...m, cancelled: true, reason: a.reason, cancelledBy: v.approver, cancelledAt: v.decidedAt, cancelPending: false } : { ...m, cancelPending: false });
      if (!approve) return { ...r, moves };
      const next = { ...r, moves };
      //  DEC-852: กลับรายการใช้กับซื้อเพิ่ม/ขายเท่านั้น — ไม่ทำให้รายการหุ้นเป็น "ยกเลิก" (ยกเลิกรายการลงทุนใช้ขั้นยกเลิก)
      if (target && target.type === 'SELL' && r.invStatus === 'sold') next.invStatus = 'active';
      return next;
    });
    return approve ? 'อนุมัติกลับรายการเคลื่อนไหวหุ้นของ ' + a.invId + ' แล้ว — ยอดหุ้นคำนวณใหม่' : 'ไม่อนุมัติการกลับรายการเคลื่อนไหวหุ้นของ ' + a.invId + ' — คงผลเดิม';
  }
  return 'บันทึกผลการพิจารณาแล้ว';
}

// ─── ตรวจก่อนอนุมัติกลับรายการ (VAL-929 · ERR-842/870 · รอบ 7 · FND-4902/4900) ─────────────────────
//  กลับได้เฉพาะรายการล่าสุดก่อน — นับรวมการรับผลตอบแทนที่เกิดหลังธุรกรรมนั้นด้วย (ไม่นับใบรับที่ออกพร้อมการขาย/ไถ่ถอนเอง)
function ivaLaterReceipt(invId, date) {
  if (!date) return null;
  const rets = window.ivLoadReturns ? window.ivLoadReturns() : [];
  return rets.find(r => r.invId === invId && (r.status === 'received' || r.status === 'partial') && !r.viaSale && !r.viaRedeem && r.receivedDate && r.receivedDate > date) || null;
}
//  ฝากต่อ: รายการใหม่ต้องยังไม่มีการรับผลตอบแทนหรือเคลื่อนไหวต่อ จึงกลับรายการฝากต่อได้ — คืนข้อความเหตุผล (ว่าง = กลับได้)
function ivaNewInvBusy(newInvId) {
  if (!newInvId) return '';
  const rets = window.ivLoadReturns ? window.ivLoadReturns() : [];
  const rc = rets.find(x => x.invId === newInvId && x.status === 'received');
  if (rc) return 'รายการใหม่ ' + newInvId + ' มีการรับผลตอบแทนแล้ว (' + rc.id + ')';
  const sales = window.ivLoadSales ? window.ivLoadSales() : [];
  if (sales.some(s => s.invId === newInvId && s.status !== 'cancelled' && s.status !== 'REJECTED')) return 'รายการใหม่ ' + newInvId + ' มีการขายแล้ว';
  const mvs = ivaLoad('invest_movements', () => []);
  if (mvs.some(m => m.invId === newInvId && ['PENDING', 'COMPLETED'].includes(m.status))) return 'รายการใหม่ ' + newInvId + ' มีการฝากต่อ/ปิดบัญชีต่อแล้ว';
  return '';
}
function ivaReversalBlock(a) {
  const pl = (a && a.payload) || {};
  if (a && a.type === 'CANCEL' && pl.kind === 'CANCELCONTRACT') {   // รอบ 8 · FND-4910 (2): ตรวจซ้ำตอนอนุมัติยกเลิกสัญญา — รายการต้องยังไม่ถือครอง/ไม่มีการรับชำระ (VAL-928)
    const l = ivaLoad(IVA_COOP_KEY.COOPLOAN, () => []).find(r => r.investmentNo === a.invId);
    const paid = ivaLoad(IVA_COOP_KEY.LOANPAY, () => []).some(p => p.investmentNo === a.invId && p.status !== 'REVERSED');
    if (l && (['active', 'matured', 'sold'].includes(l.invStatus) || paid)) return 'อนุมัติยกเลิกสัญญาไม่ได้ — รายการลงทุนถือครองแล้ว (จ่ายเงินแล้ว/มีการรับชำระ) หลังส่งคำขอ · ให้ไม่อนุมัติคำขอนี้ แล้วใช้การรับชำระ/ปิดหนี้แทน';
    return '';
  }
  if (a && a.type === 'CANCEL' && pl.src === 'COOPSHARE') {   // รอบ 9 · FND-4912: ตรวจซ้ำตอนอนุมัติยกเลิกรายการหุ้น — ต้องไม่มีรายการเคลื่อนไหวอื่นหลังลงทุนครั้งแรก
    const h = ivaLoad(IVA_COOP_KEY.COOPSHARE, () => []).find(r => r.investmentNo === a.invId);
    if (h && (h.moves || []).some(m => !m.cancelled && m.type !== 'INITIAL')) return 'อนุมัติยกเลิกไม่ได้ — มีรายการเคลื่อนไหวหุ้นอื่นหลังการลงทุนครั้งแรก · ให้ไม่อนุมัติคำขอนี้ หรือกลับรายการเคลื่อนไหวเหล่านั้นก่อน';
    return '';
  }
  if (!a || a.type !== 'REVERSAL') return '';
  if (pl.src === 'COOPSHARE') {   // หุ้นสหกรณ์อื่น: ต้องเป็นรายการเคลื่อนไหวล่าสุดที่ยังมีผล
    const h = ivaLoad(IVA_COOP_KEY.COOPSHARE, () => []).find(r => r.investmentNo === a.invId);
    const ms = ((h && h.moves) || []);
    const i = ms.findIndex(m => m.id === pl.moveId);
    if (i < 0) return '';
    const t = ms[i];
    if (t.type === 'INITIAL') return 'กลับรายการทางนี้ไม่ได้ — รายการลงทุนครั้งแรกต้องใช้ “ขอยกเลิกรายการลงทุน” แทน';
    return ms.some((m, j) => !m.cancelled && j !== i && (m.date > t.date || (m.date === t.date && j > i))) ? 'กลับรายการไม่ได้ — ต้องกลับรายการเคลื่อนไหวที่ใหม่กว่าก่อน (กลับรายการล่าสุดก่อน)' : '';
  }
  if (pl.kind === 'RETURN') {   // รอบ 10 (CHG-121): งวดเงินต้นของรายการทยอยคืนต้น — กลับรายการล่าสุดก่อน · รายการต้องยังถือครองอยู่
    const rr = (window.ivLoadReturns ? window.ivLoadReturns() : []).find(r => r.id === pl.returnId);
    // รอบ 15 (FND-4939): ใบสำคัญรับผ่านรายการแล้ว → กลับรายการไม่ได้ · บล็อกก่อนบันทึกผลอนุมัติ (คำขอคงอยู่ในคิว) ใช้ตัวตรวจร่วมกับ rcReverseReceive (212)
    if (rr && window.rcReverseBlocked && window.rcReverseBlocked(rr)) return 'กลับรายการไม่ได้ — ใบสำคัญรับของงวด ' + rr.id + ' ผ่านรายการแล้ว · ให้ฝ่ายบัญชียกเลิกใบสำคัญก่อน แล้วจึงอนุมัติ (คำขอนี้ยังคงรออนุมัติ)';
    if (rr && rr.type === window.IV_PRIN) {
      const last = window.ivLastPrincipalReceived(rr.invId);
      if (!last || last.id !== rr.id) return 'กลับรายการไม่ได้ — ต้องกลับรายการงวดเงินต้นที่ใหม่กว่า' + (last ? ' (' + last.id + ')' : '') + ' ก่อน (กลับรายการล่าสุดก่อน)';
      const p0 = window.ivPortById ? window.ivPortById(rr.invId) : null;
      if (p0 && p0.status !== 'active') return 'กลับรายการงวดเงินต้นไม่ได้ — รายการลงทุนไม่ได้ถือครองอยู่ ต้องกลับรายการขาย/ไถ่ถอนก่อน';
      // รอบ 11 (DEC-859 · FND-4917): ต้องไม่มีใบรับผลตอบแทน (ดอกเบี้ยหรือเงินต้น) ของรายการเดียวกันที่ใหม่กว่า — ดอกเบี้ยช่วงหลังคิดจากต้นคงเหลือที่ลดแล้ว
      const lt = window.ivLaterReceiptAfter ? window.ivLaterReceiptAfter(rr.invId, rr) : null;
      if (lt) return 'กลับรายการไม่ได้ — มีใบรับ' + lt.type + ' ' + lt.id + ' (วันที่รับ ' + fmt.date(lt.receivedDate) + ') ที่บันทึกหลังใบนี้ ต้องยกเลิกใบนั้นก่อน (กลับรายการจากใบที่บันทึกทีหลังสุดไปก่อน เพราะดอกเบี้ยช่วงหลังคิดจากต้นคงเหลือที่ลดแล้ว)';
    }
    return '';
  }
  if (pl.kind !== 'MOVEMENT') return '';
  const mvs = ivaLoad('invest_movements', () => []);
  const sale = pl.txType === 'SALE' && window.ivLoadSales ? window.ivLoadSales().find(s => s.id === pl.refId) : null;
  const mv = ['ROLLOVER', 'CLOSE'].includes(pl.txType) ? mvs.find(m => m.id === pl.refId) : null;
  const date = sale ? sale.sellDate : mv ? mv.date : '';
  const later = ivaLaterReceipt(a.invId, date);
  if (later) return 'กลับรายการไม่ได้ — มีการรับผลตอบแทน ' + later.id + ' (รับเมื่อ ' + later.receivedDate + ') ที่เกิดหลังธุรกรรมนี้ ต้องกลับรายการรับผลตอบแทนนั้นก่อน (กลับรายการล่าสุดก่อน)';
  if (pl.txType === 'ROLLOVER' && mv) { const busy = ivaNewInvBusy(mv.newInvId); if (busy) return 'กลับรายการฝากต่อไม่ได้ — ' + busy + ' ต้องกลับรายการของรายการใหม่ก่อน'; }
  return '';
}

// ─── ช่องวันที่ ──────────────────────────────────────────────────────
function IvaDate({ value, onChange, min, max }) {
  const D = window.ThaiDateField;
  return D ? <D value={value} onChange={onChange} min={min} max={max} />
           : <input className="cfg-input" type="date" value={value || ''} min={min} max={max} onChange={(e) => onChange(e.target.value)} />;
}

// ─── หน้าต่างอนุมัติ / ไม่อนุมัติ (กติกาเดียวกับทะเบียนพอร์ต) ──────────
//  คณะกรรมการ → ครั้งที่ประชุม + วันที่ประชุม · ผู้รับมอบอำนาจ → เลือกชื่อ ·
//  ผู้อนุมัติ ≠ ผู้ส่ง · ไม่อนุมัติต้องมีเหตุผล
//  รอบ 6: ผู้อนุมัติ = ผู้ใช้ที่ล็อกอิน (อ่านอย่างเดียว) · วันเวลาอนุมัติ = เวลาระบบ (ไม่ให้กรอก/เลือก)
//  ผู้มีอำนาจ (ผู้รับมอบอำนาจ) อ่านจากเมนูผู้มีอำนาจอนุมัติ กรองตามประเภทสินทรัพย์/จำนวนเงินของรายการ
//  ไม่มีแถวที่ตรงเงื่อนไข ⇒ ให้คณะกรรมการดำเนินการอนุมัติ (ตัวเลือกผู้รับมอบอำนาจถูกปิด)
const IVA_AUTH_SAMPLE = [];
function ivaAuthorities(assetTypeCode, amount) {
  // อ่านแถวจากเมนูค่าคงที่ผู้มีอำนาจอนุมัติ (ช่อง: ประเภทสินทรัพย์ · วงเงินตั้งแต่/ถึง · ผู้อนุมัติ · บทบาทผู้รับมอบ)
  let l = [];
  try { l = JSON.parse(localStorage.getItem('invest_authority') || 'null') || []; } catch (e) { l = []; }
  const a = Number(amount || 0);
  const blank = (v) => v == null || v === '';
  return (l || []).filter(x => x.enabled !== false && !x.deleted && x.authType === 'DELEGATE')
    .filter(x => !x.assetType || !assetTypeCode || x.assetType === assetTypeCode)
    .filter(x => (blank(x.from) || a >= Number(x.from)) && (blank(x.to) || a <= Number(x.to)))
    .map(x => { const r = window.admRole ? window.admRole(x.role) : null; return { code: x.code, name: (r ? r.name : x.role) || x.name || x.code }; });
}
function IvaDecideModal({ title, subtitle, submitter, mode, hint, chk, assetTypeCode, amount, onClose, onDone }) {
  const AUTH = ivaAuthorities(assetTypeCode, amount);
  const approve = mode === 'approve';
  const approver = ivaUser();                       // ผู้ใช้ที่ล็อกอิน (อ่านอย่างเดียว)
  const [authType, setAuthType] = useState('BOARD');
  const [authCode, setAuthCode] = useState('');
  const [meetingNo, setMeetingNo] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  const [docNo, setDocNo] = useState('');
  const [reason, setReason] = useState('');
  const [overReason, setOverReason] = useState('');
  const [err, setErr] = useState('');
  const submit = () => {
    if (submitter && approver.trim() === submitter.trim()) return setErr('ผู้อนุมัติต้องไม่ใช่ผู้ส่งอนุมัติรายการนี้ (' + submitter + ')');
    if (approve && authType === 'BOARD' && (!meetingNo.trim() || !meetingDate)) return setErr('อนุมัติโดยคณะกรรมการ ต้องระบุครั้งที่ประชุม/มติ และวันที่ประชุม');
    if (approve && authType === 'DELEGATE' && !authCode) return setErr('กรุณาเลือกผู้รับมอบอำนาจ');
    if (!approve && !reason.trim()) return setErr('กรุณาระบุเหตุผลที่ไม่อนุมัติ');
    if (approve && chk && chk.over && !overReason.trim()) return setErr('รายการนี้เกินวงเงิน กรุณาระบุเหตุผลที่อนุมัติทั้งที่เกินวงเงิน');
    const a = AUTH.find(x => x.code === authCode);
    onDone({ authType, authCode, authName: a ? a.name : '', approver, meetingNo: meetingNo.trim(), meetingDate, docNo: docNo.trim(),
      decidedAt: ivToday(), decidedStamp: ivaStamp(), reason: reason.trim(),
      overReason: approve && chk && chk.over ? overReason.trim() : '', overs: approve && chk && chk.over ? chk.overs : [] });
  };
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={approve ? 'check' : 'close'} /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{approve ? 'อนุมัติ' : 'ไม่อนุมัติ'} · {title}</h2>
            <div className="muted" style={{ fontSize: 11 }}>{subtitle}</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <fieldset style={{ gridColumn: '1 / -1', border: 0, padding: 0, margin: 0 }}>
              <legend className="lt-modal-label">อนุมัติโดย <span className="cfg-required">*</span></legend>
              <label style={{ marginRight: 16 }}><input type="radio" name="iva-auth" checked={authType === 'BOARD'} onChange={() => { setAuthType('BOARD'); setErr(''); }} /> คณะกรรมการดำเนินการ</label>
              <label><input type="radio" name="iva-auth" checked={authType === 'DELEGATE'} disabled={AUTH.length === 0} onChange={() => { setAuthType('DELEGATE'); setErr(''); }} /> ผู้รับมอบอำนาจ</label>
              {AUTH.length === 0 && <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>ไม่มีผู้รับมอบอำนาจที่ตรงกับประเภทและจำนวนเงินของรายการนี้ — ต้องให้คณะกรรมการดำเนินการอนุมัติ</div>}
            </fieldset>
            {authType === 'DELEGATE' && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="lt-modal-label" htmlFor="iva-auth-code">ผู้รับมอบอำนาจ {approve && <span className="cfg-required">*</span>}</label>
                <select id="iva-auth-code" className="cfg-input" value={authCode} onChange={(e) => { setAuthCode(e.target.value); setErr(''); }}>
                  <option value="">— เลือกผู้รับมอบอำนาจ —</option>
                  {AUTH.map(a => <option key={a.code} value={a.code}>{a.name}</option>)}
                </select>
              </div>
            )}
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="lt-modal-label">ผู้อนุมัติ</label>
              <div className="cfg-input" style={{ display: 'flex', alignItems: 'center', background: '#f5f6f8' }}>{approver} <span className="muted" style={{ marginLeft: 8, fontSize: 11 }}>(ผู้ใช้ที่เข้าสู่ระบบ · วันเวลาอนุมัติบันทึกตามเวลาของระบบ)</span></div>
              <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>ผู้ส่งอนุมัติ: {submitter || '—'} (อนุมัติเรื่องที่ตนเองส่งไม่ได้)</div>
            </div>
            {authType === 'BOARD' && (<>
              <div>
                <label className="lt-modal-label" htmlFor="iva-meet">ครั้งที่ประชุม / มติที่ {approve && <span className="cfg-required">*</span>}</label>
                <input id="iva-meet" className="cfg-input" value={meetingNo} placeholder="เช่น 12/2569" onChange={(e) => { setMeetingNo(e.target.value); setErr(''); }} />
              </div>
              <div>
                <label className="lt-modal-label">วันที่ประชุม {approve && <span className="cfg-required">*</span>}</label>
                <IvaDate value={meetingDate} onChange={setMeetingDate} />
              </div>
            </>)}
            <div>
              <label className="lt-modal-label" htmlFor="iva-doc">เลขที่หนังสืออนุมัติ</label>
              <input id="iva-doc" className="cfg-input" value={docNo} onChange={(e) => setDocNo(e.target.value)} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="lt-modal-label" htmlFor="iva-reason">{approve ? 'หมายเหตุ' : 'เหตุผลที่ไม่อนุมัติ'} {!approve && <span className="cfg-required">*</span>}</label>
              <textarea id="iva-reason" className="cfg-input" rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} />
            </div>
            {approve && chk && chk.over && (
              <div style={{ gridColumn: '1 / -1' }}>
                <div className="ivl-result bad" role="alert" style={{ marginBottom: 8 }}><Icon name="info" size={16} />
                  <div><b>คำเตือน: รายการนี้เกินวงเงิน</b><div className="muted" style={{ fontSize: 11 }}>{chk.overs.map((s, i) => <div key={i}>{s}</div>)}</div></div>
                </div>
                <label className="lt-modal-label" htmlFor="iva-over">เหตุผลที่อนุมัติทั้งที่เกินวงเงิน <span className="cfg-required">*</span></label>
                <textarea id="iva-over" className="cfg-input" rows={2} value={overReason} onChange={(e) => { setOverReason(e.target.value); setErr(''); }} />
              </div>
            )}
            {approve && hint && <div className="muted" style={{ gridColumn: '1 / -1', fontSize: 11.5 }}>{hint}</div>}
          </div>
          {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ปิด</button>
            <button type="button" className={'btn ' + (approve ? 'primary' : 'danger')} style={{ flex: 1, justifyContent: 'center' }} onClick={submit}>
              <Icon name={approve ? 'check' : 'close'} /> {approve ? 'ยืนยันอนุมัติ' : 'ยืนยันไม่อนุมัติ'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── หน้าต่างขอเหตุผล (ใช้ยกเลิก/กลับรายการ/ถอนคำขอ) ───────────────────
function IvaReasonModal({ title, subtitle, label, confirmText, danger, extra, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 500 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="info" /></div>
          <div style={{ minWidth: 0 }}><h2>{title}</h2><div className="muted" style={{ fontSize: 11 }}>{subtitle}</div></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          {extra}
          <label className="lt-modal-label" htmlFor="iva-rs">{label || 'เหตุผล'} <span className="cfg-required">*</span></label>
          <textarea id="iva-rs" className="cfg-input" rows={4} value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} />
          {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ปิด</button>
            <button type="button" className={'btn ' + (danger ? 'danger' : 'primary')} style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => reason.trim() ? onDone(reason.trim()) : setErr('กรุณาระบุเหตุผล')}>{confirmText || 'ยืนยัน'}</button>
          </div>
        </div>
      </div>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
//  หน้ารวมรออนุมัติ
// ═════════════════════════════════════════════════════════════════════
function IvApprovalInboxPage({ onToast }) {
  const [port, setPort] = useState(window.ivLoadPort);
  const [apvs, setApvs] = useState(ivaLoadApv);
  const [tab, setTab] = useState('ALL');       // ALL | ชนิด
  const [view, setView] = useState('pending'); // pending | done
  const [q, setQ] = useState('');
  const [dlg, setDlg] = useState(null);         // { item, mode }
  const [loadErr] = useState(null);

  // แถวรออนุมัติ = ลงทุนใหม่จากทะเบียนพอร์ต (สถานะรออนุมัติ) + คำขอชนิดอื่น
  const pendingRows = [
    ...port.filter(p => p.status === 'pending').map(p => ({
      key: 'INVEST:' + p.id, type: 'INVEST', invId: p.id, ref: p.id,
      title: (p.prevInvId ? 'ฝากต่อ — ' : 'ลงทุนใหม่ — ') + p.securityName, amount: p.investAmount,
      submittedBy: p.submittedBy || p.createdBy || p.owner || '', submittedAt: p.submittedAt || p.investDate, reason: p.note || '', rec: p })),
    ...apvs.filter(a => a.result === 'PENDING').map(a => ({ key: a.id, type: a.type, invId: a.invId, ref: a.id, title: a.title, amount: a.amount,
      submittedBy: a.submittedBy, submittedAt: a.submittedAt, reason: a.reason, apv: a })),
  ];
  const doneRows = apvs.filter(a => a.result !== 'PENDING');
  const match = (r) => {
    if (tab !== 'ALL' && r.type !== tab) return false;
    if (!q.trim()) return true;
    const n = q.trim().toLowerCase();
    return (r.title || '').toLowerCase().includes(n) || (r.invId || '').toLowerCase().includes(n) || (r.submittedBy || '').toLowerCase().includes(n);
  };
  const cnt = (t) => pendingRows.filter(r => t === 'ALL' || r.type === t).length;
  const rows = (view === 'pending' ? pendingRows : doneRows.map(a => ({ ...a, key: a.id, ref: a.id, apv: a }))).filter(match);

  const persistApv = (next) => { setApvs(next); ivaSaveApv(next); };
  const persistPort = (next) => { setPort(next); window.ivSavePort(next); };

  // ─── ผลการตัดสิน ───
  const decide = (item, mode, v) => {
    const approve = mode === 'approve';
    if (approve && item.apv) { const blk = ivaReversalBlock(item.apv); if (blk) { onToast && onToast(blk); return; } }   // ตรวจลำดับ "ล่าสุดก่อน" ก่อนอนุมัติกลับรายการ (รอบ 7)
    const authText =v.authType === 'BOARD' ? 'คณะกรรมการดำเนินการ มติ ' + v.meetingNo : (v.authName || 'ผู้รับมอบอำนาจ');
    const stamp = { result: approve ? 'APPROVED' : 'REJECTED', decidedBy: v.approver, decidedAt: v.decidedAt, decidedStamp: v.decidedStamp, authType: v.authType, authName: v.authName,
      meetingNo: v.meetingNo, meetingDate: v.meetingDate, docNo: v.docNo, resultNote: v.reason,
      overLimitReason: v.overReason || '', overLimitWarn: v.overs || [] };
    let nextPort = port, msg = '';
    // รายการของสหกรณ์อื่น (เงินให้กู้ · เงินฝาก · หุ้น) และใบเสร็จรับชำระ — ผ่านคิวนี้เหมือนรายการอื่น
    if (item.apv && (item.apv.payload || {}).src) {
      const a = item.apv;
      persistApv(apvs.map(x => x.id === a.id ? { ...x, ...stamp } : x));
      msg = ivaApplyCoop(a, approve, v, authText);
      ivaLog({ action: approve ? (a.type === 'CANCEL' ? 'CANCEL' : a.type === 'REVERSAL' ? 'REVERSE' : a.type === 'MOVEMENT' ? 'MOVEMENT' : 'APPROVE') : 'REJECT', invId: a.invId, summary: (approve ? 'อนุมัติ' : 'ไม่อนุมัติ') + ' ' + a.title + ' (' + authText + ')', reason: approve ? '' : v.reason, by: v.approver });
      setDlg(null); onToast && onToast(msg);
      return;
    }
    const rec = port.find(p => p.id === item.invId);
    if (item.type === 'INVEST') {
      const future = rec.investDate && rec.investDate > ivToday();
      nextPort = port.map(p => {
        if (p.id === rec.id) return approve
          ? { ...p, status: future ? 'approved' : 'active', approver: v.approver, approvedAt: v.decidedAt,
              approvalRef: [authText, v.docNo].filter(Boolean).join(' · '), approvalAuthType: v.authType, approvalAuthCode: v.authCode, approveNote: v.reason, rejectReason: '',
              overLimitReason: v.overReason || '', overLimitWarn: v.overs || [] }
          : { ...p, status: 'rejected', approver: v.approver, approvedAt: v.decidedAt, approvalRef: v.docNo, rejectReason: v.reason };
        // ฝากต่อ: อนุมัติแล้วรายการเดิม → ครบกำหนด พร้อมกัน (ไม่อนุมัติ = รายการเดิมคงเดิมรอประมวลผลครบกำหนด)
        if (approve && rec.prevInvId && p.id === rec.prevInvId) return { ...p, status: 'matured' };
        return p;
      });
      if (rec.prevInvId) {
        const mv = ivaLoad('invest_movements', () => []);
        ivaSave('invest_movements', mv.map(m => m.newInvId === rec.id && m.status === 'PENDING' ? { ...m, status: approve ? 'COMPLETED' : 'REJECTED' } : m));
      }
      const newApv = { id: ivaNextNo('APV-2569-', apvs), type: 'INVEST', invId: rec.id, title: item.title, amount: rec.investAmount, submittedBy: item.submittedBy, submittedAt: item.submittedAt, reason: '', payload: {}, ...stamp };
      persistApv([newApv, ...apvs]);
      msg = approve ? `อนุมัติรายการ ${rec.id} แล้ว — ${future ? 'สถานะ "อนุมัติแล้ว" และเป็น "ถือครอง" เมื่อถึงวันที่ลงทุน' : 'สถานะ "ถือครอง"'}` : `ไม่อนุมัติรายการ ${rec.id} แล้ว`;
      ivaLog({ action: approve ? 'APPROVE' : 'REJECT', invId: rec.id, summary: (approve ? 'อนุมัติ' : 'ไม่อนุมัติ') + 'รายการลงทุนใหม่ (' + authText + ')', reason: approve ? '' : v.reason, by: v.approver,
        changes: [{ field: 'สถานะ', before: 'รออนุมัติ', after: approve ? (future ? 'อนุมัติแล้ว' : 'ถือครอง') : 'ไม่อนุมัติ' }] });
    } else {
      const a = item.apv;
      const next = apvs.map(x => x.id === a.id ? { ...x, ...stamp } : x);
      persistApv(next);
      if (item.type === 'CANCEL') {
        if (approve) nextPort = port.map(p => p.id === a.invId ? { ...p, status: 'cancelled', cnclBy: a.submittedBy, cnclAt: v.decidedAt, cnclReason: a.reason } : p);
        msg = approve ? `อนุมัติยกเลิกรายการ ${a.invId} แล้ว` : `ไม่อนุมัติการยกเลิกรายการ ${a.invId} — รายการคงสถานะเดิม`;
        ivaLog({ action: approve ? 'CANCEL' : 'REJECT', invId: a.invId, summary: (approve ? 'อนุมัติการยกเลิกรายการ' : 'ไม่อนุมัติการยกเลิกรายการ') + ' (' + authText + ')', reason: approve ? a.reason : v.reason, by: v.approver });
      } else if (item.type === 'MOVEMENT') {
        const k = (a.payload || {}).kind;
        // คำขอขายจากหน้า "ขายก่อนครบกำหนด": อนุมัติแล้วจึงบันทึกการขาย/ใบสำคัญรับ/ปิดสถานะ (รอบ 6 · FND-4859)
        if (approve && (a.payload || {}).sale && window.slApplySale) {
          window.slApplySale(port.find(p => p.id === a.invId), a.payload.sale, !!a.payload.full, v);
          nextPort = window.ivLoadPort();
        } else
        if (approve) nextPort = port.map(p => p.id !== a.invId ? p
          : (k === 'SELL' || (k === 'SELLPARTIAL' && (a.payload || {}).full)) ? { ...p, status: 'sold' }
          : k === 'CLOSEACCOUNT' ? { ...p, status: 'matured' } : p);
        if (approve && k === 'SELLPARTIAL' && !(a.payload || {}).full && !(a.payload || {}).sale) {
          // ขายบางส่วน: ลดเงินลงทุนตามสัดส่วนหน่วยที่ขาย (เฉพาะจำลองในต้นแบบ)
          nextPort = port.map(p => p.id !== a.invId ? p : (p.units ? { ...p, units: p.units - (a.payload.units || 0), investAmount: Math.round(p.investAmount * (1 - (a.payload.units || 0) / p.units) * 100) / 100, currentValue: Math.round((p.currentValue || 0) * (1 - (a.payload.units || 0) / p.units) * 100) / 100 } : p));
        }
        { const mv = ivaLoad('invest_movements', () => []);
          ivaSave('invest_movements', mv.map(m => m.apvId === a.id && m.status === 'PENDING' ? { ...m, status: approve ? 'COMPLETED' : 'REJECTED' } : m)); }
        msg = approve ? `อนุมัติรายการเคลื่อนไหวของ ${a.invId} แล้ว` : `ไม่อนุมัติรายการเคลื่อนไหวของ ${a.invId}`;
        ivaLog({ action: 'MOVEMENT', invId: a.invId, summary: (approve ? 'อนุมัติ' : 'ไม่อนุมัติ') + ' ' + a.title, reason: approve ? '' : v.reason, by: v.approver });
      } else if (item.type === 'REVERSAL') {
        const pl = a.payload || {};
        let revBlocked = false;
        if (approve && pl.kind === 'RETURN') {
          const rs = window.ivLoadReturns();
          // รอบ 14 (FND-4935): ใช้ตัวช่วยร่วมกับปุ่ม "ยกเลิกการรับ" (212) — ยกเลิกใบสำคัญรับทุกใบของงวด · คืนดอกเบี้ยค้างรับ · รีเซ็ตยอดสะสม · งวดเงินต้นคืนมูลค่าปัจจุบัน
          const rrv = rs.find(r => r.id === pl.returnId);
          if (rrv && window.rcReverseReceive) {
            const rv = window.rcReverseReceive(rrv, rs, { reversedBy: a.submittedBy, reversedAt: v.decidedAt, reverseReason: a.reason });
            revBlocked = !!rv.blocked;
            nextPort = window.ivLoadPort();   // ตัวช่วยปรับทะเบียนพอร์ต (ค้างรับ · มูลค่า) แล้ว — อ่านใหม่
          }
        }
        if (approve && pl.kind === 'MOVEMENT') {
          const stamp = { reversedBy: v.approver, reversedAt: v.decidedAt };
          if (pl.txType === 'SALE' && window.slReverseSale) {
            window.slReverseSale(pl.refId, v);          // คืนยอด/สถานะ แถวขายเป็น "ยกเลิก" — อ่านพอร์ตใหม่หลังบันทึก
            nextPort = window.ivLoadPort();
          } else if (pl.txType === 'ROLLOVER') {
            const mvs = ivaLoad('invest_movements', () => []);
            const mv = mvs.find(m => m.id === pl.refId);
            ivaSave('invest_movements', mvs.map(m => m.id === pl.refId ? { ...m, status: 'CANCELLED', ...stamp, cnclReason: a.reason } : m));
            nextPort = port.map(p => p.id === a.invId ? { ...p, status: 'active' }
              : (mv && p.id === mv.newInvId) ? { ...p, status: 'cancelled', cnclBy: v.approver, cnclAt: v.decidedAt, cnclReason: 'กลับรายการฝากต่อ: ' + a.reason } : p);
          } else if (pl.txType === 'CLOSE') {
            const mvs = ivaLoad('invest_movements', () => []);
            ivaSave('invest_movements', mvs.map(m => m.id === pl.refId ? { ...m, status: 'CANCELLED', ...stamp, cnclReason: a.reason } : m));
            nextPort = port.map(p => p.id === a.invId ? { ...p, status: 'active' } : p);
          } else { nextPort = port.map(p => p.id === a.invId ? { ...p, status: 'active' } : p); if (window.ivReopenRedeemPrincipal) window.ivReopenRedeemPrincipal(a.invId); }   // รอบ 10: กลับรายการไถ่ถอน → งวดเงินต้นที่ปิดพร้อมไถ่ถอนกลับเป็นรอรับ
        }
        msg = revBlocked ? 'ใบสำคัญรับผ่านรายการแล้ว — ต้องให้ฝ่ายบัญชียกเลิกก่อน จึงยังไม่ได้กลับรายการ งวดคงสถานะเดิม'
          : approve ? `อนุมัติกลับรายการแล้ว — ${pl.kind === 'RETURN' ? 'งวดกลับเป็น "รอรับ" · ยกเลิกใบสำคัญรับและคืนดอกเบี้ยค้างรับแล้ว' : 'รายการกลับเป็น "ถือครอง"'}` : 'ไม่อนุมัติการกลับรายการ — คงผลเดิม';
        ivaLog({ action: approve ? 'REVERSE' : 'REJECT', invId: a.invId, refNo: pl.returnId || '', summary: (approve ? 'อนุมัติกลับรายการ: ' : 'ไม่อนุมัติกลับรายการ: ') + a.title, reason: approve ? a.reason : v.reason, by: v.approver });
      }
    }
    if (nextPort !== port) persistPort(nextPort);
    setDlg(null);
    onToast && onToast(msg);
  };

  const withdraw = (a, reason) => {
    persistApv(apvs.map(x => x.id === a.id ? { ...x, result: 'WITHDRAWN', decidedBy: a.submittedBy, decidedAt: ivToday(), resultNote: reason } : x));
    // ถอนคำขอของรายการสหกรณ์อื่น: ล้างป้าย "รออนุมัติยกเลิก/กลับรายการ" บนรายการ (รอบ 7)
    { const pl = a.payload || {}, key = IVA_COOP_KEY[pl.src];
      if (key) ivaSave(key, ivaLoad(key, () => []).map(r => pl.src === 'LOANPAY' ? (r.paymentNo === pl.paymentNo ? { ...r, revPending: false } : r)
        : r.investmentNo !== a.invId ? r : { ...r, cnclPending: false, ...(r.moves ? { moves: r.moves.map(m => ({ ...m, cancelPending: false })) } : {}) })); }
    ivaLog({ action: 'RETRACT', invId: a.invId, summary: 'ถอนคำขอ: ' + a.title, reason });
    setDlg(null); onToast && onToast('ถอนคำขอ ' + a.id + ' แล้ว');
  };

  const dlgItem = dlg && dlg.item;
  const kpi = IVA_TYPE_ORDER.map(t => ({ t, n: cnt(t) }));

  return (
    <div data-screen-label="หน้ารวมรออนุมัติ">
      <div className="page-actions dep-open-sticky">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>รออนุมัติ</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>รวมรายการรออนุมัติทุกชนิดของงานลงทุน — ลงทุนใหม่ · ยกเลิก · ขาย/เคลื่อนไหว · กลับรายการ</div>
        </div>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" onClick={() => onToast && onToast('ส่งออกรายการรออนุมัติเป็น Excel แล้ว')}><Icon name="download" /> Excel</button>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginTop: 0 }}>
        <IvStat label="รออนุมัติทั้งหมด" value={cnt('ALL') + ' รายการ'} sub="ทุกชนิด" accent />
        {kpi.map(k => <IvStat key={k.t} label={IVA_TYPES[k.t].l} value={k.n + ' รายการ'} tone={k.n ? 'warning' : undefined} />)}
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="dep-input" style={{ flex: '1 1 320px', minWidth: 300, height: 32, boxSizing: 'border-box', background: '#fff', borderRadius: 2 }}>
            <Icon name="search" size={14} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาเลขที่รายการ / ชื่อเรื่อง / ผู้ส่ง…" />
          </div>
          <div className="pc-tabs" style={{ margin: 0 }}>
            <button className={'pc-tab' + (view === 'pending' ? ' active' : '')} onClick={() => setView('pending')}>รออนุมัติ <span className="pc-tab-count">{pendingRows.length}</span></button>
            <button className={'pc-tab' + (view === 'done' ? ' active' : '')} onClick={() => setView('done')}>พิจารณาแล้ว <span className="pc-tab-count">{doneRows.length}</span></button>
          </div>
        </div>
        <div className="pc-tabs" style={{ margin: '12px 0' }}>
          <button className={'pc-tab' + (tab === 'ALL' ? ' active' : '')} onClick={() => setTab('ALL')}>ทุกชนิด</button>
          {IVA_TYPE_ORDER.map(t => (
            <button key={t} className={'pc-tab' + (tab === t ? ' active' : '')} onClick={() => setTab(t)}>{IVA_TYPES[t].l}{view === 'pending' && <span className="pc-tab-count">{cnt(t)}</span>}</button>
          ))}
        </div>

        {loadErr && <div className="dep-error"><Icon name="info" size={13} /> {loadErr}</div>}
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1020 }}>
            <thead><tr>
              <th className="center" style={{ width: 44 }}>ลำดับ</th>
              <th style={{ width: 120 }}>ชนิด</th>
              <th style={{ minWidth: 230 }}>เรื่อง / รายการลงทุน</th>
              <th className="right" style={{ width: 120 }}>จำนวนเงิน (บาท)</th>
              <th style={{ width: 150 }}>ผู้ส่ง</th>
              <th style={{ width: 120 }}>วันที่ส่ง</th>
              <th style={{ minWidth: 180 }}>เหตุผล / หมายเหตุ</th>
              {view === 'done' && <th className="center" style={{ width: 100 }}>ผลพิจารณา</th>}
              <th className="center" style={{ width: view === 'pending' ? 210 : 140 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={view === 'done' ? 9 : 8} className="center muted" style={{ padding: 32 }}>
                {view === 'pending' ? 'ไม่มีรายการรออนุมัติ' : 'ยังไม่มีรายการที่พิจารณาแล้ว'}</td></tr>}
              {rows.map((r, i) => (
                <tr key={r.key}>
                  <td className="center mono">{i + 1}</td>
                  <td><span className={'pill ' + IVA_TYPES[r.type].pill}>{IVA_TYPES[r.type].l}</span></td>
                  <td><div className="lt-row-name">{r.title}</div><div className="lt-row-note muted mono">{r.invId}{r.ref && r.ref !== r.invId ? ' · ' + r.ref : ''}</div></td>
                  <td className="right mono">{r.amount != null ? ivaMoney(r.amount, 2) : '—'}</td>
                  <td>{r.submittedBy || '—'}</td>
                  <td className="mono" style={{ fontSize: 11 }}>{r.submittedAt || '—'}</td>
                  <td style={{ fontSize: 12 }}>{view === 'done' && r.resultNote ? <><span className="muted">พิจารณา: </span>{r.resultNote}</> : (r.reason || <span className="muted">—</span>)}
                    {view === 'done' && r.decidedBy && <div className="muted" style={{ fontSize: 11 }}>โดย {r.decidedBy} · {fmt.date(r.decidedAt)}</div>}</td>
                  {view === 'done' && <td className="center"><span className={'pill ' + (r.result === 'APPROVED' ? 'ok' : r.result === 'REJECTED' ? 'bad' : 'neutral')}>
                    {r.result === 'APPROVED' ? 'อนุมัติ' : r.result === 'REJECTED' ? 'ไม่อนุมัติ' : 'ถอนคำขอ'}</span></td>}
                  <td className="center">
                    {view === 'pending' ? (
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button className="btn sm danger" onClick={() => setDlg({ item: r, mode: 'reject' })}><Icon name="close" size={13} /> ไม่อนุมัติ</button>
                        <button className="btn sm primary" onClick={() => setDlg({ item: r, mode: 'approve' })}><Icon name="check" size={13} /> อนุมัติ</button>
                        {r.apv && r.apv.submittedBy === ivaUser() && <button className="btn sm" title="ผู้ส่งถอนคำขอของตน" onClick={() => setDlg({ item: r, mode: 'withdraw' })}>ถอน</button>}
                      </div>
                    ) : <span className="muted" style={{ fontSize: 11 }}>{r.meetingNo ? 'มติ ' + r.meetingNo : r.authName || ''}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> ผู้อนุมัติต้องไม่ใช่ผู้ส่งเรื่อง · ไม่อนุมัติต้องระบุเหตุผล · ลงทุนใหม่ที่วันที่ลงทุนยังไม่ถึงจะเป็น "อนุมัติแล้ว" และเปลี่ยนเป็น "ถือครอง" เมื่อถึงวัน</div>

      {dlg && dlg.mode !== 'withdraw' && (
        <IvaDecideModal mode={dlg.mode} title={IVA_TYPES[dlgItem.type].l}
          chk={(dlgItem.type === 'INVEST' || (dlgItem.apv && (dlgItem.apv.payload || {}).kind === 'BUYMORE')) ? (dlgItem.rec
            ? window.ivLimitCheck({ assetTypeCode: dlgItem.rec.assetTypeCode, fundTag: dlgItem.rec.fundTag, fundTagCode: dlgItem.rec.fundTagCode, investDate: dlgItem.rec.investDate,
                amount: dlgItem.rec.prevInvId ? Math.max(0, Number(dlgItem.rec.investAmount || 0) - Number((port.find(x => x.id === dlgItem.rec.prevInvId) || {}).investAmount || 0)) : dlgItem.rec.investAmount, selfId: dlgItem.rec.id })
            : (dlgItem.apv && (dlgItem.apv.payload || {}).limitQ ? window.ivLimitCheck({ ...dlgItem.apv.payload.limitQ, skipApvId: dlgItem.apv.id, selfId: dlgItem.apv.payload.noSelf ? undefined : dlgItem.invId }) : null)) : null}
          assetTypeCode={dlgItem.rec ? dlgItem.rec.assetTypeCode : ((dlgItem.apv && (dlgItem.apv.payload || {}).assetTypeCode) || undefined)} amount={dlgItem.amount} subtitle={dlgItem.invId + ' · ' + dlgItem.title + (dlgItem.amount != null ? ' · ' + ivaMoney(dlgItem.amount, 2) + ' บาท' : '')}
          submitter={dlgItem.submittedBy}
          hint={dlgItem.type === 'INVEST' && dlgItem.rec && dlgItem.rec.investDate > ivToday() ? 'วันที่ลงทุน ' + fmt.date(dlgItem.rec.investDate) + ' ยังมาไม่ถึง — อนุมัติแล้วสถานะเป็น "อนุมัติแล้ว" และเปลี่ยนเป็น "ถือครอง" เมื่อถึงวันที่ลงทุน'
            : dlgItem.type === 'INVEST' && dlgItem.rec && dlgItem.rec.prevInvId ? 'รายการนี้เป็นการฝากต่อ — เมื่ออนุมัติ รายการเดิม (' + dlgItem.rec.prevInvId + ') จะเป็น "ครบกำหนด" และรายการใหม่เป็น "ถือครอง" พร้อมกัน' : ''}
          onClose={() => setDlg(null)} onDone={(v) => decide(dlgItem, dlg.mode, v)} />
      )}
      {dlg && dlg.mode === 'withdraw' && (
        <IvaReasonModal title="ถอนคำขอ" subtitle={dlgItem.title} label="เหตุผลที่ถอนคำขอ" confirmText="ยืนยันถอนคำขอ" onClose={() => setDlg(null)} onDone={(r) => withdraw(dlgItem.apv, r)} />
      )}
    </div>
  );
}

Object.assign(window, {
  IvApprovalInboxPage, IvaDecideModal, IvaReasonModal, IvaDate, IvaStatusPill,
  IVA_TYPES, IVA_ACTIONS, IVA_ACTION_PILL, IVA_STATUS,
  ivaLoad, ivaSave, ivaStamp, ivaMoney, ivaUser, ivaNextNo, ivaLog, ivaLoadHist, ivaLoadApv, ivaSaveApv, ivaSubmitApv, ivaApplyCoop, ivaAuthorities, ivaLaterReceipt, ivaNewInvBusy, ivaReversalBlock,
});
