// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › งานหลัก — แก้ไข / ยกเลิกรายการลงทุน + ประวัติรายรายการ
//  กติกา: แก้ไขรายการที่อนุมัติแล้วมีผลทันที เก็บชื่อผู้แก้ + ค่าก่อน/หลัง + เหตุผล (บังคับ)
//        ช่องเงิน/วัน/อัตรา ของรายการที่มีงวดรับผลตอบแทนแล้ว แก้ตรงไม่ได้ — ต้องกลับรายการรับก่อน
//        ยกเลิก: ร่าง/รออนุมัติ/ไม่อนุมัติ ผู้บันทึกยกเลิกเองได้ · ถือครอง/อนุมัติแล้ว ต้องผ่านอนุมัติการยกเลิก
//               ครบกำหนด/ขายแล้ว ยกเลิกตรงไม่ได้ ต้องกลับรายการไถ่ถอน/ขายก่อน
//  ต้องโหลดหลัง 442 (ใช้ helper iva…)
// ════════════════════════════════════════════════════════════════════

const IEC_LOCKED_FIELDS = ['investAmount', 'couponRate', 'investDate', 'maturityDate'];
const IEC_FIELD_LABEL = { investAmount: 'จำนวนเงินลงทุน', couponRate: 'อัตราดอกเบี้ย (%)', investDate: 'วันที่ลงทุน', maturityDate: 'วันครบกำหนด', fundTag: 'แหล่งเงิน / Tag', owner: 'ผู้รับผิดชอบ', note: 'หมายเหตุ' };
// รอบ 6: "รออนุมัติ" แก้ไม่ได้ (ผู้ส่งต้องถอนคำขอกลับเป็นร่างก่อน) · ช่องเงิน/วัน/อัตราล็อกเมื่อสถานะ "อนุมัติแล้ว/ถือครอง" (ผ่านบัญชีแล้ว) ให้แก้ด้วยการกลับรายการ/ยกเลิกแล้วบันทึกใหม่
const IEC_EDITABLE_STATUS = ['draft', 'rejected', 'approved', 'active'];

// ห่อ IvField ไว้ระดับโมดูล (identity คงที่ — กันช่องกรอกเสียโฟกัสตอนพิมพ์)
function IecFld({ label, children, hint }) { return <IvField label={label} hint={hint}>{children}</IvField>; }

// ยกเลิกได้แบบไหน — ใช้ทั้งคอลัมน์ในตารางและปุ่มในหน้ารายละเอียด
function iecCancelMode(p, returns, apvs) {
  if (p.status === 'cancelled') return { k: 'done', l: 'ยกเลิกแล้ว', pill: 'neutral' };
  if (apvs.some(a => a.type === 'CANCEL' && a.invId === p.id && a.result === 'PENDING')) return { k: 'pending', l: 'รออนุมัติยกเลิก', pill: 'info' };
  if (['matured', 'sold'].includes(p.status)) return { k: 'reverse', l: 'ต้องกลับรายการก่อน', pill: 'bad' };
  if (['approved', 'active'].includes(p.status)) {
    if (returns.some(r => r.invId === p.id && r.status === 'received')) return { k: 'reverse', l: 'ต้องกลับรายการก่อน', pill: 'bad' };
    return { k: 'approval', l: 'ต้องอนุมัติ', pill: 'warn' };
  }
  return { k: 'direct', l: 'ทันที', pill: 'ok' };
}

function iecShow(f, v) {
  if (v == null || v === '') return '—';
  if (f === 'investAmount') return ivaMoney(v, 2) + ' บาท';
  if (f === 'couponRate') return v + '%';
  if (f === 'investDate' || f === 'maturityDate') return fmt.date(v);
  return String(v);
}

function IvEditCancelPage({ onToast }) {
  const [port, setPort] = useState(window.ivLoadPort);
  const [returns] = useState(window.ivLoadReturns);
  const [openId, setOpenId] = useState(null);
  const [q, setQ] = useState('');
  const [fs, setFs] = useState('all');
  const [qD, setQD] = useState('');
  const [fsD, setFsD] = useState('all');
  const [tab, setTab] = useState('edit');
  const [editing, setEditing] = useState(false); // โหมดดูก่อน → กด "แก้ไข" จึงแก้ได้
  const [form, setForm] = useState(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const [dlg, setDlg] = useState(null); // 'cancel' | 'resubmit'
  const [hist, setHist] = useState(window.ivaLoadHist);

  const rec = port.find(p => p.id === openId);
  // ปุ่มประวัติ (popup) ในหน้ารายละเอียด — แสดงประวัติของรายการนี้จากประวัติการทำรายการลงทุน (ค่าก่อน-หลัง + เหตุผล)
  const IEC_ACT = { CREATE: 'create', EDIT: 'update', SUBMIT: 'submit', APPROVE: 'approve', REJECT: 'reject', CANCEL: 'cancel', REVERSE: 'cancel', RETRACT: 'cancel', REOPEN: 'update', RECEIVE: 'create', MOVEMENT: 'process', PRICE: 'update', IMPORT: 'create' };
  const iecHistRows = rec ? hist.filter(h => h.invId === rec.id).map(h => ({ id: 'iva-' + h.id, ts: String(h.at || '').replace(' ', 'T') + (String(h.at || '').length <= 16 ? ':00' : ''),
    user: h.by, action: IEC_ACT[h.action] || 'update', target: rec.id + ' · ' + rec.securityName,
    summary: (IVA_ACTIONS[h.action] && IEC_ACT[h.action] === undefined ? IVA_ACTIONS[h.action] + ' — ' : '') + (h.summary || '') + (h.reason ? ' · เหตุผล: ' + h.reason : ''),
    changes: (h.changes || []).map(c => ({ field: c.field, before: c.before, after: c.after })) })) : [];
  window.useEbHist && window.useEbHist({ doc: rec ? rec.id : '', label: rec ? rec.id + ' · ' + rec.securityName : '', t: 'ประวัติรายการลงทุน', m: ['การเงินการลงทุน — *'],
    rows: iecHistRows, only: true, ds: iecHistRows.length ? [] : [[30, '10:00', 'create', '@', 'บันทึกรายการลงทุน']] });
  const open = (p) => {
    setOpenId(p.id); setTab('edit'); setEditing(false); setErr(''); setReason('');
    setForm({ investAmount: p.investAmount || 0, couponRate: p.couponRate || 0, investDate: p.investDate || '', maturityDate: p.maturityDate || '', fundTag: p.fundTag || '', owner: p.owner || '', note: p.note || '' });
    setHist(window.ivaLoadHist());
  };
  const persist = (next) => { setPort(next); window.ivSavePort(next); setHist(window.ivaLoadHist()); };

  // ─── รายการ ───
  if (!rec) {
    const list = port.filter(p => (fs === 'all' || p.status === fs) && (!q.trim() ||
      p.id.toLowerCase().includes(q.trim().toLowerCase()) || (p.securityName || '').toLowerCase().includes(q.trim().toLowerCase()) || (p.securityCode || '').toLowerCase().includes(q.trim().toLowerCase())));
    return (
      <div className="cfg-srch-std" data-screen-label="หน้าแก้ไข/ยกเลิกรายการลงทุน">
        <div className="page-actions dep-open-sticky">
          <div>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>แก้ไข / ยกเลิกรายการลงทุน</h1>
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>เลือกรายการเพื่อแก้ไขข้อมูล ขอยกเลิก และดูประวัติการแก้ไขของรายการนั้น</div>
          </div>
        </div>
        <div className="search-card">
          <IvCfgToolbar q={qD} onQ={setQD} placeholder="ค้นหาเลขที่ / ชื่อ / รหัสหลักทรัพย์…"
            onSearch={() => { setQ(qD); setFs(fsD); }} onReset={() => { setQD(''); setFsD('all'); setQ(''); setFs('all'); }}
            >
            <select className="filter-select" aria-label="สถานะ" value={fsD} onChange={(e) => setFsD(e.target.value)}>
              <option value="all">ทุกสถานะ</option>
              {Object.keys(IVA_STATUS).map(k => <option key={k} value={k}>{IVA_STATUS[k].l}</option>)}
            </select>
          </IvCfgToolbar>
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 900 }}>
              <thead><tr>
                <th className="center" style={{ width: 44 }}>ลำดับ</th><th style={{ width: 110 }}>เลขที่ลงทุน</th>
                <th style={{ minWidth: 200 }}>หลักทรัพย์</th><th className="right" style={{ width: 120 }}>เงินลงทุน</th>
                <th style={{ width: 120 }}>ครบกำหนด</th><th className="center" style={{ width: 90 }}>สถานะ</th><th className="center" style={{ width: 90 }}>จัดการ</th>
              </tr></thead>
              <tbody>
                {list.length === 0 && <tr><td colSpan="7" className="center muted" style={{ padding: 32 }}>ไม่พบรายการที่ตรงกับเงื่อนไข</td></tr>}
                {list.map((p, i) => (
                  <tr key={p.id} className="clickable" onClick={() => open(p)}>
                    <td className="center mono">{i + 1}</td><td className="mono">{p.id}</td>
                    <td><div className="lt-row-name">{p.securityName}</div><div className="lt-row-note muted mono">{p.securityCode}</div></td>
                    <td className="right mono">{ivaMoney(p.investAmount, 2)}</td>
                    <td className="mono" style={{ fontSize: 11 }}>{p.maturityDate ? fmt.date(p.maturityDate) : '— ไม่มีกำหนด —'}</td>
                    <td className="center"><IvaStatusPill status={p.status} /></td>
                    <td className="center" onClick={(e) => e.stopPropagation()}><IvRowViewBtn onClick={() => open(p)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        </div>
      </div>
    );
  }

  // ─── รายละเอียด ───
  const myRecv = returns.filter(r => r.invId === rec.id && r.status === 'received');
  const apvs = window.ivaLoadApv();
  const pendingCancel = apvs.find(a => a.type === 'CANCEL' && a.invId === rec.id && a.result === 'PENDING');
  const canEdit = IEC_EDITABLE_STATUS.includes(rec.status) && !pendingCancel;
  const postedOrRecv = ['approved', 'active'].includes(rec.status);        // ผ่านบัญชีแล้วทันทีที่อนุมัติ
  const lockedMoney = myRecv.length > 0 || postedOrRecv;
  const isLocked = (f) => !canEdit || (lockedMoney && IEC_LOCKED_FIELDS.includes(f));
  const set = (k, v) => { setForm(o => ({ ...o, [k]: v })); setErr(''); };

  const diff = () => Object.keys(form).filter(k => String(form[k] == null ? '' : form[k]) !== String(rec[k] == null ? '' : rec[k]))
    .map(k => ({ field: IEC_FIELD_LABEL[k], key: k, before: iecShow(k, rec[k]), after: iecShow(k, k === 'investAmount' || k === 'couponRate' ? Number(form[k]) : form[k]) }));

  const save = () => {
    const ch = diff();
    if (ch.length === 0) return setErr('ยังไม่มีการเปลี่ยนแปลง');
    if (!(Number(form.investAmount) > 0)) return setErr('จำนวนเงินลงทุนต้องมากกว่า 0');
    if (Number(form.couponRate) < 0) return setErr('อัตราดอกเบี้ยต้องไม่ติดลบ');
    if (!form.investDate) return setErr('กรุณาระบุวันที่ลงทุน');
    if (form.maturityDate && form.maturityDate < form.investDate) return setErr('วันครบกำหนดต้องไม่ก่อนวันที่ลงทุน');
    if (!form.fundTag && rec.status !== 'draft') return setErr('กรุณาเลือกแหล่งเงิน (บังคับก่อนส่งอนุมัติ)');
    if (!reason.trim()) return setErr('กรุณาระบุเหตุผลการแก้ไข');
    const upd = { ...rec, ...form, investAmount: Number(form.investAmount), couponRate: Number(form.couponRate), maturityDate: form.maturityDate || null };
    persist(port.map(p => p.id === rec.id ? upd : p));
    window.ivaLog({ action: 'EDIT', invId: rec.id, summary: 'แก้ไข ' + ch.map(c => c.field).join(' · '), reason: reason.trim(), changes: ch.map(c => ({ field: c.field, before: c.before, after: c.after })) });
    setHist(window.ivaLoadHist()); setReason(''); setErr(''); setEditing(false);
    onToast && onToast('บันทึกการแก้ไขรายการ ' + rec.id + ' แล้ว — มีผลทันที และเก็บประวัติผู้แก้ไขแล้ว');
  };

  const directCancel = ['draft', 'pending', 'rejected'].includes(rec.status);
  const needApproval = ['approved', 'active'].includes(rec.status);
  const doCancel = (why) => {
    if (directCancel) {
      persist(port.map(p => p.id === rec.id ? { ...p, status: 'cancelled', cnclBy: window.ivaUser(), cnclAt: ivToday(), cnclReason: why } : p));
      if (rec.prevInvId) { const mv = window.ivaLoad('invest_movements', () => []); window.ivaSave('invest_movements', mv.map(m => m.newInvId === rec.id && m.status === 'PENDING' ? { ...m, status: 'CANCELLED' } : m)); }
      window.ivaLog({ action: 'CANCEL', invId: rec.id, summary: 'ยกเลิกรายการ (ผู้บันทึกยกเลิกเอง — ' + IVA_STATUS[rec.status].l + ')', reason: why, changes: [{ field: 'สถานะ', before: IVA_STATUS[rec.status].l, after: 'ยกเลิก' }] });
      onToast && onToast('ยกเลิกรายการ ' + rec.id + ' แล้ว — ไม่นับวงเงิน' + (rec.prevInvId ? ' · รายการเดิมรอประมวลผลครบกำหนดตามปกติ' : ''));
    } else {
      const r = window.ivaSubmitApv({ type: 'CANCEL', invId: rec.id, title: 'ยกเลิกรายการ ' + rec.securityName, amount: rec.investAmount, reason: why });
      if (!r.ok) { setDlg(null); return setErr('มีคำขอยกเลิกของรายการนี้รออนุมัติอยู่แล้ว'); }
      window.ivaLog({ action: 'SUBMIT', invId: rec.id, summary: 'ส่งคำขอยกเลิกรายการเพื่ออนุมัติ', reason: why });
      onToast && onToast('ส่งคำขอยกเลิกรายการ ' + rec.id + ' เพื่ออนุมัติแล้ว — ดูได้ที่เมนู "รออนุมัติ"');
    }
    setHist(window.ivaLoadHist()); setDlg(null);
  };
  // ไม่อนุมัติ → กลับเป็นร่าง (แก้ไขได้) → ส่งอนุมัติใหม่ผ่านการตรวจเดิม (ช่องบังคับ · วงเงิน · แหล่งเงิน) (รอบ 6 · FND-4885)
  const reopen = () => {
    persist(port.map(p => p.id === rec.id ? { ...p, status: 'draft', rejectReason: '' } : p));
    window.ivaLog({ action: 'REOPEN', invId: rec.id, summary: 'เปิดกลับมาแก้ไขเป็นร่าง (เดิมไม่อนุมัติ)', changes: [{ field: 'สถานะ', before: 'ไม่อนุมัติ', after: 'ร่าง' }] });
    setHist(window.ivaLoadHist()); setDlg(null); onToast && onToast('รายการ ' + rec.id + ' กลับเป็นร่างแล้ว — แก้ไขแล้วกด “ส่งอนุมัติ”');
  };
  const sendCheck = () => {
    if (!rec.fundTag) return 'กรุณาเลือกแหล่งเงินก่อนส่งอนุมัติ';
    if (!(Number(rec.investAmount) > 0)) return 'จำนวนเงินลงทุนต้องมากกว่า 0';
    const c = window.ivLimitCheck({ assetTypeCode: rec.assetTypeCode, fundTag: rec.fundTag, fundTagCode: rec.fundTagCode, investDate: rec.investDate, amount: rec.investAmount, selfId: rec.id });
    if (!c.limit) return 'ยังไม่มีวงเงินลงทุนประจำปี ' + c.year + ' ที่อนุมัติแล้ว — ส่งอนุมัติไม่ได้';
    if (c.noTypeRow) return 'ประเภทสินทรัพย์นี้ยังไม่มีแถววงเงินของปี ' + c.year + ' — ส่งอนุมัติไม่ได้';
    if (window.ivCfgSystem && window.ivCfgSystem().limitBlock === 'BLOCK' && c.over) return 'รายการเกินวงเงิน และค่าตั้งระบบกำหนดให้ห้ามส่งอนุมัติ';
    return '';
  };
  const resubmit = () => {
    const why = sendCheck();
    if (why) { setDlg(null); setErr(why); return; }
    persist(port.map(p => p.id === rec.id ? { ...p, status: 'pending', submittedBy: window.ivaUser(), submittedAt: window.ivaStamp(), rejectReason: '' } : p));
    window.ivaLog({ action: 'SUBMIT', invId: rec.id, summary: 'ส่งอนุมัติ', changes: [{ field: 'สถานะ', before: 'ร่าง', after: 'รออนุมัติ' }] });
    setHist(window.ivaLoadHist()); setDlg(null); onToast && onToast('ส่งรายการ ' + rec.id + ' เพื่ออนุมัติแล้ว');
  };
  const retract = () => {
    persist(port.map(p => p.id === rec.id ? { ...p, status: 'draft' } : p));
    window.ivaLog({ action: 'RETRACT', invId: rec.id, summary: 'ผู้ส่งถอนคำขอ กลับเป็นร่าง', changes: [{ field: 'สถานะ', before: 'รออนุมัติ', after: 'ร่าง' }] });
    setHist(window.ivaLoadHist()); setDlg(null); onToast && onToast('ถอนคำขอ ' + rec.id + ' กลับเป็นร่างแล้ว');
  };

  const myHist = hist.filter(h => h.invId === rec.id);
  const blockReason = pendingCancel ? 'รายการนี้มีคำขอยกเลิกรออนุมัติอยู่แล้ว (' + pendingCancel.id + ') — ระหว่างรออนุมัติแก้ไขไม่ได้'
    : rec.status === 'pending' ? 'รายการนี้รออนุมัติอยู่ ผู้อนุมัติกำลังพิจารณา — แก้ไขไม่ได้ ให้ผู้ส่งกด “ถอนคำขอ” กลับเป็นร่างก่อน'
    : (rec.status === 'cancelled' ? 'รายการนี้ยกเลิกแล้ว' : ['matured', 'sold'].includes(rec.status) ? 'รายการสถานะ "' + IVA_STATUS[rec.status].l + '" แก้ไขไม่ได้' : '');

  const hintFor = (k) => (lockedMoney && IEC_LOCKED_FIELDS.includes(k)) ? (myRecv.length > 0 ? 'มีงวดรับผลตอบแทนแล้ว ' + myRecv.length + ' งวด — ต้องกลับรายการรับก่อนจึงจะแก้ช่องนี้ได้' : 'อนุมัติแล้วและผ่านบัญชีแล้ว — แก้ช่องนี้ไม่ได้ ต้องกลับรายการหรือยกเลิกแล้วบันทึกใหม่') : undefined;

  const dirty = editing && (diff().length > 0 || reason.trim() !== '');
  const startEdit = () => { open(rec); setEditing(true); };
  const stopEdit = () => dirty ? setDlg('discard') : open(rec);
  const goBack = () => dirty ? setDlg('leave') : setOpenId(null);
  const discard = () => { const leave = dlg === 'leave'; open(rec); setDlg(null); if (leave) setOpenId(null); };
  const editBlock = canEdit ? '' : (blockReason || 'รายการนี้แก้ไขไม่ได้');

  const cMode = iecCancelMode(rec, returns, apvs);
  const goto = (pg) => { location.hash = '#invest/' + pg; };
  const myPendingCancel = pendingCancel && pendingCancel.submittedBy === window.ivaUser();
  const withdrawCancel = (why) => {
    window.ivaSaveApv(window.ivaLoadApv().map(x => x.id === pendingCancel.id ? { ...x, result: 'WITHDRAWN', decidedBy: pendingCancel.submittedBy, decidedAt: ivToday(), resultNote: why } : x));
    window.ivaLog({ action: 'RETRACT', invId: rec.id, summary: 'ถอนคำขอยกเลิกรายการ (' + pendingCancel.id + ')', reason: why });
    setHist(window.ivaLoadHist()); setDlg(null); onToast && onToast('ถอนคำขอยกเลิก ' + pendingCancel.id + ' แล้ว');
  };
  const noCancelWhy = cMode.k === 'pending' ? 'ส่งคำขอยกเลิกแล้ว รอผู้อนุมัติ'
    : cMode.k !== 'reverse' ? ''
    : ['matured', 'sold'].includes(rec.status) ? 'ต้องกลับรายการไถ่ถอน / ขายก่อน'
    : 'ต้องกลับรายการรับผลตอบแทนก่อน';

  const cancelNote = directCancel
    ? <div style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 10 }}>ยกเลิกทันที</div>
    : <div style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 10 }}>ส่งให้ผู้อนุมัติ</div>;
  return (
    <div data-screen-label="หน้าแก้ไข/ยกเลิกรายการลงทุน — รายละเอียด">
      <div className="page-actions dep-open-sticky">
        <button className="btn sm" data-keep-top="" onClick={goBack}><Icon name="chevLeft" /> กลับสู่รายการ</button>
        <span className="spacer" />
        {editing ? (<>
          <button className="btn sm" data-keep-top="" onClick={stopEdit}>ยกเลิก</button>
          <button className="btn sm primary" data-keep-top="" disabled={diff().length === 0} onClick={save}><Icon name="check" /> บันทึกการแก้ไข</button>
        </>) : (<>
        {rec.status === 'rejected' && <button className="btn sm primary" data-keep-top="" onClick={() => setDlg('reopen')}>เปิดกลับมาแก้ไข (เป็นร่าง)</button>}
        {rec.status === 'draft' && <button className="btn sm primary" data-keep-top="" onClick={() => setDlg('resubmit')}>ส่งอนุมัติ</button>}
        {rec.status === 'pending' && (rec.submittedBy === window.ivaUser()) && <button className="btn sm" data-keep-top="" onClick={() => setDlg('retract')}>ถอนคำขอ (กลับเป็นร่าง)</button>}
        {rec.status !== 'cancelled' && (
          <button className="btn sm" data-keep-top="" style={{ color: 'var(--danger, #cf1322)', borderColor: '#ffa39e' }}
                  onClick={() => setDlg(noCancelWhy ? 'nocancel' : 'cancel')}>
            <Icon name="close" /> ยกเลิกรายการ
          </button>
        )}
        <button className="btn sm primary" data-keep-top="" disabled={!canEdit} title={editBlock} onClick={startEdit}><Icon name="edit" /> แก้ไข</button>
        </>)}
      </div>

      <div className="search-card lt-head-card" style={{ marginBottom: 12 }}>
        <div className="lt-head-main">
          <div className="lt-head-ico"><Icon name="money" /></div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h1 className="lt-head-title">{rec.securityName}</h1>
            <div className="lt-head-meta">
              <span className="mono">{rec.id}</span><span className="dot" /><span className="mono">{rec.securityCode}</span><span className="dot" />
              <IvAssetBadge code={rec.assetTypeCode} />
            </div>
          </div>
          <IvaStatusPill status={rec.status} />
        </div>
        <div className="lt-head-dates">
          <div className="lt-date"><span className="lt-date-k">เงินลงทุน</span><span className="lt-date-v mono">{ivaMoney(rec.investAmount, 2)}</span></div>
          <div className="lt-date"><span className="lt-date-k">วันที่ลงทุน</span><span className="lt-date-v">{rec.investDate ? fmt.date(rec.investDate) : '—'}</span></div>
          <div className="lt-date"><span className="lt-date-k">วันครบกำหนด</span><span className="lt-date-v">{rec.maturityDate ? fmt.date(rec.maturityDate) : '—'}</span></div>
          <div className="lt-date"><span className="lt-date-k">แหล่งเงิน</span><span className="lt-date-v">{rec.fundTag || '—'}</span></div>
        </div>
      </div>

      {rec.status === 'cancelled' && <div className="dat-read" style={{ marginBottom: 12 }}>ยกเลิกแล้วเมื่อ {rec.cnclAt ? fmt.date(rec.cnclAt) : '—'} โดย {rec.cnclBy || '—'} · เหตุผล: {rec.cnclReason || '—'}</div>}
      {pendingCancel && (
        <div className="dep-error" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Icon name="info" size={13} /> <span style={{ flex: 1 }}>ส่งคำขอยกเลิกแล้ว รอผู้อนุมัติ</span>
          {myPendingCancel && <button className="btn sm" onClick={() => setDlg('withdrawCancel')}>ถอนคำขอ</button>}
        </div>
      )}

      {!editing && (
        <IvSection icon="report" title="ข้อมูลรายการ">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            {['investAmount', 'couponRate', 'investDate', 'maturityDate', 'fundTag', 'owner'].map(k => (
              <IecFld key={k} label={k === 'couponRate' ? 'อัตราดอกเบี้ย' : IEC_FIELD_LABEL[k]}><div className="dat-read">{k === 'couponRate' ? iecShow(k, rec[k]) + ' ต่อปี' : iecShow(k, rec[k])}</div></IecFld>
            ))}
            <div style={{ gridColumn: '1 / -1' }}>
              <IecFld label="หมายเหตุ"><div className="dat-read" style={{ whiteSpace: 'pre-wrap' }}>{iecShow('note', rec.note)}</div></IecFld>
            </div>
          </div>
          {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
        </IvSection>
      )}

      {editing && (
        <IvSection icon="edit" title="แก้ไขข้อมูลรายการ" count={IVA_STATUS[rec.status] ? IVA_STATUS[rec.status].l : ''}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            <IecFld hint={hintFor('investAmount')} label="จำนวนเงินลงทุน"><IvMoneyInput value={form.investAmount} disabled={isLocked('investAmount')} onChange={(v) => set('investAmount', v)} /></IecFld>
            <IecFld hint={hintFor('couponRate')} label="อัตราดอกเบี้ย"><IvMoneyInput value={form.couponRate} suffix="% ต่อปี" disabled={isLocked('couponRate')} onChange={(v) => set('couponRate', v)} /></IecFld>
            <IecFld hint={hintFor('investDate')} label="วันที่ลงทุน">{isLocked('investDate') ? <div className="dat-read">{fmt.date(form.investDate)}</div> : <IvaDate value={form.investDate} onChange={(v) => set('investDate', v)} />}</IecFld>
            <IecFld hint={hintFor('maturityDate')} label="วันครบกำหนด">{isLocked('maturityDate') ? <div className="dat-read">{form.maturityDate ? fmt.date(form.maturityDate) : '—'}</div> : <IvaDate value={form.maturityDate} min={form.investDate} onChange={(v) => set('maturityDate', v)} />}</IecFld>
            <IecFld hint={hintFor('fundTag')} label="แหล่งเงิน / Tag">
              <select className="cfg-input" disabled={isLocked('fundTag')} value={form.fundTag} onChange={(e) => set('fundTag', e.target.value)}>
                <option value="">— เลือกแหล่งเงิน —</option>
                {(window.ivFundTags ? window.ivFundTags() : (window.IV_FUND_TAGS || [])).map(x => <option key={x.tag} value={x.tag}>{x.tag}</option>)}
              </select>
            </IecFld>
            <IecFld hint={hintFor('owner')} label="ผู้รับผิดชอบ"><input className="cfg-input" disabled={isLocked('owner')} value={form.owner} onChange={(e) => set('owner', e.target.value)} /></IecFld>
            <div style={{ gridColumn: '1 / -1' }}>
              <IecFld hint={hintFor('note')} label="หมายเหตุ"><textarea className="cfg-input" rows={2} disabled={isLocked('note')} value={form.note} onChange={(e) => set('note', e.target.value)} /></IecFld>
            </div>
          </div>
          {canEdit && (<>
            {diff().length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div className="lt-modal-label">สิ่งที่จะเปลี่ยน (ค่าก่อน → ค่าหลัง)</div>
                <table className="tbl" style={{ minWidth: 0 }}><tbody>
                  {diff().map(c => <tr key={c.key}><td style={{ width: 200 }}>{c.field}</td><td className="muted">{c.before}</td><td style={{ width: 30 }} className="center">→</td><td><b>{c.after}</b></td></tr>)}
                </tbody></table>
              </div>
            )}
            <div style={{ marginTop: 14 }}>
              <label className="lt-modal-label" htmlFor="iec-reason">เหตุผลการแก้ไข <span className="cfg-required">*</span></label>
              <textarea id="iec-reason" className="cfg-input" rows={2} value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} />
            </div>
            {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
          </>)}
        </IvSection>
      )}

      {dlg === 'cancel' && (
        <IvaReasonModal title="ยกเลิกรายการ" subtitle={rec.id + ' · ' + rec.securityName + ' · ' + ivaMoney(rec.investAmount, 2) + ' บาท'}
          label="เหตุผลการยกเลิก" extra={cancelNote} confirmText={needApproval ? 'ยืนยันส่งคำขอยกเลิก' : 'ยืนยันยกเลิกรายการ'} danger onClose={() => setDlg(null)} onDone={doCancel} />
      )}
      {dlg === 'withdrawCancel' && pendingCancel && (
        <IvaReasonModal title="ถอนคำขอยกเลิก" subtitle={pendingCancel.id + ' · ' + rec.id + ' · ' + rec.securityName} label="เหตุผลที่ถอนคำขอ" confirmText="ยืนยันถอนคำขอ" onClose={() => setDlg(null)} onDone={withdrawCancel} />
      )}
      {dlg === 'nocancel' && (
        <>
          <div className="modal-backdrop" onClick={() => setDlg(null)} />
          <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 480 }}>
            <div className="modal-head"><div className="gc-modal-ico"><Icon name="info" /></div><div><h2>ยกเลิกรายการ</h2><div className="muted" style={{ fontSize: 11 }}>{rec.id} · {rec.securityName}</div></div></div>
            <div className="modal-body">
              <div style={{ fontSize: 13, lineHeight: 1.7 }}>{noCancelWhy}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setDlg(null)}>ปิด</button>
                {cMode.k === 'reverse' && <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { setDlg(null); goto('return-reversal'); }}>ไปหน้ากลับรายการ</button>}
                {cMode.k === 'pending' && myPendingCancel && <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setDlg('withdrawCancel')}>ถอนคำขอ</button>}
              </div>
            </div>
          </div>
        </>
      )}
      {['resubmit', 'reopen', 'retract', 'discard', 'leave'].includes(dlg) && (
        <>
          <div className="modal-backdrop" onClick={() => setDlg(null)} />
          <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 460 }}>
            <div className="modal-head"><div className="gc-modal-ico"><Icon name="info" /></div><div><h2>{dlg === 'resubmit' ? 'ส่งอนุมัติ' : dlg === 'reopen' ? 'เปิดกลับมาแก้ไข' : dlg === 'retract' ? 'ถอนคำขอ' : 'ยกเลิกการแก้ไข'}</h2><div className="muted" style={{ fontSize: 11 }}>{rec.id} · {rec.securityName}</div></div></div>
            <div className="modal-body">
              {dlg === 'reopen' && <div style={{ fontSize: 13 }}>เหตุผลที่ไม่อนุมัติครั้งก่อน: {rec.rejectReason || '—'}<div style={{ marginTop: 8 }}>รายการจะกลับเป็น “ร่าง” เพื่อแก้ไข แล้วส่งอนุมัติใหม่ ระบบจะตรวจช่องบังคับ วงเงิน และแหล่งเงินอีกครั้ง</div></div>}
              {dlg === 'resubmit' && <div style={{ fontSize: 13 }}>ยืนยันส่งรายการนี้เพื่อขออนุมัติใช่หรือไม่ — ระบบจะตรวจช่องบังคับ วงเงิน และแหล่งเงินก่อนส่ง</div>}
              {(dlg === 'discard' || dlg === 'leave') && <div style={{ fontSize: 13 }}>มีข้อมูลที่แก้ไขแต่ยังไม่ได้บันทึก — ยืนยันยกเลิกการแก้ไขใช่หรือไม่ ข้อมูลที่แก้จะไม่ถูกบันทึก</div>}
              {dlg === 'retract' && <div style={{ fontSize: 13 }}>ถอนคำขอกลับเป็น “ร่าง” เพื่อแก้ไข — ผู้อนุมัติจะไม่เห็นรายการนี้ในหน้ารออนุมัติ</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setDlg(null)}>ปิด</button>
                <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={dlg === 'resubmit' ? resubmit : dlg === 'reopen' ? reopen : dlg === 'retract' ? retract : discard}>ยืนยัน</button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

Object.assign(window, { IvEditCancelPage });
