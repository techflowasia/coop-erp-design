// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › การทำงาน — ขอผูกบัญชีเงินฝาก KTB
//  เลือกบัญชีเงินฝากที่มีอยู่ → ผูกบัญชีกรุงไทยและเบอร์โทรเพื่อเปิดใช้ ATM
//  สไตล์ตาม Design System (เขียวสหกรณ์ · Sarabun · การ์ดขาว)
// ════════════════════════════════════════════════════════════════════

const ATM_USER = 'จันทร์เพ็ญ มาลี';
const ATM_SUBTYPES = ['ออมทรัพย์ทั่วไป', 'ออมทรัพย์พิเศษ', 'ออมทรัพย์เพื่อการเกษียณ'];

// วันที่เคลื่อนไหวล่าสุด / บัญชีไม่เคลื่อนไหวเกิน 2 ปี (ถ้าโหลด data-dep-counter.js)
const atmLastMove = (a) => (window.dpcLastMove ? window.dpcLastMove(a.accNo, window.depTxnLoadLedger && window.depTxnLoadLedger()) : null);
const atmDormant = (a) => (window.dpcLastMove ? window.dpcIdleDays(atmLastMove(a)) > window.DPC_DORMANT_DAYS : false);

// ── การผูกบัญชีเงินฝาก KTB (ATM) ────────────────────────────────────
//  สถานะการผูกเก็บที่บัญชี: a.atm = { status: 'bound' | 'unbound', ktbAcc, phone, reqNo, date, by, ... }
//  ทะเบียนคำขอ (ผูก / ยกเลิกการผูก) เก็บแยกที่ dep_atm_requests — ดูย้อนหลังได้
window.depAtmReqLoad = () => { try { return JSON.parse(localStorage.getItem('dep_atm_requests') || '[]'); } catch (e) { return []; } };
window.depAtmReqAdd = (r) => { const l = window.depAtmReqLoad(); try { localStorage.setItem('dep_atm_requests', JSON.stringify([r, ...l])); } catch (e) {} };
// ตัวอย่าง: บัญชีที่ผูก KTB อยู่แล้ว (ใช้กับบัญชีที่ยังไม่เคยบันทึกสถานะการผูก)
window.DEP_ATM_SEED = {
  '001-2-58241-0': { status: 'bound', ktbAcc: '9810234567', phone: '0812345678', reqNo: 'ATM240112', date: '2024-01-12', by: 'จันทร์เพ็ญ มาลี', subType: 'ออมทรัพย์ทั่วไป', note: '' },
  '001-2-70020-5': { status: 'bound', ktbAcc: '9820456781', phone: '0898765432', reqNo: 'ATM230305', date: '2023-03-05', by: 'จันทร์เพ็ญ มาลี', subType: 'ออมทรัพย์ทั่วไป', note: '' },
  '101-2-58245-3': { status: 'bound', ktbAcc: '9830678912', phone: '0861122334', reqNo: 'ATM250718', date: '2025-07-18', by: 'สุนิสา ทองแท้', subType: 'ออมทรัพย์ทั่วไป', note: 'เปิดพร้อมสมัครสมาชิก' },
  '002-5-60112-3': { status: 'bound', ktbAcc: '9840891234', phone: '0954455667', reqNo: 'ATM260210', date: '2026-02-10', by: 'สุนิสา ทองแท้', subType: 'ออมทรัพย์พิเศษ', note: '' },
  '001-2-57003-9': { status: 'bound', ktbAcc: '9851012345', phone: '0837788990', reqNo: 'ATM220901', date: '2022-09-01', by: 'วิสุทธิ์ เจริญพร', subType: 'ออมทรัพย์ทั่วไป', note: '' },
  '001-2-70011-3': { status: 'unbound', ktbAcc: '9861123456', phone: '0829988776', reqNo: 'ATM210415', date: '2021-04-15', by: 'วิสุทธิ์ เจริญพร', unbindReqNo: 'ATC250320', unbindDate: '2025-03-20', unbindBy: 'สุนิสา ทองแท้', unbindReason: 'บัตร ATM สูญหาย/ชำรุด', unbindNote: '' },
};
(function () {
  const orig = window.depTxnLoadAccounts;
  if (!orig || orig.__atmSeed) return;
  const wrapped = function () {
    const list = orig.apply(this, arguments) || [];
    return list.map(a => (a && a.atm === undefined && window.DEP_ATM_SEED[a.accNo])
      ? { ...a, atm: { ...window.DEP_ATM_SEED[a.accNo] }, ktbAcc: window.DEP_ATM_SEED[a.accNo].status === 'bound' ? window.DEP_ATM_SEED[a.accNo].ktbAcc : '' } : a);
  };
  wrapped.__atmSeed = true;
  window.depTxnLoadAccounts = wrapped;
})();
window.depAtmBound = (a) => !!(a && a.atm && a.atm.status === 'bound');
window.depAtmKtb = (a) => (a && a.atm && a.atm.status === 'bound' ? a.atm.ktbAcc : '') || '';
// บันทึกค่าการผูกลงบัญชี (คืนบัญชีที่อัปเดตแล้ว)
window.depAtmSaveAcc = (accNo, atm) => {
  const list = window.depTxnLoadAccounts ? window.depTxnLoadAccounts() : [];
  let upd = null;
  const next = list.map(a => { if (a.accNo !== accNo) return a; upd = { ...a, atm, ktbAcc: atm && atm.status === 'bound' ? atm.ktbAcc : '' }; return upd; });
  if (window.depTxnSaveAccounts) window.depTxnSaveAccounts(next);
  return { acc: upd, list: next };
};
// ยอดเงินของบัญชี (ใช้ร่วมหน้าผูก / ปิดการผูก KTB) — คิดแบบเดียวกับหน้าเคาน์เตอร์ถอนเงิน
//  ยอดถอนได้ = ยอดคงเหลือ − ยอดคงไว้ขั้นต่ำ (ประเภทเงินฝาก) − วงเงินอายัด · อายัดห้ามถอน = 0
//  ยอดในสมุด = ยอดคงเหลือ − รายการที่ยังไม่ได้ปรับสมุด (คิวพิมพ์สมุด)
window.depAtmBalances = (a) => {
  if (!a) return { balance: 0, minBal: 0, frzAmt: 0, frzOut: false, withdrawable: 0, book: 0, pendingNet: 0, pendingCount: 0 };
  const balance = Number(a.balance) || 0;
  let minBal = 0;
  try { const t = (window.datLoad ? window.datLoad() : []).find(d => String(d.code) === String(a.typeCode)); minBal = Number(t && t.cond && t.cond.minBalance) || 0; } catch (e) {}
  const frz = window.dpcFreezeOf ? window.dpcFreezeOf(a.accNo) : null;
  const fr = window.dpcFreezeRule ? window.dpcFreezeRule(frz, balance) : { out: false, amt: 0 };
  const withdrawable = fr.out ? 0 : Math.max(0, Math.round((balance - minBal - (fr.amt || 0)) * 100) / 100);
  const q = (window.DEP_PASSBOOK_QUEUE_SEED || []).find(x => x.accNo === a.accNo);
  const pend = q && q.pending ? q.pending : [];
  const pendingNet = pend.reduce((s, p) => s + (Number(p.dp) || 0) - (Number(p.wd) || 0), 0);
  const book = a.bookBalance != null ? Number(a.bookBalance) : Math.round((balance - pendingNet) * 100) / 100;
  return { balance, minBal, frzAmt: fr.amt || 0, frzOut: !!fr.out, frzLabel: frz && frz.label, withdrawable, book, pendingNet, pendingCount: pend.length };
};
// คำอธิบายใต้ยอดถอนได้ / ยอดในสมุด
window.DepAtmBalHint = ({ b, kind }) => {
  if (kind === 'wd') {
    if (b.frzOut) return <div className="dep-atm-req">อายัดห้ามถอน{b.frzLabel ? ' — ' + b.frzLabel : ''}</div>;
    const parts = [b.minBal ? 'คงไว้ขั้นต่ำ ' + fmt.money(b.minBal, 2) : '', b.frzAmt ? 'อายัด ' + fmt.money(b.frzAmt, 2) : ''].filter(Boolean);
    return parts.length ? <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>หัก {parts.join(' · ')}</div> : null;
  }
  return b.pendingCount ? <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>ยังไม่ได้ปรับสมุด {b.pendingCount} รายการ</div> : null;
};
// เงื่อนไขขอผูก KTB — คืนเหตุผลที่ผูกไม่ได้ ('' = ผูกได้)
//  ค่าเริ่มต้น: เฉพาะบัญชีออมทรัพย์ของสมาชิก · ไม่ใช่เงินฝากประจำ · ไม่ถูกอายัดห้ามถอน · ยังไม่ผูก
const atmIsExt = (a) => !!a.extId || /^[EL]\d{5}$/.test(String(a.member || ''));
window.depAtmBindWhyNot = (a) => {
  if (!a) return 'ไม่พบบัญชี';
  if (a.status !== 'active') return 'บัญชีปิดแล้ว / ไม่ได้ใช้งาน';
  if (window.depAtmBound(a)) return 'ผูกบัญชีกรุงไทย ' + window.depAtmKtb(a) + ' อยู่แล้ว';
  if (atmIsExt(a)) return 'บัญชีบุคคลภายนอก/นิติบุคคล ผูก ATM ไม่ได้';
  if (window.depIsFixedType && window.depIsFixedType(a.typeCode)) return 'ประเภทเงินฝากประจำ ผูก ATM ไม่ได้';
  if (String(a.typeCode) === '14') return 'เงินฝากสำหรับหัก ฌปท / ฌาปนกิจ ผูก ATM ไม่ได้';
  const frz = window.dpcFreezeOf ? window.dpcFreezeOf(a.accNo) : null;
  if (frz && window.dpcFreezeRule && window.dpcFreezeRule(frz, a.balance).out) return 'บัญชีถูกอายัดห้ามถอน';
  return '';
};

// ─── Popup ค้นหาบัญชีเงินฝาก ─────────────────────────────────────────
function DepAccountSearchModal({ accounts, onPick, onClose, onlyActive = true, allAccounts, whyNot }) {
  const base = onlyActive ? accounts.filter(a => a.status === 'active') : accounts;
  const memById = (code) => (window.DEP_TXN_MEMBERS || []).find(m => m.code === code);
  // เลขบัตร / เลขผู้เสียภาษี — สมาชิก → ทะเบียนสมาชิก · E/L → ทะเบียนบุคคล/นิติบุคคลภายนอก
  const idOf = (a) => {
    if (a.citizenId) return a.citizenId;
    const mm = memById(a.member); if (mm && mm.citizenId) return mm.citizenId;
    const ml = (window.MEMBERS_LIST || []).find(x => x.code === a.member || String(x.code).replace(/^M-/, '') === a.member);
    if (ml && ml.citizenId) return ml.citizenId;
    const ext = (window.depExtPersonsLoad ? window.depExtPersonsLoad() : (window.DEP_EXT_PERSON_SEED || [])).find(p => p.code === a.member);
    if (ext) return ext.kind === 'juristic' ? (ext.taxId || ext.regNo || '') : (ext.citizenId || '');
    return '';
  };
  const [c, setC] = useState({ accNo: '', code: '', name: '', cid: '' });
  const [rows, setRows] = useState(base);
  const [dirty, setDirty] = useState(false);
  const [miss, setMiss] = useState([]);   // บัญชีที่ตรงเงื่อนไขแต่ใช้ในเมนูนี้ไม่ได้ (allAccounts + whyNot)
  const set = (k, v) => setC(p => ({ ...p, [k]: v }));
  const norm = (s) => String(s ?? '').toLowerCase().replace(/[\s-]/g, '');
  const run = () => {
    const an = norm(c.accNo), cd = norm(c.code), nm = norm(c.name), ci = norm(c.cid);
    const hit = (a) => (!an || norm(a.accNo).includes(an)) &&
      (!cd || norm(a.member).includes(cd)) &&
      (!nm || norm(a.name).includes(nm)) &&
      (!ci || norm(idOf(a)).includes(ci));
    const found = base.filter(hit);
    setRows(found);
    const inBase = new Set(found.map(a => a.accNo));
    setMiss(allAccounts && whyNot && (an || cd || nm || ci) ? allAccounts.filter(a => !inBase.has(a.accNo) && hit(a)).slice(0, 5) : []);
    setDirty(true);
  };
  const reset = () => { setC({ accNo: '', code: '', name: '', cid: '' }); setRows(base); setDirty(false); setMiss([]); };

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card list-modal gc-modal" role="dialog" aria-modal="true" style={{ width: 880 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="search" /></div>
          <h2>ค้นหาบัญชีเงินฝาก</h2>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="gc-search-grid lb-search-grid">
            <label className="gc-sf">
              <span>1. เลขที่บัญชี</span>
              <input value={c.accNo} onChange={(e) => set('accNo', e.target.value)}
                     onKeyDown={(e) => e.key === 'Enter' && run()} placeholder="เช่น 001-01-58241-00" className="mono" autoFocus />
            </label>
            <label className="gc-sf">
              <span>2. เลขทะเบียนสมาชิก</span>
              <input value={c.code} onChange={(e) => set('code', e.target.value)}
                     onKeyDown={(e) => e.key === 'Enter' && run()} placeholder="เช่น 58241" className="mono" />
            </label>
            <label className="gc-sf">
              <span>3. ชื่อบัญชี</span>
              <input value={c.name} onChange={(e) => set('name', e.target.value)}
                     onKeyDown={(e) => e.key === 'Enter' && run()} placeholder="ชื่อ-นามสกุล / ชื่อบัญชี" />
            </label>
            <label className="gc-sf">
              <span>4. เลขบัตรประชาชน</span>
              <input value={c.cid} onChange={(e) => set('cid', e.target.value)}
                     onKeyDown={(e) => e.key === 'Enter' && run()} placeholder="เลขบัตรประชาชน 13 หลัก" className="mono" />
            </label>
            <div className="gc-sf-actions">
              <button className="btn primary" onClick={run}>ค้นหา</button>
              <button className="btn" onClick={reset}>รีเซ็ต</button>
            </div>
          </div>

          <div className="gc-sub-title" style={{ marginTop: 4 }}>
            รายการบัญชีเงินฝาก <span className="muted" style={{ fontWeight: 400 }}>· พบ {rows.length} บัญชี</span>
          </div>
          <div className="table-wrap"><div className="table-scroll" style={{ maxHeight: 360 }}>
            <table className="tbl cs-tbl cs-hov-grey">
              <thead>
                <tr>
                  <th>เลขที่บัญชี</th>
                  <th>ประเภทเงินฝาก</th>
                  <th>สมาชิก</th>
                  <th>เลขบัตร / Tax ID</th>
                  <th>ชื่อบัญชี</th>
                  <th className="center">เคลื่อนไหวล่าสุด</th>
                  <th className="num">ยอดคงเหลือ</th>
                  <th style={{ width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan="8" className="empty-state">
                    {dirty ? (miss.length ? miss.map(a => <div key={a.accNo}>พบบัญชี <span className="mono">{a.accNo}</span> · {a.name} — ทำรายการในเมนูนี้ไม่ได้: {whyNot(a)}</div>) : 'ไม่พบบัญชีที่ตรงกับเงื่อนไข') : 'ระบุเลขที่บัญชี หรือเลขทะเบียนสมาชิก แล้วกดค้นหา'}
                  </td></tr>
                ) : rows.map(a => (
                  <tr key={a.accNo} className="clickable" onClick={() => onPick(a)}>
                    <td className="mono">{a.accNo}</td>
                    <td>{a.type}</td>
                    <td className="mono muted">{a.member}</td>
                    <td className="mono muted">{idOf(a) || '—'}</td>
                    <td>{a.name}</td>
                    <td className="center mono" style={atmDormant(a) ? { color: 'var(--danger)', fontWeight: 700 } : undefined}>{atmLastMove(a) ? fmt.date(atmLastMove(a)) : '—'}</td>
                    <td className="num mono">{fmt.money(a.balance, 2)}</td>
                    <td className="center">
                      <button className="btn ghost sm" style={{ padding: '0 6px' }}
                              onClick={(e) => { e.stopPropagation(); onPick(a); }} title="เลือกบัญชี">
                        <Icon name="chevRight" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        </div>
      </div>
    </>
  );
}

// ─── Trigger field — ปุ่มเรียก popup ค้นหาบัญชี ──────────────────────
function DepAccountSearchField({ accounts, value, onPick, placeholder = 'คลิกเพื่อค้นหาเลขที่บัญชี…', allAccounts, whyNot, onlyActive = true, compact = false }) {
  const [open, setOpen] = useState(false);
  const pick = (a) => { onPick(a); setOpen(false); };
  return (
    <>
      <button type="button" className="gc-member-trigger lb-trigger" onClick={() => setOpen(true)}>
        {value ? (
          <>
            <Icon name="wallet" size={14} />
            <span className="gc-mt-code mono">{value.accNo}</span>
            {!compact && <span className="gc-mt-name" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value.member} · {value.name}</span>}
            {compact
              ? <span title="เปลี่ยนบัญชี" style={{ marginLeft: 'auto', flex: '0 0 auto', display: 'inline-flex', color: 'var(--text-muted)' }}><Icon name="search" size={14} /></span>
              : <span className="lb-change"><Icon name="search" size={13} /> เปลี่ยน</span>}
          </>
        ) : (
          <>
            <Icon name="search" size={14} />
            <span className="muted" style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'left' }} title={placeholder}>{placeholder}</span>
            <span className="gc-dots" style={{ marginLeft: 'auto', flex: '0 0 auto' }}>…</span>
          </>
        )}
      </button>
      {open && <DepAccountSearchModal accounts={accounts} onPick={pick} onClose={() => setOpen(false)} allAccounts={allAccounts} whyNot={whyNot} onlyActive={onlyActive} />}
    </>
  );
}

// ─── ช่องเลขที่บัญชี: พิมพ์ค้นหาอัตโนมัติ + ปุ่มเปลี่ยน (popup) ─────────
function DepAccountNoField({ accounts, value, onPick, tint, placeholder = 'คลิกเพื่อค้นหาเลขที่บัญชี…' }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(value ? value.accNo : '');
  useEffect(() => { setQ(value ? value.accNo : ''); }, [value && value.accNo]);
  const digits = (s) => String(s ?? '').replace(/[^0-9]/g, '');
  const onType = (txt) => {
    setQ(txt);
    const d = digits(txt);
    if (d.length < 4) { if (!txt.trim() && value) onPick(null); return; }
    const hits = accounts.filter(a => a.status === 'active' && digits(a.accNo).includes(d));
    if (hits.length === 1) { if (!value || value.accNo !== hits[0].accNo) onPick(hits[0]); }
  };
  return (
    <>
      {value ? (
        <button type="button" className="gc-member-trigger lb-trigger dpc-accno-picked" onClick={() => setOpen(true)}
                style={tint ? { color: tint, borderColor: `color-mix(in srgb, ${tint} 32%, #fff)` } : undefined}>
          <Icon name="wallet" size={14} />
          <span className="gc-mt-code mono dpc-accno-big">{value.accNo}</span>
          <span className="lb-change" style={{ marginLeft: 'auto' }}><Icon name="search" size={13} /> เปลี่ยน</span>
        </button>
      ) : (
      <div className="dpc-accno look">
        <span className="dpc-accno-ico"><Icon name="search" size={14} /></span>
        <input className="cfg-input" value={q} placeholder={placeholder}
               onChange={(e) => onType(e.target.value)}
               onKeyDown={(e) => { if (e.key === 'Enter') setOpen(true); }} />
        <button type="button" className="dpc-accno-dots" onClick={() => setOpen(true)} title="ค้นหาบัญชีจากรายการ" aria-label="ค้นหาบัญชีจากรายการ">…</button>
      </div>
      )}
      {open && <DepAccountSearchModal accounts={accounts} onPick={(a) => { onPick(a); setOpen(false); }} onClose={() => setOpen(false)} />}
    </>
  );
}

function DepAtmOpenPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [accounts, setAccounts] = useState(window.depTxnLoadAccounts);
  const eligible = useMemo(() => accounts.filter(a => !window.depAtmBindWhyNot(a)), [accounts]);

  const [acc, setAcc] = useState(null);
  window.useEbHist && window.useEbHist({ acct: acc && acc.accNo, label: acc ? acc.accNo + ' · ' + (acc.name || '') : '' });
  const [ktbAcc, setKtbAcc] = useState('');
  const [subType, setSubType] = useState(ATM_SUBTYPES[0]);
  const [note, setNote] = useState('');
  const [phone, setPhone] = useState('');
  const [slip, setSlip] = useState(null);

  const member = useMemo(
    () => acc ? (window.DEP_TXN_MEMBERS || []).find(m => m.code === acc.member) || null : null,
    [acc]);

  // เมื่อเลือกบัญชี → รีเซ็ตค่าที่กรอก
  useEffect(() => { setKtbAcc(''); setNote(''); setPhone(''); setSubType(ATM_SUBTYPES[0]); setSlip(null); }, [acc && acc.accNo]);

  const bal = window.depAtmBalances(acc);
  const balance = bal.balance;
  const withdrawable = bal.withdrawable;     // ยอดคงเหลือ − คงไว้ขั้นต่ำ − อายัด
  const bookBalance = bal.book;              // ยอดคงเหลือ − รายการที่ยังไม่ปรับสมุด
  const certNo = acc?.certNo || (acc ? '—' : '');
  const citizenId = member?.citizenId || '—';

  const phoneOk = /^\d{9,10}$/.test(phone.replace(/\D/g, ''));
  const ktbOk = ktbAcc.replace(/\D/g, '').length >= 10;
  const bound = window.depAtmBound(acc);
  const canSubmit = !!acc && !bound && phoneOk && ktbOk;

  const reset = () => { setAcc(null); setKtbAcc(''); setNote(''); setPhone(''); setSubType(ATM_SUBTYPES[0]); setSlip(null); };

  const validate = () => {
    if (!acc) { onToast && onToast('กรุณาเลือกบัญชีเงินฝากก่อน'); return; }
    if (!ktbOk) { onToast && onToast('กรุณาระบุเลขบัญชีกรุงไทยให้ครบถ้วน'); return; }
    if (!phoneOk) { onToast && onToast('กรุณาระบุเบอร์โทรที่ใช้ผูกบัญชี ATM (บังคับ)'); return; }
    onToast && onToast('ตรวจสอบข้อมูลครบถ้วน — พร้อมบันทึกคำขอเปิดบัญชี ATM');
  };

  const submit = () => {
    if (!canSubmit) { validate(); return; }
    const why = window.depAtmBindWhyNot((window.depTxnLoadAccounts() || []).find(a => a.accNo === acc.accNo));
    if (why) { onToast && onToast('ผูกบัญชีไม่ได้ — ' + why); return; }
    if (window.depAskConfirm) {
      window.depAskConfirm({
        title: 'ยืนยันขอผูกบัญชีเงินฝาก KTB', okLabel: 'ยืนยันผูกบัญชี', onOk: doSubmit,
        lines: [['เลขที่บัญชี', acc.accNo], ['ชื่อบัญชี', acc.name], ['ประเภทเงินฝาก', acc.type + ' · ' + subType],
                ['บัญชีกรุงไทย (ATM)', ktbAcc.replace(/\D/g, '')], ['เบอร์โทร', phone.replace(/\D/g, '')]].concat(note.trim() ? [['หมายเหตุ', note.trim()]] : []),
      });
      return;
    }
    doSubmit();
  };
  const doSubmit = () => {
    const reqId = 'ATM' + String(Date.now()).slice(-6);
    const today = new Date().toISOString().slice(0, 10);
    const by = window.depOpsUser ? window.depOpsUser() : '';
    const ktbClean = ktbAcc.replace(/\D/g, ''), phoneClean = phone.replace(/\D/g, '');
    // 1) เก็บการผูกไว้ที่บัญชี  2) ลงทะเบียนคำขอ
    const { acc: upd, list } = window.depAtmSaveAcc(acc.accNo, { status: 'bound', ktbAcc: ktbClean, phone: phoneClean, reqNo: reqId, date: today, by, subType, note: note.trim() });
    window.depAtmReqAdd({ id: reqId, kind: 'bind', accNo: acc.accNo, member: acc.member, name: acc.name, ktbAcc: ktbClean, phone: phoneClean, date: today, by, note: note.trim(), at: new Date().toISOString() });
    setAccounts(list); if (upd) setAcc(upd);
    audit.log({
      action: 'create', module: 'เงินฝาก — ขอเปิดบัญชี ATM',
      target: `${acc.accNo} · ${acc.name}`,
      summary: `ขอเปิดบัญชี ATM ผูกบัญชีกรุงไทย ${ktbAcc} เบอร์ ${phone}`,
      changes: [
        { field: 'บัญชีกรุงไทย', before: '—', after: ktbAcc },
        { field: 'เบอร์โทร', before: '—', after: phone },
      ],
    });
    setSlip({
      title: 'คำขอผูกบัญชีเงินฝาก KTB',
      sub: `เลขที่คำขอ ${reqId} · วันที่ ${fmt.date(new Date().toISOString().slice(0, 10))}`,
      rows: [
        { k: 'เลขที่บัญชี', v: acc.accNo, mono: true },
        { k: 'ชื่อบัญชี', v: acc.name },
        { k: 'ประเภทเงินฝาก', v: acc.type },
        { k: 'ฝากประเภท', v: subType },
        { k: 'บัญชีกรุงไทย (ATM)', v: ktbAcc, mono: true },
        { k: 'สมาชิก', v: `${acc.member} · ${member?.name || acc.name}` },
        { k: 'เบอร์โทร', v: phone, mono: true },
        { k: 'ยอดคงเหลือ', v: fmt.money(balance, 2) + ' บาท', mono: true },
        { k: 'สถานะ', v: 'ผูกบัญชี KTB แล้ว', strong: true },
      ],
      foot: 'คำขอนี้จะส่งให้ธนาคารกรุงไทยผูกบัญชีเพื่อเปิดใช้บริการ ATM',
    });
    window.depSuccess({ title: 'บันทึกข้อมูลเรียบร้อยแล้ว', desc: 'บันทึกคำขอผูกบัญชีเงินฝาก KTB “' + acc.accNo + '” เรียบร้อยแล้ว' });
  };

  return (
    <div data-screen-label="หน้าขอผูกบัญชีเงินฝาก KTB" className="dep-open">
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
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ขอผูกบัญชีเงินฝาก KTB</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>เลือกบัญชีเงินฝากที่มีอยู่ แล้วผูกบัญชีกรุงไทยและเบอร์โทรเพื่อเปิดใช้บริการ ATM</div>
        </div>
        <span className="spacer" />
        <div className="dep-open-toolbar">
          <button className="btn sm" data-keep-top="" style={{ justifyContent: 'center' }} disabled={!acc && !ktbAcc && !note && !phone && !slip} onClick={reset}>ล้างหน้าจอ</button>
          {slip && <button className="btn sm" data-keep-top="" onClick={() => depPrintSlip(onToast)}><Icon name="print" /> พิมพ์เอกสาร</button>}
          <button className="btn primary sm" data-keep-top="" disabled={!canSubmit} onClick={submit}><Icon name="check" /> บันทึกคำขอ ATM</button>
        </div>
      </div>

      {/* 1 · ข้อมูลบัญชีเงินฝาก */}
      <div className="search-card dat-section">
        <DepSecHead icon="wallet" title="ข้อมูลบัญชีเงินฝาก" sub="ค้นหาและเลือกบัญชีเงินฝากที่ต้องการเปิดใช้ ATM" />
        <div className="dat-grid g2">
          <DatFieldLite label="เลขที่บัญชี" required>
            <DepAccountSearchField accounts={eligible} value={acc} allAccounts={accounts} whyNot={window.depAtmBindWhyNot}
                              onPick={setAcc} placeholder="คลิกเพื่อค้นหาเลขที่บัญชี / รหัสสมาชิก / ชื่อบัญชี…" />
            {bound && <div className="dep-atm-req" style={{ color: 'var(--primary-700, #237450)' }}>ผูกบัญชีกรุงไทย <span className="mono">{acc.atm.ktbAcc}</span> แล้ว · คำขอ {acc.atm.reqNo} · {fmt.date(acc.atm.date)}</div>}
          </DatFieldLite>
          <DatFieldLite label="ชื่อบัญชี">
            <div className="cfg-display-box">{acc ? acc.name : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="PB / Cert.">
            <div className="cfg-display-box mono">{certNo || '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="ประเภทเงินฝาก">
            <div className="cfg-display-box">{acc ? acc.type : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="เลขบัตร / Tax ID">
            <div className="cfg-display-box mono">{acc ? citizenId : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="ฝากประเภท">
            <select className="cfg-input" value={subType} disabled={!acc || bound} onChange={(e) => setSubType(e.target.value)}>
              {ATM_SUBTYPES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </DatFieldLite>
          <DatFieldLite label="บัญชีกรุงไทย (ผูก ATM)" required>
            <input className="cfg-input mono" value={bound ? acc.atm.ktbAcc : ktbAcc} disabled={!acc || bound}
                   onChange={(e) => setKtbAcc(e.target.value)} placeholder="เลขบัญชีกรุงไทย 10 หลัก" />
          </DatFieldLite>
          <DatFieldLite label="หมายเหตุ">
            <input className="cfg-input" value={note} disabled={!acc || bound}
                   onChange={(e) => setNote(e.target.value)} placeholder="หมายเหตุประกอบคำขอ (ถ้ามี)" />
          </DatFieldLite>
        </div>
      </div>

      {/* 2 · ข้อมูลสมาชิก */}
      <div className="search-card dat-section">
        <DepSecHead icon="members" title="ข้อมูลสมาชิก" sub="ข้อมูลเจ้าของบัญชีและยอดเงิน (ดึงจากบัญชีที่เลือก)" />
        <div className="dat-grid g2">
          <DatFieldLite label="ทะเบียนสมาชิก">
            <div className="cfg-display-box mono">{acc ? acc.member : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="ชื่อ - นามสกุล">
            <div className="cfg-display-box">{member?.name || acc?.name || '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="สังกัด">
            <div className="cfg-display-box">{member?.dept || acc?.dept || '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="เบอร์โทร">
            <input className={"cfg-input mono" + (acc && !phoneOk && phone ? ' cfg-input-error' : '')}
                   value={bound ? acc.atm.phone : phone} disabled={!acc || bound}
                   onChange={(e) => setPhone(e.target.value)} placeholder="เบอร์โทร (บังคับ) **"
                   style={{ ...(acc ? {} : {}) }} />
            {acc && !bound && <div className="dep-atm-req">** จำเป็นต้องระบุเพื่อผูกบัญชี ATM</div>}
          </DatFieldLite>
          <DatFieldLite label="ยอดคงเหลือ">
            <div className="cfg-display-box mono" style={{ textAlign: 'right' }}>{acc ? fmt.money(balance, 2) : '.00'}</div>
          </DatFieldLite>
          <DatFieldLite label="ยอดถอนได้">
            <div className="cfg-display-box mono" style={{ textAlign: 'right' }}>{acc ? fmt.money(withdrawable, 2) : '.00'}</div>
            {acc && <window.DepAtmBalHint b={bal} kind="wd" />}
          </DatFieldLite>
          <DatFieldLite label="ยอดในสมุด">
            <div className="cfg-display-box mono" style={{ textAlign: 'right' }}>{acc ? fmt.money(bookBalance, 2) : '—'}</div>
            {acc && <window.DepAtmBalHint b={bal} kind="book" />}
          </DatFieldLite>
        </div>
      </div>


      {slip && (
        <div className="dep-slip-host">
          <DepSlip {...slip} />
        </div>
      )}
    </div>
  );
}

Object.assign(window, { DepAtmOpenPage, DepAccountSearchField, DepAccountNoField, DepAccountSearchModal });
