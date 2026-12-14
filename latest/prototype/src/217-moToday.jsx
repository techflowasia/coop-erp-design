// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงิน — ธนาณัติ (Postal Money Order)
//  ────────────────────────────────────────────────────────────────────
//  ทะเบียนรับธนาณัติ (list) · แบบฟอร์มบันทึกธนาณัติ (form) · รายละเอียด (view)
//  ค่าคงที่ + helpers จาก data-money-order.js · ใช้ MemberSearchField / DN_MEMBERS
// ════════════════════════════════════════════════════════════════════
const { useState: moUseState, useMemo: moUseMemo } = React;

// วันทำการ (จากเปิดงานประจำวัน) — ใช้เป็นวันที่โอนเหมือนระบบเดิม
const moToday = () => {
  if (window.DaySession && window.DaySession.todayISO) return window.DaySession.todayISO();
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const moNum = (v) => Number(String(v).replace(/,/g, '')) || 0;

// รายชื่อที่ทำการไปรษณีย์ (ตามระบบเดิม: รหัส + ชื่อ) — เพิ่มจากรายการเดิม เรียงตามรหัส
(function () {
  const legacy = [
    ['10342', 'ปณ.ศูนย์ประชุมแห่งชาติสิริกิติ์'], ['10400', 'ปณ.สามเสนใน'], ['10401', 'ปณ.ราชเทวี'], ['10402', 'ปณ.มักกะสัน'],
    ['10403', 'ปณ.ไทยพาณิชย์'], ['10404', 'ปณ.ประดิพัทธ์'], ['10405', 'ปณ.อุรุพงษ์'], ['10407', 'ปณ.ดินแดง'],
    ['10409', 'ปณ.ประตูน้ำ'], ['10411', 'ปณ.กระทรวงการคลัง'], ['10500', 'ปณ.บางรัก'], ['10501', 'ที่ทำการไปรษณีย์กลาง (ปณก.)'],
    ['10503', 'ปณ.จิวเวลรี่เทรดเซ็นเตอร์'], ['10506', 'ปณ.พัฒนพงษ์'],
  ].map(([zip, name]) => ({ zip, name }));
  const have = new Set(legacy.map(p => p.zip));
  window.MO_POST_OFFICES = legacy.concat((window.MO_POST_OFFICES || []).filter(p => !have.has(p.zip)))
    .sort((a, b) => a.zip.localeCompare(b.zip));
})();
// สมาชิกสำหรับค้นหา = ทะเบียนตัวอย่างการเงิน (มีสัญญาเงินกู้) + ทะเบียนสมาชิกจริง
window.moMembers = () => {
  const dn = window.DN_MEMBERS || [];
  const seen = new Set(dn.map(m => m.code));
  return dn.concat((window.MEMBERS_LIST || []).filter(m => !seen.has(m.code)));
};
// เลขที่สัญญา / ทะเบียนหุ้น / บัญชีเงินฝาก — ดึงจากข้อมูลจริงของสมาชิก
(function () {
  const num = (c) => String(Number(String(c || '').replace(/\D/g, '')) || '');
  const nm = (s) => String(s || '').replace(/^(นาย|นางสาว|นาง|น\.ส\.)\s*/, '').replace(/\s+/g, ' ').trim();
  const money = (n) => (window.fmt ? window.fmt.money(n, 2) : String(n));
  window.moRefCandidates = function (type, member) {
    const cat = window.moRefCategory ? window.moRefCategory(type) : null;
    if (!cat || !member) return [];
    if (cat === 'loan') {
      const dn = (window.DN_MEMBERS || []).find(m => m.code === member.code);
      return ((member.debts && member.debts.length ? member.debts : (dn && dn.debts)) || []).map(d => ({
        ref: d.contractNo, label: d.type, status: d.status,
        sub: `คงเหลือ ฿${money(d.principalRemaining)} · งวด ${d.paidTerms}/${d.totalTerms}`,
      }));
    }
    if (cat === 'share') {
      const si = window.shcShareInfo ? window.shcShareInfo(member) : null;
      return [{ ref: member.code, label: 'ทะเบียนหุ้น (เลขสมาชิก)',
        sub: `ทุนเรือนหุ้นสะสม ฿${money(member.shares || 0)}` + (si ? ` · ส่งเดือนละ ฿${money(si.perMonth)}` : '') }];
    }
    if (cat === 'deposit') {
      const accs = window.depTxnLoadAccounts ? window.depTxnLoadAccounts() : [];
      const n = nm(member.name);
      const mine = accs.filter(a => a.status === 'active' && (num(a.member) === num(member.code)
        || (n && (nm(a.name) === n || n.startsWith(nm(a.name) + ' ')))));
      const sp = type === 'savingsp';
      return mine.filter(a => {
        const t = String(a.type || '');
        if (String(a.typeCode) === '14' || /ประจำ/.test(t)) return false;
        return sp ? /พิเศษ/.test(t) : (/ออมทรัพย์/.test(t) && !/พิเศษ/.test(t));
      }).map(a => ({ ref: a.accNo, label: a.type, sub: `ยอดคงเหลือ ฿${money(a.balance)}` }));
    }
    return [];
  };
})();

// ช่องวันที่แบบไทย (วว/ดด/ปปปป) — เหมือนหน้าอื่น
function MoDateField({ value, onChange }) {
  const T = window.ThaiDateField;
  if (T) return <T value={value || ''} onChange={onChange} />;
  return <ErpDate value={value || ''} onChange={(v) => ((e) => onChange(e.target.value))({ target: { value: v } })} className="cfg-input" />;
}

// ── ฟิลด์ (label เล็กด้านบน + control) ──────────────────────────────
function MoFld({ label, w, grow, required, children }) {
  const style = grow ? { flex: '1 1 0', minWidth: w || 120 } : { width: w || 150 };
  return (
    <div className="icr-fld" style={style}>
      <span className="icr-fld-l">{label}{required && <span className="cfg-required"> *</span>}</span>
      {children}
    </div>
  );
}
if (!document.getElementById('mo-grid-css')) {
  const st = document.createElement('style'); st.id = 'mo-grid-css';
  st.textContent = '.mo-member-cell *{white-space:nowrap}.mo-member-cell input{text-overflow:ellipsis}';
  document.head.appendChild(st);
}
// ช่องในตาราง 3 คอลัมน์ (กว้างเท่ากัน ตรงแนว)
function MoCell({ label, required, children }) {
  return (
    <div className="icr-fld" style={{ minWidth: 0, width: 'auto' }}>
      <span className="icr-fld-l">{label}{required && <span className="cfg-required"> *</span>}</span>
      {children}
    </div>
  );
}
function MoRO({ value, mono, placeholder, auto }) {
  const empty = value === undefined || value === null || value === '';
  return (
    <div className={'icr-ro' + (mono ? ' mono' : '') + (auto ? ' icr-auto' : '') + (empty ? ' empty' : '')}>
      {empty ? (placeholder || '—') : value}
    </div>
  );
}
// ช่องกรอกจำนวนเงินในตาราง
function MoAmt({ value, onChange }) {
  return (
    <input type="text" inputMode="decimal" className="cfg-input mono po-amt"
      value={window.fmt.money(moNum(value), 2)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => onChange(moNum(e.target.value.replace(/[^\d.]/g, '')))} />
  );
}

// ── ช่องอ้างอิง "เลขที่ สัญญา/เงินฝาก" — ค้นหา + popup เลือกรายการ ────
//   รายการที่ให้เลือกกรองตาม "ประเภท" ของแถว (loan/share/deposit) และสมาชิกที่เลือก
function MoRefPickModal({ type, member, onPick, onClose }) {
  const dt = window.moDetailType(type);
  const all = moUseMemo(() => window.moRefCandidates(type, member), [type, member]);
  const [q, setQ] = moUseState('');
  const [dirty, setDirty] = moUseState(false);
  const results = moUseMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return all;
    return all.filter(r => (r.ref + ' ' + r.label + ' ' + (r.sub || '')).toLowerCase().includes(s));
  }, [q, all]);
  const onSearch = (v) => { setQ(v); setDirty(true); };
  const reset = () => { setQ(''); setDirty(false); };
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card list-modal gc-modal" role="dialog" aria-modal="true" style={{ width: 880 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="search" /></div>
          <h2>ค้นหา{dt.refLabel} — {dt.l}</h2>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="gc-search-grid lb-search-grid">
            <label className="gc-sf gc-sf-wide">
              <span>{dt.refLabel}</span>
              <input value={q} onChange={(e) => onSearch(e.target.value)} autoFocus
                     placeholder={`ค้นหา${dt.refLabel} หรือรายละเอียด…`} className="mono" />
            </label>
            <div className="gc-sf-actions">
              <button className="btn" onClick={reset}><Icon name="refresh" /> ล้าง</button>
            </div>
          </div>
          <div className="gc-sub-title" style={{ marginTop: 4 }}>
            รายการ{dt.l}ของ{member ? ` ${member.name}` : 'สมาชิกที่เลือก'}{' '}
            <span className="muted" style={{ fontWeight: 400 }}>· พบ {results.length} รายการ</span>
          </div>
          <div className="table-wrap"><div className="table-scroll" style={{ maxHeight: 340 }}>
            <table className="tbl cs-tbl cs-hov-grey">
              <thead>
                <tr>
                  <th style={{ width: 170 }}>{dt.refLabel}</th>
                  <th>รายละเอียด</th>
                  <th className="center" style={{ width: 96 }}>สถานะ</th>
                  <th style={{ width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {results.length === 0 ? (
                  <tr><td colSpan={4} className="empty-state">
                    {!member ? 'กรุณาเลือกสมาชิกก่อน จึงจะค้นหารายการได้'
                            : dirty ? 'ไม่พบรายการที่ตรงกับเงื่อนไข'
                            : `ไม่มีรายการ${dt.l}ของสมาชิกรายนี้`}
                  </td></tr>
                ) : results.map((r, i) => (
                  <tr key={i} className="clickable" onClick={() => onPick(r)}>
                    <td className="mono">{r.ref}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{r.label}</div>
                      {r.sub && <div className="muted" style={{ fontSize: 11 }}>{r.sub}</div>}
                    </td>
                    <td className="center">{r.status ? <span className="chip">{r.status}</span> : '—'}</td>
                    <td className="center">
                      <button className="btn ghost sm" style={{ padding: '0 6px' }}
                              onClick={(e) => { e.stopPropagation(); onPick(r); }} title={`เลือก${dt.refLabel}`}>
                        <Icon name="chevRight" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        </div>
      </div>
    </>
  );
}

function MoRefField({ value, type, member, onPick }) {
  const dt = window.moDetailType(type);
  const noRef = dt.refLabel === '—';
  const [open, setOpen] = moUseState(false);
  if (noRef) return <input className="cfg-input mono" value="" disabled placeholder="—" />;
  return (
    <>
      <button type="button" className="gc-member-trigger lb-trigger mo-ref-trigger" onClick={() => setOpen(true)}>
        {value ? (
          <>
            <span className="gc-mt-code mono">{value}</span>
            <span className="lb-change"><Icon name="search" size={13} /> เปลี่ยน</span>
          </>
        ) : (
          <>
            <Icon name="search" size={14} />
            <span className="muted">{`ค้นหา${dt.refLabel}…`}</span>
            <span className="gc-dots" style={{ marginLeft: 'auto' }}>…</span>
          </>
        )}
      </button>
      {open && (
        <MoRefPickModal type={type} member={member}
          onPick={(r) => { onPick(r); setOpen(false); }}
          onClose={() => setOpen(false)} />
      )}
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  แบบฟอร์มบันทึกธนาณัติ
// ════════════════════════════════════════════════════════════════════
// ════════════════════════════════════════════════════════════════════
//  ธุรการลงรับธนาณัติ (เมนูลงรับธนาณัติ) → ส่งตัวธนาณัติให้การเงิน
//  เมนูนี้ = การเงินบันทึกธนาณัติเข้าระบบตามหน้าเดิม (ไม่ผูกกับรายการลงรับ)
//  + ทะเบียนธนาณัติ (ดูรายละเอียด · ยกเลิก) แทนเมนู “รายละเอียดธนาณัติ / ยกเลิกธนาณัติ” ของระบบเดิม
// ════════════════════════════════════════════════════════════════════
const moRcvAll = () => (window.morLoad ? window.morLoad() : []);
// การขึ้นเงินของธนาณัติ = ค่าที่บันทึกในใบธนาณัติเอง (ไม่อิงรายการลงรับของธุรการ)
const moCashOf = (mo) => mo.cashStatus || 'pending';
const moMemberOf = (code) => (window.moMembers ? window.moMembers() : []).find(m => m.code === code) || null;

function MoneyOrderForm({ nextNo, onSave, onCancel, onToast }) {
  const fmt = window.fmt;
  const today = moToday();

  const [payerType, setPayerType]     = moUseState('member');
  const [member, setMember]           = moUseState(null);
  const [externalName, setExternalName] = moUseState('');
  const [transferDate, setTransferDate] = moUseState(today);
  const [moDate, setMoDate]           = moUseState(today);
  const [moNo, setMoNo]               = moUseState('');
  const [payType, setPayType]         = moUseState(window.MO_PAY_TYPES[0]);
  const [fee, setFee]                 = moUseState(0);
  const [postZip, setPostZip]         = moUseState('');
  const [postName, setPostName]       = moUseState('');
  const [items, setItems]             = moUseState([{ type: 'loan', ref: '', detail: '', amount: 0 }]);
  const cashStatus = 'pending';   // ระบบเดิม: บันทึกแล้วสถานะการขึ้นเงิน = รอขึ้นเงิน (แก้ไม่ได้)
  const [error, setError]             = moUseState('');

  const memberName = payerType === 'member' ? (member ? member.name : '') : externalName;
  const deptLabel = payerType === 'member' && member ? window.affilLabel(member.deptCode, member.dept) : '';
  const total = moUseMemo(() => window.moItemsTotal(items), [items]);
  const net = total - moNum(fee);

  const pickMember = (m) => { setMember(m); };

  const onZip = (z) => { setPostZip(z); const p = window.moPostByZip(z); if (p) setPostName(p.name); };
  const onPostName = (name) => { setPostName(name); const p = window.MO_POST_OFFICES.find(o => o.name === name); if (p) setPostZip(p.zip); };
  const setItem = (i, patch) => setItems(rs => rs.map((r, x) => x === i ? { ...r, ...patch } : r));
  const addRow = () => setItems(rs => [...rs, { type: 'loan', ref: '', detail: '', amount: 0 }]);
  const delRow = (i) => setItems(rs => rs.length > 1 ? rs.filter((_, x) => x !== i) : rs);

  const validate = () => {
    if (payerType === 'member' && !member) return 'กรุณาค้นหาและเลือกสมาชิกก่อนบันทึก';
    if (payerType === 'external' && !externalName.trim()) return 'กรุณาระบุชื่อผู้ส่งธนาณัติ (บุคคลภายนอก)';
    if (!moNo.trim()) return 'กรุณาระบุเลขที่ธนาณัติ';
    if (!moDate) return 'กรุณาระบุวันที่บนธนาณัติ';
    if (!postZip.trim()) return 'กรุณาระบุรหัสไปรษณีย์ต้นทางของธนาณัติ';
    if (!items.some(r => moNum(r.amount) > 0)) return 'กรุณาระบุรายการความประสงค์ชำระเงินอย่างน้อย 1 รายการ';
    if (moNum(fee) > total) return 'ค่าธรรมเนียมต้องไม่เกินยอดรวมธนาณัติ';
    return '';
  };
  const submit = () => {
    const err = validate();
    if (err) { setError(err); return; }
    setError('');
    const rec = {
      id: nextNo, transferDate, moDate, payerType,
      memberCode: payerType === 'member' ? member.code : '', memberName,
      deptCode: payerType === 'member' && member ? member.deptCode : '', dept: payerType === 'member' && member ? member.dept : '',
      moNo: moNo.trim(), payType, cashStatus, fee: moNum(fee),
      postZip: postZip.trim(), postName: postName.trim(),
      items: items.filter(r => moNum(r.amount) > 0).map(r => ({ ...r, amount: moNum(r.amount) })),
      by: 'จันทร์เพ็ญ มาลี', createdAt: new Date().toISOString(),
    };
    const lines = [['เลขที่ธนาณัติ', rec.moNo], ['ผู้ส่ง', (rec.memberCode ? rec.memberCode + ' · ' : '') + (rec.memberName || '—')],
      ['ประเภทการชำระ', rec.payType], ['การขึ้นเงิน', window.moCashStatus(cashStatus).l], ['จำนวนเงิน', fmt.money(total, 2) + ' บาท']];
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ยืนยันบันทึกธนาณัติ', lines, okLabel: 'ยืนยันบันทึก', onOk: () => onSave(rec) });
    else onSave(rec);
  };
  const dirty = !!(member || externalName.trim() || moNo.trim() || moNum(fee) || postZip.trim() || items.some(r => r.ref || r.detail || moNum(r.amount)));
  const clearForm = () => {
    if (!dirty) { onCancel(); return; }
    if (window.depAskConfirm) window.depAskConfirm({ title: 'ล้างข้อมูลบนหน้าจอ?', lines: [['ข้อมูลที่กรอกไว้', 'จะถูกล้างทั้งหมด (ยังไม่ได้บันทึก)']], okLabel: 'ล้างหน้าจอ', tone: 'danger', onOk: onCancel });
    else onCancel();
  };

  return (
    <div data-screen-label="บันทึกธนาณัติ">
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
            <h1>บันทึกธนาณัติ</h1>
            <div className="icr-form-sub">ระบบงานการเงิน · รับชำระเงินสมาชิกทางธนาณัติ / ตั๋วแลกเงินไปรษณีย์</div>
          </div>
        </div>
        <span className="spacer" />
        <div className="dep-open-toolbar">
          <button className="btn sm" data-keep-top="" style={{ justifyContent: 'center' }} onClick={clearForm}>ล้างหน้าจอ</button>
          <button className="btn primary sm" data-keep-top="" onClick={submit}><Icon name="check" size={14} /> บันทึกธนาณัติ</button>
        </div>
      </div>

      {error && (<div className="sr-error" style={{ marginBottom: 12 }}><Icon name="info" size={14} /> {error}</div>)}

      <div className="po-top-grid">
        <div className="search-card icr-sec">
          <div className="section-head"><span className="head-bar" /><h3>ข้อมูลธนาณัติ / สมาชิก</h3></div>
          <div className="mo-grid3" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr)', gap: '12px 16px' }}>
            <MoCell label="เลขที่เอกสาร"><MoRO value={nextNo} mono auto /></MoCell>
            <MoCell label="วันที่โอน"><MoRO value={transferDate ? transferDate.split('-').reverse().map((x, i) => i === 2 ? String(Number(x) + 543) : x).join('/') : ''} mono /></MoCell>
            <MoCell label="วันที่บนธนาณัติ" required><MoDateField value={moDate} onChange={setMoDate} /></MoCell>

            <MoCell label={payerType === 'member' ? 'ประเภทผู้ชำระ / เลขสมาชิก' : 'ประเภทผู้ชำระ / ชื่อผู้ส่ง'} required>
              <div style={{ display: 'flex', gap: 6, minWidth: 0 }}>
                <select className="cfg-input" style={{ width: 118, flex: '0 0 118px' }} value={payerType}
                        onChange={(e) => { setPayerType(e.target.value); setMember(null); setExternalName(''); setRcvId(''); }}>
                  {window.MO_PAYER_TYPES.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                </select>
                <div className="mo-member-cell" style={{ flex: '1 1 0', minWidth: 0, whiteSpace: 'nowrap' }}>
                  {payerType === 'member' ? (
                    <MemberSearchField member={member} onPick={pickMember}
                      source={window.moMembers()} searchFn={(c) => window.msSearchMembers(window.moMembers(), c)}
                      title="ค้นหาสมาชิก — บันทึกธนาณัติ" changeLabel="เปลี่ยน" placeholder="ค้นหาเลขสมาชิก / ชื่อ…" />
                  ) : (
                    <input className="cfg-input" value={externalName} onChange={(e) => setExternalName(e.target.value)} placeholder="ชื่อ-นามสกุล ผู้ส่ง" />
                  )}
                </div>
              </div>
            </MoCell>
            <MoCell label="ชื่อสมาชิก"><MoRO value={memberName} placeholder="—" /></MoCell>
            <MoCell label="เลขที่ธนาณัติ" required>
              <input className="cfg-input mono" value={moNo} onChange={(e) => setMoNo(e.target.value)} placeholder="เลขที่บนธนาณัติ" />
            </MoCell>

            <MoCell label="ประเภทการชำระ" required>
              <select className="cfg-input" value={payType} onChange={(e) => setPayType(e.target.value)}>
                {window.MO_PAY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </MoCell>
            <MoCell label="สังกัด"><MoRO value={deptLabel} placeholder="—" /></MoCell>
            <MoCell label="การขึ้นเงิน"><MoRO value={window.moCashStatus(cashStatus).l} /></MoCell>

            <MoCell label="ค่าธรรมเนียม">
              <input className="cfg-input mono" style={{ textAlign: 'right' }} inputMode="decimal"
                     value={fmt.money(moNum(fee), 2)} onFocus={(e) => e.target.select()}
                     onChange={(e) => setFee(moNum(e.target.value.replace(/[^\d.]/g, '')))} />
            </MoCell>
            <MoCell label="รหัสไปรษณีย์ (ธนาณัติ)" required>
              <input className="cfg-input mono" list="mo-zip-list" value={postZip} onChange={(e) => onZip(e.target.value)} placeholder="เช่น 10401" />
              <datalist id="mo-zip-list">
                {window.MO_POST_OFFICES.map(p => <option key={p.zip} value={p.zip}>{p.name}</option>)}
              </datalist>
            </MoCell>
            <MoCell label="ชื่อไปรษณีย์">
              <select className="cfg-input" value={postName} onChange={(e) => onPostName(e.target.value)}>
                <option value="">— เลือกที่ทำการไปรษณีย์ —</option>
                {window.MO_POST_OFFICES.map(p => <option key={p.zip} value={p.name}>{p.zip} {p.name}</option>)}
              </select>
            </MoCell>
          </div>
        </div>

        <div className="po-total-card">
          <div className="po-total-head"><span>จำนวนเงิน</span><Icon name="mail" size={14} /></div>
          <div className="po-total-value">{fmt.money(total, 2)}</div>
          <div className="po-total-unit">บาท</div>
        </div>
      </div>

      <div className="search-card icr-sec">
        <div className="section-head"><span className="head-bar" /><h3>รายละเอียดธนาณัติ</h3>
          <span className="head-actions">
            <button className="btn text sm" onClick={addRow}><Icon name="plus" size={13} /> เพิ่มแถว</button>
          </span>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl po-tbl mo-tbl">
            <thead>
              <tr>
                <th className="center" style={{ width: 54 }}>ลำดับ</th>
                <th style={{ width: 190 }}>ประเภท</th>
                <th style={{ width: 190 }}>เลขที่ สัญญา/เงินฝาก</th>
                <th>รายละเอียด</th>
                <th className="num" style={{ width: 150 }}>จำนวนเงิน</th>
                <th className="center" style={{ width: 48 }} />
              </tr>
            </thead>
            <tbody>
              {items.map((r, i) => (
                <tr key={i}>
                  <td className="center mono">{i + 1}</td>
                  <td>
                    <select className="cfg-input" value={r.type} onChange={(e) => setItem(i, { type: e.target.value, ref: '' })}>
                      {window.MO_DETAIL_TYPES.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
                    </select>
                  </td>
                  <td>
                    <MoRefField value={r.ref} type={r.type} member={payerType === 'member' ? member : null}
                                onPick={(x) => setItem(i, { ref: x.ref, detail: r.detail || x.label })} />
                  </td>
                  <td><input className="cfg-input" value={r.detail} onChange={(e) => setItem(i, { detail: e.target.value })} placeholder="รายละเอียดรายการ" /></td>
                  <td className="num"><MoAmt value={r.amount} onChange={(v) => setItem(i, { amount: v })} /></td>
                  <td className="center">
                    <button className="bud-act" title="ลบแถว" onClick={() => delRow(i)} disabled={items.length <= 1}><Icon name="trash" size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="po-foot">
                <td colSpan={4} className="right">รวม</td>
                <td className="num mono po-strong">{fmt.money(total, 2)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div></div>
        <div className="po-note">
          <b>หมายเหตุ:</b> บันทึกความประสงค์ชำระเงินของสมาชิกตามที่แจ้งมากับธนาณัติ · ยอดรวมทุกรายการ = จำนวนเงินหน้าธนาณัติ
        </div>
      </div>
    </div>
  );
}

// ── ดูรายละเอียดธนาณัติ (popup) ─────────────────────────────────────
function MoViewModal({ rec, onClose }) {
  const fmt = window.fmt;
  const st = window.moCashStatus(rec.cashStatus);
  const total = window.moItemsTotal(rec.items);
  const kv = (k, v, mono) => (
    <div className="rcs-kv-i"><div className="rcs-kv-k">{k}</div><div className={'rcs-kv-v' + (mono ? ' mono' : '')}>{v || '—'}</div></div>
  );
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 760, maxWidth: '96vw' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="mail" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>รายละเอียดธนาณัติ {rec.id}</h2>
            <div className="muted" style={{ fontSize: 11 }}>เลขที่ธนาณัติ {rec.moNo} · {rec.memberName || '—'}{rec.cancelled ? ' · ยกเลิกแล้ว' : ''}</div>
          </div>
          <span className="spacer" style={{ flex: 1 }} />
          {window.EbDocHistBtn && <window.EbDocHistBtn t="ประวัติธนาณัติ" m={['การเงิน — ธนาณัติ']} doc={rec.id} label={rec.id + ' · ' + (rec.memberName || '')} ds={[[2, '13:45', 'create', '@', 'ทำรายการธนาณัติ']]} />}
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          {rec.cancelled && <div className="sr-error" style={{ marginBottom: 10 }}><Icon name="info" size={14} /> ยกเลิกเมื่อ {fmt.date(rec.cancelledAt)} โดย {rec.cancelledBy || '—'} — {rec.cancelReason}</div>}
          <div className="rcs-kv" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {kv('วันที่โอน', fmt.date(rec.transferDate))}
            {kv('วันที่บนธนาณัติ', fmt.date(rec.moDate))}
            {kv('ผู้ส่ง', (rec.memberCode ? rec.memberCode + ' · ' : '') + (rec.memberName || ''))}
            {kv('ประเภทการชำระ', rec.payType)}
            {kv('การขึ้นเงิน', st.l)}
            {kv('ไปรษณีย์', ((rec.postZip || '') + ' ' + (rec.postName || '')).trim())}
            {kv('ค่าธรรมเนียม', fmt.money(rec.fee || 0, 2), true)}
            {kv('จำนวนเงิน', fmt.money(total, 2), true)}
          </div>
          <table className="tbl" style={{ marginTop: 8 }}>
            <thead><tr><th className="center" style={{ width: 54 }}>ลำดับ</th><th style={{ width: 180 }}>ประเภท</th><th style={{ width: 160 }}>เลขที่ สัญญา/เงินฝาก</th><th>รายละเอียด</th><th className="right" style={{ width: 130 }}>จำนวนเงิน</th></tr></thead>
            <tbody>
              {(rec.items || []).map((r, i) => (
                <tr key={i}><td className="center mono">{i + 1}</td><td>{window.moDetailType(r.type).l}</td><td className="mono">{r.ref || '—'}</td><td>{r.detail || '—'}</td><td className="right mono">{fmt.money(r.amount, 2)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan={4} className="right">รวม</td><td className="right mono" style={{ fontWeight: 700 }}>{fmt.money(total, 2)}</td></tr></tfoot>
          </table>
        </div>
      </div>
    </>
  );
}

// ── ยกเลิกธนาณัติ (ต้องระบุเหตุผล) ─────────────────────────────────
function MoCancelModal({ rec, onConfirm, onClose }) {
  const [reason, setReason] = moUseState('');
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 480, maxWidth: '94vw' }}>
        <div className="modal-head">
          <div className="modal-warnico"><Icon name="close" size={18} /></div>
          <div style={{ minWidth: 0 }}>
            <h2>ยกเลิกธนาณัติ {rec.id}</h2>
            <div className="muted" style={{ fontSize: 11 }}>เลขที่ธนาณัติ {rec.moNo} · {rec.memberName || '—'} · {window.fmt.money(window.moItemsTotal(rec.items), 2)} บาท</div>
          </div>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>ธนาณัติจะเปลี่ยนเป็น “ยกเลิก” (ยังอยู่ในทะเบียน) และรายการลงรับที่ผูกไว้จะกลับเป็น “ยังไม่แจกแจง” ให้บันทึกใหม่ได้</div>
          <label className="ap-field">
            <span className="ap-label">เหตุผลการยกเลิก *</span>
            <textarea className="cfg-input" rows={3} value={reason} autoFocus placeholder="เช่น แจกแจงรายการผิด / เลขที่ธนาณัติผิด" onChange={(e) => setReason(e.target.value)} />
          </label>
        </div>
        <div className="rcs-foot-bar">
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>ปิด</button>
          <button className="btn danger" disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}>ยืนยันยกเลิกธนาณัติ</button>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้าหลัก — ฟอร์มบันทึก + ทะเบียนธนาณัติ
// ════════════════════════════════════════════════════════════════════
function MoneyOrderPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const fmt = window.fmt;
  const [list, setList] = moUseState(window.moLoad);
  const [formKey, setFormKey] = moUseState(0);
  const [q, setQ] = moUseState('');
  const [view, setView] = moUseState(null);
  const [cancelRec, setCancelRec] = moUseState(null);

  const persist = (next) => { setList(next); window.moSave(next); };

  const saveNew = (rec) => {
    persist([rec, ...list]);
    audit.log && audit.log({ action: 'create', module: 'การเงิน — ธนาณัติ', target: rec.id,
      summary: `บันทึกธนาณัติ ${rec.id} · ${rec.memberName || '—'} · ${fmt.money(window.moItemsTotal(rec.items), 2)} บาท` });
    onToast && onToast(`บันทึกธนาณัติ ${rec.id} เรียบร้อยแล้ว`);
    setFormKey(k => k + 1);
  };
  const doCancel = (rec, reason) => {
    const by = 'จันทร์เพ็ญ มาลี';
    persist(list.map(r => r.id === rec.id ? { ...r, cancelled: true, cancelReason: reason, cancelledAt: moToday(), cancelledBy: by } : r));
    audit.log && audit.log({ action: 'delete', module: 'การเงิน — ธนาณัติ', target: rec.id, summary: `ยกเลิกธนาณัติ ${rec.id} (เลขที่ ${rec.moNo}) — ${reason}` });
    onToast && onToast(`ยกเลิกธนาณัติ ${rec.id} แล้ว`);
    setCancelRec(null);
  };

  const shown = moUseMemo(() => {
    const n = q.trim().toLowerCase();
    return [...list].sort((a, b) => String(b.id).localeCompare(String(a.id)))
      .filter(r => !n || [r.id, r.moNo, r.memberCode, r.memberName].some(v => String(v || '').toLowerCase().includes(n)));
  }, [list, q]);

  return (
    <div>
      <MoneyOrderForm key={formKey} nextNo={window.moNextNo(list)}
        onSave={saveNew} onCancel={() => setFormKey(k => k + 1)} onToast={onToast} />

      <div className="search-card" style={{ marginTop: 16 }}>
        <div className="section-head"><span className="head-bar" /><h3>ทะเบียนธนาณัติ</h3>
          <span className="muted" style={{ fontSize: 11 }}>{list.length} รายการ</span>
        </div>
        <div className="toolbar" style={{ marginBottom: 10 }}>
        <div className="search" style={{ height: 32, flex: '0 1 420px', minWidth: 0, boxSizing: 'border-box' }}>
          <Icon name="search" size={14} />
          <input value={q} onChange={(e) => setQ(e.target.value)} style={{ height: 30, width: '100%', minWidth: 0 }} placeholder="ค้นหาเลขที่เอกสาร / เลขที่ธนาณัติ / สมาชิก" />
        </div>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1000 }}>
            <thead>
              <tr>
                <th style={{ width: 140 }}>เลขที่เอกสาร</th>
                <th style={{ width: 120 }}>เลขที่ธนาณัติ</th>
                <th style={{ width: 110 }}>วันที่บนธนาณัติ</th>
                <th>ผู้ส่ง</th>
                <th className="right" style={{ width: 120 }}>จำนวนเงิน</th>
                <th className="center" style={{ width: 110 }}>การขึ้นเงิน</th>
                <th className="center" style={{ width: 100 }}>สถานะ</th>
                <th className="center" style={{ width: 150 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={8} className="center muted" style={{ padding: 22 }}>ไม่พบรายการ</td></tr>}
              {shown.map(r => {
                const cs = window.moCashStatus(moCashOf(r));
                return (
                  <tr key={r.id} className={r.cancelled ? 'dat-off' : undefined}>
                    <td className="mono" style={{ fontSize: 12 }}>{r.id}</td>
                    <td className="mono" style={{ fontSize: 12 }}>{r.moNo}</td>
                    <td className="mono" style={{ fontSize: 12 }}>{fmt.date(r.moDate)}</td>
                    <td>{r.memberName || '—'}{r.memberCode && <span className="muted mono" style={{ fontSize: 11 }}> · {r.memberCode}</span>}</td>
                    <td className="right mono" style={{ fontWeight: 600 }}>{fmt.money(window.moItemsTotal(r.items), 2)}</td>
                    <td className="center"><span className={'pill ' + cs.pill}>{cs.l}</span></td>
                    <td className="center">{r.cancelled ? <span className="pill bad">ยกเลิก</span> : <span className="pill ok">ใช้งาน</span>}</td>
                    <td className="center">
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                        <button className="btn sm" onClick={() => setView(r)}><Icon name="eye" size={12} /> ดู</button>
                        {!r.cancelled && <button className="btn sm danger" onClick={() => setCancelRec(r)}>ยกเลิก</button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
      </div>

      {view && <MoViewModal rec={view} onClose={() => setView(null)} />}
      {cancelRec && <MoCancelModal rec={cancelRec} onConfirm={(reason) => doCancel(cancelRec, reason)} onClose={() => setCancelRec(null)} />}
    </div>
  );
}

Object.assign(window, { MoneyOrderPage });
