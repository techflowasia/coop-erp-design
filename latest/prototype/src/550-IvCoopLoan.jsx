// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › สหกรณ์อื่น › สัญญาเงินให้สหกรณ์อื่นกู้
//  ทะเบียนสัญญา · สร้าง/แก้สัญญา · ตารางชำระ · ออกสัญญา/พิมพ์/ยกเลิก
//  (ข้อ 15 ลำดับ 3 + 26 · REQ-811 · 870 · 873)
//  ไฟล์นี้เป็นเจ้าของตัวช่วยกลางของกลุ่มเงินให้กู้ (iclXxx) ที่ 451/452 ใช้ร่วม
//  ข้อมูลตัวอย่างทั้งหมดเป็นข้อมูลสมมติ
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo, useEffect } = React;

// ─── ค่าคงที่ของหน้า ──────────────────────────────────────────────────
const ICL_KEYS = {
  loans: 'invest_coop_loans', pays: 'invest_coop_loan_payments',
  setting: 'invest_coop_loan_setting', prints: 'invest_coop_print_log',
};
const ICL_DAYBASE = 365;                               // ฐานวันตั้งต้น (ค่าตั้งระบบลงทุนกลางเป็นเจ้าของจริง)
const ICL_RATE_TYPES = { FIXED: 'อัตราคงที่', FLOATING: 'อัตราลอยตัว', STEPUP: 'อัตราขั้นบันได' };
const ICL_METHODS = {
  FIXEDPRINCIPAL: 'ผ่อนคงต้น (เงินต้นเท่ากันทุกงวด)',
  FIXEDPAYMENT: 'ผ่อนคงยอด (ยอดชำระเท่ากันทุกงวด)',
};
// ผ่อนแบบบอลลูน/ขั้นบันได ยังไม่เปิดใช้ในรอบแรก (ไม่อยู่ในตัวเลือกและไม่ใช้คำนวณ)
const ICL_METHODS_NOTE = 'การผ่อนแบบบอลลูนและขั้นบันได ยังไม่เปิดใช้ในรอบแรก';
const ICL_DISBURSE = { LUMPSUM: 'จ่ายครั้งเดียว', INSTALLMENT: 'จ่ายเป็นงวด' };
const ICL_COLL_TYPES = { PERSON: 'บุคคลค้ำประกัน', ASSET: 'หลักทรัพย์ค้ำประกัน', GOVBOND: 'พันธบัตรรัฐบาล' };
const ICL_CONTRACT_ST = {
  NOTISSUED: { l: 'ยังไม่ออกสัญญา', pill: 'warn' },
  ISSUED: { l: 'ออกสัญญาแล้ว', pill: 'ok' },
  CANCELLED: { l: 'ยกเลิกสัญญา', pill: 'bad' },
};
const ICL_SCHED_ST = { PENDING: { l: 'รอรับ', pill: 'warn' }, PARTIAL: { l: 'รับบางส่วน', pill: 'info' }, PAID: { l: 'รับแล้ว', pill: 'ok' } };
const ICL_COOP_FALLBACK = [
  { code: 'COOP-A', name: 'สหกรณ์ออมทรัพย์ตัวอย่าง ก จำกัด' },
  { code: 'COOP-B', name: 'สหกรณ์ออมทรัพย์ตัวอย่าง ข จำกัด' },
  { code: 'COOP-C', name: 'สหกรณ์เครดิตยูเนี่ยนตัวอย่าง ค จำกัด' },
  { code: 'COOP-D', name: 'สหกรณ์การเกษตรตัวอย่าง ง จำกัด' },
  { code: 'COOP-E', name: 'ชุมนุมสหกรณ์ตัวอย่าง จ จำกัด' },
];

// ─── ตัวช่วยตัวเลข/วันที่ ─────────────────────────────────────────────
const iclR2 = (x) => Math.round((Number(x) + Number.EPSILON) * 100) / 100;
const iclPad = (n, w) => String(n).padStart(w, '0');
const iclMoney = (n) => (window.fmt ? window.fmt.money(n, 2) : Number(n || 0).toFixed(2));
const iclNum = (v) => (v === '' || v == null ? 0 : Number(v));
const iclToday = () => (window.ivToday ? window.ivToday() : new Date().toISOString().slice(0, 10));
const iclDays = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const iclAddMonths = (iso, k, day) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  const t = new Date(y, m - 1 + k, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  const dd = Math.min(day ? Number(day) : d, last);
  return t.getFullYear() + '-' + iclPad(t.getMonth() + 1, 2) + '-' + iclPad(dd, 2);
};

// ─── เก็บข้อมูล (localStorage) ────────────────────────────────────────
const iclRead = (key, seedFn) => {
  let s = null;
  try { s = localStorage.getItem(key); } catch (e) { throw new Error('อ่านข้อมูลไม่สำเร็จ'); }
  if (s) { try { return JSON.parse(s); } catch (e) { throw new Error('ข้อมูลที่บันทึกไว้เสียหาย'); } }
  const v = seedFn(); try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  return v;
};
const iclWrite = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} };

// ─── ส่งรายการของสหกรณ์อื่น (เงินให้กู้ · เงินฝาก · หุ้น) เข้าคิว "รออนุมัติ" (รอบ 6 · FND-4866/4869) ───
//  ต้องมีวงเงินปีที่อนุมัติแล้ว · ถ้าค่าตั้งระบบเป็น "ห้าม" แล้วเกินวงเงินส่งไม่ได้ · ส่งแล้วรายการรอผู้ใช้อีกคนอนุมัติที่หน้า "รออนุมัติ"
//  คืน { ok, msg } — ok=false ให้คงเป็นร่างและแจ้ง msg
//  รอบ 7: ตรวจวงเงินนับจากทะเบียนรวม (รวมเงินให้สหกรณ์อื่นกู้ · เงินฝาก · หุ้นสหกรณ์อื่น) · ปีวงเงินที่ปิดแล้วส่งไม่ได้ · ประเภทที่ไม่มีแถววงเงินส่งไม่ได้ (เงื่อนไขเดียวกับหน้าบันทึกการลงทุนใหม่) · ส่งประเภทสินทรัพย์ไปกับคำขอ
//  o.noSelf = true ใช้กับ "ซื้อหุ้นเพิ่ม" (ยอดเดิมของรายการนับอยู่แล้ว จึงไม่ตัดรายการตัวเองออก)
function iclRequestApproval(o) {
  const q = { assetTypeCode: o.assetTypeCode || '', fundTag: o.fundKey || '', fundTagCode: o.fundKey || '', investDate: o.investDate, amount: Number(o.amount || 0) };
  const chk = window.ivLimitCheck({ ...q, selfId: o.noSelf ? undefined : o.invId });
  if (!chk.limit) return { ok: false, msg: 'ยังไม่มีวงเงินลงทุนประจำปี ' + chk.year + ' ที่อนุมัติแล้ว — ส่งอนุมัติไม่ได้' + (o.type && o.type !== 'INVEST' ? '' : ' (บันทึกเป็นร่างแล้ว)') };
  if (chk.limit.status === 'ปิดปี') return { ok: false, msg: 'ปีวงเงิน ' + chk.year + ' ปิดแล้ว — ส่งอนุมัติไม่ได้' + (o.type && o.type !== 'INVEST' ? '' : ' (บันทึกเป็นร่างแล้ว)') };
  if (q.assetTypeCode && chk.noTypeRow) return { ok: false, msg: 'ประเภทสินทรัพย์นี้ยังไม่มีแถววงเงินของปี ' + chk.year + ' — เพิ่มที่ค่าคงที่วงเงินลงทุนประจำปีก่อนจึงส่งอนุมัติได้' };
  const sys = window.ivCfgSystem ? window.ivCfgSystem() : {};
  if (sys.limitBlock === 'BLOCK' && chk.over) return { ok: false, msg: 'รายการนี้เกินวงเงิน และค่าตั้งระบบกำหนดให้ห้ามส่งอนุมัติ' + (o.type && o.type !== 'INVEST' ? '' : ' (บันทึกเป็นร่างแล้ว)') };
  const r = window.ivaSubmitApv({ type: o.type || 'INVEST', invId: o.invId, title: o.title, amount: o.amount, reason: o.reason || '', payload: { src: o.src, kind: o.kind, limitQ: q, assetTypeCode: q.assetTypeCode, noSelf: !!o.noSelf, ...(o.payload || {}) } });
  if (!r.ok) return { ok: false, msg: 'มีคำขอของรายการนี้รออนุมัติอยู่แล้ว' };
  if (window.ivaLog) window.ivaLog({ action: o.type === 'CANCEL' ? 'SUBMIT' : o.type === 'MOVEMENT' ? 'MOVEMENT' : 'SUBMIT', invId: o.invId, summary: 'ส่งอนุมัติ: ' + o.title, reason: o.reason || '' });
  return { ok: true, row: r.row, chk };
}

// ─── รายชื่อสหกรณ์ (จากทะเบียนผู้ออก ประเภท "สหกรณ์" · ถ้ายังไม่มีใช้ชุดตัวอย่าง) ───
function iclCoops() {
  let l = [];
  try { l = (window.ivIssuers ? window.ivIssuers() : []).filter(i => i.issuerType === 'สหกรณ์' && i.enabled !== false).map(i => ({ code: i.code, name: i.name })); } catch (e) {}
  return l.length ? l : ICL_COOP_FALLBACK;
}
const iclCoopName = (code) => (iclCoops().find(c => c.code === code) || ICL_COOP_FALLBACK.find(c => c.code === code) || { name: code || '—' }).name;
//  ประเภทสินทรัพย์ของรายการสหกรณ์อื่น — อ่านจากประเภทที่เปิดใช้ในกลุ่ม "สหกรณ์" ตามรูปแบบรายละเอียด (LOAN · DEPOSIT · SHARE) · ไม่มี = ว่าง (รอบ 7 · FND-4905)
//  ธนาคาร: เลือกจากทะเบียนธนาคารกลาง (IvBankSelect) — ไม่ดึงจากทะเบียนผู้ออกอีกต่อไป
function iclAssetTypeCode(detail) {
  try { const t = (window.ivAssetTypes ? window.ivAssetTypes() : []).find(x => x.enabled !== false && x.group === 'สหกรณ์' && x.detailType === detail); return t ? t.code : ''; } catch (e) { return ''; }
}
function iclFundSources() {
  try { return (window.ivFundTags ? window.ivFundTags() : []).filter(f => f.enabled !== false); } catch (e) { return []; }
}

// ─── อัตราดอกเบี้ย ณ วันที่ (CALC-800) และตารางชำระ (CALC-802/803 · ผ่อน 4 แบบ) ───
function iclRateAt(L, iso) {
  if (L.rateType === 'FIXED') return iclNum(L.rate);
  const rows = (L.rateRows || []).filter(r => r.date && r.date <= iso && r.rate !== '').sort((a, b) => (a.date < b.date ? -1 : 1));
  return rows.length ? iclNum(rows[rows.length - 1].rate) : iclNum(L.rate);
}
//  ดอกเบี้ยระหว่างช่วงวันที่ (BR-INV-064 (ก) · รอบ 7 · FND-4904): นับวันเริ่ม ไม่นับวันสิ้นสุด · ถ้าอัตราเปลี่ยนกลางช่วง แบ่งเป็นช่วงวันตามวันที่มีผลของแต่ละอัตรา
//  ตัวอย่าง (สมมติ): เงินต้น 10,000,000.00 บาท งวด 31 วัน อัตรา 3.50% เปลี่ยนเป็น 3.80% วันที่ 16 = 15 วัน × 3.50% + 16 วัน × 3.80% = 31,041.10 บาท
function iclInterestBetween(L, base, from, to) {
  if (!(iclDays(from, to) > 0)) return 0;
  const cuts = L.rateType === 'FIXED' ? [] : Array.from(new Set((L.rateRows || []).filter(r => r.date && r.rate !== '' && r.date > from && r.date < to).map(r => r.date))).sort();
  const pts = [from].concat(cuts, [to]);
  let sum = 0;
  for (let i = 0; i < pts.length - 1; i++) sum += base * iclRateAt(L, pts[i]) / 100 * iclDays(pts[i], pts[i + 1]) / ICL_DAYBASE;
  return iclR2(sum);
}
//  keep = งวดที่ถูกรับชำระแล้ว (คงเดิม) · งวดที่เหลือคำนวณใหม่จากเงินต้นคงเหลือ
function iclBuildSchedule(L, keep) {
  keep = keep || [];
  const n = Math.floor(iclNum(L.installmentCount)); const amt = iclNum(L.amount);
  if (!L.startDate || n < 1 || amt <= 0) return [];
  const rows = keep.map(r => ({ ...r }));
  let bal = iclR2(amt - rows.reduce((a, r) => a + r.principal, 0));
  let prev = rows.length ? rows[rows.length - 1].dueDate : L.startDate;
  for (let no = rows.length + 1; no <= n; no++) {
    const due = iclAddMonths(L.startDate, no, L.payDay);
    const rate = iclRateAt(L, due);
    const remain = n - no + 1;
    // ดอกเบี้ย = เงินต้นคงเหลือ × อัตรา × จำนวนวันจริง ÷ 365 (นับวันเริ่ม ไม่นับวันสิ้นสุด) · วันครบงวดไม่เลื่อนตามวันหยุด
    const interest = iclInterestBetween(L, bal, prev, due);
    let principal;
    if (no === n) principal = bal;
    else if (L.repaymentMethod === 'FIXEDPAYMENT') {
      // ยอดชำระเท่ากันทุกงวด: ประมาณจากอัตรารายเดือน แล้วหักดอกเบี้ยจริงของงวดออกเป็นเงินต้น
      const i = rate / 1200;
      const pmt = i ? bal * i / (1 - Math.pow(1 + i, -remain)) : bal / remain;
      principal = Math.max(0, Math.min(bal, iclR2(pmt - interest)));
    } else principal = iclR2(bal / remain);
    rows.push({ id: L.investmentNo + '-' + iclPad(no, 3), no, dueDate: due, principal, interest });
    bal = iclR2(bal - principal); prev = due;
  }
  return rows;
}

// ─── ยอดรับสะสมรายงวด + สถานะงวด (คำนวณจากรายการรับที่ยังมีผล ไม่เก็บซ้ำ) ───
function iclRows(L, pays) {
  const lines = {};
  (pays || []).filter(p => p.investmentNo === L.investmentNo && p.status === 'ACTIVE').forEach(p => (p.lines || []).forEach(ln => {
    const a = lines[ln.scheduleId] || (lines[ln.scheduleId] = { p: 0, i: 0, n: 0 });
    a.p += ln.principal; a.i += ln.interest; a.n += ln.penalty;
  }));
  const today = iclToday();
  return (L.schedule || []).map(r => {
    const a = lines[r.id] || { p: 0, i: 0, n: 0 };
    const paidP = iclR2(a.p), paidI = iclR2(a.i), paidN = iclR2(a.n);
    const interestDue = r.waived ? 0 : r.interest;
    const full = paidP >= r.principal - 0.005 && paidI >= interestDue - 0.005;
    const any = paidP + paidI + paidN > 0;
    const status = full ? 'PAID' : any ? 'PARTIAL' : 'PENDING';
    return { ...r, interestDue, paidP, paidI, paidN, status, overdue: status !== 'PAID' && r.dueDate < today,
      leftP: iclR2(Math.max(0, r.principal - paidP)), leftI: iclR2(Math.max(0, interestDue - paidI)) };
  });
}
function iclSummary(L, pays) {
  const rows = iclRows(L, pays);
  const paidP = rows.reduce((a, r) => a + r.paidP, 0);
  const overdueRows = rows.filter(r => r.overdue);
  return { rows, paidP: iclR2(paidP), leftP: iclR2(iclNum(L.amount) - paidP),
    overdueCount: overdueRows.length, overdueAmt: iclR2(overdueRows.reduce((a, r) => a + r.leftP + r.leftI, 0)),
    hasPay: (pays || []).some(p => p.investmentNo === L.investmentNo && p.status === 'ACTIVE') };
}
// ค่าปรับค้าง ณ วันรับ = เงินต้นที่ค้างของงวด × อัตราค่าปรับชำระล่าช้า × วันที่ล่าช้า ÷ ฐานวัน − ค่าปรับที่รับแล้ว (อัตราว่าง = 0)
function iclPenaltyDue(L, row, payDate, setting) {
  if (!payDate || row.status === 'PAID' || row.dueDate >= payDate) return 0;
  const rate = L.lateRate !== '' && L.lateRate != null ? iclNum(L.lateRate) : iclNum((setting || {}).lateRate);
  if (!rate) return 0;
  return Math.max(0, iclR2(row.leftP * rate / 100 * iclDays(row.dueDate, payDate) / ICL_DAYBASE - row.paidN));
}

// ─── ข้อมูลตัวอย่าง (สมมติ) ───────────────────────────────────────────
function iclSeedSetting() {
  return { penaltyNo: 1, interestNo: 2, principalNo: 3, lateRate: '',
    status: 'ACTIVE', updatedBy: 'จันทร์เพ็ญ มาลี', updatedAt: '2026-05-02 09:30' };
}
function iclSeedLoans() {
  const base = { disburseMethod: 'LUMPSUM', disburseBank: '', disburseAcct: '', borrowerBank: '', borrowerAcct: '', lateRate: '',
    collaterals: [], offsets: [], rateRows: [], calcMethod: 'DAILY',
    fundSource: '', note: '', changeLog: [], createdBy: 'จันทร์เพ็ญ มาลี', createdAt: '2026-01-05' };
  const L1 = { ...base, investmentNo: 'INV-2569-0101', coopCode: 'COOP-A', investDate: '2026-01-12', startDate: '2026-01-15', amount: 10000000, installmentCount: 12,
    payDay: 15, rateType: 'FIXED', rate: 3, repaymentMethod: 'FIXEDPRINCIPAL', invStatus: 'active', contractStatus: 'ISSUED', contractNo: 'CL-2569-0001', contractDate: '2026-01-15',
    collaterals: [{ type: 'PERSON', guarantor: 'ประธานกรรมการ (ตัวอย่าง)', desc: '', amount: '', gDate: '2026-01-15', rDate: '' }], note: 'สัญญาตัวอย่าง' };
  L1.schedule = iclBuildSchedule(L1);
  const L2 = { ...base, investmentNo: 'INV-2569-0102', coopCode: 'COOP-B', investDate: '2026-03-05', startDate: '2026-03-10', amount: 5000000, installmentCount: 24,
    payDay: 10, rateType: 'FIXED', rate: 4.25, repaymentMethod: 'FIXEDPAYMENT', invStatus: 'active', contractStatus: 'ISSUED', contractNo: 'CL-2569-0002', contractDate: '2026-03-10' };
  L2.schedule = iclBuildSchedule(L2);
  const L3 = { ...base, investmentNo: 'INV-2569-0103', coopCode: 'COOP-C', investDate: '2026-06-01', startDate: '2026-07-01', amount: 3000000, installmentCount: 36,
    payDay: 1, rateType: 'FLOATING', rate: 3.5, rateRows: [{ date: '2027-01-01', rate: 3.8 }], repaymentMethod: 'FIXEDPRINCIPAL', invStatus: 'approved', contractStatus: 'NOTISSUED' };
  L3.schedule = iclBuildSchedule(L3);
  const L4 = { ...base, investmentNo: 'INV-2569-0104', coopCode: 'COOP-D', investDate: '2026-06-10', startDate: '2026-07-10', amount: 2000000, installmentCount: 12,
    payDay: 10, rateType: 'STEPUP', rate: 3.25, rateRows: [{ date: '2026-12-10', rate: 3.5 }], repaymentMethod: 'FIXEDPRINCIPAL', invStatus: 'draft', contractStatus: 'NOTISSUED' };
  L4.schedule = iclBuildSchedule(L4);
  const L5 = { ...base, investmentNo: 'INV-2569-0105', coopCode: 'COOP-A', investDate: '2026-02-01', startDate: '2026-02-10', amount: 1000000, installmentCount: 6,
    payDay: 10, rateType: 'FIXED', rate: 3, repaymentMethod: 'FIXEDPRINCIPAL', invStatus: 'cancelled', cancelled: true, contractStatus: 'CANCELLED', contractNo: 'CL-2569-0003', contractDate: '2026-02-10',
    cnclAt: '2026-02-12 10:15', cnclBy: 'จันทร์เพ็ญ มาลี', cnclReason: 'สหกรณ์ผู้กู้ขอยกเลิกก่อนรับเงิน (ตัวอย่าง)' };
  L5.schedule = iclBuildSchedule(L5);
  return [L1, L2, L3, L4, L5];
}
function iclSeedPays(loans) {
  const mk = (seq, L, date, parts) => {
    const lines = parts.map(x => ({ scheduleId: x.row.id, installmentNo: x.row.no, principal: x.p, interest: x.i, penalty: x.n || 0 }));
    const P = iclR2(lines.reduce((a, l) => a + l.principal, 0)), I = iclR2(lines.reduce((a, l) => a + l.interest, 0)), N = iclR2(lines.reduce((a, l) => a + l.penalty, 0));
    return { paymentNo: 'LP-2569-' + iclPad(seq, 5), receiptNo: 'RC-2569-' + iclPad(seq, 5), investmentNo: L.investmentNo, type: 'INSTALLMENT', date,
      principal: P, interest: I, penalty: N, total: iclR2(P + I + N), method: 'TRANSFER', bank: '', acct: '', ref: 'หลักฐานตัวอย่าง', receiver: 'จันทร์เพ็ญ มาลี',
      status: 'ACTIVE', lines, note: '', createdAt: date };
  };
  const L1 = loans[0], L2 = loans[1];
  const full = (r) => ({ row: r, p: r.principal, i: r.interest });
  return [
    mk(1, L1, '2026-02-15', [full(L1.schedule[0])]),
    mk(2, L1, '2026-03-15', [full(L1.schedule[1])]),
    mk(3, L1, '2026-04-20', [{ row: L1.schedule[2], p: 200000, i: L1.schedule[2].interest }]),
    mk(4, L2, '2026-04-10', [full(L2.schedule[0])]),
    mk(5, L2, '2026-05-10', [full(L2.schedule[1])]),
  ];
}
function iclLoadLoans() { return iclRead(ICL_KEYS.loans, iclSeedLoans); }
function iclSaveLoans(l) { iclWrite(ICL_KEYS.loans, l); }
function iclLoadPays() { const loans = iclLoadLoans(); return iclRead(ICL_KEYS.pays, () => iclSeedPays(loans)); }
function iclSavePays(l) { iclWrite(ICL_KEYS.pays, l); }
function iclLoadSetting() { return iclRead(ICL_KEYS.setting, iclSeedSetting); }
function iclSaveSetting(s) { iclWrite(ICL_KEYS.setting, s); }
function iclLoadPrints() { return iclRead(ICL_KEYS.prints, () => []); }
function iclPrintCount(type, ref) { try { return iclLoadPrints().filter(p => p.type === type && p.ref === ref).length; } catch (e) { return 0; } }
function iclLogPrint(type, ref) {
  const l = iclLoadPrints();
  const e = { type, ref, printNo: l.filter(p => p.type === type && p.ref === ref).length + 1, by: window.IV_USER || 'ผู้ใช้', at: new Date().toISOString().slice(0, 16).replace('T', ' ') };
  iclWrite(ICL_KEYS.prints, l.concat([e])); return e;
}

// ─── ส่วนประกอบกลาง ───────────────────────────────────────────────────
function IclStateBox({ kind, onRetry, text }) {
  const M = {
    loading: { ico: 'history', t: 'กำลังโหลดข้อมูล…', d: 'กรุณารอสักครู่' },
    error: { ico: 'info', t: 'โหลดข้อมูลไม่สำเร็จ', d: text || 'เกิดข้อผิดพลาดระหว่างอ่านข้อมูล' },
    denied: { ico: 'info', t: 'ไม่มีสิทธิ์ใช้งานเมนูนี้', d: 'โปรดติดต่อผู้ดูแลระบบเพื่อขอสิทธิ์' },
    empty: { ico: 'search', t: 'ยังไม่มีข้อมูล', d: text || 'ยังไม่มีรายการในเมนูนี้' },
  }[kind];
  return (
    <div className="search-card" style={{ textAlign: 'center', padding: '44px 16px' }}>
      <div className="gc-modal-ico" style={{ margin: '0 auto 10px' }}><Icon name={M.ico} /></div>
      <div style={{ fontWeight: 600 }}>{M.t}</div>
      <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{M.d}</div>
      {kind === 'error' && onRetry && <button className="btn sm" style={{ marginTop: 12 }} onClick={onRetry}>ลองอีกครั้ง</button>}
    </div>
  );
}

//  หน้าต่างยืนยัน + เหตุผล (ใช้ยกเลิกสัญญา · แก้สัญญาที่ออกแล้ว · ยกเลิกใบเสร็จ)
//  ไม่มีช่องพิมพ์ชื่อผู้อนุมัติ — ผู้อนุมัติคือผู้ใช้ที่เข้าระบบ และอนุมัติที่หน้า "รออนุมัติ" เท่านั้น (รอบ 7 · FND-4905)
function IclReasonModal({ title, sub, desc, okLabel, danger, onOk, onClose }) {
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!reason.trim()) return setErr('กรุณาระบุเหตุผล');
    onOk({ reason: reason.trim() });
  };
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 520 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="info" /></div>
          <div style={{ minWidth: 0 }}><h2>{title}</h2>{sub && <div className="muted" style={{ fontSize: 11 }}>{sub}</div>}</div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          {desc && <div style={{ fontSize: 13, marginBottom: 12 }}>{desc}</div>}
          <label className="lt-modal-label">เหตุผล <span className="cfg-required">*</span></label>
          <textarea className="cfg-input" rows={3} value={reason} autoFocus onChange={(e) => { setReason(e.target.value); setErr(''); }} placeholder="ระบุเหตุผล" style={{ width: '100%' }} />
          {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ไม่ทำรายการ</button>
            <button type="submit" className={"btn " + (danger ? '' : 'primary')} style={{ flex: 1, justifyContent: 'center', ...(danger ? { background: 'var(--danger)', color: '#fff', borderColor: 'var(--danger)' } : null) }}>{okLabel}</button>
          </div>
        </form>
      </div>
    </>
  );
}
function IclConfirmModal({ title, sub, children, okLabel, onOk, onClose }) {
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 480 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="info" /></div>
          <div style={{ minWidth: 0 }}><h2>{title}</h2>{sub && <div className="muted" style={{ fontSize: 11 }}>{sub}</div>}</div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div style={{ fontSize: 13 }}>{children}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ไม่ทำรายการ</button>
            <button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={onOk}>{okLabel}</button>
          </div>
        </div>
      </div>
    </>
  );
}

//  ตัวอย่างโครงแบบพิมพ์ (สัญญา / ใบเสร็จ) — แบบจริงรอสหกรณ์ส่งแบบ
function IclPrintModal({ kind, loan, pay, rows, onClose, onPrinted }) {
  const ref = kind === 'CONTRACT' ? loan.investmentNo : pay.paymentNo;
  const no = iclPrintCount(kind, ref) + 1;
  const copy = no > 1;
  const isC = kind === 'CONTRACT';
  const doPrint = () => { const e = iclLogPrint(kind, ref); onPrinted && onPrinted(e); };
  const kv = (k, v) => <tr><td className="muted" style={{ width: 170, padding: '3px 0' }}>{k}</td><td>{v}</td></tr>;
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card gc-modal" role="dialog" aria-modal="true" style={{ width: 760, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="print" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{isC ? 'พิมพ์สัญญาให้กู้สหกรณ์อื่น' : 'พิมพ์ใบเสร็จรับเงิน'}{copy ? ' (สำเนา)' : ''}</h2>
            <div className="muted" style={{ fontSize: 11 }}>ครั้งที่ {no} · {isC ? loan.contractNo : pay.receiptNo}</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflow: 'auto' }}>
          <div className="dep-error" style={{ marginBottom: 10, background: 'var(--warning-bg, #fff7e6)', color: 'var(--text-body)' }}>
            <Icon name="info" size={13} /> นี่คือโครงตัวอย่างเพื่อดูลำดับข้อมูล — แบบพิมพ์จริงรอสหกรณ์ส่งแบบ
          </div>
          <div style={{ border: '1px solid var(--line, #d9d9d9)', borderRadius: 6, padding: 20, position: 'relative', background: '#fff' }}>
            {copy && <div style={{ position: 'absolute', right: 16, top: 12, border: '2px solid var(--danger)', color: 'var(--danger)', padding: '2px 12px', fontWeight: 700, borderRadius: 4 }}>สำเนา</div>}
            <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 16 }}>{isC ? 'สัญญาให้เงินกู้แก่สหกรณ์อื่น' : 'ใบเสร็จรับเงิน'}</div>
            <div style={{ textAlign: 'center', fontSize: 12 }} className="muted">สหกรณ์ (ตัวอย่าง)</div>
            <table style={{ marginTop: 14, fontSize: 13, width: '100%' }}><tbody>
              {isC ? <>
                {kv('เลขที่สัญญา', <span className="mono">{loan.contractNo}</span>)}
                {kv('วันที่ทำสัญญา', window.fmt.date(loan.contractDate))}
                {kv('สหกรณ์ผู้กู้', iclCoopName(loan.coopCode))}
                {kv('วงเงินกู้', iclMoney(loan.amount) + ' บาท')}
                {kv('อัตราดอกเบี้ย', ICL_RATE_TYPES[loan.rateType] + ' ร้อยละ ' + iclNum(loan.rate) + ' ต่อปี')}
                {kv('จำนวนงวด / วิธีผ่อน', loan.installmentCount + ' งวด · ' + ICL_METHODS[loan.repaymentMethod])}
                {kv('วันชำระรายเดือน', loan.payDay ? 'วันที่ ' + loan.payDay : '—')}
                {kv('หลักประกัน', (loan.collaterals || []).length ? loan.collaterals.map(c => ICL_COLL_TYPES[c.type]).join(', ') : 'ไม่มี')}
              </> : <>
                {kv('เลขที่ใบเสร็จ', <span className="mono">{pay.receiptNo}</span>)}
                {kv('วันที่รับเงิน', window.fmt.date(pay.date))}
                {kv('รับจาก', iclCoopName(loan.coopCode))}
                {kv('เลขที่สัญญา', <span className="mono">{loan.contractNo}</span>)}
                {kv('ผู้รับเงิน', pay.receiver)}
              </>}
            </tbody></table>
            {isC ? (
              <>
                <div style={{ fontWeight: 600, margin: '14px 0 6px' }}>ตารางชำระหนี้แนบท้าย</div>
                <table className="tbl" style={{ fontSize: 12 }}>
                  <thead><tr><th className="center">งวด</th><th className="center">วันครบกำหนด</th><th className="right">เงินต้น</th><th className="right">ดอกเบี้ย</th><th className="right">รวม</th></tr></thead>
                  <tbody>{(rows || []).map(r => <tr key={r.id}><td className="center">{r.no}</td><td className="center">{window.fmt.date(r.dueDate)}</td><td className="right mono">{iclMoney(r.principal)}</td><td className="right mono">{iclMoney(r.interest)}</td><td className="right mono">{iclMoney(r.principal + r.interest)}</td></tr>)}</tbody>
                </table>
              </>
            ) : (
              <>
                <table className="tbl" style={{ fontSize: 12, marginTop: 14 }}>
                  <thead><tr><th className="center">งวดที่</th><th className="right">เงินต้น</th><th className="right">ดอกเบี้ย</th><th className="right">ค่าปรับ</th></tr></thead>
                  <tbody>{(pay.lines || []).map((l, i) => <tr key={i}><td className="center">{l.installmentNo}</td><td className="right mono">{iclMoney(l.principal)}</td><td className="right mono">{iclMoney(l.interest)}</td><td className="right mono">{iclMoney(l.penalty)}</td></tr>)}</tbody>
                  <tfoot><tr><td className="center"><b>รวม</b></td><td className="right mono">{iclMoney(pay.principal)}</td><td className="right mono">{iclMoney(pay.interest)}</td><td className="right mono">{iclMoney(pay.penalty)}</td></tr></tfoot>
                </table>
                <div style={{ textAlign: 'right', marginTop: 10, fontWeight: 700 }}>จำนวนเงินรวม {iclMoney(pay.total)} บาท</div>
              </>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
            <button className="btn" onClick={onClose}>ปิด</button>
            <button className="btn primary" onClick={doPrint}><Icon name="print" size={14} /> {copy ? 'พิมพ์สำเนา' : 'พิมพ์'}</button>
          </div>
        </div>
      </div>
    </>
  );
}
function IclPrintHistoryModal({ type, refNo, title, onClose }) {
  const list = iclLoadPrints().filter(p => p.type === type && p.ref === refNo).sort((a, b) => b.printNo - a.printNo);
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 520 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="history" /></div>
          <div style={{ minWidth: 0 }}><h2>ประวัติการพิมพ์</h2><div className="muted" style={{ fontSize: 11 }}>{title}</div></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th className="center" style={{ width: 70 }}>ครั้งที่</th><th>ผู้พิมพ์</th><th>วันเวลา</th><th className="center">ชนิด</th></tr></thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan="4" className="empty-state" style={{ padding: 24 }}>— ยังไม่เคยพิมพ์ —</td></tr>}
              {list.map(p => <tr key={p.printNo}><td className="center mono">{p.printNo}</td><td>{p.by}</td><td className="mono" style={{ fontSize: 12 }}>{p.at}</td><td className="center">{p.printNo > 1 ? <span className="pill warn">สำเนา</span> : <span className="pill ok">ต้นฉบับ</span>}</td></tr>)}
            </tbody>
          </table></div>
        </div>
      </div>
    </>
  );
}

// ─── ฟอร์มสร้าง/แก้สัญญา ──────────────────────────────────────────────
const ICL_F0 = (setting) => ({
  coopCode: '', fundSource: '', investDate: '', startDate: '', amount: '', installmentCount: '', payDay: '',
  rateType: 'FIXED', rate: '', rateRows: [], calcMethod: 'DAILY', repaymentMethod: 'FIXEDPRINCIPAL',
  disburseMethod: 'LUMPSUM', disburseBank: '', disburseAcct: '', borrowerBank: '', borrowerAcct: '',
  lateRate: setting.lateRate ?? '',
  collaterals: [], offsets: [], note: '',
});

function IclForm({ loan, loans, pays, setting, onCancel, onSave }) {
  const isEdit = !!loan;
  const issued = isEdit && loan.contractStatus === 'ISSUED';
  const hasPay = isEdit && iclSummary(loan, pays).hasPay;
  const lockCore = hasPay;                       // มีการรับชำระแล้ว: ล็อกวงเงิน/งวด/วิธีผ่อน/วันที่เริ่ม
  const [f, setF] = useState(() => isEdit ? { ...ICL_F0(setting), ...loan } : ICL_F0(setting));
  const [err, setErr] = useState({});
  const [dirty, setDirty] = useState(false);
  const [askLeave, setAskLeave] = useState(false);
  const [askReason, setAskReason] = useState(null);
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setErr(e => ({ ...e, [k]: undefined })); setDirty(true); };
  const coops = iclCoops(), funds = iclFundSources();
  const lockedBy = (k) => lockCore && ['amount', 'installmentCount', 'startDate', 'investDate', 'repaymentMethod', 'payDay', 'calcMethod'].includes(k);

  const draft = { ...f, calcMethod: 'DAILY', investmentNo: isEdit ? loan.investmentNo : 'INV-NEW' };
  const keep = isEdit && hasPay ? iclRows(loan, pays).filter(r => r.status !== 'PENDING').map(({ id, no, dueDate, principal, interest, waived }) => ({ id, no, dueDate, principal, interest, waived })) : [];
  const preview = useMemo(() => iclBuildSchedule(draft, keep), [JSON.stringify(f), keep.length]);
  const sumP = preview.reduce((a, r) => a + r.principal, 0), sumI = preview.reduce((a, r) => a + r.interest, 0);
  const offsetSum = (f.offsets || []).reduce((a, o) => a + iclNum(o.amount), 0);
  const openOther = loans.filter(l => l.contractStatus === 'ISSUED' && l.coopCode === f.coopCode && (!isEdit || l.investmentNo !== loan.investmentNo))
    .map(l => ({ l, s: iclSummary(l, pays) })).filter(x => x.s.leftP > 0);

  const validate = () => {
    const e = {};
    if (!f.coopCode) e.coopCode = 'กรุณาเลือกสหกรณ์ผู้กู้';
    if (!f.fundSource) e.fundSource = 'กรุณาเลือกแหล่งเงิน';
    if (!f.investDate) e.investDate = 'กรุณาระบุวันที่ลงทุน';
    if (!f.startDate) e.startDate = 'กรุณาระบุวันที่เริ่มคิดดอกเบี้ย';
    if (!(iclNum(f.amount) > 0)) e.amount = 'วงเงินกู้ต้องมากกว่า 0';
    if (!(Number.isInteger(iclNum(f.installmentCount)) && iclNum(f.installmentCount) >= 1)) e.installmentCount = 'จำนวนงวดต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป';
    if (f.payDay !== '' && !(iclNum(f.payDay) >= 1 && iclNum(f.payDay) <= 31)) e.payDay = 'วันชำระรายเดือนต้องอยู่ระหว่าง 1–31';
    if (f.rate === '' || iclNum(f.rate) < 0) e.rate = f.rate === '' ? 'กรุณาระบุอัตราดอกเบี้ย' : 'อัตราดอกเบี้ยต้องไม่ติดลบ';
    if (f.rateType !== 'FIXED') {
      const bad = (f.rateRows || []).some(r => !r.date || r.rate === '' || iclNum(r.rate) < 0);
      if (bad) e.rateRows = 'ทุกแถวต้องมีวันที่มีผลและอัตราที่ไม่ติดลบ';
      else if (new Set((f.rateRows || []).map(r => r.date)).size !== (f.rateRows || []).length) e.rateRows = 'วันที่มีผลซ้ำกัน';
    }
    ['lateRate'].forEach(k => { if (f[k] !== '' && iclNum(f[k]) < 0) e[k] = 'อัตราต้องไม่ติดลบ'; });
    (f.collaterals || []).forEach((c, i) => {
      if (c.type === 'PERSON' && !String(c.guarantor || '').trim()) e['coll' + i] = 'กรุณาระบุชื่อผู้ค้ำประกัน';
      else if (c.amount !== '' && iclNum(c.amount) < 0) e['coll' + i] = 'มูลค่าหลักประกันต้องไม่ติดลบ';
      else if (c.gDate && c.rDate && c.rDate < c.gDate) e['coll' + i] = 'วันที่ปลดต้องไม่ก่อนวันที่ค้ำ';
    });
    (f.offsets || []).forEach((o, i) => {
      const t = openOther.find(x => x.l.investmentNo === o.investmentNo);
      if (!o.investmentNo) e['off' + i] = 'กรุณาเลือกสัญญาเดิม';
      else if (!(iclNum(o.amount) > 0)) e['off' + i] = 'ยอดหักกลบต้องมากกว่า 0';
      else if (t && iclNum(o.amount) > t.s.leftP + 0.005) e['off' + i] = 'ยอดหักกลบเกินเงินต้นคงเหลือของสัญญาเดิม (' + iclMoney(t.s.leftP) + ')';
    });
    if (offsetSum > iclNum(f.amount) + 0.005) e.offsets = 'ยอดหักกลบรวมเกินวงเงินกู้ใหม่';
    return e;
  };
  const submit = (mode) => {
    const e = validate(); setErr(e);
    if (Object.keys(e).length) { onSave.toast && onSave.toast('ยังบันทึกไม่ได้ — กรุณาแก้ช่องที่มีข้อความสีแดง'); return; }
    if (issued) { setAskReason(mode); return; }
    onSave.run(f, mode, null, preview, keep);
  };
  const L = (label, req, k, node, o) => (
    <IvField label={label} required={req} span={o && o.span} hint={o && o.hint}>
      {node}{err[k] && <div className="dep-error" style={{ marginTop: 4 }}><Icon name="info" size={12} /> {err[k]}</div>}
    </IvField>
  );
  const inp = (k, o) => <input className={"cfg-input" + (o && o.mono ? ' mono' : '')} value={f[k] ?? ''} disabled={lockedBy(k)} placeholder={o && o.ph} onChange={(e) => set(k, e.target.value)} />;
  const pct = (k) => <div className="lt-num-wrap"><input className="cfg-input mono" type="number" min="0" step="0.01" value={f[k] ?? ''} style={{ textAlign: 'right' }} onChange={(e) => set(k, e.target.value)} /><span className="lt-suffix">% ต่อปี</span></div>;
  const bankSel = (k) => <IvBankSelect value={f[k]} onChange={(v) => set(k, v)} />;   // เลือกจากทะเบียนธนาคารกลาง
  const n = Math.floor(iclNum(f.installmentCount));

  return (
    <div className="cfg-srch-std" data-screen-label="สร้าง/แก้สัญญาเงินให้สหกรณ์อื่นกู้">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{isEdit ? 'แก้ไขสัญญาให้กู้สหกรณ์อื่น' : 'สร้างรายการเงินให้สหกรณ์อื่นกู้'}</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{isEdit ? loan.investmentNo + (loan.contractNo ? ' · ' + loan.contractNo : '') : 'บันทึกร่างก่อน แล้วส่งขออนุมัติ — ออกสัญญาได้หลังอนุมัติแล้ว'}</div>
        </div>
        <span className="spacer" />
        <button className="btn sm" onClick={() => (dirty ? setAskLeave(true) : onCancel())}>ยกเลิก</button>
      </div>

      {issued && <div className="dep-error" style={{ marginBottom: 10, background: 'var(--warning-bg, #fff7e6)', color: 'var(--text-body)' }}><Icon name="info" size={13} /> สัญญานี้ออกแล้ว — การแก้ไขต้องระบุเหตุผลและจะถูกบันทึกเป็นประวัติ{lockCore ? ' · มีการรับชำระแล้ว จึงแก้วงเงิน จำนวนงวด วิธีผ่อน และวันที่เริ่มไม่ได้ (งวดที่รับแล้วจะไม่เปลี่ยน)' : ''}</div>}

      <IvSection title="1. ผู้กู้และเงื่อนไขหลัก">
        <div className="iv-form-grid c3">
          {L('สหกรณ์ผู้กู้', true, 'coopCode', <select className="cfg-input" value={f.coopCode} disabled={isEdit} onChange={(e) => set('coopCode', e.target.value)}><option value="">— เลือกสหกรณ์ —</option>{coops.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}</select>)}
          {L('แหล่งเงิน', true, 'fundSource', <select className="cfg-input" value={f.fundSource} onChange={(e) => set('fundSource', e.target.value)}><option value="">— เลือกแหล่งเงิน —</option>{funds.map(x => <option key={x.code || x.tag} value={x.code || x.tag}>{x.tag}</option>)}</select>)}
          {L('วงเงินกู้ (บาท)', true, 'amount', <IvMoneyInput value={f.amount} disabled={lockedBy('amount')} onChange={(v) => set('amount', v)} />)}
          {L('วันที่ลงทุน', true, 'investDate', lockedBy('investDate') ? inp('investDate') : <ThaiDateField value={f.investDate} onChange={(v) => set('investDate', v)} />)}
          {L('วันที่เริ่มคิดดอกเบี้ย', true, 'startDate', lockedBy('startDate') ? inp('startDate') : <ThaiDateField value={f.startDate} onChange={(v) => set('startDate', v)} />)}
          {L('จำนวนงวด', true, 'installmentCount', inp('installmentCount', { mono: true, ph: 'เช่น 12' }))}
          {L('วันชำระรายเดือน (วันที่ 1–31)', false, 'payDay', inp('payDay', { mono: true, ph: 'ว่าง = ตามวันเริ่ม' }), { hint: 'เดือนที่ไม่มีวันนั้นใช้วันสุดท้ายของเดือน' })}
          {L('วิธีจ่ายเงินกู้', false, 'disburseMethod', <select className="cfg-input" value={f.disburseMethod} onChange={(e) => set('disburseMethod', e.target.value)}>{Object.entries(ICL_DISBURSE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>)}
        </div>
      </IvSection>

      <IvSection title="2. อัตราดอกเบี้ยและวิธีคิด">
        <div className="iv-form-grid c3">
          {L('ประเภทอัตราดอกเบี้ย', true, 'rateType', <select className="cfg-input" value={f.rateType} onChange={(e) => set('rateType', e.target.value)}>{Object.entries(ICL_RATE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>)}
          {L(f.rateType === 'FIXED' ? 'อัตราดอกเบี้ย' : 'อัตราเริ่มต้น', true, 'rate', pct('rate'))}
          {L('วิธีคิดดอกเบี้ย', false, 'calcMethod', <div className="dat-read">ตามจำนวนวันจริง ÷ {ICL_DAYBASE} วัน</div>, { hint: 'นับวันเริ่ม ไม่นับวันสิ้นสุด · วันครบงวดไม่เลื่อนตามวันหยุด' })}
        </div>
        {f.rateType !== 'FIXED' && (
          <div style={{ marginTop: 12 }}>
            <div className="lt-modal-label">ตารางเปลี่ยนอัตรา (วันที่มีผล → อัตรา)</div>
            {(f.rateRows || []).map((r, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '220px 200px auto', gap: 8, marginTop: 6, alignItems: 'center' }}>
                <ThaiDateField value={r.date} onChange={(v) => set('rateRows', f.rateRows.map((x, j) => j === i ? { ...x, date: v } : x))} />
                <div className="lt-num-wrap"><input className="cfg-input mono" type="number" min="0" step="0.01" style={{ textAlign: 'right' }} value={r.rate} onChange={(e) => set('rateRows', f.rateRows.map((x, j) => j === i ? { ...x, rate: e.target.value } : x))} /><span className="lt-suffix">% ต่อปี</span></div>
                <span><button type="button" className="btn sm" onClick={() => set('rateRows', f.rateRows.filter((_, j) => j !== i))}>ลบแถว</button></span>
              </div>
            ))}
            <button type="button" className="btn dashed sm" style={{ marginTop: 8 }} onClick={() => set('rateRows', (f.rateRows || []).concat([{ date: '', rate: '' }]))}><Icon name="plus" size={13} /> เพิ่มวันที่เปลี่ยนอัตรา</button>
            {err.rateRows && <div className="dep-error" style={{ marginTop: 6 }}><Icon name="info" size={12} /> {err.rateRows}</div>}
            <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>เปลี่ยนอัตราแล้วระบบคำนวณตารางชำระที่ยังไม่ถึงกำหนดใหม่ — งวดที่รับชำระแล้วไม่เปลี่ยน · ถ้าอัตราเปลี่ยนกลางงวด ระบบแบ่งคิดดอกเบี้ยเป็นช่วงวันตามวันที่มีผลของแต่ละอัตรา</div>
          </div>
        )}
      </IvSection>

      <IvSection title="3. วิธีผ่อนชำระ">
        <div className="iv-form-grid c2">
          {L('วิธีผ่อน', true, 'repaymentMethod', <select className="cfg-input" value={f.repaymentMethod} disabled={lockedBy('repaymentMethod')} onChange={(e) => set('repaymentMethod', e.target.value)}>{Object.entries(ICL_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>)}
        </div>
        <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>{ICL_METHODS_NOTE}</div>
      </IvSection>

      <IvSection title="4. ธนาคารจ่ายเงินกู้ / รับชำระ">
        <div className="iv-form-grid c2">
          {L('ธนาคารที่สหกรณ์จ่ายเงินกู้', false, 'disburseBank', bankSel('disburseBank'))}
          {L('เลขที่บัญชีที่จ่าย', false, 'disburseAcct', inp('disburseAcct', { mono: true }))}
          {L('ธนาคารของสหกรณ์ผู้กู้ (รับเงิน)', false, 'borrowerBank', bankSel('borrowerBank'))}
          {L('เลขที่บัญชีของสหกรณ์ผู้กู้', false, 'borrowerAcct', inp('borrowerAcct', { mono: true }))}
        </div>
      </IvSection>

      <IvSection title="5. อัตราค่าปรับ" >
        <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>ตั้งต้นจากเมนู “ค่าตั้งเงินให้สหกรณ์อื่นกู้” ณ วันสร้างสัญญา — แก้เฉพาะสัญญานี้ได้ · เว้นว่าง = ไม่คิดค่าปรับ</div>
        <div className="iv-form-grid c4">
          {L('ชำระล่าช้า', false, 'lateRate', pct('lateRate'))}
        </div>
        <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>ค่าปรับผิดนัดและค่าปรับปิดหนี้ก่อนกำหนด ยังไม่เปิดใช้ในรอบแรก · ค่าปรับชำระล่าช้า = เงินต้นของงวดที่ค้าง × อัตรา × จำนวนวันที่ล่าช้า ÷ {ICL_DAYBASE} (เริ่มนับวันถัดจากวันครบกำหนด)</div>
      </IvSection>

      <IvSection title="6. หักกลบสัญญาเดิม (ถ้ามี)" count={(f.offsets || []).length}
        right={<button type="button" className="btn sm" disabled={!f.coopCode} onClick={() => set('offsets', (f.offsets || []).concat([{ investmentNo: '', amount: '' }]))}><Icon name="plus" size={13} /> เพิ่มสัญญาเดิม</button>}>
        {!f.coopCode && <div className="muted" style={{ fontSize: 12 }}>เลือกสหกรณ์ผู้กู้ก่อน จึงจะเห็นสัญญาเดิมที่หักกลบได้</div>}
        {f.coopCode && openOther.length === 0 && <div className="muted" style={{ fontSize: 12 }}>สหกรณ์นี้ไม่มีสัญญาเดิมที่ยังมีเงินต้นคงเหลือ</div>}
        {(f.offsets || []).map((o, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 220px auto', gap: 8, marginTop: 6, alignItems: 'start' }}>
            <div><select className="cfg-input" value={o.investmentNo} onChange={(e) => set('offsets', f.offsets.map((x, j) => j === i ? { ...x, investmentNo: e.target.value } : x))}>
              <option value="">— เลือกสัญญาเดิม —</option>
              {openOther.map(x => <option key={x.l.investmentNo} value={x.l.investmentNo}>{x.l.contractNo} · คงเหลือ {iclMoney(x.s.leftP)}</option>)}
            </select>{err['off' + i] && <div className="dep-error" style={{ marginTop: 4 }}>{err['off' + i]}</div>}</div>
            <IvMoneyInput value={o.amount} onChange={(v) => set('offsets', f.offsets.map((x, j) => j === i ? { ...x, amount: v } : x))} />
            <button type="button" className="btn sm" onClick={() => set('offsets', f.offsets.filter((_, j) => j !== i))}>ลบ</button>
          </div>
        ))}
        {(f.offsets || []).length > 0 && (
          <div style={{ marginTop: 10, fontSize: 13 }}>ยอดหักกลบรวม <b className="mono">{iclMoney(offsetSum)}</b> · ยอดสุทธิที่จ่ายจริง <b className="mono">{iclMoney(iclNum(f.amount) - offsetSum)}</b> บาท
            {err.offsets && <div className="dep-error" style={{ marginTop: 6 }}>{err.offsets}</div>}</div>
        )}
      </IvSection>

      <IvSection title="7. หลักประกัน (ถ้ามี)" count={(f.collaterals || []).length}
        right={<button type="button" className="btn sm" onClick={() => set('collaterals', (f.collaterals || []).concat([{ type: 'PERSON', guarantor: '', desc: '', amount: '', gDate: '', rDate: '' }]))}><Icon name="plus" size={13} /> เพิ่มหลักประกัน</button>}>
        {(f.collaterals || []).length === 0 && <div className="muted" style={{ fontSize: 12 }}>— ไม่มีหลักประกัน —</div>}
        {(f.collaterals || []).map((c, i) => {
          const upd = (p) => set('collaterals', f.collaterals.map((x, j) => j === i ? { ...x, ...p } : x));
          return (
            <div key={i} className="search-card" style={{ marginTop: 8, padding: 10 }}>
              <div className="iv-form-grid c3">
                <IvField label="ชนิด"><select className="cfg-input" value={c.type} onChange={(e) => upd({ type: e.target.value })}>{Object.entries(ICL_COLL_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></IvField>
                {c.type === 'PERSON'
                  ? <IvField label="ชื่อผู้ค้ำประกัน" required><input className="cfg-input" value={c.guarantor} onChange={(e) => upd({ guarantor: e.target.value })} /></IvField>
                  : <IvField label="รายละเอียดหลักประกัน"><input className="cfg-input" value={c.desc} onChange={(e) => upd({ desc: e.target.value })} /></IvField>}
                <IvField label="มูลค่าหลักประกัน (บาท)"><IvMoneyInput value={c.amount} onChange={(v) => upd({ amount: v })} /></IvField>
                <IvField label="วันที่ค้ำ"><ThaiDateField value={c.gDate} onChange={(v) => upd({ gDate: v })} /></IvField>
                <IvField label="วันที่ปลดหลักประกัน"><ThaiDateField value={c.rDate} min={c.gDate || undefined} onChange={(v) => upd({ rDate: v })} /></IvField>
                <div style={{ display: 'flex', alignItems: 'end' }}><button type="button" className="btn sm" onClick={() => set('collaterals', f.collaterals.filter((_, j) => j !== i))}>ลบหลักประกัน</button></div>
              </div>
              {err['coll' + i] && <div className="dep-error" style={{ marginTop: 6 }}><Icon name="info" size={12} /> {err['coll' + i]}</div>}
            </div>
          );
        })}
      </IvSection>

      <IvSection title="8. หมายเหตุ">
        <textarea className="cfg-input" rows={2} style={{ width: '100%' }} value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="หมายเหตุ (ไม่บังคับ)" />
      </IvSection>

      <IvSection title="ตัวอย่างตารางชำระ" count={preview.length ? preview.length + ' งวด' : null}
        right={preview.length ? <span className="muted" style={{ fontSize: 12 }}>เงินต้นรวม {iclMoney(sumP)} · ดอกเบี้ยรวม {iclMoney(sumI)}</span> : null}>
        {preview.length === 0 ? <div className="muted" style={{ fontSize: 12 }}>กรอกวันที่เริ่ม วงเงิน จำนวนงวด และอัตราดอกเบี้ย ระบบจะแสดงตารางชำระให้ทันที</div> : (
          <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 640 }}>
            <thead><tr><th className="center" style={{ width: 60 }}>งวด</th><th className="center">วันครบกำหนด</th><th className="right">เงินต้น</th><th className="right">ดอกเบี้ย</th><th className="right">รวมชำระ</th><th className="right">เงินต้นคงเหลือ</th></tr></thead>
            <tbody>{(() => { let bal = iclNum(f.amount); return preview.map(r => { bal = iclR2(bal - r.principal); return (
              <tr key={r.id}><td className="center">{r.no}</td><td className="center mono">{window.fmt.date(r.dueDate)}</td><td className="right mono">{iclMoney(r.principal)}</td><td className="right mono">{iclMoney(r.interest)}</td><td className="right mono">{iclMoney(r.principal + r.interest)}</td><td className="right mono">{iclMoney(bal)}</td></tr>); }); })()}</tbody>
          </table></div></div>
        )}
      </IvSection>

      <div style={{ display: 'flex', gap: 8, margin: '14px 0 40px', justifyContent: 'flex-end' }}>
        <button className="btn" onClick={() => (dirty ? setAskLeave(true) : onCancel())}>ยกเลิก</button>
        {isEdit
          ? <button className="btn primary" onClick={() => submit('save')}><Icon name="check" size={14} /> บันทึกการแก้ไข</button>
          : <>
              <button className="btn" onClick={() => submit('draft')}>บันทึกร่าง</button>
              <button className="btn primary" onClick={() => submit('submit')}><Icon name="check" size={14} /> บันทึกและส่งขออนุมัติ</button>
            </>}
      </div>

      {askLeave && window.IvDiscardConfirm && <window.IvDiscardConfirm onKeep={() => setAskLeave(false)} onDiscard={onCancel} />}
      {askReason && <IclReasonModal title="ยืนยันแก้ไขสัญญาที่ออกแล้ว" sub={loan.contractNo} desc="การแก้ไขจะถูกบันทึกเป็นประวัติ และตารางชำระที่ยังไม่ถึงกำหนดจะคำนวณใหม่" okLabel="ยืนยันบันทึก"
        onClose={() => setAskReason(null)} onOk={({ reason }) => { const m = askReason; setAskReason(null); onSave.run(f, m, reason, preview, keep); }} />}
    </div>
  );
}

// ─── หน้ารายละเอียดสัญญา ──────────────────────────────────────────────
function IclDetail({ loan, pays, canEdit, onBack, onEdit, onChange, onToast, onNavigate }) {
  const s = iclSummary(loan, pays);
  const [modal, setModal] = useState(null);
  const myPays = pays.filter(p => p.investmentNo === loan.investmentNo).sort((a, b) => (a.paymentNo < b.paymentNo ? 1 : -1));
  const cst = ICL_CONTRACT_ST[loan.contractStatus];
  const canIssue = canEdit && loan.contractStatus === 'NOTISSUED' && ['approved', 'active'].includes(loan.invStatus) && !loan.cnclPending;
  // ยกเลิกสัญญา (DEC-848 (1) · รอบ 7 · FND-4899): ยกเลิกสัญญา ⇒ รายการลงทุนของสัญญาเป็น "ยกเลิก" ในขั้นเดียวกัน
  //  ถือครองแล้ว (จ่ายเงินแล้ว) ยกเลิกไม่ได้ ต้องใช้รับชำระ/ปิดหนี้ · ร่าง/รออนุมัติ/ไม่อนุมัติ/อนุมัติแล้วแต่ยังไม่จ่าย ผู้บันทึกยกเลิกเองได้ทันที ไม่ต้องผ่านขั้นอนุมัติ (DEC-854)
  const isHeld = loan.invStatus === 'active' || s.hasPay || ['matured', 'sold'].includes(loan.invStatus);
  const cancelBlock = loan.contractStatus === 'CANCELLED' || loan.cnclPending ? ''
    : isHeld ? 'ยกเลิกสัญญาไม่ได้ เพราะรายการลงทุนถือครองแล้ว (จ่ายเงินแล้ว) — ใช้เมนู “บันทึกรับชำระ” หรือปิดหนี้แทน'
    : loan.invStatus === 'cancelled' ? 'รายการลงทุนถูกยกเลิกแล้ว' : '';
  const canCancel = canEdit && loan.contractStatus !== 'CANCELLED' && !loan.cnclPending && !cancelBlock;
  //  รอบ 8 · FND-4910 (1): รายการลงทุน "รออนุมัติ" ผู้บันทึกยกเลิกเองได้ — ถอนคำขอในคิวพร้อมกัน (BR-INV-081/067 · เหมือนเมนูเงินฝากสหกรณ์อื่น)
  //  รอบ 10 (CHG-121 · DEC-854): อนุมัติแล้วยังไม่จ่ายเงิน ผู้บันทึกยกเลิกเองได้ด้วย (ต้องระบุเหตุผล · ไม่ผ่านคิว "รออนุมัติ") · จ่ายเงินแล้วยังยกเลิกไม่ได้
  const cancelDirect = ['draft', 'rejected', 'pending', 'approved'].includes(loan.invStatus);
  const issue = () => {
    const all = iclLoadLoans();
    const max = all.reduce((m, l) => Math.max(m, Number((l.contractNo || '').split('-').pop()) || 0), 0);
    // ออกสัญญาเปลี่ยนเฉพาะสถานะสัญญา — สถานะรายการลงทุนเปลี่ยนตามอนุมัติ/วันที่ลงทุนเท่านั้น (รอบ 6 · FND-4867)
    onChange({ ...loan, contractStatus: 'ISSUED', contractNo: 'CL-2569-' + iclPad(max + 1, 4), contractDate: iclToday(),
      changeLog: (loan.changeLog || []).concat([{ at: iclToday(), by: window.IV_USER, what: 'ออกสัญญา', reason: '' }]) });
    setModal(null); onToast && onToast('ออกสัญญาเรียบร้อยแล้ว');
  };
  const cancel = ({ reason }) => {
    if (cancelDirect) {   // ร่าง/รออนุมัติ/ไม่อนุมัติ: ผู้บันทึกยกเลิกเอง — สัญญาและรายการลงทุนเป็น "ยกเลิก" พร้อมกัน (รออนุมัติ: ถอนคำขอในคิว)
      if (loan.invStatus === 'pending' && window.ivaLoadApv) window.ivaSaveApv(window.ivaLoadApv().map(a => a.invId === loan.investmentNo && a.result === 'PENDING' ? { ...a, result: 'WITHDRAWN', decidedBy: window.IV_USER, decidedAt: window.ivToday(), resultNote: 'ผู้บันทึกยกเลิกสัญญาเอง: ' + reason } : a));
      onChange({ ...loan, contractStatus: 'CANCELLED', invStatus: 'cancelled', cancelled: true, cnclAt: iclToday(), cnclBy: window.IV_USER, cnclReason: reason,
        changeLog: (loan.changeLog || []).concat([{ at: iclToday(), by: window.IV_USER, what: 'ยกเลิกสัญญาและรายการลงทุน', reason }]) });
      setModal(null); onToast && onToast('ยกเลิกสัญญาและรายการลงทุนเรียบร้อยแล้ว'); return;
    }
    // ทุกสถานะที่ยังไม่จ่ายเงิน (ร่าง/รออนุมัติ/ไม่อนุมัติ/อนุมัติแล้ว) เป็น cancelDirect → ผู้บันทึกยกเลิกเองได้ทันทีไม่ผ่านคิว (DEC-854) · ส่วนส่งคำขอเข้าคิวด้านล่างเป็นทางสำรอง ปกติไม่ถูกเรียก (สถานะที่จ่ายแล้วถูก cancelBlock กั้นไว้ก่อน)
    // [ทางสำรอง] ส่งคำขอยกเลิกเข้าคิว "รออนุมัติ" — อนุมัติแล้วสัญญาและรายการลงทุนเป็น "ยกเลิก" พร้อมกัน
    const r = window.ivaSubmitApv({ type: 'CANCEL', invId: loan.investmentNo, title: 'ยกเลิกสัญญาเงินให้สหกรณ์อื่นกู้ ' + iclCoopName(loan.coopCode) + (loan.contractNo ? ' ' + loan.contractNo : ''), amount: iclNum(loan.amount), reason,
      payload: { src: 'COOPLOAN', kind: 'CANCELCONTRACT' } });
    if (!r.ok) { setModal(null); return onToast && onToast('มีคำขอยกเลิกสัญญานี้รออนุมัติอยู่แล้ว'); }
    if (window.ivaLog) window.ivaLog({ action: 'SUBMIT', invId: loan.investmentNo, summary: 'ส่งคำขอยกเลิกสัญญาและรายการลงทุน', reason });
    onChange({ ...loan, cnclPending: true,
      changeLog: (loan.changeLog || []).concat([{ at: iclToday(), by: window.IV_USER, what: 'ส่งคำขอยกเลิกสัญญา (รออนุมัติ)', reason }]) });
    setModal(null); onToast && onToast('ส่งคำขอยกเลิกสัญญาไปรออนุมัติแล้ว — สัญญาและรายการลงทุนจะเป็น “ยกเลิก” เมื่ออนุมัติ');
  };
  const goPay = () => {
    try { localStorage.setItem('invest_coop_pay_prefill', loan.investmentNo); } catch (e) {}
    if (onNavigate) onNavigate('coop-loan-payment'); else onToast && onToast('เปิดเมนู “บันทึกรับชำระเงินให้สหกรณ์อื่นกู้” เพื่อรับชำระสัญญานี้');
  };
  const kv = (k, v) => <div className="iv-field"><label className="iv-flabel">{k}</label><div style={{ fontSize: 13 }}>{v || '—'}</div></div>;
  const bankName = (c) => (window.ivBankName ? window.ivBankName(c) : c);
  return (
    <div className="cfg-srch-std" data-screen-label="รายละเอียดสัญญาเงินให้สหกรณ์อื่นกู้">
      <div className="page-actions">
        <div>
          <button className="btn ghost sm" onClick={onBack}>‹ กลับทะเบียนสัญญา</button>
          <h1 style={{ margin: '6px 0 0', fontSize: 18, fontWeight: 600 }}>{iclCoopName(loan.coopCode)}</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}><span className="mono">{loan.investmentNo}</span>{loan.contractNo && <> · สัญญา <span className="mono">{loan.contractNo}</span></>} · <span className={"pill " + cst.pill}>{cst.l}</span></div>
        </div>
        <span className="spacer" />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {canEdit && loan.contractStatus !== 'CANCELLED' && !loan.cnclPending && <button className="btn sm" onClick={onEdit}><Icon name="edit" size={13} /> แก้ไข</button>}
          {canEdit && ['draft', 'rejected'].includes(loan.invStatus) && <button className="btn sm" onClick={() => {
            const r = iclRequestApproval({ src: 'COOPLOAN', invId: loan.investmentNo, title: 'ลงทุน — เงินให้สหกรณ์อื่นกู้ ' + iclCoopName(loan.coopCode), amount: iclNum(loan.amount), fundKey: loan.fundSource, investDate: loan.investDate, assetTypeCode: iclAssetTypeCode('LOAN') });
            if (!r.ok) return onToast && onToast(r.msg);
            onChange({ ...loan, invStatus: 'pending', submittedBy: window.IV_USER, submittedAt: iclToday(), rejectReason: '' }); onToast && onToast('ส่งขออนุมัติแล้ว — ดูได้ที่เมนู “รออนุมัติ”'); }}>ส่งขออนุมัติ</button>}
          {loan.invStatus === 'pending' && <span className="pill warn">รออนุมัติที่หน้า “รออนุมัติ”</span>}
          {canIssue && <button className="btn primary sm" onClick={() => setModal('issue')}>ออกสัญญา</button>}
          {loan.contractStatus === 'ISSUED' && <button className="btn sm" onClick={() => setModal('print')}><Icon name="print" size={13} /> {iclPrintCount('CONTRACT', loan.investmentNo) ? 'พิมพ์ซ้ำ (สำเนา)' : 'พิมพ์สัญญา'}</button>}
          {loan.contractStatus === 'ISSUED' && <button className="btn sm" onClick={() => setModal('hist')}><Icon name="history" size={13} /> ประวัติการพิมพ์</button>}
          {loan.contractStatus === 'ISSUED' && canEdit && <button className="btn primary sm" onClick={goPay}>บันทึกรับชำระ</button>}
          {loan.cnclPending && <span className="pill warn">รออนุมัติยกเลิกสัญญา</span>}
          {canCancel && <button className="btn sm" style={{ color: 'var(--danger)' }} onClick={() => setModal('cancel')}>{cancelDirect ? 'ยกเลิกสัญญา' : 'ขอยกเลิกสัญญา'}</button>}
        </div>
      </div>
      {cancelBlock && canEdit && <div className="muted" style={{ fontSize: 11, margin: '-6px 0 8px' }}>{cancelBlock}</div>}
      {loan.contractStatus === 'CANCELLED' && <div className="dep-error" style={{ marginBottom: 10 }}><Icon name="info" size={13} /> ยกเลิกสัญญาเมื่อ {loan.cnclAt} โดย {loan.cnclBy} — เหตุผล: {loan.cnclReason}</div>}

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label="วงเงินกู้" value={iclMoney(loan.amount) + ' บาท'} sub={loan.installmentCount + ' งวด'} accent />
        <IvStat label="รับเงินต้นคืนแล้ว" value={iclMoney(s.paidP) + ' บาท'} tone="success" />
        <IvStat label="เงินต้นคงเหลือ" value={iclMoney(s.leftP) + ' บาท'} />
        <IvStat label="ค้างชำระเกินกำหนด" value={s.overdueCount + ' งวด'} sub={iclMoney(s.overdueAmt) + ' บาท'} tone={s.overdueCount ? 'danger' : undefined} />
      </div>

      <IvSection title="ข้อมูลสัญญา">
        <div className="iv-form-grid c4">
          {kv('สถานะรายการลงทุน', <IvPortPill status={loan.invStatus} />)}
          {kv('วันที่ลงทุน', window.fmt.date(loan.investDate))}
          {kv('วันที่เริ่มคิดดอกเบี้ย', window.fmt.date(loan.startDate))}
          {kv('วันที่ทำสัญญา', loan.contractDate ? window.fmt.date(loan.contractDate) : '')}
          {kv('อัตราดอกเบี้ย', ICL_RATE_TYPES[loan.rateType] + ' ' + iclNum(loan.rate) + '% ต่อปี')}
          {kv('วิธีคิดดอกเบี้ย', 'ตามจำนวนวันจริง ÷ ' + ICL_DAYBASE)}
          {kv('วิธีผ่อน', ICL_METHODS[loan.repaymentMethod])}
          {kv('วันชำระรายเดือน', loan.payDay ? 'วันที่ ' + loan.payDay : '')}
          {kv('วิธีจ่ายเงินกู้', ICL_DISBURSE[loan.disburseMethod])}
          {kv('ธนาคารที่จ่าย', loan.disburseBank ? bankName(loan.disburseBank) + ' ' + (loan.disburseAcct || '') : '')}
          {kv('ธนาคารผู้กู้', loan.borrowerBank ? bankName(loan.borrowerBank) + ' ' + (loan.borrowerAcct || '') : '')}
          {kv('แหล่งเงิน', loan.fundSource)}
          {kv('ค่าปรับชำระล่าช้า', loan.lateRate !== '' ? loan.lateRate + '%' : 'ไม่ได้ตั้ง')}
        </div>
        {(loan.rateRows || []).length > 0 && loan.rateType !== 'FIXED' && <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>เปลี่ยนอัตรา: {loan.rateRows.map(r => window.fmt.date(r.date) + ' → ' + r.rate + '%').join(' · ')}</div>}
        {loan.note && <div style={{ fontSize: 12, marginTop: 8 }}>หมายเหตุ: {loan.note}</div>}
      </IvSection>

      {((loan.offsets || []).length > 0 || (loan.collaterals || []).length > 0) && (
        <IvSection title="หักกลบ / หลักประกัน">
          {(loan.offsets || []).map((o, i) => <div key={i} style={{ fontSize: 13 }}>หักกลบสัญญาเดิม <span className="mono">{(iclLoadLoans().find(l => l.investmentNo === o.investmentNo) || {}).contractNo || o.investmentNo}</span> จำนวน <b className="mono">{iclMoney(o.amount)}</b> บาท</div>)}
          {(loan.collaterals || []).map((c, i) => <div key={i} style={{ fontSize: 13, marginTop: 4 }}>{ICL_COLL_TYPES[c.type]}: {c.type === 'PERSON' ? c.guarantor : c.desc || '—'}{c.amount !== '' && c.amount != null ? ' · มูลค่า ' + iclMoney(c.amount) : ''}{c.rDate ? ' · ปลดแล้ว ' + window.fmt.date(c.rDate) : ''}</div>)}
        </IvSection>
      )}

      <IvSection title="ตารางชำระ" count={s.rows.length + ' งวด'}>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 900 }}>
          <thead><tr><th className="center" style={{ width: 56 }}>งวด</th><th className="center">วันครบกำหนด</th><th className="right">เงินต้น</th><th className="right">ดอกเบี้ย</th><th className="right">รวมต้องชำระ</th><th className="right">รับแล้ว (ต้น/ดอก/ปรับ)</th><th className="center">สถานะ</th></tr></thead>
          <tbody>
            {s.rows.length === 0 && <tr><td colSpan="7" className="empty-state" style={{ padding: 24 }}>— ยังไม่มีตารางชำระ —</td></tr>}
            {s.rows.map(r => (
              <tr key={r.id}>
                <td className="center">{r.no}</td><td className="center mono">{window.fmt.date(r.dueDate)}</td>
                <td className="right mono">{iclMoney(r.principal)}</td><td className="right mono">{iclMoney(r.interestDue)}{r.waived && <div className="muted" style={{ fontSize: 10 }}>ไม่เรียกเก็บ (ปิดหนี้ก่อนกำหนด)</div>}</td>
                <td className="right mono">{iclMoney(r.principal + r.interestDue)}</td>
                <td className="right mono" style={{ fontSize: 12 }}>{iclMoney(r.paidP)} / {iclMoney(r.paidI)} / {iclMoney(r.paidN)}</td>
                <td className="center"><span className={"pill " + ICL_SCHED_ST[r.status].pill}>{ICL_SCHED_ST[r.status].l}</span>{r.overdue && <span className="pill bad" style={{ marginLeft: 4 }}>เกินกำหนด</span>}</td>
              </tr>
            ))}
          </tbody>
        </table></div></div>
      </IvSection>

      <IvSection title="ประวัติการรับชำระของสัญญานี้" count={myPays.length}>
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>เลขที่ใบเสร็จ</th><th className="center">วันที่รับ</th><th className="right">จำนวนเงินรวม</th><th className="center">สถานะ</th></tr></thead>
          <tbody>
            {myPays.length === 0 && <tr><td colSpan="4" className="empty-state" style={{ padding: 20 }}>— ยังไม่มีการรับชำระ —</td></tr>}
            {myPays.map(p => <tr key={p.paymentNo}><td className="mono">{p.receiptNo}</td><td className="center mono">{window.fmt.date(p.date)}</td><td className="right mono">{iclMoney(p.total)}</td><td className="center">{p.status === 'ACTIVE' ? <span className="pill ok">มีผล</span> : <span className="pill bad">ยกเลิกแล้ว</span>}</td></tr>)}
          </tbody>
        </table></div>
      </IvSection>

      {(loan.changeLog || []).length > 0 && (
        <IvSection title="ประวัติการแก้ไข" count={loan.changeLog.length}>
          {loan.changeLog.slice().reverse().map((c, i) => <div key={i} style={{ fontSize: 12.5, padding: '4px 0', borderBottom: '1px solid var(--line, #eee)' }}><span className="mono">{c.at}</span> · {c.by} · <b>{c.what}</b>{c.reason ? ' — เหตุผล: ' + c.reason : ''}</div>)}
        </IvSection>
      )}

      {modal === 'issue' && <IclConfirmModal title="ออกสัญญา?" sub={iclCoopName(loan.coopCode)} okLabel="ยืนยันออกสัญญา" onOk={issue} onClose={() => setModal(null)}>
        ระบบจะกำหนดเลขที่สัญญาเรียงต่อเนื่องและวันที่ทำสัญญาเป็นวันนี้ ({window.fmt.date(iclToday())}) — หลังออกสัญญา การแก้ไขต้องระบุเหตุผล</IclConfirmModal>}
      {modal === 'cancel' && <IclReasonModal title={cancelDirect ? 'ยกเลิกสัญญา' : 'ขอยกเลิกสัญญา'} sub={loan.contractNo || loan.investmentNo} danger okLabel={cancelDirect ? 'ยืนยันยกเลิกสัญญา' : 'ส่งคำขอยกเลิกสัญญา'}
        desc={cancelDirect ? 'ยกเลิกสัญญาแล้ว รายการลงทุนของสัญญานี้จะเป็น “ยกเลิก” พร้อมกัน และย้อนกลับไม่ได้ — ระบบบันทึกผู้ยกเลิกและวันเวลาไว้' + (loan.invStatus === 'pending' ? ' · คำขออนุมัติที่รออยู่จะถูกถอนพร้อมกัน' : loan.invStatus === 'approved' ? ' · สัญญานี้อนุมัติแล้วแต่ยังไม่จ่ายเงิน ยกเลิกได้ทันทีโดยไม่ต้องรออนุมัติอีกครั้ง (ต้องระบุเหตุผล)' : '')
          :'รายการลงทุนของสัญญานี้อนุมัติแล้ว (ยังไม่จ่ายเงิน) — การยกเลิกต้องผ่านการอนุมัติ คำขอจะไปรออนุมัติที่หน้า “รออนุมัติ” (ผู้อนุมัติเป็นผู้ใช้อีกคน) เมื่ออนุมัติแล้วสัญญาและรายการลงทุนจะเป็น “ยกเลิก” พร้อมกัน'}
        onClose={() => setModal(null)} onOk={cancel} />}
      {modal === 'print' && <IclPrintModal kind="CONTRACT" loan={loan} rows={s.rows} onClose={() => setModal(null)} onPrinted={() => { setModal(null); onToast && onToast('บันทึกประวัติการพิมพ์สัญญาแล้ว'); }} />}
      {modal === 'hist' && <IclPrintHistoryModal type="CONTRACT" refNo={loan.investmentNo} title={loan.contractNo} onClose={() => setModal(null)} />}
    </div>
  );
}

// ─── หน้าหลัก: ทะเบียนสัญญา ───────────────────────────────────────────
function CoopLoanPage({ onToast, onNavigate, canEdit = true, denied = false }) {
  const [boot, setBoot] = useState({ state: 'loading', loans: [], pays: [], setting: null, msg: '' });
  const [view, setView] = useState({ mode: 'list', no: null });
  const F0 = { q: '', status: '', coop: '' };
  const [f, setF] = useState(F0); const [qf, setQf] = useState(F0);
  const [page, setPage] = useState(1); const PAGE = 10;
  const [sort, setSort] = useState({ k: 'investmentNo', dir: 'desc' });

  const load = () => {
    setBoot(b => ({ ...b, state: 'loading' }));
    setTimeout(() => {
      try {
        const loans = iclLoadLoans(); const pays = iclLoadPays(); const setting = iclLoadSetting();
        setBoot({ state: 'ok', loans, pays, setting, msg: '' });
      } catch (e) { setBoot(b => ({ ...b, state: 'error', msg: e.message })); }
    }, 250);
  };
  useEffect(load, []);

  if (denied) return <div className="cfg-srch-std"><IclStateBox kind="denied" /></div>;
  if (boot.state === 'loading') return <div className="cfg-srch-std"><IclStateBox kind="loading" /></div>;
  if (boot.state === 'error') return <div className="cfg-srch-std"><IclStateBox kind="error" text={boot.msg} onRetry={() => { try { localStorage.removeItem(ICL_KEYS.loans); localStorage.removeItem(ICL_KEYS.pays); } catch (e) {} load(); }} /></div>;
  const { loans, pays, setting } = boot;
  const persistLoans = (next) => { setBoot(b => ({ ...b, loans: next })); iclSaveLoans(next); };

  const saveForm = {
    toast: onToast,
    run: (f0, mode, reason, preview, keep) => {
      const isEdit = view.mode === 'edit';
      const base = isEdit ? loans.find(l => l.investmentNo === view.no) : null;
      const no = isEdit ? base.investmentNo : 'INV-2569-' + iclPad(loans.reduce((m, l) => Math.max(m, Number(l.investmentNo.split('-').pop()) || 0), 100) + 1, 4);
      const schedule = preview.map(r => { const k = keep.find(x => x.no === r.no); return k ? { ...r, id: k.id, waived: k.waived } : { ...r, id: no + '-' + iclPad(r.no, 3) }; });
      const rec = { ...(base || { createdBy: window.IV_USER, createdAt: iclToday(), changeLog: [], contractStatus: 'NOTISSUED', invStatus: 'draft' }), ...f0, investmentNo: no, schedule };
      rec.invStatus = isEdit ? base.invStatus : 'draft';
      let sentMsg = '';
      if (!isEdit && mode === 'submit') {
        const r = iclRequestApproval({ src: 'COOPLOAN', invId: no, title: 'ลงทุน — เงินให้สหกรณ์อื่นกู้ ' + iclCoopName(rec.coopCode), amount: iclNum(rec.amount), fundKey: rec.fundSource, investDate: rec.investDate, assetTypeCode: iclAssetTypeCode('LOAN') });
        if (r.ok) { rec.invStatus = 'pending'; rec.submittedBy = window.IV_USER; rec.submittedAt = iclToday(); } else sentMsg = r.msg;
      }
      if (isEdit && reason) rec.changeLog = (base.changeLog || []).concat([{ at: iclToday(), by: window.IV_USER, what: 'แก้ไขสัญญา', reason }]);
      persistLoans(isEdit ? loans.map(l => l.investmentNo === no ? rec : l) : [rec].concat(loans));
      onToast && onToast(sentMsg || (isEdit ? 'บันทึกการแก้ไขสัญญาแล้ว' : mode === 'submit' ? 'บันทึกและส่งขออนุมัติแล้ว — ดูได้ที่เมนู “รออนุมัติ”' : 'บันทึกร่างแล้ว'));
      setView({ mode: 'detail', no });
    },
  };

  if (view.mode === 'new') return <IclForm loans={loans} pays={pays} setting={setting} onCancel={() => setView({ mode: 'list' })} onSave={saveForm} />;
  const cur = view.no ? loans.find(l => l.investmentNo === view.no) : null;
  if (view.mode === 'edit' && cur) return <IclForm loan={cur} loans={loans} pays={pays} setting={setting} onCancel={() => setView({ mode: 'detail', no: cur.investmentNo })} onSave={saveForm} />;
  if (view.mode === 'detail' && cur) return <IclDetail loan={cur} pays={pays} canEdit={canEdit} onBack={() => setView({ mode: 'list' })} onEdit={() => setView({ mode: 'edit', no: cur.investmentNo })}
    onChange={(rec) => persistLoans(loans.map(l => l.investmentNo === rec.investmentNo ? rec : l))} onToast={onToast} onNavigate={onNavigate} />;

  // ── รายการ ──
  const withSum = loans.map(l => ({ l, s: iclSummary(l, pays) }));
  const shown = withSum.filter(({ l }) => {
    if (qf.status && l.contractStatus !== qf.status) return false;
    if (qf.coop && l.coopCode !== qf.coop) return false;
    if (!qf.q.trim()) return true;
    const n = qf.q.toLowerCase();
    return [l.investmentNo, l.contractNo, iclCoopName(l.coopCode)].some(v => String(v ?? '').toLowerCase().includes(n));
  }).sort((a, b) => {
    const g = (x) => sort.k === 'amount' ? x.l.amount : sort.k === 'leftP' ? x.s.leftP : sort.k === 'coop' ? iclCoopName(x.l.coopCode) : x.l[sort.k] || '';
    return (g(a) < g(b) ? -1 : g(a) > g(b) ? 1 : 0) * (sort.dir === 'asc' ? 1 : -1);
  });
  const pages = Math.max(1, Math.ceil(shown.length / PAGE)); const pg = Math.min(page, pages);
  const rowsView = shown.slice((pg - 1) * PAGE, pg * PAGE);
  const act = withSum.filter(x => x.l.contractStatus === 'ISSUED');
  const sortTh = (k, label, cls) => <th className={cls} style={{ cursor: 'pointer' }} onClick={() => setSort(s => ({ k, dir: s.k === k && s.dir === 'desc' ? 'asc' : 'desc' }))}>{label}{sort.k === k ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}</th>;

  return (
    <div className="cfg-srch-std" data-screen-label="ทะเบียนสัญญาเงินให้สหกรณ์อื่นกู้">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>สัญญาเงินให้สหกรณ์อื่นกู้</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ทะเบียนสัญญาให้กู้สหกรณ์อื่น · ตารางชำระ · ออกสัญญาและพิมพ์ — เป็นเมนูของระบบลงทุนโดยเฉพาะ ไม่เกี่ยวกับระบบเงินกู้สมาชิก</div>
        </div>
        <span className="spacer" />
        {canEdit && <button className="btn primary sm" onClick={() => setView({ mode: 'new' })}><Icon name="plus" /> สร้างรายการให้กู้</button>}
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label="สัญญาที่ออกแล้ว" value={act.length + ' สัญญา'} accent />
        <IvStat label="เงินต้นคงเหลือรวม" value={iclMoney(act.reduce((a, x) => a + x.s.leftP, 0)) + ' บาท'} />
        <IvStat label="ค้างชำระเกินกำหนด" value={act.reduce((a, x) => a + x.s.overdueCount, 0) + ' งวด'} sub={iclMoney(act.reduce((a, x) => a + x.s.overdueAmt, 0)) + ' บาท'} tone={act.some(x => x.s.overdueCount) ? 'danger' : undefined} />
        <IvStat label="รอออกสัญญา" value={withSum.filter(x => x.l.contractStatus === 'NOTISSUED').length + ' รายการ'} tone="warning" />
      </div>

      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาเลขที่รายการ, เลขที่สัญญา, ชื่อสหกรณ์..."
          onSearch={() => { setQf(f); setPage(1); }} onReset={() => { setF(F0); setQf(F0); setPage(1); }} count={shown.length} total={loans.length}>
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}>
            <option value="">ทุกสถานะสัญญา</option>{Object.entries(ICL_CONTRACT_ST).map(([k, v]) => <option key={k} value={k}>{v.l}</option>)}
          </select>
          <select className="filter-select" value={f.coop} onChange={(e) => setF(s => ({ ...s, coop: e.target.value }))}>
            <option value="">ทุกสหกรณ์</option>{iclCoops().map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </IvCfgToolbar>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1060 }}>
          <thead><tr>
            {sortTh('investmentNo', 'เลขที่รายการ')}{sortTh('coop', 'สหกรณ์ผู้กู้')}<th>เลขที่สัญญา</th>{sortTh('amount', 'วงเงินกู้', 'right')}
            <th className="center">อัตรา</th><th>วิธีผ่อน</th>{sortTh('leftP', 'เงินต้นคงเหลือ', 'right')}<th className="center">สถานะรายการ</th><th className="center">สถานะสัญญา</th><th className="center" style={{ width: 80 }}>จัดการ</th>
          </tr></thead>
          <tbody>
            {loans.length === 0 && <tr><td colSpan="10" className="empty-state" style={{ padding: 28 }}>— ยังไม่มีสัญญาเงินให้สหกรณ์อื่นกู้ กด “สร้างรายการให้กู้” เพื่อเริ่มต้น —</td></tr>}
            {loans.length > 0 && rowsView.length === 0 && <tr><td colSpan="10" className="empty-state" style={{ padding: 28 }}>— ไม่พบสัญญาตามเงื่อนไข —</td></tr>}
            {rowsView.map(({ l, s }) => (
              <tr key={l.investmentNo} className="clickable" onClick={() => setView({ mode: 'detail', no: l.investmentNo })}>
                <td className="mono">{l.investmentNo}</td>
                <td>{iclCoopName(l.coopCode)}{s.overdueCount > 0 && l.contractStatus === 'ISSUED' && <div><span className="pill bad" style={{ height: 18, padding: '0 6px' }}>ค้าง {s.overdueCount} งวด</span></div>}</td>
                <td className="mono">{l.contractNo || '—'}</td>
                <td className="right mono">{iclMoney(l.amount)}</td>
                <td className="center mono" style={{ fontSize: 12 }}>{iclNum(l.rate)}%<div className="muted" style={{ fontSize: 10 }}>{ICL_RATE_TYPES[l.rateType]}</div></td>
                <td style={{ fontSize: 12 }}>{ICL_METHODS[l.repaymentMethod].split(' (')[0]}<div className="muted" style={{ fontSize: 10 }}>{l.installmentCount} งวด</div></td>
                <td className="right mono">{l.contractStatus === 'ISSUED' ? iclMoney(s.leftP) : '—'}</td>
                <td className="center"><IvPortPill status={l.invStatus} /></td>
                <td className="center"><span className={"pill " + ICL_CONTRACT_ST[l.contractStatus].pill}>{ICL_CONTRACT_ST[l.contractStatus].l}</span></td>
                <td className="center"><IvRowViewBtn onClick={() => setView({ mode: 'detail', no: l.investmentNo })} /></td>
              </tr>
            ))}
          </tbody>
        </table></div></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12 }}>
          <span className="muted">แสดง {shown.length ? (pg - 1) * PAGE + 1 : 0}–{Math.min(pg * PAGE, shown.length)} จาก {shown.length} รายการ · หน้าละ {PAGE} รายการ</span>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn sm" disabled={pg <= 1} onClick={() => setPage(pg - 1)}>‹ ก่อนหน้า</button>
          <span>หน้า {pg} / {pages}</span>
          <button className="btn sm" disabled={pg >= pages} onClick={() => setPage(pg + 1)}>ถัดไป ›</button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, {
  CoopLoanPage,
  // ตัวช่วยกลางของกลุ่มเงินให้สหกรณ์อื่นกู้ (451/452 ใช้ร่วม)
  ICL_KEYS, ICL_DAYBASE, ICL_METHODS, ICL_RATE_TYPES, ICL_CONTRACT_ST, ICL_SCHED_ST,
  iclRead, iclWrite, iclR2, iclPad, iclMoney, iclNum, iclToday, iclDays, iclCoops, iclCoopName, iclAssetTypeCode, iclRequestApproval,
  iclBuildSchedule, iclRows, iclSummary, iclPenaltyDue, iclRateAt, iclInterestBetween,
  iclLoadLoans, iclSaveLoans, iclLoadPays, iclSavePays, iclLoadSetting, iclSaveSetting, iclSeedSetting,
  iclPrintCount, iclLogPrint, IclStateBox, IclReasonModal, IclConfirmModal, IclPrintModal, IclPrintHistoryModal,
});
})();
