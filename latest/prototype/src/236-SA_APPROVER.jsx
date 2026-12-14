// ════════════════════════════════════════════════════════════════════
//  อนุมัติคำขอทุนการศึกษา (สวัสดิการ) + อนุมัติจ่ายเงินทุนการศึกษา (การเงิน)
//  ทำงานบนใบคำขอทุนการศึกษา (scholarship_requests) โดยตรง
//  โฟลว์สถานะ: รอคัดเลือก → (คัดเลือก) รออนุมัติ(selected) →
//              (อนุมัติคำขอทุน) อนุมัติแล้ว(approved) →
//              (อนุมัติจ่ายเงิน) จ่ายแล้ว(paid)
//  รายการที่ "ไม่อนุมัติ" → ส่งกลับ (pending + returnedForReselect) ให้คัดเลือกใหม่
// ════════════════════════════════════════════════════════════════════

const SA_APPROVER = 'ผู้จัดการสหกรณ์ · วิโรจน์ ธำรงค์';
const SA_PAYER = 'นางจันทร์เพ็ญ มาลี';
const saToday = () => new Date().toISOString().slice(0, 10);

function saLoad() {
  if (window.schReqLoadStore) return window.schReqLoadStore();
  try { const s = localStorage.getItem('scholarship_requests'); if (s) return JSON.parse(s); } catch (e) {}
  return (window.SCHREQ_SEED || []).map(r => ({ ...r }));
}
function saSave(list) {
  try { localStorage.setItem('scholarship_requests', JSON.stringify(list)); } catch (e) {}
}
function saChildName(r) { return `${r.childTitle || ''}${r.childFirst || ''} ${r.childLast || ''}`.trim(); }
function saPayText(r) {
  const by = window.schReqLabel('payBy', r.payBy);
  return r.payAccount ? `${by} · ${r.payAccount}` : by;
}

// ─── Popup เลือกบัญชีงบประมาณที่จะลงตัดจ่าย (ตอนอนุมัติ) ───────────────
function SaBudgetModal({ items, onConfirm, onClose }) {
  const structure = React.useMemo(() => (window.budLoadStructure ? window.budLoadStructure() : (window.BUDGET_SEED || [])), []);
  const leaves = React.useMemo(() => (window.bdLeafCats ? window.bdLeafCats(structure) : []), [structure]);
  const groups = React.useMemo(() => (window.bdLeafGroups ? window.bdLeafGroups(leaves) : []), [leaves]);
  // ค่าเริ่มต้น — หมวดที่ GL ขึ้นต้น 5310 หรือชื่อเกี่ยวกับทุนการศึกษา
  const preferred = leaves.find(l => String(l.gl || '').startsWith('5310') || /ทุนการศึกษา/.test(l.name)) || leaves[0];
  const [catId, setCatId] = useState(preferred ? preferred.id : '');
  const [docDate, setDocDate] = useState(saToday);
  const [err, setErr] = useState('');

  const total = items.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const leaf = leaves.find(l => l.id === catId);

  const confirm = () => {
    if (!leaf) { setErr('กรุณาเลือกบัญชีงบประมาณที่จะลงตัดจ่าย'); return; }
    onConfirm({
      cat: leaf.id, label: `${leaf.code} · ${leaf.name}`, gl: leaf.gl || '', date: docDate,
    });
  };

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560, maxWidth: '94vw' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="report" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>เลือกบัญชีงบประมาณที่จะลงตัดจ่าย</h2>
            <div className="muted" style={{ fontSize: 11.5 }}>อนุมัติ {items.length} รายการ · รวม ฿ {fmt.money(total, 2)}</div>
          </div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="sa-bud-summary">
            <div><span className="sa-bud-k">จำนวนรายการที่อนุมัติ</span><span className="sa-bud-v">{items.length} รายการ</span></div>
            <div><span className="sa-bud-k">มูลค่ารวม</span><span className="sa-bud-v mono hl">฿ {fmt.money(total, 2)}</span></div>
          </div>
          <div className="sr-field" style={{ marginTop: 14 }}>
            <label className="sr-label">บัญชีงบประมาณ (หมวดย่อย) <span className="cfg-required">*</span></label>
            {groups.length ? (
              <select className="cfg-input" value={catId} onChange={(e) => { setCatId(e.target.value); setErr(''); }}>
                <option value="">— เลือกหมวดงบประมาณ —</option>
                {groups.map(g => (
                  <optgroup key={g.top} label={g.top}>
                    {g.items.map(c => <option key={c.id} value={c.id}>{c.code} · {c.name}{c.gl ? ` (GL ${c.gl})` : ''}</option>)}
                  </optgroup>
                ))}
              </select>
            ) : (
              <input className="cfg-input" value={window.SCHREQ_DEFAULT_BUDGET} readOnly />
            )}
          </div>
          <div className="sr-field" style={{ marginTop: 12 }}>
            <label className="sr-label">วันที่อนุมัติ</label>
            <ErpDate value={docDate} onChange={(v) => ((e) => setDocDate(e.target.value))({ target: { value: v } })} style={{ width: 180 }} className="cfg-input" />
          </div>
          {leaf && (
            <div className="sa-bud-gl"><Icon name="info" size={12} /> รายการที่อนุมัติทั้งหมดจะลงตัดจากบัญชี <b>{leaf.code} · {leaf.name}</b>{leaf.gl ? <> · ผังบัญชี GL <span className="mono">{leaf.gl}</span></> : null}</div>
          )}
          {err && <div className="sr-error" style={{ marginTop: 12, marginBottom: 0 }}><Icon name="info" size={14} /> {err}</div>}
        </div>
        <div className="ins-modal-foot" style={{ padding: '0 18px 16px' }}>
          <button className="btn sm" onClick={onClose}>ยกเลิก</button>
          <span className="spacer" />
          <button className="btn primary sm" onClick={confirm}><Icon name="check" /> ยืนยันอนุมัติ ({items.length})</button>
        </div>
      </div>
    </>
  );
}

// ─── Popup ระบุเหตุผลการไม่อนุมัติ (ส่งกลับคัดเลือกใหม่) ────────────────
function SaRejectModal({ items, onConfirm, onClose, title }) {
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 500, maxWidth: '94vw' }}>
        <div className="modal-head">
          <div className="modal-warnico" style={{ background: 'color-mix(in srgb, var(--danger) 12%, transparent)', color: 'var(--danger)' }}><Icon name="close" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{title || 'ไม่อนุมัติคำขอทุนการศึกษา'}</h2>
            <div className="muted" style={{ fontSize: 11.5 }}>{items.length} รายการ — สิทธิจะถูกส่งกลับไปคัดเลือกใหม่</div>
          </div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="sa-reject-note"><Icon name="info" size={13} /> เมื่อไม่อนุมัติ ระบบจะส่งสิทธิของรายการเหล่านี้กลับไปยังเมนู “ประมวลผลคัดเลือกผู้รับทุน” เพื่อคัดเลือกมาอนุมัติใหม่</div>
          <div className="sr-field" style={{ marginTop: 12 }}>
            <label className="sr-label">เหตุผลการไม่อนุมัติ <span className="cfg-required">*</span></label>
            <textarea className="cfg-input" rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }}
                      placeholder="ระบุเหตุผล เช่น เอกสารไม่ครบ / คุณสมบัติไม่ผ่าน — จะแสดงในเมนูคัดเลือก" />
            {err && <div className="sr-hint" style={{ color: 'var(--danger)', marginTop: 6 }}><Icon name="info" size={11} /> {err}</div>}
          </div>
        </div>
        <div className="ins-modal-foot" style={{ padding: '0 18px 16px' }}>
          <button className="btn sm" onClick={onClose}>ยกเลิก</button>
          <span className="spacer" />
          <button className="btn danger sm" onClick={() => { if (!reason.trim()) { setErr('กรุณาระบุเหตุผลการไม่อนุมัติ'); return; } onConfirm(reason.trim()); }}>
            <Icon name="close" size={13} /> ยืนยันไม่อนุมัติ &amp; ส่งกลับคัดเลือก
          </button>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้าอนุมัติคำขอทุนการศึกษา (สวัสดิการ)
// ════════════════════════════════════════════════════════════════════
function ScholarshipApprovalPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(saLoad);
  const [statusF, setStatusF] = useState('selected');
  const [typeF, setTypeF] = useState('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(() => new Set());
  const [budgetFor, setBudgetFor] = useState(null);   // items รออนุมัติ
  const [rejectFor, setRejectFor] = useState(null);

  const persist = (next) => { setList(next); saSave(next); };
  const clearSel = () => setSel(new Set());

  const rows = useMemo(() => {
    let r = list;
    if (statusF !== 'all') r = r.filter(x => x.status === statusF);
    if (typeF !== 'all') r = r.filter(x => x.scholarType === typeF);
    if (q.trim()) {
      const n = q.toLowerCase();
      r = r.filter(x => x.memberCode.toLowerCase().includes(n) || x.memberName.toLowerCase().includes(n) ||
                        x.id.toLowerCase().includes(n) || saChildName(x).toLowerCase().includes(n));
    }
    return [...r].sort((a, b) => (a.status === 'selected' ? 0 : 1) - (b.status === 'selected' ? 0 : 1) || b.id.localeCompare(a.id));
  }, [list, statusF, typeF, q]);

  const selectable = list.filter(x => x.status === 'selected');
  const selectableAmt = selectable.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const selItems = rows.filter(r => sel.has(r.id) && r.status === 'selected');
  const selAmt = selItems.reduce((s, x) => s + (Number(x.amount) || 0), 0);

  const toggleSel = (id) => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const pendingRows = rows.filter(r => r.status === 'selected');

  // ── อนุมัติ (หลังเลือกงบประมาณ) ──
  const doApprove = (items, budget) => {
    const ids = new Set(items.map(i => i.id));
    const next = list.map(r => ids.has(r.id) ? {
      ...r, status: 'approved', approvedBy: SA_APPROVER, approvedDate: budget.date,
      budgetCat: budget.cat, budgetLabel: budget.label, budgetGL: budget.gl,
      returnedForReselect: false, rejectReason: '',
    } : r);
    persist(next); clearSel(); setBudgetFor(null);
    const total = items.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    audit.log && audit.log({
      action: 'approve', module: 'สวัสดิการ — อนุมัติคำขอทุนการศึกษา',
      target: `${items.length} รายการ`,
      summary: `อนุมัติคำขอทุนการศึกษา ${items.length} รายการ · รวม ${fmt.money(total, 2)} บาท · ลงบัญชีงบประมาณ ${budget.label}`,
      changes: items.map(it => ({ field: it.id, before: 'รออนุมัติ', after: `อนุมัติ · ${fmt.money(Number(it.amount) || 0, 2)} · งบ ${budget.label}` })),
    });
    onToast && onToast(`อนุมัติคำขอทุนการศึกษา ${items.length} รายการ (฿ ${fmt.money(total, 2)}) — ลงบัญชีงบ ${budget.label}`);
  };

  // ── ไม่อนุมัติ → ส่งกลับคัดเลือกใหม่ ──
  const doReject = (items, reason) => {
    const ids = new Set(items.map(i => i.id));
    const next = list.map(r => ids.has(r.id) ? {
      ...r, status: 'pending', returnedForReselect: true, rejectReason: reason,
      approvedBy: '', approvedDate: '', budgetCat: '', budgetLabel: '', budgetGL: '',
    } : r);
    persist(next); clearSel(); setRejectFor(null);
    audit.log && audit.log({
      action: 'reject', module: 'สวัสดิการ — อนุมัติคำขอทุนการศึกษา',
      target: `${items.length} รายการ`,
      summary: `ไม่อนุมัติคำขอทุนการศึกษา ${items.length} รายการ — ส่งสิทธิกลับเมนูคัดเลือก · เหตุผล: ${reason}`,
      changes: items.map(it => ({ field: it.id, before: 'รออนุมัติ', after: 'ไม่อนุมัติ — ส่งกลับคัดเลือก' })),
    });
    onToast && onToast(`ไม่อนุมัติ ${items.length} รายการ — แจ้งสิทธิกลับไปเมนูประมวลผลคัดเลือกแล้ว`);
  };

  const st = (v) => window.schReqStatus(v);

  return (
    <div data-screen-label="หน้าอนุมัติคำขอทุนการศึกษา">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>อนุมัติคำขอทุนการศึกษา</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            รายการที่ผ่านการคัดเลือกแล้ว — เลือกอนุมัติรายการที่เลือก / อนุมัติทั้งหมด หรือไม่อนุมัติ (ส่งกลับคัดเลือกใหม่) · เมื่ออนุมัติจะเลือกบัญชีงบประมาณที่ลงตัดจ่าย
          </div>
        </div>
        <span className="spacer" />
        <span className="muted" style={{ fontSize: 12 }}>รออนุมัติ <b style={{ color: 'var(--warning)' }}>{fmt.int(selectable.length)}</b> · มูลค่า ฿ {fmt.money(selectableAmt, 0)}</span>
      </div>

      <div className="search-card">
        <div className="toolbar" style={{ marginBottom: 12, gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="muted" style={{ fontSize: 11 }}>เลขใบคำขอ / สมาชิก / บุตร</span>
            <div className="search" style={{ flex: 'none', width: 280, height: 32 }}>
              <Icon name="search" size={14} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหา…" style={{ height: 30 }} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="muted" style={{ fontSize: 11 }}>ประเภททุน</span>
            <select className="filter-select" value={typeF} onChange={(e) => { setTypeF(e.target.value); clearSel(); }}>
              <option value="all">ทุกประเภททุน</option>
              {window.SCH_OPTS.scholarType.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="muted" style={{ fontSize: 11 }}>สถานะ</span>
            <select className="filter-select" value={statusF} onChange={(e) => { setStatusF(e.target.value); clearSel(); }} style={{ width: 160 }}>
              <option value="selected">รออนุมัติ</option>
              <option value="approved">อนุมัติแล้ว</option>
              <option value="paid">จ่ายแล้ว</option>
              <option value="all">ทุกสถานะ</option>
            </select>
          </div>
          <span className="spacer" />
          <span className="muted" style={{ fontSize: 12 }}>พบ <b style={{ color: 'var(--text)' }}>{rows.length}</b> รายการ</span>
        </div>

        {/* แถบดำเนินการเมื่อเลือกรายการ */}
        {selItems.length > 0 && (
          <div className="wa-selbar">
            <span><b>{selItems.length}</b> รายการรออนุมัติที่เลือก</span>
            <span className="muted">· รวม {fmt.money(selAmt, 2)} บาท</span>
            <span className="spacer" />
            <button className="btn primary sm" onClick={() => setBudgetFor(selItems)}><Icon name="check" size={12} /> อนุมัติที่เลือก ({selItems.length})</button>
            <button className="btn danger sm" onClick={() => setRejectFor(selItems)}><Icon name="close" size={12} /> ไม่อนุมัติ</button>
            <button className="btn text sm" onClick={clearSel}>ยกเลิกการเลือก</button>
          </div>
        )}

        {/* ปุ่มอนุมัติทั้งหมด */}
        {selectable.length > 0 && (
          <div className="sa-allbar">
            <Icon name="info" size={13} />
            <span>มีรายการรออนุมัติทั้งหมด <b>{selectable.length}</b> รายการ · รวม <b>฿ {fmt.money(selectableAmt, 2)}</b></span>
            <span className="spacer" />
            <button className="btn primary sm" onClick={() => setBudgetFor(selectable)}><Icon name="check" size={12} /> อนุมัติทั้งหมด ({selectable.length})</button>
          </div>
        )}

        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 34 }} className="center">
                  <input type="checkbox" className="wa-chk"
                         checked={pendingRows.length > 0 && pendingRows.every(r => sel.has(r.id))}
                         onChange={(e) => setSel(e.target.checked ? new Set(pendingRows.map(r => r.id)) : new Set())} />
                </th>
                <th>เลขใบคำขอ</th>
                <th>ประเภททุน · ปี</th>
                <th style={{ minWidth: 220 }}>สมาชิก / บุตรผู้รับทุน</th>
                <th>วิธีรับเงิน</th>
                <th className="num">จำนวนเงิน (บาท)</th>
                <th>บัญชีงบประมาณ</th>
                <th className="center">สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan="8" className="empty-state">
                  <div style={{ marginBottom: 4 }}><Icon name="check" size={24} /></div>
                  ไม่มีรายการที่ตรงกับเงื่อนไข — รายการรออนุมัติมาจากเมนู “ประมวลผลคัดเลือกผู้รับทุน”
                </td></tr>
              ) : rows.map(r => {
                const s = st(r.status);
                const canSel = r.status === 'selected';
                return (
                  <tr key={r.id} className={sel.has(r.id) ? 'wa-row-sel' : ''}>
                    <td className="center">
                      {canSel && <input type="checkbox" className="wa-chk" checked={sel.has(r.id)} onChange={() => toggleSel(r.id)} />}
                    </td>
                    <td className="mono">{r.id}</td>
                    <td style={{ fontSize: 12 }}>{window.schLabel('scholarType', r.scholarType)}<div className="muted" style={{ fontSize: 11 }}>{window.schLabel('eduLevel', r.eduLevel)} · ปี {r.schoolYear}</div></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="row-avatar">{r.memberName.replace(/^(นาย|นาง|นางสาว)\s*/, '').slice(0, 1)}</span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ whiteSpace: 'nowrap' }}>{saChildName(r)}</div>
                          <div className="muted mono" style={{ fontSize: 10 }}>{r.memberCode} · {r.memberName}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="sa-pay-chip"><Icon name={r.payBy === 'cash' ? 'money' : r.payBy === 'bank' ? 'bank' : r.payBy === 'postal' ? 'mail' : 'wallet'} size={12} /> {window.schReqLabel('payBy', r.payBy)}</span>
                      {r.payAccount && <div className="muted mono" style={{ fontSize: 10, marginTop: 2 }}>{r.payAccount}</div>}
                    </td>
                    <td className="num mono"><b>{fmt.money(r.amount, 2)}</b></td>
                    <td style={{ fontSize: 11.5 }}>{r.budgetLabel ? <span className="mono">{r.budgetLabel}</span> : <span className="muted">—</span>}</td>
                    <td className="center">
                      <span className={"pill " + s.pill}>{s.l}</span>
                      {r.returnedForReselect && <div className="muted" style={{ fontSize: 9.5, marginTop: 2 }}>ส่งกลับคัดเลือก</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
        <p className="muted" style={{ fontSize: 11, marginTop: 6 }}>
          <Icon name="info" size={11} /> ติ๊กเลือกรายการเพื่ออนุมัติ/ไม่อนุมัติเฉพาะที่เลือก หรือกด “อนุมัติทั้งหมด” · เมื่ออนุมัติ ระบบจะให้เลือกบัญชีงบประมาณที่ลงตัดจ่าย · รายการที่อนุมัติแล้วส่งต่อเมนู “อนุมัติจ่ายเงินทุนการศึกษา” (ระบบการเงิน)
        </p>
      </div>

      {budgetFor && <SaBudgetModal items={budgetFor} onConfirm={(b) => doApprove(budgetFor, b)} onClose={() => setBudgetFor(null)} />}
      {rejectFor && <SaRejectModal items={rejectFor} onConfirm={(reason) => doReject(rejectFor, reason)} onClose={() => setRejectFor(null)} />}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้าอนุมัติจ่ายเงินทุนการศึกษา (ระบบการเงิน)
// ════════════════════════════════════════════════════════════════════
function SaBudgetSummaryModal({ groups, count, total, onClose }) {
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 620, maxWidth: 'calc(100vw - 32px)', boxSizing: 'border-box', overflowX: 'hidden' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="money" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>สรุปยอดจ่ายตามบัญชีงบประมาณ</h2>
            <div className="muted" style={{ fontSize: 11.5 }}>รายการทุนการศึกษาที่รอจ่ายทั้งหมด แยกตามบัญชีงบประมาณ</div>
          </div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl">
              <thead><tr><th>บัญชีงบประมาณ</th><th className="center" style={{ width: 110 }}>จำนวนรายการ</th><th className="num" style={{ width: 150 }}>มูลค่ารวม (บาท)</th></tr></thead>
              <tbody>
                {groups.length === 0
                  ? <tr><td colSpan="3" className="center muted" style={{ padding: '20px 12px' }}>ไม่มีรายการรอจ่าย</td></tr>
                  : groups.map(g => (
                    <tr key={g.label}>
                      <td className="mono">{g.label}</td>
                      <td className="center">{g.count}</td>
                      <td className="num mono"><b>{fmt.money(g.total, 2)}</b></td>
                    </tr>
                  ))}
              </tbody>
              <tfoot>
                <tr><td className="right"><b>รวมทั้งสิ้น</b></td><td className="center"><b>{count}</b></td><td className="num mono"><b>{fmt.money(total, 2)}</b></td></tr>
              </tfoot>
            </table>
          </div></div>
        </div>
        <div className="ins-modal-foot" style={{ padding: '0 18px 16px' }}>
          <span className="spacer" />
          <button className="btn sm" onClick={onClose}>ปิด</button>
        </div>
      </div>
    </>
  );
}

function SaPayConfirmModal({ items, budgetGroups, total, onConfirm, onClose }) {
  return (
    <>
      <div className="modal-backdrop dep-dlg-stack-bd" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560, maxWidth: 'calc(100vw - 32px)', boxSizing: 'border-box', overflowX: 'hidden' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="money" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>ยืนยันอนุมัติจ่ายเงินทุนการศึกษา</h2>
            <div className="muted" style={{ fontSize: 11.5 }}>ตรวจสอบยอดรวมของรายการที่เลือกก่อนอนุมัติจ่าย</div>
          </div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="sa-pay-confirm">
            <div className="sa-pc-row"><span>จำนวนรายการที่จะจ่าย</span><b>{items.length} รายการ</b></div>
            <div className="sa-pc-row"><span>มูลค่ารวมที่ต้องจ่าย</span><b className="mono hl">฿ {fmt.money(total, 2)}</b></div>
          </div>
          <div className="sa-pc-budget">
            <div className="sa-pc-budget-h">ลงตัดบัญชีงบประมาณ</div>
            {budgetGroups.map(g => (
              <div className="sa-pc-budget-row" key={g.label} style={{ minWidth: 0, flexWrap: 'wrap' }}>
                <span className="mono" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{g.label}</span>
                <span className="muted">{g.count} รายการ</span>
                <span className="spacer" />
                <span className="mono"><b>฿ {fmt.money(g.total, 2)}</b></span>
              </div>
            ))}
          </div>
        </div>
        <div className="ins-modal-foot" style={{ padding: '0 18px 16px' }}>
          <button className="btn sm" onClick={onClose}>ยกเลิก</button>
          <span className="spacer" />
          <button className="btn primary sm" onClick={onConfirm}><Icon name="check" /> อนุมัติจ่าย</button>
        </div>
      </div>
    </>
  );
}

// ─── รายละเอียดใบคำขอทุน (เปิดจากปุ่ม “ดู”) ─────────────────────────
// ── รายละเอียดใบคำขอทุน — ใช้ร่วมกัน: หน้าอนุมัติจ่ายทุนการศึกษา (mode 'approve') และหน้ารับ/จ่ายตามประเภท (mode 'pay')
//    หัวข้อ / ชื่อช่อง / ลำดับ / หน้าตาเดียวกัน · mode 'pay' ตัดข้อมูลคุณสมบัติ (เกรด ร้อยละ เลขบัตร ฯลฯ) เน้นข้อมูลการจ่าย
function saLbl(g, v) {
  if (v === undefined || v === null || v === '') return '';
  const a = window.schReqLabel ? window.schReqLabel(g, v) : v;
  if (a !== v && a != null) return a;
  return window.schLabel ? window.schLabel(g, v) : v;
}
const SA_BOX = { minHeight: 32, boxSizing: 'border-box', padding: '6px 10px', background: '#f5f5f5', border: '1px solid #d9d9d9', borderRadius: 4, color: 'rgba(0,0,0,.88)', fontSize: 13, overflowWrap: 'anywhere' };
const SA_GRID = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '11px 14px', padding: '12px 16px 16px' };
function SaF(k, v, mono) {
  return (
    <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span className="muted" style={{ fontSize: 11.5 }}>{k}</span>
      <div className={mono ? 'mono' : undefined} style={SA_BOX}>{v === undefined || v === null || v === '' ? '—' : v}</div>
    </div>
  );
}
function SaSec({ title, children }) {
  return (
    <div className="search-card dat-section" style={{ marginBottom: 14 }}>
      <div className="dat-section-head is-bar"><span className="head-bar" /><div><div className="dat-section-title">{title}</div></div></div>
      <div style={SA_GRID}>{children}</div>
    </div>
  );
}
function SaDetailBody({ r, mode }) {
  const pay = mode === 'pay';
  const who = (n, d) => [n, d ? fmt.date(d) : ''].filter(Boolean).join(' · ');
  return <>
    <SaSec title="ข้อมูลใบคำขอ">
      {SaF('เลขใบคำขอ', r.id, true)}
      {SaF('วันที่ยื่น', r.reqDate ? fmt.date(r.reqDate) : '')}
      {SaF('ปีการศึกษา', r.schoolYear)}
      {SaF('ผู้บันทึก', r.enteredBy)}
    </SaSec>
    <SaSec title="สมาชิกและบุตรผู้รับทุน">
      {SaF('เลขสมาชิก', r.memberCode, true)}
      {SaF('ชื่อสมาชิก', r.memberName)}
      {SaF('ชื่อบุตร', saChildName(r))}
      {pay ? <>
        {SaF('ประเภททุน', saLbl('scholarType', r.scholarType))}
        {SaF('ระดับการศึกษา', saLbl('eduLevel', r.eduLevel))}
      </> : <>
        {SaF('เลขบัตรประชาชนบุตร', r.childCitizenId, true)}
        {SaF('วันเกิดบุตร', r.childBirth ? fmt.date(r.childBirth) : '')}
        {SaF('จำนวนบุตรที่กำลังศึกษา', r.childrenStudying)}
      </>}
    </SaSec>
    {!pay && (
      <SaSec title="ทุนการศึกษา">
        {SaF('ประเภททุน', saLbl('scholarType', r.scholarType))}
        {SaF('ระดับการศึกษา', saLbl('eduLevel', r.eduLevel))}
        {SaF('เกรดเฉลี่ย', r.gpa != null ? Number(r.gpa).toFixed(2) : '')}
        {SaF('ร้อยละ', r.percent)}
        {SaF('จำนวนเงิน (บาท)', fmt.money(r.amount, 2), true)}
        {SaF('บัญชีงบประมาณ', r.budgetLabel || window.SCHREQ_DEFAULT_BUDGET)}
      </SaSec>
    )}
    <SaSec title="การจ่ายเงิน">
      {pay && SaF('จำนวนเงิน (บาท)', <b style={{ color: 'var(--brand, #237450)' }}>{fmt.money(r.amount, 2)}</b>, true)}
      {pay && SaF('บัญชีงบประมาณ', r.budgetLabel || window.SCHREQ_DEFAULT_BUDGET)}
      {SaF('วิธีรับเงิน', saLbl('payBy', r.payBy))}
      {SaF('เลขบัญชี / ธนาณัติ', r.payAccount || r.moneyOrder, true)}
      {SaF('อนุมัติคำขอโดย', who(r.approvedBy, r.approvedDate))}
      {SaF('อนุมัติจ่ายโดย', who(r.payApprovedBy, r.payApprovedDate))}
      {SaF('ใบสำคัญจ่าย', r.payVoucherNo, true)}
      {SaF('จ่ายเงิน', who(r.paidBy, r.payDate))}
    </SaSec>
  </>;
}
function SaPayDetail({ r, st, onBack, onApprove, onReturn }) {
  window.useEbHist && window.useEbHist({ doc: r ? r.id : '', alt: r ? [r.payVoucherNo] : [], label: r ? r.id + ' · ' + (r.memberName || r.name || '') : '', t: 'ประวัติคำขอทุนการศึกษา', m: ['การเงิน — อนุมัติจ่ายเงินทุนการศึกษา', 'สวัสดิการ — อนุมัติคำขอทุนการศึกษา'], ds: [[5, '10:00', 'approve', '@', 'อนุมัติคำขอทุน (สวัสดิการ)']] });
  const wait = r.status === 'approved' && !r.payApproved;
  return (
    <div data-screen-label="หน้าอนุมัติจ่ายเงินทุนการศึกษา — รายละเอียด">
      <div className="page-actions dep-open-sticky" ref={(el) => {
        if (!el || el.__stk) return; el.__stk = true;
        const sc = el.closest('.main') || window;
        const bc = sc.querySelector ? sc.querySelector('.breadcrumb-bar') : null;
        const topPx = (bc ? bc.offsetHeight : 0) - 16;
        el.style.top = topPx + 'px';
        const on = () => {
          const rr = el.getBoundingClientRect(), s2 = sc.getBoundingClientRect ? sc.getBoundingClientRect() : { top: 0 };
          el.classList.toggle('stuck', (sc.scrollTop || 0) > 4 && Math.abs(rr.top - (s2.top + topPx + 16)) < 2);
        };
        sc.addEventListener('scroll', on, { passive: true }); on();
      }}>
        <button className="btn sm lrq-back" data-keep-top="" style={{ marginTop: 0 }} title="กลับสู่รายการ" aria-label="กลับสู่รายการ" onClick={onBack}><Icon name="chevLeft" /></button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ใบคำขอทุนการศึกษา <span className="mono">{r.id}</span></h1>
          <span className={'pill ' + st.pill}>{st.l}</span>
        </div>
        <span className="spacer" style={{ flex: 1 }} />
        {wait ? <>
          <button className="btn primary danger sm" data-keep-top="" onClick={onReturn}><Icon name="refresh" /> ส่งกลับ</button>
          <button className="btn primary sm" data-keep-top="" onClick={onApprove}><Icon name="check" /> อนุมัติจ่าย</button>
        </> : <span className="fb-ro-note"><Icon name="lock" size={12} /> ดูข้อมูลได้อย่างเดียว</span>}
      </div>
      {r.payReturned && r.rejectReason && (
        <div style={{ marginBottom: 14, padding: '6px 12px', border: '1px solid #ffccc7', background: '#fff1f0', borderRadius: 6, fontSize: 12.5, color: '#a8071a', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="info" size={13} /><span>ส่งกลับโดยการเงิน{r.payReturnedDate ? ' ' + fmt.date(r.payReturnedDate) : ''} — <b>{r.rejectReason}</b></span>
        </div>
      )}
      <SaDetailBody r={r} mode="approve" />
    </div>
  );
}

function ScholarshipPayApprovalPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(saLoad);
  // อนุมัติจ่ายแล้วยังคงสถานะใบคำขอ "อนุมัติแล้ว" + ทำเครื่องหมาย payApproved → ไปรอจ่ายที่ รับ/จ่าย ตามประเภท
  const [statusF, setStatusF] = useState('wait');
  const [statusD, setStatusD] = useState('wait');
  const isWait = (r) => r.status === 'approved' && !r.payApproved;
  const isPayAppr = (r) => r.status === 'approved' && !!r.payApproved;
  const [q, setQ] = useState(''); const [qD, setQD] = useState('');
  const doSearch = () => { setQ(qD); setStatusF(statusD); };
  const doReset = () => { setQD(''); setQ(''); setStatusD('wait'); setStatusF('wait'); };
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [picked, setPicked] = useState(() => new Set());
  const [viewId, setViewId] = useState(null);
  const [confirmItems, setConfirmItems] = useState(null);   // รายการที่จะอนุมัติจ่าย (popup ยืนยัน)
  const [returnFor, setReturnFor] = useState(null);         // รายการที่จะส่งกลับ

  const persist = (next) => { setList(next); saSave(next); };

  const approved = list.filter(isWait);
  const approvedTotal = approved.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  // จัดกลุ่มตามบัญชีงบประมาณ
  const budgetGroups = useMemo(() => {
    const by = {}; const order = [];
    approved.forEach(r => {
      const key = r.budgetLabel || window.SCHREQ_DEFAULT_BUDGET;
      if (!by[key]) { by[key] = { label: key, count: 0, total: 0 }; order.push(key); }
      by[key].count += 1; by[key].total += Number(r.amount) || 0;
    });
    return order.map(k => by[k]);
  }, [list]);

  const selItems = approved.filter(r => picked.has(r.id));
  const selTotal = selItems.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const selGroups = (() => {
    const by = {}; const order = [];
    selItems.forEach(r => {
      const key = r.budgetLabel || window.SCHREQ_DEFAULT_BUDGET;
      if (!by[key]) { by[key] = { label: key, count: 0, total: 0 }; order.push(key); }
      by[key].count += 1; by[key].total += Number(r.amount) || 0;
    });
    return order.map(k => by[k]);
  })();
  const togglePick = (id) => setPicked(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const rows = useMemo(() => {
    let r = list;
    if (statusF === 'returned') r = r.filter(x => x.payReturned && x.status === 'pending');
    else if (statusF === 'wait') r = r.filter(isWait);
    else if (statusF === 'payappr') r = r.filter(isPayAppr);
    else if (statusF === 'paid') r = r.filter(x => x.status === 'paid');
    else r = r.filter(x => x.status === 'approved' || x.status === 'paid');
    const kw = q.trim().toLowerCase();
    if (kw) r = r.filter(x => [x.id, x.memberCode, x.memberName, saChildName(x), x.payAccount].some(v => String(v || '').toLowerCase().includes(kw)));
    const rank = (x) => isWait(x) ? 0 : isPayAppr(x) ? 1 : 2;
    return [...r].sort((a, b) => rank(a) - rank(b) || b.id.localeCompare(a.id));
  }, [list, statusF, q]);

  const payAll = (items) => {
    const selItems = items || [];
    if (!selItems.length) return;
    const selTotal = selItems.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const selGroups = (() => { const by = {}; const order = []; selItems.forEach(r => { const key = r.budgetLabel || window.SCHREQ_DEFAULT_BUDGET; if (!by[key]) { by[key] = { label: key, count: 0, total: 0 }; order.push(key); } by[key].count += 1; by[key].total += Number(r.amount) || 0; }); return order.map(k => by[k]); })();
    const voucherNo = window.schReqPayVoucherNo(list, 2569);
    const today = window.finToday ? window.finToday() : saToday();
    const by = window.LC_USER || SA_PAYER;
    const ids = new Set(selItems.map(i => i.id));
    const next = list.map(r => ids.has(r.id) ? { ...r, payApproved: true, payApprovedDate: today, payApprovedBy: by, payVoucherNo: voucherNo } : r);
    persist(next); setConfirmItems(null); setPicked(new Set()); setViewId(null);
    audit.log && audit.log({
      action: 'approve', module: 'การเงิน — อนุมัติจ่ายเงินทุนการศึกษา',
      target: 'ใบสำคัญจ่าย ' + voucherNo,
      summary: `อนุมัติจ่ายเงินทุนการศึกษา ${selItems.length} รายการ · รวม ${fmt.money(selTotal, 2)} บาท · ${voucherNo}`,
      changes: selGroups.map(g => ({ field: g.label, before: '—', after: `${g.count} รายการ · ${fmt.money(g.total, 2)} บาท` })),
    });
    if (window.depSuccess) window.depSuccess({ title: 'อนุมัติจ่ายเรียบร้อยแล้ว', desc: 'ส่งไปรอจ่ายที่เมนู “รับ/จ่าย ตามประเภท” แล้ว',
      lines: [['จำนวนรายการ', selItems.length + ' รายการ'], ['ยอดรวม', fmt.money(selTotal, 2) + ' บาท'], ['ใบสำคัญจ่าย', voucherNo]] });
    else onToast && onToast(`อนุมัติจ่ายเงินทุนการศึกษา ${selItems.length} รายการ (฿ ${fmt.money(selTotal, 2)}) — ออกใบสำคัญจ่าย ${voucherNo}`);
  };

  // ส่งกลับ → ใบคำขอกลับไปขั้นคัดเลือก (แบบเดียวกับ “ไม่อนุมัติ” ของสวัสดิการ) พร้อมเหตุผล
  const doReturn = (items, reason) => {
    const ids = new Set(items.map(i => i.id));
    const today = window.finToday ? window.finToday() : saToday();
    const next = list.map(r => ids.has(r.id) ? {
      ...r, status: 'pending', returnedForReselect: true, rejectReason: reason, payReturned: true, payReturnedDate: today, payReturnedBy: window.LC_USER || SA_PAYER,
      approvedBy: '', approvedDate: '', budgetCat: '', budgetLabel: '', budgetGL: '',
    } : r);
    persist(next); setReturnFor(null); setViewId(null);
    setPicked(prev => { const n = new Set(prev); items.forEach(i => n.delete(i.id)); return n; });
    audit.log && audit.log({ action: 'reject', module: 'การเงิน — อนุมัติจ่ายเงินทุนการศึกษา', target: `${items.length} รายการ`,
      summary: `ส่งกลับคำขอทุนการศึกษา ${items.length} รายการ ให้สวัสดิการคัดเลือกใหม่ · เหตุผล: ${reason}`,
      changes: items.map(it => ({ field: it.id, before: 'รออนุมัติจ่าย', after: 'ส่งกลับให้แก้ไข' })) });
    window.depSuccess ? window.depSuccess({ title: 'ส่งกลับเรียบร้อยแล้ว', desc: 'ส่งใบคำขอกลับไปให้สวัสดิการคัดเลือกใหม่แล้ว', lines: [['จำนวนรายการ', items.length + ' รายการ'], ['เหตุผล', reason]] })
      : (onToast && onToast('ส่งกลับ ' + items.length + ' รายการ'));
  };
  const stOf = (r) => isWait(r) ? { l: 'รออนุมัติจ่าย', pill: 'warn' } : isPayAppr(r) ? { l: 'อนุมัติจ่ายแล้ว', pill: 'info' }
    : (r.payReturned && r.status === 'pending') ? { l: 'ส่งกลับให้แก้ไข', pill: 'bad' } : window.schReqStatus(r.status);
  const modals = <>
    {budgetOpen && <SaBudgetSummaryModal groups={budgetGroups} count={approved.length} total={approvedTotal} onClose={() => setBudgetOpen(false)} />}
    {confirmItems && (() => {
      const t = confirmItems.reduce((s, r) => s + (Number(r.amount) || 0), 0);
      const by = {}; const order = []; confirmItems.forEach(r => { const key = r.budgetLabel || window.SCHREQ_DEFAULT_BUDGET; if (!by[key]) { by[key] = { label: key, count: 0, total: 0 }; order.push(key); } by[key].count += 1; by[key].total += Number(r.amount) || 0; });
      return <SaPayConfirmModal items={confirmItems} budgetGroups={order.map(k => by[k])} total={t} onConfirm={() => payAll(confirmItems)} onClose={() => setConfirmItems(null)} />;
    })()}
    {returnFor && <SaRejectModal items={returnFor} title="ส่งกลับคำขอทุนการศึกษา" onConfirm={(reason) => doReturn(returnFor, reason)} onClose={() => setReturnFor(null)} />}
  </>;
  const viewRec = viewId ? list.find(x => x.id === viewId) : null;
  if (viewRec) return <>
    <SaPayDetail r={viewRec} st={stOf(viewRec)} onBack={() => setViewId(null)} onApprove={() => setConfirmItems([viewRec])} onReturn={() => setReturnFor([viewRec])} />
    {modals}
  </>;

  return (
    <div data-screen-label="หน้าอนุมัติจ่ายเงินทุนการศึกษา (การเงิน)">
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
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>อนุมัติจ่ายเงินทุนการศึกษา</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, maxWidth: 760 }}>
            รายการทุนการศึกษาที่ส่งมาจากเมนูสวัสดิการสมาชิก — อนุมัติทีละรายการ/หลายรายการ/ทั้งหมด รายการจะไปรอจ่ายที่เมนู “รับ/จ่าย ตามประเภท” · ส่งกลับต้องระบุเหตุผลจ่าย
          </div>
        </div>
        <span className="spacer" style={{ flex: 1 }} />
        <button className="btn sm" data-keep-top="" onClick={() => setBudgetOpen(true)}>
          <Icon name="report" /> สรุปตามบัญชีงบประมาณ
        </button>
        {selItems.length > 0 && (
          <button className="btn primary danger sm" data-keep-top="" onClick={() => setReturnFor(selItems)}>ส่งกลับ ({selItems.length})</button>
        )}
        {selItems.length > 0 ? (
          <button className="btn primary sm" data-keep-top="" onClick={() => setConfirmItems(selItems)}>
            <Icon name="check" /> อนุมัติจ่ายที่เลือก ({selItems.length}) · ฿ {fmt.money(selTotal, 2)}
          </button>
        ) : (
          <button className="btn primary sm" data-keep-top="" disabled={!approved.length} onClick={() => setConfirmItems(approved)}>
            <Icon name="check" /> อนุมัติจ่ายทั้งหมด ({approved.length})
          </button>
        )}
      </div>

      {/* ค้นหา + รายการ */}
      <div className="search-card">
      <div style={{ marginBottom: 12, display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr) auto auto', gap: 8, alignItems: 'center' }}>
        <div className="dep-input" style={{ height: 32, minHeight: 32, boxSizing: 'border-box', background: '#fff', minWidth: 0, margin: 0, padding: '0 10px', borderRadius: 2 }}>
          <Icon name="search" size={14} />
          <input value={qD} onChange={(e) => setQD(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }}
                 placeholder="ค้นหาเลขใบคำขอ / เลขสมาชิก / ชื่อสมาชิก / ชื่อบุตร / เลขบัญชี" />
        </div>
        <select className="cfg-input" style={{ height: 32, minHeight: 32, boxSizing: 'border-box', margin: 0 }} value={statusD} onChange={(e) => setStatusD(e.target.value)}>
          <option value="wait">รออนุมัติจ่าย</option>
          <option value="payappr">อนุมัติจ่ายแล้ว (รอการเงินจ่าย)</option>
          <option value="returned">ส่งกลับให้แก้ไข</option>
          <option value="paid">จ่ายแล้ว</option>
          <option value="all">ทุกสถานะ</option>
        </select>
        <button className="btn primary" style={{ height: 32 }} onClick={doSearch}>ค้นหา</button>
        <button className="btn" style={{ height: 32 }} onClick={doReset}>รีเซ็ต</button>
      </div>

        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th className="center" style={{ width: 40 }}>{(() => { const pay = rows.filter(isWait); const all = pay.length > 0 && pay.every(x => picked.has(x.id));
                  return <input type="checkbox" className="apv-chk" checked={all} disabled={!pay.length} onChange={() => setPicked(all ? new Set() : new Set(pay.map(x => x.id)))} />; })()}</th>
                <th>เลขใบคำขอ</th>
                <th>สมาชิก / บุตรผู้รับทุน</th>
                <th>วิธีรับเงิน</th>
                <th>บัญชีงบประมาณ</th>
                <th className="num" style={{ whiteSpace: 'normal', minWidth: 80 }}>จำนวนเงิน (บาท)</th>
                <th className="center">สถานะ</th>
                <th>ใบสำคัญจ่าย</th>
                <th className="center" style={{ whiteSpace: 'nowrap' }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan="9" className="empty-state">
                  <div style={{ marginBottom: 4 }}><Icon name="money" size={24} /></div>
                  ไม่มีรายการ — รายการมาจากเมนู “อนุมัติคำขอทุนการศึกษา”
                </td></tr>
              ) : rows.map((r, i) => {
                const s = stOf(r);
                return (
                  <tr key={r.id} className={picked.has(r.id) ? 'selected' : undefined}>
                     <td className="center">{isWait(r) ? <input type="checkbox" className="apv-chk" checked={picked.has(r.id)} onChange={() => togglePick(r.id)} /> : null}</td>
                    <td className="mono">{r.id}</td>
                    <td style={{ minWidth: 200 }}>
                      <div style={{ whiteSpace: 'nowrap' }}><span className="mono">{r.memberCode}</span> {r.memberName}</div>
                      <div style={{ fontSize: 11.5, marginTop: 2, color: 'var(--text-tertiary, rgba(0,0,0,.45))', whiteSpace: 'nowrap' }}>บุตร: {saChildName(r)}</div>
                    </td>
                    <td>
                      {/* วิธีรับเงิน — เลขบัญชีขึ้นก่อน (ตัวปกติ) · บรรทัดล่างไอคอน+วิธีรับเงินตัวเล็ก (รูปแบบเดียวกับหน้าอนุมัติจ่ายสินเชื่อ) */}
                      {r.payAccount
                        ? <div className="pay2"><div className="pay2-num">{r.payAccount}</div><div className="pay2-sub"><Icon name={r.payBy === 'cash' ? 'money' : r.payBy === 'bank' ? 'bank' : r.payBy === 'postal' ? 'mail' : 'wallet'} size={11} /> {window.schReqLabel('payBy', r.payBy)}</div></div>
                        : <div className="pay2"><div className="pay2-num">{window.schReqLabel('payBy', r.payBy)}</div></div>}
                    </td>
                    <td style={{ fontSize: 11.5, whiteSpace: 'normal', minWidth: 100 }}>{r.budgetLabel ? <span className="mono">{r.budgetLabel}</span> : <span className="muted">—</span>}</td>
                    <td className="num mono"><b>{fmt.money(r.amount, 2)}</b></td>
                    <td className="center"><span className={"pill " + s.pill}>{s.l}</span></td>
                    <td className="mono" style={{ fontSize: 11.5 }}>{r.payVoucherNo || <span className="muted">—</span>}{(r.payDate || r.payApprovedDate) && <div className="muted" style={{ fontSize: 10 }}>{r.payDate ? 'จ่าย ' + fmt.date(r.payDate) : 'อนุมัติ ' + fmt.date(r.payApprovedDate)}</div>}</td>
                    <td className="center">
                      <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'nowrap' }}>
                        <button className="btn sm ex-row-btn fb-act-btn" onClick={() => setViewId(r.id)}><Icon name="eye" size={13} /> ดู</button>
                        {isWait(r) && <>
                          <button className="btn primary sm" onClick={() => setConfirmItems([r])}><Icon name="check" size={12} /> อนุมัติจ่าย</button>
                          <button className="btn danger sm" onClick={() => setReturnFor([r])}><Icon name="refresh" size={12} /> ส่งกลับ</button>
                        </>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div></div>
        <p className="muted" style={{ fontSize: 11, marginTop: 6 }}>
          <Icon name="info" size={11} /> เลือกรายการที่รออนุมัติจ่าย แล้วกด “อนุมัติจ่าย” มุมขวาบน — ระบบออกเลขใบสำคัญจ่าย 1 ใบสำหรับรายการที่เลือก แล้วส่งไปให้เคาน์เตอร์จ่ายเงินที่เมนู “รับ/จ่าย ตามประเภท”
        </p>
      </div>

      {modals}
    </div>
  );
}

Object.assign(window, { ScholarshipApprovalPage, ScholarshipPayApprovalPage, SaDetailBody });
