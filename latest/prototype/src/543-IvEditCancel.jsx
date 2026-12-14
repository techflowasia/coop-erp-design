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
  const [tab, setTab] = useState('edit');
  const [form, setForm] = useState(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const [dlg, setDlg] = useState(null); // 'cancel' | 'resubmit'
  const [hist, setHist] = useState(window.ivaLoadHist);

  const rec = port.find(p => p.id === openId);
  const open = (p) => {
    setOpenId(p.id); setTab('edit'); setErr(''); setReason('');
    setForm({ investAmount: p.investAmount || 0, couponRate: p.couponRate || 0, investDate: p.investDate || '', maturityDate: p.maturityDate || '', fundTag: p.fundTag || '', owner: p.owner || '', note: p.note || '' });
    setHist(window.ivaLoadHist());
  };
  const persist = (next) => { setPort(next); window.ivSavePort(next); setHist(window.ivaLoadHist()); };

  // ─── รายการ ───
  if (!rec) {
    const list = port.filter(p => (fs === 'all' || p.status === fs) && (!q.trim() ||
      p.id.toLowerCase().includes(q.trim().toLowerCase()) || (p.securityName || '').toLowerCase().includes(q.trim().toLowerCase()) || (p.securityCode || '').toLowerCase().includes(q.trim().toLowerCase())));
    return (
      <div data-screen-label="หน้าแก้ไข/ยกเลิกรายการลงทุน">
        <div className="page-actions dep-open-sticky">
          <div>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>แก้ไข / ยกเลิกรายการลงทุน</h1>
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>เลือกรายการเพื่อแก้ไขข้อมูล ขอยกเลิก และดูประวัติการแก้ไขของรายการนั้น</div>
          </div>
        </div>
        <div className="search-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 10 }}>
            <div className="dep-input" style={{ flex: '1 1 320px', minWidth: 300, height: 32, boxSizing: 'border-box', background: '#fff', borderRadius: 2 }}>
              <Icon name="search" size={14} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาเลขที่ / ชื่อ / รหัสหลักทรัพย์…" />
            </div>
            <select className="filter-select" aria-label="สถานะ" style={{ width: 200, height: 32, borderRadius: 2, fontSize: 13 }} value={fs} onChange={(e) => setFs(e.target.value)}>
              <option value="all">ทุกสถานะ</option>
              {Object.keys(IVA_STATUS).map(k => <option key={k} value={k}>{IVA_STATUS[k].l}</option>)}
            </select>
          </div>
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
                    <td className="center" onClick={(e) => e.stopPropagation()}><button className="btn sm" onClick={() => open(p)}><Icon name="eye" size={13} /> เปิด</button></td>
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
    setHist(window.ivaLoadHist()); setReason(''); setErr('');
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

  return (
    <div data-screen-label="หน้าแก้ไข/ยกเลิกรายการลงทุน — รายละเอียด">
      <div className="page-actions dep-open-sticky" style={{ flexWrap: 'wrap' }}>
        <button className="btn sm lrq-back" data-keep-top="" style={{ marginTop: 0 }} title="กลับสู่รายการ" aria-label="กลับสู่รายการ" onClick={() => setOpenId(null)}><Icon name="chevLeft" /></button>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{rec.securityName}</h1>
        <IvaStatusPill status={rec.status} />
        <span className="spacer" />
        {rec.status === 'rejected' && <button className="btn sm primary" data-keep-top="" onClick={() => setDlg('reopen')}>เปิดกลับมาแก้ไข (เป็นร่าง)</button>}
        {rec.status === 'draft' && <button className="btn sm primary" data-keep-top="" onClick={() => setDlg('resubmit')}>ส่งอนุมัติ</button>}
        {rec.status === 'pending' && (rec.submittedBy === window.ivaUser()) && <button className="btn sm" data-keep-top="" onClick={() => setDlg('retract')}>ถอนคำขอ (กลับเป็นร่าง)</button>}
        <div className="lt-head-meta" style={{ flexBasis: '100%', marginTop: -2, paddingLeft: 42 }}>
          <span className="mono">{rec.id}</span><span className="dot" /><span className="mono">{rec.securityCode}</span><span className="dot" />
          <IvAssetBadge code={rec.assetTypeCode} />
        </div>
      </div>

      <div className="pc-tabs" style={{ margin: '4px 0 12px' }}>
        {[['edit', 'แก้ไขข้อมูล'], ['cancel', 'ยกเลิกรายการ'], ['hist', 'ประวัติรายการนี้']].map(([v, l]) => (
          <button key={v} className={'pc-tab' + (tab === v ? ' active' : '')} onClick={() => setTab(v)}>{l}{v === 'hist' && <span className="pc-tab-count">{myHist.length}</span>}</button>
        ))}
      </div>

      {tab === 'edit' && (
        <IvSection icon="edit" title="แก้ไขข้อมูลรายการ" count={IVA_STATUS[rec.status] ? IVA_STATUS[rec.status].l : ''}>
          {blockReason && <div className="dep-error" style={{ marginBottom: 10 }}><Icon name="info" size={13} /> {blockReason}</div>}
          {!blockReason && postedOrRecv && <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>รายการที่อนุมัติแล้วผ่านบัญชีไปแล้ว — แก้จำนวนเงิน วันที่ลงทุน วันครบกำหนด และอัตราดอกเบี้ยไม่ได้ (ต้องกลับรายการหรือยกเลิกแล้วบันทึกใหม่) แก้ได้เฉพาะแหล่งเงิน ผู้รับผิดชอบ และหมายเหตุ มีผลทันที ระบบบันทึกชื่อผู้แก้ไข ค่าก่อน/หลัง และเหตุผลไว้ในประวัติ</div>}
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
          {lockedMoney && <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>ถ้าต้องแก้ช่องที่ล็อก ให้ <b>กลับรายการรับผลตอบแทน</b> ของงวดที่รับแล้วก่อน (เมนู "กลับรายการ/ยกเลิกการรับผลตอบแทน") หรือยกเลิกรายการแล้วบันทึกใหม่</div>}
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
            <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => open(rec)}>ล้างการเปลี่ยนแปลง</button>
              <button className="btn primary" disabled={diff().length === 0} onClick={save}><Icon name="check" /> บันทึกการแก้ไข</button>
            </div>
          </>)}
        </IvSection>
      )}

      {tab === 'cancel' && (
        <IvSection icon="close" title="ยกเลิกรายการลงทุน">
          {rec.status === 'cancelled' && <div className="dat-read">ยกเลิกแล้วเมื่อ {rec.cnclAt ? fmt.date(rec.cnclAt) : '—'} โดย {rec.cnclBy || '—'} · เหตุผล: {rec.cnclReason || '—'}</div>}
          {rec.status !== 'cancelled' && (<>
            <div style={{ fontSize: 13, lineHeight: 1.7 }}>
              {directCancel && <>รายการสถานะ "<b>{IVA_STATUS[rec.status].l}</b>" — ผู้บันทึกยกเลิกเองได้ทันที ต้องระบุเหตุผล รายการที่ยกเลิกจะไม่นับในวงเงิน{rec.status === 'pending' && ' และคำขออนุมัติที่ค้างอยู่จะถูกถอนอัตโนมัติ'}{rec.prevInvId && ' · รายการนี้เป็นการฝากต่อ รายการเดิมจะรอประมวลผลครบกำหนดตามปกติ'}</>}
              {needApproval && <>รายการสถานะ "<b>{IVA_STATUS[rec.status].l}</b>" — การยกเลิกต้อง<b>ผ่านการอนุมัติ</b> ระบบจะส่งคำขอไปที่เมนู "รออนุมัติ" และต้องไม่มีงวดรับผลตอบแทนที่รับแล้ว</>}
              {['matured', 'sold'].includes(rec.status) && <>รายการสถานะ "<b>{IVA_STATUS[rec.status].l}</b>" ยกเลิกตรงไม่ได้ — ต้อง<b>กลับรายการ{rec.status === 'sold' ? 'ขาย' : 'ไถ่ถอน'}</b>ก่อน (เมนู "กลับรายการ/ยกเลิกการรับผลตอบแทน" แท็บธุรกรรม) แล้วจึงยกเลิกได้</>}
            </div>
            {needApproval && myRecv.length > 0 && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> มีงวดรับผลตอบแทนที่รับแล้ว {myRecv.length} งวด — ต้องกลับรายการรับทุกงวดก่อนจึงจะยกเลิกได้</div>}
            {pendingCancel && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> มีคำขอยกเลิกรออนุมัติอยู่แล้ว ({pendingCancel.id}) — รายการรออนุมัติของเรื่องเดียวกันมีได้ 1 รายการ</div>}
            {err && tab === 'cancel' && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
            <div style={{ marginTop: 14 }}>
              <button className="btn danger" disabled={['matured', 'sold'].includes(rec.status) || (needApproval && (myRecv.length > 0 || !!pendingCancel))} onClick={() => setDlg('cancel')}>
                <Icon name="close" /> {needApproval ? 'ส่งคำขอยกเลิก' : 'ยกเลิกรายการ'}
              </button>
            </div>
          </>)}
        </IvSection>
      )}

      {tab === 'hist' && (
        <IvSection icon="history" title="ประวัติการทำรายการของรายการนี้" count={myHist.length}>
          <div className="table-wrap"><table className="tbl" style={{ minWidth: 760 }}>
            <thead><tr><th style={{ width: 130 }}>วันเวลา</th><th style={{ width: 150 }}>การกระทำ</th><th style={{ width: 160 }}>ผู้ทำ</th><th>สรุป</th><th>เหตุผล</th></tr></thead>
            <tbody>
              {myHist.length === 0 && <tr><td colSpan="5" className="center muted" style={{ padding: 24 }}>ยังไม่มีประวัติของรายการนี้</td></tr>}
              {myHist.map(h => (
                <tr key={h.id}>
                  <td className="mono" style={{ fontSize: 11 }}>{h.at}</td>
                  <td><span className={'pill ' + (IVA_ACTION_PILL[h.action] || 'neutral')}>{IVA_ACTIONS[h.action] || h.action}</span></td>
                  <td>{h.by}</td>
                  <td>{h.summary}{(h.changes || []).map((c, i) => <div key={i} className="muted" style={{ fontSize: 11.5 }}>{c.field}: {c.before} → <b>{c.after}</b></div>)}</td>
                  <td style={{ fontSize: 12 }}>{h.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </IvSection>
      )}

      {dlg === 'cancel' && (
        <IvaReasonModal title={needApproval ? 'ส่งคำขอยกเลิกรายการ' : 'ยกเลิกรายการ'} subtitle={rec.id + ' · ' + rec.securityName + ' · ' + ivaMoney(rec.investAmount, 2) + ' บาท'}
          label="เหตุผลการยกเลิก" confirmText={needApproval ? 'ยืนยันส่งคำขอยกเลิก' : 'ยืนยันยกเลิกรายการ'} danger onClose={() => setDlg(null)} onDone={doCancel} />
      )}
      {['resubmit', 'reopen', 'retract'].includes(dlg) && (
        <>
          <div className="modal-backdrop" onClick={() => setDlg(null)} />
          <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 460 }}>
            <div className="modal-head"><div className="gc-modal-ico"><Icon name="info" /></div><div><h2>{dlg === 'resubmit' ? 'ส่งอนุมัติ' : dlg === 'reopen' ? 'เปิดกลับมาแก้ไข' : 'ถอนคำขอ'}</h2><div className="muted" style={{ fontSize: 11 }}>{rec.id} · {rec.securityName}</div></div></div>
            <div className="modal-body">
              {dlg === 'reopen' && <div style={{ fontSize: 13 }}>เหตุผลที่ไม่อนุมัติครั้งก่อน: {rec.rejectReason || '—'}<div style={{ marginTop: 8 }}>รายการจะกลับเป็น “ร่าง” เพื่อแก้ไข แล้วส่งอนุมัติใหม่ ระบบจะตรวจช่องบังคับ วงเงิน และแหล่งเงินอีกครั้ง</div></div>}
              {dlg === 'resubmit' && <div style={{ fontSize: 13 }}>ยืนยันส่งรายการนี้เพื่อขออนุมัติใช่หรือไม่ — ระบบจะตรวจช่องบังคับ วงเงิน และแหล่งเงินก่อนส่ง</div>}
              {dlg === 'retract' && <div style={{ fontSize: 13 }}>ถอนคำขอกลับเป็น “ร่าง” เพื่อแก้ไข — ผู้อนุมัติจะไม่เห็นรายการนี้ในหน้ารออนุมัติ</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setDlg(null)}>ปิด</button>
                <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={dlg === 'resubmit' ? resubmit : dlg === 'reopen' ? reopen : retract}>ยืนยัน</button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

Object.assign(window, { IvEditCancelPage });
