// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงิน — ควบคุมเงินสด (Cash control)
//  บันทึกการนำเงินสดเข้า / เบิกเงินสดออก ระหว่างลิ้นชักผู้ทำการ (teller)
//  กับเงินสดกลางของสหกรณ์ — เลือกผู้ร้องขอ → เลือกประเภทรายการ → ใส่จำนวนเงิน
//  แสดงยอด "เงินสหกรณ์คงเหลือ" หลังทำรายการ และเก็บประวัติรายการล่าสุด
// ════════════════════════════════════════════════════════════════════
const { useState: cclUseState, useMemo: cclUseMemo } = React;

const CCL_KEY = 'coop_cash_control_v1';
const CCL_OPENING_FALLBACK = 3803441.44; // ใช้เมื่อยังไม่มีการตั้งยอดยกไป
// เงินสดกลางยกมา = ยอดยกไปที่ใช้งานในหน้า "ตั้งยอดยกไป"
const cclOpening = () => { const a = window.cfActiveAmount ? window.cfActiveAmount() : null; return a ? a : { amount: CCL_OPENING_FALLBACK, date: '', id: '' }; };

// ประเภทรายการ — sign = ผลต่อเงินสดกลางของสหกรณ์
const CCL_TYPES = [
  { v: 'in',  l: 'นำเงินสดเข้าสหกรณ์', sign: +1, teller: -1, hint: 'ผู้ทำการนำเงินสดจากลิ้นชักส่งเข้าเงินสดกลาง' },
  { v: 'out', l: 'เบิกเงินสดจากสหกรณ์', sign: -1, teller: +1, hint: 'จ่ายเงินสดกลางให้ผู้ทำการเพื่อเปิด/เติมลิ้นชัก' },
];

// ผู้ทำการ + ลิ้นชัก จากหน้า "ตรวจสอบเงินสด" (รวมรายการควบคุมเงินสดของวันทำการแล้ว)
const cclTellers = () => (window.cashTellersLive ? window.cashTellersLive() : (window.CASH_TELLERS || []));
const cclSum = (rows) => (window.ccSum ? window.ccSum(rows || []) : (rows || []).reduce((s, r) => s + Number(r.amount || 0), 0));
const cclDrawer = (t) => (t && t.drawer === 'open') ? (cclSum(t.income) - cclSum(t.expense)) : 0;
const cclNum = (v) => Number(String(v || 0).replace(/,/g, '')) || 0;

// ช่องจำนวนเงิน — hover/focus ขอบเขียว (กรอกผิดยังเป็นขอบแดง)
if (!document.getElementById('ccl-amount-css')) {
  const st = document.createElement('style'); st.id = 'ccl-amount-css';
  st.textContent = '.cfg-input.ccl-amount:hover,.cfg-input.ccl-amount:focus{border-color:var(--primary)}'
    + '.cfg-input.ccl-amount.error,.cfg-input.ccl-amount.error:hover,.cfg-input.ccl-amount.error:focus{border-color:var(--danger)}';
  document.head.appendChild(st);
}
const cclLoad = () => { try { return JSON.parse(localStorage.getItem(CCL_KEY)) || []; } catch (e) { return []; } };
const cclSave = (list) => { try { localStorage.setItem(CCL_KEY, JSON.stringify(list)); } catch (e) {} };

function CclField({ label, hint, required, children, style }) {
  return (
    <div className="fbt-field" style={style}>
      <label className="fbt-lab">
        {label}{required && <span className="cfg-required"> *</span>}
        {hint && <span className="fbt-lab-hint"> {hint}</span>}
      </label>
      {children}
    </div>
  );
}

// ── โมดัลเลือกผู้ร้องขอ (ผู้ทำการ) — แบบระบบเก่า + ค้นหา · คนที่ปิดลิ้นชักเลือกไม่ได้ ──
function CclRequesterModal({ onPick, onClose }) {
  const all = cclTellers();
  const [c, setC] = cclUseState({ user: '', name: '' });
  const [rows, setRows] = cclUseState(all);
  const set = (k, v) => setC(x => ({ ...x, [k]: v }));
  const run = () => {
    const u = c.user.trim().toLowerCase(), nm = c.name.trim().toLowerCase();
    setRows(all.filter(t => (!u || t.user.toLowerCase().includes(u)) && (!nm || (t.name || '').toLowerCase().includes(nm))));
  };
  const reset = () => { setC({ user: '', name: '' }); setRows(all); };
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card gc-modal" role="dialog" aria-modal="true" style={{ width: 880 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="search" /></div>
          <div style={{ minWidth: 0 }}><h2>เลือกผู้ร้องขอ</h2>
            <div className="muted" style={{ fontSize: 11 }}>เลือกได้เฉพาะผู้ทำการที่เปิดลิ้นชักอยู่</div></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="gc-search-grid lb-search-grid">
            <label className="gc-sf">
              <span>1. รหัสผู้ใช้</span>
              <input value={c.user} onChange={e => set('user', e.target.value)} onKeyDown={e => e.key === 'Enter' && run()}
                     placeholder="เช่น ANANYAPORN" className="mono" autoFocus />
            </label>
            <label className="gc-sf">
              <span>2. ชื่อ–สกุล</span>
              <input value={c.name} onChange={e => set('name', e.target.value)} onKeyDown={e => e.key === 'Enter' && run()}
                     placeholder="ชื่อ-นามสกุล" />
            </label>
            <div className="gc-sf-actions">
              <button className="btn primary" onClick={run}>ค้นหา</button>
              <button className="btn" onClick={reset}>รีเซ็ต</button>
            </div>
          </div>
          <div className="gc-sub-title" style={{ marginTop: 4 }}>
            รายชื่อผู้ทำการ <span className="muted" style={{ fontWeight: 400 }}>· พบ {rows.length} คน · เปิดลิ้นชัก {rows.filter(t => t.drawer === 'open').length} คน</span>
          </div>
          <div className="table-wrap" key={'r' + rows.map(t => t.user).join(',')}><div className="table-scroll" style={{ maxHeight: 380 }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 170 }}>รหัสผู้ใช้</th>
                  <th>ชื่อ – สกุล</th>
                  <th className="center" style={{ width: 130 }}>ลิ้นชัก</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr><td colSpan={3} className="empty-state">ไม่พบผู้ใช้ที่ตรงกับเงื่อนไข</td></tr>
                )}
                {rows.map(t => {
                  const ok = t.drawer === 'open';
                  return (
                    <tr key={t.user} className={ok ? 'clickable' : ''} title={ok ? '' : 'ยังไม่เปิดลิ้นชัก — เลือกไม่ได้'}
                        style={ok ? undefined : { cursor: 'not-allowed', opacity: 0.55 }}
                        onClick={() => ok && onPick(t)}>
                      <td className="mono">{t.user}</td>
                      <td>{t.name}</td>
                      <td className="center"><span className={'pill ' + (ok ? 'ok' : 'neutral')}>{ok ? 'เปิด' : 'ปิด'}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div></div>
        </div>
      </div>
    </>
  );
}

function CashControlPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const today = window.ccWorkDate ? window.ccWorkDate() : new Date().toISOString().slice(0, 10);
  // รอบทำการ (เปิด/ปิดงานประจำวัน) — ยอดยกมาใช้ยอดของรอบที่เปิดงาน
  const dayStatus = window.DaySession ? window.DaySession.status() : { phase: 'open', session: null, carry: cclOpening().amount };
  const dayOpen = dayStatus.phase === 'open';
  const opening = dayStatus.session
    ? { amount: dayStatus.session.cashCarry, label: 'ยอดยกมา (เปิดงาน ' + window.fmt.date(dayStatus.session.date) + ')' }
    : { amount: dayStatus.carry != null ? dayStatus.carry : cclOpening().amount, label: 'ยอดยกมา (รอเปิดงานประจำวัน)' };
  const branch = (window.FCX_CURRENT_USER && window.FCX_CURRENT_USER.branch) || 'สำนักงานใหญ่';

  const [list, setList] = cclUseState(cclLoad);
  const [requester, setRequester] = cclUseState(null);
  const [txnType, setTxnType] = cclUseState('in');
  const [amount, setAmount] = cclUseState('');
  const [pickOpen, setPickOpen] = cclUseState(false);
  const [errs, setErrs] = cclUseState({});
  const [ask, setAsk] = cclUseState(false);

  const persist = (next) => { setList(next); cclSave(next); };

  // เงินสหกรณ์คงเหลือปัจจุบัน = ยกมา + ผลรวมของรายการที่บันทึกไว้
  const dayList = list.filter(r => r.txnDate === today);
  const coopBalance = cclUseMemo(
    () => dayList.reduce((s, r) => s + r.sign * r.amount, opening.amount),
    [list, opening.amount, today]
  );

  const type = CCL_TYPES.find(t => t.v === txnType);
  const amt = cclNum(amount);
  const reqLive = requester ? (cclTellers().find(t => t.user === requester.user) || requester) : null;
  const drawer = cclDrawer(reqLive);
  const coopAfter = coopBalance + type.sign * amt;
  const drawerAfter = drawer + type.teller * amt;

  const reset = () => { setRequester(null); setTxnType('in'); setAmount(''); setErrs({}); };

  const validate = () => {
    const e = {};
    if (!requester) e.requester = 'กรุณาเลือกผู้ร้องขอ';
    else if (requester.drawer !== 'open') e.requester = 'ผู้ร้องขอยังไม่เปิดลิ้นชัก';
    if (amt <= 0) e.amount = 'กรุณาระบุจำนวนเงินให้มากกว่า 0';
    else if (requester && requester.drawer === 'open' && type.v === 'in' && amt > drawer) e.amount = 'จำนวนเงินเกินเงินสดคงเหลือในลิ้นชัก (' + window.fmt.money(drawer, 2) + ' บาท)';
    else if (type.v === 'out' && amt > coopBalance) e.amount = 'จำนวนเงินเกินเงินสหกรณ์คงเหลือ (' + window.fmt.money(coopBalance, 2) + ' บาท)';
    setErrs(e);
    return Object.keys(e).length === 0;
  };
  const trySave = () => { if (!dayOpen) return; if (validate()) setAsk(true); };

  const save = () => {
    setAsk(false);
    if (!validate()) return;
    const seq = String(list.filter(r => r.txnDate === today).length + 1).padStart(4, '0');
    const id = 'CC-' + today.replace(/-/g, '').slice(2) + '-' + seq;
    const rec = {
      id, ts: new Date().toISOString(), txnDate: today, branch,
      type: type.v, typeLabel: type.l, sign: type.sign,
      user: requester.user, name: requester.name, amount: amt,
    };
    persist([rec, ...list]);
    audit.log && audit.log({
      action: 'create', module: 'การเงิน — ควบคุมเงินสด', target: `${id} · ${rec.name}`,
      summary: `${type.l} “${rec.name}” ${window.fmt.money(amt, 2)} บาท`,
    });
    const after = { drawer: drawerAfter, coop: coopAfter };
    reset();
    if (window.depSuccess) window.depSuccess({ title: 'บันทึกรายการเรียบร้อยแล้ว', desc: `${id} · ${type.l}`,
      lines: [['ผู้ร้องขอ', rec.name], ['จำนวนเงิน', window.fmt.money(amt, 2) + ' บาท'], ['เงินสดในลิ้นชักหลังทำรายการ', window.fmt.money(after.drawer, 2) + ' บาท'], ['เงินสหกรณ์คงเหลือ', window.fmt.money(after.coop, 2) + ' บาท']] });
    else onToast && onToast(`บันทึกรายการ ${id} เรียบร้อย — ${type.l} ${window.fmt.money(amt, 2)} บาท`);
  };

  const sorted = [...dayList].sort((a, b) => (a.ts < b.ts ? 1 : -1));
  const open = requester && requester.drawer === 'open';

  return (
    <div data-screen-label="หน้าควบคุมเงินสด (การเงิน)">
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
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ควบคุมเงินสด</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, maxWidth: 760 }}>
            บันทึกการนำเงินสดเข้า–เบิกเงินสดออก ระหว่างลิ้นชักผู้ทำการกับเงินสดกลางของสหกรณ์
          </div>
        </div>
        <span className="spacer" style={{ flex: 1 }} />
        <button className="btn sm" data-keep-top="" onClick={reset}>ล้างข้อมูล</button>
        <button className="btn primary sm" data-keep-top="" disabled={!dayOpen} title={dayOpen ? '' : 'บันทึกได้เมื่อเปิดงานประจำวันอยู่'} onClick={trySave}>บันทึกรายการ</button>
      </div>

      {/* ── ฟอร์มควบคุมเงินสด ── */}
      {dayStatus.phase === 'fresh' && (
        <div className="dayopen-warn"><Icon name="info" size={16} /> ยังไม่ได้เปิดงานประจำวัน — ต้องไปที่ “เปิดงานประจำวัน” ก่อน จึงจะบันทึกรายการควบคุมเงินสดได้</div>
      )}
      {dayStatus.phase === 'closed' && (
        <div className="dayopen-warn"><Icon name="info" size={16} /> ปิดงานประจำวันที่ {window.fmt.date(today)} แล้ว — บันทึกรายการควบคุมเงินสดเพิ่มไม่ได้</div>
      )}
      {dayStatus.phase === 'prevUnclosed' && (
        <div className="dayopen-warn"><Icon name="info" size={16} /> ยังมีรอบทำการวันก่อนที่ยังไม่ปิดงาน — ต้อง “ปิดงานประจำวัน” ของรอบนั้นก่อน</div>
      )}
      <div className="search-card fbt-card">
        <div className="section-head" style={{ marginBottom: 14 }}>
          <span className="head-bar" /><h3>การเงิน (ควบคุมเงินสด)</h3>
        </div>
        <div className="fbt-grid">
          <CclField label="วันที่ทำรายการ" hint="(วันทำการ)">
            <input className="cfg-input fbt-ro" value={window.fmt.date(today)} readOnly />
          </CclField>
          <CclField label="สาขา">
            <input className="cfg-input fbt-ro" value={branch} readOnly />
          </CclField>
          <CclField label="สถานะ">
            <input className="cfg-input fbt-ro" value={requester ? (open ? 'เปิดลิ้นชัก' : 'ปิดลิ้นชัก') : ''}
                   readOnly placeholder="—" />
          </CclField>

          <CclField label="ผู้ร้องขอ" required style={{ gridColumn: 'span 2' }}>
            <button type="button" className={'gc-member-trigger lb-trigger' + (errs.requester ? ' error' : '')} onClick={() => setPickOpen(true)}
                    style={errs.requester ? { borderColor: 'var(--danger)' } : undefined}>
              {requester ? (
                <>
                  <span className="gc-mt-code mono">{requester.user}</span>
                  <span className="gc-mt-name" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{requester.name}</span>
                  <span className="lb-change" style={{ marginLeft: 'auto' }}><Icon name="search" size={13} /> เปลี่ยน</span>
                </>
              ) : (
                <>
                  <span className="muted" style={{ flex: '1 1 auto', minWidth: 0, textAlign: 'left' }}>คลิกเพื่อค้นหาเจ้าหน้าที่การเงิน…</span>
                  <span className="gc-dots" style={{ marginLeft: 'auto', flex: '0 0 auto' }}>…</span>
                </>
              )}
            </button>
            {errs.requester && <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4 }}>{errs.requester}</div>}
          </CclField>
          <CclField label="เงินสดคงเหลือ" hint="(ในลิ้นชักผู้ร้องขอ)">
            <input className="cfg-input fbt-ro mono" style={{ textAlign: 'right' }}
                   value={requester && open ? window.fmt.money(drawer, 2) : ''} readOnly placeholder="—" />
          </CclField>
        </div>

        <div className="section-head" style={{ margin: '14px 0 12px' }}>
          <span className="head-bar" /><h3>รายละเอียดรายการ</h3>
        </div>
        <div className="fbt-grid">
          <CclField label="ประเภทรายการ" required>
            <select className="cfg-input" value={txnType} onChange={e => setTxnType(e.target.value)}>
              {CCL_TYPES.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
            </select>
            <div className="muted" style={{ fontSize: 11.5, lineHeight: 1.5, marginTop: 4 }}>
              <Icon name="info" size={12} /> {type.hint}
            </div>
          </CclField>
          <CclField label="จำนวนเงินในครั้งนี้" required>
            <input className={'cfg-input mono ccl-amount' + (errs.amount ? ' error' : '')} type="number" inputMode="decimal" min="0" step="0.01"
                   value={amount} onChange={e => { setAmount(e.target.value); if (errs.amount) setErrs(x => ({ ...x, amount: '' })); }} placeholder="0.00"
                   style={{ textAlign: 'right', fontSize: 16, fontWeight: 700, height: 32, boxSizing: 'border-box', background: 'var(--success-50, #f0f7f2)' }} />
            {errs.amount && <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4 }}>{errs.amount}</div>}
          </CclField>
        </div>

        {/* สรุปหลังทำรายการ */}
        <div className="ccl-preview" style={{ marginTop: 12 }}>
          <div className="ccl-prev-cell" style={{ padding: '10px 16px' }}>
            <div className="ccl-prev-lab">เงินสดในลิ้นชักหลังทำรายการ</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
              <span className="ccl-prev-val mono" style={{ fontSize: 20 }}>{requester && open ? window.fmt.money(drawerAfter, 2) : '—'}</span>
              <span className="muted" style={{ fontSize: 12 }}>ปัจจุบัน <span className="mono">{requester && open ? window.fmt.money(drawer, 2) : '—'}</span></span>
            </div>
          </div>
          <div className="ccl-prev-arrow"><Icon name={type.v === 'in' ? 'chevRight' : 'chevLeft'} size={18} /></div>
          <div className="ccl-prev-cell accent" style={{ padding: '10px 16px' }}>
            <div className="ccl-prev-lab">เงินสหกรณ์คงเหลือหลังทำรายการ</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
              <span className="ccl-prev-val mono" style={{ fontSize: 20 }}>{window.fmt.money(amt ? coopAfter : coopBalance, 2)}</span>
              <span className="muted" style={{ fontSize: 12 }}>ปัจจุบัน <span className="mono">{window.fmt.money(coopBalance, 2)}</span></span>
            </div>
          </div>
        </div>
      </div>

      {/* ── ประวัติรายการล่าสุด ── */}
      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="section-head" style={{ marginBottom: 12 }}>
          <span className="head-bar" /><h3>รายการควบคุมเงินสด</h3>
          <span className="spacer" style={{ flex: 1 }} />
          <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>รายการวันที่ {window.fmt.date(today)} · {opening.label} {window.fmt.money(opening.amount, 2)} บาท · {sorted.length} รายการ</span>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 880 }}>
            <thead>
              <tr>
                <th className="center" style={{ width: 60 }}>ลำดับ</th>
                <th style={{ width: 140 }}>เลขที่</th>
                <th className="center" style={{ width: 110 }}>วันที่</th>
                <th style={{ minWidth: 180 }}>ประเภทรายการ</th>
                <th style={{ width: 130 }}>ผู้ร้องขอ</th>
                <th style={{ minWidth: 160 }}>ชื่อ – สกุล</th>
                <th className="right" style={{ width: 150 }}>จำนวนเงิน (บาท)</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 && (
                <tr><td colSpan={7} className="center muted" style={{ padding: '32px 12px' }}>ไม่พบข้อมูล</td></tr>
              )}
              {sorted.map((rec, i) => (
                <tr key={rec.id}>
                  <td className="center mono">{i + 1}</td>
                  <td className="mono">{rec.id}</td>
                  <td className="center mono">{window.fmt.date(rec.txnDate)}</td>
                  <td>
                    <span className={"chip " + (rec.sign > 0 ? 'success' : 'warn')} style={{ marginRight: 6 }}>
                      {rec.sign > 0 ? 'นำเข้า' : 'เบิกออก'}
                    </span>{rec.typeLabel}
                  </td>
                  <td className="mono">{rec.user}</td>
                  <td>{rec.name}</td>
                  <td className="right mono" style={{ fontWeight: 600, color: rec.sign > 0 ? 'var(--success)' : 'var(--danger)' }}>
                    {rec.sign > 0 ? '+' : '−'}{window.fmt.money(rec.amount, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      </div>

      {ask && window.DepConfirmModal && (
        <window.DepConfirmModal title={'ยืนยัน' + type.l}
          lines={[['วันที่ทำรายการ', window.fmt.date(today)], ['ผู้ร้องขอ', (requester && requester.name) || ''], ['ประเภทรายการ', type.l],
                  ['เงินสดในลิ้นชักหลังทำรายการ', window.fmt.money(drawerAfter, 2)], ['เงินสหกรณ์คงเหลือหลังทำรายการ', window.fmt.money(coopAfter, 2)],
                  ['จำนวนเงิน', window.fmt.money(amt, 2) + ' บาท']]}
          okLabel="บันทึกรายการ" onOk={save} onClose={() => setAsk(false)} />
      )}
      {pickOpen && (
        <CclRequesterModal
          onPick={(t) => { setRequester(t); setPickOpen(false); setErrs(e => ({ ...e, requester: '' })); }}
          onClose={() => setPickOpen(false)} />
      )}
    </div>
  );
}

Object.assign(window, { CashControlPage });
