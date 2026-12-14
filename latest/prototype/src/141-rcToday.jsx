// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงิน › พิมพ์ใบเสร็จ
//   • ใบเสร็จการเงิน            (RcFinReceiptPage)
//   • ใบหักภาษี ณ ที่จ่าย        (RcWhtCertPage)
// ════════════════════════════════════════════════════════════════════
const { useState: rcUseState, useMemo: rcUseMemo } = React;

const rcToday = () => window.DEPOSIT_WORKING_DATE || '2026-06-02';
const rcThai = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}/${m}/${Number(y) + 543}`; };
const rcMoney = (n, d = 2) => (window.fmt ? window.fmt.money(n, d) : Number(n).toFixed(d));
const rcMembers = () => (window.DN_MEMBERS || []);
const rcName = (m) => (m && m._ext ? m.name : (window.msFullName ? window.msFullName(m) : (m && m.name) || ''));

function rcRng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const rcSeed = (str) => String(str).split('').reduce((a, c) => a + c.charCodeAt(0) * 13, 41);

// ระบบงานต้นทางของใบเสร็จ (ตามระบบเดิม)
const RC_SYSTEMS = [
  { v: 'deposit',   l: 'เงินฝาก' },
  { v: 'dividend',  l: 'ปันผล' },
  { v: 'finance',   l: 'การเงิน' },
  { v: 'loan',      l: 'เงินกู้' },
  { v: 'sharedebt', l: 'หุ้นหนี้' },
  { v: 'share',     l: 'หุ้น' },
];
// ประเภทผู้ชำระ (ตามระบบเดิม)
const RC_MEMBER_TYPES = [
  { v: 'member',   l: 'สมาชิก' },
  { v: 'external', l: 'บุคคลภายนอก' },
  { v: 'coop',     l: 'สหกรณ์อื่น' },
  { v: 'other',    l: 'อื่นๆ' },
];
const RC_ITEMS = {
  deposit:   ['รับฝากออมทรัพย์', 'รับฝากออมทรัพย์พิเศษ', 'รับฝากประจำ 12 เดือน'],
  dividend:  ['รับคืนเงินปันผลจ่ายเกิน', 'รับเงินปันผล-เฉลี่ยคืนค้างจ่าย'],
  finance:   ['รับชำระหนี้เงินกู้สามัญ', 'รับค่าหุ้นรายเดือน', 'รับชำระดอกเบี้ยเงินกู้', 'รับเงินค่าธรรมเนียม', 'ธ.กรุงไทย ปณท (กระแสรายวัน) ในระบบ'],
  loan:      ['รับชำระเงินกู้ฉุกเฉิน', 'รับชำระเงินกู้สามัญ', 'รับชำระเบี้ยประกันเงินกู้'],
  sharedebt: ['รับชำระหุ้นและหนี้รายเดือน', 'รับชำระหุ้น-หนี้ค้างหัก'],
  share:     ['รับค่าหุ้นรายเดือน', 'รับซื้อหุ้นเพิ่ม'],
};
// ผู้ชำระที่ไม่ใช่สมาชิก
const RC_NONMEMBER = {
  external: () => (window.depExtPersonsLoad ? window.depExtPersonsLoad() : (window.DEP_EXT_PERSON_SEED || []))
    .map(x => ({ _ext: true, code: x.code, name: x.kind === 'juristic' ? x.orgName : ((x.title || '') + (x.firstName || '') + ' ' + (x.lastName || '')).trim(), dept: 'บุคคลภายนอก' })),
  coop: () => [
    ['C0001', 'สหกรณ์ออมทรัพย์ครูกรุงเทพมหานคร จำกัด'], ['C0002', 'สหกรณ์ออมทรัพย์ไปรษณีย์ไทย จำกัด'],
    ['C0003', 'สหกรณ์ออมทรัพย์ทีโอที จำกัด'], ['C0004', 'ชุมนุมสหกรณ์ออมทรัพย์แห่งประเทศไทย จำกัด'],
  ].map(([code, name]) => ({ _ext: true, code, name, dept: 'สหกรณ์อื่น' })),
  other: () => [
    ['O0001', 'บริษัท ไปรษณีย์ไทย จำกัด'], ['O0002', 'บริษัท โทรคมนาคมแห่งชาติ จำกัด (มหาชน)'], ['O0003', 'ผู้ชำระทั่วไป (ไม่ระบุ)'],
  ].map(([code, name]) => ({ _ext: true, code, name, dept: 'อื่นๆ' })),
};
const RC_OPERATORS = ['สุนิสา ทองแท้', 'วิสุทธิ์ เจริญพร', 'นารี กมล', 'ประยุทธ มานะ'];

// ── ใบเสร็จของวันที่/ระบบที่เลือก (demo, deterministic) ───────────────
// ช่องวันที่แบบไทย (วว/ดด/ปปปป) — เหมือนหน้าอื่น
function RcDateField({ value, onChange }) {
  const T = window.ThaiDateField;
  if (T) return <T value={value || ''} onChange={onChange} />;
  return <ErpDate value={value || ''} onChange={(v) => ((e) => onChange(e.target.value))({ target: { value: v } })} className="cfg-input" />;
}

function rcReceiptsOf({ system, date, memberType }) {
  const rnd = rcRng(rcSeed(system + date + memberType) || 97);
  const be = String(Number(date.slice(0, 4)) + 543).slice(2);
  const mm = date.slice(5, 7);
  const pool = memberType === 'member' ? rcMembers().slice(0, 14) : (RC_NONMEMBER[memberType] ? RC_NONMEMBER[memberType]() : []);
  const items = RC_ITEMS[system] || RC_ITEMS.finance;
  let seq = 2100 + Math.floor(rnd() * 400);
  return pool.slice(0, Math.min(pool.length, 5 + Math.floor(rnd() * 4))).map((m, i) => {
    seq += 1 + Math.floor(rnd() * 9);
    return {
      key: `${system}-${i}`,
      voucher: `RV${be}${mm}-${String(seq).padStart(5, '0')}`,
      receipt: `RC${be}${mm}-${String(seq + 400).padStart(5, '0')}`,
      member: m,
      item: items[Math.floor(rnd() * items.length)],
      amount: Math.round((500 + rnd() * 48000) * 100) / 100,
      by: RC_OPERATORS[Math.floor(rnd() * RC_OPERATORS.length)],
      printed: rnd() < 0.3,
    };
  });
}

function RcFinReceiptPage({ onToast }) {
  window.useBreadcrumb && window.useBreadcrumb([{ label: 'พิมพ์ใบเสร็จการเงิน', current: true }], []);
  const [system, setSystem] = rcUseState('finance');
  const [date, setDate] = rcUseState(rcToday());
  const [memberType, setMemberType] = rcUseState('member');
  const [memberNo, setMemberNo] = rcUseState('');
  const [receiptNo, setReceiptNo] = rcUseState('');
  const [rows, setRows] = rcUseState(null);
  const [sel, setSel] = rcUseState({});
  const [preview, setPreview] = rcUseState(null);

  const search = () => {
    let r = rcReceiptsOf({ system, date, memberType });
    if (memberNo.trim()) r = r.filter(x => String(x.member.code).includes(memberNo.trim()));
    if (receiptNo.trim()) r = r.filter(x => x.receipt.toLowerCase().includes(receiptNo.trim().toLowerCase()));
    setRows(r); setSel({});
  };
  const clear = () => { setSystem('finance'); setDate(rcToday()); setMemberType('member'); setMemberNo(''); setReceiptNo(''); setRows(null); setSel({}); };

  const list = rows || [];
  const selKeys = Object.keys(sel).filter(k => sel[k]);
  const allSel = list.length > 0 && list.every(r => sel[r.key]);
  const toggleAll = () => setSel(allSel ? {} : Object.fromEntries(list.map(r => [r.key, true])));
  const total = list.filter(r => sel[r.key]).reduce((a, r) => a + r.amount, 0);

  const openPreview = () => setPreview(list.filter(r => sel[r.key]));
  // พิมพ์รายการที่ระบุ → ติดสถานะ "พิมพ์แล้ว"
  const printRows = (items) => {
    const keys = new Set(items.map(r => r.key));
    setRows(prev => (prev || []).map(r => (keys.has(r.key) ? { ...r, printed: true } : r)));
    window.rcsPrintDocs && window.rcsPrintDocs(onToast, items.map(r => <RcReceiptDoc key={r.key} rec={{ ...r, receiptDate: date }} />));
  };
  const doPrint = () => { printRows(preview || []); setPreview(null); setSel({}); };
  // ปุ่มพิมพ์ในแถว — ใบที่พิมพ์แล้วต้องยืนยันพิมพ์ซ้ำ (ใบเสร็จพิมพ์ซ้ำควรกำกับ "สำเนา")
  const printOne = (r) => {
    if (!r.printed) { printRows([r]); return; }
    const lines = [['เลขที่ใบเสร็จ', r.receipt], ['สมาชิก', r.member.code + ' · ' + rcName(r.member)], ['จำนวนเงิน', rcMoney(r.amount) + ' บาท']];
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยืนยันพิมพ์ซ้ำใบเสร็จ', lines, okLabel: 'พิมพ์ซ้ำ', onOk: () => printRows([r]) });
    else if (window.confirm('ใบเสร็จนี้พิมพ์แล้ว ต้องการพิมพ์ซ้ำหรือไม่?')) printRows([r]);
  };

  return (
    <div data-screen-label="หน้าพิมพ์ใบเสร็จการเงิน">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>พิมพ์ใบเสร็จการเงิน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, maxWidth: 760 }}>
            เลือกระบบงานต้นทางและวันที่ทำรายการ เพื่อค้นหาใบเสร็จรับเงินที่ออกไว้ แล้วเลือกรายการที่ต้องการสั่งพิมพ์
          </div>
        </div>
        <span className="spacer" />
      </div>

      <div className="search-card">
        <div className="ap-form-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <label className="ap-field">
            <span className="ap-label">เลือกระบบ</span>
            <select className="cfg-input" value={system} onChange={e => { setSystem(e.target.value); setRows(null); }}>
              {RC_SYSTEMS.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
            </select>
          </label>
          <div className="ap-field">
            <span className="ap-label">ข้อมูลวันที่</span>
            <RcDateField value={date} onChange={v => { setDate(v); setRows(null); }} />
          </div>
          <label className="ap-field">
            <span className="ap-label">ประเภทผู้ชำระ</span>
            <select className="cfg-input" value={memberType} onChange={e => { setMemberType(e.target.value); setRows(null); }}>
              {RC_MEMBER_TYPES.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
            </select>
          </label>
          <label className="ap-field">
            <span className="ap-label">เลขที่สมาชิก</span>
            <input className="cfg-input mono" value={memberNo} placeholder="เช่น 050123"
                   onChange={e => setMemberNo(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()} />
          </label>
          <label className="ap-field" style={{ gridColumn: 'span 2' }}>
            <span className="ap-label">เลขที่ใบเสร็จ</span>
            <input className="cfg-input mono" value={receiptNo} placeholder="เช่น RC6906-02540"
                   onChange={e => setReceiptNo(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()} />
          </label>
          <div className="ap-field" style={{ gridColumn: 'span 2', alignSelf: 'end' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn primary" onClick={search}>ค้นหา</button>
              <button className="btn" onClick={clear}>รีเซ็ต</button>
            </div>
          </div>
        </div>
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="section-head" style={{ alignItems: 'center' }}>
          <span className="head-bar" /><h3>รายการใบเสร็จ</h3>
          <span className="muted" style={{ fontSize: 11 }}>
            {rows ? `พบ ${list.length} รายการ · ระบบ${(RC_SYSTEMS.find(s => s.v === system) || {}).l} · ${rcThai(date)}` : 'ยังไม่ได้ค้นหา'}
          </span>
        </div>

        {!rows ? (
          <div className="empty-state">
            <div style={{ marginBottom: 6 }}><Icon name="receipt" size={26} /></div>
            ระบุเงื่อนไขด้านบนแล้วกด “ค้นหา” เพื่อแสดงรายการใบเสร็จ
          </div>
        ) : (
          <>
            <div className="table-wrap"><div className="table-scroll">
              <table className="tbl ct-tbl" style={{ minWidth: 980 }}>
                <thead>
                  <tr>
                    <th style={{ width: 140 }}>เลขที่ใบสำคัญ</th>
                    <th style={{ width: 110 }}>เลขสมาชิก</th>
                    <th style={{ minWidth: 190 }}>ชื่อ – สกุล</th>
                    <th style={{ minWidth: 240 }}>รายการ</th>
                    <th className="right" style={{ width: 130 }}>จำนวนเงิน</th>
                    <th className="center" style={{ width: 100 }}>สถานะพิมพ์</th>
                    <th className="center" style={{ width: 170 }}>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map(r => (
                    <tr key={r.key}>
                      <td className="mono">{r.voucher}</td>
                      <td className="mono">{r.member.code}</td>
                      <td>{rcName(r.member)}</td>
                      <td>
                        <div>{r.item}</div>
                        <div className="muted" style={{ fontSize: 11 }}>ใบเสร็จ <span className="mono">{r.receipt}</span> · โดย {r.by}</div>
                      </td>
                      <td className="right mono">{rcMoney(r.amount)}</td>
                      <td className="center">
                        {r.printed ? <span className="pill ok">พิมพ์แล้ว</span> : <span className="pill neutral">ยังไม่พิมพ์</span>}
                      </td>
                      <td className="center">
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'nowrap' }}>
                          <button className="btn sm" onClick={() => setPreview([r])}><Icon name="eye" size={12} /> ดู</button>
                          <button className={'btn sm' + (r.printed ? '' : ' primary')} style={{ minWidth: 92, justifyContent: 'center' }} onClick={() => printOne(r)}>
                            <Icon name="print" size={12} /> {r.printed ? 'พิมพ์ซ้ำ' : 'พิมพ์'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {list.length === 0 && (
                    <tr><td colSpan="7" className="center muted" style={{ padding: 28 }}>ไม่พบใบเสร็จตามเงื่อนไขที่ระบุ</td></tr>
                  )}
                </tbody>
              </table>
            </div></div>

          </>
        )}
      </div>

      {preview && (
        <RcSheetPreviewModal
          title="ตัวอย่างใบเสร็จรับเงิน" subtitle="ระบบการเงิน · ใบเสร็จการเงิน"
          docs={preview.map(r => <RcReceiptDoc key={r.key} rec={{ ...r, receiptDate: date }} />)}
          onClose={() => setPreview(null)} onPrint={doPrint} />
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  ใบหักภาษี ณ ที่จ่าย (50 ทวิ) — ดึงจากใบสำคัญจ่ายจริง (อนุมัติแล้ว/จ่ายแล้ว ที่มีหักภาษี)
//  เลขที่หนังสือ/ประวัติการออก ใช้ทะเบียนเดียวกับปุ่ม "50 ทวิ" ในเมนูใบสำคัญจ่าย
// ════════════════════════════════════════════════════════════════════
const RC_WHT_PAYEE_TYPES = [
  { v: 'all',      l: 'ทั้งหมด' },
  { v: 'member',   l: 'สมาชิก' },
  { v: 'external', l: 'บุคคลภายนอก' },
  { v: 'coop',     l: 'สหกรณ์อื่น' },
  { v: 'other',    l: 'อื่นๆ' },
];
// จัดกลุ่มผู้ถูกหักภาษีตามประเภทของระบบเดิม (พนักงาน → อื่นๆ · คู่ค้าที่เป็นสหกรณ์ → สหกรณ์อื่น)
const rcWhtGroup = (cert) => cert.type === 'member' ? 'member'
  : cert.type === 'vendor' ? (/สหกรณ์|ชุมนุมสหกรณ์/.test(cert.name || '') ? 'coop' : 'external') : 'other';

const rcWhtYearStart = () => rcToday().slice(0, 4) + '-01-01';
function rcWhtSource() {
  const vs = (window.vchLoadVouchers ? window.vchLoadVouchers() : []).filter(v => v.status === 'approved' || v.status === 'paid');
  return (window.vchWhtRegister ? window.vchWhtRegister(vs) : []);
}

// ตัวอย่างหนังสือ 50 ทวิ (ใช้หน้าตาเดียวกับตัวอย่างใบเสร็จ) + ปุ่มยกเลิกหนังสือ
function RcWhtPreviewModal({ entry, issued, onClose, onPrint, onCancel }) {
  const [zoom, setZoom] = rcUseState(1);
  const WhtCertSheet = window.WhtCertSheet;
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card rcs-modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="modal-warnico"><Icon name="print" size={18} /></div>
          <div style={{ minWidth: 0 }}>
            <h2>ตัวอย่างหนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ)</h2>
            <div className="muted" style={{ fontSize: 11 }}>
              {entry.voucher.id} · {entry.cert.name} · {issued ? 'ออกแล้ว ' + issued.certNo : 'ยังไม่ออก'}
            </div>
          </div>
          <span className="spacer" style={{ flex: 1 }} />
          <div className="rcs-zoom">
            <button className="btn sm" onClick={() => setZoom(z => Math.max(0.6, Math.round((z - 0.1) * 10) / 10))}>−</button>
            <span className="mono" style={{ fontSize: 11, minWidth: 38, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
            <button className="btn sm" onClick={() => setZoom(z => Math.min(1.4, Math.round((z + 0.1) * 10) / 10))}>+</button>
          </div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body rcs-body">
          <div className="rcs-stack" style={{ '--rcs-zoom': zoom }}>
            <div className="rcs-paper" style={{ background: '#fff', width: 794, maxWidth: '100%', padding: '22px 26px', boxShadow: '0 1px 4px rgba(0,0,0,.15)', boxSizing: 'border-box' }}>
              {WhtCertSheet && <WhtCertSheet inline pages={[{ voucher: entry.voucher, cert: { ...entry.cert, _certNo: issued ? issued.certNo : '', _copy: !!issued } }]} />}
            </div>
          </div>
        </div>
        <div className="rcs-foot-bar">
          {issued && (
            <button className="btn danger" onClick={onCancel} title="ยกเลิกหนังสือฉบับนี้ แล้วออกฉบับใหม่ (เลขที่ใหม่)">
              <Icon name="close" size={13} /> ยกเลิกหนังสือ
            </button>
          )}
          <span className="muted" style={{ fontSize: 12 }}>ตัวอย่างเอกสารตามแบบฟอร์มจริง — ขนาด A4</span>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>ปิด</button>
          <button className="btn primary" onClick={onPrint}><Icon name="print" /> {issued ? 'พิมพ์ซ้ำ (สำเนา)' : 'พิมพ์เอกสาร'}</button>
        </div>
      </div>
    </>
  );
}

function RcWhtCertPage({ onToast }) {
  window.useBreadcrumb && window.useBreadcrumb([{ label: 'พิมพ์ใบหักภาษี ณ ที่จ่าย', current: true }], []);
  const [from, setFrom] = rcUseState(rcWhtYearStart());
  const [to, setTo] = rcUseState(rcToday());
  const [docNo, setDocNo] = rcUseState('');
  const [payeeType, setPayeeType] = rcUseState('all');
  const [payeeQ, setPayeeQ] = rcUseState('');
  const [pnd, setPnd] = rcUseState('all');
  const [rows, setRows] = rcUseState(null);
  const [tick, setTick] = rcUseState(0);           // รีเฟรชสถานะการออกหลังพิมพ์
  const [viewEntry, setViewEntry] = rcUseState(null);       // ดูตัวอย่างหนังสือ 50 ทวิ
  const [cancelEntry, setCancelEntry] = rcUseState(null);   // ยกเลิกหนังสือ
  const [cancelReason, setCancelReason] = rcUseState('');
  // กรุณาเลือก (ตามระบบเดิม): ฉบับที่จะพิมพ์
  const [cpCoop, setCpCoop] = rcUseState(false);     // “จากสหกรณ์” — คงไว้ตามระบบเดิม (รอยืนยันการใช้งาน)
  const [cpPayee, setCpPayee] = rcUseState(true);    // หนังสือสำหรับผู้ถูกหักภาษี ณ ที่จ่าย
  const [cpPayer, setCpPayer] = rcUseState(false);   // หนังสือสำหรับผู้หักภาษี ณ ที่จ่าย
  const [printPages, setPrintPages] = rcUseState(null);

  const search = () => {
    const q = payeeQ.trim().toLowerCase();
    const r = rcWhtSource().filter(e => {
      const d = e.cert.payDate || e.voucher.docDate || '';
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (docNo.trim() && !String(e.voucher.id).toLowerCase().includes(docNo.trim().toLowerCase())) return false;
      if (payeeType !== 'all' && rcWhtGroup(e.cert) !== payeeType) return false;
      if (pnd !== 'all' && e.cert.pndType !== pnd) return false;
      if (q && !(String(e.cert.name || '').toLowerCase().includes(q) || String(e.cert.payeeKey || '').toLowerCase().includes(q) || String(e.cert.taxId || '').includes(q))) return false;
      return true;
    }).sort((a, b) => String(a.cert.payDate || '').localeCompare(String(b.cert.payDate || '')) || a.voucher.id.localeCompare(b.voucher.id));
    setRows(r);
  };
  const clearWht = () => { setFrom(rcWhtYearStart()); setTo(rcToday()); setDocNo(''); setPayeeType('all'); setPayeeQ(''); setPnd('all'); setRows(null); };

  const list = rows || [];
  const issueMap = rcUseMemo(() => (window.vchCertIssueMap ? window.vchCertIssueMap() : {}), [rows, tick]);
  const issueOf = (e) => issueMap[window.vchCertIssueKey ? window.vchCertIssueKey(e.voucher.id, e.cert) : ''] || null;
  const cancelledMap = rcUseMemo(() => {
    const m = {};
    (window.vchCertCancelledList ? window.vchCertCancelledList() : []).forEach(r => { (m[r.key] = m[r.key] || []).push(r); });
    return m;
  }, [rows, tick]);
  const cancelledOf = (e) => cancelledMap[e.key] || [];
  const doCancel = () => {
    const e = cancelEntry; const reason = cancelReason.trim();
    if (!e || !reason) return;
    const rec = window.vchCertCancel && window.vchCertCancel(e.voucher.id, e.cert, reason);
    setCancelEntry(null); setCancelReason(''); setTick(t => t + 1);
    onToast && rec && onToast('ยกเลิกหนังสือ ' + rec.certNo + ' แล้ว — กด “พิมพ์” เพื่อออกฉบับใหม่ (เลขที่ใหม่)');
  };
  const totalTax = list.reduce((a, e) => a + Number(e.cert.totalTax || 0), 0);
  const sectionOf = (cert) => [...new Set((cert.rows || []).map(r => r.section))].map(k => (window.VCH_SECTION_TAG || {})[k] || k).join(' · ');
  const typeLabel = (cert) => (RC_WHT_PAYEE_TYPES.find(x => x.v === rcWhtGroup(cert)) || {}).l || '—';

  const copyKinds = () => [cpPayee && 'payee', cpPayer && 'payer'].filter(Boolean);
  const expandCopies = (pages) => {
    const kinds = copyKinds();
    return pages.flatMap(p => kinds.map(k => ({ ...p, cert: { ...p.cert, _copyFor: k } })));
  };
  const doPrintMany = (list) => {
    if (!copyKinds().length) { onToast && onToast('กรุณาเลือกฉบับที่จะพิมพ์ (สำหรับผู้ถูกหักภาษี / สำหรับผู้หักภาษี)'); return; }
    const base = list.map(e => ({ voucher: e.voucher, cert: e.cert }));
    const pages = expandCopies(window.vchCertPrepPrint ? window.vchCertPrepPrint(base) : base);
    setPrintPages(pages);
    setTimeout(() => { window.printWhtCert && window.printWhtCert(onToast); setTick(t => t + 1); }, 90);
  };
  const printAll = () => {
    if (!list.length) return;
    const issued = list.filter(e => issueOf(e)).length;
    const lines = [['จำนวนหนังสือ', list.length + ' ฉบับ'], ['ฉบับที่พิมพ์', [cpPayee && 'สำหรับผู้ถูกหักภาษี', cpPayer && 'สำหรับผู้หักภาษี'].filter(Boolean).join(' + ') || '—'],
      ['ออกใหม่', (list.length - issued) + ' ฉบับ'], ['พิมพ์เป็นสำเนา (ออกแล้ว)', issued + ' ฉบับ']];
    if (!copyKinds().length) { onToast && onToast('กรุณาเลือกฉบับที่จะพิมพ์ (สำหรับผู้ถูกหักภาษี / สำหรับผู้หักภาษี)'); return; }
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยืนยันพิมพ์ทั้งหมด', lines, okLabel: 'พิมพ์ทั้งหมด', onOk: () => doPrintMany(list) });
    else if (window.confirm('พิมพ์ทั้งหมด ' + list.length + ' ฉบับ?')) doPrintMany(list);
  };
  const doPrintOne = (e) => {
    if (!copyKinds().length) { onToast && onToast('กรุณาเลือกฉบับที่จะพิมพ์ (สำหรับผู้ถูกหักภาษี / สำหรับผู้หักภาษี)'); return; }
    const pages = expandCopies(window.vchCertPrepPrint ? window.vchCertPrepPrint([{ voucher: e.voucher, cert: e.cert }]) : [{ voucher: e.voucher, cert: e.cert }]);
    setPrintPages(pages);
    setTimeout(() => { window.printWhtCert && window.printWhtCert(onToast); setTick(t => t + 1); }, 90);
  };
  const printOne = (e) => {
    const iss = issueOf(e);
    if (!iss) {
      doPrintOne(e); return;
    }
    const lines = [['เลขที่หนังสือ', iss.certNo], ['ผู้ถูกหักภาษี', e.cert.name], ['ภาษีที่หัก', rcMoney(e.cert.totalTax) + ' บาท'], ['ออกครั้งแรก', rcThai(iss.firstAt) + (iss.by ? ' · ' + iss.by : '')]];
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยืนยันพิมพ์ซ้ำ (สำเนา)', lines, okLabel: 'พิมพ์สำเนา', onOk: () => doPrintOne(e) });
    else if (window.confirm('หนังสือนี้ออกแล้ว ต้องการพิมพ์สำเนาหรือไม่?')) doPrintOne(e);
  };
  const WhtCertSheet = window.WhtCertSheet;

  return (
    <div data-screen-label="หน้าพิมพ์ใบหักภาษี ณ ที่จ่าย">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>พิมพ์ใบหักภาษี ณ ที่จ่าย</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, maxWidth: 760 }}>
            หนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ) ของผู้รับเงินในใบสำคัญจ่ายที่อนุมัติแล้ว — เลขที่หนังสือใช้ร่วมกับปุ่ม “50 ทวิ” ในเมนูใบสำคัญจ่าย
            <div style={{ marginTop: 2 }}>หนังสือรับรองภาษีดอกเบี้ยเงินฝาก (ภ.ง.ด.2) → <a href="#deposit/tax-cert" style={{ color: 'var(--primary, #237450)' }}>ไปที่เมนูเงินฝาก › หนังสือรับรองภาษี</a></div>
          </div>
        </div>
      </div>

      <div className="search-card">
        <div className="ap-form-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="ap-field">
            <span className="ap-label">ตั้งแต่วันที่จ่าย</span>
            <RcDateField value={from} onChange={v => { setFrom(v); setRows(null); }} />
          </div>
          <div className="ap-field">
            <span className="ap-label">ถึงวันที่จ่าย</span>
            <RcDateField value={to} onChange={v => { setTo(v); setRows(null); }} />
          </div>
          <label className="ap-field">
            <span className="ap-label">เลขที่ใบทำรายการ</span>
            <input className="cfg-input mono" value={docNo} placeholder="เช่น PV-6909-0031"
                   onChange={e => setDocNo(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()} />
          </label>
          <label className="ap-field">
            <span className="ap-label">แบบ ภ.ง.ด.</span>
            <select className="cfg-input" value={pnd} onChange={e => { setPnd(e.target.value); setRows(null); }}>
              <option value="all">ทุกแบบ</option>
              {(window.VCH_PND_TYPES || ['ภ.ง.ด.3', 'ภ.ง.ด.53']).map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <label className="ap-field">
            <span className="ap-label">ประเภทสมาชิก</span>
            <select className="cfg-input" value={payeeType} onChange={e => { setPayeeType(e.target.value); setRows(null); }}>
              {RC_WHT_PAYEE_TYPES.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
            </select>
          </label>
          <label className="ap-field" style={{ gridColumn: 'span 2' }}>
            <span className="ap-label">เลขที่สมาชิก / ชื่อ</span>
            <input className="cfg-input" value={payeeQ} placeholder="เลขที่สมาชิก รหัส ชื่อ หรือเลขผู้เสียภาษี"
                   onChange={e => setPayeeQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()} />
          </label>
          <div className="ap-field" style={{ alignSelf: 'end' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn primary" onClick={search}>ค้นหา</button>
              <button className="btn" onClick={clearWht}>รีเซ็ต</button>
            </div>
          </div>
        </div>
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="section-head">
          <span className="head-bar" /><h3>รายการใบสำคัญจ่าย</h3>
          <span className="muted" style={{ fontSize: 11 }}>
            {rows ? `พบ ${list.length} รายการ · ${rcThai(from)} – ${rcThai(to)}` : 'ยังไม่ได้ค้นหา'}
          </span>
          <span className="spacer" style={{ flex: 1 }} />
          {rows && list.length > 0 && (
            <button className="btn sm" onClick={printAll}><Icon name="print" size={13} /> พิมพ์ทั้งหมด ({list.length})</button>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', margin: '2px 0 10px', fontSize: 13 }}>
          <b style={{ color: 'var(--danger, #cf1322)' }}>กรุณาเลือก</b>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }} title="ตามระบบเดิม — รอยืนยันการใช้งาน">
            <input type="checkbox" checked={cpCoop} onChange={e => setCpCoop(e.target.checked)} /> จากสหกรณ์
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={cpPayee} onChange={e => setCpPayee(e.target.checked)} /> หนังสือสำหรับผู้ถูกหักภาษี ณ ที่จ่าย
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={cpPayer} onChange={e => setCpPayer(e.target.checked)} /> หนังสือสำหรับผู้หักภาษี ณ ที่จ่าย
          </label>
        </div>

        {!rows ? (
          <div className="empty-state">
            <div style={{ marginBottom: 6 }}><Icon name="receipt" size={26} /></div>
            ระบุช่วงวันที่แล้วกด “ค้นหา” เพื่อแสดงผู้รับเงินที่ถูกหักภาษี ณ ที่จ่ายจากใบสำคัญจ่าย
          </div>
        ) : (
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl ct-tbl" style={{ width: '100%', minWidth: 940 }}>
              <thead>
                <tr>
                  <th className="center" style={{ width: 56 }}>ลำดับ</th>
                  <th style={{ width: 130 }}>เลขใบทำรายการ</th>
                  <th>ผู้เสียภาษี</th>
                  <th style={{ width: 130 }}>เลขผู้เสียภาษี</th>
                  <th className="right" style={{ width: 120 }}>จำนวนเงิน</th>
                  <th className="right" style={{ width: 105 }}>ภาษี</th>
                  <th className="center" style={{ width: 110 }}>สถานะ</th>
                  <th className="center" style={{ width: 170 }}>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {list.map((e, idx) => {
                  const iss = issueOf(e);
                  const cxl = cancelledOf(e);
                  return (
                    <tr key={e.key}>
                      <td className="center mono">{idx + 1}</td>
                      <td>
                        <div className="mono">{e.voucher.id}</div>
                        <div className="muted" style={{ fontSize: 11 }}>จ่าย {rcThai(e.cert.payDate || e.voucher.docDate)}</div>
                      </td>
                      <td>
                        <div>{e.cert.name}</div>
                        <div className="muted" style={{ fontSize: 11, whiteSpace: 'normal' }}>{typeLabel(e.cert)} · {sectionOf(e.cert).replace(/\s*\([^)]*\)/g, '')} · {e.cert.pndType}</div>
                      </td>
                      <td className="mono">{e.cert.taxId || '—'}</td>
                      <td className="right mono">{rcMoney(e.cert.totalAmount)}</td>
                      <td className="right mono">{rcMoney(e.cert.totalTax)}</td>
                      <td className="center">
                        {iss ? <><span className="pill ok">ออกแล้ว</span><div className="muted mono" style={{ fontSize: 10.5, marginTop: 2 }}>{iss.certNo}</div></>
                             : <span className="pill neutral">ยังไม่ออก</span>}
                        {cxl.length > 0 && (
                          <div className="muted" style={{ fontSize: 10.5, marginTop: 2 }} title={cxl.map(r => r.certNo + ' — ' + (r.cancelReason || '')).join('\n')}>
                            ยกเลิก <span className="mono" style={{ textDecoration: 'line-through' }}>{cxl[cxl.length - 1].certNo}</span>{cxl.length > 1 ? ' +' + (cxl.length - 1) : ''}
                          </div>
                        )}
                      </td>
                      <td className="center">
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'nowrap' }}>
                          <button className="btn sm" onClick={() => setViewEntry(e)}><Icon name="eye" size={12} /> ดู</button>
                          <button className={'btn sm' + (iss ? '' : ' primary')} style={{ minWidth: 92, justifyContent: 'center' }} onClick={() => printOne(e)}>
                            <Icon name="print" size={12} /> {iss ? 'พิมพ์ซ้ำ' : 'พิมพ์'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {list.length === 0 && (
                  <tr><td colSpan="8" className="center muted" style={{ padding: 28 }}>ไม่พบรายการหักภาษี ณ ที่จ่ายตามเงื่อนไขที่ระบุ</td></tr>
                )}
              </tbody>
              {list.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan="4" className="right" style={{ fontWeight: 600 }}>รวม {list.length} รายการ</td>
                    <td className="right mono" style={{ fontWeight: 600 }}>{rcMoney(list.reduce((a, e) => a + Number(e.cert.totalAmount || 0), 0))}</td>
                    <td className="right mono" style={{ fontWeight: 700 }}>{rcMoney(totalTax)}</td>
                    <td colSpan="2" />
                  </tr>
                </tfoot>
              )}
            </table>
          </div></div>
        )}
      </div>

      {viewEntry && (
        <RcWhtPreviewModal entry={viewEntry} issued={issueOf(viewEntry)}
          onClose={() => setViewEntry(null)}
          onPrint={() => { const e = viewEntry; setViewEntry(null); setTimeout(() => printOne(e), 60); }}
          onCancel={() => { const e = viewEntry; setViewEntry(null); setCancelEntry(e); setCancelReason(''); }} />
      )}
      {cancelEntry && (() => {
        const iss = issueOf(cancelEntry);
        return (
          <>
            <div className="modal-backdrop" style={{ zIndex: 1099 }} onClick={() => setCancelEntry(null)} />
            <div className="modal-card" style={{ width: 480, zIndex: 1100 }} role="dialog" aria-modal="true">
              <div className="modal-head">
                <div className="modal-warnico"><Icon name="close" size={18} /></div>
                <div style={{ minWidth: 0 }}>
                  <h2>ยกเลิกหนังสือรับรอง 50 ทวิ</h2>
                  <div className="muted" style={{ fontSize: 11 }}>ฉบับเดิมจะถูกเก็บเป็นประวัติ “ยกเลิก” · ออกฉบับใหม่จะได้เลขที่ใหม่</div>
                </div>
                <span className="spacer" style={{ flex: 1 }} />
                <button className="close-btn" onClick={() => setCancelEntry(null)}><Icon name="close" /></button>
              </div>
              <div className="modal-body">
                <div className="rcs-kv" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="rcs-kv-i"><div className="rcs-kv-k">เลขที่หนังสือ</div><div className="rcs-kv-v mono">{iss ? iss.certNo : '—'}</div></div>
                  <div className="rcs-kv-i"><div className="rcs-kv-k">ใบสำคัญจ่าย</div><div className="rcs-kv-v mono">{cancelEntry.voucher.id}</div></div>
                  <div className="rcs-kv-i"><div className="rcs-kv-k">ผู้ถูกหักภาษี</div><div className="rcs-kv-v">{cancelEntry.cert.name}</div></div>
                  <div className="rcs-kv-i"><div className="rcs-kv-k">ภาษีที่หัก</div><div className="rcs-kv-v mono">{rcMoney(cancelEntry.cert.totalTax)} บาท</div></div>
                </div>
                <label className="ap-field" style={{ marginTop: 6 }}>
                  <span className="ap-label">เหตุผลการยกเลิก *</span>
                  <textarea className="cfg-input" rows={3} value={cancelReason} autoFocus
                            placeholder="เช่น เลขประจำตัวผู้เสียภาษีผิด / ที่อยู่ไม่ถูกต้อง"
                            onChange={ev => setCancelReason(ev.target.value)} />
                </label>
              </div>
              <div className="rcs-foot-bar">
                <span className="spacer" style={{ flex: 1 }} />
                <button className="btn" onClick={() => setCancelEntry(null)}>ปิด</button>
                <button className="btn danger" disabled={!cancelReason.trim()} onClick={doCancel}>ยืนยันยกเลิกหนังสือ</button>
              </div>
            </div>
          </>
        );
      })()}
      {WhtCertSheet && printPages && <WhtCertSheet pages={printPages} />}
    </div>
  );
}

Object.assign(window, { RcFinReceiptPage, RcWhtCertPage });
