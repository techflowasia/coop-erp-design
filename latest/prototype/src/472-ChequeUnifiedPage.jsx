// ════════════════════════════════════════════════════════════════════
//  ระบบการเงิน › ออกเช็ค — หน้ารวมทุกรูปแบบ
//  แหล่งรายการ (ทุกระบบ / เงินกู้ / เงินฝาก / CBT / ค่าใช้จ่าย)
//  × วิธีออกเช็ค (1 Slip : 1 เช็ค · รวมหลาย Slip เป็น 1 เช็ค · แตก 1 Slip เป็นหลายเช็ค)
//  เมนูเดิมทั้ง 6 เมนูยังคงอยู่
// ════════════════════════════════════════════════════════════════════
const CU_SOURCES = [
  { v: 'all',     l: 'ทุกระบบ' },
  { v: 'loan',    l: 'เงินกู้' },
  { v: 'deposit', l: 'เงินฝาก' },
  { v: 'cbt',     l: 'CBT' },
  { v: 'expense', l: 'ค่าใช้จ่าย' },
];
const CU_SYS_LABEL = { loan: 'เงินกู้', deposit: 'เงินฝาก', cbt: 'CBT', expense: 'ค่าใช้จ่าย' };
const CU_SYS_PILL  = { loan: 'info', deposit: 'ok', cbt: 'warn', expense: 'neutral' };
const CU_MODES = [
  { v: 'one',   l: '1 Slip : 1 เช็ค',            d: 'เลือกได้หลาย Slip — ออกเช็คแยกใบละ Slip' },
  { v: 'merge', l: 'รวมหลาย Slip เป็น 1 เช็ค',   d: 'เลือกหลาย Slip จากระบบเดียวกัน — รวมยอดเป็นเช็คใบเดียว' },
  { v: 'split', l: 'แตก 1 Slip เป็นหลายเช็ค',    d: 'เลือก 1 Slip — แบ่งยอดออกเป็นเช็คหลายใบตามผู้รับเงิน' },
  { v: 'manual', l: 'ไม่มี Slip (กรอกเอง)', d: 'ไม่ต้องเลือก Slip — กรอกผู้รับเงิน ยอดเงิน และเอกสารอ้างอิงเอง' },
];
const CU_TYPE_OF = { loan: '01', cbt: '01', deposit: '00', expense: '04' };

function cuRows(src) {
  const tag = (sys, list) => list.map(r => ({ ...r, sys, key: sys + ':' + r.ref }));
  const cbt = ciCbtRows().map(r => ({ ref: 'CBT-' + r.contractNo, contractNo: r.contractNo, memberCode: r.memberCode,
    name: r.name, date: r.date, detail: 'จ่ายเงินกู้ฉุกเฉินแบบกลุ่ม (CBT)', amount: r.amount }));
  const by = {
    loan: tag('loan', ciSourceRows('loan')),
    deposit: tag('deposit', ciSourceRows('deposit')),
    cbt: tag('cbt', cbt),
    expense: tag('expense', ciSourceRows('expense')),
  };
  return src === 'all' ? [...by.loan, ...by.deposit, ...by.cbt, ...by.expense] : (by[src] || []);
}

// วันที่ดึงรายการเริ่มต้น = วันทำการ (ตรงกับวันที่หน้าเช็ค)
function cuDefaultDate() { return ciToday(); }
// จำเล่มเช็คล่าสุดที่ใช้ (ต่อเครื่อง/เบราว์เซอร์) — เปิดหน้าใหม่ไม่ต้องเลือกเล่มซ้ำ
const CU_BOOK_KEY = 'cu.lastChequeBook';
function cuSavedBook() {
  let id = '';
  try { id = window.localStorage.getItem(CU_BOOK_KEY) || ''; } catch (e) {}
  const b = id && ciBooks().find(x => x.id === id);
  return b && ciFreeLeaves(b.id).length ? b : null; // เล่มถูกลบ/ใช้หมดแล้ว → กลับไปค่าเริ่มต้น
}
function cuSaveBook(id) {
  try { id ? window.localStorage.setItem(CU_BOOK_KEY, id) : window.localStorage.removeItem(CU_BOOK_KEY); } catch (e) {}
}
// เลขที่เช็คเริ่มต้น = ใบว่างใบแรกของเล่ม (ขึ้นให้ทันที ไม่ต้องเลือกเอง)
function cuFirstLeaf(bookId) {
  const l = bookId ? ciFreeLeaves(bookId)[0] : null;
  return l ? l.no : '';
}
function cuInitForm() {
  const f = ciNewForm('deposit');
  const b = cuSavedBook();
  const next = b ? { ...f, accountId: ciAcctIdOfBook(b), bookId: b.id } : f;
  return { ...next, chequeNo: cuFirstLeaf(next.bookId) };
}

// ════════════════════════════════════════════════════════════════════
//  ตัวอย่างเช็คก่อนพิมพ์ — ตำแหน่งข้อมูลตามแบบเช็คในเมนู "จัดการแบบเช็ค"
//  (ธนาคารตามบัญชีที่ตัดจาก · เครื่องพิมพ์ เลเซอร์/ดอทเมทริกซ์)
// ════════════════════════════════════════════════════════════════════
const CU_BANK_CF = [['กรุงไทย', 'KTB'], ['กสิกร', 'KBNK'], ['กรุงเทพ', 'BBL'], ['ไทยพาณิชย์', 'SCB'], ['นครหลวง', 'SCIB'], ['ออมสิน', 'GSB']];
const CU_TPL_DEFAULT = { bank: 'ธ.กรุงไทย', bankCode: 'KTB', mode: 'LAS', size: 'ใหญ่', width: 175, height: 80, stubWidth: 58,
  pos: { sDate: { x: 12, y: 16 }, sAmount: { x: 12, y: 26 }, sName: { x: 12, y: 36 }, sAcct: { x: 12, y: 46 }, sNote: { x: 12, y: 56 },
    fDate: { x: 138, y: 18 }, fPayee: { x: 68, y: 31 }, fNumber: { x: 140, y: 31 }, fText: { x: 68, y: 43 }, fBearer: { x: 118, y: 31 } } };
const cuTplFor = (acct, printer, size) => {
  const name = acct ? ciAcctBank(acct) : '';
  const code = (CU_BANK_CF.find(([k]) => name.includes(k)) || [null, 'KTB'])[1];
  const mode = printer === 'Dot Matrix' ? 'DOT' : 'LAS';
  let list = [];
  try { list = typeof chqfLoad === 'function' ? chqfLoad() : []; } catch (e) {}
  return list.find(t => t.bankCode === code && t.mode === mode && (!size || t.size === size))
    || list.find(t => t.bankCode === code && t.mode === mode)
    || list.find(t => t.bankCode === code) || { ...CU_TPL_DEFAULT, bankCode: code };
};
const cuThDMY = (iso, sep) => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return [d, m, String(Number(y) + 543)].join(sep); };
const cuBaht = (n) => (window.bahtText ? window.bahtText(n) : fmt.money(n, 2) + ' บาท');

function CuChequeSheet({ tpl, p, f, acct, slip, crossed, strike, scale }) {
  const S = (mm) => mm * scale;
  const pos = tpl.pos || CU_TPL_DEFAULT.pos;
  const ink = '#7a92b4';                                     // สีพิมพ์ฟอร์มของธนาคาร (จาง)
  const face = S(tpl.stubWidth);
  const PT = ({ k, children, style }) => pos[k] ? (
    <div style={{ position: 'absolute', left: S(pos[k].x), top: S(pos[k].y), transform: 'translateY(-50%)', whiteSpace: 'nowrap',
                  fontSize: Math.max(11, 3.3 * scale), fontWeight: 600, color: '#111', fontFamily: 'var(--mono, monospace)', ...style }}>{children}</div>
  ) : null;
  const FL = ({ x, y, children, style }) => (
    <div style={{ position: 'absolute', left: S(x), top: S(y), transform: 'translateY(-50%)', whiteSpace: 'nowrap', fontSize: Math.max(9, 2.6 * scale), color: ink, ...style }}>{children}</div>
  );
  const line = (x1, x2, y) => <div style={{ position: 'absolute', left: S(x1), width: Math.max(0, S(x2 - x1)), top: S(y) + Math.max(6, 2 * scale), borderBottom: '1px dotted ' + ink }} />;
  const bankName = acct ? ciAcctBank(acct) : tpl.bank;
  const dateDigits = f.printDate === false ? '' : cuThDMY(f.faceDate, '');
  const numDigits = (s) => String(s || '').replace(/\D/g, '');
  return (
    <div style={{ position: 'relative', width: S(tpl.width), height: S(tpl.height), background: '#f3f8fd', overflow: 'hidden',
                  backgroundImage: 'repeating-linear-gradient(135deg, rgba(122,146,180,.07) 0 2px, transparent 2px 9px)',
                  border: '1px solid #b9c8dc', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,.08)', flex: 'none' }}>
      {/* ต้นขั้ว */}
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: face, background: '#fafcfe' }} />
      <div style={{ position: 'absolute', left: face, top: 0, bottom: 0, borderLeft: '1px dashed ' + ink }} />
      <FL x={3} y={6} style={{ fontWeight: 600 }}>ต้นขั้วเช็ค</FL>
      {[['sDate', 'วันที่'], ['sAmount', 'จำนวนเงิน'], ['sName', 'ชื่อ'], ['sAcct', 'สกอ.'], ['sNote', 'หมายเหตุ']].map(([k, l]) => pos[k] ? (
        <React.Fragment key={k}>
          <FL x={3} y={pos[k].y - 4.2} style={{ fontSize: Math.max(8, 2.2 * scale) }}>{l}</FL>
          {line(3, tpl.stubWidth - 3, pos[k].y - 1.2)}
        </React.Fragment>
      ) : null)}

      {/* หน้าเช็ค — แบบฟอร์มที่ธนาคารพิมพ์มา (จาง) */}
      <FL x={tpl.stubWidth + 30} y={7} style={{ fontWeight: 700, fontSize: Math.max(10, 3 * scale) }}>{bankName}</FL>
      <FL x={tpl.stubWidth + 30} y={11.5}>{acct && acct.branch ? acct.branch : ''}</FL>
      {pos.fDate && <>
        <FL x={pos.fDate.x - 11} y={pos.fDate.y}>วันที่</FL>
        {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
          <div key={i} style={{ position: 'absolute', left: S(pos.fDate.x - 1.5 + i * 3.9 + (i >= 2 ? 1.2 : 0) + (i >= 4 ? 1.2 : 0)), top: S(pos.fDate.y - 3), width: S(3.5), height: S(6),
                                border: '1px solid ' + ink, borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontFamily: 'var(--mono, monospace)', fontWeight: 700, fontSize: Math.max(11, 3.4 * scale), color: '#111' }}>{dateDigits[i] || ''}</div>
        ))}
      </>}
      {pos.fPayee && <>
        <FL x={tpl.stubWidth + 4} y={pos.fPayee.y}>จ่าย</FL>
        {line(tpl.stubWidth + 10, (pos.fNumber ? pos.fNumber.x : tpl.width - 40) - 4, pos.fPayee.y)}
      </>}
      {pos.fBearer && <FL x={pos.fBearer.x} y={pos.fBearer.y}>หรือผู้ถือ</FL>}
      {pos.fText && <>
        <FL x={tpl.stubWidth + 4} y={pos.fText.y}>บาท</FL>
        {line(tpl.stubWidth + 10, tpl.width - 6, pos.fText.y)}
      </>}
      {pos.fNumber && <div style={{ position: 'absolute', left: S(pos.fNumber.x - 3), top: S(pos.fNumber.y - 4.5), width: S(tpl.width - pos.fNumber.x - 1), height: S(9),
                                     border: '1.5px solid ' + ink, borderRadius: 3, opacity: .8 }}><span style={{ position: 'absolute', left: 4, top: -2, fontSize: Math.max(8, 2.2 * scale), color: ink }}>บาท</span></div>}
      <div style={{ position: 'absolute', right: S(6), bottom: S(15), width: S(56), borderTop: '1px solid ' + ink, textAlign: 'center', paddingTop: 2, fontSize: Math.max(8, 2.2 * scale), color: ink }}>ลายมือชื่อผู้สั่งจ่าย</div>
      <FL x={tpl.width - 66} y={tpl.height - 26} style={{ fontSize: Math.max(8, 2.3 * scale) }}>สหกรณ์ออมทรัพย์การสื่อสารแห่งประเทศไทย จำกัด</FL>
      <div style={{ position: 'absolute', left: face + S(4), bottom: S(3), fontFamily: 'var(--mono, monospace)', letterSpacing: 2, fontSize: Math.max(10, 3 * scale), color: '#5a6b82' }}>
        ⑈{p.no || '00000000'}⑈ {numDigits(acct && acct.bankCode) || '006'}⑆{numDigits(acct && acct.branchCode) || '0000'}⑉ {numDigits(acct && acct.acctNo) || '0000000000'}⑈
      </div>
      {crossed && (
        <div style={{ position: 'absolute', left: face + S(14), top: S(-4), width: S(14), height: S(30), transform: 'rotate(28deg)', transformOrigin: 'top left',
                      borderLeft: '1.5px solid #222', borderRight: '1.5px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ transform: 'rotate(-90deg)', whiteSpace: 'nowrap', fontSize: Math.max(8, 2.3 * scale), fontWeight: 700, color: '#222' }}>A/C PAYEE ONLY</span>
        </div>
      )}

      {/* ข้อมูลที่พิมพ์ลงเช็ค (สีเข้ม) */}
      <PT k="sDate">{cuThDMY(f.faceDate, '/')}</PT>
      <PT k="sAmount">{fmt.money(p.amount, 2)}</PT>
      <PT k="sName" style={{ fontFamily: 'inherit', maxWidth: S(tpl.stubWidth - pos.sName.x - 2), overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.payee}</PT>
      <PT k="sAcct">{slip ? (slip.memberCode && slip.memberCode !== '—' ? slip.memberCode : slip.ref) : (p.refs[0] || '')}</PT>
      <PT k="sNote" style={{ fontFamily: 'inherit', fontWeight: 500, maxWidth: S(tpl.stubWidth - pos.sNote.x - 2), overflow: 'hidden', textOverflow: 'ellipsis' }}>{slip ? slip.detail : ''}</PT>
      <PT k="fPayee" style={{ fontFamily: 'inherit', fontSize: Math.max(12, 3.6 * scale) }}>{p.payee}</PT>
      {strike && <PT k="fBearer" style={{ fontFamily: 'inherit' }}>━━━━━━━</PT>}
      <PT k="fNumber" style={{ fontSize: Math.max(13, 3.9 * scale) }}>**{fmt.money(p.amount, 2)}**</PT>
      <PT k="fText" style={{ fontFamily: 'inherit', fontSize: Math.max(12, 3.4 * scale) }}>({cuBaht(p.amount)})</PT>

      <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%) rotate(-14deg)', fontSize: S(11), fontWeight: 800,
                    color: 'rgba(207,19,34,.10)', whiteSpace: 'nowrap', pointerEvents: 'none', letterSpacing: 4 }}>ตัวอย่าง</div>
    </div>
  );
}

function CuChequePreviewModal({ plan, f, acct, acctOf, fOf, slipOf, startIdx, canIssue, reason, onClose, onIssue, okLabel, title, altLabel, onAlt }) {
  const [idx, setIdx] = ciUseState(startIdx || 0);
  const [crossed, setCrossed] = ciUseState(true);
  const [strike, setStrike] = ciUseState(true);
  const p0 = plan[Math.min(idx, plan.length - 1)];
  const tpl = cuTplFor(acctOf && p0 ? acctOf(p0) : acct, (fOf && p0 ? fOf(p0) : f).printer, (fOf && p0 ? fOf(p0) : f).size);
  const p = plan[Math.min(idx, plan.length - 1)] || { no: '', payee: '', amount: 0, refs: [] };
  if (acctOf) acct = acctOf(p);          // พิมพ์ซ้ำ: แต่ละใบอาจคนละบัญชี/วันที่
  if (fOf) f = fOf(p);
  const slip = slipOf(p.refs[0]);
  const scale = 4;
  const total = plan.reduce((a, x) => a + x.amount, 0);
  const checks = [
    ['ชื่อผู้รับเงิน', !!(p.payee || '').trim()],
    ['เลขที่เช็ค', !!p.no],
    ['จำนวนเงินมากกว่า 0', p.amount > 0],
    ['วันที่หน้าเช็ค', !!f.faceDate],
  ];
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" style={{ width: tpl.width * scale + 72, maxWidth: '96vw', maxHeight: '94vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="receipt" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{title || 'ตัวอย่างเช็คก่อนพิมพ์'}</h2>
            <div className="muted" style={{ fontSize: 11 }}>
              แบบเช็ค {tpl.bank} · {tpl.mode === 'DOT' ? 'ดอทเมทริกซ์' : 'เลเซอร์'} · ขนาด{tpl.size || 'ใหญ่'} {tpl.width}×{tpl.height} มม. (ตำแหน่งตามเมนูจัดการแบบเช็ค)
            </div>
          </div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflow: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
            <button className="btn sm" disabled={idx <= 0} onClick={() => setIdx(i => i - 1)}><Icon name="chevLeft" size={13} /></button>
            <span style={{ fontSize: 13 }}>เช็คใบที่ <b>{idx + 1}</b> / {plan.length} · เลขที่ <b className="mono">{p.no || '—'}</b></span>
            <button className="btn sm" disabled={idx >= plan.length - 1} onClick={() => setIdx(i => i + 1)}><Icon name="chevRight" size={13} /></button>
            <span className="spacer" style={{ flex: 1 }} />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5 }}><input type="checkbox" checked={crossed} onChange={(e) => setCrossed(e.target.checked)} /> ขีดคร่อม A/C Payee Only</label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5 }}><input type="checkbox" checked={strike} onChange={(e) => setStrike(e.target.checked)} /> ขีดฆ่า “หรือผู้ถือ”</label>
          </div>
          <div style={{ overflow: 'auto', background: 'var(--bg-subtle, #f5f5f3)', padding: 14, borderRadius: 'var(--radius, 4px)' }}>
            <CuChequeSheet tpl={tpl} p={p} f={f} acct={acct} slip={slip} crossed={crossed} strike={strike} scale={scale} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '6px 18px', marginTop: 12, fontSize: 12.5 }}>
            <div>สั่งจ่าย: <b>{p.payee || '—'}</b></div>
            <div>จำนวนเงิน: <b className="mono">{fmt.money(p.amount, 2)}</b> บาท</div>
            <div style={{ gridColumn: '1 / -1' }} className="muted">ตัวอักษร: {cuBaht(p.amount)}</div>
            <div>บัญชี: <span className="mono">{acct ? ciAcctLabel(acct) : '—'}</span></div>
            <div>อ้างอิง Slip: <span className="mono">{p.refs.join(', ') || '—'}</span></div>
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 10, fontSize: 12 }}>
            {checks.map(([l, ok]) => (
              <span key={l} style={{ color: ok ? 'var(--primary-700)' : 'var(--danger, #cf1322)' }}>{ok ? '✓' : '✕'} {l}</span>
            ))}
          </div>
          {!canIssue && reason && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {reason}</div>}
        </div>
        <div className="bp-save-bar" style={{ borderTop: '1px solid var(--divider, var(--border))', display: 'flex', gap: 8, alignItems: 'center', padding: '12px 16px' }}>
          <span className="muted" style={{ fontSize: 12 }}>รวม {plan.length} ใบ · {fmt.money(total, 2)} บาท</span>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>กลับไปแก้ไข</button>
          {onAlt && <button className="btn" disabled={!canIssue} onClick={onAlt} title="ออกเลขเช็คและลงทะเบียน แต่ยังไม่พิมพ์ — พิมพ์ภายหลังจากปุ่ม “พิมพ์เช็ค / พิมพ์ซ้ำ”">{altLabel || 'ออกเช็คอย่างเดียว (พิมพ์ภายหลัง)'}</button>}
          <button className="btn primary" disabled={!canIssue} onClick={onIssue}><Icon name="print" size={14} /> {okLabel || 'ยืนยันออกเช็ค & พิมพ์'} ({plan.length} ใบ)</button>
        </div>
      </div>
    </>
  );
}

// รายชื่อผู้รับเงินให้เลือก (บุคคลภายนอก + สมาชิก) — พิมพ์เองได้
function cuPayeeNames() {
  const out = [];
  try { if (typeof exLoad === 'function') exLoad().filter(p => p.status !== 'ยกเลิก').forEach(p => out.push((typeof exFull === 'function' ? exFull(p) : p.name) || '')); } catch (e) {}
  (window.MEMBERS_LIST || []).slice(0, 400).forEach(m => m && m.name && out.push(m.name));
  return [...new Set(out.filter(Boolean))];
}
function ChequeUnifiedPage({ onToast, preset, title, crumb, tabs, autoPrint, headerExtra, onReprint, onIssued }) {
  const audit = ciUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  if (typeof useBreadcrumb === 'function') useBreadcrumb([{ label: crumb || 'ออกเช็ค', current: true }], []);

  // ยกเลิกเพื่อออกใหม่ (ส่งมาจากเมนูยกเลิกเช็ค) — ล็อกยอด/Slip · แก้ได้เฉพาะชื่อผู้รับเงิน
  const [reissue, setReissue] = ciUseState(() => (window.chqReissueLoad ? window.chqReissueLoad() : null));
  const [src, setSrc]   = ciUseState((preset && preset.src) || 'all');
  const [mode, setMode] = ciUseState(() => (reissue ? 'merge' : (preset && preset.mode) || 'one'));
  const [f, setF] = ciUseState(() => {
    const base = cuInitForm();
    if (!reissue) return base;
    const book = ciBooks().find(b => b.id === reissue.bookId);
    const bookId = book ? book.id : base.bookId;
    return { ...base, bookId, accountId: book ? ciAcctIdOfBook(book) : base.accountId, type: reissue.type || base.type, payee: reissue.payee || '',
      chequeNo: reissue.sameNo ? reissue.oldNo : cuFirstLeaf(bookId) };
  });
  const [bookRemembered] = ciUseState(() => !!cuSavedBook());
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const [qD, setQD] = ciUseState('');
  const [q, setQ]   = ciUseState('');
  const [pullDate, setPullDate] = ciUseState(cuDefaultDate);
  const [loanGroup, setLoanGroup] = ciUseState('all');
  const [withDividend, setWithDividend] = ciUseState(false);
  const [picked, setPicked] = ciUseState(() => new Set(reissue ? (reissue.refs || []).map(ref => (reissue.sys || '') + ':' + ref) : []));
  const [lines, setLines] = ciUseState([{ id: 1, payee: '', amount: '', ref: '', detail: '' }, { id: 2, payee: '', amount: '', ref: '', detail: '' }]);
  const payeeNames = ciUseMemo(cuPayeeNames, []);
  const books = ciBooks().filter(b => !f.accountId || ciAcctIdOfBook(b) === f.accountId);
  const freeCount = (id) => ciFreeLeaves(id).length;
  const pickAccount = (id) => {
    const first = ciBooks().find(b => ciAcctIdOfBook(b) === id);
    setF(p => ({ ...p, accountId: id, bookId: first ? first.id : '', chequeNo: cuFirstLeaf(first && first.id) }));
    cuSaveBook(first ? first.id : '');
  };
  const pickBook = (id) => { setF(p => ({ ...p, bookId: id, chequeNo: cuFirstLeaf(id) })); cuSaveBook(id); };
  const nextId = React.useRef(3);

  const [ver, setVer] = ciUseState(0);
  const [preview, setPreview] = ciUseState(null);   // { idx } เมื่อเปิดตัวอย่างเช็ค   // เพิ่มเมื่อออกเช็ค → รายการรอออกเช็คตัด Slip ที่ใช้แล้วออก
  const all = ciUseMemo(() => cuRows(src), [src, ver]);
  const kw = q.trim().toLowerCase();
  // รายการรอออกเช็ค ณ วันที่ที่เลือก (+ กลุ่มเงินกู้ เมื่อเป็น CBT)
  const byDate = all.filter(r => !pullDate || !r.date || String(r.date).slice(0, 10) <= pullDate)
    .filter(r => src !== 'cbt' || loanGroup === 'all' || !r.group || r.group === loanGroup);
  const rows = kw ? byDate.filter(r => [r.ref, r.contractNo, r.memberCode, r.name, r.detail].some(x => String(x || '').toLowerCase().includes(kw))) : byDate;

  // เปลี่ยนแหล่ง/โหมด → ล้างการเลือก
  // เปลี่ยนแหล่ง/วันที่/กลุ่ม → ล้างการเลือก (เปลี่ยนวิธีออกเช็คไม่ล้าง — ดู changeMode)
  const firstRun = React.useRef(true);
  React.useEffect(() => { if (firstRun.current) { firstRun.current = false; if (reissue) return; } setPicked(new Set()); }, [src, pullDate, loanGroup]);

  const selRows = all.filter(r => picked.has(r.key));
  const selSys = selRows.length ? selRows[0].sys : null;
  // ประเภทเช็คตามระบบของรายการที่เลือก
  React.useEffect(() => { if (selSys && CU_TYPE_OF[selSys]) set('type', CU_TYPE_OF[selSys]); }, [selSys]);
  // รวมหลาย Slip → ชื่อผู้รับเริ่มต้นจากรายการแรก
  React.useEffect(() => { if (mode === 'merge' && selRows.length && !f.payee) set('payee', selRows[0].name); }, [mode, selRows.length]);

  // เปลี่ยนวิธีออกเช็คโดยคงรายการที่เลือกไว้ให้มากที่สุด
  //  · → รวม: คงเฉพาะรายการระบบเดียวกับรายการแรก  · → แตก: คงรายการแรกรายการเดียว  · → 1:1: คงทั้งหมด
  const changeMode = (v) => {
    if (reissue) return;
    if (v === mode) return;
    const first = selRows[0];
    if (first && v === 'merge') setPicked(new Set(selRows.filter(r => r.sys === first.sys).map(r => r.key)));
    else if (first && v === 'split') setPicked(new Set([first.key]));
    else if (v === 'manual') setPicked(new Set());
    setMode(v);
  };
  const blocked = (r) => (reissue ? true : mode === 'merge' && selSys && r.sys !== selSys);
  const toggle = (r) => {
    if (blocked(r)) return;
    setPicked(s => {
      if (mode === 'split') return s.has(r.key) ? new Set() : new Set([r.key]);
      const n = new Set(s); n.has(r.key) ? n.delete(r.key) : n.add(r.key); return n;
    });
  };
  const selectable = rows.filter(r => !blocked(r));
  const allChecked = mode !== 'split' && selectable.length > 0 && selectable.every(r => picked.has(r.key));
  const toggleAll = () => {
    if (allChecked) return setPicked(new Set());
    const base = mode === 'merge' ? (selSys || (selectable[0] && selectable[0].sys)) : null;
    setPicked(new Set(selectable.filter(r => !base || r.sys === base).map(r => r.key)));
  };

  // เลขเช็ค: เริ่มจากใบที่เลือก แล้วต่อเนื่องตามใบว่างในเล่ม
  const leaves = ciFreeLeaves(f.bookId).map(l => l.no);
  // กันกรณีเลขเช็คว่าง/ไม่อยู่ในเล่ม → เติมใบว่างใบแรกให้อัตโนมัติ
  React.useEffect(() => {
    if (f.bookId && (!f.chequeNo || !leaves.includes(f.chequeNo))) {
      const no = cuFirstLeaf(f.bookId);
      if (no !== f.chequeNo) set('chequeNo', no);
    }
  }, [f.bookId, f.chequeNo]);
  const seqFrom = (n) => { const i = leaves.indexOf(f.chequeNo); return i < 0 ? [] : leaves.slice(i, i + n); };

  const selTotal = selRows.reduce((a, r) => a + r.amount, 0);
  const lineTotal = lines.reduce((a, l) => a + (Number(l.amount) || 0), 0);
  const validLines = lines.filter(l => l.payee.trim() && Number(l.amount) > 0);
  const splitSrc = mode === 'split' ? selRows[0] : null;
  const splitDiff = splitSrc ? lineTotal - splitSrc.amount : 0;

  const plan = reissue
    ? [{ no: f.chequeNo, payee: f.payee, amount: Number(reissue.amount) || 0, refs: reissue.refs || [] }]
    : mode === 'manual'
    ? validLines.map((l, i) => ({ no: seqFrom(validLines.length)[i], payee: l.payee.trim(), amount: Number(l.amount), refs: l.ref && l.ref.trim() ? [l.ref.trim()] : [], ref: (l.ref || '').trim(), detail: (l.detail || '').trim() }))
    : mode === 'one'
    ? selRows.map((r, i) => ({ no: seqFrom(selRows.length)[i], payee: r.name, amount: r.amount, refs: [r.ref] }))
    : mode === 'merge'
      ? (selRows.length ? [{ no: f.chequeNo, payee: f.payee, amount: selTotal, refs: selRows.map(r => r.ref) }] : [])
      : validLines.map((l, i) => ({ no: seqFrom(validLines.length)[i], payee: l.payee, amount: Number(l.amount), refs: splitSrc ? [splitSrc.ref] : [] }));
  const needLeaves = plan.length;
  const enoughLeaves = needLeaves > 0 && plan.every(p => p.no);

  let reason = '';
  if (reissue) {
    if (!f.chequeNo) reason = 'ไม่มีใบเช็คว่างสำหรับออกใหม่';
    else if (!f.payee.trim()) reason = 'ระบุชื่อสั่งจ่าย';
  } else if (mode === 'manual' && !validLines.length) reason = 'ระบุผู้รับเงินและจำนวนเงินอย่างน้อย 1 แถว';
  else if (mode !== 'manual' && !selRows.length) reason = mode === 'split' ? 'เลือก Slip ต้นทาง 1 รายการ' : 'เลือก Slip อย่างน้อย 1 รายการ';
  else if (!f.chequeNo) reason = 'เลือกเลขที่เช็คเริ่มต้น';
  else if (mode === 'merge' && !f.payee.trim()) reason = 'ระบุชื่อสั่งจ่าย';
  else if (mode === 'split' && !validLines.length) reason = 'ระบุผู้รับเงินและจำนวนเงินอย่างน้อย 1 แถว';
  else if (mode === 'split' && Math.abs(splitDiff) > 0.005) reason = 'ยอดแตกเช็คต้องเท่ากับยอด Slip';
  else if (!enoughLeaves) reason = 'ใบเช็คว่างในเล่มไม่พอ (ต้องใช้ ' + needLeaves + ' ใบ)';
  const canIssue = !reason;

  const doIssue = (printNow = !!autoPrint) => {
    const sum = plan.reduce((a, p) => a + p.amount, 0);
    // บันทึกเข้าทะเบียนเช็คกลาง → เมนูพิมพ์เช็ค / เปลี่ยนสถานะ / ยกเลิกเช็ค ใช้ต่อ · ตัดใบเช็คและ Slip ที่ใช้แล้ว
    const acct = ciAccounts().find(a => a.id === f.accountId) || {};
    const by = window.depOpsUser ? window.depOpsUser() : '';
    const sysOf = (ref) => (selRows.find(r => r.ref === ref) || {}).sys || (reissue ? reissue.sys : '') || '';
    const recs = plan.map(p => ({ chequeNo: p.no, bookId: f.bookId, accountId: acct.id || '', acctNo: acct.acctNo || '', bank: ciAcctBank(acct), branch: acct.branch || '',
      date: f.faceDate, payee: p.payee, amount: p.amount, type: f.type, status: 'transit',
      printed: !!printNow, ...(printNow ? { printedAt: cuNow() } : {}),
      refs: p.refs, sys: mode === 'manual' ? '' : sysOf(p.refs[0]), ...(p.detail ? { detail: p.detail } : {}), ...(p.ref ? { ref: p.ref } : {}), mode: reissue ? 'reissue' : mode, cr: f.cr || '', note: f.note || '', by, createdAt: new Date().toISOString(),
      ...(reissue ? { reissueOf: reissue.oldNo, oldPayee: reissue.payee } : {}) }));
    let reg = window.chqRegLoad();
    if (reissue) reg = reg.map(r => (r.chequeNo === reissue.oldNo && r.status === 'void' && r.reissuePending) ? { ...r, reissuePending: false, reissuedBy: recs[0].chequeNo } : r);
    window.chqRegSave([...recs, ...reg]);
    audit.log && audit.log({ action: 'create', module: 'การเงิน — ออกเช็ค',
      target: plan.map(p => p.no).join(', '),
      summary: `${reissue ? 'ออกเช็คแทนใบเดิม ' + reissue.oldNo + ' (ชื่อเดิม: ' + reissue.payee + ')' : CU_MODES.find(m => m.v === mode).l}${src === 'cbt' ? ' · CBT ' + (loanGroup === 'all' ? 'ทุกกลุ่ม' : loanGroup) + (withDividend ? ' · รวมปันผล/เฉลี่ยคืน' : '') : ''} · ${plan.length} ใบ · รวม ${fmt.money(sum, 2)} บาท · อ้างอิง ${[...new Set(plan.flatMap(p => p.refs))].join(', ')}` });
    window.depSuccess({ title: 'ออกเช็คเรียบร้อยแล้ว', lines: [['จำนวนเช็ค', plan.length + ' ใบ'], ['เลขที่เช็ค', plan.map(p => p.no).join(', ')], ['ยอดรวม', fmt.money(sum, 2) + ' บาท'],
        ...(autoPrint && !printNow ? [['สถานะพิมพ์', 'ยังไม่พิมพ์ — พิมพ์ภายหลังได้จากปุ่ม “พิมพ์เช็ค / พิมพ์ซ้ำ”']] : [])],
      ...(autoPrint && onReprint
        ? { onPrint: () => onReprint(recs.map(r => r.chequeNo)), printLabel: printNow ? 'พิมพ์อีกครั้ง' : 'พิมพ์เช็คตอนนี้' }
        : { onPrint: () => onToast && onToast('ส่งพิมพ์เช็คแล้ว'), printLabel: 'พิมพ์เช็ค' }) });
    // เลื่อนเลขเช็คเริ่มต้นไปใบว่างถัดจากใบสุดท้ายที่เพิ่งออก
    if (reissue) { window.chqReissueSave(null); setReissue(null); setMode('one'); set('payee', ''); }
    set('chequeNo', cuFirstLeaf(f.bookId));
    setVer(v => v + 1);
    setPicked(new Set()); setLines([{ id: nextId.current++, payee: '', amount: '', ref: '', detail: '' }, { id: nextId.current++, payee: '', amount: '', ref: '', detail: '' }]);
    onIssued && onIssued();
  };

  const issue = () => {
    if (!plan.length) return;
    setPreview({ idx: 0 });   // ดูตัวอย่างเช็คก่อน แล้วกดยืนยันในหน้าตัวอย่าง
  };
  const issueConfirmOld = () => {
    if (!canIssue) return;
    const sum = plan.reduce((a, p) => a + p.amount, 0);
    const lines = [['รูปแบบ', CU_MODES.find(m => m.v === mode).l], ['จำนวนเช็ค', plan.length + ' ใบ'], ['เลขที่เช็ค', plan.map(p => p.no).join(', ')],
      ['ผู้รับเงิน', [...new Set(plan.map(p => p.payee))].slice(0, 3).join(', ') + (new Set(plan.map(p => p.payee)).size > 3 ? ' …' : '')], ['ยอดรวม', fmt.money(sum, 2) + ' บาท']];
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยืนยันออกเช็ค', lines, okLabel: 'ยืนยันออกเช็ค', onOk: doIssue });
    else doIssue();
  };
  // ยกเลิกการออกใหม่ → คืนเช็คใบเดิมกลับเป็นสถานะก่อนยกเลิก
  const cancelReissue = () => {
    const go = () => {
      const reg = window.chqRegLoad().map(r => (r.chequeNo === reissue.oldNo && r.status === 'void' && r.reissuePending)
        ? { ...r, status: r.prevStatus || 'transit', releaseNo: false, reissuePending: false, voidMode: '', voidAt: '', voidReason: '' } : r);
      window.chqRegSave(reg); window.chqReissueSave(null);
      audit.log && audit.log({ action: 'update', module: 'การเงิน — ออกเช็ค', target: 'เช็ค ' + reissue.oldNo, summary: 'ยกเลิกการออกเช็คใหม่ — คืนเช็คใบเดิม' });
      onToast && onToast(`คืนเช็คใบเดิม ${reissue.oldNo} แล้ว`);
      setReissue(null); setMode('one'); setPicked(new Set()); setVer(v => v + 1);
      setF(p => ({ ...p, payee: '', chequeNo: cuFirstLeaf(p.bookId) }));
    };
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยกเลิกการออกเช็คใหม่?', lines: [['เช็คใบเดิม', reissue.oldNo], ['ผล', 'เช็คใบเดิมกลับมาใช้งานตามเดิม']], okLabel: 'คืนเช็คใบเดิม', onOk: go });
    else go();
  };
  const addLine = () => setLines(ls => [...ls, { id: nextId.current++, payee: '', amount: '', ref: '', detail: '' }]);
  const delLine = (id) => setLines(ls => ls.filter(l => l.id !== id));
  const setLine = (id, k, v) => setLines(ls => ls.map(l => l.id === id ? { ...l, [k]: v } : l));
  const modeDef = CU_MODES.find(m => m.v === mode);

  return (
    <div data-screen-label="ออกเช็ค" className="dep-open cu-page">
      <div className="page-actions dep-open-sticky">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title || 'ออกเช็ค'}</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>เลือก Slip ที่รอออกเช็ค แล้วตั้งค่าเช็คและตรวจสรุปก่อนออก</div>
        </div>
        <span className="spacer" />
        {headerExtra}
        <button className="btn primary" data-keep-top="" disabled={!canIssue} title={reason || undefined} onClick={issue}>
          <Icon name="print" /> ออกเช็ค &amp; พิมพ์
        </button>
      </div>
      {tabs}

      {/* ── 1. รายการรอออกเช็ค (อยู่บนสุด — เห็นรายการทันทีโดยไม่ต้องเลื่อน) ── */}
      <div className="search-card">
        {reissue && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 14px', marginBottom: 14,
                        background: '#fffbe6', border: '1px solid #ffe58f', borderRadius: 'var(--radius, 4px)', fontSize: 13 }}>
            <Icon name="info" size={14} />
            <span>
              <b>ออกเช็คแทนใบเดิม <span className="mono">{reissue.oldNo}</span></b>
              {' · ยอด '}<b className="mono">{fmt.money(Number(reissue.amount) || 0, 2)}</b>{' บาท (แก้ไม่ได้) · แก้ได้เฉพาะชื่อผู้รับเงิน'}
              {reissue.sameNo ? ' · ใช้เลขเช็คเดิม' : ' · ใบเดิมพิมพ์แล้ว จึงใช้เลขใบว่างถัดไป'}
            </span>
            <span className="spacer" style={{ flex: 1 }} />
            <button className="btn sm" onClick={cancelReissue}>ยกเลิกการออกใหม่</button>
          </div>
        )}

        {/* แถว 1 — กรองรายการ (จากกว้างไปแคบ) · ค้นหาเมื่อกดปุ่ม "ค้นหา" หรือ Enter */}
        {/* โหมดไม่มี Slip: คงแถวตัวกรองไว้ที่เดิม (เทา · กดไม่ได้) ไม่ให้หน้าจอกระโดด */}
        <fieldset disabled={mode === 'manual'} style={{ border: 0, margin: 0, padding: 0, minWidth: 0, ...(mode === 'manual' ? { opacity: 0.5 } : {}) }} title={mode === 'manual' ? 'โหมดไม่มี Slip ไม่ใช้รายการ Slip' : undefined}>
        <div className="cu-search" style={{ marginTop: 0, display: 'grid', gridTemplateColumns: '160px 180px minmax(0, 1fr) auto auto', gap: 8, alignItems: 'end' }}>
          <div className="cu-fld">
            <span className="cu-lbl">แหล่งรายการ</span>
            <select className="cfg-input" value={src} onChange={(e) => setSrc(e.target.value)}>
              {CU_SOURCES.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
            </select>
          </div>
          <div className="cu-fld">
            <span className="cu-lbl">รายการรอออกเช็ค ณ วันที่</span>
            <window.ThaiDateField value={pullDate} onChange={(v) => setPullDate(v || cuDefaultDate())} />
          </div>
          <div className="cu-fld" style={{ minWidth: 0 }}>
            <span className="cu-lbl">ค้นหา</span>
            <div className="dep-input" style={{ width: '100%', minWidth: 0, height: 32, boxSizing: 'border-box', background: '#fff' }}>
              <Icon name="search" size={14} />
              <input value={qD} aria-label="ค้นหา" onChange={(e) => setQD(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') setQ(qD); }}
                     placeholder="เลขที่อ้างอิง / เลขที่สัญญา / เลขสมาชิก / ชื่อ" />
            </div>
          </div>
          <button className="btn primary" style={{ height: 32 }} onClick={() => setQ(qD)}>ค้นหา</button>
          <button className="btn" style={{ height: 32 }} onClick={() => { setSrc('all'); setQD(''); setQ(''); setPullDate(cuDefaultDate()); setLoanGroup('all'); setWithDividend(false); }}>รีเซ็ต</button>
        </div>
        {src === 'cbt' && (
          <div style={{ display: 'grid', gridTemplateColumns: '180px auto auto', gap: 8, alignItems: 'end', marginTop: 10, justifyContent: 'start' }}>
            <div className="cu-fld">
              <span className="cu-lbl">กลุ่มเงินกู้</span>
              <select className="cfg-input" value={loanGroup} onChange={(e) => setLoanGroup(e.target.value)}>
                <option value="all">ทุกกลุ่มเงินกู้</option>
                <option>เงินกู้ฉุกเฉิน</option><option>เงินกู้สามัญ</option><option>เงินกู้พิเศษ</option>
              </select>
            </div>
            <label className="dpc-check" style={{ height: 32, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={withDividend} onChange={(e) => setWithDividend(e.target.checked)} /> จ่ายปันผลและเฉลี่ยคืน
            </label>
            <button className="btn" style={{ height: 32 }} onClick={() => onToast && onToast('เชื่อมต่อ CBT — ดึงยอดจากธนาคารแล้ว')}>
              <Icon name="download" /> ดึงยอดจาก CBT
            </button>
          </div>
        )}
        </fieldset>

        {/* แถว 2 — แถบเครื่องมือเหนือตาราง: วิธีออกเช็ค + จำนวน/ยอดที่เลือก */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 16px', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
            <span className="cu-lbl" style={{ margin: 0 }}>วิธีออกเช็ค</span>
            <div className="cu-modes" role="radiogroup" aria-label="วิธีออกเช็ค">
              {CU_MODES.map(m => (
                <button key={m.v} type="button" role="radio" aria-checked={mode === m.v}
                        className={'cu-mode' + (mode === m.v ? ' active' : '')} onClick={() => changeMode(m.v)}>{m.l}</button>
              ))}
            </div>
          </div>
          <span className="spacer" style={{ flex: 1 }} />
          <div style={{ fontSize: 13, whiteSpace: 'nowrap' }} aria-live="polite">
            {mode === 'manual'
              ? (validLines.length ? <>กรอกแล้ว <b>{validLines.length}</b> รายการ · รวม <b className="mono">{fmt.money(lineTotal, 2)}</b> บาท</> : <span className="muted">ยังไม่ได้กรอกรายการ</span>)
              : selRows.length
              ? <>เลือกแล้ว <b>{selRows.length}</b> รายการ · รวม <b className="mono">{fmt.money(selTotal, 2)}</b> บาท</>
              : <span className="muted">ยังไม่ได้เลือกรายการ</span>}
          </div>
        </div>
        <div className="muted" style={{ fontSize: 12, marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="info" size={12} /> {modeDef.d}
          {mode === 'merge' && selSys && <> · เลือกได้เฉพาะรายการ<b style={{ color: 'var(--text)' }}>{CU_SYS_LABEL[selSys]}</b></>}
        </div>

        {mode !== 'manual' && <div className="table-wrap" style={{ marginTop: 12 }}><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 900 }}>
            <thead><tr>
              <th className="center" style={{ width: 44 }}>
                {mode !== 'split' && <input type="checkbox" checked={allChecked} disabled={!selectable.length} onChange={toggleAll} aria-label="เลือกทั้งหมด" />}
              </th>
              <th style={{ width: 96 }}>ระบบ</th>
              <th style={{ width: 140 }}>เลขที่อ้างอิง</th>
              <th style={{ width: 130 }}>เลขที่สัญญา</th>
              <th style={{ width: 110 }}>เลขสมาชิก</th>
              <th className="center" style={{ width: 110 }}>วันที่</th>
              <th>สั่งจ่าย / รายละเอียด</th>
              <th className="right" style={{ width: 140 }}>จำนวนเงิน</th>
            </tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan="8" className="center muted" style={{ padding: 30 }}>ไม่พบข้อมูล</td></tr>}
              {rows.map(r => {
                const on = picked.has(r.key), off = blocked(r);
                return (
                  <tr key={r.key} className={(on ? 'selected' : '') + (off ? ' dat-off' : '')}
                      style={{ cursor: off ? 'not-allowed' : 'pointer' }} onClick={() => toggle(r)}
                      title={off ? 'รวมเช็คได้เฉพาะรายการจากระบบเดียวกัน' : undefined}>
                    <td className="center" onClick={(e) => e.stopPropagation()}>
                      {mode === 'split'
                        ? <input type="radio" name="cu-src" checked={on} disabled={off} onChange={() => toggle(r)} />
                        : <input type="checkbox" checked={on} disabled={off} onChange={() => toggle(r)} />}
                    </td>
                    <td><span className={'pill ' + CU_SYS_PILL[r.sys]}>{CU_SYS_LABEL[r.sys]}</span></td>
                    <td className="mono">{r.ref}</td>
                    <td className="mono">{r.contractNo || '—'}</td>
                    <td className="mono">{r.memberCode}</td>
                    <td className="center mono">{fmt.date(r.date)}</td>
                    <td><div className="lt-row-name">{r.name}</div><div className="lt-row-note muted">{r.detail}</div></td>
                    <td className="right mono">{fmt.money(r.amount, 2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>}
      </div>

      {/* ── 2. ตั้งค่าเช็ค (อยู่ถัดจากรายการ ติดกับสรุปเช็คที่จะออก) ── */}
      <div className="search-card" style={{ marginTop: 12 }}>
        <DepSecHead icon="cog" title="ตั้งค่าเช็ค" sub="บัญชี เล่มเช็ค และเลขที่เช็คที่ใช้ออก" style={{ margin: '-16px -16px 16px', background: 'transparent' }} />

        {/* แถว 1 — เงินออกจากไหน / ใช้เช็คใบไหน */}
        <div className="cu-setup">
          <div className="cu-fld">
            <span className="cu-lbl">บัญชีที่ตัดจาก <span className="cfg-required">*</span></span>
            <select className="cfg-input" value={f.accountId} disabled={!!reissue} onChange={(e) => pickAccount(e.target.value)}>
              {ciAccounts().map(a => <option key={a.id} value={a.id}>{ciAcctLabel(a)}</option>)}
            </select>
          </div>
          <div className="cu-fld">
            <span className="cu-lbl">เล่มที่เช็ค <span className="cfg-required">*</span>
              <span className="muted" style={{ fontWeight: 400, marginLeft: 6 }} title="ระบบจำเล่มเช็คที่เลือกล่าสุด เปิดหน้านี้ครั้งต่อไปจะเลือกเล่มนี้ให้อัตโนมัติ">
                · {bookRemembered ? 'ใช้เล่มล่าสุด' : 'ระบบจะจำเล่มที่เลือก'}
              </span>
            </span>
            <select className="cfg-input mono" value={f.bookId} disabled={!books.length || !!reissue}
                    onChange={(e) => pickBook(e.target.value)}>
              {!books.length && <option value="">— บัญชีนี้ไม่มีเล่มเช็ค —</option>}
              {books.map(b => <option key={b.id} value={b.id}>{b.id} · {b.bank} (ว่าง {freeCount(b.id)} ใบ)</option>)}
            </select>
          </div>
          <div className="cu-fld">
            <span className="cu-lbl">เลขที่เช็คเริ่มต้น <span className="cfg-required">*</span></span>
            <select className="cfg-input mono" value={f.chequeNo} disabled={!f.bookId || !!reissue} onChange={(e) => set('chequeNo', e.target.value)}>
              {!leaves.length && <option value="">— เล่มนี้ไม่มีใบว่าง —</option>}
              {leaves.map(no => <option key={no} value={no}>{no}</option>)}
            </select>
          </div>
          <div className="cu-fld">
            <span className="cu-lbl">วันที่หน้าเช็ค <span className="cfg-required">*</span></span>
            <window.ThaiDateField value={f.faceDate} onChange={(v) => set('faceDate', v)} />
          </div>
        </div>

        {/* แถว 2 — คุณสมบัติเช็ค + ค่าระบบ */}
        <div className="cu-setup" style={{ marginTop: 12 }}>
          <div className="cu-fld">
            <span className="cu-lbl">ประเภทเช็ค</span>
            <select className="cfg-input" value={f.type} onChange={(e) => set('type', e.target.value)}>
              {CI_TYPES.map(t => <option key={t.code} value={t.code}>{t.label}</option>)}
            </select>
          </div>
          <div className="cu-fld">
            <span className="cu-lbl">สถานะเช็ค</span>
            <div className="cfg-input" style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-subtle, #f5f6f5)', color: 'var(--text-muted)' }}
                 title="เช็คที่ออกใหม่มีสถานะ “เช็คระหว่างทาง” เสมอ — เปลี่ยนได้ที่เมนูเปลี่ยนสถานะเช็ค">{(CI_STATUS_MAP.transit || {}).label || 'เช็คระหว่างทาง'}</div>
          </div>
          <div className="cu-fld">
            <span className="cu-lbl">รหัสบัญชี CR</span>
            <select className="cfg-input" value={f.cr} onChange={(e) => set('cr', e.target.value)}>
              <option value="">— ไม่ระบุ —</option>
              {CI_CR.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="cu-pair">
            <div className="cu-fld">
              <span className="cu-lbl">เครื่องพิมพ์</span>
              <select className="cfg-input" value={f.printer} onChange={(e) => set('printer', e.target.value)}>
                {CI_PRINTERS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="cu-fld">
              <span className="cu-lbl">ขนาดเช็ค</span>
              <select className="cfg-input" value={f.size} onChange={(e) => set('size', e.target.value)}>
                {CI_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      {mode === 'manual' && (
        <div className="search-card" style={{ marginTop: 12 }}>
          <DepSecHead icon="edit" title="รายการจ่ายเช็ค (กรอกเอง)" style={{ margin: '-16px -16px 16px', background: 'transparent' }}
            right={<button className="btn sm" onClick={addLine}><Icon name="plus" size={12} /> เพิ่มแถว</button>} />
          <datalist id="cu-payee-list">{payeeNames.map(n => <option key={n} value={n} />)}</datalist>
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 860 }}>
              <thead><tr>
                <th className="center" style={{ width: 56 }}>ลำดับ</th>
                <th style={{ minWidth: 220 }}>สั่งจ่าย <span className="cfg-required">*</span></th>
                <th style={{ width: 170 }}>เอกสารอ้างอิง</th>
                <th style={{ minWidth: 180 }}>รายละเอียด</th>
                <th className="right" style={{ width: 160 }}>จำนวนเงิน <span className="cfg-required">*</span></th>
                <th className="center" style={{ width: 64 }}>ลบ</th>
              </tr></thead>
              <tbody>
                {lines.map((l, i) => (
                  <tr key={l.id}>
                    <td className="center mono">{i + 1}</td>
                    <td><input className="cfg-input" list="cu-payee-list" value={l.payee} placeholder="พิมพ์ชื่อ หรือเลือกบุคคลภายนอก / สมาชิก" onChange={(e) => setLine(l.id, 'payee', e.target.value)} /></td>
                    <td><input className="cfg-input mono" value={l.ref || ''} placeholder="เช่น PV-2569-xxxx" onChange={(e) => setLine(l.id, 'ref', e.target.value)} /></td>
                    <td><input className="cfg-input" value={l.detail || ''} placeholder="เช่น ชำระค่าซื้อหลักทรัพย์" onChange={(e) => setLine(l.id, 'detail', e.target.value)} /></td>
                    <td><IvMoneyInput value={l.amount} onChange={(v) => setLine(l.id, 'amount', v)} /></td>
                    <td className="center">
                      <button className="btn sm tt-del-btn" title="ลบแถว" aria-label="ลบแถว" disabled={lines.length <= 1} onClick={() => delLine(l.id)}><Icon name="trash" size={13} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr>
                <td colSpan="4" className="right" style={{ fontWeight: 600 }}>รวม {validLines.length} ใบ</td>
                <td className="right mono"><b>{fmt.money(lineTotal, 2)}</b></td><td />
              </tr></tfoot>
            </table>
          </div></div>
        </div>
      )}

      {mode === 'merge' && (
        <div className="search-card" style={{ marginTop: 12 }}>
          <DepSecHead icon="user" title="สั่งจ่าย" style={{ margin: '-16px -16px 16px', background: 'transparent' }} />
          <div className="cu-fld">
            <span className="cu-lbl">ชื่อผู้รับเงินบนหน้าเช็ค <span className="cfg-required">*</span></span>
            <input className="cfg-input" value={f.payee} placeholder="ชื่อผู้รับเงินบนหน้าเช็ค" onChange={(e) => set('payee', e.target.value)} />
          </div>
        </div>
      )}

      {mode === 'split' && (
        <div className="search-card" style={{ marginTop: 12 }}>
          <DepSecHead icon="members" title="แตกเช็คตามผู้รับเงิน" style={{ margin: '-16px -16px 16px', background: 'transparent' }}
            right={<button className="btn sm" onClick={addLine}><Icon name="plus" size={12} /> เพิ่มแถว</button>} />
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 640 }}>
              <thead><tr>
                <th className="center" style={{ width: 60 }}>ลำดับ</th>
                <th>สั่งจ่าย</th>
                <th className="right" style={{ width: 170 }}>จำนวนเงิน</th>
                <th className="center" style={{ width: 70 }}>จัดการ</th>
              </tr></thead>
              <tbody>
                {lines.map((l, i) => (
                  <tr key={l.id}>
                    <td className="center mono">{i + 1}</td>
                    <td><input className="cfg-input" value={l.payee} placeholder="ชื่อผู้รับเงิน" onChange={(e) => setLine(l.id, 'payee', e.target.value)} /></td>
                    <td><IvMoneyInput value={l.amount} onChange={(v) => setLine(l.id, 'amount', v)} /></td>
                    <td className="center">
                      <button className="btn sm tt-del-btn" title="ลบแถว" aria-label="ลบแถว" disabled={lines.length <= 1} onClick={() => delLine(l.id)}>
                        <Icon name="trash" size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr>
                <td colSpan="2" className="right" style={{ fontWeight: 600 }}>รวมแตกเช็ค</td>
                <td className="right mono"><b>{fmt.money(lineTotal, 2)}</b></td><td />
              </tr></tfoot>
            </table>
          </div></div>
        </div>
      )}

      {/* ── สรุปเช็คที่จะออก ── */}
      <div className="search-card" style={{ marginTop: 12 }}>
        <DepSecHead icon="check" title="สรุปเช็คที่จะออก" style={{ margin: '-16px -16px 16px', background: 'transparent' }} />
        {splitSrc && Math.abs(splitDiff) > 0.005 && validLines.length > 0 && (
          <div className="sr-error" style={{ marginBottom: 12 }}>
            <Icon name="info" size={14} /> ยอดแตกเช็ครวม {fmt.money(lineTotal, 2)} {splitDiff > 0 ? 'เกิน' : 'ขาด'}ยอด Slip {splitSrc.ref} ({fmt.money(splitSrc.amount, 2)}) อยู่ {fmt.money(Math.abs(splitDiff), 2)} บาท
          </div>
        )}
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 640 }}>
            <thead><tr>
              <th className="center" style={{ width: 60 }}>ใบที่</th>
              <th style={{ width: 130 }}>เลขที่เช็ค</th>
              <th>สั่งจ่าย</th>
              <th style={{ width: 220 }}>อ้างอิง Slip</th>
              <th className="right" style={{ width: 150 }}>จำนวนเงิน</th>
              <th className="center" style={{ width: 90 }}>ตัวอย่าง</th>
            </tr></thead>
            <tbody>
              {plan.length === 0 && <tr><td colSpan="6" className="center muted" style={{ padding: 24 }}>ยังไม่มีเช็คที่จะออก — {reason || 'เลือก Slip'}</td></tr>}
              {plan.map((p, i) => (
                <tr key={i}>
                  <td className="center mono">{i + 1}</td>
                  <td className="mono">{p.no || <span style={{ color: 'var(--danger)' }}>ไม่มีใบว่าง</span>}</td>
                  <td>{p.payee || '—'}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{p.refs.join(', ')}</td>
                  <td className="right mono">{fmt.money(p.amount, 2)}</td>
                  <td className="center"><button className="btn sm" onClick={() => setPreview({ idx: i })}><Icon name="eye" size={12} /> ดู</button></td>
                </tr>
              ))}
            </tbody>
            {plan.length > 0 && (
              <tfoot><tr>
                <td colSpan="4" className="right" style={{ fontWeight: 600 }}>รวม {plan.length} ใบ</td>
                <td className="right mono"><b>{fmt.money(plan.reduce((a, p) => a + p.amount, 0), 2)}</b></td>
                <td />
              </tr></tfoot>
            )}
          </table>
        </div></div>
        <div className="cu-fld" style={{ marginTop: 12 }}>
          <span className="cu-lbl">หมายเหตุ</span>
          <input className="cfg-input" value={f.note} placeholder="บันทึกเพิ่มเติมสำหรับเช็ครอบนี้" onChange={(e) => set('note', e.target.value)} />
        </div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> เลขที่เช็คเรียงต่อเนื่องจากใบที่เลือกในเล่ม · รายการที่ออกเช็คแล้วจะส่งเข้าระบบบัญชีและบันทึกใน Audit Log
      </div>

      {preview && (() => {
        const acct = ciAccounts().find(a => a.id === f.accountId) || null;
        const slips = cuRows('all');
        return (
          <CuChequePreviewModal plan={plan} f={f} acct={acct} startIdx={preview.idx} canIssue={canIssue} reason={reason}
                                slipOf={(ref) => slips.find(r => r.ref === ref) || selRows.find(r => r.ref === ref) || null}
                                onClose={() => setPreview(null)} onIssue={() => { setPreview(null); doIssue(); }}
                                {...(autoPrint ? { onAlt: () => { setPreview(null); doIssue(false); } } : {})} />
        );
      })()}
    </div>
  );
}


// ════════════════════════════════════════════════════════════════════
//  เมนู "ออกเช็ค & พิมพ์เช็ค" — รวมออกเช็คและพิมพ์ / พิมพ์ซ้ำไว้หน้าเดียว
//  แท็บ 1 ออกเช็ค (ออกแล้วถือว่าพิมพ์) · แท็บ 2 พิมพ์ / พิมพ์ซ้ำ จากทะเบียนเช็คกลาง
// ════════════════════════════════════════════════════════════════════
const cuNow = () => { const d = new Date(); return cuThDMY(ciToday(), '/') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const cuAcctOfRec = (r) => {
  const list = ciAccounts();
  return list.find(a => a.id === r.accountId) || list.find(a => a.acctNo === r.acctNo)
    || list.find(a => r.bank && ciAcctBank(a).includes(String(r.bank).replace(/^ธนาคาร|^ธ\.\s*/, '').trim())) || null;
};

function ChequeReprintModal({ onToast, initialNos, onClose }) {
  const audit = ciUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [ver, setVer] = ciUseState(0);
  const rows = ciUseMemo(() => window.chqRegLoad().filter(r => r.status !== 'void')
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.chequeNo).localeCompare(String(a.chequeNo))), [ver]);
  // มีเช็คค้างพิมพ์ → เปิดที่ "ยังไม่พิมพ์" ก่อน · ไม่มี → "พิมพ์แล้ว" (สำหรับพิมพ์ซ้ำ)
  const stDef = window.chqRegLoad().some(r => r.status !== 'void' && !r.printed) ? 'pending' : 'printed';
  const st0 = initialNos && initialNos.length ? 'all' : stDef;
  const [qD, setQD] = ciUseState('');
  const [stD, setStD] = ciUseState(st0);
  const [applied, setApplied] = ciUseState({ q: '', st: st0 });
  const [picked, setPicked] = ciUseState(() => new Set(initialNos || []));
  const toPlan = (list) => list.map(r => ({ no: r.chequeNo, payee: r.payee, amount: Number(r.amount) || 0, refs: r.refs || [], rec: r }));
  // เปิดจากปุ่ม "พิมพ์อีกครั้ง" หลังออกเช็ค → เข้าหน้าตัวอย่างของชุดที่เพิ่งออกทันที
  const [preview, setPreview] = ciUseState(() => (initialNos && initialNos.length
    ? { list: toPlan(window.chqRegLoad().filter(r => r.status !== 'void' && initialNos.includes(r.chequeNo))), idx: 0, direct: true } : null));

  const kw = applied.q.trim().toLowerCase();
  const shown = rows.filter(r => (applied.st === 'all' || (applied.st === 'pending' ? !r.printed : !!r.printed))
    && (!kw || [r.chequeNo, r.payee, r.acctNo, r.bank].some(v => String(v || '').toLowerCase().includes(kw))));
  const sel = shown.filter(r => picked.has(r.chequeNo));
  const hasReprint = sel.some(r => r.printed);
  const allOn = shown.length > 0 && shown.every(r => picked.has(r.chequeNo));
  const toggle = (no) => setPicked(s => { const n = new Set(s); n.has(no) ? n.delete(no) : n.add(no); return n; });
  const toggleAll = () => setPicked(allOn ? new Set() : new Set(shown.map(r => r.chequeNo)));
  const search = () => { setApplied({ q: qD, st: stD }); setPicked(new Set()); };

  const doPrint = (list) => {
    const now = cuNow();
    const nos = list.map(p => p.no);
    ciRegPatch(nos, (r) => ({ printed: true, printedAt: now, printCount: (r.printCount || 1) + (r.printed ? 1 : 0) }));
    const re = list.some(p => p.rec.printed);
    audit.log && audit.log({ action: 'update', module: 'การเงิน — ออกเช็ค & พิมพ์เช็ค', target: nos.join(', '),
      summary: `${re ? 'พิมพ์ซ้ำ (Reprint)' : 'พิมพ์'}เช็ค ${nos.length} ใบ` });
    onToast && onToast(`${re ? 'พิมพ์ซ้ำ (Reprint)' : 'พิมพ์'}เช็ค ${nos.length} ใบ เรียบร้อย`);
    if (preview && preview.direct) { onClose(); return; }
    setPreview(null); setPicked(new Set()); setVer(v => v + 1);
  };

  if (preview) {
    return (
      <CuChequePreviewModal plan={preview.list} startIdx={preview.idx} canIssue reason=""
                            f={{ faceDate: '', printer: 'Laser', size: 'ใหญ่' }} acct={null}
                            acctOf={(p) => cuAcctOfRec(p.rec)} fOf={(p) => ({ faceDate: p.rec.date, printDate: true, printer: p.rec.printer || 'Laser', size: p.rec.size || 'ใหญ่' })}
                            slipOf={() => null}
                            title={preview.list.some(p => p.rec.printed) ? 'ตัวอย่างก่อนพิมพ์ซ้ำ' : 'ตัวอย่างเช็คก่อนพิมพ์'}
                            okLabel={preview.list.some(p => p.rec.printed) ? 'ยืนยันพิมพ์ซ้ำ' : 'ยืนยันพิมพ์เช็ค'}
                            onClose={() => (preview.direct ? onClose() : setPreview(null))} onIssue={() => doPrint(preview.list)} />
    );
  }

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card list-modal" style={{ width: 980, maxWidth: '96vw', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="print" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>พิมพ์เช็ค / พิมพ์ซ้ำ</h2>
            <div className="muted" style={{ fontSize: 11 }}>เช็คที่ออกเลขแล้ว — “ยังไม่พิมพ์” พิมพ์ครั้งแรก · “พิมพ์แล้ว” พิมพ์ซ้ำเมื่อกระดาษติด/หมึกไม่ชัด (เลขเช็คเดิม ไม่ออกใหม่)</div>
          </div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflow: 'auto' }}>
          <div className="rcv-list-toolbar" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr) auto auto' }}>
            <div className="dep-input" style={{ width: '100%', minWidth: 0, height: 32, boxSizing: 'border-box', background: '#fff', marginTop: 0 }}>
              <Icon name="search" size={14} />
              <input value={qD} autoFocus onChange={(e) => setQD(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') search(); }}
                     placeholder="เลขที่เช็ค / ผู้รับเงิน / เลขที่บัญชี" />
            </div>
            <select className="filter-select" aria-label="สถานะพิมพ์" style={{ width: '100%' }} value={stD} onChange={(e) => setStD(e.target.value)}>
              <option value="printed">พิมพ์แล้ว</option>
              <option value="pending">ยังไม่พิมพ์</option>
              <option value="all">ทุกสถานะพิมพ์</option>
            </select>
            <button className="btn primary rcv-tb-btn" onClick={search}>ค้นหา</button>
            <button className="btn rcv-tb-btn" onClick={() => { setQD(''); setStD(stDef); setApplied({ q: '', st: stDef }); setPicked(new Set()); }}>รีเซ็ต</button>
          </div>
          <div className="table-wrap"><div className="table-scroll" style={{ maxHeight: 420 }}>
            <table className="tbl" style={{ minWidth: 860 }}>
              <thead><tr>
                <th className="center" style={{ width: 40 }}><input type="checkbox" checked={allOn} disabled={!shown.length} onChange={toggleAll} aria-label="เลือกทั้งหมด" /></th>
                <th style={{ width: 110 }}>เลขที่เช็ค</th>
                <th className="center" style={{ width: 110 }}>วันที่หน้าเช็ค</th>
                <th>สั่งจ่าย</th>
                <th style={{ width: 190 }}>บัญชี</th>
                <th className="right" style={{ width: 120 }}>จำนวนเงิน</th>
                <th className="center" style={{ width: 130 }}>สถานะพิมพ์</th>
                <th className="center" style={{ width: 80 }}>ตัวอย่าง</th>
              </tr></thead>
              <tbody>
                {shown.length === 0 && <tr><td colSpan={8} className="center muted" style={{ padding: 24 }}>ไม่พบเช็ค</td></tr>}
                {shown.map(r => {
                  const on = picked.has(r.chequeNo);
                  const ac = cuAcctOfRec(r);
                  return (
                    <tr key={r.chequeNo + (r.createdAt || '')} className={on ? 'selected' : ''} style={{ cursor: 'pointer' }} onClick={() => toggle(r.chequeNo)}>
                      <td className="center" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={on} onChange={() => toggle(r.chequeNo)} /></td>
                      <td className="mono"><b>{r.chequeNo}</b></td>
                      <td className="center mono" style={{ fontSize: 12 }}>{fmt.date(r.date)}</td>
                      <td>{r.payee}</td>
                      <td className="mono" style={{ fontSize: 12 }}>{ac ? ciAcctLabel(ac) : (r.bank || '—')}</td>
                      <td className="right mono">{fmt.money(r.amount, 2)}</td>
                      <td className="center">{r.printed
                        ? <><span className="chip success">พิมพ์แล้ว{r.printCount > 1 ? ' ×' + r.printCount : ''}</span><div className="muted" style={{ fontSize: 10, marginTop: 2 }}>{/^\d{4}-\d\d-\d\d/.test(r.printedAt || '') ? fmt.date(r.printedAt.slice(0, 10)) + ' ' + r.printedAt.slice(11, 16) : r.printedAt}</div></>
                        : <span className="chip">ยังไม่พิมพ์</span>}</td>
                      <td className="center" onClick={(e) => e.stopPropagation()}><button className="btn sm" onClick={() => setPreview({ list: toPlan([r]), idx: 0 })}><Icon name="eye" size={12} /> ดู</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div></div>
        </div>
        <div className="bp-save-bar" style={{ borderTop: '1px solid var(--divider, var(--border))', display: 'flex', gap: 8, alignItems: 'center', padding: '12px 16px' }}>
          <span className="muted" style={{ fontSize: 12 }}>เลือก {sel.length} ใบ</span>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>ปิด</button>
          <button className="btn primary" disabled={!sel.length} onClick={() => setPreview({ list: toPlan(sel), idx: 0 })}>
            <Icon name={hasReprint ? 'refresh' : 'print'} size={14} /> {hasReprint ? 'พิมพ์ซ้ำ' : 'พิมพ์เช็ค'}{sel.length ? ` (${sel.length})` : ''}
          </button>
        </div>
      </div>
    </>
  );
}

function ChequeIssuePrintPage({ onToast, preset }) {
  const [reprint, setReprint] = ciUseState(null);   // { nos? } เมื่อเปิดป๊อปอัปพิมพ์เช็ค / พิมพ์ซ้ำ
  const [ver, setVer] = ciUseState(0);              // นับใหม่หลังออกเช็ค / พิมพ์
  const pending = ciUseMemo(() => window.chqRegLoad().filter(r => r.status !== 'void' && !r.printed).length, [ver, reprint]);
  const title = 'ออกเช็ค & พิมพ์เช็ค';
  return (
    <>
      <ChequeUnifiedPage onToast={onToast} preset={preset} title={title} crumb={title} autoPrint onIssued={() => setVer(v => v + 1)}
                         headerExtra={<button className="btn" data-keep-top="" style={{ marginRight: 8 }} onClick={() => setReprint({})}
                                              title={pending ? `มีเช็คค้างพิมพ์ ${pending} ใบ` : 'พิมพ์ซ้ำเช็คที่พิมพ์แล้ว'}>
                           <Icon name="print" /> พิมพ์เช็ค / พิมพ์ซ้ำ{pending ? <span className="pill warn" style={{ marginLeft: 6, height: 18, padding: '0 7px', fontSize: 11 }}>{pending}</span> : null}
                         </button>}
                         onReprint={(nos) => setReprint({ nos })} />
      {reprint && <ChequeReprintModal onToast={onToast} initialNos={reprint.nos} onClose={() => { setReprint(null); setVer(v => v + 1); }} />}
    </>
  );
}

Object.assign(window, { ChequeUnifiedPage, ChequeIssuePrintPage, ChequeReprintModal });
