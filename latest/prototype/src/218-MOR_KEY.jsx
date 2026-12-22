// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงิน — ลงรับธนาณัติ (ขั้นที่ 1 ของลำดับงาน ลงรับธนาณัติ → ธนาณัติ)
//  ลงรับเมื่อได้รับธนาณัติ / ตั๋วแลกเงินไปรษณีย์: สมาชิก · ประเภท · ค่าธรรมเนียม · จำนวนเงิน · สถานะ
//  รายการที่ลงรับแล้วจะไปให้เลือกแจกแจงที่เมนู “ธนาณัติ” · เปลี่ยนสถานะขึ้นเงินได้ที่ทะเบียนลงรับ
// ════════════════════════════════════════════════════════════════════
const { useState: morUseState, useMemo: morUseMemo } = React;

const MOR_KEY = 'mo_receive_v1';
const morToday = () => new Date().toISOString().slice(0, 10);
const morNum = (v) => Number(String(v || 0).replace(/,/g, '')) || 0;
const morUser = () => (window.depOpsUser ? window.depOpsUser() : (window.FCX_CURRENT_USER && window.FCX_CURRENT_USER.name) || 'จันทร์เพ็ญ มาลี');
const morPayTypes = () => window.MO_PAY_TYPES || ['ธนาณัติ', 'ตั๋วแลกเงินไปรษณีย์'];
const morStatuses = () => window.MO_CASH_STATUS || { pending: { l: 'รอขึ้นเงิน', pill: 'warn' }, cashed: { l: 'ขึ้นเงินแล้ว', pill: 'ok' } };
const morMembers = () => (window.moMembers ? window.moMembers() : (window.DN_MEMBERS || []));

// ตัวอย่าง (ยังไม่เคยบันทึก): ลงรับของธนาณัติตัวอย่างทุกใบ + รายการที่ยังไม่แจกแจง 2 รายการ
function morSeed() {
  const mos = window.MONEY_ORDER_SEED || [];
  const be = new Date().getFullYear() + 543;
  const out = mos.slice().reverse().map((m, i) => ({
    id: `MOR-${be}-${String(i + 1).padStart(4, '0')}`, transferDate: m.transferDate, recordDate: m.transferDate, sysDate: m.transferDate,
    memberCode: m.memberCode || '', memberName: m.memberName || '—', deptCode: m.deptCode || '', dept: m.dept || '',
    payType: m.payType, fee: Number(m.fee) || 0, status: m.cashStatus || 'pending',
    amount: window.moItemsTotal ? window.moItemsTotal(m.items) : 0, moId: m.id, by: m.by || 'จันทร์เพ็ญ มาลี', createdAt: (m.transferDate || '') + 'T09:00:00',
  }));
  const dn = window.DN_MEMBERS || [];
  [[1, 3500, 'ธนาณัติ'], [2, 12000, 'ตั๋วแลกเงินไปรษณีย์']].forEach(([k, amt, pt], j) => {
    const m = dn[k]; if (!m) return;
    out.push({ id: `MOR-${be}-${String(out.length + 1).padStart(4, '0')}`, transferDate: morToday(), recordDate: morToday(), sysDate: morToday(),
      memberCode: m.code, memberName: m.name, deptCode: m.deptCode, dept: m.dept, payType: pt, fee: j ? 15 : 0, status: 'pending',
      amount: amt, moId: '', by: 'จันทร์เพ็ญ มาลี', createdAt: new Date(Date.now() - (2 - j) * 60000).toISOString() });
  });
  return out;
}
const morLoad = () => {
  try { const s = localStorage.getItem(MOR_KEY); if (s) return JSON.parse(s) || []; } catch (e) {}
  return morSeed();
};
const morSave = (l) => { try { localStorage.setItem(MOR_KEY, JSON.stringify(l)); } catch (e) {} };
const morNextNo = (list) => {
  const be = new Date().getFullYear() + 543;
  const prefix = `MOR-${be}-`;
  const max = list.reduce((m, r) => {
    const n = String(r.id || '').startsWith(prefix) ? parseInt(r.id.slice(prefix.length), 10) : 0;
    return Math.max(m, isNaN(n) ? 0 : n);
  }, 0);
  return prefix + String(max + 1).padStart(4, '0');
};

function MorCell({ label, required, span, children }) {
  return (
    <div className="icr-fld" style={{ minWidth: 0, width: 'auto', gridColumn: span ? `span ${span}` : undefined }}>
      <span className="icr-fld-l">{label}{required && <span className="cfg-required"> *</span>}</span>
      {children}
    </div>
  );
}
function MorRO({ value, mono, placeholder, auto }) {
  const empty = value === undefined || value === null || value === '';
  return (
    <div className={'icr-ro' + (mono ? ' mono' : '') + (auto ? ' icr-auto' : '') + (empty ? ' empty' : '')}>
      {empty ? (placeholder || '—') : value}
    </div>
  );
}
function MorDateField({ value, onChange }) {
  const T = window.ThaiDateField;
  if (T) return <T value={value || ''} onChange={onChange} />;
  return <ErpDate value={value || ''} onChange={(v) => ((e) => onChange(e.target.value))({ target: { value: v } })} className="cfg-input" />;
}

function MoReceiveForm({ nextNo, onSave, onCancel, onToast }) {
  const fmt = window.fmt;
  const today = morToday();

  const [member, setMember]       = morUseState(null);
  const [transferDate, setTDate]  = morUseState(today);
  const [recordDate, setRDate]    = morUseState(today);
  const [payType, setPayType]     = morUseState(morPayTypes()[0]);
  const [fee, setFee]             = morUseState(0);
  const [status, setStatus]       = morUseState('pending');
  const [amount, setAmount]       = morUseState(0);
  const [error, setError]         = morUseState('');

  const deptLabel = member ? window.affilLabel(member.deptCode, member.dept) : '';
  const net = morNum(amount) - morNum(fee);
  const statuses = morStatuses();

  const submit = () => {
    if (!member) { setError('กรุณาค้นหาและเลือกสมาชิกก่อนบันทึก'); return; }
    if (morNum(amount) <= 0) { setError('กรุณาระบุจำนวนเงินให้ถูกต้อง'); return; }
    if (morNum(fee) > morNum(amount)) { setError('ค่าธรรมเนียมต้องไม่เกินจำนวนเงินธนาณัติ'); return; }
    setError('');
    const rec = {
      id: nextNo, transferDate, recordDate, sysDate: today,
      memberCode: member.code, memberName: member.name,
      deptCode: member.deptCode, dept: member.dept,
      payType, fee: morNum(fee), status, amount: morNum(amount), moId: '',
      by: morUser(), createdAt: new Date().toISOString(),
    };
    const lines = [['ทะเบียน', rec.memberCode + ' · ' + rec.memberName], ['ประเภท', rec.payType], ['จำนวนเงิน', fmt.money(rec.amount, 2) + ' บาท'],
      ['ค่าธรรมเนียม', fmt.money(rec.fee, 2) + ' บาท'], ['สถานะ', (statuses[status] || {}).l || status]];
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยืนยันลงรับธนาณัติ', lines, okLabel: 'ยืนยันลงรับ', onOk: () => onSave(rec) });
    else onSave(rec);
  };
  const dirty = !!(member || morNum(amount) || morNum(fee));
  const clearForm = () => {
    if (!dirty) { onCancel(); return; }
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ล้างข้อมูลบนหน้าจอ?', lines: [['ข้อมูลที่กรอกไว้', 'จะถูกล้างทั้งหมด (ยังไม่ได้บันทึก)']], okLabel: 'ล้างหน้าจอ', tone: 'danger', onOk: onCancel });
    else onCancel();
  };

  return (
    <div data-screen-label="ลงรับธนาณัติ">
      <div className="page-actions dep-open-sticky" ref={(el) => {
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
      }}>
        <div className="icr-form-title">
          <span className="icr-form-ico"><Icon name="mail" size={20} /></span>
          <div>
            <h1>ลงรับธนาณัติ</h1>
            <div className="icr-form-sub">ระบบงานการเงิน · ลงรับธนาณัติ / ตั๋วแลกเงินไปรษณีย์ที่สมาชิกส่งมาชำระ</div>
          </div>
        </div>
        <span className="spacer" />
        <div className="dep-open-toolbar">
          <button className="btn sm" data-keep-top="" style={{ justifyContent: 'center' }} onClick={clearForm}>ล้างหน้าจอ</button>
          <button className="btn primary sm" data-keep-top="" onClick={submit}><Icon name="check" size={14} /> บันทึกลงรับ</button>
        </div>
      </div>

      {error && (<div className="sr-error" style={{ marginBottom: 12 }}><Icon name="info" size={14} /> {error}</div>)}

      <div className="po-top-grid">
        <div className="search-card icr-sec">
          <div className="section-head"><span className="head-bar" /><h3>ข้อมูลการลงรับ</h3></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '12px 16px' }}>
            <MorCell label="เลขที่เอกสาร"><MorRO value={nextNo} mono auto /></MorCell>
            <MorCell label="วันที่โอน" required><MorDateField value={transferDate} onChange={setTDate} /></MorCell>
            <MorCell label="วันที่บันทึก" required><MorDateField value={recordDate} onChange={setRDate} /></MorCell>

            <MorCell label="ทะเบียน" required>
              <div className="mo-member-cell" style={{ minWidth: 0, whiteSpace: 'nowrap' }}>
                <MemberSearchField member={member} onPick={setMember}
                  source={morMembers()} searchFn={(c) => window.msSearchMembers(morMembers(), c)}
                  title="ค้นหาสมาชิก — ลงรับธนาณัติ" changeLabel="เปลี่ยน" placeholder="ค้นหาเลขทะเบียน / ชื่อ…" />
              </div>
            </MorCell>
            <MorCell label="ชื่อ-สกุล" span={2}><MorRO value={member ? member.name : ''} placeholder="—" /></MorCell>

            <MorCell label="สังกัด"><MorRO value={deptLabel} placeholder="—" /></MorCell>
            <MorCell label="วันที่ปัจจุบัน"><MorRO value={fmt.date(today)} /></MorCell>
            <MorCell label="ผู้ทำรายการ"><MorRO value={morUser()} /></MorCell>

            <MorCell label="ประเภท" required>
              <select className="cfg-input" value={payType} onChange={(e) => setPayType(e.target.value)}>
                {morPayTypes().map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </MorCell>
            <MorCell label="ค่าธรรมเนียม">
              <input className="cfg-input mono" style={{ textAlign: 'right' }} inputMode="decimal"
                     value={fmt.money(morNum(fee), 2)} onFocus={(e) => e.target.select()}
                     onChange={(e) => setFee(morNum(e.target.value.replace(/[^\d.]/g, '')))} />
            </MorCell>
            <MorCell label="สถานะ" required>
              <select className="cfg-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                {Object.keys(statuses).filter(k => k !== 'returned').map(k => <option key={k} value={k}>{statuses[k].l}</option>)}
              </select>
            </MorCell>
          </div>
        </div>

        <div className="po-total-card">
          <div className="po-total-head"><span>จำนวนเงิน</span><Icon name="mail" size={14} /></div>
          <input className="mor-amt-input mono" inputMode="decimal"
                 value={fmt.money(morNum(amount), 2)} onFocus={(e) => e.target.select()}
                 onChange={(e) => setAmount(morNum(e.target.value.replace(/[^\d.]/g, '')))} />
          <div className="po-total-unit">บาท</div>
          <div className="po-total-break">
            <div><span>ค่าธรรมเนียม</span><b>{fmt.money(morNum(fee), 2)}</b></div>
            <div><span>ยอดสุทธิที่ขึ้นเงิน</span><b>{fmt.money(net, 2)}</b></div>
            <div><span>สถานะ</span><b>{(statuses[status] || {}).l || '—'}</b></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MoReceivePage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const fmt = window.fmt;
  const [list, setList] = morUseState(morLoad);
  const [formKey, setFormKey] = morUseState(0);
  const [q, setQ] = morUseState('');
  const statuses = morStatuses();

  const persist = (next) => { setList(next); morSave(next); };

  const saveNew = (rec) => {
    persist([rec, ...list]);
    audit.log && audit.log({ action: 'create', module: 'การเงิน — ลงรับธนาณัติ', target: rec.id,
      summary: `ลงรับธนาณัติ ${rec.id} · ${rec.memberName} · ${fmt.money(rec.amount, 2)} บาท` });
    onToast && onToast(`ลงรับธนาณัติ ${rec.id} เรียบร้อยแล้ว`);
    setFormKey(k => k + 1);
  };
  // เปลี่ยนสถานะการขึ้นเงิน (รอขึ้นเงิน → ขึ้นเงินแล้ว / ตีคืน) — ธนาณัติที่ผูกไว้แสดงตาม
  const setStatus = (rec, kind) => {
    const go = () => {
      persist(list.map(r => r.id === rec.id ? { ...r, status: kind, statusAt: morToday(), statusBy: morUser() } : r));
      if (rec.moId && window.moLoad && window.moSave) window.moSave(window.moLoad().map(m => m.id === rec.moId ? { ...m, cashStatus: kind } : m));
      audit.log && audit.log({ action: 'update', module: 'การเงิน — ลงรับธนาณัติ', target: rec.id,
        summary: `${kind === 'cashed' ? 'ขึ้นเงิน' : 'ตีคืน'}ธนาณัติ ${rec.id} · ${rec.memberName} · ${fmt.money(rec.amount, 2)} บาท` });
      onToast && onToast(`${kind === 'cashed' ? 'บันทึกขึ้นเงิน' : 'บันทึกตีคืน'} ${rec.id} เรียบร้อย`);
    };
    const lines = [['เลขที่เอกสาร', rec.id], ['ทะเบียน', rec.memberCode + ' · ' + rec.memberName], ['จำนวนเงิน', fmt.money(rec.amount, 2) + ' บาท']];
    if (window.depAskConfirm) window.depAskConfirm({ title: kind === 'cashed' ? 'ยืนยันขึ้นเงินธนาณัติ' : 'ยืนยันตีคืนธนาณัติ', lines,
      okLabel: kind === 'cashed' ? 'ยืนยันขึ้นเงิน' : 'ยืนยันตีคืน', tone: kind === 'cashed' ? undefined : 'danger', onOk: go });
    else go();
  };

  const sorted = morUseMemo(() => {
    const n = q.trim().toLowerCase();
    return [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .filter(r => !n || [r.id, r.memberCode, r.memberName, r.moId].some(v => String(v || '').toLowerCase().includes(n)));
  }, [list, q]);
  const openCount = list.filter(r => !r.moId && r.status !== 'returned').length;

  return (
    <div>
      <MoReceiveForm key={formKey} nextNo={morNextNo(list)} onSave={saveNew} onCancel={() => setFormKey(k => k + 1)} onToast={onToast} />

      <div className="search-card" style={{ marginTop: 16 }}>
        <div className="section-head"><span className="head-bar" /><h3>ทะเบียนลงรับธนาณัติ</h3>
          <span className="muted" style={{ fontSize: 11 }}>{list.length} รายการ</span>
        </div>
        <div className="toolbar" style={{ marginBottom: 10 }}>
        <div className="search" style={{ height: 32, flex: '0 1 420px', minWidth: 0, boxSizing: 'border-box' }}>
          <Icon name="search" size={14} />
          <input value={q} onChange={(e) => setQ(e.target.value)} style={{ height: 30, width: '100%', minWidth: 0 }} placeholder="ค้นหาเลขที่เอกสาร / ทะเบียน / ชื่อ" />
        </div>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 960, width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: 140 }}>เลขที่เอกสาร</th>
                <th style={{ width: 100 }}>วันที่โอน</th>
                <th style={{ minWidth: 180 }}>สมาชิก</th>
                <th style={{ width: 130 }}>ประเภท</th>
                <th className="right" style={{ width: 110 }}>ค่าธรรมเนียม</th>
                <th className="right" style={{ width: 120 }}>จำนวนเงิน</th>
                <th className="center" style={{ width: 120 }}>การแจกแจง</th>
                <th className="center" style={{ width: 110 }}>สถานะ</th>
                <th className="center" style={{ width: 70 }}>ประวัติ</th>
                <th className="center" style={{ width: 150 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 && <tr><td colSpan={10} className="center muted" style={{ padding: '26px 12px' }}>ยังไม่มีรายการ</td></tr>}
              {sorted.map(rec => {
                const st = statuses[rec.status] || { l: rec.status, pill: 'neutral' };
                return (
                  <tr key={rec.id}>
                    <td className="mono" style={{ fontSize: 12 }}>{rec.id}</td>
                    <td className="mono" style={{ fontSize: 12 }}>{fmt.date(rec.transferDate)}</td>
                    <td>{rec.memberName}{rec.memberCode && <span className="muted mono" style={{ fontSize: 11 }}> · {rec.memberCode}</span>}</td>
                    <td>{rec.payType}</td>
                    <td className="right mono">{fmt.money(rec.fee, 2)}</td>
                    <td className="right mono" style={{ fontWeight: 600 }}>{fmt.money(rec.amount, 2)}</td>
                    <td className="center">
                      {rec.moId ? <><span className="pill ok">แจกแจงแล้ว</span><div className="muted mono" style={{ fontSize: 10.5, marginTop: 2 }}>{rec.moId}</div></>
                        : rec.status === 'returned' ? <span className="muted">—</span>
                        : <span className="pill warn">ยังไม่แจกแจง</span>}
                    </td>
                    <td className="center"><span className={'pill ' + st.pill}>{st.l}</span></td>
                    <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติธนาณัติ" module={['การเงิน — ลงรับธนาณัติ']} code={rec.id} name={rec.memberName} smp={'ลงรับธนาณัติ ' + fmt.money(rec.amount, 2) + ' บาท'} />}</td>
                    <td className="center">
                      {rec.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                          <button className="btn sm primary" onClick={() => setStatus(rec, 'cashed')}><Icon name="check" size={12} /> ขึ้นเงิน</button>
                          <button className="btn sm danger" onClick={() => setStatus(rec, 'returned')}>ตีคืน</button>
                        </div>
                      ) : <span className="muted" style={{ fontSize: 11 }}>{rec.statusAt ? fmt.date(rec.statusAt) : '—'}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
      </div>
    </div>
  );
}

Object.assign(window, { MoReceivePage, morLoad, morSave });
