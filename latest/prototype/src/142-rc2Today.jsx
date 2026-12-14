// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงิน › พิมพ์ใบเสร็จ (ต่อ)
//   • ใบสถานะการเงิน          (RcFinStatusPage)
//   • ปริ้นใบเสร็จย้อนหลัง     (RcReceiptHistoryPage)
// ════════════════════════════════════════════════════════════════════
const { useState: rc2UseState } = React;

const rc2Today = () => window.DEPOSIT_WORKING_DATE || '2026-06-02';
const rc2Thai = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}/${m}/${Number(y) + 543}`; };
const rc2Money = (n, d = 2) => (window.fmt ? window.fmt.money(n, d) : Number(n).toFixed(d));
const rc2Name = (m) => (window.msFullName ? window.msFullName(m) : (m && m.name) || '');
function rc2Rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const rc2Seed = (str) => String(str).split('').reduce((a, c) => a + c.charCodeAt(0) * 17, 29);
const RC2_BRANCHES = () => window.JV_BRANCHES || ['สำนักงานใหญ่'];

// ── แถวสรุปยอด (label + ตัวเลข อ่านอย่างเดียว/กรอกได้) ────────────────
// ช่องวันที่แบบไทย (วว/ดด/ปปปป) — เหมือนหน้าอื่น
function Rc2DateField({ value, onChange }) {
  const T = window.ThaiDateField;
  if (T) return <T value={value || ''} onChange={onChange} />;
  return <ErpDate value={value || ''} onChange={(v) => ((e) => onChange(e.target.value))({ target: { value: v } })} className="cfg-input" />;
}

function RcAmountRow({ label, value, mono = true, strong, hint }) {
  return (
    <div className="ap-field">
      <span className="ap-label">{label}</span>
      <input className={'cfg-input' + (mono ? ' mono' : '')} readOnly tabIndex={-1}
             value={value}
             style={{ background: 'var(--surface-muted)', textAlign: 'right', fontWeight: strong ? 600 : 400 }} />
      {hint && <span className="muted" style={{ fontSize: 11, marginTop: 3 }}>{hint}</span>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  ใบสถานะการเงินประจำวัน — ข้อมูลจริง
//  เงินสด: ยกมา (ยอดยกไปวันก่อนที่ผ่านรายการ / ยอดเปิดงานประจำวัน) + รับ − จ่าย (ลิ้นชักผู้ทำการ + เคาน์เตอร์การเงิน)
//  เงินฝากธนาคารของสหกรณ์: ยกมา + รับโอน/เช็ค − จ่ายโอน/เช็ค
//  เงินฝากสมาชิก: เงินฝากสหกรณ์ (ทุกประเภท ยกเว้น 14) · เงินฝากกองทุนฯ (ประเภท 14 พักรอนำส่ง ฌปท / ฌาปนกิจ)
//  ผ่านรายการ = บันทึก/ล็อกยอดของวันนั้น → ยอดยกไปเป็นยอดยกมาของวันถัดไป
// ════════════════════════════════════════════════════════════════════
const RC2_FS_KEY = 'fin_status_posted_v1';
const RC2_FUND_TYPE = '14';
const RC2_BANK_OPEN = 2850000;   // ยอดเงินฝากธนาคารของสหกรณ์ตั้งต้น (ยังไม่เคยผ่านรายการ)
const rc2FsWorkDate = () => (window.DaySession && window.DaySession.todayISO ? window.DaySession.todayISO() : rc2Today());
const rc2FsLoad = () => { try { return JSON.parse(localStorage.getItem(RC2_FS_KEY) || '{}') || {}; } catch (e) { return {}; } };
const rc2FsSave = (m) => { try { localStorage.setItem(RC2_FS_KEY, JSON.stringify(m)); } catch (e) {} };
const rc2R2 = (n) => Math.round(Number(n || 0) * 100) / 100;

function rc2FsCompute(date) {
  const posted = rc2FsLoad();
  const prevKey = Object.keys(posted).filter(k => k < date).sort().pop();
  const prev = prevKey ? posted[prevKey] : null;

  // ── เงินสด ──
  let cashCarry, cashCarrySrc;
  const ds = window.DaySession && window.DaySession.status ? window.DaySession.status() : null;
  if (prev) { cashCarry = prev.cashFwd; cashCarrySrc = 'ยอดยกไปวันที่ ' + rc2Thai(prevKey) + ' (ผ่านรายการแล้ว)'; }
  else if (ds && ds.session && ds.session.date === date) { cashCarry = ds.session.cashCarry; cashCarrySrc = 'ยอดยกมาตอนเปิดงานประจำวัน'; }
  else { cashCarry = ds ? ds.carry : 0; cashCarrySrc = 'ยอดยกมาตอนเปิดงานประจำวัน'; }
  const tellers = window.cashTellersLive ? window.cashTellersLive(date) : (window.CASH_TELLERS || []);
  const cashIn = [], cashOut = [];
  tellers.forEach(t => {
    (t.income || []).forEach(r => { if (!/เปิดลิ้นชัก/.test(r.label)) cashIn.push({ who: t.name, label: r.label, amount: Number(r.amount) || 0 }); });
    (t.expense || []).forEach(r => cashOut.push({ who: t.name, label: r.label, amount: Number(r.amount) || 0 }));
  });

  // ── เงินฝากธนาคารของสหกรณ์ (โอน / เช็ค) ──
  // ยอดตั้งต้น (ยังไม่เคยผ่านรายการ) = ยอดตามบัญชีสหกรณ์ของบัญชีธนาคารที่ใช้งาน (การเงิน › ค่าคงที่ › รายการธนาคาร)
  const baOpen = (window.finBankAccounts ? window.finBankAccounts() : []).filter(a => a.status !== 'ปิดบัญชี').reduce((s, a) => s + Number(a.coopBal != null ? a.coopBal : a.bankBal || 0), 0);
  const bankCarry = prev ? prev.bankFwd : (baOpen || RC2_BANK_OPEN);
  const bankIn = [], bankOut = [];
  const ld = (fn) => { try { return fn ? fn() : []; } catch (e) { return []; } };
  ld(window.fbtLoad).forEach(r => {
    if (r.method === 'cash' || r.docState === 'cancel') return;
    const net = window.fbtTotals ? window.fbtTotals(r.lines).net : 0;
    const m = r.method === 'cheque' ? 'เช็ค' : 'โอน';
    if (r.type === 'receive' && (r.receiptDate || r.txnDate) === date) bankIn.push({ who: m, label: 'รับเงิน ' + r.id, amount: net });
    if (r.type === 'pay' && (r.paidAt || r.receiptDate || r.txnDate) === date) bankOut.push({ who: m, label: 'จ่ายเงิน ' + r.id, amount: net });
  });
  ld(window.fcxLoad).forEach(r => {
    if (r.method === 'cash') return;
    const amt = Number(r.amount != null ? r.amount : (r.net || 0));
    if (r.txnType === 'receive' && r.txnDate === date) bankIn.push({ who: 'โอน', label: 'รับเงิน ' + r.id + ' (ระบบอื่น)', amount: amt });
    if (r.txnType === 'pay' && (r.paidAt || r.txnDate) === date) bankOut.push({ who: 'โอน', label: 'จ่ายเงิน ' + r.id + ' (ระบบอื่น)', amount: amt });
  });
  ld(window.vchLoadVouchers).forEach(v => {
    if (v.status !== 'paid' || (v.paidAt || '') !== date) return;
    const amt = (v.payees || []).filter(p => !window.vchPayeeMethod || window.vchPayeeMethod(p, v) !== 'cash').reduce((s, p) => {
      const a = Number(p.amount || 0); return s + a - a * (window.vchWhtRate ? window.vchWhtRate(p.wht) : 0) / 100;
    }, 0);
    if (amt > 0) bankOut.push({ who: 'โอน', label: 'จ่ายตามใบสำคัญจ่าย ' + v.id, amount: rc2R2(amt) });
  });

  // ── เงินฝากสมาชิก ──
  const accs = (window.depTxnLoadAccounts ? window.depTxnLoadAccounts() : []).filter(a => a.status === 'active');
  const fundAccs = accs.filter(a => String(a.typeCode) === RC2_FUND_TYPE);
  const fundHeld = rc2R2(fundAccs.reduce((s, a) => s + Number(a.balance || 0), 0));

  const sum = (l) => rc2R2(l.reduce((s, r) => s + r.amount, 0));
  const d = {
    date, cashCarry: rc2R2(cashCarry), cashCarrySrc, cashIn, cashOut, cashInT: sum(cashIn), cashOutT: sum(cashOut),
    bankCarry: rc2R2(bankCarry), bankIn, bankOut, bankInT: sum(bankIn), bankOutT: sum(bankOut),
    fundCount: fundAccs.length,
  };
  d.cashFwd = rc2R2(d.cashCarry + d.cashInT - d.cashOutT);
  d.bankFwd = rc2R2(d.bankCarry + d.bankInT - d.bankOutT);
  // ยอดยกไป (ตามระบบเดิม): เงินฝากธนาคารคงเหลือ แยกส่วนของกองทุนฯ (เงินพักรอนำส่ง ฌปท / ฌาปนกิจ) กับส่วนของสหกรณ์
  d.fundDep = Math.min(fundHeld, Math.max(0, d.bankFwd));
  d.coopDep = rc2R2(d.bankFwd - d.fundDep);
  return d;
}

function RcFinStatusDoc({ branch, d, rec }) {
  const L = window.RcsLetterhead, K = window.RcsKv, S = window.RcsSignRow;
  const row = (k, v, strong) => <tr><td style={strong ? { fontWeight: 700 } : undefined}>{k}</td><td className="right mono" style={{ width: 180, fontWeight: strong ? 700 : undefined }}>{rc2Money(v)}</td></tr>;
  return (
    <div className="rcs-paper" style={{ position: 'relative' }}>
      {rec && rec._copy && <div style={{ position: 'absolute', top: 14, right: 16, border: '1.5px solid #cf1322', color: '#cf1322', fontWeight: 700, fontSize: 12, padding: '1px 10px', borderRadius: 4 }}>สำเนา</div>}
      {L && <L title="ใบสถานะการเงิน" sub={`ประจำวันที่ ${rc2Thai(d.date)} · ${branch}`} />}
      {K && <K cols={3} items={[
        { k: 'สาขา / หน่วยงาน', v: branch },
        { k: 'วันที่ทำรายการ', v: rc2Thai(d.date), mono: true },
        { k: 'สถานะเอกสาร', v: rec ? 'ผ่านรายการแล้ว · ' + rec.by : 'รอผ่านรายการ' },
      ]} />}
      <div className="rcs-sec">ยอดยกมา</div>
      <table className="rcs-tbl"><tbody>
        {row('เงินสดยกมา', d.cashCarry)}
        {row('เงินฝากคงเหลือยกมา', d.bankCarry)}
      </tbody></table>
      <div className="rcs-sec">ยอดยกไป</div>
      <table className="rcs-tbl"><tbody>
        {row('เงินฝากสหกรณ์คงเหลือยกไป', d.coopDep)}
        {row('เงินฝากกองทุนฯ คงเหลือยกไป', d.fundDep)}
      </tbody></table>
      {S && <S boxes={[
        { name: 'เจ้าหน้าที่การเงิน', role: 'ผู้จัดทำ' },
        { name: 'หัวหน้าฝ่ายการเงิน', role: 'ผู้ตรวจสอบ' },
      ]} />}
      <div className="rcs-foot">ระบบงานการเงิน · {rec && rec._copy ? 'พิมพ์สำเนา' : 'พิมพ์'} เมื่อ {new Date().toISOString().slice(0, 16).replace('T', ' ')} น.</div>
    </div>
  );
}

// ไฟล์ข้อความสรุปยอด (Export Text SMS)
function rc2FsSmsText(branch, d) {
  return [
    'ใบสถานะการเงิน ' + branch + ' ' + rc2Thai(d.date),
    'เงินสดยกมา ' + rc2Money(d.cashCarry),
    'เงินฝากคงเหลือยกมา ' + rc2Money(d.bankCarry),
    'เงินฝากสหกรณ์คงเหลือยกไป ' + rc2Money(d.coopDep),
    'เงินฝากกองทุนฯ คงเหลือยกไป ' + rc2Money(d.fundDep),
  ].join('\n');
}

function RcFinStatusPage({ onToast }) {
  window.useBreadcrumb && window.useBreadcrumb([{ label: 'พิมพ์ใบสถานะการเงิน', current: true }], []);
  const [branch, setBranch] = rc2UseState(RC2_BRANCHES()[0]);
  const [date, setDate] = rc2UseState(rc2FsWorkDate());
  const [fetched, setFetched] = rc2UseState(false);   // กด “ดึงข้อมูล” แล้ว → แสดงยอดยกไป
  const [tick, setTick] = rc2UseState(0);
  const [preview, setPreview] = rc2UseState(null);   // { copy }

  // ยอดยกมาแสดงทันทีตามวันที่ · ยอดยกไปแสดงหลังกดดึงข้อมูล
  const data = React.useMemo(() => rc2FsCompute(date), [date, tick]);
  const rec = rc2FsLoad()[date] || null;               // ผ่านรายการแล้ว = ใช้ยอดที่ล็อกไว้
  const view = rec && rec.snap ? { ...data, ...rec.snap } : data;
  const showFwd = fetched || !!rec;

  const fetchData = () => { setTick(t => t + 1); setFetched(true); onToast && onToast(`ดึงข้อมูลสถานะการเงิน ${branch} · ${rc2Thai(date)} เรียบร้อย`); };
  const needFetch = () => { onToast && onToast('กรุณากด “ดึงข้อมูล” ก่อน'); };

  const doPost = () => {
    if (!showFwd) return needFetch();
    if (rec) return;
    const by = window.LC_USER || 'เจ้าหน้าที่การเงิน';
    const go = () => {
      const m = rc2FsLoad();
      m[date] = { cashFwd: data.cashFwd, bankFwd: data.bankFwd, coopDep: data.coopDep, fundDep: data.fundDep, by, at: new Date().toISOString(), branch, snap: data };
      rc2FsSave(m); setTick(t => t + 1);
      onToast && onToast(`ผ่านรายการสถานะการเงิน ${branch} · ${rc2Thai(date)} เรียบร้อย`);
    };
    const lines = [['สาขา', branch], ['วันที่ทำรายการ', rc2Thai(date)], ['เงินสดยกมา', rc2Money(data.cashCarry) + ' บาท'], ['เงินฝากคงเหลือยกมา', rc2Money(data.bankCarry) + ' บาท'],
      ['เงินฝากสหกรณ์คงเหลือยกไป', rc2Money(data.coopDep) + ' บาท'], ['เงินฝากกองทุนฯ คงเหลือยกไป', rc2Money(data.fundDep) + ' บาท']];
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยืนยันผ่านรายการสถานะการเงิน', lines, okLabel: 'ยืนยันผ่านรายการ', onOk: go });
    else if (window.confirm('ยืนยันผ่านรายการสถานะการเงิน?')) go();
  };
  const openPrint = () => {
    if (!showFwd) return needFetch();
    if (rec && window.depAskConfirm) {
      window.depAskConfirm({ title: 'ยืนยันพิมพ์สำเนา', okLabel: 'พิมพ์สำเนา', onOk: () => setPreview({ copy: true }),
        lines: [['วันที่ทำรายการ', rc2Thai(date)], ['ผ่านรายการโดย', rec.by], ['เมื่อ', rc2Thai(String(rec.at).slice(0, 10))]] });
      return;
    }
    setPreview({ copy: !!rec });
  };
  const exportSms = () => {
    if (!showFwd) return needFetch();
    try {
      const blob = new Blob([rc2FsSmsText(branch, view)], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'status_' + date.replace(/-/g, '') + '.txt';
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
      onToast && onToast('ส่งออกไฟล์ Text SMS เรียบร้อย');
    } catch (e) { onToast && onToast('ส่งออกไฟล์ไม่สำเร็จ'); }
  };

  return (
    <div data-screen-label="หน้าพิมพ์ใบสถานะการเงิน">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>พิมพ์ใบสถานะการเงิน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, maxWidth: 760 }}>
            สรุปยอดเงินสดและเงินฝากคงเหลือยกมา–ยกไปของสาขา ณ วันทำรายการ เพื่อพิมพ์ใบสถานะการเงินและผ่านรายการ
          </div>
        </div>
        <span className="spacer" />
      </div>

      <div className="search-card">
        <div className="ap-form-grid" style={{ gridTemplateColumns: '2fr 1fr 1fr' }}>
          <label className="ap-field">
            <span className="ap-label">สาขา</span>
            <select className="cfg-input" value={branch} onChange={e => { setBranch(e.target.value); setFetched(false); }}>
              {RC2_BRANCHES().map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
          <div className="ap-field">
            <span className="ap-label">วันที่ทำรายการ</span>
            <Rc2DateField value={date} onChange={v => { setDate(v); setFetched(false); }} />
          </div>
          <div className="ap-field" style={{ alignSelf: 'end' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn primary" onClick={fetchData}>ค้นหา</button>
              <button className="btn" onClick={() => { setBranch(RC2_BRANCHES()[0]); setDate(rc2FsWorkDate()); setFetched(false); }}>รีเซ็ต</button>
            </div>
          </div>
        </div>
      </div>

      {!showFwd ? (
        <div className="search-card" style={{ marginTop: 12 }}>
          <div className="empty-state">
            <div style={{ marginBottom: 6 }}><Icon name="money" size={26} /></div>
            เลือกสาขาและวันที่ทำรายการ แล้วกด “ค้นหา” เพื่อแสดงยอดยกมา–ยกไป
          </div>
        </div>
      ) : (
        <>
          <div className="search-card" style={{ marginTop: 12 }}>
            <div className="section-head">
              <span className="head-bar" /><h3>ยอดยกมา</h3>
              <span className="muted" style={{ fontSize: 11 }}>{branch} · {rc2Thai(date)}</span>
            </div>
            <div className="ap-form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <RcAmountRow label="เงินสดยกมา" value={rc2Money(view.cashCarry)} strong />
              <RcAmountRow label="เงินฝากคงเหลือยกมา" value={rc2Money(view.bankCarry)} />
            </div>
          </div>

          <div className="search-card" style={{ marginTop: 12 }}>
            <div className="section-head"><span className="head-bar" /><h3>ยอดยกไป</h3></div>
            <div className="ap-form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <RcAmountRow label="เงินฝากสหกรณ์คงเหลือยกไป" value={rc2Money(view.coopDep)} strong />
              <RcAmountRow label="เงินฝากกองทุนฯ คงเหลือยกไป" value={rc2Money(view.fundDep)} strong />
            </div>
            <div className="ct-actionbar">
              <Icon name={rec ? 'lock' : 'info'} size={13} />
              <span className="muted" style={{ fontSize: 12 }}>
                {rec ? <>ผ่านรายการแล้ว โดย <b style={{ color: 'var(--text)' }}>{rec.by}</b> · {rc2Thai(String(rec.at).slice(0, 10))} — ยอดถูกล็อก</>
                     : 'ตรวจสอบยอดก่อนผ่านรายการ'}
              </span>
              <span className="spacer" style={{ flex: 1 }} />
              <button className="btn" onClick={openPrint}><Icon name="print" /> {rec ? 'พิมพ์สำเนา' : 'พิมพ์รายการ'}</button>
              <button className="btn" onClick={exportSms}><Icon name="download" /> Export Text SMS</button>
              <button className="btn primary" disabled={!!rec} onClick={doPost}><Icon name="check" /> {rec ? 'ผ่านรายการแล้ว' : 'ผ่านรายการ'}</button>
            </div>
          </div>
        </>
      )}

      {preview && (
        <RcSheetPreviewModal
          title="ตัวอย่างใบสถานะการเงิน" subtitle={`${branch} · ${rc2Thai(date)}`}
          docs={[<RcFinStatusDoc key="st" branch={branch} d={view} rec={rec ? { ...rec, _copy: preview.copy } : null} />]}
          onClose={() => setPreview(null)}
          onPrint={() => { window.rcsPrintDocs && window.rcsPrintDocs(onToast); setPreview(null); }} />
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  ปริ้นใบเสร็จย้อนหลัง
// ════════════════════════════════════════════════════════════════════
const RC2_RCPT_TYPES = [
  { v: 'normal',  l: 'ใบเสร็จปกติ' },
  { v: 'replace', l: 'ใบเสร็จแทนฉบับเดิม' },
  { v: 'cancel',  l: 'ใบเสร็จที่ยกเลิก' },
  { v: 'all',     l: 'ทุกประเภท' },
];
const RC2_MONEY_TYPES = ['เงินสด', 'เช็ค', 'เงินโอน', 'หักเงินเดือน'];
const RC2_OPERATORS = ['สุนิสา ทองแท้', 'วิสุทธิ์ เจริญพร', 'นารี กมล', 'ประยุทธ มานะ'];
const RC2_PER_PAGE = 8;

function rc2History({ rcptType, from, to }) {
  const rnd = rc2Rng(rc2Seed(rcptType + from + to) || 71);
  const be = String(Number(from.slice(0, 4)) + 543).slice(2);
  const pool = window.DN_MEMBERS || [];
  let seq = 3100 + Math.floor(rnd() * 600);
  const n = Math.min(pool.length, 12 + Math.floor(rnd() * 8));
  const rows = [];
  for (let i = 0; i < n; i++) {
    const m = pool[i % pool.length];
    seq += 1 + Math.floor(rnd() * 6);
    const mm = String(1 + Math.floor(rnd() * 6)).padStart(2, '0');
    const dd = String(1 + Math.floor(rnd() * 27)).padStart(2, '0');
    const iso = `${from.slice(0, 4)}-${mm}-${dd}`;
    const type = rcptType === 'all' ? RC2_RCPT_TYPES[Math.floor(rnd() * 3)].v : rcptType;
    rows.push({
      key: `h-${i}`,
      member: m,
      type,
      receipt: `RC${be}${mm}-${String(seq).padStart(5, '0')}`,
      receiptDate: iso,
      txnDate: iso,
      moneyType: RC2_MONEY_TYPES[Math.floor(rnd() * RC2_MONEY_TYPES.length)],
      amount: Math.round((800 + rnd() * 42000) * 100) / 100,
      by: RC2_OPERATORS[Math.floor(rnd() * RC2_OPERATORS.length)],
    });
  }
  return rows;
}
const rc2TypeLabel = (v) => (RC2_RCPT_TYPES.find(t => t.v === v) || {}).l || v;

function RcReceiptHistoryPage({ onToast }) {
  window.useBreadcrumb && window.useBreadcrumb([{ label: 'ปริ้นใบเสร็จย้อนหลัง', current: true }], []);
  const [memberNo, setMemberNo] = rc2UseState('');
  const [rcptFrom, setRcptFrom] = rc2UseState('');
  const [rcptTo, setRcptTo] = rc2UseState('');
  const [rcptType, setRcptType] = rc2UseState('normal');
  const [dateFrom, setDateFrom] = rc2UseState('2026-01-01');
  const [dateTo, setDateTo] = rc2UseState(rc2Today());
  const [rows, setRows] = rc2UseState(null);
  const [sel, setSel] = rc2UseState({});
  const [page, setPage] = rc2UseState(1);
  const [preview, setPreview] = rc2UseState(null);

  const search = () => {
    let r = rc2History({ rcptType, from: dateFrom, to: dateTo });
    if (memberNo.trim()) r = r.filter(x => String(x.member.code).includes(memberNo.trim()));
    if (rcptFrom.trim()) r = r.filter(x => x.receipt >= rcptFrom.trim());
    if (rcptTo.trim()) r = r.filter(x => x.receipt <= rcptTo.trim());
    r.sort((a, b) => (a.receiptDate < b.receiptDate ? 1 : -1));
    setRows(r); setSel({}); setPage(1);
  };

  const list = rows || [];
  const pages = Math.max(1, Math.ceil(list.length / RC2_PER_PAGE));
  const pageRows = list.slice((page - 1) * RC2_PER_PAGE, page * RC2_PER_PAGE);
  const selKeys = Object.keys(sel).filter(k => sel[k]);
  const allSel = list.length > 0 && list.every(r => sel[r.key]);
  const total = list.filter(r => sel[r.key]).reduce((a, r) => a + r.amount, 0);

  const openPreview = () => setPreview(list.filter(r => sel[r.key]));
  const doPrint = () => {
    window.rcsPrintDocs && window.rcsPrintDocs(onToast);
    setPreview(null); setSel({});
  };

  return (
    <div data-screen-label="หน้าปริ้นใบเสร็จย้อนหลัง">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ปริ้นใบเสร็จย้อนหลัง</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, maxWidth: 760 }}>
            ค้นหาใบเสร็จที่ออกไว้ในอดีตตามเลขสมาชิก ช่วงเลขที่ใบเสร็จ หรือช่วงวันที่ เพื่อสั่งพิมพ์ซ้ำ
          </div>
        </div>
        <span className="spacer" />
      </div>

      <div className="search-card">
        <div className="section-head" style={{ marginBottom: 12 }}>
          <span className="head-bar" /><h3>เงื่อนไขการค้นหา</h3>
        </div>
        <div className="ap-form-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <label className="ap-field">
            <span className="ap-label">เลขสมาชิก</span>
            <input className="cfg-input mono" value={memberNo} placeholder="050000"
                   onChange={e => setMemberNo(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()} />
          </label>
          <div className="ap-field" style={{ gridColumn: 'span 2' }}>
            <span className="ap-label">เลขที่ใบเสร็จ (ตั้งแต่ – ถึง)</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input className="cfg-input mono" value={rcptFrom} placeholder="RC6901-03100" onChange={e => setRcptFrom(e.target.value)} />
              <span className="muted">–</span>
              <input className="cfg-input mono" value={rcptTo} placeholder="RC6906-03900" onChange={e => setRcptTo(e.target.value)} />
            </div>
          </div>
          <label className="ap-field">
            <span className="ap-label">ประเภทใบเสร็จ</span>
            <select className="cfg-input" value={rcptType} onChange={e => { setRcptType(e.target.value); setRows(null); }}>
              {RC2_RCPT_TYPES.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
            </select>
          </label>
          <div className="ap-field" style={{ gridColumn: 'span 2' }}>
            <span className="ap-label">วันที่ใบเสร็จ (ตั้งแต่ – ถึง)</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ErpDate value={dateFrom} onChange={(v) => (e => setDateFrom(e.target.value))({ target: { value: v } })} className="cfg-input" />
              <span className="muted">–</span>
              <ErpDate value={dateTo} onChange={(v) => (e => setDateTo(e.target.value))({ target: { value: v } })} className="cfg-input" />
            </div>
          </div>
          <div className="ap-field" style={{ gridColumn: 'span 2', alignSelf: 'end' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn primary" onClick={search}><Icon name="search" /> ค้นหา</button>
              <button className="btn" onClick={() => { setRows(null); setSel({}); setMemberNo(''); setRcptFrom(''); setRcptTo(''); }}>
                <Icon name="close" /> ล้างเงื่อนไข
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="section-head">
          <span className="head-bar" /><h3>รายการใบเสร็จย้อนหลัง</h3>
          <span className="muted" style={{ fontSize: 11 }}>
            {rows ? `พบ ${list.length} รายการ · ${rc2TypeLabel(rcptType)}` : 'ยังไม่ได้ค้นหา'}
          </span>
          {rows && list.length > 0 && (
            <>
              <span className="spacer" style={{ flex: 1 }} />
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                <input type="checkbox" className="ct-check" checked={allSel}
                       onChange={() => setSel(allSel ? {} : Object.fromEntries(list.map(r => [r.key, true])))} />
                เลือกทั้งหมด
              </label>
            </>
          )}
        </div>

        {!rows ? (
          <div className="empty-state">
            <div style={{ marginBottom: 6 }}><Icon name="history" size={26} /></div>
            ระบุเงื่อนไขด้านบนแล้วกด “ค้นหา” เพื่อแสดงใบเสร็จย้อนหลัง
          </div>
        ) : (
          <>
            <div className="table-wrap"><div className="table-scroll">
              <table className="tbl ct-tbl" style={{ minWidth: 1180 }}>
                <thead>
                  <tr>
                    <th className="center" style={{ width: 40 }}></th>
                    <th style={{ width: 100 }}>เลขสมาชิก</th>
                    <th style={{ minWidth: 190 }}>ชื่อ – ชื่อสกุล</th>
                    <th style={{ width: 140 }}>ประเภทใบเสร็จ</th>
                    <th style={{ width: 140 }}>เลขที่ใบเสร็จ</th>
                    <th className="center" style={{ width: 110 }}>วันที่ใบเสร็จ</th>
                    <th className="center" style={{ width: 110 }}>วันที่รายการ</th>
                    <th style={{ width: 110 }}>ประเภทเงิน</th>
                    <th className="right" style={{ width: 120 }}>ยอดชำระ</th>
                    <th style={{ minWidth: 140 }}>ผู้ทำรายการ</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map(r => (
                    <tr key={r.key} className={sel[r.key] ? 'sel' : ''}>
                      <td className="center">
                        <input type="checkbox" className="ct-check" checked={!!sel[r.key]}
                               onChange={() => setSel(p => ({ ...p, [r.key]: !p[r.key] }))} aria-label={`เลือก ${r.receipt}`} />
                      </td>
                      <td className="mono">{r.member.code}</td>
                      <td>{rc2Name(r.member)}</td>
                      <td>
                        {r.type === 'cancel'
                          ? <span className="chip danger">{rc2TypeLabel(r.type)}</span>
                          : r.type === 'replace'
                            ? <span className="chip warning">{rc2TypeLabel(r.type)}</span>
                            : <span className="chip">{rc2TypeLabel(r.type)}</span>}
                      </td>
                      <td className="mono">{r.receipt}</td>
                      <td className="center mono">{rc2Thai(r.receiptDate)}</td>
                      <td className="center mono">{rc2Thai(r.txnDate)}</td>
                      <td>{r.moneyType}</td>
                      <td className="right mono">{rc2Money(r.amount)}</td>
                      <td>{r.by}</td>
                    </tr>
                  ))}
                  {list.length === 0 && (
                    <tr><td colSpan="10" className="center muted" style={{ padding: 28 }}>ไม่พบใบเสร็จตามเงื่อนไขที่ระบุ</td></tr>
                  )}
                </tbody>
              </table>
            </div></div>

            {list.length > 0 && (
              <div className="pagination">
                <span className="muted" style={{ fontSize: 12 }}>
                  แสดง {(page - 1) * RC2_PER_PAGE + 1}–{Math.min(page * RC2_PER_PAGE, list.length)} จาก {list.length} รายการ
                </span>
                <span className="spacer" style={{ flex: 1 }} />
                <button className="btn sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>ก่อนหน้า</button>
                <span className="mono" style={{ fontSize: 12, padding: '0 6px' }}>{page} / {pages}</span>
                <button className="btn sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>ถัดไป</button>
              </div>
            )}

            <div className="ct-actionbar">
              <Icon name="info" size={13} />
              <span className="muted" style={{ fontSize: 12 }}>
                {selKeys.length > 0
                  ? <>เลือก <b style={{ color: 'var(--text)' }}>{selKeys.length}</b> ฉบับ · รวม <b className="mono" style={{ color: 'var(--text)' }}>฿ {rc2Money(total)}</b></>
                  : 'เลือกใบเสร็จที่ต้องการสั่งพิมพ์ซ้ำ'}
              </span>
              <span className="spacer" style={{ flex: 1 }} />
              <button className="btn" onClick={search}><Icon name="download" /> ดึงข้อมูล</button>
              <button className="btn primary" disabled={selKeys.length === 0} onClick={openPreview}>
                <Icon name="print" /> ดูตัวอย่าง / สั่งพิมพ์{selKeys.length > 0 ? ` (${selKeys.length})` : ''}
              </button>
            </div>
          </>
        )}
      </div>

      {preview && (
        <RcSheetPreviewModal
          title="ตัวอย่างสำเนาใบเสร็จรับเงิน (พิมพ์ย้อนหลัง)" subtitle="ระบบการเงิน · ปริ้นใบเสร็จย้อนหลัง"
          docs={preview.map(r => <RcReceiptDoc key={r.key} rec={r} copy />)}
          onClose={() => setPreview(null)} onPrint={doPrint} />
      )}
    </div>
  );
}

Object.assign(window, { RcFinStatusPage, RcReceiptHistoryPage, RcAmountRow });
