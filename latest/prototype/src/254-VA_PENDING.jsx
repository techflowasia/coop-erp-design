// ════════════════════════════════════════════════════════════════════
//  อนุมัติใบสำคัญจ่าย (Payment Voucher Approval)
//  - เรียกดูรายการที่สร้างจากเมนู "ใบสำคัญจ่าย"
//  - แก้ไขข้อมูลในเอกสารก่อนอนุมัติ (ใช้ VoucherForm ร่วมกัน)
//  - อนุมัติ หรือ Reject กลับไปให้ผู้จัดทำแก้ไข (พร้อมเหตุผล)
// ════════════════════════════════════════════════════════════════════
const { useState: vaUseState, useContext: vaUseContext } = React;

// สถานะที่รออนุมัติ (โผล่ในคิวของหน้านี้)
const VA_PENDING = ['pending_check', 'pending_appr'];

function vaSave(list) { try { localStorage.setItem('vouchers', JSON.stringify(list)); } catch (e) {} }
function vaGroupsLoad() { try { const s = localStorage.getItem('voucher_groups'); if (s) return JSON.parse(s); } catch (e) {} return (window.VCH_GROUP_SEED || []); }

// ─── โมดัลระบุเหตุผลตีกลับ ────────────────────────────────────────────
function VaRejectModal({ voucher, onConfirm, onClose }) {
  const list = Array.isArray(voucher) ? voucher : [voucher];
  const [reason, setReason] = vaUseState('');
  const preset = ['เอกสารแนบไม่ครบถ้วน', 'จำนวนเงิน/ยอดภาษีไม่ถูกต้อง', 'หมวดงบประมาณ/ผังบัญชีไม่ถูกต้อง', 'ข้อมูลผู้รับเงินไม่ถูกต้อง'];
  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div><div className="modal-title">ตีกลับใบสำคัญจ่าย</div><div className="modal-sub muted">{list.length > 1 ? list.length + ' ใบ (' + list.map(x => x.id).join(', ') + ')' : list[0].id} — ส่งกลับให้ผู้จัดทำแก้ไข</div></div>
          <button className="modal-x" onClick={onClose}><Icon name="close" size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="cfg-field">
            <label>เหตุผลที่ตีกลับ <span className="req">*</span></label>
            <div className="va-reason-presets">
              {preset.map(p => <button key={p} type="button" className={"chip" + (reason === p ? ' primary' : '')} onClick={() => setReason(p)}>{p}</button>)}
            </div>
            <textarea className="cfg-input" rows="3" style={{ marginTop: 8, resize: 'vertical' }} value={reason}
                      placeholder="ระบุเหตุผล/สิ่งที่ต้องแก้ไข เพื่อแจ้งผู้จัดทำ" onChange={(e) => setReason(e.target.value)} />
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>ยกเลิก</button>
          <button className="btn danger" disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}><Icon name="close" /> ยืนยันตีกลับ</button>
        </div>
      </div>
    </div>
  );
}

// ─── โมดัลยืนยันอนุมัติหลายรายการ (ติ๊กเลือก) ─────────────────────────
function VaApproveModal({ items, onConfirm, onClose }) {
  const total = items.reduce((s, v) => s + window.vchTotals(v.lines).net, 0);
  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div><div className="modal-title">อนุมัติใบสำคัญจ่ายที่เลือก</div><div className="modal-sub muted">{items.length} ใบ · ยอดสุทธิรวม ฿{fmt.money(total, 2)}</div></div>
          <button className="modal-x" onClick={onClose}><Icon name="close" size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="table-wrap"><div className="table-scroll" style={{ maxHeight: 320 }}>
            <table className="tbl">
              <thead><tr><th>เลขที่ใบสำคัญจ่าย</th><th>ผู้รับเงิน</th><th className="num">ยอดสุทธิ (บาท)</th></tr></thead>
              <tbody>
                {items.map(v => {
                  const pl = v.payees || [];
                  return (
                    <tr key={v.id}>
                      <td className="mono">{v.id}</td>
                      <td>{pl[0] ? pl[0].name : '—'}{pl.length > 1 ? <span className="muted"> +{pl.length - 1} ราย</span> : ''}</td>
                      <td className="num mono">{fmt.money(window.vchTotals(v.lines).net, 2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div></div>
          <p className="muted" style={{ fontSize: 11.5, margin: '8px 0 0' }}><Icon name="info" size={11} /> โปรดตรวจสอบเอกสารแต่ละใบก่อนอนุมัติ — อนุมัติแล้วรายการจะออกจากคิวรออนุมัติ</p>
        </div>
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>ยกเลิก</button>
          <button className="btn primary" onClick={onConfirm}><Icon name="check" /> ยืนยันอนุมัติ ({items.length})</button>
        </div>
      </div>
    </div>
  );
}

function VoucherApprovalWorkspace({ onToast }) {
  const audit = vaUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  const WhtCertModal = window.WhtCertModal;
  const VoucherForm = window.VoucherForm;
  const [vouchers, setVouchers] = vaUseState(() => window.vchLoadVouchers());
  const [structure] = vaUseState(() => (window.budLoadStructure ? window.budLoadStructure() : (window.BUDGET_SEED || [])));
  const [groups] = vaUseState(vaGroupsLoad);
  const [mode, setMode] = vaUseState('list');   // list | edit
  const [editDoc, setEditDoc] = vaUseState(null);
  const [q, setQ] = vaUseState('');
  const [statusFilter, setStatusFilter] = vaUseState('pending');
  const [qD, setQD] = vaUseState('');                 // ค่าที่พิมพ์ในช่องค้นหา (มีผลเมื่อกด ค้นหา)
  const [statusD, setStatusD] = vaUseState('pending');
  const [sel, setSel] = vaUseState(() => new Set());        // ติ๊กเลือก (เฉพาะใบที่รออนุมัติ)
  const [approveItems, setApproveItems] = vaUseState(null);
  const clearSel = () => setSel(new Set());
  const toggleSel = (id) => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const doSearch = () => { setQ(qD); setStatusFilter(statusD); clearSel(); };
  const doReset = () => { setQD(''); setStatusD('pending'); setQ(''); setStatusFilter('pending'); clearSel(); };
  const [rejectFor, setRejectFor] = vaUseState(null);
  const [certVoucher, setCertVoucher] = vaUseState(null);

  const persist = (next) => { setVouchers(next); vaSave(next); };
  const patch = (id, changes, extra) => {
    const next = vouchers.map(v => v.id === id ? { ...v, ...changes } : v);
    persist(next);
    return next;
  };

  (window.useBreadcrumb || (() => {}))(
    mode === 'edit'
      ? [{ label: 'อนุมัติใบสำคัญจ่าย', onClick: () => { setMode('list'); setEditDoc(null); } }, { label: (editDoc && editDoc.id) || 'ตรวจสอบเอกสาร', current: true }]
      : [{ label: 'อนุมัติใบสำคัญจ่าย', current: true }],
    [mode, editDoc && editDoc.id]
  );

  const openDoc = (v) => { setEditDoc(JSON.parse(JSON.stringify(v))); setMode('edit'); };
  window.useEbHist && window.useEbHist({ doc: mode === 'edit' && editDoc ? editDoc.id : '', label: mode === 'edit' && editDoc ? editDoc.id + ' · ' + (((editDoc.payees || [])[0] || {}).name || '') : '', t: 'ประวัติใบสำคัญจ่าย', m: ['การเงิน — อนุมัติใบสำคัญจ่าย', 'บัญชี — ใบสำคัญจ่าย'], ds: [[2, '09:40', 'create', '@', 'สร้างใบสำคัญจ่าย'], [1, '10:05', 'submit', '@', 'ส่งอนุมัติจ่าย']] });

  const handleSave = (doc) => {
    const clean = { ...doc }; delete clean._new;
    persist(vouchers.map(v => v.id === clean.id ? clean : v));
    onToast && onToast('บันทึกการแก้ไขเอกสารแล้ว — ยังไม่อนุมัติ');
    audit.log && audit.log({ action: 'update', module: 'การเงิน — อนุมัติใบสำคัญจ่าย', target: clean.id, summary: `แก้ไขใบสำคัญจ่าย ${clean.id} ก่อนอนุมัติ` });
    setMode('list'); setEditDoc(null);
  };

  const approve = (v) => {
    patch(v.id, { status: 'approved', approvedBy: 'นายประสิทธิ์ คงทอง', approvedAt: new Date().toISOString().slice(0, 10), rejectReason: '' });
    onToast && onToast(`อนุมัติใบสำคัญจ่าย ${v.id} แล้ว`);
    audit.log && audit.log({ action: 'approve', module: 'การเงิน — อนุมัติใบสำคัญจ่าย', target: v.id, summary: `อนุมัติใบสำคัญจ่าย ${v.id}` });
    if (mode === 'edit') { setMode('list'); setEditDoc(null); }
  };

  const approveMany = (list) => {
    const ids = new Set(list.map(v => v.id));
    const today = new Date().toISOString().slice(0, 10);
    persist(vouchers.map(v => ids.has(v.id) ? { ...v, status: 'approved', approvedBy: 'นายประสิทธิ์ คงทอง', approvedAt: today, rejectReason: '' } : v));
    onToast && onToast(`อนุมัติใบสำคัญจ่าย ${list.length} ใบแล้ว`);
    list.forEach(v => audit.log && audit.log({ action: 'approve', module: 'การเงิน — อนุมัติใบสำคัญจ่าย', target: v.id, summary: `อนุมัติใบสำคัญจ่าย ${v.id} (อนุมัติพร้อมกัน ${list.length} ใบ)` }));
    setApproveItems(null); clearSel();
  };

  const doReject = (reason) => {
    const list = Array.isArray(rejectFor) ? rejectFor : [rejectFor];
    const ids = new Set(list.map(v => v.id));
    const today = new Date().toISOString().slice(0, 10);
    persist(vouchers.map(v => ids.has(v.id) ? { ...v, status: 'returned', rejectReason: reason, rejectedBy: 'นายประสิทธิ์ คงทอง', rejectedAt: today } : v));
    onToast && onToast(list.length > 1 ? `ตีกลับใบสำคัญจ่าย ${list.length} ใบให้ผู้จัดทำแก้ไข` : `ตีกลับใบสำคัญจ่าย ${list[0].id} ให้ผู้จัดทำแก้ไข`);
    list.forEach(v => audit.log && audit.log({ action: 'reject', module: 'การเงิน — อนุมัติใบสำคัญจ่าย', target: v.id, summary: `ตีกลับใบสำคัญจ่าย ${v.id}: ${reason}` }));
    setRejectFor(null); clearSel();
    if (mode === 'edit') { setMode('list'); setEditDoc(null); }
  };

  // ─── โหมดแก้ไข/ตรวจสอบ ───────────────────────────────────────────
  if (mode === 'edit' && editDoc) {
    return (
      <>
        <VoucherForm voucher={editDoc} structure={structure} vouchers={vouchers} groups={groups}
                     onSave={handleSave} onCancel={() => { setMode('list'); setEditDoc(null); }}
                     onCerts={(d) => setCertVoucher(d)} onToast={onToast}
                     approvalActions={
                       <>
                         <button className="btn danger sm" onClick={() => setRejectFor(editDoc)}><Icon name="close" /> ตีกลับ</button>
                         <button className="btn primary sm" onClick={() => approve(editDoc)}><Icon name="check" /> อนุมัติ</button>
                       </>
                     } />
        {rejectFor && <VaRejectModal voucher={rejectFor} onConfirm={doReject} onClose={() => setRejectFor(null)} />}
        {certVoucher && <WhtCertModal voucher={certVoucher} onClose={() => setCertVoucher(null)} onToast={onToast} />}
      </>
    );
  }

  // ─── รายการรออนุมัติ ─────────────────────────────────────────────
  const filtered = vouchers.filter(v => {
    if (statusFilter === 'pending') { if (!VA_PENDING.includes(v.status)) return false; }
    else if (statusFilter !== 'all') { if (v.status !== statusFilter) return false; }
    if (q.trim()) {
      const n = q.toLowerCase();
      const inPayee = (v.payees || []).some(p => (p.name || '').toLowerCase().includes(n) || (p.code || '').toLowerCase().includes(n));
      return v.id.toLowerCase().includes(n) || inPayee;
    }
    return true;
  });
  const pendingCount = vouchers.filter(v => VA_PENDING.includes(v.status)).length;
  const pendingRows = filtered.filter(v => VA_PENDING.includes(v.status));
  const selItems = pendingRows.filter(v => sel.has(v.id));
  const allPendingSelected = pendingRows.length > 0 && pendingRows.every(v => sel.has(v.id));

  return (
    <div data-screen-label="หน้าอนุมัติใบสำคัญจ่าย">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>อนุมัติใบสำคัญจ่าย</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            ตรวจสอบใบสำคัญจ่ายที่สร้างเข้ามา — แก้ไขก่อนอนุมัติ หรือตีกลับให้ผู้จัดทำเมื่อเอกสารผิดพลาด
          </div>
        </div>
        <span className="spacer" />
        {pendingCount > 0 && <span className="pill warn">รออนุมัติ {pendingCount} ใบ</span>}
      </div>

      <div className="search-card">
        {/* ค้นหา — รูปแบบเดียวกับหน้าอนุมัติจ่ายสินเชื่อ */}
        <div style={{ marginBottom: 12, display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr) auto auto', gap: 8, alignItems: 'center' }}>
          <div className="dep-input" style={{ height: 32, minHeight: 32, boxSizing: 'border-box', background: '#fff', minWidth: 0, margin: 0, padding: '0 10px', borderRadius: 2 }}>
            <Icon name="search" size={14} />
            <input value={qD} onChange={(e) => setQD(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }}
                   placeholder="ค้นหาเลขที่ใบสำคัญจ่าย / ผู้รับเงิน / รหัสผู้รับเงิน" />
          </div>
          <select className="cfg-input" style={{ height: 32, minHeight: 32, boxSizing: 'border-box', margin: 0 }} value={statusD} onChange={(e) => setStatusD(e.target.value)}>
            <option value="pending">เฉพาะที่รออนุมัติ</option>
            <option value="all">ทุกสถานะ</option>
            {window.VCH_STATUS_ORDER.map(k => <option key={k} value={k}>{window.VCH_STATUS[k].l}</option>)}
          </select>
          <button className="btn primary" style={{ height: 32 }} onClick={doSearch}>ค้นหา</button>
          <button className="btn" style={{ height: 32 }} onClick={doReset}>รีเซ็ต</button>
        </div>

        {selItems.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12, padding: '8px 12px',
                        background: 'var(--primary-50, #eafef2)', border: '1px solid var(--brand-200, #abe6c5)', borderRadius: 'var(--radius, 4px)', fontSize: 13 }}>
            <Icon name="check" size={14} />
            <span><b>{selItems.length}</b> รายการที่เลือก</span>
            <span className="muted">· ยอดสุทธิ ฿{fmt.money(selItems.reduce((s, v) => s + window.vchTotals(v.lines).net, 0), 2)}</span>
            <span className="spacer" style={{ flex: 1 }} />
            <button className="btn sm" onClick={clearSel}>ยกเลิกการเลือก</button>
            <button className="btn primary danger sm" onClick={() => setRejectFor(selItems)}>ตีกลับที่เลือก ({selItems.length})</button>
            <button className="btn primary sm" onClick={() => setApproveItems(selItems)}><Icon name="check" size={12} /> อนุมัติที่เลือก ({selItems.length})</button>
          </div>
        )}

        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 34 }} className="center">
                  <input type="checkbox" className="apv-chk" checked={allPendingSelected} disabled={!pendingRows.length}
                         onChange={(e) => setSel(e.target.checked ? new Set(pendingRows.map(v => v.id)) : new Set())} />
                </th>
                <th>เลขที่ใบสำคัญจ่าย</th>
                <th style={{ minWidth: 220 }}>ผู้รับเงิน</th>
                <th>ผู้จัดทำ</th>
                <th className="num">ยอดสุทธิ (บาท)</th>
                <th className="center">สถานะ</th>
                <th className="center" style={{ whiteSpace: 'nowrap' }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="7" className="empty-state">
                  <div style={{ marginBottom: 4 }}><Icon name="check" size={24} /></div>
                  ไม่พบใบสำคัญจ่ายที่ตรงกับเงื่อนไข
                </td></tr>
              ) : filtered.map(v => {
                const st = window.VCH_STATUS[v.status] || window.VCH_STATUS.draft;
                const net = window.vchTotals(v.lines).net;
                const plist = v.payees || [];
                const first = plist[0] ? plist[0].name : '—';
                const canAct = VA_PENDING.includes(v.status);
                return (
                  <tr key={v.id} className={'clickable' + (sel.has(v.id) ? ' selected' : '')} onClick={() => openDoc(v)}>
                    <td className="center" onClick={(e) => e.stopPropagation()}>
                      {canAct && <input type="checkbox" className="apv-chk" checked={sel.has(v.id)} onChange={() => toggleSel(v.id)} />}
                    </td>
                    <td>
                      <div className="mono">{v.id}</div>
                      <div className="muted mono" style={{ fontSize: 10.5 }}>วันที่เอกสาร {fmt.date(v.docDate)}</div>
                    </td>
                    <td style={{ whiteSpace: 'normal', minWidth: 220 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span>{first}</span>
                        {/* จำนวนผู้รับเงิน — แสดงเฉพาะใบที่มีมากกว่า 1 ราย */}
                        {plist.length > 1 && <span style={{ display: 'inline-flex', alignItems: 'center', height: 18, padding: '0 7px', borderRadius: 4, background: 'var(--brand-100, #EAFEF2)', color: 'var(--primary, #237450)', fontSize: 11, fontWeight: 400, whiteSpace: 'nowrap', lineHeight: 1 }}>{plist.length} ราย</span>}
                      </div>
                      {plist[0] && plist[0].code && <div className="muted mono" style={{ fontSize: 10.5 }}>{plist[0].code}</div>}
                      {v.rejectReason && v.status === 'returned' && <div style={{ fontSize: 11, marginTop: 2, color: 'var(--danger)' }}>ตีกลับ: {v.rejectReason}</div>}
                    </td>
                    <td><div style={{ whiteSpace: 'nowrap' }}>{v.createdBy || '—'}</div></td>
                    <td className="num"><div className="mono" style={{ fontWeight: 600 }}>{fmt.money(net, 2)}</div></td>
                    <td className="center"><span className={"pill " + st.pill}>{st.l}</span></td>
                    <td className="center" onClick={(e) => e.stopPropagation()}>
                      {canAct ? (
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'nowrap' }}>
                          <button className="btn sm" onClick={() => openDoc(v)}><Icon name="eye" size={12} /> ดู</button>
                          <button className="btn primary sm" onClick={() => approve(v)}><Icon name="check" size={12} /> อนุมัติ</button>
                          <button className="btn danger sm" onClick={() => setRejectFor(v)}><Icon name="refresh" size={12} /> ตีกลับ</button>
                        </div>
                      ) : (
                        <button className="btn sm" onClick={() => openDoc(v)}><Icon name="eye" size={12} /> ดู</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
        <p className="muted" style={{ fontSize: 11, marginTop: 6 }}>
          <Icon name="info" size={11} /> รายการที่แสดงดึงมาจากเมนู “ใบสำคัญจ่าย” — คลิกที่แถวเพื่อเปิดตรวจสอบและแก้ไขก่อนอนุมัติ · ติ๊กเลือกใบที่รออนุมัติเพื่ออนุมัติ/ตีกลับพร้อมกัน · เอกสารที่ตีกลับจะเป็นสถานะ “ตีกลับ / รอแก้ไข” พร้อมเหตุผลให้ผู้จัดทำแก้ไขที่เมนูใบสำคัญจ่าย
        </p>
      </div>

      {rejectFor && <VaRejectModal voucher={rejectFor} onConfirm={doReject} onClose={() => setRejectFor(null)} />}
      {approveItems && <VaApproveModal items={approveItems} onConfirm={() => approveMany(approveItems)} onClose={() => setApproveItems(null)} />}
      {certVoucher && <WhtCertModal voucher={certVoucher} onClose={() => setCertVoucher(null)} onToast={onToast} />}
    </div>
  );
}

Object.assign(window, { VoucherApprovalWorkspace });
