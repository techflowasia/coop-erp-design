// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › บัญชีและธุรกรรม — แก้ไขรายละเอียดบัญชี
//  เลือกบัญชี → แก้หัวบัญชี (PB/Cert · No Book · ชื่อ TH/ENG · หักหุ้นพูนทวี ·
//  การรับ/จ่าย) + 4 แท็บ: ข้อมูลสมาชิก · ผู้ฝากร่วม · เงื่อนไข · การโอนเงิน
//  อ้างอิงหน้าจอ “แก้ไขรายละเอียดประเภทบัญชี” · สไตล์ Design System สหกรณ์
// ════════════════════════════════════════════════════════════════════

const EDIT_ACC_USER = 'จันทร์เพ็ญ มาลี';

const DEP_EDIT_SHAREPLUS = [
  { v: 'shareDebt', l: 'หักหุ้น + หนี้' },
  { v: 'share',     l: 'หักเฉพาะค่าหุ้น' },
  { v: 'none',      l: '-' },
];
const DEP_EDIT_RECVPAY = [
  { v: 'compound',  l: 'ทบต้น' },
  { v: 'toaccount', l: 'โอนเข้าบัญชี' },
  { v: 'tobank',    l: 'โอนเข้าบัญชีธนาคาร' },
];
// เลขที่สมุด — ไม่มีสมุด → ว่าง · มีสมุดแต่ยังไม่มีเลข หรือเปลี่ยนประเภทเงินฝาก (TT เปลี่ยน) → ออกเลขใหม่
function depEditBookPatch(cur, form) {
  if (form.noBook) return { certNo: '' };
  const today = window.dpcToday ? window.dpcToday() : new Date().toISOString().slice(0, 10);
  const next = { ...cur, typeCode: form.typeCode };
  const oldT = window.depBookTypeOf ? window.depBookTypeOf(cur) : null, newT = window.depBookTypeOf ? window.depBookTypeOf(next) : null;
  const typeChanged = form.typeCode !== cur.typeCode && newT && (!oldT || oldT.code !== newT.code);
  if (form.certNo && !typeChanged) return { certNo: form.certNo };
  const no = window.depBookIssue ? window.depBookIssue(next, today) : '';
  if (!no) return { certNo: form.certNo };
  const hist = (cur.bookHistory || []).map(h => h.status === 'active' ? { ...h, status: 'closed', closedAt: today, closeReason: typeChanged ? 'เปลี่ยนประเภทบัญชี' : 'ออกเล่มใหม่' } : h);
  if (form.certNo && !hist.some(h => h.no === form.certNo)) hist.unshift({ no: form.certNo, status: 'closed', closedAt: today, closeReason: 'เปลี่ยนประเภทบัญชี' });
  return { certNo: no, bookHistory: [{ no, issuedAt: today, reason: typeChanged ? 'เปลี่ยนประเภทบัญชี' : 'ออกสมุด', status: 'active', by: window.DEP_OPS_USER }, ...hist] };
}
const DEP_EDIT_INTCOND = [
  { v: 'announce', l: 'ตามประกาศ' },
  { v: 'special',  l: 'พิเศษคงที่' },
];
// ค่าตั้งของประเภทเงินฝาก (settings)
const depEditTypeSet = (code) => { const t = (depEditTypesSafe()).find(x => x.code === code); return (t && t.settings) || {}; };
const depEditTypesSafe = () => { try { return depEditTypes(); } catch (e) { return []; } };
// ตัวเลือกตามประเภทเงินฝาก
//  · หักหุ้นพูนทวี — เฉพาะประเภทที่ติ๊ก "ร่วมหักหุ้นพูนทวีได้"
//  · รับ Int./Div. โดย — ประเภทที่ "ไม่ทบต้น" ไม่มีตัวเลือกทบต้น · ประเภทที่ไม่ให้ Int./Div. ปิดทั้งช่อง
const depEditShareAllowed = (code) => depEditTypeSet(code).sharePlusOn !== false;
const depEditRecvOpts = (code) => { const s = depEditTypeSet(code); return DEP_EDIT_RECVPAY.filter(o => !(o.v === 'compound' && s.compoundWhen === 'none')); };
const depEditIntGive = (code) => depEditTypeSet(code).intGiveOn !== false;
// ปรับค่าให้อยู่ในตัวเลือกที่ประเภทนั้นอนุญาต
const depEditNormForType = (f, code) => {
  const out = { ...f };
  if (!depEditShareAllowed(code)) out.sharePlus = 'none';
  return out;
};
const depEditRecvOf = (m) => ({ savings: 'toaccount', transfer: 'tobank', cash: 'compound' }[m] || m || 'compound');
const depEditShareOf = (v) => (DEP_EDIT_SHAREPLUS.some(o => o.v === v) ? v : 'none');
// ประเภทผู้ถือบัญชี — จากค่าคงที่ "ประเภทผู้ถือบัญชี" (ไม่มีค่าคงที่จึงใช้รายการเดิม)
const DEP_EDIT_HOLDER_FB = [
  { v: '01', l: '01 บุคคล (เจ้าของคนเดียว)' },
  { v: '02', l: '02 บุคคล (บัญชีร่วม)' },
];
const depEditHolders = () => {
  const l = (window.depConstList ? window.depConstList('holdertype') : []).filter(h => h.code && h.name).map(h => ({ v: h.code, l: h.code + ' ' + h.name }));
  return l.length ? l : DEP_EDIT_HOLDER_FB;
};
// ธนาคาร / สาขาธนาคาร — จากค่าคงที่ "ธนาคาร" และ "สาขา ธนาคาร"
const depEditBanks = () => { const l = (window.depConstList ? window.depConstList('bank') : []).filter(b => b.name); return l.length ? l : (window.DEP_BANKS || []).map(n => ({ code: '', name: n })); };
const depEditBankNorm = (b) => { const s = String(b || '').replace(/\s+/g, '').replace(/^(ธนาคาร|ธ\.)/, ''); if (!s) return ''; const hit = depEditBanks().find(x => { const n = String(x.name).replace(/\s+/g, '').replace(/^(ธนาคาร|ธ\.)/, ''); return n && (s.includes(n) || n.includes(s)); }); return hit ? hit.name : b; };
const depEditBranches = (bankName) => { const bk = depEditBanks().find(b => b.name === bankName); if (!bk || !bk.code) return []; return (window.depConstList ? window.depConstList('branch') : []).filter(r => r.bankCode === bk.code && r.name); };
// กฎจากค่าคงที่ประเภทเงินฝาก (อัตรา / ภาษี / ครั้งการถอน / คงเหลือขั้นต่ำ) — ตัวคำนวณเดียวกับหน้าฝาก/ถอน/โอน/ปิด
const depEditRule = (acc) => {
  if (!acc || !acc.typeCode || !window.dpcRules) return null;
  const date = window.dpcToday ? window.dpcToday() : new Date().toISOString().slice(0, 10);
  const moves = window.dpcMoves ? window.dpcMoves(acc.accNo, window.depTxnLoadLedger ? window.depTxnLoadLedger() : []) : [];
  try { return window.dpcRules(acc, { type: 'withdraw', date, amt: 1, moves }); } catch (e) { return null; }
};
// ประเภทบัญชี — ดึงจากค่าคงที่ "ประเภทเงินฝาก" (ใช้ตัวโหลดเดียวกับหน้าค่าคงที่)
const depEditTypes = () => {
  if (typeof window.datLoad === 'function') { try { const l = window.datLoad(); if (Array.isArray(l) && l.length) return l; } catch (e) {} }
  try { const s = localStorage.getItem('dep_acctypes_v2'); const l = s && JSON.parse(s); if (Array.isArray(l) && l.length) return l; } catch (e) {}
  return window.DEP_ACCTYPE_SEED || [];
};
const depEditTypeLabel = (code) => { const t = depEditTypes().find(x => x.code === code); return t ? t.code + ' · ' + t.name : (code || ''); };
// อัตราภาษี — ตามประเภทเงินฝาก (แท็บอัตรา Int./Div.) หรือยกเว้นเฉพาะบัญชี · "อัตราคงที่ 15%" เป็นค่าเดิม แสดงเฉพาะบัญชีที่เคยตั้งไว้
const DEP_EDIT_TAX = [
  { v: 'announce', l: 'ตามประเภทเงินฝาก' },
  { v: 'exempt',   l: 'ยกเว้นภาษี (เฉพาะบัญชีนี้)' },
  { v: 'fixed',    l: 'อัตราคงที่ 15% (ค่าเดิม)' },
];
const DEP_EDIT_WITHDRAW = [
  { v: 'type',    l: 'ตามประเภทบัญชี' },
  { v: 'single',  l: 'ถอนคนเดียว' },
  { v: 'joint',   l: 'ถอนร่วม (ทุกคนลงนาม)' },
  { v: 'any',     l: 'ถอนคนใดคนหนึ่ง' },
  { v: 'approve', l: 'ต้องมีผู้อนุมัติ' },
];
const DEP_EDIT_TABS = [
  { id: 'member',    label: 'ข้อมูลสมาชิก',   icon: 'user' },
  { id: 'joint',     label: 'ผู้ฝากร่วม',      icon: 'members' },
  { id: 'cond',      label: 'เงื่อนไข',        icon: 'shield' },
  { id: 'transfer',  label: 'การโอนเงิน',      icon: 'wallet' },
];

// ประเภทเจ้าของบัญชี — กำหนดตั้งแต่เปิดบัญชี ดูจากรหัส (E = บุคคลภายนอก · L = นิติบุคคลภายนอก)
// เลขบัตรประชาชน / เลขทะเบียน — ดึงจากทะเบียนเจ้าของบัญชี (สมาชิก หรือบุคคล/นิติบุคคลภายนอก)
const depOwnerIdOf = (a) => {
  if (!a) return '';
  if (a.citizenId) return a.citizenId;
  const code = String(a.member || a.ownerCode || '').trim();
  const mem = (window.DEP_TXN_MEMBERS || []).find(m => m.code === code)
           || (window.MEMBERS_LIST || []).find(m => m.code === code || String(m.code).replace(/^M-/, '') === code);
  if (mem && mem.citizenId) return mem.citizenId;
  const ext = (window.depExtPersonsLoad ? window.depExtPersonsLoad() : []).find(p => p.code === code);
  if (ext) return ext.kind === 'juristic' ? (ext.taxId || ext.regNo || '') : (ext.citizenId || '');
  return '';
};
const DEP_OWNER_KIND_LABEL = { member: 'สมาชิกสหกรณ์', person: 'บุคคลภายนอก', legal: 'นิติบุคคลภายนอก' };
const depOwnerKind = (a) => {
  const c = String((a && (a.member || a.ownerCode)) || '').trim().toUpperCase();
  if (a && a.ownerType) return a.ownerType === 'external' ? 'person' : a.ownerType;
  return c.startsWith('L') ? 'legal' : c.startsWith('E') ? 'person' : 'member';
};

function DepEditAccountPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [accounts, setAccounts] = useState(window.depTxnLoadAccounts);
  const [picked, setPicked] = useState(null);
  const [tab, setTab] = useState('member');
  const [form, setForm] = useState(null);
  const [slip, setSlip] = useState(null);

  const cur = picked ? accounts.find(a => a.accNo === picked.accNo) || picked : null;
  window.useEbHist && window.useEbHist({ acct: cur && cur.accNo, label: cur ? cur.accNo + ' · ' + (cur.name || '') : '' });
  const ownerKind = depOwnerKind(cur);
  const rule = React.useMemo(() => depEditRule(cur), [cur && cur.accNo, cur && cur.typeCode, cur && cur.balance]);
  // ตรวจการเปลี่ยนประเภทบัญชี — เงื่อนไขของประเภทใหม่ (ยอดขั้นต่ำ / จำนวนบัญชีต่อสมาชิก / เงินฝากมีระยะเวลา)
  const typeChange = React.useMemo(() => {
    if (!cur || !form || !form.typeCode || form.typeCode === cur.typeCode) return null;
    const recs = depEditTypes();
    const nt = recs.find(t => t.code === form.typeCode), ot = recs.find(t => t.code === cur.typeCode);
    const ns = (nt && nt.settings) || {}, os = (ot && ot.settings) || {};
    const errs = [];
    if (!nt) errs.push('ไม่พบประเภทเงินฝาก ' + form.typeCode + ' ในค่าคงที่');
    else {
      if (nt.enabled === false) errs.push('ประเภท ' + nt.name + ' ปิดใช้งานอยู่');
      if (!!ns.hasTerm !== !!os.hasTerm) errs.push('เปลี่ยนระหว่างเงินฝากมีระยะเวลากับไม่มีระยะเวลาไม่ได้ — ให้ปิดบัญชีแล้วเปิดบัญชีใหม่');
      const minB = Number(ns.minBalance) || 0;
      if (minB > 0 && Number(cur.balance) < minB) errs.push('ยอดคงเหลือ ' + fmt.money(cur.balance, 2) + ' บาท ต่ำกว่ายอดขั้นต่ำของประเภทใหม่ (' + fmt.money(minB, 2) + ' บาท)');
      if (ns.limitAccounts && Number(ns.maxAccounts) > 0) {
        const n = accounts.filter(a => a.accNo !== cur.accNo && a.member === cur.member && a.typeCode === form.typeCode && a.status !== 'closed').length;
        if (n >= Number(ns.maxAccounts)) errs.push('สมาชิกมีบัญชีประเภท ' + nt.name + ' ครบ ' + ns.maxAccounts + ' บัญชีแล้ว');
      }
    }
    const nr = nt ? depEditRule({ ...cur, typeCode: form.typeCode }) : null;
    return { errs, newRate: nr ? nr.rate : null, name: nt ? nt.name : form.typeCode };
  }, [cur, form && form.typeCode, accounts]);
  const blocked = !!(typeChange && typeChange.errs.length);

  // โหลดฟอร์มจากบัญชีที่เลือก
  const loadForm = (a) => {
    if (!a) { setForm(null); return; }
    setForm({
      typeCode: a.typeCode || '',
      certNo: a.certNo || '',
      noBook: !!a.noBook,
      nameTh: a.name || '',
      nameEng: a.nameEng || '',
      sharePlus: depEditShareOf(a.sharePlus),
      recvPay: depEditRecvOf(a.intMethod),
      intCond: a.intCond || 'announce',
      cif: a.cif || (a.member != null ? 'CIF' + String(a.member).padStart(6, '0') : ''),
      holderType: a.holderType || '01',
      citizenId: depOwnerIdOf(a),
      phone: a.phone || '',
      address: a.address || '',
      joints: (a.joints || []).map(j => ({ ...j })),
      withdrawCond: a.withdrawCondText || (a.withdrawCond && !DEP_EDIT_WITHDRAW.some(o => o.v === a.withdrawCond) ? a.withdrawCond : '')
                    || ((a.name || '') ? a.name + ' แต่เพียงผู้เดียว' : ''),
      wdNote: a.withdrawNote || '',
      taxMode: a.taxMode || 'announce',
      xferBank: depEditBankNorm(a.bank || ''),
      xferAcc: a.bankAcc || '',
      xferName: a.bankAccName || a.name || '',
      xferBranch: a.bankBranch || '',
      intToAcc: a.intToAcc || '',
    });
  };

  const onSelect = (a) => { setPicked(a); setTab('member'); setSlip(null); loadForm(a); };
  React.useEffect(() => { if (!form) loadForm({ joints: [] }); }, []);
  const set = (patch) => setForm(f => ({ ...f, ...patch }));

  // ผู้ฝากร่วม
  const addJoint = () => set({ joints: [...form.joints, { ref: '', name: '' }] });
  const setJoint = (i, patch) => set({ joints: form.joints.map((x, idx) => idx === i ? { ...x, ...patch } : x) });
  const delJoint = (i) => set({ joints: form.joints.filter((_, idx) => idx !== i) });

  const labelOf = (arr, v) => (arr.find(o => o.v === v) || {}).l || v;

  // สรุปรายการที่เปลี่ยนแปลง (สำหรับ audit + สลิป)
  const diffs = useMemo(() => {
    if (!cur || !form) return [];
    const d = [];
    const push = (field, before, after) => { if (String(before ?? '') !== String(after ?? '')) d.push({ field, before: before || '—', after: after || '—' }); };
    push('ประเภทบัญชี', depEditTypeLabel(cur.typeCode), depEditTypeLabel(form.typeCode));
    push('เลขที่สมุด / Cert.', cur.certNo, form.certNo);
    push('No Book', cur.noBook ? 'ใช่' : 'ไม่', form.noBook ? 'ใช่' : 'ไม่');
    push('ชื่อบัญชี (TH)', cur.name, form.nameTh);
    push('ชื่อบัญชี (ENG)', cur.nameEng, form.nameEng);
    push('หักหุ้นพูนทวี', labelOf(DEP_EDIT_SHAREPLUS, cur.sharePlus || 'none'), labelOf(DEP_EDIT_SHAREPLUS, form.sharePlus));
    push('รับ Int./Div. โดย', labelOf(DEP_EDIT_RECVPAY, cur.intMethod || 'compound'), labelOf(DEP_EDIT_RECVPAY, form.recvPay));
    push('ผู้ถือบัญชี', labelOf(depEditHolders(), cur.holderType || '01'), labelOf(depEditHolders(), form.holderType));
    push('เงื่อนไขการถอน', cur.withdrawCondText || labelOf(DEP_EDIT_WITHDRAW, cur.withdrawCond || 'type'), form.withdrawCond);
    push('หมายเหตุเงื่อนไขการถอน', cur.withdrawNote || '', form.wdNote);
    push('อัตราภาษี', labelOf(DEP_EDIT_TAX, cur.taxMode || 'announce'), labelOf(DEP_EDIT_TAX, form.taxMode));
    push('เงื่อนไข Int./Div.', labelOf(DEP_EDIT_INTCOND, cur.intCond || 'announce'), labelOf(DEP_EDIT_INTCOND, form.intCond));
    push('บัญชีรับโอนดอกเบี้ย', cur.bankAcc, form.xferAcc);
    push('ธนาคารรับโอน', cur.bank || '', form.xferBank === depEditBankNorm(cur.bank || '') ? (cur.bank || '') : form.xferBank);
    push('สาขาธนาคาร', cur.bankBranch || '', form.xferBranch);
    if ((cur.joints || []).length !== form.joints.length) push('จำนวนผู้ฝากร่วม', (cur.joints || []).length, form.joints.length);
    return d;
  }, [cur, form]);

  const dirty = diffs.length > 0;

  const submit = () => {
    if (!cur || !form || !dirty || blocked) return;
    const changedType = form.typeCode && form.typeCode !== cur.typeCode;
    const next = accounts.map(a => a.accNo === cur.accNo ? {
      ...a,
      typeCode: form.typeCode || a.typeCode,
      type: (depEditTypes().find(t => t.code === form.typeCode) || {}).name || a.type,
      // เปลี่ยนประเภท → อัตราดอกเบี้ยตามประเภทใหม่ (เลขที่บัญชีคงเดิม)
      ...(changedType && typeChange && typeChange.newRate != null ? { rate: typeChange.newRate, typeChangedFrom: a.typeCode, typeChangedAt: new Date().toISOString().slice(0, 10) } : {}),
      ...depEditBookPatch(cur, form), noBook: form.noBook, name: form.nameTh, nameEng: form.nameEng,
      sharePlus: form.sharePlus, intMethod: form.recvPay,
      cif: form.cif, holderType: form.holderType, citizenId: form.citizenId, phone: form.phone, address: form.address,
      joints: form.joints, withdrawCondText: form.withdrawCond, withdrawNote: form.wdNote, taxMode: form.taxMode, intCond: form.intCond,
      bank: form.xferBank === depEditBankNorm(a.bank || '') ? a.bank : form.xferBank, bankAcc: form.xferAcc, bankAccName: form.xferName, intToAcc: form.recvPay === 'toaccount' ? form.intToAcc : '', bankBranch: form.xferBranch,
    } : a);
    setAccounts(next); window.depTxnSaveAccounts(next);

    audit.log({ action: 'update', module: 'เงินฝาก — แก้ไขรายละเอียดบัญชี', target: `${cur.accNo} · ${form.nameTh}`,
      summary: `แก้ไขรายละเอียดบัญชี ${cur.accNo} (${diffs.length} รายการ)`, changes: diffs });

    setSlip({
      title: 'หลักฐานการแก้ไขรายละเอียดบัญชีเงินฝาก',
      sub: `เลขที่บัญชี ${cur.accNo} · แก้ไข ${fmt.date(new Date().toISOString().slice(0, 10))}`,
      rows: [
        { k: 'เลขที่บัญชี', v: cur.accNo, mono: true },
        { k: 'ประเภทบัญชี', v: cur.type },
        { k: 'ชื่อบัญชี', v: form.nameTh },
        ...diffs.map(x => ({ k: x.field, v: `${x.before} → ${x.after}` })),
        { k: 'ผู้แก้ไข', v: EDIT_ACC_USER },
      ],
      foot: `บันทึกการแก้ไข ${diffs.length} รายการเรียบร้อย และลงบันทึกการตรวจสอบแล้ว`,
    });
    window.depSuccess({ title: 'บันทึกข้อมูลเรียบร้อยแล้ว', desc: 'บันทึกการแก้ไขบัญชี “' + cur.accNo + '” เรียบร้อยแล้ว' });
  };

  return (
    <div data-screen-label="หน้าแก้ไขรายละเอียดบัญชีเงินฝาก" className="dep-open">
      <div className="page-actions dep-open-sticky" ref={(el) => {
        if (!el || el.__stk) return; el.__stk = true;
        const sc = el.closest('.main') || window;
        const bc = sc.querySelector ? sc.querySelector('.breadcrumb-bar') : null;
        const topPx = (bc ? bc.offsetHeight : 0) - 16;
        el.style.top = topPx + 'px';
        const on = () => {
          const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect ? sc.getBoundingClientRect() : { top: 0 };
          el.classList.toggle('stuck', (sc.scrollTop || 0) > 4 && Math.abs(r.top - (s.top + topPx + 16)) < 2);
        };
        sc.addEventListener('scroll', on, { passive: true }); on();
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>แก้ไขรายละเอียดบัญชี</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ปรับปรุงข้อมูลหัวบัญชี ชื่อบัญชี เงื่อนไขการถอน ผู้ฝากร่วม และบัญชีรับโอนดอกเบี้ย</div>
        </div>
        <span className="spacer" style={{ flex: 1 }} />
        {form && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {dirty && <span className="chip warning"><span className="dot-c" />มีการแก้ไข {diffs.length} รายการ</span>}
          <button className="btn sm" data-keep-top="" style={{ justifyContent: 'center', minWidth: 72 }} onClick={() => loadForm(cur)} disabled={!dirty}>ยกเลิก</button>
          {slip && <button className="btn sm" data-keep-top="" onClick={() => depPrintSlip(onToast)}><Icon name="print" /> พิมพ์หลักฐาน</button>}
          <button className="btn primary sm" data-keep-top="" disabled={!dirty || blocked} onClick={submit}><Icon name="check" /> บันทึกการแก้ไข</button>
        </div>}
      </div>

      {!form ? null : (
        <div className="dep-editacc-body">
          {/* ── รายละเอียดบัญชี + หัวบัญชี — การ์ดเดียว ── */}
          <div className="search-card dat-section">
            <DepSecHead icon="edit" title="รายละเอียดบัญชี"
                        sub={cur ? 'เลขที่บัญชี ' + cur.accNo + ' · ' + cur.type : 'ค้นหาเลขที่บัญชีที่ต้องการแก้ไข'} />
            <div className="dat-grid g2">
              <DatFieldLite label="เลขที่บัญชี" required>
                <window.DepAccountNoField accounts={accounts} value={cur} onPick={(a) => a ? onSelect(a) : (setPicked(null), loadForm({ joints: [] }))} />
              </DatFieldLite>
              <DatFieldLite label="ประเภทบัญชี">
                <select className="cfg-input" disabled={!cur} value={form ? form.typeCode : ''}
                        onChange={(e) => setForm(s => depEditNormForType({ ...s, typeCode: e.target.value }, e.target.value))}>
                  {!cur && <option value="">—</option>}
                  {cur && !depEditTypes().some(t => t.code === cur.typeCode) && (
                    <option value={cur.typeCode}>{cur.typeCode} · {cur.type}</option>
                  )}
                  {depEditTypes().filter(t => t.enabled !== false || (cur && t.code === cur.typeCode)).map(t => (
                    <option key={t.code} value={t.code}>{t.code} · {t.name}</option>
                  ))}
                </select>
              </DatFieldLite>
            </div>
            {cur && window.dpcFreezeInfo && (() => {
              const fi = window.dpcFreezeInfo(cur.accNo), f = fi.eff || fi.pending;
              if (!f) return null;
              return (
                <div className="dat-warn" style={{ margin: '0 16px 12px', ...{ background: 'var(--danger-50)', borderColor: 'color-mix(in srgb, var(--danger) 28%, transparent)', color: 'var(--danger)' } }}>
                  <Icon name="lock" size={14} />
                  <span>{fi.eff
                    ? <>บัญชีถูกอายัด — <b>{f.label}</b>{Number(f.amount) ? ` (วงเงิน ${fmt.money(Number(f.amount), 2)} บาท)` : ''}{f.reason ? ' · เหตุผล: ' + f.reason : ''} · {window.dpcFreezeText(f, cur.balance)}{fi.releasePending ? ' · มีคำขอยกเลิกอายัดรออนุมัติ' : ''}</>
                    : <>มีคำขออายัด <b>{f.label}</b> รออนุมัติ — ยังไม่มีผลจนกว่าจะอนุมัติ</>}</span>
                </div>
              );
            })()}
            {typeChange && (
              <div className="dat-warn" style={{ margin: '0 16px 12px', ...(typeChange.errs.length ? { background: 'var(--danger-50)', borderColor: 'color-mix(in srgb, var(--danger) 28%, transparent)', color: 'var(--danger)' } : {}) }}>
                <Icon name="info" size={14} />
                <div>{typeChange.errs.length
                  ? typeChange.errs.map((e, i) => <div key={i}>{e}</div>)
                  : <>เปลี่ยนเป็นประเภท <b>{typeChange.name}</b>{typeChange.newRate != null ? <> — อัตรา Int./Div. จะเปลี่ยนเป็น <b>{fmt.money(typeChange.newRate, 2)}%</b> ตามประเภทใหม่</> : null} · เลขที่บัญชีคงเดิม</>}</div>
              </div>
            )}
            <div className="dat-grid g2 dep-editacc-fields" style={{ paddingTop: 0 }}>
              <DatFieldLite label="เลขที่สมุด / Cert. (PB/Cert.)">
                <input className="cfg-input mono" readOnly disabled={form.noBook || !cur}
                       value={form.noBook ? '' : (window.depBookLabel ? window.depBookLabel(form.certNo) : form.certNo)}
                       title="ออกเลขที่สมุดอัตโนมัติ — ออกสมุดเล่มใหม่ที่เมนูสมุดคู่ฝาก / Auto Passbook"
                       placeholder={form.noBook ? 'ไม่มีสมุด (No Book)' : (cur ? 'ออกเลขอัตโนมัติเมื่อบันทึก' : '—')} />
              </DatFieldLite>
              <DatFieldLite label="เปิดบัญชีแบบไม่มีสมุด">
                <label className="dep-check" style={{ height: 32 }}>
                  <input type="checkbox" checked={form.noBook} onChange={(e) => set({ noBook: e.target.checked, certNo: e.target.checked ? '' : form.certNo })} />
                  <span>เปิดบัญชีแบบไม่มีสมุด ( No Book )</span>
                </label>
              </DatFieldLite>
              <DatFieldLite label="ชื่อบัญชี (TH)">
                <input className="cfg-input" value={form.nameTh} onChange={(e) => set({ nameTh: e.target.value })} placeholder="ชื่อ-นามสกุล / ชื่อบัญชี ภาษาไทย" />
              </DatFieldLite>
              <DatFieldLite label="ชื่อบัญชี (ENG)">
                <input className="cfg-input" value={form.nameEng} onChange={(e) => set({ nameEng: e.target.value.toUpperCase() })} placeholder="ACCOUNT NAME (ENGLISH)" />
              </DatFieldLite>
              <DatFieldLite label="หักหุ้นพูนทวี">
                <select className="cfg-input" value={depEditShareAllowed(form.typeCode) ? form.sharePlus : 'none'} disabled={!cur || !depEditShareAllowed(form.typeCode)}
                        title={cur && !depEditShareAllowed(form.typeCode) ? 'ประเภทเงินฝากนี้ไม่ได้ร่วมหักหุ้นพูนทวี (ตั้งที่ประเภทเงินฝาก › ข้อมูลหลัก)' : undefined}
                        onChange={(e) => set({ sharePlus: e.target.value })}>
                  {DEP_EDIT_SHAREPLUS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                </select>
              </DatFieldLite>
            </div>
          </div>

          {/* ── แท็บ ── */}
          <div className="tabs-container" style={{ marginTop: 12 }}>
            <div className="tabs-bar dep-editacc-tabs" style={{ paddingTop: 8 }}>
              {DEP_EDIT_TABS.map(t => (
                <button key={t.id} className={"tab" + (tab === t.id ? ' active' : '')} onClick={() => setTab(t.id)}>
                  <Icon name={t.icon} size={14} /> {t.label}
                  {t.id === 'joint' && form.joints.length > 0 && <span className="count">{form.joints.length}</span>}
                </button>
              ))}
            </div>

            {/* ข้อมูลสมาชิก */}
            {tab === 'member' && (
              <div className="tab-panel">
                {ownerKind === 'member' && (
                  <div className="dep-member-strip" style={{ marginBottom: 12 }}>
                    <div className="member-avatar" style={{ width: 34, height: 34 }}>{((cur && cur.name) || '').slice(0, 2)}</div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{cur ? cur.name : '—'} <span className="muted mono" style={{ fontWeight: 400 }}>· {cur ? cur.member : '—'}</span></div>
                      <div className="muted" style={{ fontSize: 12 }}>{cur ? cur.dept : '—'}</div>
                    </div>
                    <span className={"chip " + ((cur && cur.memberStatus) === 'ปฏิบัติงาน' ? 'success' : 'danger')}><span className="dot-c" />{(cur && cur.memberStatus)}</span>
                  </div>
                )}
                <div className="dat-grid g3" style={{ padding: 0 }}>
                  <DatFieldLite label="ประเภทเจ้าของบัญชี">
                    <div className="cfg-display-box">{cur ? DEP_OWNER_KIND_LABEL[ownerKind] : '—'}</div>
                  </DatFieldLite>
                  <DatFieldLite label={ownerKind === 'member' ? 'เลขสมาชิก' : 'รหัสอ้างอิง'}>
                    <div className="cfg-display-box mono">{cur ? cur.member : '—'}</div>
                  </DatFieldLite>
                  <DatFieldLite label={ownerKind === 'legal' ? 'ชื่อนิติบุคคล' : 'ชื่อ-สกุล เจ้าของบัญชี'}>
                    <div className="cfg-display-box">{cur ? cur.name : '—'}</div>
                  </DatFieldLite>
                  <DatFieldLite label="CIF">
                    <input className="cfg-input mono" value={form.cif} onChange={(e) => set({ cif: e.target.value })} placeholder="รหัสลูกค้ากลาง" />
                  </DatFieldLite>
                  <DatFieldLite label="ผู้ถือบัญชี">
                    <select className="cfg-input" value={form.holderType} onChange={(e) => set({ holderType: e.target.value })}>
                      {[...depEditHolders(), ...(form.holderType && !depEditHolders().some(o => o.v === form.holderType) ? [{ v: form.holderType, l: form.holderType + ' (ค่าเดิม)' }] : [])].map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                  </DatFieldLite>
                  <DatFieldLite label={ownerKind === 'legal' ? 'เลขทะเบียนนิติบุคคล' : 'เลขบัตรประชาชน'}>
                    <div className="cfg-display-box mono">{form.citizenId || '—'}</div>
                  </DatFieldLite>
                  <DatFieldLite label="โทรศัพท์">
                    <input className="cfg-input mono" value={form.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="เบอร์ติดต่อ" />
                  </DatFieldLite>
                  <DatFieldLite label="ที่อยู่ติดต่อ" span={2}>
                    <input className="cfg-input" value={form.address} onChange={(e) => set({ address: e.target.value })} placeholder="ที่อยู่สำหรับติดต่อ/ส่งเอกสาร" />
                  </DatFieldLite>
                </div>
              </div>
            )}

            {/* ผู้ฝากร่วม */}
            {tab === 'joint' && (
              <div className="tab-panel">
                <div className="dat-section-head is-bar" style={{ padding: '0 0 10px' }}>
                  <span className="head-bar" />
                  <div><div className="dat-section-title">ผู้ฝากร่วม</div><div className="muted" style={{ fontSize: 11.5 }}>กรณีบัญชีมีเจ้าของร่วมมากกว่าหนึ่งคน</div></div>
                  <div className="dep-sec-right"><button className="btn primary sm" onClick={addJoint}><Icon name="plus" /> เพิ่มผู้ฝากร่วม</button></div>
                </div>
                <div className="table-wrap" style={{ border: 0 }}>
                  <table className="tbl vch-grid-tbl">
                    <thead>
                      <tr>
                        <th className="center" style={{ width: 48 }}>ลำดับ</th>
                        <th style={{ width: 160 }}>เลขอ้างอิง</th>
                        <th>ชื่อ - นามสกุล</th>
                        <th style={{ width: 40 }} />
                      </tr>
                    </thead>
                    <tbody>
                      {form.joints.length === 0 ? (
                        <tr><td colSpan="4" className="center muted" style={{ padding: '18px 12px' }}>ไม่มีผู้ฝากร่วม — กด “เพิ่มผู้ฝากร่วม” เมื่อบัญชีมีเจ้าของร่วม</td></tr>
                      ) : form.joints.map((j, i) => (
                        <tr key={i}>
                          <td className="center mono">{i + 1}</td>
                          <td><input className="vch-cell-input mono" value={j.ref} onChange={(e) => setJoint(i, { ref: e.target.value })} placeholder="เลขสมาชิก/รหัส" /></td>
                          <td><input className="vch-cell-input" value={j.name} onChange={(e) => setJoint(i, { name: e.target.value })} placeholder="ชื่อ-นามสกุล ผู้ฝากร่วม" /></td>
                          <td className="center"><button className="bud-act danger" title="ลบแถว" onClick={() => delJoint(i)}><Icon name="close" size={13} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* เงื่อนไข */}
            {tab === 'cond' && (() => {
              // อัตรา / ภาษี / จำนวนครั้งการถอน — ตามค่าคงที่ประเภทเงินฝาก (ตรงกับหน้าฝาก/ถอน/โอน/ปิด)
              const rate = rule ? rule.rate : (cur ? Number(cur.rate || 0) : 0);
              const ruleTax = rule ? rule.taxRate : 0;
              const taxRate = form.taxMode === 'exempt' ? 0 : form.taxMode === 'fixed' ? 15 : ruleTax;
              const ledger = window.depTxnLoadLedger ? window.depTxnLoadLedger() : [];
              const mv = cur && window.dpcMoves ? window.dpcMoves(cur.accNo, ledger) : [];
              const monthKey = (window.dpcToday ? window.dpcToday() : new Date().toISOString()).slice(0, 7);
              const wdN = rule && rule.wdUsed != null ? rule.wdUsed : mv.filter(m => m.dc === '−' && String(m.date || '').slice(0, 7) === monthKey).length;
              const wdLabel = rule && rule.wdUsed != null ? 'ถอนในรอบนี้ / โควตา' : 'จำนวนครั้งการถอน (เดือนนี้)';
              const wdValue = rule && rule.wdUsed != null ? wdN + ' / ' + rule.wdMax : wdN.toLocaleString();
              const toBank = form.recvPay === 'tobank' || form.recvPay === 'toaccount';
              return (
              <div className="tab-panel ec-cond">
                <div className="ec-cond-kpis">
                  <div className="ec-cond-kpi"><span>ต้นเงิน</span><b className="mono">{cur ? fmt.money(cur.balance || 0, 2) : '0.00'}</b></div>
                  <div className="ec-cond-kpi" title={rule ? 'ที่มา: ' + rule.rateSrc : undefined}><span>อัตรา Int./Div.</span><b className="mono">{rate.toFixed(3)}%</b></div>
                  <div className="ec-cond-kpi"><span>รายการเคลื่อนไหว</span><b className="mono">{mv.length.toLocaleString()}</b></div>
                  <div className="ec-cond-kpi"><span>{wdLabel}</span><b className="mono">{wdValue}</b></div>
                </div>

                <section className="ec-cond-sec">
                  <h4 className="ec-cond-h">เงื่อนไขการถอน</h4>
                  <div className="ec-cond-row">
                    <DatFieldLite label="เงื่อนไข">
                      <textarea className="cfg-input" rows={3} value={form.withdrawCond} style={{ resize: 'vertical', minHeight: 72 }}
                                onChange={(e) => set({ withdrawCond: e.target.value })} placeholder="ระบุเงื่อนไขการถอน" />
                    </DatFieldLite>
                    <DatFieldLite label="หมายเหตุ">
                      <textarea className="cfg-input" rows={3} value={form.wdNote} style={{ resize: 'vertical', minHeight: 72 }}
                                onChange={(e) => set({ wdNote: e.target.value })} placeholder="หมายเหตุเพิ่มเติม" />
                    </DatFieldLite>
                  </div>
                </section>

                <section className="ec-cond-sec">
                  <h4 className="ec-cond-h">ดอกเบี้ย / ปันผล (Int./Div.)</h4>
                  <div className="ec-cond-g3">
                    <DatFieldLite label="เงื่อนไข Int./Div.">
                      <select className="cfg-input" value={form.intCond} onChange={(e) => set({ intCond: e.target.value })}>
                        {DEP_EDIT_INTCOND.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                      </select>
                    </DatFieldLite>
                    <DatFieldLite label="รับ Int./Div. โดย">
                      <select className="cfg-input" value={form.recvPay} onChange={(e) => set({ recvPay: e.target.value })}>
                        {DEP_EDIT_RECVPAY.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                      </select>
                    </DatFieldLite>
                    <DatFieldLite label="อัตราภาษี Int./Div.">
                      <div className="ec-cond-pair">
                        <select className="cfg-input" value={form.taxMode} onChange={(e) => set({ taxMode: e.target.value })}>
                          {DEP_EDIT_TAX.filter(o => o.v !== 'fixed' || form.taxMode === 'fixed').map(o => <option key={o.v} value={o.v}>{o.v === 'announce' ? o.l + ' (' + fmt.money(ruleTax, 2).replace(/\.00$/, '') + '%)' : o.l}</option>)}
                        </select>
                        <div className="cfg-display-box mono num">{taxRate.toFixed(3)}%</div>
                      </div>
                    </DatFieldLite>
                  </div>
                  {form.recvPay === 'compound' && (
                    <div className="ec-cond-bank">
                      <div className="ec-cond-bank-h">ทบต้น <span className="muted">· Int./Div. จะเพิ่มเข้ายอดเงินฝากของบัญชีนี้โดยอัตโนมัติ ไม่ต้องระบุบัญชีปลายทาง</span></div>
                    </div>
                  )}
                  {toBank && (
                    <div className="ec-cond-bank">
                      <div className="ec-cond-bank-h">{form.recvPay === 'toaccount' ? 'บัญชีเงินฝากสหกรณ์ที่รับ Int./Div.' : 'บัญชีธนาคารที่รับ Int./Div.'} <span className="muted">· แก้ไขได้ที่แท็บการโอนเงิน</span></div>
                      {form.recvPay === 'toaccount' ? (() => {
                        const ta = accounts.find(x => x.accNo === form.intToAcc);
                        return (
                          <div className="ec-cond-g4">
                            <DatFieldLite label="เลขที่บัญชี"><div className="cfg-display-box mono">{form.intToAcc || '—'}</div></DatFieldLite>
                            <DatFieldLite label="ชื่อบัญชี"><div className="cfg-display-box">{ta ? ta.name : '—'}</div></DatFieldLite>
                            <DatFieldLite label="ประเภทบัญชี"><div className="cfg-display-box">{ta ? ta.typeCode + ' ' + ta.type : '—'}</div></DatFieldLite>
                          </div>
                        );
                      })() : (
                      <div className="ec-cond-g4">
                        <DatFieldLite label="เลขที่บัญชี"><div className="cfg-display-box mono">{form.xferAcc || '—'}</div></DatFieldLite>
                        <DatFieldLite label="ชื่อบัญชี"><div className="cfg-display-box">{form.xferName || '—'}</div></DatFieldLite>
                        <DatFieldLite label="ธนาคาร"><div className="cfg-display-box">{form.xferBank || '—'}</div></DatFieldLite>
                        <DatFieldLite label="สาขา"><div className="cfg-display-box">{form.xferBranch || '—'}</div></DatFieldLite>
                      </div>
                      )}
                    </div>
                  )}
                </section>

                <section className="ec-cond-sec">
                  <h4 className="ec-cond-h">ประเภทผู้ถือบัญชี</h4>
                  <div className="ec-cond-g3">
                    <DatFieldLite label="ประเภทผู้ถือ">
                      <select className="cfg-input" value={form.holderType} onChange={(e) => set({ holderType: e.target.value })}>
                        {[...depEditHolders(), ...(form.holderType && !depEditHolders().some(o => o.v === form.holderType) ? [{ v: form.holderType, l: form.holderType + ' (ค่าเดิม)' }] : [])].map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                      </select>
                    </DatFieldLite>
                  </div>
                </section>
              </div>
              );
            })()}

            {/* การโอนเงิน */}
            {tab === 'transfer' && (
              <div className="tab-panel">
                {form.recvPay === 'toaccount' ? (() => {
                  const ta = accounts.find(x => x.accNo === form.intToAcc) || null;
                  const own = accounts.filter(x => x.accNo !== (cur && cur.accNo) && x.status === 'active');
                  return (
                    <>
                      <div className="dat-warn info" style={{ marginTop: 0, marginBottom: 12 }}>
                        <Icon name="info" size={14} />
                        <div>บัญชีเงินฝากสหกรณ์ที่รับโอน Int./Div. — ใช้เมื่อรับ Int./Div. โดย “โอนเข้าบัญชี”</div>
                      </div>
                      <div className="dat-grid g2" style={{ padding: 0 }}>
                        <DatFieldLite label="บัญชีเงินฝากปลายทาง">
                          <DepAccountSearchField accounts={own} value={ta} onPick={(a) => set({ intToAcc: a ? a.accNo : '' })}
                                                 placeholder="คลิกเพื่อค้นหาบัญชีเงินฝากสหกรณ์…" />
                        </DatFieldLite>
                        <DatFieldLite label="ชื่อบัญชี"><div className="cfg-display-box">{ta ? ta.name : '—'}</div></DatFieldLite>
                      </div>
                    </>
                  );
                })() : form.recvPay === 'compound' ? (
                  <div className="dat-warn info" style={{ marginTop: 0 }}>
                    <Icon name="info" size={14} />
                    <div>บัญชีนี้รับ Int./Div. แบบ “ทบต้น” — ไม่ต้องระบุบัญชีปลายทาง หากต้องการโอนออก ให้เปลี่ยน “รับ Int./Div. โดย” ที่แท็บเงื่อนไข</div>
                  </div>
                ) : (<>
                <div className="dat-warn info" style={{ marginTop: 0, marginBottom: 12 }}>
                  <Icon name="info" size={14} />
                  <div>บัญชีธนาคารปลายทางสำหรับรับโอน Int./Div. — ใช้เมื่อรับ Int./Div. โดย “โอนเข้าบัญชีธนาคาร”</div>
                </div>
                <div className="dat-grid g2" style={{ padding: 0 }}>
                  <DatFieldLite label="ธนาคาร">
                    <select className="cfg-input" value={form.xferBank} onChange={(e) => set({ xferBank: e.target.value, xferBranch: '' })}>
                      <option value="">— เลือกธนาคาร —</option>
                      {depEditBanks().map(b => <option key={b.name} value={b.name}>{b.code ? b.code + ' · ' : ''}{b.name}</option>)}
                      {form.xferBank && !depEditBanks().some(b => b.name === form.xferBank) && <option value={form.xferBank}>{form.xferBank} (ค่าเดิม)</option>}
                    </select>
                  </DatFieldLite>
                  <DatFieldLite label="เลขที่บัญชีธนาคาร">
                    <input className="cfg-input mono" value={form.xferAcc} onChange={(e) => set({ xferAcc: e.target.value })} placeholder="เลขบัญชีปลายทาง" />
                  </DatFieldLite>
                  <DatFieldLite label="ชื่อบัญชีธนาคาร">
                    <input className="cfg-input" value={form.xferName} onChange={(e) => set({ xferName: e.target.value })} placeholder="ชื่อบัญชีปลายทาง" />
                  </DatFieldLite>
                  <DatFieldLite label="สาขา">
                    <input className="cfg-input" list="dep-edit-branches" value={form.xferBranch} disabled={!form.xferBank} onChange={(e) => set({ xferBranch: e.target.value })} placeholder={form.xferBank ? 'ชื่อสาขา' : 'เลือกธนาคารก่อน'} />
                    <datalist id="dep-edit-branches">{depEditBranches(form.xferBank).map(b => <option key={b.code} value={b.name}>{b.code}</option>)}</datalist>
                  </DatFieldLite>
                </div>
                </>)}
              </div>
            )}
          </div>


          {slip && <div className="dep-slip-host"><DepSlip {...slip} /></div>}
        </div>
      )}
    </div>
  );
}

Object.assign(window, { DepEditAccountPage });
