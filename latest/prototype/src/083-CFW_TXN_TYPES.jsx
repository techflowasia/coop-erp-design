// ════════════════════════════════════════════════════════════════════
//  ระบบงานบัญชี — สูตรกระดาษทำการกระแสเงินสด (Cash Flow Working-Paper Formula)
//
//  แต่ละรายการ = บัญชีในงบฐานะการเงิน กำหนดว่า
//    · เดบิต / เครดิต  ดึงยอดเคลื่อนไหวของบัญชีใด (คิดยอดแบบไหน)
//    · ยกมา           บัญชีที่ใช้หายอดยกมาต้นงวด
//  ใช้ทำงบกระแสเงินสดแบบวิธีทางอ้อม
//
//  รูปแบบที่เก็บ (คั่นด้วย ,): +drcr(110101)  -crdr(110200)  +dr(..)  +cr(..)  ช่วง 110111-110112
//    drcr = เดบิต − เครดิต · crdr = เครดิต − เดบิต · dr = ยอดเดบิต · cr = ยอดเครดิต
//  บัญชีคุม = รวมบัญชีย่อยทั้งหมดใต้บัญชีนั้น
// ════════════════════════════════════════════════════════════════════

window.CFW_FN = [
  { v: 'drcr', l: 'เดบิต − เครดิต', s: 'Dr−Cr' },
  { v: 'crdr', l: 'เครดิต − เดบิต', s: 'Cr−Dr' },
  { v: 'dr',   l: 'ยอดเดบิต',       s: 'Dr' },
  { v: 'cr',   l: 'ยอดเครดิต',      s: 'Cr' },
];

// ─── ค่าตั้งต้น — อ้างอิงรหัสในผังบัญชีของระบบ ─────────────────────────
const _cfwRow = (id, name, code) => ({ id, name, debit: '+drcr(' + code + ')', credit: '+crdr(' + code + ')', carry: code, enabled: true });
window.CFW_ROWS_SEED = [
  _cfwRow('CFW-1',  'เงินสดและรายการเทียบเท่าเงินสด', '110100'),
  _cfwRow('CFW-2',  'ลูกหนี้เงินให้กู้',                '110200'),
  _cfwRow('CFW-3',  'ดอกเบี้ยค้างรับ',                 '110300'),
  _cfwRow('CFW-4',  'ที่ดิน อาคารและอุปกรณ์',           '120100'),
  _cfwRow('CFW-5',  'สินทรัพย์ไม่มีตัวตน',              '120200'),
  _cfwRow('CFW-6',  'เงินรับฝาก',                      '210100'),
  _cfwRow('CFW-7',  'เจ้าหนี้และค่าใช้จ่ายค้างจ่าย',      '210200'),
  _cfwRow('CFW-8',  'หนี้สินไม่หมุนเวียน',              '220000'),
  _cfwRow('CFW-9',  'ทุนเรือนหุ้น',                    '310000'),
  _cfwRow('CFW-10', 'ทุนสำรอง',                        '320000'),
  _cfwRow('CFW-11', 'ทุนสะสมตามข้อบังคับ',              '330000'),
  _cfwRow('CFW-12', 'กำไร (ขาดทุน) สะสม',               '340000'),
];

// ─── ชุดกระดาษทำการ (ประเภททำการ) ────────────────────────────────────
//  เดบิต,เครดิต = ชุดรวม · แยกกิจกรรม = ดำเนินงาน / กิจกรรมลงทุน / กิจกรรมจัดหาเงิน (แต่ละชุดมีรายการของตัวเอง)
window.CFW_TXN_TYPES = ['เดบิต,เครดิต', 'แยกกิจกรรม'];
window.CFW_SUB = { 'เดบิต,เครดิต': ['เดบิต', 'เครดิต'], 'แยกกิจกรรม': ['ดำเนินงาน', 'กิจกรรมลงทุน', 'กิจกรรมจัดหาเงิน'] };
window.cfwSetKey = (type, sub) => type === 'แยกกิจกรรม' ? ({ 'ดำเนินงาน': 'op', 'กิจกรรมลงทุน': 'inv', 'กิจกรรมจัดหาเงิน': 'fin' })[sub] || 'op' : 'all';
window.CFW_SET_LABEL = { all: 'เดบิต,เครดิต', op: 'แยกกิจกรรม · ดำเนินงาน', inv: 'แยกกิจกรรม · กิจกรรมลงทุน', fin: 'แยกกิจกรรม · กิจกรรมจัดหาเงิน' };

// ─── ค่าตั้งต้นของแต่ละชุด (ชุดรวม = ทุกรายการ · แยกกิจกรรม = เฉพาะบัญชีของกิจกรรมนั้น) ──
//  การจัดกลุ่มตามหลักงบกระแสเงินสดวิธีทางอ้อม — รอสหกรณ์ยืนยัน (เช่น เงินรับฝาก)
const CFW_SET_CODES = {
  op:  ['110200', '110300', '210100', '210200', '340000'],
  inv: ['120100', '120200'],
  fin: ['220000', '310000', '320000', '330000'],
};
const _cfwSeedRows = (k) => window.CFW_ROWS_SEED
  .filter(r => !k || k === 'all' || (CFW_SET_CODES[k] || []).includes(r.carry))
  .map(r => ({ ...r, id: window.cfwUid() }));

// ─── เก็บข้อมูล (รุ่น 4: แยกตามชุด และค่าตั้งต้นต่างกันตามกิจกรรม) ─────────
const CFW_KEY4 = 'acct_cfworksheet_v4';
window.cfwLoadSets = function () {
  let s = null;
  try { const raw = localStorage.getItem(CFW_KEY4); if (raw) s = JSON.parse(raw); } catch (e) {}
  if (!s) {
    s = {};
    try { const v3 = localStorage.getItem('acct_cfworksheet_v3'); if (v3) { const o = JSON.parse(v3); if (Array.isArray(o.all)) s.all = o.all; } } catch (e) {}
    try { if (!s.all) { const v2 = localStorage.getItem('acct_cfworksheet_v2'); if (v2) s.all = JSON.parse(v2); } } catch (e) {}
  }
  ['all', 'op', 'inv', 'fin'].forEach(k => { if (!Array.isArray(s[k])) s[k] = _cfwSeedRows(k); });
  return s;
};
window.cfwSaveSets = function (s) { try { localStorage.setItem(CFW_KEY4, JSON.stringify(s)); } catch (e) {} };
window.cfwSeedSet = _cfwSeedRows;
let _cfwSeq = 0;
window.cfwUid = () => 'CFW-' + Date.now().toString(36) + '-' + (++_cfwSeq);

// ─── ผังบัญชี ──────────────────────────────────────────────────────
window.cfwAccounts = function () {
  return (window.coaFlatAccounts ? window.coaFlatAccounts() : []).filter(a => a.enabled !== false && /^\d+$/.test(String(a.code)));
};
window.cfwAcctName = function (arg) {
  arg = String(arg || '');
  if (arg.includes('-')) { const [a, b] = arg.split('-'); return 'ช่วงรหัส ' + a + ' – ' + b; }
  const a = window.cfwAccounts().find(x => String(x.code) === arg);
  return a ? a.name : '';
};
// รหัสลงรายการที่อยู่ใต้ arg (รหัสเดี่ยว · บัญชีคุม = ทุกบัญชีย่อย · ช่วงรหัส)
window.cfwCodesInArg = function (arg) {
  arg = String(arg).replace(/\s/g, '');
  const accts = window.cfwAccounts();
  if (arg.includes('-')) {
    const [lo, hi] = arg.split('-').map(Number);
    return accts.filter(a => a.kind !== 'control' && Number(a.code) >= lo && Number(a.code) <= hi).map(a => String(a.code));
  }
  const tree = (window.coaLoadTree ? window.coaLoadTree(window.COA_CURRENT_YEAR) : null) || window.COA_SEED || [];
  let hit = null;
  const find = (ns) => (ns || []).forEach(n => { if (hit) return; if (String(n.code) === arg) hit = n; else find(n.children); });
  find(tree);
  if (!hit) return [arg];
  const out = [];
  const walk = (n) => { if (!(n.children || []).length) out.push(String(n.code)); (n.children || []).forEach(walk); };
  walk(hit);
  return out.length ? out : [arg];
};
window.cfwArgValid = function (arg) {
  arg = String(arg || '').replace(/\s/g, '');
  if (!/^\d+(-\d+)?$/.test(arg)) return false;
  if (arg.includes('-')) { const [a, b] = arg.split('-').map(Number); return a <= b; }
  return window.cfwAccounts().some(a => String(a.code) === arg);
};

// ─── ตรวจแถว (ตอนบันทึก) → { name, debit, credit, carry } ข้อความผิดของแต่ละช่อง ──
window.cfwRowErrors = function (row) {
  const e = {};
  const fCheck = (col, label) => {
    const raw = String(row[col] || '').trim(); if (!raw) return;
    for (const t of window.cfwParseTerms(raw)) {
      if (t.bad) { e[col] = label + ': รูปแบบสูตรไม่ถูกต้อง “' + t.raw + '”'; return; }
      if (!window.cfwArgValid(t.arg)) { e[col] = label + ': ไม่พบรหัสบัญชี ' + t.arg + ' ในผังบัญชี'; return; }
    }
  };
  if (!String(row.name || '').trim()) e.name = 'ยังไม่ได้ระบุชื่อบัญชี';
  fCheck('debit', 'เดบิต'); fCheck('credit', 'เครดิต');
  for (const a of window.cfwSplitCarry(row.carry)) {
    if (!window.cfwArgValid(a)) { e.carry = 'ยกมา: ' + (/^\d+(-\d+)?$/.test(a) ? 'ไม่พบรหัสบัญชี ' + a + ' ในผังบัญชี' : 'รูปแบบรหัสไม่ถูกต้อง “' + a + '”'); break; }
  }
  return e;
};
window.cfwRowBlank = (r) => !String(r.name || '').trim() && !String(r.debit || '').trim() && !String(r.credit || '').trim() && !String(r.carry || '').trim();

// ─── แปลง สูตร ⇄ รายการองค์ประกอบ ──────────────────────────────────
window.cfwParseTerms = function (formula) {
  if (!formula) return [];
  return String(formula).split(',').map(t => t.trim()).filter(Boolean).map(t => {
    const m = t.match(/^([+\-]?)\s*(drcr|crdr|dr|cr)\s*\(\s*([0-9]+(?:\s*-\s*[0-9]+)?)\s*\)$/i);
    if (!m) return { raw: t, bad: true };
    return { sign: m[1] === '-' ? -1 : 1, fn: m[2].toLowerCase(), arg: m[3].replace(/\s/g, ''), raw: t };
  });
};
window.cfwJoinTerms = (terms) => (terms || []).map(t => (t.sign < 0 ? '-' : '+') + t.fn + '(' + t.arg + ')').join(',');
window.cfwSplitCarry = (s) => String(s || '').split(',').map(x => x.replace(/\s/g, '')).filter(Boolean);

// ─── ยอดจริง: ยอดยกมาต้นปี + รายการบัญชีที่ผ่านรายการแล้ว ───────────────
let _cfwBal = null;
window.cfwResetBalances = () => { _cfwBal = null; };
function _cfwBalances() {
  if (_cfwBal) return _cfwBal;
  const move = {}, open = {};
  (window.jvLoad ? window.jvLoad() : []).filter(v => v.status === 'posted').forEach(v => (v.lines || []).forEach(l => {
    const k = String(l.acct || ''); if (!k) return;
    const m = move[k] || (move[k] = { dr: 0, cr: 0 });
    m.dr += Number(l.dr || 0); m.cr += Number(l.cr || 0);
  }));
  (window.obBuildRows ? window.obBuildRows() : []).forEach(r => { open[String(r.code)] = Number(r.closeDr || 0) - Number(r.closeCr || 0); });
  _cfwBal = { move, open };
  return _cfwBal;
}
window.cfwEvalTerm = function (term) {
  if (!term || term.bad) return 0;
  const b = _cfwBalances();
  let dr = 0, cr = 0;
  window.cfwCodesInArg(term.arg).forEach(c => { const m = b.move[c]; if (m) { dr += m.dr; cr += m.cr; } });
  const v = term.fn === 'drcr' ? dr - cr : term.fn === 'crdr' ? cr - dr : term.fn === 'dr' ? dr : cr;
  return (term.sign < 0 ? -1 : 1) * v;
};
window.cfwEvalFormula = (f) => window.cfwParseTerms(f).reduce((s, t) => s + window.cfwEvalTerm(t), 0);
window.cfwEvalOpeningArg = function (arg) {
  const b = _cfwBalances();
  return window.cfwCodesInArg(arg).reduce((s, c) => s + (b.open[c] || 0), 0);
};
window.cfwEvalOpening = (str) => window.cfwSplitCarry(str).reduce((s, a) => s + window.cfwEvalOpeningArg(a), 0);
window.cfwComputeRow = function (row) {
  const debit = window.cfwEvalFormula(row.debit);
  const credit = window.cfwEvalFormula(row.credit);
  const opening = window.cfwEvalOpening(row.carry);
  const change = debit - credit;
  return { opening, debit, credit, change, ending: opening + change };
};
