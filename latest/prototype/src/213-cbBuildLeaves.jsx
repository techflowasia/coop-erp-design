// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงิน › จัดการเช็ค — ลงรับเล่มเช็ค (เดิม: นำเข้าเล่มเช็ค)
//  ทะเบียนเล่มเช็ค ⇄ รายละเอียดใบเช็คในเล่ม
//  ลงรับ/Import เล่มเช็ค · ตรวจเลขซ้ำ · กำหนดสถานะ (ว่าง/ใช้/ยกเลิก/เสีย) ·
//  ค้นหา · รายงานสถานะเช็ค
//  ใบเช็คที่ออกจากเมนู "ออกเช็ค" (ทะเบียนเช็คกลาง) แสดงเป็น "ใช้แล้ว"
// ════════════════════════════════════════════════════════════════════

// รายชื่อธนาคาร (รหัส + ชื่อ) ตามระบบเดิม
const CB_BANK_CODES = [
  ['001', 'ธนาคารแห่งประเทศไทย'], ['002', 'ธ. กรุงเทพ จำกัด (มหาชน)'], ['004', 'ธ. กสิกรไทย จำกัด (มหาชน)'],
  ['005', 'ธ. เดอะรอยัลแบงก์อ๊อฟสกอตแลนด์ เอ็น.วี.'], ['006', 'ธ. กรุงไทย จำกัด (มหาชน)'], ['008', 'ธ. เจพีมอร์แกน เชส'],
  ['009', 'ธ. โอเวอร์ซี-ไชนีสแบงกิ้งคอร์ปอเรชั่น จำกัด'], ['010', 'ธ. แห่งโตเกียว-มิตซูบิชิ ยูเอฟเจ จำกัด'], ['011', 'ธ. ทหารไทย จำกัด (มหาชน)'],
  ['014', 'ธ. ไทยพาณิชย์ จำกัด (มหาชน)'], ['015', 'ธ. นครหลวงไทย จำกัด (มหาชน)'], ['017', 'ธ. ซิตี้แบงก์'],
  ['018', 'ธ. ซูมิโตโม มิตซุย แบงกิ้ง คอร์ปอเรชั่น'], ['020', 'ธ. สแตนดาร์ดชาร์เตอร์ด (ไทย) จำกัด (มหาชน)'], ['022', 'ธ. ซีไอเอ็มบี ไทย จำกัด (มหาชน)'],
  ['023', 'ธ. อาร์ เอช บี จำกัด'], ['024', 'ธ. ยูโอบี จำกัด (มหาชน)'], ['025', 'ธ. กรุงศรีอยุธยา จำกัด (มหาชน)'],
  ['026', 'ธ. เมกะ สากลพาณิชย์ จำกัด (มหาชน)'], ['027', 'ธ. แห่งอเมริกาเนชั่นแนลแอสโซซิเอชั่น'], ['029', 'ธ. อินเดียนโอเวอร์ซีส์'],
  ['030', 'ธ. ออมสิน'], ['031', 'ธ. ฮ่องกงและเซี่ยงไฮ้แบงกิ้งคอร์ปอเรชั่น จำกัด'], ['032', 'ธ. ดอยซ์แบงก์'],
  ['033', 'ธ. อาคารสงเคราะห์'], ['034', 'ธ. เพื่อการเกษตรและสหกรณ์การเกษตร'], ['035', 'ธ. เพื่อการส่งออกและนำเข้าแห่งประเทศไทย'],
  ['039', 'ธ. มิซูโฮ คอร์ปอเรต จำกัด'], ['045', 'ธ. บีเอ็นพี พารีบาส์'], ['052', 'ธ. แห่งประเทศจีน (ไทย) จำกัด (มหาชน)'],
  ['065', 'ธ. ธนชาต จำกัด (มหาชน)'], ['066', 'ธ. อิสลามแห่งประเทศไทย'], ['067', 'ธ. ทิสโก้ จำกัด (มหาชน)'],
  ['069', 'ธ. เกียรตินาคินภัทร จำกัด (มหาชน)'], ['070', 'ธ. ไอซีบีซี (ไทย) จำกัด (มหาชน)'], ['071', 'ธ. ไทยเครดิต จำกัด (มหาชน)'],
  ['073', 'ธ. แลนด์ แอนด์ เฮ้าส์ จำกัด (มหาชน)'], ['080', 'ธ. ซูมิโตโม มิตซุย ทรัสต์ (ไทย) จำกัด (มหาชน)'],
  ['098', 'ธ. พัฒนาวิสาหกิจขนาดกลางและขนาดย่อมแห่งประเทศไทย'],
];
const CB_BOOK_STATUS = { active: { l: 'ใช้งาน', chip: 'chip success' }, depleted: { l: 'ใช้หมดแล้ว', chip: 'chip' }, inactive: { l: 'ระงับใช้', chip: 'chip warn' } };

// สร้างรายการใบเช็คจากข้อมูลเล่ม (+ สถานะที่กำหนดเองในเล่ม)
function cbBuildLeaves(book) {
  const start = parseInt(book.startNo, 10);
  const width = book.startNo.length;
  const ov = book.leafStatus || {};
  const leaves = [];
  for (let i = 0; i < book.count; i++) {
    const no = String(start + i).padStart(width, '0');
    let status = 'free';
    if (i < book.used) status = 'used';
    if (book.voided && i === book.used) status = 'void';
    if (book.damaged && i === book.used + (book.voided ? 1 : 0)) status = 'damaged';
    if (ov[no]) status = ov[no];
    leaves.push({ no, status });
  }
  return leaves;
}
// ใบเช็คตามสถานะจริง: ใบที่ออกจากเมนูออกเช็คแล้ว (ทะเบียนเช็คกลาง) = ใช้แล้ว
const cbLeavesLive = (book) => {
  const reg = window.chqRegLoad ? window.chqRegLoad() : [];
  const used = new Set(reg.filter(r => !(r.status === 'void' && r.releaseNo)).map(r => r.chequeNo));
  return cbBuildLeaves(book).map(l => (l.status === 'free' && used.has(l.no) ? { ...l, status: 'used', issued: true } : l));
};
const cbCounts = (book) => cbLeavesLive(book).reduce((a, l) => { a[l.status] = (a[l.status] || 0) + 1; return a; }, {});

// บัญชีธนาคารในทะเบียน (เมนูรายการธนาคาร) ตามรหัสธนาคาร
const cbAccounts = () => {
  let l = [];
  try { l = typeof window.baLoad === 'function' ? window.baLoad() : JSON.parse(localStorage.getItem('coop.bankAccounts.v1') || '[]'); } catch (e) {}
  return (l || []).filter(a => a.status === 'ใช้งาน');
};
const cbDS = () => window.DaySession || {};
const cbToday = () => (cbDS().todayISO ? cbDS().todayISO() : (typeof ivToday === 'function' ? ivToday() : new Date().toISOString().slice(0, 10)));
const cbThDate = (iso) => { if (!iso) return '—'; const [y, m, d] = iso.split('-'); return `${d}/${m}/${Number(y) + 543}`; };
const cbUser = () => (window.depOpsUser ? window.depOpsUser() : (typeof IV_USER !== 'undefined' ? IV_USER : ''));

// หัวหน้าแบบติดด้านบน + แถวค้นหาแบบหน้าทะเบียน
const cbSticky = (el) => {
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
function CbSearchBar({ value, onChange, onSearch, onReset, placeholder, children }) {
  return (
    <div className="rcv-list-toolbar" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr) auto auto' }}>
      <div className="dep-input" style={{ width: '100%', minWidth: 0, height: 32, boxSizing: 'border-box', background: '#fff', marginTop: 0 }}>
        <Icon name="search" size={14} />
        <input value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') onSearch(); }} placeholder={placeholder} />
      </div>
      {children}
      <button className="btn primary rcv-tb-btn" onClick={onSearch}>ค้นหา</button>
      <button className="btn rcv-tb-btn" onClick={onReset}>รีเซ็ต</button>
    </div>
  );
}

// ─── รายละเอียดเล่มเช็ค (ใบเช็คในเล่ม) ────────────────────────────────
function ChequeBookDetail({ book, onBack, onSaveBook, onToast }) {
  window.useEbHist && window.useEbHist({ doc: book ? book.id : '', label: book ? book.id + ' · ' + (book.bank || '') + ' ' + (book.startNo || '') + '–' + (book.endNo || '') : '', t: 'ประวัติเล่มเช็ค', m: ['การเงิน — ลงรับเล่มเช็ค', 'การเงิน — ออกเช็ค', 'การเงิน — ยกเลิกเช็ค'], ds: [[30, '10:00', 'create', '@', 'ลงรับเล่มเช็ค']] });
  const [ver, setVer] = useState(0);
  const leaves = React.useMemo(() => cbLeavesLive(book), [book, ver]);
  const [qD, setQD] = useState('');
  const [stD, setStD] = useState('all');
  const [applied, setApplied] = useState({ q: '', st: 'all' });

  // สลับสถานะใบว่าง/ยกเลิก/เสีย — บันทึกลงเล่ม (มีผลกับใบว่างในเมนูออกเช็ค)
  const cycle = (l) => {
    if (l.status === 'used') return;
    const order = ['free', 'void', 'damaged'];
    const nx = order[(order.indexOf(l.status) + 1) % order.length];
    onSaveBook({ ...book, leafStatus: { ...(book.leafStatus || {}), [l.no]: nx } });
    setVer(v => v + 1);
  };

  const counts = leaves.reduce((a, l) => { a[l.status] = (a[l.status] || 0) + 1; return a; }, {});
  const kw = applied.q.trim();
  const filtered = leaves.filter(l => (applied.st === 'all' || l.status === applied.st) && (!kw || l.no.includes(kw)));
  const st = CB_BOOK_STATUS[book.status] || CB_BOOK_STATUS.active;

  return (
    <div data-screen-label="หน้ารายละเอียดเล่มเช็ค">
      <div className="page-actions dep-open-sticky" ref={cbSticky} style={{ flexWrap: 'wrap' }}>
        <button className="btn sm lrq-back" data-keep-top="" style={{ marginTop: 0 }} title="กลับสู่รายการ" aria-label="กลับสู่รายการ" onClick={onBack}><Icon name="chevLeft" /></button>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>เล่ม <span className="mono">{book.id}</span></h1>
        <span className={st.chip}>{st.l}</span>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" onClick={() => onToast && onToast('ออกรายงานสถานะเช็คของเล่ม ' + book.id + ' แล้ว')}><Icon name="print" /> รายงานสถานะเช็ค</button>
        <div className="muted" style={{ flexBasis: '100%', fontSize: 12, marginTop: -2, paddingLeft: 42 }}>
          {book.bank}{book.branch ? ' · ' + book.branch : ''} · <span className="mono">{book.accountNo}</span> · <span className="mono">{book.startNo}–{book.endNo}</span> · รับเล่ม {fmt.date(book.receiveDate)}
        </div>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label="ว่าง" value={(counts.free || 0) + ' ใบ'} sub="พร้อมออกเช็ค" tone="success" accent />
        <IvStat label="ใช้แล้ว" value={(counts.used || 0) + ' ใบ'} sub="รวมใบที่ออกจากเมนูออกเช็ค" tone="info" />
        <IvStat label="ยกเลิก" value={(counts.void || 0) + ' ใบ'} sub="ไม่นำกลับมาใช้" />
        <IvStat label="เสีย" value={(counts.damaged || 0) + ' ใบ'} sub="ชำรุด" tone="danger" />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <CbSearchBar value={qD} onChange={setQD} placeholder="เลขที่เช็ค"
                     onSearch={() => setApplied({ q: qD, st: stD })} onReset={() => { setQD(''); setStD('all'); setApplied({ q: '', st: 'all' }); }}>
          <select className="filter-select" aria-label="สถานะใบเช็ค" style={{ width: '100%' }} value={stD} onChange={(e) => setStD(e.target.value)}>
            <option value="all">ทุกสถานะ</option>
            {Object.keys(window.CHQ_STATUS).map(k => <option key={k} value={k}>{window.CHQ_STATUS[k].l}</option>)}
          </select>
        </CbSearchBar>
        <div className="muted" style={{ fontSize: 11, margin: '-4px 0 10px' }}>คลิกใบเช็คเพื่อสลับสถานะ ว่าง → ยกเลิก → เสีย (ใบที่ใช้แล้วเปลี่ยนไม่ได้)</div>
        <div className="chq-leaf-grid">
          {filtered.map(l => {
            const s = window.CHQ_STATUS[l.status];
            return (
              <button key={l.no} className={'chq-leaf ' + l.status} disabled={l.status === 'used'} onClick={() => cycle(l)} title={l.issued ? 'ออกเช็คแล้ว (เมนูออกเช็ค)' : s.l}>
                <span className="chq-leaf-no mono">{l.no}</span>
                <span className={'pill ' + s.pill} style={{ height: 16, padding: '0 5px', fontSize: 10 }}>{s.l}</span>
              </button>
            );
          })}
          {filtered.length === 0 && <div className="muted" style={{ gridColumn: '1 / -1', padding: 24, textAlign: 'center' }}>ไม่พบใบเช็ค</div>}
        </div>
      </div>
    </div>
  );
}

// ─── โมดัลลงรับเล่มเช็ค (ช่องข้อมูลตามระบบเดิม) ─────────────────────────
function AddChequeBookModal({ books, onClose, onCreate }) {
  const accts = cbAccounts();
  const firstCode = (accts[0] && accts[0].bankCode) || '006';
  const [bankCode, setBankCode] = useState(firstCode);
  const [acctId, setAcctId] = useState(() => ((accts.find(a => a.bankCode === firstCode) || {}).id || ''));
  const [branch, setBranch] = useState(() => ((accts.find(a => a.bankCode === firstCode) || {}).branch || ''));
  const nextId = () => {
    const by = String(Number(cbToday().slice(0, 4)) + 543);
    const pre = 'CB-' + by + '-';
    const max = books.reduce((m, b) => (String(b.id).startsWith(pre) ? Math.max(m, Number(String(b.id).slice(pre.length)) || 0) : m), 0);
    return pre + String(max + 1).padStart(3, '0');
  };
  const [bookNo, setBookNo] = useState(nextId);
  const [count, setCount] = useState('');
  const [startNo, setStartNo] = useState('');
  const [status, setStatus] = useState('active');
  const [err, setErr] = useState('');

  const bankAccts = accts.filter(a => a.bankCode === bankCode);
  const acct = bankAccts.find(a => a.id === acctId) || bankAccts[0] || null;
  const bankName = (CB_BANK_CODES.find(b => b[0] === bankCode) || [])[1] || '';
  const n = parseInt(count, 10) || 0;
  const endNo = /^\d+$/.test(startNo) && n > 0 ? String(parseInt(startNo, 10) + n - 1).padStart(startNo.length, '0') : '';
  const today = cbToday();
  const pickBank = (code) => {
    setBankCode(code); setErr('');
    const a = accts.find(x => x.bankCode === code);
    setAcctId(a ? a.id : ''); setBranch(a ? (a.branch || '') : '');
  };

  const submit = () => {
    if (!acct) return setErr('ยังไม่มีบัญชีของธนาคารนี้ในทะเบียน (เมนูรายการธนาคาร) — เพิ่มบัญชีก่อนลงรับเล่มเช็ค');
    if (!bookNo.trim()) return setErr('กรุณาระบุเล่มที่เช็ค');
    if (books.some(b => b.id === bookNo.trim())) return setErr('เล่มที่เช็คนี้มีอยู่แล้วในทะเบียน');
    if (!/^\d+$/.test(startNo)) return setErr('กรุณาระบุเลขที่เช็คเริ่มต้นเป็นตัวเลข');
    if (n <= 0) return setErr('กรุณาระบุจำนวนเช็ค (ใบ)');
    const s = parseInt(startNo, 10), e = s + n - 1;
    const dup = books.some(b => b.accountNo === acct.acctNo && !(e < parseInt(b.startNo, 10) || s > parseInt(b.endNo, 10)));
    if (dup) return setErr('ช่วงเลขเช็คนี้ซ้ำกับเล่มที่มีอยู่แล้วในบัญชี ' + acct.acctNo);
    onCreate({
      id: bookNo.trim(), bankId: acct.id, bankCode, bank: bankName, branch: branch.trim(), accountNo: acct.acctNo,
      startNo, endNo, count: n, receiveDate: today, by: cbUser(), status,
      coopBranch: cbDS().dsBranch ? cbDS().dsBranch() : 'สำนักงานใหญ่', host: cbDS().DS_HOST || '',
      used: 0, free: n, voided: 0, damaged: 0,
    });
  };
  const RO = ({ v, mono, right }) => <div className={'cfg-input' + (mono ? ' mono' : '')} style={{ display: 'flex', alignItems: 'center', justifyContent: right ? 'flex-end' : 'flex-start', background: 'var(--bg-subtle, #f5f6f5)', color: 'var(--text-muted)' }}>{v || '—'}</div>;

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" style={{ width: 640 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="plus" /></div>
          <div style={{ minWidth: 0 }}><h2>ลงรับเล่มเช็ค</h2>
            <div className="muted" style={{ fontSize: 11 }}>บันทึกเล่มเช็คใหม่ที่รับจากธนาคาร</div></div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="iv-form-grid c2">
            <IvField label="ธนาคาร" required>
              <select className="cfg-input" value={bankCode} onChange={(e) => pickBank(e.target.value)}>
                {CB_BANK_CODES.map(([c, nm]) => <option key={c} value={c}>{c} {nm}</option>)}
              </select>
            </IvField>
            <IvField label="เลขที่เช็คเริ่มต้น" required>
              <input className="cfg-input mono" value={startNo} placeholder="00000000" inputMode="numeric"
                     onChange={(e) => { setStartNo(e.target.value.replace(/\D/g, '')); setErr(''); }} />
            </IvField>
            <IvField label="สาขาธนาคาร">
              <input className="cfg-input" value={branch} placeholder="เช่น แจ้งวัฒนะ" onChange={(e) => setBranch(e.target.value)} />
            </IvField>
            <IvField label="เลขที่เช็คสิ้นสุด"><RO v={endNo || '00000000'} mono /></IvField>
            <IvField label="เล่มที่เช็ค" required>
              <input className="cfg-input mono" value={bookNo} onChange={(e) => { setBookNo(e.target.value); setErr(''); }} />
            </IvField>
            <IvField label="สถานะ">
              <select className="cfg-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="active">ปกติ</option>
                <option value="inactive">ระงับใช้</option>
              </select>
            </IvField>
            <IvField label="จำนวนเช็ค (ใบ)" required>
              <input className="cfg-input mono" style={{ textAlign: 'right' }} value={count} placeholder="0" inputMode="numeric"
                     onChange={(e) => { setCount(e.target.value.replace(/\D/g, '')); setErr(''); }} />
            </IvField>
            <IvField label="บัญชีที่ผูก (ตัดจ่าย)">
              {bankAccts.length > 1
                ? <select className="cfg-input mono" value={acct ? acct.id : ''} onChange={(e) => setAcctId(e.target.value)}>
                    {bankAccts.map(a => <option key={a.id} value={a.id}>{a.acctNo}</option>)}
                  </select>
                : <RO v={acct ? acct.acctNo : 'ไม่มีบัญชีธนาคารนี้ในทะเบียน'} mono={!!acct} />}
            </IvField>
          </div>
          <div style={{ height: 2, background: 'var(--border-strong, #c9cfcb)', margin: '14px 0' }} />
          <div className="iv-form-grid c2">
            <IvField label="ผู้ทำรายการ"><RO v={cbUser()} /></IvField>
            <IvField label="วันที่"><RO v={cbThDate(today)} mono /></IvField>
            <IvField label="สาขาสหกรณ์"><RO v={cbDS().dsBranch ? cbDS().dsBranch() : 'สำนักงานใหญ่'} /></IvField>
            <IvField label="เครื่อง"><RO v={cbDS().DS_HOST || '—'} mono /></IvField>
          </div>
          {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={submit}><Icon name="check" /> บันทึกลงรับเล่มเช็ค</button>
          </div>
        </div>
      </div>
    </>
  );
}

window.chqChip = (p) => 'chip ' + ({ ok: 'success', neutral: '', warning: 'warn' }[p] ?? p);
function ChequeBookPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [books, setBooks] = useState(window.chqLoadBooks);
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [qD, setQD] = useState('');
  const [stD, setStD] = useState('all');
  const [applied, setApplied] = useState({ q: '', st: 'all' });

  const saveBook = (b) => { const next = books.map(x => x.id === b.id ? b : x); setBooks(next); window.chqSaveBooks(next); };
  const openBook = books.find(b => b.id === openId);
  if (openBook) return <ChequeBookDetail book={openBook} onBack={() => setOpenId(null)} onSaveBook={saveBook} onToast={onToast} />;

  const handleCreate = (rec) => {
    const next = [rec, ...books];
    setBooks(next); window.chqSaveBooks(next);
    audit.log({ action: 'create', module: 'การเงิน — ลงรับเล่มเช็ค',
      target: rec.id, summary: `ลงรับเล่มเช็ค ${rec.bank} ${rec.startNo}–${rec.endNo} (${rec.count} ใบ) บัญชี ${rec.accountNo}`,
      changes: [{ field: 'จำนวนใบเช็ค', before: '—', after: String(rec.count) }] });
    setAdding(false);
    onToast && onToast(`ลงรับเล่มเช็ค ${rec.id} เรียบร้อย (${rec.count} ใบ)`);
  };

  const cnt = {}; books.forEach(b => { cnt[b.id] = cbCounts(b); });
  const totalFree = books.reduce((a, b) => a + (cnt[b.id].free || 0), 0);
  const totalUsed = books.reduce((a, b) => a + (cnt[b.id].used || 0), 0);
  const kw = applied.q.trim().toLowerCase();
  const inRange = (b, x) => /^\d+$/.test(x) && x.length >= 4 && parseInt(x, 10) >= parseInt(b.startNo, 10) && parseInt(x, 10) <= parseInt(b.endNo, 10);
  const shown = books.filter(b => (applied.st === 'all' || b.status === applied.st)
    && (!kw || [b.id, b.bank, b.branch, b.accountNo, b.startNo, b.endNo].some(v => String(v || '').toLowerCase().includes(kw)) || inRange(b, kw)));

  return (
    <div data-screen-label="หน้าลงรับเล่มเช็ค">
      <div className="page-actions dep-open-sticky" ref={cbSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ลงรับเล่มเช็ค</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            ทะเบียนเล่มเช็คของสหกรณ์ — ลงรับเล่มที่รับจากธนาคารหรือนำเข้าไฟล์ ตรวจเลขซ้ำ และกำหนดสถานะใบเช็ค
          </div>
        </div>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" onClick={() => onToast && onToast('นำเข้าไฟล์เล่มเช็ค (.xlsx) — ตรวจสอบเลขซ้ำเรียบร้อย')}><Icon name="upload" /> Import File</button>
        <button className="btn primary sm" data-keep-top="" onClick={() => setAdding(true)}><Icon name="plus" /> ลงรับเล่มเช็ค</button>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
        <IvStat label="เล่มเช็คทั้งหมด" value={books.length + ' เล่ม'} sub={books.filter(b => b.status === 'active').length + ' เล่มใช้งานอยู่'} accent />
        <IvStat label="ใบเช็คคงเหลือ (ว่าง)" value={totalFree + ' ใบ'} sub="พร้อมใช้จ่าย" tone="success" />
        <IvStat label="ใช้ไปแล้ว" value={totalUsed + ' ใบ'} sub="ทุกเล่ม" tone="info" />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <CbSearchBar value={qD} onChange={setQD} placeholder="เลขที่เล่ม / ธนาคาร / เลขที่บัญชี / เลขที่เช็ค"
                     onSearch={() => setApplied({ q: qD, st: stD })} onReset={() => { setQD(''); setStD('all'); setApplied({ q: '', st: 'all' }); }}>
          <select className="filter-select" aria-label="สถานะเล่ม" style={{ width: '100%' }} value={stD} onChange={(e) => setStD(e.target.value)}>
            <option value="all">ทุกสถานะ</option>
            {Object.keys(CB_BOOK_STATUS).map(k => <option key={k} value={k}>{CB_BOOK_STATUS[k].l}</option>)}
          </select>
        </CbSearchBar>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1080 }}>
            <thead><tr>
              <th className="center" style={{ width: 60 }}>ลำดับ</th>
              <th style={{ width: 124 }}>เลขที่เล่ม</th>
              <th style={{ minWidth: 180 }}>ธนาคาร / สาขา</th>
              <th className="mono" style={{ width: 130 }}>เลขที่บัญชี</th>
              <th className="center" style={{ width: 160 }}>ช่วงเลขเช็ค</th>
              <th className="center" style={{ width: 70 }}>ว่าง</th>
              <th className="center" style={{ width: 70 }}>ใช้แล้ว</th>
              <th className="center" style={{ width: 100 }}>วันรับเล่ม</th>
              <th className="center" style={{ width: 100 }}>สถานะ</th>
              <th className="center" style={{ width: 110 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={10} className="center muted" style={{ padding: 22 }}>ไม่พบเล่มเช็ค</td></tr>}
              {shown.map((b, i) => {
                const st = CB_BOOK_STATUS[b.status] || CB_BOOK_STATUS.active;
                return (
                  <tr key={b.id}>
                    <td className="center mono">{i + 1}</td>
                    <td className="mono">{b.id}</td>
                    <td><div className="lt-row-name">{b.bank}</div><div className="lt-row-note muted">{b.branch}</div></td>
                    <td className="mono" style={{ fontSize: 12 }}>{b.accountNo}</td>
                    <td className="center mono" style={{ fontSize: 11 }}>{b.startNo}–{b.endNo}</td>
                    <td className="center mono" style={{ color: 'var(--success)', fontWeight: 600 }}>{cnt[b.id].free || 0}</td>
                    <td className="center mono">{cnt[b.id].used || 0}</td>
                    <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(b.receiveDate)}</td>
                    <td className="center"><span className={st.chip}>{st.l}</span></td>
                    <td className="center"><button className="btn sm ex-row-btn" onClick={() => setOpenId(b.id)}><Icon name="eye" size={13} /> ดู</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> กด “ดู” เพื่อดูใบเช็คในเล่มและกำหนดสถานะ (ว่าง / ใช้แล้ว / ยกเลิก / เสีย)
      </div>

      {adding && <AddChequeBookModal books={books} onClose={() => setAdding(false)} onCreate={handleCreate} />}
    </div>
  );
}

Object.assign(window, { ChequeBookPage });
