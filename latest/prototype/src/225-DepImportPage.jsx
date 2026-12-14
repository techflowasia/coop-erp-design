// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › การทำงาน — นำเข้ารายการฝาก (batch import)
//  เลือกไฟล์ (.csv / .txt / .xlsx — หักเงินเดือน / ตัวแทน / Bill Payment)
//  → ตรวจแต่ละบรรทัด (บัญชี · เจ้าของ · สถานะ · จำนวนเงิน · ซ้ำ) → ยืนยัน → บันทึกฝากเป็นชุด
//  กันนำเข้าซ้ำ: ไฟล์ + งวดเดิม · บรรทัดที่เคยฝากแล้ว · รายการฝากงวดเดียวกันจากเมนูอื่น
// ════════════════════════════════════════════════════════════════════

const DIM_TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const dimDigits = (s) => String(s || '').replace(/\D/g, '');
const dimNum = (s) => String(Number(dimDigits(s) || 0));
function dimHistLoad() { try { const s = localStorage.getItem('dep_import_history'); if (s) return JSON.parse(s); } catch (e) {} return []; }
function dimHistSave(l) { try { localStorage.setItem('dep_import_history', JSON.stringify(l)); } catch (e) {} }
// งวด "2569/06" ↔ ปี-เดือน ค.ศ. "2026-06"
const dimPeriodIso = (p) => { const m = String(p || '').match(/(\d{4})\D?(\d{1,2})/); if (!m) return ''; let y = Number(m[1]); if (y > 2400) y -= 543; return y + '-' + String(m[2]).padStart(2, '0'); };
// ไฟล์ตัวอย่าง — ครบทุกกรณีที่ระบบตรวจ
const DIM_SAMPLE = { fileName: 'ตัวอย่าง_หักเงินเดือน_2569-06.csv', channel: 'หักเงินเดือน', period: '2569/06', rows: [
  { line: 1, member: '58241', accNo: '001-2-58241-0', name: 'สมชาย ใจดี', amount: 2000 },
  { line: 2, member: '58241', accNo: '002-5-58241-7', name: 'สมชาย ใจดี', amount: 5000 },
  { line: 3, member: '60112', accNo: '002-5-60112-3', name: 'วิภาวดี รังสิต', amount: 3000 },
  { line: 4, member: '57003', accNo: '001-2-57003-9', name: 'ธีรพงษ์ มากมี', amount: 1500 },
  { line: 5, member: '62880', accNo: '001-2-62880-0', name: 'อรอุมา เพชรรัตน์', amount: 2500 },
  { line: 6, member: '99999', accNo: '004-9-61580-1', name: 'ปาริชาติ สุขสวัสดิ์', amount: 1000 },
  { line: 7, member: '58241', accNo: '003-1-58241-4', name: 'สมชาย ใจดี', amount: 3000 },
  { line: 8, member: '70011', accNo: '001-2-70011-3', name: 'ประภาพร ศรีสวัสดิ์', amount: 0 },
  { line: 9, member: '58241', accNo: '001-2-58241-0', name: 'สมชาย ใจดี', amount: 2000 },
] };
const dimPeriodLabel = (iso) => iso ? DIM_TH_M[Number(iso.slice(5, 7)) - 1] + ' ' + (Number(iso.slice(0, 4)) + 543) : '—';

// ─── อ่านไฟล์ ──────────────────────────────────────────────────────
function dimParseText(text) {
  const lines = String(text).replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return [];
  const cand = [',', '|', '\t', ';'];
  const delim = cand.reduce((b, d) => (lines[0].split(d).length > lines[0].split(b).length ? d : b), ',');
  const split = (l) => { const out = []; let cur = '', q = false;
    for (let i = 0; i < l.length; i++) { const ch = l[i];
      if (ch === '"') { if (q && l[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === delim && !q) { out.push(cur); cur = ''; } else cur += ch; }
    out.push(cur); return out.map(x => x.trim()); };
  return lines.map(split);
}
// .xlsx — แตก zip ด้วย DecompressionStream แล้วอ่าน sheet แรก
async function dimParseXlsx(buf) {
  const dv = new DataView(buf); let eocd = -1;
  for (let i = buf.byteLength - 22; i >= 0; i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('ไฟล์ .xlsx ไม่ถูกต้อง');
  const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const files = {};
  const dec = new TextDecoder();
  for (let k = 0; k < n; k++) {
    const comp = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true),
      elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    files[dec.decode(new Uint8Array(buf, p + 46, nlen))] = { comp, csize, off }; p += 46 + nlen + elen + clen;
  }
  const read = async (name) => { const f = files[name]; if (!f) return null;
    const lnl = dv.getUint16(f.off + 26, true), lel = dv.getUint16(f.off + 28, true);
    const data = new Uint8Array(buf, f.off + 30 + lnl + lel, f.csize);
    if (f.comp === 0) return dec.decode(data);
    return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); };
  const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
  const ssx = await read('xl/sharedStrings.xml');
  const ss = ssx ? [...xml(ssx).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const sheetName = Object.keys(files).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  const sx = sheetName ? await read(sheetName) : null;
  if (!sx) throw new Error('ไม่พบข้อมูลในไฟล์ .xlsx');
  const colIdx = (ref) => { const l = String(ref).replace(/\d/g, ''); let v = 0; for (const ch of l) v = v * 26 + (ch.charCodeAt(0) - 64); return v - 1; };
  return [...xml(sx).getElementsByTagName('row')].map(row => {
    const out = [];
    [...row.getElementsByTagName('c')].forEach(c => {
      const t = c.getAttribute('t'); const v = c.getElementsByTagName('v')[0];
      let val = t === 's' ? ss[Number(v && v.textContent)] : t === 'inlineStr' ? [...c.getElementsByTagName('t')].map(x => x.textContent).join('') : (v ? v.textContent : '');
      out[colIdx(c.getAttribute('r'))] = String(val == null ? '' : val).trim();
    });
    return [...out].map(x => x == null ? '' : x);
  }).filter(r => r.some(x => x));
}
// แถวดิบ → รายการ (รหัสสมาชิก · เลขที่บัญชี · ชื่อ · จำนวนเงิน) — อ่านหัวคอลัมน์ถ้ามี
function dimRowsFrom(table) {
  if (!table.length) return [];
  const head = table[0].map(h => String(h).toLowerCase());
  const find = (re) => head.findIndex(h => re.test(h));
  const hasHead = head.some(h => /บัญชี|acc|จำนวน|amount|ยอด|ชื่อ|name|สมาชิก|member/.test(h));
  let map = { member: 0, accNo: 1, name: 2, amount: 3 };
  if (hasHead) map = { member: find(/สมาชิก|member/), accNo: find(/บัญชี|acc/), name: find(/ชื่อ|name/), amount: find(/จำนวน|amount|ยอด/) };
  const body = hasHead ? table.slice(1) : table;
  return body.map((r, i) => ({ line: i + 1, member: map.member >= 0 ? r[map.member] || '' : '', accNo: r[map.accNo] || '',
    name: map.name >= 0 ? r[map.name] || '' : '', amount: Number(String(r[map.amount] || '').replace(/,/g, '')) }));
}

function DepImportPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [accounts, setAccounts] = useState(window.depTxnLoadAccounts);
  const [ledger, setLedger] = useState(window.depTxnLoadLedger);
  const [hist, setHist] = useState(dimHistLoad);
  window.useEbHist && window.useEbHist({ only: true, rows: hist.map(h => ({ id: 'imp-' + h.id, ts: String(h.at || h.date || ''), user: h.by, action: 'create', target: h.fileName,
    summary: 'นำเข้า ' + (h.count || 0) + ' รายการ · ข้าม ' + (h.skipped || 0) + ' · ยอดรวม ' + fmt.money(h.total, 2) + ' บาท' })) });
  const [file, setFile] = useState(null);          // { fileName, size, period(iso), rows }
  const [posted, setPosted] = useState(false);
  const [done, setDone] = useState(null);          // ผลตอนบันทึก (แสดงหลังนำเข้า)
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState('');
  const inputRef = React.useRef(null);
  const today = window.DEP_OPS_TODAY || new Date().toISOString().slice(0, 10);

  const open = (f) => { setFile(f); setPosted(false); setDone(null); setErr(''); };
  const loadSample = () => {
    const s = DIM_SAMPLE;
    open({ fileName: s.fileName, period: '', rows: s.rows.map(r => ({ line: r.line, member: r.member, accNo: r.accNo, name: r.name, amount: r.amount })) });
  };
  const pickFile = async (f) => {
    if (!f) return;
    try {
      const isX = /\.xlsx$/i.test(f.name);
      const table = isX ? await dimParseXlsx(await f.arrayBuffer()) : dimParseText(await f.text());
      const rows = dimRowsFrom(table);
      if (!rows.length) throw new Error('ไม่พบรายการในไฟล์');
      open({ fileName: f.name, size: f.size, period: '', rows });
    } catch (e) { setErr('อ่านไฟล์ไม่ได้ — ' + (e.message || e) + ' (รองรับ .csv / .txt / .xlsx: รหัสสมาชิก, เลขที่บัญชี, ชื่อ, จำนวนเงิน)'); }
    if (inputRef.current) inputRef.current.value = '';
  };
  const setF = (k, v) => setFile(f => ({ ...f, [k]: v }));
  const downloadSample = () => {
    const csv = '\ufeff' + [['รหัสสมาชิก', 'เลขที่บัญชี', 'ชื่อ', 'จำนวนเงิน'], ...DIM_SAMPLE.rows.map(r => [r.member, r.accNo, r.name, r.amount])]
      .map(x => x.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = DIM_SAMPLE.fileName;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast && onToast('ดาวน์โหลดไฟล์ตัวอย่างแล้ว — คลิกช่องอัปโหลดแล้วเลือกไฟล์นี้เพื่อทดลอง');
  };

  // ─── ตรวจแต่ละบรรทัด ─────────────────────────────────────────────
  // ไฟล์เดิม (ชื่อเดียวกัน) ที่เคยนำเข้าแล้ว → นำเข้าซ้ำไม่ได้
  const fileDone = file && !posted ? hist.find(h => h.fileName === file.fileName) : null;
  const curMonth = today.slice(0, 7);
  const checked = React.useMemo(() => {
    if (!file) return [];
    const seen = {}, run = {};
    return file.rows.map(r => {
      const acc = accounts.find(a => a.accNo === r.accNo) || accounts.find(a => dimDigits(a.accNo) && dimDigits(a.accNo) === dimDigits(r.accNo));
      let st = 'ok', reason = '';
      const key = (acc ? acc.accNo : r.accNo) + '|' + r.amount;
      if (!(r.amount > 0)) { st = 'bad'; reason = 'จำนวนเงินไม่ถูกต้อง'; }
      else if (!acc) { st = 'bad'; reason = 'ไม่พบบัญชีเงินฝาก'; }
      else if (acc.status !== 'active') { st = 'bad'; reason = 'บัญชีปิดแล้ว / ไม่ใช้งาน'; }
      else if (r.member && dimNum(r.member) !== dimNum(acc.member) && String(r.member).trim() !== String(acc.member).trim()) { st = 'bad'; reason = 'รหัสสมาชิกไม่ตรงกับเจ้าของบัญชี (' + acc.member + ')'; }
      else if (window.depIsFixedType && window.depIsFixedType(acc.typeCode)) { st = 'bad'; reason = 'เงินฝากประจำ — ฝากเพิ่มไม่ได้'; }
      else if ((() => { try { const fr = window.dpcFreezeRule ? window.dpcFreezeRule(window.dpcFreezeOf(acc.accNo), acc.balance) : null; return fr && fr.in; } catch (e) { return false; } })()) { st = 'bad'; reason = 'บัญชีถูกอายัด (ห้ามฝาก)'; }
      else if (seen[key]) { st = 'warn'; reason = 'ซ้ำกับบรรทัดที่ ' + seen[key] + ' ในไฟล์'; }
      else {
        const done = ledger.find(l => l.accNo === acc.accNo && l.type === 'deposit' && l.ref === file.fileName && Number(l.amount) === r.amount);
        const dup = !done && ledger.find(l => l.accNo === acc.accNo && l.type === 'deposit' && Number(l.amount) === r.amount
          && String(l.date || '').slice(0, 7) === curMonth && /เงินเดือน|รายเดือน|นำเข้า/.test(String(l.channel || '')));
        if (done) { st = 'warn'; reason = 'นำเข้าแล้วเมื่อ ' + fmt.date(done.date); }
        else if (dup) { st = 'warn'; reason = 'อาจซ้ำกับ “' + dup.channel + '” วันที่ ' + fmt.date(dup.date); }
      }
      if (acc && !seen[key]) seen[key] = r.line;
      let before = null, after = null;
      if (st === 'ok') { before = run[acc.accNo] != null ? run[acc.accNo] : acc.balance; after = Math.round((before + r.amount) * 100) / 100; run[acc.accNo] = after; }
      return { ...r, acc, st, reason, before, after };
    });
  }, [file, accounts, ledger]);
  const view = posted && done ? done : checked;
  const okRows = fileDone ? [] : view.filter(r => r.st === 'ok');
  const skipRows = view.filter(r => r.st !== 'ok' || fileDone);
  const sum = (rows) => rows.reduce((s, r) => s + (r.amount > 0 ? r.amount : 0), 0);

  const post = () => {
    setAsk(false);
    let nextAcc = accounts.map(a => ({ ...a }));
    const newLedger = [];
    okRows.forEach(r => {
      const idx = nextAcc.findIndex(a => a.accNo === r.acc.accNo);
      if (idx < 0) return;
      const nb = Math.round((nextAcc[idx].balance + r.amount) * 100) / 100;
      nextAcc[idx] = { ...nextAcc[idx], balance: nb };
      newLedger.unshift({ id: window.depTxnNextId(), date: today, accNo: r.acc.accNo, member: r.acc.member,
        type: 'deposit', channel: 'ฝากจากไฟล์นำเข้า', amount: r.amount, fee: 0, balance: nb, ref: file.fileName, by: window.DEP_OPS_USER });
    });
    setAccounts(nextAcc); window.depTxnSaveAccounts(nextAcc);
    const nextL = [...newLedger, ...ledger]; setLedger(nextL); window.depTxnSaveLedger(nextL);
    const rec = { id: 'IMP-' + Date.now().toString(36).toUpperCase(), fileName: file.fileName, period: curMonth,
      date: today, by: window.DEP_OPS_USER, count: okRows.length, total: sum(okRows), skipped: skipRows.length };
    const nh = [rec, ...hist]; setHist(nh); dimHistSave(nh);
    audit.log({ action: 'create', module: 'เงินฝาก — นำเข้ารายการฝาก', target: file.fileName,
      summary: `นำเข้ารายการฝาก ${okRows.length} รายการ รวม ${fmt.money(sum(okRows), 2)} บาท ${skipRows.length ? ` · ข้าม ${skipRows.length} รายการ` : ''}`,
      changes: [{ field: 'จำนวนรายการ', before: '—', after: String(okRows.length) }] });
    setDone(checked); setPosted(true);
    if (window.depSuccess) window.depSuccess({ title: 'นำเข้ารายการฝากสำเร็จ', desc: `ฝากเข้าบัญชี ${okRows.length} รายการ รวม ${fmt.money(sum(okRows), 2)} บาท${skipRows.length ? ` · ข้าม ${skipRows.length} รายการ` : ''}` });
    else onToast && onToast(`นำเข้ารายการฝาก ${okRows.length} รายการเรียบร้อย`);
  };


  const stickyRef = (el) => {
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
  };
  const pill = (r) => {
    if (fileDone) return <span className="pill neutral">ไม่นำเข้า</span>;
    if (r.st === 'ok') return <span className="pill ok">{posted ? 'นำเข้าแล้ว' : 'พร้อมนำเข้า'}</span>;
    return <><span className={'pill ' + (r.st === 'warn' ? 'warn' : 'bad')}>ข้าม</span><div style={{ fontSize: 10.5, marginTop: 2, color: r.st === 'warn' ? 'var(--warning, #b45309)' : 'var(--danger)' }}>{r.reason}</div></>;
  };

  return (
    <div data-screen-label="หน้านำเข้ารายการฝาก">
      <div className="page-actions dep-open-sticky" ref={stickyRef} style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>นำเข้ารายการฝาก</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ฝากเงินเข้าบัญชีสมาชิกทีละหลายคนจากไฟล์ เช่น ไฟล์หักเงินเดือนที่ต้นสังกัดส่งมา — ไม่ต้องคีย์ฝากทีละบัญชี</div>
        </div>
        <span className="spacer" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <input ref={inputRef} type="file" accept=".csv,.txt,.xlsx" style={{ display: 'none' }} onChange={(e) => pickFile(e.target.files[0])} />
          {file && <button className="btn primary sm" data-keep-top="" disabled={posted || !okRows.length} onClick={() => setAsk(true)}><Icon name="check" /> {posted ? 'นำเข้าแล้ว' : `บันทึกนำเข้า ${okRows.length} รายการ`}</button>}
        </div>
      </div>

      {err && <div className="dat-warn" style={{ background: 'var(--danger-50)', color: 'var(--danger)', marginBottom: 12 }}><Icon name="info" size={14} /><span>{err}</span></div>}

      <div className="search-card dat-section">
        {!file ? (
          <div className="dep-import-drop" style={{ margin: 16 }} onClick={loadSample} title="ต้นแบบ: คลิกเพื่อจำลองการอัปโหลดไฟล์ (ลากไฟล์จริงมาวางได้)"
               onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pickFile(e.dataTransfer.files[0]); }}>
            <Icon name="upload" size={30} />
            <div style={{ fontWeight: 600, marginTop: 8 }}>คลิกเพื่อเลือกไฟล์ หรือลากไฟล์มาวาง</div>
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>รองรับ .csv / .txt / .xlsx · คอลัมน์: รหัสสมาชิก · เลขที่บัญชี · ชื่อ · จำนวนเงิน</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button className="btn ghost sm" onClick={(e) => { e.stopPropagation(); downloadSample(); }}><Icon name="download" size={13} /> ดาวน์โหลดไฟล์ตัวอย่าง (.csv)</button>
            </div>
          </div>
        ) : (
          <div style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md, 8px)', background: 'var(--bg-subtle, #fafafa)' }}>
              <span style={{ width: 36, height: 36, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-50)', color: 'var(--primary)', flex: '0 0 auto' }}><Icon name="attach" size={18} /></span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="mono" style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.fileName}</div>
                <div className="muted" style={{ fontSize: 12 }}>{view.length} รายการ · <span style={{ color: 'var(--success, #15803d)' }}>{posted ? 'ฝากแล้ว' : 'ฝากได้'} {okRows.length} ({fmt.money(sum(okRows), 2)} บาท)</span> · <span style={{ color: skipRows.length ? 'var(--danger)' : undefined }}>ฝากไม่ได้ {skipRows.length}</span>{file.size ? ' · ' + (file.size / 1024).toFixed(1) + ' KB' : ''}</div>
              </div>
              {!posted && <button className="btn sm tt-del-btn" onClick={() => { setFile(null); setPosted(false); setDone(null); }}><Icon name="trash" size={13} /> ลบไฟล์</button>}
            </div>
          </div>
        )}
      </div>

      {fileDone && (
        <div className="dat-warn" style={{ background: 'var(--danger-50)', color: 'var(--danger)', marginTop: 12 }}>
          <Icon name="info" size={14} /><span>ไฟล์ <b>{file.fileName}</b> นำเข้าไปแล้วเมื่อ {fmt.date(fileDone.date)} โดย {fileDone.by} ({fileDone.count} รายการ · {fmt.money(fileDone.total, 2)} บาท) — นำเข้าซ้ำไม่ได้</span>
        </div>
      )}

      {file && (
        <>
          <div className="search-card dat-section" style={{ marginTop: 12 }}>
            <div className="dat-section-head is-bar"><span className="head-bar" />
              <div className="dat-section-title">รายการในไฟล์ <span className="muted" style={{ fontWeight: 400 }}>· {view.length} รายการ</span></div>
            </div>
            <div className="table-wrap" style={{ margin: '12px 16px 16px', overflowX: 'auto' }}>
              <table className="tbl" style={{ width: '100%', minWidth: 900 }}>
                <thead><tr>
                  <th className="center" style={{ width: 64 }}>บรรทัด</th><th style={{ width: 110 }}>รหัสสมาชิก</th><th>ชื่อ (ในไฟล์)</th>
                  <th style={{ width: 200 }}>เลขที่บัญชี</th><th className="right" style={{ width: 120 }}>จำนวนเงิน</th><th className="right" style={{ width: 150 }}>ยอดหลังฝาก</th><th className="center" style={{ width: 230 }}>ผลตรวจ</th>
                </tr></thead>
                <tbody>
                  {view.map(r => (
                    <tr key={r.line}>
                      <td className="center mono">{r.line}</td>
                      <td className="mono">{r.member || '—'}</td>
                      <td>{r.name || '—'}</td>
                      <td><div className="mono">{r.accNo || '—'}</div>{r.acc && <div className="muted" style={{ fontSize: 11 }}>{r.acc.name} · {r.acc.type}</div>}</td>
                      <td className="right mono">{r.amount > 0 ? fmt.money(r.amount, 2) : (r.amount || '—')}</td>
                      <td className="right mono">{r.st === 'ok' && !fileDone ? <><b>{fmt.money(r.after, 2)}</b><div className="muted" style={{ fontSize: 10.5 }}>เดิม {fmt.money(r.before, 2)}</div></> : <span className="muted">—</span>}</td>
                      <td className="center">{pill(r)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><td colSpan="4" className="right">{posted ? 'รวมที่ฝากเข้าบัญชีแล้ว' : 'รวมรายการที่พร้อมนำเข้า'}</td><td className="right mono"><b>{fmt.money(sum(okRows), 2)}</b></td><td /><td /></tr></tfoot>
              </table>
            </div>
          </div>
          <div className="lt-list-foot muted"><Icon name="info" size={12} /> ระบบฝากเฉพาะรายการที่ “พร้อมนำเข้า” · รายการที่ข้ามจะไม่ฝากเงิน — แจ้งหน่วยงานต้นทางให้แก้ไขแล้วนำเข้าใหม่</div>
        </>
      )}

      {ask && window.DepConfirmModal && (
        <window.DepConfirmModal title="ยืนยันนำเข้ารายการฝาก" okLabel="ยืนยันนำเข้า"
          lines={[
            ['ไฟล์', file.fileName],
            ['ฝากเข้าบัญชี', okRows.length + ' รายการ'],
            ['ข้าม (ไม่ฝาก)', skipRows.length + ' รายการ'],
            ['ยอดเงินฝากรวม', fmt.money(sum(okRows), 2) + ' บาท'],
          ]}
          onOk={post} onClose={() => setAsk(false)} />
      )}
    </div>
  );
}

Object.assign(window, { DepImportPage });
