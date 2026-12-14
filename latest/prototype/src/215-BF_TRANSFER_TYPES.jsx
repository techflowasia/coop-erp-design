// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › รับ–จ่ายเงิน — สร้างไฟล์โอนธนาคาร
//  ดึงรายการรอโอน → ตรวจเลขบัญชี → จัดกลุ่มตามรหัสคู่บัญชี →
//  Export Bank File → พิมพ์รายงาน → บันทึกสถานะโอน สำเร็จ/ไม่สำเร็จ
// ════════════════════════════════════════════════════════════════════

const BF_TRANSFER_TYPES = ['KTB iPay Direct', 'SCB Business Net', 'BBL iCash', 'Krungsri Cash Connect'];
const bfTotal = (items) => items.reduce((a, x) => a + (x.amount || 0), 0);
const bfValidAcct = (no) => /^\d{10,12}$/.test(String(no || '').replace(/-/g, ''));
// ชื่อกลุ่มรหัสคู่บัญชีภาษาไทย
const BF_CO_LABEL = { SHARE: 'คืนค่าหุ้น', LOAN: 'จ่ายเงินกู้', DIVIDEND: 'เงินปันผล', WELFARE: 'สวัสดิการ', DEPOSIT: 'เงินฝาก', REFUND: 'คืนเงิน' };
const bfCo = (c) => (BF_CO_LABEL[c] ? BF_CO_LABEL[c] + ' (' + c + ')' : c);
// บัญชีต้นทาง — ทะเบียนชุดเดียวกับเมนู "รายการธนาคาร" (สถานะใช้งาน)
const bfSrcAccts = () => {
  let l = [];
  try { l = typeof window.baLoad === 'function' ? window.baLoad() : JSON.parse(localStorage.getItem('coop.bankAccounts.v1') || '[]'); } catch (e) {}
  return (l || []).filter(a => a.status === 'ใช้งาน');
};
const bfBankName = (a) => a.bankName || (window.baBankName ? window.baBankName(a.bankCode) : '') || '—';
const bfSrcLabel = (bankId) => {
  const a = bfSrcAccts().find(x => x.id === bankId);
  if (a) return bfBankName(a) + ' · ' + a.acctNo;
  const c = (window.COOP_BANK_ACCOUNTS || []).find(x => x.id === bankId);
  if (!c) return '—';
  // ไฟล์ตัวอย่างเดิม (BA-xx) — จับคู่กับบัญชีในทะเบียนตามชื่อธนาคาร
  const core = String(c.bank || '').replace(/^ธนาคาร|^ธ\.\s*/, '').trim();
  const m = bfSrcAccts().find(x => core && bfBankName(x).includes(core));
  return m ? bfBankName(m) + ' · ' + m.acctNo : c.bank + ' · ' + c.accountNo;
};
// หัวหน้าแบบติดด้านบนตอนเลื่อน (เหมือนเมนูธนาณัติ)
const bfSticky = (el) => {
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
const bfAsk = (o) => { if (window.depAskConfirm) window.depAskConfirm(o); else o.onOk(); };
const bfDS = () => window.DaySession || null;
const bfToday = () => { const d = bfDS(); if (d && d.todayISO) return d.todayISO(); const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const bfUser = () => (window.depOpsUser ? window.depOpsUser() : (typeof IV_USER !== 'undefined' ? IV_USER : 'เจ้าหน้าที่'));
const bfDigits = (x) => String(x || '').replace(/\D/g, '');
// บัญชีต้นทางในทะเบียน (รองรับไฟล์ตัวอย่างเดิมที่อ้าง BA-xx)
const bfSrcResolve = (bankId) => {
  const list = bfSrcAccts();
  const a = list.find(x => x.id === bankId);
  if (a) return a;
  const c = (window.COOP_BANK_ACCOUNTS || []).find(x => x.id === bankId);
  if (!c) return null;
  const core = String(c.bank || '').replace(/^ธนาคาร|^ธ\.\s*/, '').trim();
  return list.find(x => core && bfBankName(x).includes(core)) || null;
};

// รายการรอโอน = รายการตั้งต้น − รายการที่อยู่ในไฟล์ที่ยังไม่ล้มเหลว (ไฟล์ที่โอนไม่สำเร็จ → รายการกลับมารอโอน)
const bfPending = (files) => {
  const used = new Set();
  (files || []).forEach(f => { if (f.status !== 'failed') (f.items || []).forEach(i => i.srcId && used.add(i.srcId)); });
  return (window.BANK_PENDING_SEED || []).filter(p => !used.has(p.id));
};

// Export ไฟล์ .txt (Header / Detail / Trailer) ตามประเภทการโอน
const bfExportTxt = (f) => {
  const a = bfSrcResolve(f.bankId) || {};
  const ymd = String(f.transferDate || '').replace(/-/g, '');
  const total = bfTotal(f.items).toFixed(2);
  const lines = [
    ['H', f.id, f.transferType, bfDigits(a.acctNo), ymd, f.items.length, total].join('|'),
    ...f.items.map((it, i) => ['D', String(i + 1).padStart(4, '0'), it.bank, bfDigits(it.acctNo), it.name, (it.amount || 0).toFixed(2), it.coCode || ''].join('|')),
    ['T', f.items.length, total].join('|'),
  ];
  const blob = new Blob(['﻿' + lines.join('\r\n') + '\r\n'], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const el = document.createElement('a'); el.href = url; el.download = f.id + '.txt';
  document.body.appendChild(el); el.click(); el.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

// พิมพ์รายงานประกอบการโอน (แยกตามรหัสคู่บัญชี)
const bfPrintReport = (f) => {
  const a = bfSrcResolve(f.bankId) || {};
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const groups = {};
  f.items.forEach(it => { (groups[it.coCode] = groups[it.coCode] || []).push(it); });
  let n = 0;
  const body = Object.keys(groups).map(co => {
    const rows = groups[co].map(it => `<tr><td class="c">${++n}</td><td>${esc(it.name)}</td><td>${esc(it.bank)}</td><td class="m">${esc(it.acctNo)}</td><td class="r m">${fmt.money(it.amount, 2)}</td></tr>`).join('');
    return `<tr class="g"><td colspan="5">${esc(bfCo(co))}</td></tr>${rows}<tr class="st"><td colspan="4" class="r">รวม${esc(BF_CO_LABEL[co] || co)} ${groups[co].length} รายการ</td><td class="r m">${fmt.money(bfTotal(groups[co]), 2)}</td></tr>`;
  }).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(f.id)}</title><style>
    body{font-family:Sarabun,Tahoma,sans-serif;font-size:13px;margin:24px;color:#111}h1{font-size:16px;margin:0 0 2px;text-align:center}
    .sub{text-align:center;margin-bottom:14px}.kv{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px;margin-bottom:12px}
    table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:5px 6px;vertical-align:top}th{background:#eee}
    .c{text-align:center}.r{text-align:right}.m{font-family:monospace}.g td{background:#f5f5f5;font-weight:600}.st td{font-weight:600}
    .sig{display:flex;justify-content:space-around;margin-top:48px;text-align:center}</style></head><body>
    <h1>${esc(window.COOP_NAME_FULL || 'สหกรณ์ออมทรัพย์การสื่อสารแห่งประเทศไทย จำกัด')}</h1><div class="sub">รายงานประกอบการโอนเงินผ่านธนาคาร</div>
    <div class="kv"><div>เลขที่ไฟล์: <b>${esc(f.id)}</b></div><div>วันที่โอน: <b>${esc(fmt.date(f.transferDate))}</b></div>
    <div>ประเภทการโอน: ${esc(f.transferType)}</div><div>บัญชีต้นทาง: ${esc(a.acctNo ? bfBankName(a) + ' ' + a.acctNo : bfSrcLabel(f.bankId))}</div></div>
    <table><thead><tr><th style="width:40px">ลำดับ</th><th>ผู้รับเงิน</th><th>ธนาคาร</th><th>เลขบัญชี</th><th style="width:110px">จำนวนเงิน</th></tr></thead>
    <tbody>${body}</tbody><tfoot><tr><td colspan="4" class="r"><b>รวมทั้งสิ้น ${f.items.length} รายการ</b></td><td class="r m"><b>${fmt.money(bfTotal(f.items), 2)}</b></td></tr></tfoot></table>
    <div class="sig"><div>ลงชื่อ ....................................<br>ผู้จัดทำ</div><div>ลงชื่อ ....................................<br>ผู้ตรวจสอบ</div><div>ลงชื่อ ....................................<br>ผู้อนุมัติ</div></div>
    </body></html>`;
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(fr);
  const d = fr.contentWindow.document; d.open(); d.write(html); d.close();
  setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} setTimeout(() => fr.remove(), 1500); }, 300);
};

// โอนสำเร็จ → หักยอดบัญชีต้นทาง + บันทึกรายการ "โอนเงินออก" ในเมนูบันทึกทำรายการธนาคาร
const bfPostToBank = (f) => {
  const a = bfSrcResolve(f.bankId);
  if (!a) return null;
  const iso = bfToday(), total = bfTotal(f.items);
  const note = 'โอนตามไฟล์ ' + f.id + ' (' + f.items.length + ' รายการ)';
  let after = Math.round(((Number(a.coopBal) || 0) - total) * 100) / 100;
  if (typeof btApplyToAcct === 'function') btApplyToAcct(a.id, -total, note, iso);
  else {
    try {
      const all = (typeof window.baLoad === 'function' ? window.baLoad() : []).map(x => x.id !== a.id ? x : { ...x, coopBal: after, bankBal: Math.round(((Number(x.bankBal) || 0) - total) * 100) / 100, lastTxn: note, lastDate: iso });
      localStorage.setItem('coop.bankAccounts.v1', JSON.stringify(all));
    } catch (e) {}
  }
  let log = [];
  try { log = typeof btLogLoad === 'function' ? btLogLoad() : (JSON.parse(localStorage.getItem('coop.bankTxnLog.v2')) || []); } catch (e) {}
  const no = typeof btNextNo === 'function' ? btNextNo(log, iso) : 'BT-' + f.id;
  const [y, m, d] = iso.split('-');
  const t = new Date();
  const entry = { no, iso, date: `${d}/${m}/${Number(y) + 543}`, time: `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`,
    kind: 'โอนเงินออก', acctId: a.id, acctNo: a.acctNo, bank: bfBankName(a), amt: -total, after, note, by: bfUser(), branch: 'สำนักงานใหญ่', ref: f.id };
  try { localStorage.setItem('coop.bankTxnLog.v2', JSON.stringify([entry, ...log].slice(0, 300))); } catch (e) {}
  return { no, acctNo: a.acctNo, after };
};

// ─── รายละเอียดไฟล์โอน ───────────────────────────────────────────────
function BankFileDetail({ file, onBack, onUpdate, onExport, onToast }) {
  window.useEbHist && window.useEbHist({ doc: file ? file.id : '', label: file ? file.id : '', t: 'ประวัติไฟล์โอนธนาคาร', m: ['การเงิน — ไฟล์โอนธนาคาร', 'การเงินการลงทุน — ไฟล์โอนธนาคาร'], ds: [[1, '15:45', 'create', '@', 'สร้างไฟล์โอน']] });
  const groups = {};
  file.items.forEach(it => { (groups[it.coCode] = groups[it.coCode] || []).push(it); });
  const st = window.BANK_FILE_STATUS[file.status];
  const src = bfSrcResolve(file.bankId);
  const exported = !!file.exportedAt;
  const STEP = {
    uploaded: { title: 'ยืนยันอัปโหลดไฟล์เข้าธนาคารแล้ว', ok: 'ยืนยัน' },
    completed: { title: 'ยืนยันบันทึกโอนสำเร็จ', ok: 'บันทึกโอนสำเร็จ' },
    failed: { title: 'ยืนยันบันทึกโอนไม่สำเร็จ', ok: 'บันทึกโอนไม่สำเร็จ', tone: 'danger' },
  };
  const ask = (to) => bfAsk({
    title: STEP[to].title, okLabel: STEP[to].ok, tone: STEP[to].tone,
    lines: [['ไฟล์โอน', file.id], ['จำนวนรายการ', file.items.length + ' รายการ'],
      ['สถานะเดิม', st.l], ['สถานะใหม่', window.BANK_FILE_STATUS[to].l],
      ...(to === 'completed' && src ? [['หักบัญชีต้นทาง', bfBankName(src).replace(' จำกัด (มหาชน)', '') + ' ' + src.acctNo], ['คงเหลือหลังโอน', fmt.money((Number(src.coopBal) || 0) - bfTotal(file.items), 2) + ' บาท']] : []),
      ...(to === 'failed' ? [['ผล', 'รายการในไฟล์จะกลับไปรอโอน']] : []),
      ['ยอดโอนรวม', fmt.money(bfTotal(file.items), 2) + ' บาท']],
    onOk: () => onUpdate(file.id, to),
  });

  return (
    <div data-screen-label="หน้ารายละเอียดไฟล์โอนธนาคาร">
      <div className="page-actions dep-open-sticky" ref={bfSticky} style={{ flexWrap: 'wrap' }}>
        <button className="btn sm lrq-back" data-keep-top="" style={{ marginTop: 0 }} title="กลับสู่รายการ" aria-label="กลับสู่รายการ" onClick={onBack}><Icon name="chevLeft" /></button>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ไฟล์โอนธนาคาร <span className="mono">{file.id}</span></h1>
        <span className={'pill ' + st.pill}>{st.l}</span>
        <span className="spacer" />
        <div className="dep-open-toolbar" style={{ display: 'flex', gap: 8, flexWrap: 'nowrap', justifyContent: 'flex-end', flex: 'none' }}>
          <button className="btn sm" data-keep-top="" onClick={() => bfPrintReport(file)}><Icon name="print" size={14} /> พิมพ์รายงาน</button>
          <button className={'btn sm' + (file.status === 'generated' && !exported ? ' primary' : '')} data-keep-top="" onClick={() => onExport(file)}><Icon name="download" size={14} /> Export Bank File</button>
          {file.status === 'generated' && (
            <button className={'btn sm' + (exported ? ' primary' : '')} data-keep-top="" disabled={!exported} title={exported ? '' : 'ต้อง Export ไฟล์ก่อน'} onClick={() => ask('uploaded')}><Icon name="upload" size={14} /> อัปโหลดเข้าธนาคารแล้ว</button>
          )}
          {file.status === 'uploaded' && <button className="btn sm danger" data-keep-top="" onClick={() => ask('failed')}><Icon name="close" size={14} /> โอนไม่สำเร็จ</button>}
          {file.status === 'uploaded' && <button className="btn primary sm" data-keep-top="" onClick={() => ask('completed')}><Icon name="check" size={14} /> บันทึกโอนสำเร็จ</button>}
        </div>
        <div className="muted" style={{ flexBasis: '100%', fontSize: 12, marginTop: -2, paddingLeft: 42 }}>
          {file.transferType} · ปลายทาง: {file.destBankScope} · วันที่โอน {fmt.date(file.transferDate)} · โดย {file.createdBy}
          {file.exportedAt ? ' · Export แล้ว ' + fmt.date(file.exportedAt) : ' · ยังไม่ได้ Export'}
          {file.bankTxnNo ? ' · ตัดบัญชีตามใบรายการ ' + file.bankTxnNo : ''}
        </div>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
        <IvStat label="ยอดโอนรวม" value={'฿ ' + fmt.money(bfTotal(file.items), 2)} sub={file.items.length + ' รายการ'} accent />
        <IvStat label="จำนวนรหัสคู่บัญชี" value={Object.keys(groups).length + ' กลุ่ม'} />
        <IvStat label="บัญชีต้นทาง" value={bfSrcLabel(file.bankId).replace(' จำกัด (มหาชน)', '').replace('ธนาคาร', 'ธ.')} sub={file.transferType} />
      </div>

      {Object.keys(groups).map(co => (
        <div key={co} style={{ marginTop: 12 }}><IvSection icon="wallet" title={'รหัสคู่บัญชี: ' + bfCo(co)} count={groups[co].length + ' รายการ'}>
          <div className="table-wrap" style={{ marginTop: 4 }}>
            <table className="tbl" style={{ minWidth: 640 }}>
              <thead><tr><th>ผู้รับเงิน</th><th>ธนาคาร</th><th className="mono">เลขบัญชี</th><th className="right">จำนวนเงิน</th><th className="center">ตรวจสอบ</th></tr></thead>
              <tbody>
                {groups[co].map((it, i) => (
                  <tr key={i}>
                    <td>{it.name}</td>
                    <td><span style={{ fontSize: 12 }}>{it.bank}</span></td>
                    <td className="mono">{it.acctNo}</td>
                    <td className="right mono">{fmt.money(it.amount, 2)}</td>
                    <td className="center">{bfValidAcct(it.acctNo) ? <span className="pill ok">ถูกต้อง</span> : <span className="pill bad">เลขบัญชีผิด</span>}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan="3" className="right">รวม{BF_CO_LABEL[co] || ('กลุ่ม ' + co)}</td><td className="right mono"><b>{fmt.money(bfTotal(groups[co]), 2)}</b></td><td /></tr></tfoot>
            </table>
          </div>
        </IvSection></div>
      ))}

    </div>
  );
}

// ─── โมดัลสร้างไฟล์โอน ────────────────────────────────────────────────
function CreateBankFileModal({ pending, onClose, onCreate }) {
  const [transferType, setTransferType] = useState(BF_TRANSFER_TYPES[0]);
  const srcAccts = bfSrcAccts();
  const [bankId, setBankId] = useState(srcAccts[0] ? srcAccts[0].id : (window.COOP_BANK_ACCOUNTS[0] || {}).id);
  const [transferDate, setTransferDate] = useState(ivToday());
  const [picked, setPicked] = useState(() => new Set(pending.filter(p => bfValidAcct(p.acctNo)).map(p => p.id)));

  const toggle = (id) => setPicked(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const selItems = pending.filter(p => picked.has(p.id));
  const invalid = selItems.filter(p => !bfValidAcct(p.acctNo)).length;
  const TDF = window.ThaiDateField;

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card gc-modal" style={{ width: 820, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="upload" /></div>
          <div style={{ minWidth: 0 }}><h2>สร้างไฟล์โอนธนาคาร</h2>
            <div className="muted" style={{ fontSize: 11 }}>ดึงรายการรอโอน เลือกประเภท และจัดกลุ่มตามรหัสคู่บัญชี</div></div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflow: 'auto' }}>
          <div className="iv-form-grid c3">
            <IvField label="ประเภทการโอน" required>
              <select className="cfg-input" value={transferType} onChange={(e) => setTransferType(e.target.value)}>
                {BF_TRANSFER_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </IvField>
            <IvField label="บัญชีต้นทาง (สหกรณ์)" required>
              <select className="cfg-input" value={bankId} onChange={(e) => setBankId(e.target.value)}>
                {srcAccts.length
                  ? srcAccts.map(b => <option key={b.id} value={b.id}>{bfBankName(b)} · {b.acctNo}</option>)
                  : window.COOP_BANK_ACCOUNTS.map(b => <option key={b.id} value={b.id}>{b.bank} · {b.accountNo}</option>)}
              </select>
            </IvField>
            <IvField label="วันที่โอน" required>{TDF ? <TDF value={transferDate} onChange={(v) => setTransferDate(v)} /> : <ErpDate value={transferDate} onChange={(v) => ((e) => setTransferDate(e.target.value))({ target: { value: v } })} className="cfg-input" />}</IvField>
          </div>

          <div className="toolbar" style={{ margin: '12px 0 6px' }}>
            <span style={{ fontWeight: 600, fontSize: 13 }}>รายการรอโอน</span>
            <span className="gc-count">{selItems.length}/{pending.length} เลือก</span>
            <span className="spacer" />
            <button className="btn ghost sm" onClick={() => setPicked(new Set(pending.map(p => p.id)))}>เลือกทั้งหมด</button>
            <button className="btn ghost sm" onClick={() => setPicked(new Set())}>ล้าง</button>
          </div>
          <div className="table-wrap">
            <table className="tbl" style={{ minWidth: 720 }}>
              <thead><tr>
                <th style={{ width: 36 }} /><th>ผู้รับเงิน</th><th>ประเภท</th><th>ธนาคาร</th>
                <th className="mono">เลขบัญชี</th><th className="center">รหัสคู่บัญชี</th><th className="right">จำนวนเงิน</th><th className="center">ตรวจ</th>
              </tr></thead>
              <tbody>
                {pending.length === 0 && <tr><td colSpan={8} className="center muted" style={{ padding: 22 }}>ไม่มีรายการรอโอน — ทุกรายการอยู่ในไฟล์โอนแล้ว</td></tr>}
                {pending.map(p => (
                  <tr key={p.id} className={picked.has(p.id) ? 'selected' : ''} style={{ cursor: 'pointer' }} onClick={() => toggle(p.id)}>
                    <td className="center"><input type="checkbox" className="ct-check" checked={picked.has(p.id)} readOnly /></td>
                    <td><div className="lt-row-name">{p.name}</div><div className="lt-row-note muted mono">{p.memberCode}</div></td>
                    <td style={{ fontSize: 12 }}>{p.type}</td>
                    <td style={{ fontSize: 12 }}>{p.bank}</td>
                    <td className="mono">{p.acctNo}</td>
                    <td className="center"><span className="chip" style={{ height: 18 }} title={p.coCode}>{BF_CO_LABEL[p.coCode] || p.coCode}</span></td>
                    <td className="right mono">{fmt.money(p.amount, 2)}</td>
                    <td className="center">{bfValidAcct(p.acctNo) ? <Icon name="check" size={13} /> : <span style={{ color: 'var(--danger)' }}><Icon name="close" size={13} /></span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="iv-net-box" style={{ marginTop: 12 }}>
            <div className="iv-net-row"><span>จำนวนรายการที่เลือก</span><span className="mono">{selItems.length} รายการ</span></div>
            {invalid > 0 && <div className="iv-net-row"><span style={{ color: 'var(--danger)' }}>เลขบัญชีไม่ถูกต้อง</span><span className="mono iv-neg">{invalid} รายการ</span></div>}
            <div className="iv-net-row strong" style={{ borderTop: '1px solid var(--divider)', paddingTop: 6 }}><span>ยอดโอนรวม</span><span className="mono"><b>{fmt.money(bfTotal(selItems), 2)}</b></span></div>
          </div>
        </div>
        <div className="bp-save-bar" style={{ borderTop: '1px solid var(--divider)' }}>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>ยกเลิก</button>
          <button className="btn primary" disabled={selItems.length === 0 || invalid > 0}
                  onClick={() => onCreate({
                    transferType, bankId, destBankScope: 'ทุกธนาคาร', transferDate,
                    items: selItems.map(p => ({ srcId: p.id, name: p.name, memberCode: p.memberCode, type: p.type, bank: p.bank, acctNo: p.acctNo, amount: p.amount, coCode: p.coCode })),
                  })}>
            <Icon name="download" /> สร้างไฟล์โอน {selItems.length} รายการ
          </button>
        </div>
      </div>
    </>
  );
}

function BankFilePage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [files, setFiles] = useState(window.bankLoadFiles);
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState('');
  const [stF, setStF] = useState('');
  const [applied, setApplied] = useState({ q: '', st: '' });
  const runSearch = () => setApplied({ q, st: stF });
  const resetSearch = () => { setQ(''); setStF(''); setApplied({ q: '', st: '' }); };

  const persist = (next) => { setFiles(next); window.bankSaveFiles(next); };
  const openFile = files.find(f => f.id === openId);

  const pending = bfPending(files);
  const nextFileId = () => {
    const by = String(Number(bfToday().slice(0, 4)) + 543);
    const pre = 'BF-' + by + '-';
    const max = files.reduce((m, f) => (String(f.id).startsWith(pre) ? Math.max(m, Number(String(f.id).slice(pre.length)) || 0) : m), 0);
    return pre + String(max + 1).padStart(4, '0');
  };
  const handleCreate = (data) => {
    const rec = { id: nextFileId(), ...data, createdBy: bfUser(), createdAt: bfToday(), status: 'generated' };
    persist([rec, ...files]);
    audit.log({ action: 'create', module: 'การเงินการลงทุน — ไฟล์โอนธนาคาร',
      target: rec.id, summary: `สร้างไฟล์โอน ${rec.items.length} รายการ ยอดรวม ${fmt.money(bfTotal(rec.items), 0)} บาท`,
      changes: [{ field: 'ยอดโอนรวม', before: '—', after: fmt.money(bfTotal(rec.items), 0) }] });
    setCreating(false); setOpenId(rec.id);
    onToast && onToast(`สร้างไฟล์โอน ${rec.id} เรียบร้อย (${rec.items.length} รายการ)`);
  };
  const doExport = (f) => {
    bfExportTxt(f);
    persist(files.map(x => x.id === f.id ? { ...x, exportedAt: bfToday(), exportedBy: bfUser() } : x));
    audit.log({ action: 'update', module: 'การเงิน — ไฟล์โอนธนาคาร', target: f.id, summary: `Export ไฟล์ ${f.id}.txt (${f.items.length} รายการ)`,
      changes: [{ field: 'Export', before: f.exportedAt ? fmt.date(f.exportedAt) : '—', after: fmt.date(bfToday()) }] });
    onToast && onToast(`Export ไฟล์ ${f.id}.txt แล้ว — นำไฟล์ไปอัปโหลดที่ระบบธนาคาร`);
  };
  const updateStatus = (id, status) => {
    const f = files.find(x => x.id === id); if (!f) return;
    let posted = null;
    if (status === 'completed') posted = bfPostToBank(f);
    persist(files.map(x => x.id === id ? { ...x, status, [status + 'At']: bfToday(), [status + 'By']: bfUser(), ...(posted ? { bankTxnNo: posted.no } : {}) } : x));
    const l = window.BANK_FILE_STATUS[status].l;
    audit.log({ action: 'update', module: 'การเงิน — ไฟล์โอนธนาคาร', target: id,
      summary: status === 'completed' ? `บันทึกโอนสำเร็จ ${f.items.length} รายการ ${fmt.money(bfTotal(f.items), 2)} บาท` + (posted ? ` · ตัดบัญชี ${posted.acctNo} (${posted.no})` : '')
        : status === 'failed' ? `บันทึกโอนไม่สำเร็จ — รายการ ${f.items.length} รายการกลับไปรอโอน` : 'บันทึกอัปโหลดไฟล์เข้าธนาคารแล้ว',
      changes: [{ field: 'สถานะ', before: window.BANK_FILE_STATUS[f.status].l, after: l }] });
    onToast && onToast(status === 'completed' && posted ? `บันทึกโอนสำเร็จ — หักบัญชี ${posted.acctNo} และบันทึกใบรายการ ${posted.no} แล้ว`
      : status === 'failed' ? `บันทึกโอนไม่สำเร็จ — ${f.items.length} รายการกลับไปรอโอน` : `อัปเดตสถานะไฟล์โอนเป็น "${l}" แล้ว`);
  };

  if (openFile) return <BankFileDetail file={openFile} onBack={() => setOpenId(null)} onUpdate={updateStatus} onExport={doExport} onToast={onToast} />;

  const pendingTotal = bfTotal(pending);
  const kw = applied.q.trim().toLowerCase();
  const shown = files.filter(f => (!applied.st || f.status === applied.st) &&
    (!kw || [f.id, f.transferType, f.destBankScope, f.createdBy].some(v => String(v || '').toLowerCase().includes(kw))));

  return (
    <div data-screen-label="หน้าสร้างไฟล์โอนธนาคาร">
      <div className="page-actions dep-open-sticky" ref={bfSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>สร้างไฟล์โอนธนาคาร</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            ดึงรายการรอโอน ตรวจสอบเลขบัญชี จัดกลุ่มตามรหัสคู่บัญชี และ Export ไฟล์โอนเข้าระบบธนาคาร
          </div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" data-keep-top="" onClick={() => setCreating(true)}><Icon name="plus" /> สร้างไฟล์โอนใหม่</button>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
        <IvStat label="รายการรอโอน" value={pending.length + ' รายการ'} sub={'฿ ' + fmt.money(pendingTotal, 2)} accent />
        <IvStat label="ไฟล์โอนทั้งหมด" value={files.length + ' ไฟล์'} sub={files.filter(f => f.status === 'completed').length + ' โอนสำเร็จ'} />
        <IvStat label="รอดำเนินการ" value={files.filter(f => f.status === 'generated' || f.status === 'uploaded').length + ' ไฟล์'} sub="สร้างไฟล์แล้ว / อัปโหลดแล้ว" tone="warning" />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="rcv-list-toolbar" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr) auto auto' }}>
          <div className="dep-input" style={{ width: '100%', minWidth: 0, height: 32, boxSizing: 'border-box', background: '#fff', marginTop: 0 }}>
            <Icon name="search" size={14} />
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') runSearch(); }} placeholder="เลขที่ไฟล์ / ประเภทการโอน / ผู้สร้าง" />
          </div>
          <select className="filter-select" aria-label="สถานะ" style={{ width: '100%' }} value={stF} onChange={(e) => setStF(e.target.value)}>
            <option value="">ทุกสถานะ</option>
            {Object.keys(window.BANK_FILE_STATUS).filter(k => k !== 'draft').map(k => <option key={k} value={k}>{window.BANK_FILE_STATUS[k].l}</option>)}
          </select>
          <button className="btn primary rcv-tb-btn" onClick={runSearch}>ค้นหา</button>
          <button className="btn rcv-tb-btn" onClick={resetSearch}>รีเซ็ต</button>
        </div>
        <div className="table-wrap">
          <table className="tbl" style={{ minWidth: 980 }}>
            <thead><tr>
              <th style={{ width: 130 }}>เลขที่ไฟล์</th>
              <th style={{ minWidth: 160 }}>ประเภทการโอน</th>
              <th className="center" style={{ width: 110 }}>วันที่โอน</th>
              <th className="center" style={{ width: 70 }}>รายการ</th>
              <th className="right" style={{ width: 140 }}>ยอดโอนรวม</th>
              <th>ผู้สร้าง</th>
              <th className="center" style={{ width: 110 }}>สถานะ</th>
              <th className="center" style={{ width: 90 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={8} className="center muted" style={{ padding: 22 }}>ไม่พบไฟล์โอน</td></tr>}
              {shown.map(f => {
                const st = window.BANK_FILE_STATUS[f.status];
                return (
                  <tr key={f.id}>
                    <td className="mono">{f.id}</td>
                    <td><div className="lt-row-name">{f.transferType}</div><div className="lt-row-note muted">ปลายทาง: {f.destBankScope}</div></td>
                    <td className="center mono" style={{ fontSize: 12 }}>{fmt.date(f.transferDate)}</td>
                    <td className="center mono">{f.items.length}</td>
                    <td className="right mono"><b>{fmt.money(bfTotal(f.items), 2)}</b></td>
                    <td><span style={{ fontSize: 12 }}>{f.createdBy}</span></td>
                    <td className="center"><span className={'pill ' + st.pill}>{st.l}</span></td>
                    <td className="center"><button className="btn sm" onClick={() => setOpenId(f.id)}><Icon name="eye" size={12} /> ดู</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> กด "ดู" เพื่อดูรายการแยกตามรหัสคู่บัญชี ตรวจสอบเลขบัญชี และบันทึกผลการโอน สำเร็จ/ไม่สำเร็จ
      </div>

      {creating && <CreateBankFileModal pending={pending} onClose={() => setCreating(false)} onCreate={handleCreate} />}
    </div>
  );
}

Object.assign(window, { BankFilePage });
