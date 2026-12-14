// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › รับ–จ่ายเงิน — จ่ายเงินด้วยเช็ค
//  ใช้ทะเบียนเช็คกลางร่วมกับ ออกเช็ค / พิมพ์เช็ค / สถานะเช็ค / ยกเลิกเช็ค
//   · เลขเช็คว่าง = ใบว่างจากเล่มที่ "ลงรับเล่มเช็ค" (ตัดเลขที่ใช้แล้วในทะเบียนกลาง)
//   · บัญชีธนาคาร = เมนู "รายการธนาคาร" (ตามเล่มเช็ค)
//   · บันทึก → ทะเบียนกลาง (src: cheque-pay) → ตัวอย่างเช็ค → พิมพ์
//   · ยกเลิก = ป๊อปอัปเดียวกับหน้ายกเลิกเช็ค (ออกใหม่ / ยกเลิกทิ้ง + เหตุผล)
//   · ขึ้นเงิน = บันทึก Reconcile กับ Bank Statement
// ════════════════════════════════════════════════════════════════════

const CP_SRC = 'cheque-pay';
const CP_MIG_KEY = 'cheque_pays_migrated_v1';
const cpToday = () => (window.chqToday ? window.chqToday() : (typeof ivToday === 'function' ? ivToday() : new Date().toISOString().slice(0, 10)));
const cpStatus = (r) => (r.status === 'void' ? { l: 'ยกเลิก', pill: 'neutral' }
  : r.status === 'cleared' ? { l: 'ขึ้นเงินแล้ว', pill: 'ok' }
  : r.status === 'remitted' ? { l: 'นำส่งแล้ว', pill: 'info' } : { l: 'รอขึ้นเงิน', pill: 'warn' });
const cpStKey = (r) => (r.status === 'void' ? 'void' : r.status === 'cleared' ? 'cleared' : 'issued');

// ย้ายรายการจ่ายเช็คเดิม (ทะเบียนแยก cheque_pays) เข้าทะเบียนเช็คกลาง — ครั้งเดียว
function cpMigrate() {
  try { if (localStorage.getItem(CP_MIG_KEY)) return; } catch (e) { return; }
  if (!window.chqRegLoad || !window.chqRegSave) return;
  const legacy = window.chqLoadPays ? window.chqLoadPays() : [];
  let reg = window.chqRegLoad();
  const map = { issued: 'transit', cleared: 'cleared', void: 'void' };
  legacy.forEach(p => {
    const extra = { src: CP_SRC, detail: p.detail || '', ref: p.ref && p.ref !== '—' ? p.ref : '', voucherNo: p.voucherNo && p.voucherNo !== '—' ? p.voucherNo : '',
      ...(p.clearDate ? { clearDate: p.clearDate } : {}) };
    const i = reg.findIndex(r => r.chequeNo === p.chequeNo && r.status !== 'void');
    // เช็คจากหน้านี้เดิม "บันทึก & พิมพ์" แล้ว → พิมพ์แล้ว · สถานะขึ้นเงิน/ยกเลิกของเดิมถือเป็นค่าที่ยืนยันแล้ว
    if (i >= 0) reg[i] = { ...reg[i], ...extra, printed: true, ...(p.payDate ? { date: p.payDate } : {}), ...(p.status === 'cleared' || p.status === 'void' ? { status: map[p.status] } : {}) };
    else reg.push({ chequeNo: p.chequeNo, bookId: p.bookId || '', accountId: '', acctNo: p.accountNo || '', bank: p.bank || '', date: p.payDate,
      payee: p.payee, amount: Number(p.amount) || 0, status: map[p.status] || 'transit', printed: true, refs: extra.ref ? [extra.ref] : [],
      sys: 'invest', mode: 'pay', by: '', createdAt: (p.payDate || '') + 'T09:00:00', ...extra });
  });
  window.chqRegSave(reg);
  try { localStorage.setItem(CP_MIG_KEY, '1'); } catch (e) {}
}

// รายชื่อผู้รับเงิน (เลือกได้ / พิมพ์เองได้) — บุคคลภายนอก + สมาชิก
function cpPayeeNames() {
  const out = [];
  try { if (typeof exLoad === 'function') exLoad().filter(p => p.status !== 'ยกเลิก').forEach(p => out.push((typeof exFull === 'function' ? exFull(p) : p.name) || '')); } catch (e) {}
  (window.MEMBERS_LIST || []).slice(0, 400).forEach(m => m && m.name && out.push(m.name));
  return [...new Set(out.filter(Boolean))];
}

// ─── โมดัลบันทึกจ่ายเช็ค ──────────────────────────────────────────────
function PayChequeModal({ onClose, onSave }) {
  const freeLeaves = ciUseMemoCP(() => (window.chqFreeLeaves ? window.chqFreeLeaves() : []), []);
  const payees = ciUseMemoCP(cpPayeeNames, []);
  const [chequeNo, setChequeNo] = useState(freeLeaves[0] ? freeLeaves[0].no : '');
  const [payDate, setPayDate] = useState(cpToday());
  const [payee, setPayee] = useState('');
  const [amount, setAmount] = useState('');
  const [detail, setDetail] = useState('');
  const [ref, setRef] = useState('');
  const leaf = freeLeaves.find(l => l.no === chequeNo);
  const book = leaf && window.chqBooks ? window.chqBooks().find(b => b.id === leaf.bookId) : null;
  const acct = book && window.chqAcctOfBook ? window.chqAcctOfBook(book) : null;
  const bankName = acct && window.chqAcctBank ? window.chqAcctBank(acct) : '';
  const canSave = chequeNo && leaf && payee.trim() && Number(amount) > 0 && payDate;

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" style={{ width: 560, maxWidth: '94vw' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="money" /></div>
          <div style={{ minWidth: 0 }}><h2>บันทึกการจ่ายเช็ค</h2>
            <div className="muted" style={{ fontSize: 11 }}>เลือกเช็คใบว่างจากเล่มที่ลงรับไว้ และบันทึกรายละเอียดการจ่าย</div></div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="iv-form-grid c2">
            <IvField label="เลขที่เช็ค (ใบว่าง)" required>
              <select className="cfg-input mono" value={chequeNo} onChange={(e) => setChequeNo(e.target.value)}>
                {freeLeaves.length === 0 && <option value="">— ไม่มีใบเช็คว่าง (ลงรับเล่มเช็คก่อน) —</option>}
                {freeLeaves.slice(0, 200).map(l => <option key={l.bookId + l.no} value={l.no}>{l.no} · เล่ม {l.bookId}</option>)}
              </select>
            </IvField>
            <IvField label="วันที่จ่าย" required>
              {window.ThaiDateField ? <window.ThaiDateField value={payDate} onChange={setPayDate} />
                : <ErpDate value={payDate} onChange={(v) => ((e) => setPayDate(e.target.value))({ target: { value: v } })} className="cfg-input" />}
            </IvField>
            <IvField label="บัญชีธนาคาร" span={2}>
              <input className="cfg-input" value={acct ? bankName + ' · ' + (acct.acctNo || acct.accountNo || '') : (leaf ? leaf.accountNo || '—' : '—')} disabled style={{ background: 'var(--bg-subtle)' }} />
            </IvField>
            <IvField label="ผู้รับเงิน" required span={2}>
              <input className="cfg-input" list="cp-payee-list" value={payee} placeholder="พิมพ์ชื่อ หรือเลือกจากบุคคลภายนอก / สมาชิก" onChange={(e) => setPayee(e.target.value)} />
              <datalist id="cp-payee-list">{payees.map(n => <option key={n} value={n} />)}</datalist>
            </IvField>
            <IvField label="จำนวนเงิน" required><IvMoneyInput value={amount} onChange={setAmount} /></IvField>
            <IvField label="เอกสารอ้างอิง"><input className="cfg-input mono" value={ref} placeholder="เช่น INV-2569-00xx / PV-2569-xxxx" onChange={(e) => setRef(e.target.value)} /></IvField>
            <IvField label="รายละเอียดการจ่าย" span={2}>
              <input className="cfg-input" value={detail} placeholder="เช่น ชำระค่าซื้อหลักทรัพย์" onChange={(e) => setDetail(e.target.value)} />
            </IvField>
          </div>
          {Number(amount) > 0 && (
            <div className="iv-net-box"><div className="iv-net-row strong"><span>จำนวนเงินตามเช็ค</span><span className="mono"><b>{fmt.money(Number(amount), 2)}</b></span></div></div>
          )}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} disabled={!canSave}
                    onClick={() => onSave({
                      chequeNo, bookId: leaf.bookId, accountId: acct ? acct.id : '', acctNo: acct ? (acct.acctNo || acct.accountNo || '') : (leaf.accountNo || ''),
                      bank: bankName || '', branch: acct ? acct.branch || '' : '', date: payDate, payee: payee.trim(), amount: Number(amount),
                      detail: detail.trim(), ref: ref.trim(), voucherNo: /^PV-/i.test(ref.trim()) ? ref.trim() : '',
                    })}>
              <Icon name="print" /> บันทึก & พิมพ์เช็ค
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
const ciUseMemoCP = React.useMemo;

function ChequePayPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [ver, setVer] = useState(() => { cpMigrate(); return 0; });
  const pays = ciUseMemoCP(() => (window.chqRegLoad ? window.chqRegLoad() : []).filter(r => r.src === CP_SRC || r.reissueOfSrc === CP_SRC)
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || ''))), [ver]);
  const freeCount = ciUseMemoCP(() => (window.chqFreeLeaves ? window.chqFreeLeaves().length : 0), [ver]);
  const [adding, setAdding] = useState(false);
  const [printNos, setPrintNos] = useState(null);
  const [ask, setAsk] = useState(null);   // { mode, rec } — ยกเลิก
  const [q, setQ] = useState('');
  const [fStatus, setFStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [fStatusQ, setFStatusQ] = useState('all');
  const doSearch = () => { setQuery(q); setFStatusQ(fStatus); };
  const doReset = () => { setQ(''); setQuery(''); setFStatus('all'); setFStatusQ('all'); };
  const by = window.depOpsUser ? window.depOpsUser() : '';

  const handleSave = (d) => {
    const rec = { ...d, type: '', status: 'transit', printed: false, refs: d.ref ? [d.ref] : [], sys: 'invest', mode: 'pay', src: CP_SRC,
      by, createdAt: new Date().toISOString() };
    window.chqRegSave([rec, ...window.chqRegLoad()]);
    audit.log({ action: 'create', module: 'การเงินการลงทุน — จ่ายเช็ค',
      target: `เช็ค ${rec.chequeNo}`, summary: `จ่ายเช็ค ${rec.chequeNo} ให้ ${rec.payee} ${fmt.money(rec.amount, 2)} บาท`,
      changes: [{ field: 'จำนวนเงิน', before: '—', after: fmt.money(rec.amount, 2) }] });
    setAdding(false); setVer(v => v + 1);
    onToast && onToast(`บันทึกจ่ายเช็ค ${rec.chequeNo} เรียบร้อย — ตรวจตัวอย่างแล้วยืนยันพิมพ์`);
    if (window.ChequeReprintModal) setPrintNos([rec.chequeNo]);
  };
  const reconcile = (p) => {
    const ok = () => {
      window.chqRegPatch && window.chqRegPatch([p.chequeNo], { status: 'cleared', clearDate: cpToday() });
      audit.log({ action: 'update', module: 'การเงินการลงทุน — จ่ายเช็ค', target: `เช็ค ${p.chequeNo}`, summary: `Reconcile กับ Bank Statement — เช็ค ${p.chequeNo} ขึ้นเงินแล้ว` });
      setVer(v => v + 1); onToast && onToast(`เช็ค ${p.chequeNo} ขึ้นเงินแล้ว`);
    };
    if (window.depAskConfirm) window.depAskConfirm({ title: 'บันทึกเช็คขึ้นเงิน', lines: [['เลขที่เช็ค', p.chequeNo], ['ผู้รับเงิน', p.payee], ['จำนวนเงิน', fmt.money(p.amount, 2) + ' บาท']], okLabel: 'ยืนยันขึ้นเงิน', onOk: ok });
    else ok();
  };
  const doCancel = (mode, rec, reason, nw) => {
    const newNo = window.chqCancelDo ? window.chqCancelDo(mode, rec, reason, nw, audit) : null;
    if (newNo) window.chqRegPatch && window.chqRegPatch([newNo], { src: CP_SRC });
    setAsk(null); setVer(v => v + 1);
    if (newNo) { onToast && onToast(`ยกเลิกเช็ค ${rec.chequeNo} และออกใบใหม่ ${newNo} แล้ว`); if (window.ChequeReprintModal) setPrintNos([newNo]); }
    else onToast && onToast(`ยกเลิกเช็ค ${rec.chequeNo} เรียบร้อย`);
  };

  const filtered = pays.filter(p => {
    if (fStatusQ !== 'all' && cpStKey(p) !== fStatusQ) return false;
    if (query.trim()) { const n = query.toLowerCase(); return String(p.chequeNo).includes(n) || (p.payee || '').toLowerCase().includes(n) || (p.ref || '').toLowerCase().includes(n); }
    return true;
  });
  const issued = pays.filter(p => cpStKey(p) === 'issued');
  const issuedSum = issued.reduce((a, p) => a + (Number(p.amount) || 0), 0);

  return (
    <div data-screen-label="หน้าจ่ายเงินด้วยเช็ค">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>จ่ายเงินด้วยเช็ค</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            บันทึกการจ่ายเช็คจากใบว่างในเล่มที่ลงรับ · พิมพ์เช็ค · ยกเลิก · Reconcile กับ Bank Statement
          </div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" disabled={freeCount === 0} title={freeCount ? '' : 'ไม่มีเช็คใบว่าง — ลงรับเล่มเช็คก่อน'} onClick={() => setAdding(true)}><Icon name="plus" /> จ่ายเช็คใหม่</button>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
        <IvStat label="รอขึ้นเงิน (ยังไม่ Reconcile)" value={issued.length + ' ใบ'} sub={'฿ ' + fmt.money(issuedSum, 0)} accent />
        <IvStat label="ขึ้นเงินแล้ว" value={pays.filter(p => p.status === 'cleared').length + ' ใบ'} tone="success" />
        <IvStat label="เช็คว่างพร้อมใช้" value={freeCount + ' ใบ'} sub="ในเล่มที่ลงรับ" tone="info" />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="section-head" style={{ marginBottom: 12 }}><span className="head-bar" /><h3>รายการจ่ายเช็ค</h3>
          <span className="spacer" style={{ flex: 1 }} /><span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>{filtered.length} รายการ</span></div>
        <div className="rcv-list-toolbar" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr) auto auto', marginBottom: 12 }}>
          <div className="dep-input" style={{ width: '100%', minWidth: 0, height: 32, marginTop: 0, boxSizing: 'border-box', background: '#fff' }}>
            <Icon name="search" size={14} />
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }} placeholder="เลขที่เช็ค / ผู้รับเงิน / เอกสารอ้างอิง" />
          </div>
          <select className="filter-select" aria-label="สถานะ" style={{ width: '100%' }} value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
            <option value="all">ทุกสถานะ</option>
            <option value="issued">รอขึ้นเงิน</option>
            <option value="cleared">ขึ้นเงินแล้ว</option>
            <option value="void">ยกเลิก</option>
          </select>
          <button className="btn primary rcv-tb-btn" onClick={doSearch}>ค้นหา</button>
          <button className="btn rcv-tb-btn" onClick={doReset}>รีเซ็ต</button>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1100 }}>
            <thead><tr>
              <th style={{ width: 100 }}>เลขที่เช็ค</th>
              <th className="center" style={{ width: 105 }}>วันที่จ่าย</th>
              <th style={{ minWidth: 220 }}>ผู้รับเงิน / รายละเอียด</th>
              <th style={{ width: 130 }}>ธนาคาร</th>
              <th className="right" style={{ width: 130 }}>จำนวนเงิน</th>
              <th className="center" style={{ width: 110 }}>สถานะ</th>
              <th className="center" style={{ width: 95 }}>สถานะพิมพ์</th>
              <th className="center" style={{ width: 260 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan="8" className="center muted" style={{ padding: '32px 12px' }}>ไม่พบข้อมูล</td></tr>}
              {filtered.map((p) => {
                const st = cpStatus(p);
                const live = p.status !== 'void' && p.status !== 'cleared';
                return (
                  <tr key={p.chequeNo + (p.createdAt || '') + p.status} className={p.status === 'void' ? 'iv-void-row' : ''}>
                    <td className="mono"><b>{p.chequeNo}</b>{p.reissueOf && <div className="muted" style={{ fontSize: 10 }}>แทน {p.reissueOf}</div>}</td>
                    <td className="center mono" style={{ fontSize: 12 }}>{fmt.date(p.date)}</td>
                    <td><div className="lt-row-name">{p.payee}</div><div className="lt-row-note muted">{[p.detail, p.ref].filter(Boolean).join(' · ') || '—'}</div></td>
                    <td><span style={{ fontSize: 12 }}>{p.bank || '—'}</span></td>
                    <td className="right mono"><b>{fmt.money(p.amount, 2)}</b></td>
                    <td className="center"><span className={window.chqChip ? window.chqChip(st.pill) : 'chip'}>{st.l}</span>
                      {p.clearDate && p.status === 'cleared' && <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>{fmt.date(p.clearDate)}</div>}
                      {p.status === 'void' && p.voidReason && <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>{p.voidReason}</div>}</td>
                    <td className="center">{p.status === 'void' ? <span className="muted">—</span> : p.printed ? <span className="chip success">พิมพ์แล้ว</span> : <span className="chip">ยังไม่พิมพ์</span>}</td>
                    <td className="center">
                      {p.status !== 'void' && (
                        <div className="ex-act-row">
                          <button className="btn sm ex-row-btn" onClick={() => window.ChequeReprintModal ? setPrintNos([p.chequeNo]) : onToast && onToast('กำลังพิมพ์เช็ค ' + p.chequeNo)}>
                            <Icon name="print" size={13} /> {p.printed ? 'พิมพ์ซ้ำ' : 'พิมพ์'}</button>
                          {live && <button className="btn sm ex-row-btn" title="Reconcile กับ Bank Statement" onClick={() => reconcile(p)}><Icon name="check" size={13} /> ขึ้นเงิน</button>}
                          {live && window.CiCancelAskModal && <button className="btn sm ex-row-btn del" onClick={() => setAsk({ mode: 'void', rec: p })}><Icon name="close" size={13} /> ยกเลิก</button>}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> เช็คจากหน้านี้อยู่ในทะเบียนเช็คกลาง — เห็นในเมนูสถานะเช็ค ยกเลิกเช็ค และพิมพ์เช็ค / พิมพ์ซ้ำ · ใช้ “ขึ้นเงิน” เมื่อจับคู่กับ Bank Statement แล้ว
      </div>

      {adding && <PayChequeModal onClose={() => setAdding(false)} onSave={handleSave} />}
      {ask && window.CiCancelAskModal && (
        <CpCancelChooser rec={ask.rec} mode={ask.mode} onMode={(m) => setAsk({ ...ask, mode: m })} onClose={() => setAsk(null)}
                         onOk={(reason, nw) => doCancel(ask.mode, ask.rec, reason, nw)} />
      )}
      {printNos && window.ChequeReprintModal && <window.ChequeReprintModal onToast={onToast} initialNos={printNos} onClose={() => { setPrintNos(null); setVer(v => v + 1); }} />}
    </div>
  );
}

// ยกเลิกจากหน้านี้: เลือกวิธี (ออกใหม่ / ยกเลิกทิ้ง) แล้วใช้ป๊อปอัปเดียวกับหน้ายกเลิกเช็ค
function CpCancelChooser({ rec, mode, onMode, onClose, onOk }) {
  const [picked, setPicked] = useState(false);
  if (picked) return <window.CiCancelAskModal key={mode} mode={mode} list={[rec]} onClose={onClose} onOk={onOk} />;
  const Opt = ({ m, icon, title, desc, tone }) => (
    <button type="button" className="btn" onClick={() => { onMode(m); setPicked(true); }}
            style={{ flex: 1, height: 'auto', padding: '12px 14px', flexDirection: 'column', alignItems: 'flex-start', gap: 4, textAlign: 'left', whiteSpace: 'normal',
                     ...(tone === 'danger' ? { borderColor: '#ffa39e' } : { borderColor: 'var(--primary)' }) }}>
      <b style={{ display: 'flex', alignItems: 'center', gap: 6, color: tone === 'danger' ? 'var(--danger, #cf1322)' : 'var(--primary-700, var(--primary))' }}><Icon name={icon} size={14} /> {title}</b>
      <span className="muted" style={{ fontSize: 11.5, fontWeight: 400 }}>{desc}</span>
    </button>
  );
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 520, maxWidth: '94vw' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="close" /></div>
          <div style={{ minWidth: 0 }}><h2>ยกเลิกเช็ค {rec.chequeNo}</h2>
            <div className="muted" style={{ fontSize: 11 }}>{rec.payee} · {fmt.money(rec.amount, 2)} บาท</div></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="ap-label" style={{ marginBottom: 8 }}>เลือกวิธียกเลิก</div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Opt m="reissue" icon="refresh" title="ยกเลิกเพื่อออกใหม่" desc="ใบนี้ใช้ไม่ได้ — ออกเช็คใบใหม่ทันที ยอดเดิม" />
            <Opt m="void" icon="close" title="ยกเลิกทิ้ง" desc="ไม่ออกใบใหม่" tone="danger" />
          </div>
        </div>
      </div>
    </>
  );
}

Object.assign(window, { ChequePayPage });
