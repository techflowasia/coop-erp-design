// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงิน › รับ–จ่ายเงิน — บันทึกทำรายการธนาคาร
//  ฝาก / ถอน / โอน กับบัญชีธนาคารของสหกรณ์ (ทะเบียนจากหน้า "รายการธนาคาร")
// ════════════════════════════════════════════════════════════════════
const { useState: btUseState, useMemo: btUseMemo, useRef: btUseRef } = React;

const BT_KINDS = [
  { v: 'ฝากเงิน',       sign: +1 },
  { v: 'ถอนเงิน',       sign: -1 },
  { v: 'โอนเงินเข้า',   sign: +1 },
  { v: 'โอนเงินออก',    sign: -1 },
  { v: 'ดอกเบี้ยรับ',   sign: +1 },
  { v: 'ค่าธรรมเนียม',  sign: -1 },
];
// คำแนะนำช่องหมายเหตุ ตามประเภทรายการ
const BT_NOTE_HINT = {
  'ฝากเงิน': 'เช่น นำฝากเงินสดรับชำระหนี้ประจำวัน',
  'ถอนเงิน': 'เช่น ถอนเงินสดเตรียมจ่ายเงินกู้',
  'โอนเงินเข้า': 'เช่น รับโอนเงินจากบัญชี … / หน่วยงานต้นสังกัด',
  'โอนเงินออก': 'เช่น โอนชำระค่าสาธารณูปโภคประจำเดือน',
  'ดอกเบี้ยรับ': 'เช่น ดอกเบี้ยเงินฝากงวด …',
  'ค่าธรรมเนียม': 'เช่น ค่าธรรมเนียมโอนเงินต่างธนาคาร',
};
const BT_BRANCH = ['สำนักงานใหญ่', 'สาขาหลักสี่', 'สาขาปากเกร็ด', 'สาขาบางรัก'];

// ทะเบียนบัญชีชุดเดียวกับเมนู "รายการธนาคาร" (baLoad = ค่าที่บันทึกไว้ หรือ BA_SEED ทั้งหมด)
const btAccts = () => {
  if (typeof window.baLoad === 'function') { try { const l = window.baLoad(); if (l && l.length) return l; } catch (e) {} }
  try { const s = JSON.parse(localStorage.getItem('coop.bankAccounts.v1')); if (s && s.length) return s; } catch (e) {}
  return (window.BA_SEED_PUBLIC || [
    { id: 'b1', bankName: 'ธ. กรุงไทย จำกัด (มหาชน)', branch: 'สาขา ไปรษณีย์ไทย (กสท)', acctNo: '093-6-01847-2',
      acctName: 'สหกรณ์ออมทรัพย์ กสท จำกัด', type: 'กระแสรายวัน', passbook: '—', coopBal: 8452310.55,
      lastTxn: 'โอนเงินกู้สามัญ 12 ราย', status: 'ใช้งาน' },
  ]);
};
const BT_BANKNAME = { '006': 'ธ. กรุงไทย จำกัด (มหาชน)', '004': 'ธ. กสิกรไทย จำกัด (มหาชน)', '002': 'ธ. กรุงเทพ จำกัด (มหาชน)',
  '014': 'ธ. ไทยพาณิชย์ จำกัด (มหาชน)', '011': 'ธ. ทหารไทยธนชาต จำกัด (มหาชน)', '030': 'ธ. ออมสิน', '034': 'ธ.ก.ส.' };
const btBank = (a) => a.bankName || BT_BANKNAME[a.bankCode] || '—';
const btMoney = (n) => (Number(n) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// วันทำการ / ผู้ทำรายการ / สาขา / เครื่อง — มาจากเปิดงานประจำวัน (DaySession) และผู้ใช้ที่ล็อกอิน
const btDS = () => window.DaySession || null;
const btTodayISO = () => { const d = btDS(); if (d && d.todayISO) return d.todayISO(); const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const btThDate = (iso) => { if (!iso) return '—'; const [y, m, d] = iso.split('-'); const yy = Number(y); return `${d}/${m}/${yy > 2400 ? yy : yy + 543}`; };
const btUser = () => (window.depOpsUser ? window.depOpsUser() : (btDS() && btDS().dsUser ? btDS().dsUser() : 'เจ้าหน้าที่'));
const btHost = () => (btDS() && btDS().DS_HOST) || '192.168.102.22';
const btPhase = () => { try { const d = btDS(); return d && d.status ? d.status().phase : 'open'; } catch (e) { return 'open'; } };
const btTime = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// บันทึกยอดกลับเข้าทะเบียนบัญชีธนาคาร (ยอดตามบัญชีสหกรณ์ + ยอดธนาคาร + รายการล่าสุด)
const btApplyToAcct = (acctId, delta, lastTxn, iso) => {
  const list = btAccts().map(a => a.id !== acctId ? a : {
    ...a,
    coopBal: Math.round(((Number(a.coopBal) || 0) + delta) * 100) / 100,
    bankBal: Math.round(((Number(a.bankBal) || 0) + delta) * 100) / 100,
    lastTxn, lastDate: iso,
  });
  try { localStorage.setItem('coop.bankAccounts.v1', JSON.stringify(list)); } catch (e) {}
  return list;
};

// สไตล์ของหน้านี้ ฉีดจากไฟล์เอง เพื่อให้ทุกไฟล์ HTML (ต้นฉบับ / โหลดเร็ว) แสดงเหมือนกัน
(function () {
  if (typeof document === 'undefined' || document.getElementById('bt-page-css-v3')) return;
  const st = document.createElement('style'); st.id = 'bt-page-css-v3';
  st.textContent = ".bt-sep{height:1px;background:var(--border);margin:16px 0}.bt-eq{display:grid;grid-template-columns:minmax(0,1fr) 28px minmax(0,1.25fr) 28px minmax(0,1fr);gap:0 6px;align-items:start}.bt-col{display:flex;flex-direction:column;gap:6px;min-width:0}.bt-col>.ap-label{display:flex;align-items:center;gap:6px;min-height:20px}.bt-col>.ap-label .bt-amt-sign{margin-left:auto}.bt-req{color:var(--danger,#cf1322)}.bt-op{align-self:start;margin-top:36px;text-align:center;font-size:22px;font-weight:700;line-height:1;color:var(--text-muted,#8a8f8c)}.bt-ro{display:flex;flex-direction:column;gap:2px;min-height:56px;justify-content:center;padding:6px 14px;border-radius:var(--radius,4px);background:var(--surface-2,#f4f6f5)}.bt-ro-val{display:block;font-size:19px;font-weight:700;line-height:1.25;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bt-ro-sub{font-size:11.5px;text-align:right;white-space:nowrap}.bt-in-wrap{display:flex;align-items:center;gap:8px;height:56px;padding:0 14px;border:1.5px solid var(--primary);border-radius:var(--radius,4px);background:var(--surface,#fff);cursor:text;transition:border-color .12s,box-shadow .12s}.bt-in-wrap:hover{border-color:var(--primary-700,var(--primary))}.bt-in-wrap:focus-within{border-color:var(--primary);background:var(--primary-50,#f2f8f4);box-shadow:0 0 0 3px rgba(31,122,77,.15)}.bt-in-wrap.bad,.bt-in-wrap.bad:focus-within{border-color:var(--danger,#cf1322);background:rgba(207,19,34,.04);box-shadow:0 0 0 3px rgba(207,19,34,.12)}.bt-amt-input2{flex:1;min-width:0;border:0;outline:0;background:transparent;text-align:right;font-size:22px;font-weight:700;color:var(--text,inherit);padding:0}.bt-amt-input2::placeholder{font-family:inherit;font-size:14px;font-weight:400;color:var(--text-muted,#9aa09c)}.bt-in-wrap.bad .bt-amt-input2{color:var(--danger,#cf1322)}.bt-in-hint{font-size:11.5px;text-align:right}@media (max-width:1000px){.bt-eq{grid-template-columns:1fr;gap:10px}.bt-op{display:none}}.bt-grid3{grid-template-columns:repeat(3,minmax(0,1fr))}.bt-grid3.wide{grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr)}@media (max-width:1000px){.bt-grid3,.bt-grid3.wide{grid-template-columns:1fr}}.bt-layout{display:grid;grid-template-columns:1fr 288px;gap:12px;align-items:start}@media (max-width:1100px){.bt-layout{grid-template-columns:1fr}}.bt-grid{grid-template-columns:repeat(4,minmax(0,1fr))}@media (max-width:1000px){.bt-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}.bt-rule{height:2px;background:var(--primary);opacity:.75;margin:14px 0}.cfg-display-box.strong{font-weight:700;text-align:center}.bt-amount{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:stretch}@media (max-width:1000px){.bt-amount{grid-template-columns:1fr}}.bt-amount>*{min-width:0}.bt-cell{display:flex;flex-direction:column;justify-content:space-between;gap:6px;min-height:96px;padding:10px 14px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface,#fff)}.bt-cell-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:20px}.bt-cell-val{display:block;font-size:22px;font-weight:700;line-height:1.2;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bt-cell-sub{font-size:11.5px;text-align:right;white-space:nowrap}.bt-amt-box{border-color:var(--primary);background:var(--primary-50,#f2f8f4)}.bt-amt-box.bad{border-color:var(--danger,#cf1322);background:rgba(207,19,34,.05)}.bt-amt-input{width:100%;min-width:0;border:0;background:transparent;text-align:right;font-size:24px;font-weight:700;line-height:1.2;color:var(--primary-700);padding:0}.bt-amt-input:focus{outline:none}.bt-amt-box.bad .bt-amt-input{color:var(--danger,#cf1322)}.bt-amt-sign{font-size:11px;font-weight:600;padding:1px 8px;border-radius:var(--radius-xs);border:1px solid var(--border);white-space:nowrap}.bt-amt-sign.in{color:var(--primary-700);border-color:var(--primary);background:#fff}.bt-amt-sign.out{color:var(--danger,#cf1322);border-color:var(--danger,#cf1322);background:#fff}.bt-sec+.bt-sec{margin-top:16px;padding-top:14px;border-top:1px solid var(--border)}.bt-sec-head{display:flex;align-items:center;gap:8px;font-weight:600;font-size:13.5px;margin-bottom:10px}.bt-step{width:20px;height:20px;flex:none;border-radius:50%;background:var(--primary);color:#fff;font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}.bt-acct-sum{margin-top:8px;padding:8px 12px;border-radius:var(--radius-sm);background:var(--surface-2,#f6f8f6);font-size:12.5px;line-height:1.7}.bt-kinds{display:grid;grid-template-columns:56px 1fr;gap:8px 10px;align-items:center}.bt-kind-lab{font-size:12px;font-weight:600}.bt-kind-lab.in{color:var(--primary-700)}.bt-kind-lab.out{color:var(--danger,#cf1322)}.bt-kind-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.bt-kind{height:34px;padding:0 12px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface,#fff);font:inherit;font-size:13px;color:inherit;cursor:pointer;white-space:nowrap}.bt-kind:hover{border-color:var(--border-strong,#bbb)}.bt-kind.in.on{border-color:var(--primary);background:var(--primary-50,#f2f8f4);color:var(--primary-700);font-weight:600;box-shadow:inset 0 0 0 1px var(--primary)}.bt-kind.out.on{border-color:var(--danger,#cf1322);background:rgba(207,19,34,.06);color:var(--danger,#cf1322);font-weight:600;box-shadow:inset 0 0 0 1px var(--danger,#cf1322)}.bt-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;font-size:12px;margin-top:4px}.bt-meta label{display:inline-flex;align-items:center;gap:4px}.bt-meta b{color:var(--text,inherit);font-weight:600}.bt-meta-in{height:24px;padding:0 6px;border:1px dashed var(--border-strong,var(--border));border-radius:var(--radius-xs);background:transparent;font:inherit;font-size:12px;color:var(--text,inherit)}.bt-meta-in:hover,.bt-meta-in:focus{border-style:solid;border-color:var(--primary);outline:none}.bt-meta-in.bad{border-color:var(--danger,#cf1322);border-style:solid}.bt-head-hint{font-size:11.5px;text-align:right;margin-top:4px;white-space:nowrap}.bt-head-hint.bad{color:var(--danger,#cf1322)}.bt-head-hint.ok{color:var(--primary-700)}";
  document.head.appendChild(st);
})();

const BT_LOG_KEY = 'coop.bankTxnLog.v2';
// เลขที่ใบรายการ BT + ปี พ.ศ. 2 หลัก + เดือน + ลำดับ เช่น BT6906-0001
const btNoPrefix = (iso) => 'BT' + String((Number(iso.slice(0, 4)) + 543) % 100).padStart(2, '0') + iso.slice(5, 7) + '-';
// รายการตัวอย่างของวันทำการ — ยอดในทะเบียนบัญชีถือว่ารวมรายการเหล่านี้แล้ว (ไม่ปรับยอดซ้ำ)
const btSeed = () => {
  const iso = btTodayISO(), accts = btAccts();
  const by = (id) => accts.find(a => a.id === id);
  const rows = [
    { id: 'b1', kind: 'ฝากเงิน', amt: 350000, note: 'นำฝากเงินสดรับชำระหนี้ประจำวัน', time: '09:20', by: 'สมศรี ใจดี' },
    { id: 'b2', kind: 'ถอนเงิน', amt: 120000, note: 'ถอนเงินสดเตรียมจ่ายเงินกู้ฉุกเฉิน', time: '10:05', by: 'สมศรี ใจดี' },
    { id: 'b1', kind: 'โอนเงินออก', amt: 48250.75, note: 'โอนชำระค่าสาธารณูปโภคประจำเดือน', time: '11:40', by: 'วิชัย รัตนพงศ์' },
    { id: 'b3', kind: 'ดอกเบี้ยรับ', amt: 15873.42, note: 'ดอกเบี้ยเงินฝากออมทรัพย์', time: '13:15', by: 'วิชัย รัตนพงศ์' },
    { id: 'b2', kind: 'ค่าธรรมเนียม', amt: 35, note: 'ค่าธรรมเนียมโอนเงินต่างธนาคาร', time: '14:30', by: 'สมศรี ใจดี' },
  ];
  // คำนวณยอดคงเหลือย้อนหลังจากยอดปัจจุบัน ให้รายการล่าสุดตรงกับยอดในทะเบียน
  const run = {};
  accts.forEach(a => { run[a.id] = Number(a.coopBal) || 0; });
  const out = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i], a = by(r.id); if (!a) continue;
    const sign = (BT_KINDS.find(k => k.v === r.kind) || {}).sign || 1;
    out.unshift({ no: '', iso, date: btThDate(iso), time: r.time, kind: r.kind, acctId: a.id, acctNo: a.acctNo, bank: btBank(a),
      amt: sign * r.amt, after: run[a.id], note: r.note, by: r.by, branch: 'สำนักงานใหญ่', sample: true });
    run[a.id] = Math.round((run[a.id] - sign * r.amt) * 100) / 100;
  }
  out.forEach((e, i) => { e.no = btNoPrefix(iso) + String(i + 1).padStart(4, '0'); });
  return out.reverse();
};
const btLogLoad = () => {
  try { const s = JSON.parse(localStorage.getItem(BT_LOG_KEY)); if (Array.isArray(s)) return s; } catch (e) {}
  const seed = btSeed(); try { localStorage.setItem(BT_LOG_KEY, JSON.stringify(seed)); } catch (e) {}
  return seed;
};
const btLogSave = (d) => { try { localStorage.setItem(BT_LOG_KEY, JSON.stringify(d.slice(0, 300))); } catch (e) {} };
const btNextNo = (log, iso) => {
  const pre = btNoPrefix(iso);
  const max = log.reduce((m, e) => (String(e.no).startsWith(pre) ? Math.max(m, Number(String(e.no).slice(pre.length)) || 0) : m), 0);
  return pre + String(max + 1).padStart(4, '0');
};

function BankTxnPage({ onToast }) {
  window.useBreadcrumb && window.useBreadcrumb([{ label: 'บันทึกทำรายการธนาคาร', current: true }], []);
  const [acctVer, setAcctVer] = btUseState(0);
  const accts = btUseMemo(() => btAccts().filter(a => a.status === 'ใช้งาน'), [acctVer]);
  const todayISO = btTodayISO();
  const today = btThDate(todayISO);
  const phase = btPhase();
  const user = btUser();
  const [acctId, setAcctId] = btUseState(accts[0] ? accts[0].id : '');
  const [kind, setKind] = btUseState('ฝากเงิน');
  const [docNo, setDocNo] = btUseState('');
  const [amount, setAmount] = btUseState('');
  const [note, setNote] = btUseState('');
  const [branch, setBranch] = btUseState((btDS() && btDS().dsBranch && btDS().dsBranch()) || 'สำนักงานใหญ่');
  const [log, setLog] = btUseState(btLogLoad);
  const [logAcct, setLogAcct] = btUseState('');
  const amtRef = btUseRef(null);
  React.useEffect(() => { const t = setTimeout(() => { if (amtRef.current) amtRef.current.focus(); }, 300); return () => clearTimeout(t); }, []);
  const focusAmt = () => setTimeout(() => { if (amtRef.current) amtRef.current.focus(); }, 0);

  const acct = accts.find(a => a.id === acctId) || accts[0] || {};
  const sign = (BT_KINDS.find(k => k.v === kind) || {}).sign || 1;
  const amt = Number(String(amount).replace(/,/g, '')) || 0;
  const bal = Number(acct.coopBal) || 0;
  const withdrawable = Math.max(0, bal - (acct.type === 'ออมทรัพย์' ? 0 : 500));
  const after = bal + sign * amt;
  const over = sign < 0 && amt > withdrawable;
  const closed = phase === 'closed';
  const dupNo = !!docNo.trim() && log.some(e => e.no === docNo.trim());
  const ready = !!acct.id && amt > 0 && !over && !closed && !dupNo;
  const todayAll = log.filter(e => e.iso === todayISO);
  const todayLog = todayAll;
  const sumIn = todayLog.filter(e => !e.cancelled && e.amt > 0).reduce((s, e) => s + e.amt, 0);
  const sumOut = todayLog.filter(e => !e.cancelled && e.amt < 0).reduce((s, e) => s - e.amt, 0);
  const nextNo = btNextNo(log, todayISO);

  const hint = closed ? 'ปิดงานประจำวันแล้ว — บันทึกรายการไม่ได้'
    : dupNo ? 'เลขที่ใบรายการนี้ถูกใช้แล้ว'
    : over ? 'จำนวนเงินเกินยอดถอนได้ของบัญชีนี้'
    : ready ? `พร้อมบันทึก${kind} ${btMoney(amt)} บาท`
    : phase === 'fresh' ? 'ยังไม่เปิดงานประจำวัน · กรอกจำนวนเงินเพื่อบันทึก'
    : 'กรอกจำนวนเงินเพื่อบันทึกรายการ';
  const clear = () => { setAmount(''); setNote(''); setDocNo(''); };
  const doSave = () => {
    const no = docNo.trim() || nextNo;
    const delta = sign * amt;
    btApplyToAcct(acct.id, delta, (note || kind), todayISO);
    const entry = {
      no, iso: todayISO, date: today, time: btTime(), kind, acctId: acct.id, acctNo: acct.acctNo, bank: btBank(acct),
      amt: delta, after, note: note || kind, by: user, branch,
    };
    const next = [entry, ...log];
    setLog(next); btLogSave(next); setAcctVer(v => v + 1);
    clear();
    onToast && onToast(`บันทึก${kind} ${btMoney(amt)} บาท บัญชี ${acct.acctNo} เรียบร้อย (${no})`);
  };
  const submit = () => {
    if (!ready) return;
    const lines = [
      ['เลขที่ใบรายการ', docNo.trim() || nextNo + ' (อัตโนมัติ)'],
      ['รหัสรายการ', kind + (sign > 0 ? ' · รับเข้า' : ' · จ่ายออก')],
      ['บัญชี', btBank(acct) + ' ' + acct.acctNo],
      ['จำนวนเงิน', btMoney(amt) + ' บาท'],
      ['คงเหลือหลังทำรายการ', btMoney(after) + ' บาท'],
    ];
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยืนยันบันทึกรายการธนาคาร', lines, okLabel: 'บันทึกรายการ', onOk: doSave });
    else doSave();
  };
  const cancelEntry = (e) => {
    const go = () => {
      const curAcct = btAccts().find(a => a.id === e.acctId || a.acctNo === e.acctNo);
      if (curAcct) btApplyToAcct(curAcct.id, -e.amt, 'ยกเลิก ' + e.no, todayISO);
      const next = log.map(x => x.no === e.no ? { ...x, cancelled: true, cancelBy: user, cancelAt: btTime() } : x);
      setLog(next); btLogSave(next); setAcctVer(v => v + 1);
      onToast && onToast(`ยกเลิกรายการ ${e.no} และปรับยอดบัญชี ${e.acctNo} คืนแล้ว`);
    };
    const lines = [['เลขที่', e.no], ['รายการ', e.kind + ' · ' + e.acctNo], ['จำนวนเงิน', btMoney(Math.abs(e.amt)) + ' บาท'], ['ผล', 'ยอดบัญชีจะถูกปรับกลับ']];
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยกเลิกรายการธนาคาร', lines, okLabel: 'ยกเลิกรายการ', tone: 'danger', onOk: go });
    else go();
  };

  const D = (label, value, tone) => (
    <div className="ap-field">
      <span className="ap-label">{label}</span>
      <div className={'cfg-display-box' + (tone ? ' ' + tone : '')}>{value || '—'}</div>
    </div>
  );
  const F = (label, node, span) => (
    <label className="ap-field" style={span ? { gridColumn: `span ${span}` } : undefined}>
      <span className="ap-label">{label}</span>{node}
    </label>
  );

  return (
    <div data-screen-label="หน้าบันทึกทำรายการธนาคาร">
      <div className="page-actions dep-open-sticky" ref={(el) => {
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
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>บันทึกทำรายการธนาคาร</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, maxWidth: 760 }}>
            บันทึกการฝาก ถอน และโอนเงินระหว่างสหกรณ์กับบัญชีธนาคาร โดยอ้างอิงทะเบียนบัญชีจากเมนูรายการธนาคาร
          </div>
        </div>
        <span className="spacer" style={{ flex: 1 }} />
        <div>
          <div className="dep-open-toolbar" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn sm" data-keep-top="" onClick={clear}>ล้างข้อมูล</button>
            <button className="btn primary sm" data-keep-top="" disabled={!ready} onClick={submit}><Icon name="check" size={14} /> บันทึกรายการ</button>
          </div>
          <div className={'bt-head-hint' + (closed || dupNo || over ? ' bad' : ready ? ' ok' : ' muted')}>{hint}</div>
        </div>
      </div>

      <div className="bt-layout">
        <div className="search-card">
          <div className="section-head" style={{ marginBottom: 12 }}>
            <span className="head-bar" /><h3>บันทึกรายการธนาคาร</h3>
          </div>

          <div className="ap-form-grid bt-grid">
            {F('เลขที่ใบรายการ', <input className="cfg-input mono" value={docNo} onChange={e => setDocNo(e.target.value)} placeholder={nextNo} />)}
            {F('รหัสรายการ', <select className="cfg-input" value={kind} onChange={e => { setKind(e.target.value); focusAmt(); }}>{BT_KINDS.map(k => <option key={k.v}>{k.v}</option>)}</select>)}
            {D('เลขที่สมุด', acct.passbook)}
            {D('วันทำการ', today, 'mono')}
          </div>

          <div className="bt-sep" />

          <div className="ap-form-grid bt-grid3 wide">
            {F('บัญชีธนาคาร', (
              <select className="cfg-input" value={acctId} onChange={e => setAcctId(e.target.value)}>
                {accts.map(a => <option key={a.id} value={a.id}>{btBank(a)} — {a.acctNo}</option>)}
              </select>))}
            {D('สาขา', acct.branch)}
            {D('ประเภทบัญชี', acct.type)}
          </div>
          <div className="ap-form-grid bt-grid3" style={{ marginTop: 12 }}>
            {D('เลขที่บัญชี', acct.acctNo, 'mono')}
            {D('ชื่อบัญชี', acct.acctName)}
            {D('รายการล่าสุด', acct.lastTxn)}
          </div>

          <div className="bt-sep" />

          <div className="bt-eq">
            <div className="bt-col">
              <span className="ap-label">ยอดคงเหลือ</span>
              <div className="bt-ro">
                <b className="bt-ro-val mono">{btMoney(bal)}</b>
                <span className="bt-ro-sub muted">ถอนได้ <span className="mono">{btMoney(withdrawable)}</span></span>
              </div>
            </div>
            <span className={'bt-op ' + (sign > 0 ? 'bt-in' : 'bt-out')} aria-hidden="true">{sign > 0 ? '+' : '−'}</span>
            <div className="bt-col">
              <span className="ap-label">จำนวนเงิน <span className="bt-req">*</span>
                <span className={'bt-amt-sign ' + (sign > 0 ? 'in' : 'out')}>{sign > 0 ? 'รับเข้า' : 'จ่ายออก'}</span>
              </span>
              <label className={'bt-in-wrap' + (over ? ' bad' : '')}>
                <input ref={amtRef} className="bt-amt-input2 mono" inputMode="decimal" value={amount} aria-label="จำนวนเงิน"
                       onChange={e => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
                       onFocus={() => setAmount(a => String(a).replace(/,/g, ''))}
                       onBlur={() => setAmount(a => { const n = Number(String(a).replace(/,/g, '')); return n > 0 ? btMoney(n) : ''; })}
                       placeholder="กรอกจำนวนเงิน" />
                <span className="muted" style={{ fontSize: 12 }}>บาท</span>
              </label>
              <span className={'bt-in-hint' + (over ? ' bt-out' : ' muted')}>
                {over ? `เกินยอดถอนได้ (สูงสุด ${btMoney(withdrawable)})`
                  : sign < 0 ? `ถอนได้สูงสุด ${btMoney(withdrawable)}`
                  : 'จำนวนเงินที่รับเข้าบัญชี'}
              </span>
            </div>
            <span className="bt-op" aria-hidden="true">=</span>
            <div className="bt-col">
              <span className="ap-label">คงเหลือหลังทำรายการ</span>
              <div className="bt-ro">
                <b className={'bt-ro-val mono' + (amt > 0 ? (sign > 0 ? ' bt-in' : ' bt-out') : '')}>{btMoney(after)}</b>
                <span className={'bt-ro-sub mono' + (amt > 0 ? (sign > 0 ? ' bt-in' : ' bt-out') : ' muted')}>
                  {amt > 0 ? (sign > 0 ? '+' : '−') + btMoney(amt) : 'ระบบคำนวณให้'}
                </span>
              </div>
            </div>
          </div>

          <div className="ap-form-grid bt-grid" style={{ marginTop: 12 }}>
            {F('หมายเหตุ / คำอธิบายรายการ', <input className="cfg-input" value={note} onChange={e => setNote(e.target.value)} placeholder="เช่น โอนชำระค่าสาธารณูปโภคประจำเดือน" />, 4)}
          </div>

          <div className="bt-sep" />

          <div className="ap-form-grid bt-grid">
            {F('สาขาที่ทำรายการ', <select className="cfg-input" value={branch} onChange={e => setBranch(e.target.value)}>{BT_BRANCH.map(b => <option key={b}>{b}</option>)}</select>)}
            {D('วันที่ทำรายการ', today, 'mono')}
            {D('รหัสเครื่อง', btHost(), 'mono')}
            {D('ผู้ทำรายการ', user)}
          </div>

        </div>

        <div className="search-card bt-log-card">
          <div className="section-head"><span className="head-bar" /><h3>รายการที่บันทึกวันนี้</h3>
            <span className="muted" style={{ fontSize: 11 }}>{todayLog.length} รายการ</span></div>
          <div className="muted" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginTop: 8 }}>
            <span>รับเข้า <b className="mono bt-in">{btMoney(sumIn)}</b></span>
            <span>จ่ายออก <b className="mono bt-out">{btMoney(sumOut)}</b></span>
          </div>
          <div className="bt-log">
            {todayLog.map((e) => (
              <div className="bt-log-item" key={e.no} style={e.cancelled ? { opacity: 0.6 } : undefined}>
                <div className="bt-log-top">
                  <span className="mono">{e.no}</span>
                  <span className={'mono ' + (e.amt >= 0 ? 'bt-in' : 'bt-out')} style={e.cancelled ? { textDecoration: 'line-through' } : undefined}>{(e.amt >= 0 ? '+' : '−') + btMoney(Math.abs(e.amt))}</span>
                </div>
                <div className="bt-log-mid">{e.kind} · <span className="mono">{e.acctNo}</span></div>
                <div className="muted bt-log-sub">{e.note} · คงเหลือ <span className="mono">{btMoney(e.after)}</span></div>
                <div className="muted bt-log-sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>{e.time || ''}{e.time ? ' · ' : ''}{e.by}{e.sample ? ' · ตัวอย่าง' : ''}</span>
                  <span style={{ flex: 1 }} />
                  {e.cancelled
                    ? <span style={{ color: 'var(--danger,#cf1322)' }}>ยกเลิกแล้ว</span>
                    : <button className="btn sm ghost" style={{ padding: '0 6px', fontSize: 11, minHeight: 0, height: 22 }} onClick={() => cancelEntry(e)}>ยกเลิก</button>}
                </div>
              </div>
            ))}
            {todayLog.length === 0 && <div className="empty-state" style={{ padding: 24 }}>ยังไม่มีรายการที่บันทึกวันนี้</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { BankTxnPage });
