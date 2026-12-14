// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › เอกสารและนำเข้า–ส่งออก — Export File ธนาคาร
//  รายการรอโอน ดึงจริงจากสมุดบัญชีเงินฝาก (ledger):
//    • ดอกเบี้ย  — จ่ายดอกเบี้ยเข้าบัญชีที่ตั้ง "รับ Int./Div. โดย โอนเข้าบัญชีธนาคาร" (หน้าแก้ไขบัญชี)
//    • ถอน     — ถอนเงิน ช่องทาง "โอนเข้าบัญชีธนาคาร" (หน้าถอนเงิน)
//    • ปิดบัญชี — ปิดบัญชี ช่องทางจ่าย "โอนเข้าบัญชีธนาคาร" (หน้าปิดบัญชี)
//  บัญชีธนาคารปลายทาง = บัญชีธนาคารของบัญชีเงินฝากนั้น · รายการที่อยู่ในไฟล์แล้วจะไม่กลับมารอโอนอีก
//  ขั้นตอน: สร้างไฟล์ → Export ไฟล์ (.txt) → อัปโหลดเข้าธนาคารแล้ว → บันทึกโอนสำเร็จ
// ════════════════════════════════════════════════════════════════════

const DBF_TYPES = ['KTB iPay Direct', 'SCB Business Net', 'BBL iCash', 'Krungsri Cash Connect'];
const DBF_KINDS = {
  interest: { purpose: 'โอนดอกเบี้ยเงินฝาก',       l: 'ดอกเบี้ยเงินฝาก' },
  withdraw: { purpose: 'โอนเงินถอนเข้าบัญชีสมาชิก', l: 'ถอนโอนเข้าบัญชี' },
  close:    { purpose: 'โอนเงินปิดบัญชี',          l: 'ปิดบัญชี' },
};
const DBF_KIND_OF_PURPOSE = (p) => Object.keys(DBF_KINDS).find(k => DBF_KINDS[k].purpose === p) || 'interest';
const dbfTotal = (items) => items.reduce((a, x) => a + (x.amount || 0), 0);
const dbfBank = (id) => (window.COOP_BANK_ACCOUNTS || []).find(x => x.id === id) || null;
const dbfBankName = (id) => { const b = dbfBank(id); return b ? b.bank : id; };
const dbfDigits = (s) => String(s || '').replace(/\D/g, '');
const dbfStatusPill = (s) => {
  const st = window.DEP_BANKFILE_STATUS[s] || window.DEP_BANKFILE_STATUS.draft;
  return <span className={"pill " + st.pill}>{st.l}</span>;
};
const DBF_ACT_W = 88;
const dbfThDate = (iso) => (iso ? fmt.date(iso) : '—');

// รายการยกมา (ก่อนเริ่มใช้ระบบ) — ผูกกับบัญชีเงินฝากจริง
const DBF_PENDING_SEED = [
  { srcId: 'BF-OPEN-01', kind: 'interest', date: '2026-06-12', accNo: '001-2-70013-8', ref: 'ยอดยกมา', amount: 10520.00 },
  { srcId: 'BF-OPEN-02', kind: 'withdraw', date: '2026-06-12', accNo: '001-2-57003-9', ref: 'ยอดยกมา', amount: 8400.00 },
  { srcId: 'BF-OPEN-03', kind: 'withdraw', date: '2026-06-13', accNo: '002-5-60112-3', ref: 'ยอดยกมา', amount: 2410.00 },
];

// ประวัติไฟล์โอน (ตัวอย่าง) — เก็บที่ dep_bank_files_v2
const DBF_FILES_SEED = (() => {
  const it = (name, accNo, bank, acctNo, amount, kind) => ({ name, accNo, bank, acctNo, amount, kind });
  return [
    { id: 'DBF-2569-0006', purpose: 'โอนดอกเบี้ยเงินฝาก', transferType: 'KTB iPay Direct', bankId: 'BA-01', transferDate: '2026-06-05',
      createdBy: 'จันทร์เพ็ญ มาลี', status: 'uploaded', exportedAt: '2026-06-05',
      items: [it('สมชาย ใจดี', '001-2-58241-0', 'ธ.กรุงไทย', '982-1-44021-7', 3120.40, 'interest'), it('วิภาวดี รังสิต', '002-5-60112-3', 'ธ.ออมสิน', '020-6-71188-2', 2150.15, 'interest')] },
    { id: 'DBF-2569-0005', purpose: 'โอนเงินถอนเข้าบัญชีสมาชิก', transferType: 'KTB iPay Direct', bankId: 'BA-01', transferDate: '2026-05-28',
      createdBy: 'จันทร์เพ็ญ มาลี', status: 'completed', exportedAt: '2026-05-28',
      items: [it('สมชาย ใจดี', '001-2-58241-0', 'ธ.กรุงไทย', '982-1-44021-7', 15000.00, 'withdraw')] },
    { id: 'DBF-2569-0004', purpose: 'โอนเงินปิดบัญชี', transferType: 'KTB iPay Direct', bankId: 'BA-01', transferDate: '2026-05-15',
      createdBy: 'ประภาส ทองสุข', status: 'completed', exportedAt: '2026-05-15',
      items: [it('ธีรพงษ์ มากมี', '001-2-57003-9', 'ธ.กสิกรไทย', '044-2-90017-5', 42350.75, 'close')] },
    { id: 'DBF-2569-0003', purpose: 'โอนเงินถอนเข้าบัญชีสมาชิก', transferType: 'KTB iPay Direct', bankId: 'BA-01', transferDate: '2026-04-30',
      createdBy: 'ประภาส ทองสุข', status: 'completed', exportedAt: '2026-04-30',
      items: [it('วิภาวดี รังสิต', '002-5-60112-3', 'ธ.ออมสิน', '020-6-71188-2', 5000.00, 'withdraw'), it('ธีรพงษ์ มากมี', '001-2-57003-9', 'ธ.กสิกรไทย', '044-2-90017-5', 3000.00, 'withdraw')] },
    { id: 'DBF-2569-0002', purpose: 'โอนดอกเบี้ยเงินฝาก', transferType: 'KTB iPay Direct', bankId: 'BA-01', transferDate: '2026-01-05',
      createdBy: 'จันทร์เพ็ญ มาลี', status: 'completed', exportedAt: '2026-01-05',
      items: [it('อรวรรณ แก้วมณี', '001-2-70013-8', 'ธ.กรุงไทย', '987-0-12345-6', 9840.00, 'interest')] },
  ];
})();
window.depBankFileLoad = function () {
  try { const s = localStorage.getItem('dep_bank_files_v2'); if (s) return JSON.parse(s); } catch (e) {}
  return JSON.parse(JSON.stringify(DBF_FILES_SEED));
};
window.depBankFileSave = function (l) { try { localStorage.setItem('dep_bank_files_v2', JSON.stringify(l)); } catch (e) {} };

// รายการรอโอนทั้งหมด (ยังไม่อยู่ในไฟล์ใด)
function dbfPendingAll(accounts, ledger, files) {
  const used = new Set();
  files.forEach(f => (f.items || []).forEach(i => i.srcId && used.add(i.srcId)));
  const accOf = (no) => accounts.find(a => a.accNo === no) || null;
  const mk = (srcId, kind, date, accNo, member, amount, ref, fromLedger) => {
    const a = accOf(accNo) || {};
    return { srcId, kind, date, accNo, member: member || a.member || '', name: a.name || accNo, bank: a.bank || '', acctNo: a.bankAcc || '', amount, ref, fromLedger };
  };
  const out = [];
  (ledger || []).forEach(t => {
    const a = accOf(t.accNo);
    let kind = null;
    if (t.type === 'interest' && a && a.intMethod === 'tobank') kind = 'interest';
    else if (t.type === 'withdraw' && t.channel === 'โอนเข้าบัญชีธนาคาร') kind = 'withdraw';
    else if (t.type === 'withdraw' && t.channel === 'ปิดบัญชี' && t.payMethod === 'transfer') kind = 'close';
    if (kind && (t.amount || 0) > 0) out.push(mk(t.id, kind, t.date, t.accNo, t.member, t.amount, t.ref || t.id, true));
  });
  DBF_PENDING_SEED.forEach(s => out.push(mk(s.srcId, s.kind, s.date, s.accNo, '', s.amount, s.ref, false)));
  return out.filter(p => !used.has(p.srcId)).sort((x, y) => String(x.date).localeCompare(String(y.date)));
}

// ช่องวันที่ แสดงแบบไทย (กดแล้วเปิดปฏิทินเดิมของเบราว์เซอร์)
function DbfDateInput({ value, onChange }) {
  return <ErpDate value={value} onChange={(v) => onChange(v)} className="cfg-input" />;
}

// ─── Export ไฟล์ .txt / พิมพ์รายงาน ────────────────────────────────────
function dbfExportTxt(f) {
  const b = dbfBank(f.bankId) || {};
  const ymd = String(f.transferDate || '').replace(/-/g, '');
  const total = dbfTotal(f.items).toFixed(2);
  const lines = [
    ['H', f.id, dbfDigits(b.accountNo), ymd, f.items.length, total, f.transferType].join('|'),
    ...f.items.map((it, i) => ['D', String(i + 1).padStart(4, '0'), it.bank, dbfDigits(it.acctNo), it.name, (it.amount || 0).toFixed(2), it.accNo || ''].join('|')),
    ['T', f.items.length, total].join('|'),
  ];
  const blob = new Blob(['﻿' + lines.join('\r\n') + '\r\n'], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = f.id + '.txt';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function dbfPrintReport(f) {
  const b = dbfBank(f.bankId) || {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const rows = f.items.map((it, i) => `<tr><td class="c">${i + 1}</td><td>${esc(it.name)}<div class="s">${esc(it.accNo || it.member || '')}</div></td><td>${esc(it.bank)}</td><td class="m">${esc(it.acctNo)}</td><td class="r m">${fmt.money(it.amount, 2)}</td></tr>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${f.id}</title><style>
    body{font-family:Sarabun,Tahoma,sans-serif;font-size:13px;margin:24px;color:#111}h1{font-size:16px;margin:0 0 2px;text-align:center}
    .sub{text-align:center;margin-bottom:14px}.kv{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px;margin-bottom:12px}
    table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:5px 6px;vertical-align:top}th{background:#eee}
    .c{text-align:center}.r{text-align:right}.m{font-family:monospace}.s{font-size:11px;color:#555}
    .sig{display:flex;justify-content:space-around;margin-top:48px;text-align:center}</style></head><body>
    <h1>${esc(window.COOP_NAME_FULL || 'สหกรณ์ออมทรัพย์')}</h1><div class="sub">รายงานประกอบการโอนเงินผ่านธนาคาร — ${esc(f.purpose)}</div>
    <div class="kv"><div>เลขที่ไฟล์: <b>${esc(f.id)}</b></div><div>วันที่โอน: <b>${esc(dbfThDate(f.transferDate))}</b></div>
    <div>ประเภทการโอน: ${esc(f.transferType)}</div><div>บัญชีต้นทาง: ${esc(b.bank || '')} ${esc(b.accountNo || '')}</div></div>
    <table><thead><tr><th style="width:40px">ลำดับ</th><th>ผู้รับเงิน</th><th>ธนาคาร</th><th>เลขบัญชี</th><th style="width:110px">จำนวนเงิน</th></tr></thead>
    <tbody>${rows}</tbody><tfoot><tr><td colspan="4" class="r"><b>รวม ${f.items.length} รายการ</b></td><td class="r m"><b>${fmt.money(dbfTotal(f.items), 2)}</b></td></tr></tfoot></table>
    <div class="sig"><div>ลงชื่อ ....................................<br>ผู้จัดทำ</div><div>ลงชื่อ ....................................<br>ผู้ตรวจสอบ</div><div>ลงชื่อ ....................................<br>ผู้อนุมัติ</div></div>
    </body></html>`;
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(fr);
  const d = fr.contentWindow.document; d.open(); d.write(html); d.close();
  setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} setTimeout(() => fr.remove(), 1500); }, 300);
}

// ─── โมดัลสร้างไฟล์โอน ────────────────────────────────────────────────
function DbfCreateModal({ pending, onClose, onCreate }) {
  const countOf = (k) => pending.filter(p => p.kind === k).length;
  const firstKind = Object.keys(DBF_KINDS).find(k => countOf(k) > 0) || 'interest';
  const [kind, setKind] = useState(firstKind);
  const [transferType, setTransferType] = useState(DBF_TYPES[0]);
  const [bankId, setBankId] = useState(window.COOP_BANK_ACCOUNTS[0].id);
  const [transferDate, setTransferDate] = useState(window.DEP_OPS_TODAY);
  const [ask, setAsk] = useState(false);
  const list = pending.filter(p => p.kind === kind);
  const okRow = (p) => !!dbfDigits(p.acctNo);
  const allOk = (l) => new Set(l.filter(okRow).map(p => p.srcId));
  const [picked, setPicked] = useState(() => allOk(pending.filter(p => p.kind === firstKind)));
  const pickKind = (k) => { setKind(k); setPicked(allOk(pending.filter(p => p.kind === k))); };

  const toggle = (p) => { if (!okRow(p)) return; setPicked(s => { const n = new Set(s); n.has(p.srcId) ? n.delete(p.srcId) : n.add(p.srcId); return n; }); };
  const sel = list.filter(p => picked.has(p.srcId));
  const noBank = list.filter(p => !okRow(p)).length;
  const b = dbfBank(bankId) || {};

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card gc-modal" style={{ width: 860, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="upload" /></div>
          <div style={{ minWidth: 0 }}><h2>สร้างไฟล์โอนธนาคาร (เงินฝาก)</h2>
            <div className="muted" style={{ fontSize: 11 }}>เลือกวัตถุประสงค์ ระบบจะแสดงเฉพาะรายการรอโอนของวัตถุประสงค์นั้น</div></div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflow: 'auto' }}>
          <div className="iv-form-grid c2">
            <IvField label="วัตถุประสงค์" required>
              <select className="cfg-input" value={kind} onChange={(e) => pickKind(e.target.value)}>
                {Object.keys(DBF_KINDS).map(k => <option key={k} value={k}>{DBF_KINDS[k].purpose} ({countOf(k)} รายการ)</option>)}
              </select>
            </IvField>
            <IvField label="ประเภทการโอน" required>
              <select className="cfg-input" value={transferType} onChange={(e) => setTransferType(e.target.value)}>
                {DBF_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </IvField>
            <IvField label="บัญชีต้นทาง (สหกรณ์)" required>
              <select className="cfg-input" value={bankId} onChange={(e) => setBankId(e.target.value)}>
                {window.COOP_BANK_ACCOUNTS.map(x => <option key={x.id} value={x.id}>{x.bank} · {x.accountNo}</option>)}
              </select>
            </IvField>
            <IvField label="วันที่โอน" required><ErpDate value={transferDate} onChange={(v) => ((e) => setTransferDate(e.target.value))({ target: { value: v } })} className="cfg-input mono" /></IvField>
          </div>

          <div className="toolbar" style={{ margin: '12px 0 6px' }}>
            <span style={{ fontWeight: 600, fontSize: 13 }}>รายการรอโอน</span>
            <span className="gc-count">{sel.length}/{list.length} เลือก</span>
            <span className="spacer" />
            <button className="btn ghost sm" onClick={() => setPicked(allOk(list))}>เลือกทั้งหมด</button>
            <button className="btn ghost sm" onClick={() => setPicked(new Set())}>ล้าง</button>
          </div>
          <div className="table-wrap">
            <table className="tbl" style={{ minWidth: 700 }}>
              <thead><tr><th style={{ width: 36 }} /><th>ผู้รับเงิน</th><th className="center" style={{ width: 100 }}>วันที่รายการ</th><th>ธนาคาร</th><th>เลขบัญชีปลายทาง</th><th className="right">จำนวนเงิน</th></tr></thead>
              <tbody>
                {list.length === 0 && <tr><td colSpan="6" className="empty-state">ไม่มีรายการรอโอนของวัตถุประสงค์นี้</td></tr>}
                {list.map(p => {
                  const ok = okRow(p);
                  return (
                    <tr key={p.srcId} className={picked.has(p.srcId) ? 'selected' : ''} style={{ cursor: ok ? 'pointer' : 'not-allowed', opacity: ok ? 1 : 0.75 }} onClick={() => toggle(p)}>
                      <td className="center"><input type="checkbox" className="ct-check" checked={picked.has(p.srcId)} disabled={!ok} readOnly /></td>
                      <td><div className="lt-row-name">{p.name}</div><div className="lt-row-note muted mono">{p.accNo}</div></td>
                      <td className="center" style={{ fontSize: 12 }}>{dbfThDate(p.date)}</td>
                      <td style={{ fontSize: 12 }}>{p.bank || '—'}</td>
                      <td>{ok ? <span className="mono">{p.acctNo}</span> : <span style={{ color: 'var(--danger)', fontSize: 12 }}>ยังไม่มีบัญชีธนาคาร — ระบุที่หน้าแก้ไขบัญชี</span>}</td>
                      <td className="right mono">{fmt.money(p.amount, 2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {noBank > 0 && <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 6 }}><Icon name="info" size={12} /> {noBank} รายการยังไม่มีบัญชีธนาคารปลายทาง จึงเลือกไม่ได้</div>}
          <div className="iv-net-box" style={{ marginTop: 12 }}>
            <div className="iv-net-row"><span>จำนวนรายการที่เลือก</span><span className="mono">{sel.length} รายการ</span></div>
            <div className="iv-net-row strong" style={{ borderTop: '1px solid var(--divider)', paddingTop: 6 }}><span>ยอดโอนรวม</span><span className="mono"><b>{fmt.money(dbfTotal(sel), 2)}</b></span></div>
          </div>
        </div>
        <div className="bp-save-bar" style={{ borderTop: '1px solid var(--divider)' }}>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>ยกเลิก</button>
          <button className="btn primary" disabled={sel.length === 0} onClick={() => setAsk(true)}>
            <Icon name="download" /> สร้างไฟล์โอน {sel.length} รายการ
          </button>
        </div>
      </div>
      {ask && (
        <DepConfirmModal title="ยืนยันสร้างไฟล์โอน"
          lines={[['วัตถุประสงค์', DBF_KINDS[kind].purpose], ['ประเภทการโอน', transferType], ['บัญชีต้นทาง', (b.bank || '') + ' · ' + (b.accountNo || '')],
                  ['วันที่โอน', dbfThDate(transferDate)], ['จำนวนรายการ', sel.length + ' รายการ'], ['ยอดโอนรวม', fmt.money(dbfTotal(sel), 2) + ' บาท']]}
          okLabel="สร้างไฟล์โอน" onClose={() => setAsk(false)}
          onOk={() => { setAsk(false); onCreate({ purpose: DBF_KINDS[kind].purpose, transferType, bankId, transferDate,
            items: sel.map(p => ({ srcId: p.srcId, kind: p.kind, fromLedger: p.fromLedger, name: p.name, member: p.member, accNo: p.accNo, bank: p.bank, acctNo: p.acctNo, amount: p.amount, date: p.date })) }); }} />
      )}
    </>
  );
}

function DepBankFilePage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [files, setFiles] = useState(window.depBankFileLoad);
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [ask, setAsk] = useState(null); // 'uploaded' | 'completed'

  const pending = React.useMemo(() => dbfPendingAll(window.depTxnLoadAccounts(), window.depTxnLoadLedger(), files), [files, openId]);

  const persist = (next) => { setFiles(next); window.depBankFileSave(next); };
  const openFile = files.find(f => f.id === openId);
  window.useEbHist && window.useEbHist({ doc: openFile ? openFile.id : '', label: openFile ? openFile.id + ' · ' + (openFile.purpose || '') : '', t: 'ประวัติไฟล์โอนธนาคาร', ds: [[1, '15:45', 'create', '@', 'สร้างไฟล์โอน'], [1, '15:50', 'export', '@', 'Export Bank File']] });

  const handleCreate = (data) => {
    const n = files.reduce((m, f) => Math.max(m, parseInt(String(f.id).slice(-4), 10) || 0), 6) + 1;
    const rec = { id: 'DBF-2569-' + String(n).padStart(4, '0'), ...data, createdBy: window.DEP_OPS_USER, createdAt: window.DEP_OPS_TODAY, status: 'generated', exportedAt: '' };
    persist([rec, ...files]);
    audit.log({ action: 'create', module: 'เงินฝาก — Export File ธนาคาร', target: rec.id,
      summary: `สร้างไฟล์โอน ${rec.items.length} รายการ ยอดรวม ${fmt.money(dbfTotal(rec.items), 2)} บาท (${rec.purpose})`,
      changes: [{ field: 'ยอดโอนรวม', before: '—', after: fmt.money(dbfTotal(rec.items), 2) }] });
    setCreating(false); setOpenId(rec.id);
    window.depSuccess && window.depSuccess({ title: 'สร้างไฟล์โอนเรียบร้อยแล้ว', desc: `ไฟล์ ${rec.id} · ${rec.items.length} รายการ · ${fmt.money(dbfTotal(rec.items), 2)} บาท`,
      next: 'ขั้นต่อไป: กด "Export Bank File" แล้วนำไฟล์ไปอัปโหลดที่ระบบธนาคาร' });
  };
  const doExport = (f) => {
    dbfExportTxt(f);
    persist(files.map(x => x.id === f.id ? { ...x, exportedAt: window.DEP_OPS_TODAY } : x));
    onToast && onToast(`Export ไฟล์ ${f.id}.txt แล้ว — นำไฟล์ไปอัปโหลดที่ระบบธนาคาร`);
  };
  const doStatus = (f, status) => {
    setAsk(null);
    if (status === 'completed') {
      // ดอกเบี้ยที่จ่ายเข้าบัญชีเงินฝากไว้ → โอนออกไปบัญชีธนาคาร = ตัดยอดออกจากบัญชีเงินฝาก
      const xfer = f.items.filter(i => i.kind === 'interest' && i.fromLedger);
      if (xfer.length) {
        let accs = window.depTxnLoadAccounts(); const add = [];
        xfer.forEach(i => {
          const idx = accs.findIndex(a => a.accNo === i.accNo && a.status !== 'closed');
          if (idx < 0) return;
          const nb = Math.round((accs[idx].balance - i.amount) * 100) / 100;
          accs = accs.map((a, j) => j === idx ? { ...a, balance: nb } : a);
          add.push({ id: window.depTxnNextId(), date: window.DEP_OPS_TODAY, accNo: i.accNo, member: i.member, type: 'withdraw',
            channel: 'โอนดอกเบี้ยเข้าบัญชีธนาคาร', amount: i.amount, balance: nb, ref: f.id, by: window.DEP_OPS_USER });
        });
        window.depTxnSaveAccounts(accs); window.depTxnSaveLedger([...add, ...window.depTxnLoadLedger()]);
      }
    }
    persist(files.map(x => x.id === f.id ? { ...x, status, [status + 'At']: window.DEP_OPS_TODAY } : x));
    audit.log({ action: 'update', module: 'เงินฝาก — Export File ธนาคาร', target: f.id,
      summary: status === 'completed' ? `บันทึกโอนสำเร็จ ${f.items.length} รายการ ${fmt.money(dbfTotal(f.items), 2)} บาท` : 'บันทึกอัปโหลดไฟล์เข้าธนาคารแล้ว',
      changes: [{ field: 'สถานะ', before: window.DEP_BANKFILE_STATUS[f.status].l, after: window.DEP_BANKFILE_STATUS[status].l }] });
    window.depSuccess && window.depSuccess(status === 'completed'
      ? { title: 'บันทึกโอนสำเร็จเรียบร้อยแล้ว', desc: `ไฟล์ ${f.id} · ${f.items.length} รายการ · ${fmt.money(dbfTotal(f.items), 2)} บาท` }
      : { title: 'บันทึกอัปโหลดเรียบร้อยแล้ว', desc: `ไฟล์ ${f.id} อยู่ระหว่างธนาคารดำเนินการโอน`, next: 'เมื่อธนาคารโอนเสร็จ กด "บันทึกโอนสำเร็จ"' });
  };

  if (openFile) {
    const f = openFile;
    const step = f.status === 'completed' ? 'เสร็จสิ้น' : f.status === 'uploaded' ? 'รอธนาคารโอน → บันทึกโอนสำเร็จ' : f.exportedAt ? 'อัปโหลดไฟล์เข้าธนาคาร' : 'Export ไฟล์';
    const b = dbfBank(f.bankId) || {};
    return (
      <div data-screen-label="หน้ารายละเอียดไฟล์โอนเงินฝาก">
        <div className="page-actions">
          <button className="btn sm" data-keep-top="" onClick={() => setOpenId(null)}><Icon name="chevLeft" /> กลับสู่รายการ</button>
          <span className="spacer" />
          <button className="btn sm" data-keep-top="" onClick={() => dbfPrintReport(f)}><Icon name="print" /> พิมพ์รายงาน</button>
          <button className={'btn sm' + (f.status === 'generated' && !f.exportedAt ? ' primary' : '')} data-keep-top="" onClick={() => doExport(f)}><Icon name="download" /> Export Bank File</button>
          {f.status === 'generated' && (
            <button className={'btn sm' + (f.exportedAt ? ' primary' : '')} data-keep-top="" disabled={!f.exportedAt} title={f.exportedAt ? '' : 'ต้อง Export ไฟล์ก่อน'} onClick={() => setAsk('uploaded')}><Icon name="upload" /> อัปโหลดเข้าธนาคารแล้ว</button>
          )}
          {f.status === 'uploaded' && (
            <button className="btn primary sm" data-keep-top="" onClick={() => setAsk('completed')}><Icon name="check" /> บันทึกโอนสำเร็จ</button>
          )}
        </div>
        <div className="search-card lt-head-card">
          <div className="lt-head-main">
            <div className="lt-head-ico"><Icon name="upload" size={20} /></div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <h1 className="lt-head-title">ไฟล์โอน <span className="mono">{f.id}</span> {dbfStatusPill(f.status)}</h1>
              <div className="lt-head-meta"><span>{f.purpose}</span><span className="dot" /><span>{f.transferType}</span><span className="dot" /><span>ต้นทาง {b.bank || f.bankId} {b.accountNo || ''}</span><span className="dot" /><span>วันที่โอน {dbfThDate(f.transferDate)}</span></div>
            </div>
          </div>
        </div>
        <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <IvStat label="ยอดโอนรวม" value={'฿ ' + fmt.money(dbfTotal(f.items), 2)} accent />
          <IvStat label="จำนวนรายการ" value={f.items.length + ' รายการ'} />
          <IvStat label="ขั้นตอนถัดไป" value={step} sub={f.exportedAt ? 'Export ไฟล์ล่าสุด ' + dbfThDate(f.exportedAt) : 'ยังไม่ได้ Export ไฟล์'} tone={f.status === 'completed' ? 'success' : 'warning'} />
        </div>
        <div className="search-card" style={{ padding: 0, overflow: 'hidden', marginTop: 12 }}>
          <div className="table-wrap" style={{ margin: '12px 16px 16px', overflowX: 'auto' }}>
            <table className="tbl" style={{ minWidth: 720 }}>
              <thead><tr><th className="center" style={{ width: 56 }}>ลำดับ</th><th>ผู้รับเงิน</th><th>ธนาคาร</th><th>เลขบัญชีปลายทาง</th><th className="right">จำนวนเงิน</th></tr></thead>
              <tbody>
                {f.items.map((it, i) => (
                  <tr key={i}>
                    <td className="center muted">{i + 1}</td>
                    <td><div className="lt-row-name">{it.name}</div><div className="lt-row-note muted mono">{it.accNo || it.member}</div></td>
                    <td style={{ fontSize: 12 }}>{it.bank}</td>
                    <td className="mono">{it.acctNo}</td>
                    <td className="right mono">{fmt.money(it.amount, 2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan="4" className="right">รวมทั้งสิ้น</td><td className="right mono"><b>{fmt.money(dbfTotal(f.items), 2)}</b></td></tr></tfoot>
            </table>
          </div>
        </div>
        {ask && (
          <DepConfirmModal title={ask === 'completed' ? 'ยืนยันบันทึกโอนสำเร็จ' : 'ยืนยันอัปโหลดไฟล์เข้าธนาคารแล้ว'}
            lines={[['เลขที่ไฟล์', f.id], ['วัตถุประสงค์', f.purpose], ['วันที่โอน', dbfThDate(f.transferDate)], ['จำนวนรายการ', f.items.length + ' รายการ'], ['ยอดโอนรวม', fmt.money(dbfTotal(f.items), 2) + ' บาท']]}
            okLabel={ask === 'completed' ? 'บันทึกโอนสำเร็จ' : 'ยืนยัน'} onClose={() => setAsk(null)} onOk={() => doStatus(f, ask)} />
        )}
      </div>
    );
  }

  const pendingTotal = dbfTotal(pending);
  return (
    <div data-screen-label="หน้า Export File ธนาคารเงินฝาก">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Export File ธนาคาร</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>สร้างไฟล์โอนเงินดอกเบี้ย/เงินถอน/เงินปิดบัญชี เข้าบัญชีธนาคารสมาชิก และ Export เข้าระบบ Direct Credit ของธนาคาร</div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" data-keep-top="" disabled={pending.length === 0} onClick={() => setCreating(true)}><Icon name="plus" /> สร้างไฟล์โอนใหม่</button>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
        <IvStat label="รายการรอโอน" value={pending.length + ' รายการ'} sub={'฿ ' + fmt.money(pendingTotal, 2)} accent />
        <IvStat label="ไฟล์โอนทั้งหมด" value={files.length + ' ไฟล์'} sub={files.filter(f => f.status === 'completed').length + ' โอนสำเร็จ'} />
        <IvStat label="รอดำเนินการ" value={files.filter(f => f.status === 'generated' || f.status === 'uploaded').length + ' ไฟล์'} sub="สร้างไฟล์แล้ว / อัปโหลดแล้ว" tone="warning" />
      </div>

      <div className="search-card" style={{ padding: 0, overflow: 'hidden', marginTop: 12 }}>
        <div className="table-wrap" style={{ margin: '12px 16px 16px', overflowX: 'auto' }}>
          <table className="tbl" style={{ minWidth: 1000 }}>
            <thead><tr>
              <th style={{ width: 130 }}>เลขที่ไฟล์</th><th style={{ minWidth: 170 }}>วัตถุประสงค์</th><th>ประเภทการโอน</th>
              <th className="center" style={{ width: 110 }}>วันที่โอน</th><th className="center" style={{ width: 70 }}>รายการ</th>
              <th className="right" style={{ width: 130 }}>ยอดโอนรวม</th><th className="center" style={{ width: 110 }}>สถานะ</th>
              <th className="center" style={{ width: 120 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {files.length === 0 && <tr><td colSpan="8" className="empty-state">ยังไม่มีไฟล์โอน</td></tr>}
              {files.map(f => (
                <tr key={f.id}>
                  <td className="mono">{f.id}</td>
                  <td><div className="lt-row-name">{f.purpose}</div><div className="lt-row-note muted">ต้นทาง: {dbfBankName(f.bankId)}</div></td>
                  <td style={{ fontSize: 12 }}>{f.transferType}</td>
                  <td className="center" style={{ fontSize: 12 }}>{dbfThDate(f.transferDate)}</td>
                  <td className="center mono">{f.items.length}</td>
                  <td className="right mono"><b>{fmt.money(dbfTotal(f.items), 2)}</b></td>
                  <td className="center">{dbfStatusPill(f.status)}</td>
                  <td className="center">
                    <button className="btn sm ex-row-btn fb-act-btn" style={{ justifyContent: 'center' }} onClick={() => setOpenId(f.id)}>
                      <Icon name="eye" size={13} /> {f.status === 'completed' ? 'ดู' : 'ตรวจสอบ'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> รายการรอโอนมาจาก: จ่ายดอกเบี้ย (บัญชีที่รับดอกเบี้ยโดยโอนเข้าบัญชีธนาคาร) · ถอนเงินช่องทางโอนเข้าบัญชีธนาคาร · ปิดบัญชีที่จ่ายโดยโอนเข้าบัญชีธนาคาร</div>

      {creating && <DbfCreateModal pending={pending} onClose={() => setCreating(false)} onCreate={handleCreate} />}
    </div>
  );
}

Object.assign(window, { DepBankFilePage });
