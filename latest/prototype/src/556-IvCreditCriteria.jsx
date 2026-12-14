// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › สหกรณ์อื่น › เกณฑ์ประเมินการให้สินเชื่อ/การฝากเงินกับสหกรณ์อื่น
//  และมติที่ประชุมต่อรายการ (ข้อ 15 ลำดับ 15 · REQ-815)
//  เนื้อหาเกณฑ์ที่สหกรณ์กำหนดยังไม่ได้รับ → เก็บเป็นข้อความอิสระ (ไม่มีหัวข้อเกณฑ์ตายตัว)
//  รายการที่ประเมินได้ = สัญญาเงินให้สหกรณ์อื่นกู้ (ยังไม่ยกเลิก) + เงินฝากสหกรณ์อื่น (ไม่ยกเลิก)
//  ใช้ตัวช่วยกลาง iclXxx จากไฟล์ 450 · ข้อมูลตัวอย่างเป็นข้อมูลสมมติ
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useEffect } = React;

const ICC_KEYS = { assess: 'invest_coop_assessments', res: 'invest_coop_resolutions' };
const ICC_KIND = { LOAN: 'ให้สินเชื่อ (เงินให้กู้)', DEPOSIT: 'ฝากเงิน' };
const ICC_PAGE = 10;
const iccSeedAssess = () => [{ investmentNo: 'INV-2569-0101', kind: 'LOAN', criteria: 'เกณฑ์ตัวอย่าง: ตรวจงบการเงินล่าสุดและความสามารถในการชำระหนี้ของสหกรณ์ผู้กู้ (ข้อความสมมติ — เกณฑ์จริงรอสหกรณ์ส่ง)', result: 'ผ่านเกณฑ์ (ตัวอย่าง)', assessedDate: '2026-01-08' }];
const iccSeedRes = () => [{ id: 'R1', investmentNo: 'INV-2569-0101', meetingNo: '1/2569', meetingDate: '2026-01-10', agendaNo: '4.1', desc: 'ที่ประชุมมีมติอนุมัติให้สหกรณ์ตัวอย่าง ก กู้ ตามวงเงินที่เสนอ (ข้อความสมมติ)' }];

function iccTargets() {
  const out = [];
  try { (window.iclLoadLoans() || []).filter(l => l.contractStatus !== 'CANCELLED').forEach(l => out.push({ no: l.investmentNo, kind: 'LOAN', coopCode: l.coopCode, amount: l.amount, label: l.contractNo ? 'สัญญา ' + l.contractNo : 'สัญญาให้กู้ (ยังไม่ออกสัญญา)' })); } catch (e) {}
  try { (JSON.parse(localStorage.getItem('invest_coop_deposits') || '[]') || []).filter(r => !r.cancelled).forEach(r => out.push({ no: r.investmentNo, kind: 'DEPOSIT', coopCode: r.coopCode, amount: r.amount, label: 'บัญชี ' + r.acctNo })); } catch (e) {}
  return out;
}

function IccDetail({ target, canEdit, store, onBack, onChange, onToast }) {
  const cur = store.assess.find(a => a.investmentNo === target.no) || { investmentNo: target.no, kind: target.kind, criteria: '', result: '', assessedDate: '' };
  const [a, setA] = useState(cur);
  const [aErr, setAErr] = useState({});
  const [aDirty, setADirty] = useState(false);
  const [rf, setRf] = useState(null);
  const [rErr, setRErr] = useState({});
  const [delRes, setDelRes] = useState(null);
  const [askLeave, setAskLeave] = useState(false);
  const myRes = store.res.filter(r => r.investmentNo === target.no && !r.deleted).sort((x, y) => (x.meetingDate < y.meetingDate ? 1 : -1));
  const E = ({ m }) => m ? <div className="dep-error" style={{ marginTop: 4 }}><Icon name="info" size={12} /> {m}</div> : null;

  const saveAssess = () => {
    const e = {};
    if (!a.criteria.trim() && !a.result.trim()) e.criteria = 'กรอกเกณฑ์หรือผลการประเมินอย่างน้อย 1 ช่อง';
    if (a.assessedDate && a.assessedDate > window.iclToday()) e.date = 'วันที่ประเมินต้องไม่เกินวันนี้';
    setAErr(e); if (Object.keys(e).length) return;
    const next = store.assess.some(x => x.investmentNo === target.no) ? store.assess.map(x => x.investmentNo === target.no ? a : x) : store.assess.concat([a]);
    onChange({ ...store, assess: next }); setADirty(false); onToast && onToast('บันทึกเกณฑ์/ผลการประเมินแล้ว');
  };
  const saveRes = () => {
    const e = {};
    if (!rf.meetingNo.trim()) e.meetingNo = 'กรุณาระบุครั้งที่ประชุม';
    if (!rf.meetingDate) e.meetingDate = 'กรุณาระบุวันที่ประชุม';
    setRErr(e); if (Object.keys(e).length) return;
    const res = rf.id ? store.res.map(x => x.id === rf.id ? rf : x) : store.res.concat([{ ...rf, id: 'R' + Date.now().toString(36), investmentNo: target.no }]);
    onChange({ ...store, res }); setRf(null); onToast && onToast('บันทึกมติที่ประชุมแล้ว');
  };

  return (
    <div className="cfg-srch-std" data-screen-label="เกณฑ์ประเมินและมติที่ประชุมต่อรายการ">
      <div className="page-actions">
        <div>
          <button className="btn ghost sm" onClick={() => (aDirty ? setAskLeave(true) : onBack())}>‹ กลับรายการ</button>
          <h1 style={{ margin: '6px 0 0', fontSize: 18, fontWeight: 600 }}>{window.iclCoopName(target.coopCode)}</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}><span className="mono">{target.no}</span> · {ICC_KIND[target.kind]} · {target.label} · {window.iclMoney(target.amount)} บาท</div>
        </div>
      </div>

      <IvSection title={'เกณฑ์ประเมินการ' + (target.kind === 'LOAN' ? 'ให้สินเชื่อ' : 'ฝากเงิน') + 'กับสหกรณ์อื่น'}>
        <div className="dep-error" style={{ marginBottom: 10, background: 'var(--warning-bg, #fff7e6)', color: 'var(--text-body)' }}><Icon name="info" size={13} /> เนื้อหาเกณฑ์ที่สหกรณ์กำหนดยังไม่ได้รับ — กรอกเป็นข้อความอิสระไปก่อน เมื่อได้เกณฑ์จริงจะปรับเป็นหัวข้อที่เลือกได้</div>
        <div className="iv-form-grid c2">
          <IvField label="เกณฑ์ที่สหกรณ์กำหนดสำหรับรายการนี้" span={2}><textarea className="cfg-input" rows={4} style={{ width: '100%' }} disabled={!canEdit} value={a.criteria} onChange={(e) => { setA({ ...a, criteria: e.target.value }); setADirty(true); setAErr({}); }} /><E m={aErr.criteria} /></IvField>
          <IvField label="ผลการประเมิน" span={2}><textarea className="cfg-input" rows={3} style={{ width: '100%' }} disabled={!canEdit} value={a.result} onChange={(e) => { setA({ ...a, result: e.target.value }); setADirty(true); }} /></IvField>
          <IvField label="วันที่ประเมิน"><ThaiDateField value={a.assessedDate} max={window.iclToday()} onChange={(v) => { if (canEdit) { setA({ ...a, assessedDate: v }); setADirty(true); setAErr({}); } }} /><E m={aErr.date} /></IvField>
        </div>
        {canEdit && <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}><button className="btn primary" disabled={!aDirty} onClick={saveAssess}><Icon name="check" size={14} /> บันทึกเกณฑ์/ผลประเมิน</button></div>}
      </IvSection>

      <IvSection title="มติที่ประชุมของรายการนี้" count={myRes.length}
        right={canEdit ? <button className="btn sm" onClick={() => { setRErr({}); setRf({ id: '', meetingNo: '', meetingDate: '', agendaNo: '', desc: '' }); }}><Icon name="plus" size={13} /> เพิ่มมติ</button> : null}>
        <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>รวมมติให้กู้/ฝาก และการขออนุมัติวงเงินของกองทุนต่อรายการ — มติของวงเงินลงทุนประจำปีบันทึกที่เมนูวงเงินลงทุน</div>
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>ครั้งที่ประชุม</th><th className="center">วันที่ประชุม</th><th>วาระ</th><th>รายละเอียดมติ</th><th className="center" style={{ width: 150 }}>จัดการ</th></tr></thead>
          <tbody>
            {myRes.length === 0 && <tr><td colSpan="5" className="empty-state" style={{ padding: 20 }}>— ยังไม่มีมติที่ประชุมของรายการนี้ —</td></tr>}
            {myRes.map(r => <tr key={r.id}><td className="mono">{r.meetingNo}</td><td className="center mono">{window.fmt.date(r.meetingDate)}</td><td className="mono">{r.agendaNo || '—'}</td><td style={{ fontSize: 12.5 }}>{r.desc}</td>
              <td className="center" style={{ whiteSpace: 'nowrap' }}>{canEdit && <><IvRowEditBtn onClick={() => { setRErr({}); setRf({ ...r }); }} />{' '}<button className="btn sm ex-row-btn" style={{ color: 'var(--danger)' }} onClick={() => setDelRes(r)}>ลบ</button></>}</td></tr>)}
          </tbody>
        </table></div>
      </IvSection>

      {rf && (
        <>
          <div className="modal-backdrop" />
          <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560 }}>
            <div className="modal-head"><div className="gc-modal-ico"><Icon name={rf.id ? 'edit' : 'plus'} /></div><div style={{ minWidth: 0 }}><h2>{rf.id ? 'แก้ไขมติที่ประชุม' : 'เพิ่มมติที่ประชุม'}</h2><div className="muted" style={{ fontSize: 11 }}>{target.no}</div></div>
              <button className="close-btn" onClick={() => setRf(null)} aria-label="ปิด"><Icon name="close" /></button></div>
            <div className="modal-body">
              <div className="iv-form-grid c2">
                <IvField label="ครั้งที่ประชุม" required><input className="cfg-input" value={rf.meetingNo} onChange={(e) => { setRf({ ...rf, meetingNo: e.target.value }); setRErr({ ...rErr, meetingNo: undefined }); }} placeholder="เช่น 1/2569" /><E m={rErr.meetingNo} /></IvField>
                <IvField label="วันที่ประชุม" required><ThaiDateField value={rf.meetingDate} onChange={(v) => { setRf({ ...rf, meetingDate: v }); setRErr({ ...rErr, meetingDate: undefined }); }} /><E m={rErr.meetingDate} /></IvField>
                <IvField label="วาระที่"><input className="cfg-input mono" value={rf.agendaNo} onChange={(e) => setRf({ ...rf, agendaNo: e.target.value })} /></IvField>
              </div>
              <IvField label="รายละเอียดมติ"><textarea className="cfg-input" rows={4} style={{ width: '100%' }} value={rf.desc} onChange={(e) => { setRf({ ...rf, desc: e.target.value }); setRErr({ ...rErr, desc: undefined }); }} /><E m={rErr.desc} /></IvField>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setRf(null)}>ยกเลิก</button>
                <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={saveRes}><Icon name="check" /> บันทึกมติ</button>
              </div>
            </div>
          </div>
        </>
      )}
      {askLeave && window.IvDiscardConfirm && <window.IvDiscardConfirm onKeep={() => setAskLeave(false)} onDiscard={onBack} />}
      {delRes && <window.IclConfirmModal title="ลบมติที่ประชุม?" sub={'ครั้งที่ ' + delRes.meetingNo} okLabel="ยืนยันลบมติ" onClose={() => setDelRes(null)}
        onOk={() => { onChange({ ...store, res: store.res.map(x => x.id === delRes.id ? { ...x, deleted: true, deletedBy: window.IV_USER || '', deletedAt: window.ivToday ? window.ivToday() : '' } : x) }); setDelRes(null); onToast && onToast('ลบมติที่ประชุมแล้ว'); }}>มตินี้จะไม่แสดงในรายการ แต่ระบบยังเก็บประวัติไว้ — ตรวจสอบว่าเลือกมติถูกต้อง</window.IclConfirmModal>}
    </div>
  );
}

function CreditCriteriaPage({ onToast, canEdit = true, denied = false }) {
  const [d, setD] = useState({ state: 'loading', store: null, msg: '' });
  const F0 = { q: '', kind: '' };
  const [f, setF] = useState(F0); const [qf, setQf] = useState(F0);
  const [sel, setSel] = useState(null); const [page, setPage] = useState(1);
  const load = () => {
    setD(x => ({ ...x, state: 'loading' }));
    setTimeout(() => { try { setD({ state: 'ok', store: { assess: window.iclRead(ICC_KEYS.assess, iccSeedAssess), res: window.iclRead(ICC_KEYS.res, iccSeedRes) }, msg: '' }); } catch (e) { setD(x => ({ ...x, state: 'error', msg: e.message })); } }, 250);
  };
  useEffect(load, []);

  if (denied) return <div className="cfg-srch-std"><window.IclStateBox kind="denied" /></div>;
  if (d.state === 'loading') return <div className="cfg-srch-std"><window.IclStateBox kind="loading" /></div>;
  if (d.state === 'error') return <div className="cfg-srch-std"><window.IclStateBox kind="error" text={d.msg} onRetry={() => { try { localStorage.removeItem(ICC_KEYS.assess); localStorage.removeItem(ICC_KEYS.res); } catch (e) {} load(); }} /></div>;

  const store = d.store;
  const change = (next) => { setD(x => ({ ...x, store: next })); window.iclWrite(ICC_KEYS.assess, next.assess); window.iclWrite(ICC_KEYS.res, next.res); };
  const targets = iccTargets();
  const t = sel ? targets.find(x => x.no === sel) : null;
  if (t) return <IccDetail target={t} canEdit={canEdit} store={store} onBack={() => setSel(null)} onChange={change} onToast={onToast} />;

  const shown = targets.filter(x => {
    if (qf.kind && x.kind !== qf.kind) return false;
    if (!qf.q.trim()) return true;
    const n = qf.q.toLowerCase();
    return [x.no, x.label, window.iclCoopName(x.coopCode)].some(v => String(v ?? '').toLowerCase().includes(n));
  });
  const pages = Math.max(1, Math.ceil(shown.length / ICC_PAGE)); const pg = Math.min(page, pages);
  const rowsView = shown.slice((pg - 1) * ICC_PAGE, pg * ICC_PAGE);

  return (
    <div className="cfg-srch-std" data-screen-label="เกณฑ์ประเมินสินเชื่อ/ฝากเงินกับสหกรณ์อื่น">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>เกณฑ์ประเมินการให้สินเชื่อ/การฝากเงินกับสหกรณ์อื่น</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>บันทึกเกณฑ์ที่สหกรณ์กำหนด ผลการประเมิน และมติที่ประชุมของแต่ละรายการให้กู้/ฝากเงินสหกรณ์อื่น</div>
        </div>
      </div>
      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาเลขที่รายการ, ชื่อสหกรณ์, เลขที่สัญญา/บัญชี..."
          onSearch={() => { setQf(f); setPage(1); }} onReset={() => { setF(F0); setQf(F0); setPage(1); }} count={shown.length} total={targets.length}>
          <select className="filter-select" value={f.kind} onChange={(e) => setF(s => ({ ...s, kind: e.target.value }))}><option value="">ทุกประเภทรายการ</option>{Object.entries(ICC_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </IvCfgToolbar>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 900 }}>
          <thead><tr><th>เลขที่รายการ</th><th>สหกรณ์</th><th>ประเภท</th><th>อ้างอิง</th><th className="right">จำนวนเงิน</th><th className="center">ผลประเมิน</th><th className="center">มติที่ประชุม</th><th className="center" style={{ width: 80 }}>จัดการ</th></tr></thead>
          <tbody>
            {targets.length === 0 && <tr><td colSpan="8" className="empty-state" style={{ padding: 28 }}>— ยังไม่มีรายการให้กู้หรือฝากเงินสหกรณ์อื่นให้ประเมิน — สร้างที่เมนูสัญญาเงินให้สหกรณ์อื่นกู้หรือเงินฝากสหกรณ์อื่นก่อน —</td></tr>}
            {targets.length > 0 && rowsView.length === 0 && <tr><td colSpan="8" className="empty-state" style={{ padding: 28 }}>— ไม่พบรายการตามเงื่อนไข —</td></tr>}
            {rowsView.map(x => { const a = store.assess.find(y => y.investmentNo === x.no); const n = store.res.filter(y => y.investmentNo === x.no && !y.deleted).length; return (
              <tr key={x.no} className="clickable" onClick={() => setSel(x.no)}>
                <td className="mono">{x.no}</td><td>{window.iclCoopName(x.coopCode)}</td><td>{ICC_KIND[x.kind]}</td><td style={{ fontSize: 12 }}>{x.label}</td>
                <td className="right mono">{window.iclMoney(x.amount)}</td>
                <td className="center">{a && (a.criteria || a.result) ? <span className="pill ok">บันทึกแล้ว</span> : <span className="pill warn">ยังไม่ได้ประเมิน</span>}</td>
                <td className="center">{n ? <span className="pill ok">{n} มติ</span> : <span className="muted">—</span>}</td>
                <td className="center"><IvRowViewBtn onClick={() => setSel(x.no)} /></td>
              </tr>); })}
          </tbody>
        </table></div></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12 }}>
          <span className="muted">แสดง {shown.length ? (pg - 1) * ICC_PAGE + 1 : 0}–{Math.min(pg * ICC_PAGE, shown.length)} จาก {shown.length} รายการ · หน้าละ {ICC_PAGE} รายการ</span><span style={{ flex: 1 }} />
          <button className="btn sm" disabled={pg <= 1} onClick={() => setPage(pg - 1)}>‹ ก่อนหน้า</button><span>หน้า {pg} / {pages}</span><button className="btn sm" disabled={pg >= pages} onClick={() => setPage(pg + 1)}>ถัดไป ›</button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { CreditCriteriaPage });
})();
